import { Menu, shell, dialog, clipboard } from "electron";
import type { MenuItemConstructorOptions } from "electron";
import { IpcChannels } from "./types.d";
import { getMainWindow } from "./state";
import { createLogViewerWindow, openSettingsInMainWindow } from "./window";
import { getSystemInfo } from "./systemInfo";
import { openPerformanceMonitorWindow } from "./perfMonitor";
import { logMessage } from "./logger";
import { listVaults, getActiveVaultId } from "./vaults";
import { desktopRoleLabel, formatDesktopText as t } from "./desktopLocale";

const DISCORD_INVITE_URL = "https://discord.gg/WmQTWZRcYE";

/**
 * Builds the "Vaults" menu: a radio list of vaults (active one checked) for
 * quick switching, plus an entry to open the Settings window where vaults are
 * created/renamed/deleted. Falls back gracefully if the vault list can't be
 * read so a settings problem never breaks the whole menu.
 */
const buildVaultSubmenu = (): MenuItemConstructorOptions[] => {
  let vaults: ReturnType<typeof listVaults> = [];
  let activeId = "";
  try {
    vaults = listVaults();
    activeId = getActiveVaultId();
  } catch (error) {
    logMessage(`Failed to read vaults for menu: ${String(error)}`, "warn");
  }

  const vaultItems: MenuItemConstructorOptions[] = vaults.map((vault) => ({
    label: vault.name,
    type: "radio",
    checked: vault.id === activeId,
    click: () => {
      if (vault.id === activeId) {
        return;
      }
      // Dynamically import the switch orchestrator so the (heavy) server
      // restart chain isn't pulled into the menu module at load time.
      void import("./vaultSwitch")
        .then(({ applyVaultSwitch }) => applyVaultSwitch(vault.id))
        .then(() => buildMenu())
        .catch((error) => {
          logMessage(`Failed to switch vault: ${String(error)}`, "error");
          dialog.showErrorBox(
            t("Switch Vault"),
            t("Could not switch vault: {error}", {
              error: error instanceof Error ? error.message : String(error),
            }),
          );
        });
    },
  }));

  return [
    ...vaultItems,
    { type: "separator" },
    {
      label: t("Manage Vaults…"),
      click: () => openSettingsInMainWindow(),
    },
  ];
};

// The renderer owns the "Snap to Grid" setting (it is persisted with the rest
// of the editor settings). The menu keeps a mirror so its checkbox shows the
// real state; `setMenuSnapToGrid` is how the renderer pushes changes back.
let snapToGridChecked = false;

const setMenuSnapToGrid = (enabled: boolean) => {
  if (snapToGridChecked === enabled) {
    return;
  }
  snapToGridChecked = enabled;
  buildMenu();
};

// The renderer knows the main window's project and whether the cloud account
// is signed in. It pushes whether Publish to Cloud and Synchronize apply to
// that project (technical design WP2.14), and the menu keeps a mirror.
let cloudTransferEnabled = false;

const setMenuCloudTransfer = (enabled: boolean) => {
  if (cloudTransferEnabled === enabled) {
    return;
  }
  cloudTransferEnabled = enabled;
  buildMenu();
};

// Resolve the window at click time: the menu outlives the window it was built
// with, and macOS recreates the main window on Dock activation.
const sendMenuEvent = (event: { type: string }) => {
  const mainWindow = getMainWindow();
  if (!mainWindow || mainWindow.isDestroyed()) {
    return;
  }
  mainWindow.webContents.send(IpcChannels.MENU_EVENT, event);
};

const buildMenu = () => {
  const menu = Menu.buildFromTemplate([
    {
      label: process.platform === "darwin" ? "NodeTool" : "",
      submenu: [
        { role: "about", ...desktopRoleLabel("About NodeTool") },
        { type: "separator" },
        { role: "services", ...desktopRoleLabel("Services") },
        { type: "separator" },
        { role: "hide", ...desktopRoleLabel("Hide NodeTool") },
        { role: "hideOthers", ...desktopRoleLabel("Hide Others") },
        { role: "unhide", ...desktopRoleLabel("Show All") },
        { type: "separator" },
        { role: "quit", ...desktopRoleLabel("Quit NodeTool") },
      ],
    },
    {
      label: t("File"),
      submenu: [
        {
          label: t("Save"),
          accelerator: "CmdOrCtrl+S",
          click: () => {
            sendMenuEvent({
              type: "saveWorkflow",
            });
          },
        },
        {
          label: t("Settings"),
          click: () => openSettingsInMainWindow(),
        },
        { type: "separator" },
        {
          label: t("New Workflow"),
          accelerator: "CmdOrCtrl+T",
          click: () => {
            sendMenuEvent({
              type: "newTab",
            });
          },
        },
        {
          label: t("Close Tab"),
          accelerator: "CmdOrCtrl+W",
          click: () => {
            sendMenuEvent({
              type: "close",
            });
          },
        },
        { type: "separator" },
        {
          label: t("Publish to Cloud…"),
          enabled: cloudTransferEnabled,
          click: () => sendMenuEvent({ type: "publishToCloud" }),
        },
        {
          label: t("Synchronize…"),
          enabled: cloudTransferEnabled,
          click: () => sendMenuEvent({ type: "synchronizeProject" }),
        },
      ],
    },
    {
      label: t("Edit"),
      submenu: [
        // Standard editing uses roles with no `click`. A `click` overrides the
        // role, and the previous hand-written handlers all targeted
        // `mainWindow.webContents` — so Cmd+V in a DevTools window pasted into
        // the app window instead, and DevTools got nothing. Roles route to
        // whichever webContents has focus, and the renderer still sees the key
        // event for its own canvas copy/paste, exactly as it does in a browser.
        { role: "undo", ...desktopRoleLabel("Undo") },
        { role: "redo", ...desktopRoleLabel("Redo") },
        { type: "separator" },
        { role: "cut", ...desktopRoleLabel("Cut") },
        { role: "copy", ...desktopRoleLabel("Copy") },
        { role: "paste", ...desktopRoleLabel("Paste") },
        { role: "selectAll", ...desktopRoleLabel("Select All") },
        { type: "separator" },
        {
          label: t("Duplicate"),
          accelerator: "CmdOrCtrl+D",
          click: () => {
            sendMenuEvent({
              type: "duplicate",
            });
          },
        },
        {
          label: t("Duplicate Vertical"),
          accelerator: "CmdOrCtrl+Shift+D",
          click: () => {
            sendMenuEvent({
              type: "duplicateVertical",
            });
          },
        },
        {
          label: t("Group"),
          accelerator: "CmdOrCtrl+G",
          click: () => {
            sendMenuEvent({
              type: "group",
            });
          },
        },
        { type: "separator" },
        {
          // No accelerator: this used to claim CmdOrCtrl+A, which Select All
          // already owns. The duplicate never fired.
          label: t("Align"),
          click: () => {
            sendMenuEvent({
              type: "align",
            });
          },
        },
        {
          label: t("Align with Spacing"),
          accelerator: "Shift+CmdOrCtrl+A",
          click: () => {
            sendMenuEvent({
              type: "alignWithSpacing",
            });
          },
        },
      ],
    },
    {
      label: t("View"),
      submenu: [
        { role: "reload", ...desktopRoleLabel("Reload") },
        { role: "toggleDevTools", ...desktopRoleLabel("Toggle Developer Tools") },
        { type: "separator" },
        {
          label: t("Fit View"),
          accelerator: "CmdOrCtrl+0",
          click: () => {
            sendMenuEvent({
              type: "fitView",
            });
          },
        },
        { type: "separator" },
        {
          label: t("Reset Browser Zoom"),
          role: "resetZoom",
        },
        {
          label: t("Browser Zoom In"),
          role: "zoomIn",
        },
        {
          label: t("Browser Zoom Out"),
          role: "zoomOut",
        },
        { type: "separator" },
        {
          label: t("Snap to Grid"),
          type: "checkbox",
          checked: snapToGridChecked,
          click: () => {
            sendMenuEvent({
              type: "toggleSnapToGrid",
            });
          },
        },
        { type: "separator" },
        { role: "togglefullscreen", ...desktopRoleLabel("Toggle Full Screen") },
      ],
    },
    {
      label: t("Tools"),
      submenu: [
        {
          label: t("Log Viewer"),
          click: () => createLogViewerWindow(),
        },
        {
          label: t("Performance Monitor"),
          click: () => openPerformanceMonitorWindow(),
        },
        {
          label: t("Model Manager"),
          click: () => {
            sendMenuEvent({
              type: "openModelManager",
            });
          },
        },
        {
          label: t("Package Manager"),
          click: () => {
            sendMenuEvent({
              type: "openPackageManager",
            });
          },
        },
        {
          label: t("Help"),
          click: () => {
            sendMenuEvent({
              type: "openHelp",
            });
          },
        },
        {
          label: t("Downloads"),
          click: () => {
            sendMenuEvent({
              type: "openDownloads",
            });
          },
        },
      ],
    },
    {
      label: t("Vaults"),
      submenu: buildVaultSubmenu(),
    },
    {
      label: t("Window"),
      submenu: [{ role: "minimize", ...desktopRoleLabel("Minimize") }],
    },
    {
      role: "help",
      ...desktopRoleLabel("Help"),
      submenu: [
        {
          label: t("Learn More"),
          click: async () => {
            await shell.openExternal("https://nodetool.ai");
          },
        },
        {
          label: t("Documentation"),
          click: async () => {
            await shell.openExternal("https://docs.nodetool.ai");
          },
        },
        {
          label: t("Join the Discord"),
          click: async () => {
            await shell.openExternal(DISCORD_INVITE_URL);
          },
        },
        {
          label: t("Keyboard Shortcuts"),
          accelerator: "CmdOrCtrl+/",
          click: () => {
            sendMenuEvent({
              type: "showKeyboardShortcuts",
            });
          },
        },
        { type: "separator" },
        {
          label: t("System Information"),
          click: async () => {
            await showSystemInfoDialog();
          },
        },
      ],
    },
  ]);

  Menu.setApplicationMenu(menu);
};

async function showSystemInfoDialog(): Promise<void> {
  const mainWindow = getMainWindow();
  
  try {
    const info = await getSystemInfo();
    
    const message = `NodeTool ${info.appVersion}

${t("Application")}
  Electron: ${info.electronVersion}
  Chrome: ${info.chromeVersion}
  Node.js: ${info.nodeVersion}

${t("Operating System")}
  ${t("OS")}: ${info.os}
  ${t("Version")}: ${info.osVersion}
  ${t("Architecture")}: ${info.arch}

${t("Installation Paths")}
  ${t("Application")}: ${info.installPath}
  ${t("Conda Environment")}: ${info.condaEnvPath}
  ${t("Data")}: ${info.dataPath}
  ${t("Logs")}: ${info.logsPath}

${t("Features & Versions")}
  Python: ${info.pythonVersion || t("Not available")}
  CUDA: ${info.cudaAvailable ? (info.cudaVersion || t("Available")) : t("Not available")}`;

    const dialogOptions = {
      type: "info" as const,
      title: t("System Information"),
      message: `NodeTool ${info.appVersion}`,
      detail: message,
      buttons: [t("OK"), t("Copy to Clipboard")],
    };

    const showDialog = mainWindow && !mainWindow.isDestroyed()
      ? dialog.showMessageBox(mainWindow, dialogOptions)
      : dialog.showMessageBox(dialogOptions);
    
    const result = await showDialog;
    if (result.response === 1) {
      clipboard.writeText(message);
    }
  } catch (error) {
    dialog.showErrorBox(t("Error"), t("Failed to gather system information: {error}", { error: String(error) }));
  }
}

export { buildMenu, setMenuCloudTransfer, setMenuSnapToGrid };
