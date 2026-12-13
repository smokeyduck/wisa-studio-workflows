import { expect, it, vi } from "vitest";
import { stopPreviousWindowsDevSession } from "../electron-dev-windows.mjs";

const ROOT = "D:\\Project\\WISA Studio";

function entry(pid, parent, name, command = "", executable = "", started = pid) {
  return { ProcessId: pid, ParentProcessId: parent, Name: name, CommandLine: command, ExecutablePath: executable, Started: started };
}

const vite = (pid, root = ROOT) => entry(pid, 0, "node.exe",
  `"C:\\Node\\node.exe" "${root}\\node_modules\\.bin\\..\\vite\\bin\\vite.js" --port 3000 --strictPort`);
const backend = (pid, parent) => entry(pid, parent, "node.exe",
  `"C:\\Node\\node.exe" "${ROOT}\\electron\\dev-server-runner.cjs" "${ROOT}\\packages\\server\\src\\main.ts"`);

it("stops the checkout launcher before cleaning up orphan Vite and backend processes", () => {
  const owner = entry(10, 0, "powershell.exe", `powershell -NoProfile -File "${ROOT}\\scripts\\electron-dev.ps1"`);
  const mine = entry(11, 0, "node.exe");
  const other = vite(30, `${ROOT} Copy`);
  const unrelated = entry(40, 0, "node.exe", 'node "D:\\Other\\api.js" --port 7777');
  const snapshot = vi.fn()
    .mockReturnValueOnce([owner, mine, vite(20), backend(25, 0), other, unrelated])
    .mockReturnValueOnce([mine, vite(20), backend(25, 0), other, unrelated])
    .mockReturnValue([mine, other, unrelated]);
  const stopTree = vi.fn();

  stopPreviousWindowsDevSession(ROOT, { snapshot, stopTree });

  expect(stopTree.mock.calls.map(([pid]) => pid)).toEqual([10, 25, 20]);
});

it("stops a legacy Electron watchdog instead of only killing the listening backend", () => {
  const npm = entry(50, 0, "node.exe", 'node "C:\\Node\\npm-cli.js" --prefix electron run start:devmode');
  const shell = entry(51, 50, "cmd.exe");
  const executable = `${ROOT}\\electron\\node_modules\\electron\\dist\\electron.exe`;
  const app = entry(52, 51, "electron.exe", `"${executable}" .`, executable);
  const nonDev = entry(53, 0, "electron.exe", `"${executable}" .`, executable);
  const snapshot = vi.fn()
    .mockReturnValueOnce([npm, shell, app, backend(54, 52), nonDev])
    .mockReturnValue([nonDev]);
  const stopTree = vi.fn();

  stopPreviousWindowsDevSession(ROOT, { snapshot, stopTree });

  expect(stopTree.mock.calls.map(([pid]) => pid)).toEqual([52]);
});

it("does not treat a recycled npm PID as proof of Electron dev ownership", () => {
  const executable = `${ROOT}\\electron\\node_modules\\electron\\dist\\electron.exe`;
  const app = entry(52, 50, "electron.exe", `"${executable}" .`, executable, 100);
  const laterNpm = entry(50, 0, "node.exe", 'node "C:\\Node\\npm-cli.js" --prefix electron run start:devmode', "", 200);
  const stopTree = vi.fn();

  stopPreviousWindowsDevSession(ROOT, { snapshot: () => [app, laterNpm], stopTree });

  expect(stopTree).not.toHaveBeenCalled();
});

it("reports an owned session that remains alive instead of starting another one", () => {
  const owner = entry(10, 0, "powershell.exe", `powershell -File "${ROOT}\\scripts\\electron-dev.ps1"`);
  expect(() => stopPreviousWindowsDevSession(ROOT, { snapshot: () => [owner], stopTree: vi.fn() }))
    .toThrow("Could not stop the previous Electron dev session (PID 10)");
});
