/**
 * The notice for a backend that cannot start because another process holds
 * writer.lock in the data folder. The backend prints the holder record on one
 * stderr line (`@nodetool-ai/config/writer-lock-signal`), and this module
 * names the holder from it.
 */
import { dialog } from "electron";
import path from "path";
import type { WriterLockBusySignal } from "@nodetool-ai/config/writer-lock-signal";
import { getDesktopDisplayLocale } from "./desktopLocale";
import { translateDesktopMessage } from "./desktopMessages";

export interface WriterLockBusyNotice {
  readonly title: string;
  readonly message: string;
  /** What the person does next. */
  readonly action: string;
  readonly folder: string;
}

/** The holder's text, by the `appName` it writes in the lock record. */
function holderText(locale: string, appName: string | undefined, pid: number | undefined): { message: string; action: string } {
  const t = (english: string, values?: Readonly<Record<string, string | number>>): string =>
    translateDesktopMessage(locale, english, values);
  switch (appName) {
    case "nodetool-daemon":
      // The daemon serves every native app and leaves 30 seconds after its last client.
      return {
        message: t("Another NodeTool app, such as NodeTool Timeline, has this data folder open."),
        action: t("Quit the other NodeTool apps, wait about 30 seconds, then try again."),
      };
    case "nodetool-timeline":
      return {
        message: t("NodeTool Timeline has this data folder open."),
        action: t("Quit NodeTool Timeline, then try again."),
      };
    case "nodetool-server":
      return {
        message: t("Another NodeTool server has this data folder open."),
        action: pid
          ? t("Stop the server with process ID {pid}, then try again.", { pid })
          : t("Stop the other NodeTool server, then try again."),
      };
    case "nodetool-cli":
      return {
        message: t("A NodeTool command has this data folder open."),
        action: t("Wait for the command to finish, or stop it, then try again."),
      };
    case undefined:
      return {
        message: t("Another app has this data folder open."),
        action: pid ? t("Quit the app with process ID {pid}, then try again.", { pid }) : t("Quit the other app, then try again."),
      };
    default:
      return {
        message: t("{appName} has this data folder open.", { appName }),
        action: pid ? t("Quit {appName} (process ID {pid}), then try again.", { appName, pid }) : t("Quit {appName}, then try again.", { appName }),
      };
  }
}

export function describeWriterLockBusy(signal: WriterLockBusySignal, locale = "en"): WriterLockBusyNotice {
  return {
    title: translateDesktopMessage(locale, "Data Folder in Use"),
    ...holderText(locale, signal.holder?.appName, signal.holder?.pid),
    folder: path.dirname(signal.lockPath),
  };
}

export async function showWriterLockBusyDialog(signal: WriterLockBusySignal): Promise<void> {
  const locale = getDesktopDisplayLocale();
  const notice = describeWriterLockBusy(signal, locale);
  await dialog.showMessageBox({
    type: "warning",
    title: notice.title,
    message: notice.message,
    detail: `${notice.action}\n\n${translateDesktopMessage(locale, "Data folder: {folder}", { folder: notice.folder })}`,
    buttons: [translateDesktopMessage(locale, "OK")],
  });
}
