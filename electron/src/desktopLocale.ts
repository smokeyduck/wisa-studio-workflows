import { app } from "electron";
import {
  localePreferenceSchema,
  preferredInterfaceLocale,
  resolveLocalePreference,
  type DesktopLanguageState,
  type InterfaceLocale,
  type LocalePreference,
} from "@nodetool-ai/protocol/interface-locale";
import { readSettings, updateSetting } from "./settings";
import { translateDesktopMessage } from "./desktopMessages";

let rendererFallback: InterfaceLocale | null = null;
let displayLocale: InterfaceLocale | null = null;

function readLocalePreference(): LocalePreference | null {
  try {
    const value = readSettings()["interfaceLocale"];
    const normalized = resolveLocalePreference(value);
    return value === "auto" || normalized !== "auto" ? normalized : null;
  } catch {
    return null;
  }
}

function systemLocale(): InterfaceLocale | null {
  return preferredInterfaceLocale(app?.getPreferredSystemLanguages?.() ?? []) ?? rendererFallback;
}

/** Refresh OS preferences on startup and when the main renderer regains focus. */
export function readDesktopLanguageState(
  browserLocale?: InterfaceLocale | null,
  legacyPreference?: LocalePreference,
): DesktopLanguageState {
  if (browserLocale !== undefined) {
    rendererFallback = browserLocale;
  }
  let preference = readLocalePreference();
  if (preference === null && legacyPreference && legacyPreference !== "auto") {
    updateSetting("interfaceLocale", legacyPreference);
    preference = legacyPreference;
  }
  const system = systemLocale();
  displayLocale = preference && preference !== "auto" ? preference : (system ?? "en");
  return { preference, systemLocale: system };
}

export function getDesktopDisplayLocale(): InterfaceLocale {
  if (displayLocale === null) {
    readDesktopLanguageState();
  }
  return displayLocale ?? "en";
}

export function setDesktopLocale(value: unknown): void {
  const preference = localePreferenceSchema.parse(value);
  updateSetting("interfaceLocale", preference);
  readDesktopLanguageState();
}

export function formatDesktopText(
  english: string,
  values?: Readonly<Record<string, string | number>>,
): string {
  return translateDesktopMessage(getDesktopDisplayLocale(), english, values);
}

/** Retain Electron's platform-specific role labels outside Vietnamese. */
export function desktopRoleLabel(english: string): { label?: string } {
  return getDesktopDisplayLocale() === "vi" ? { label: translateDesktopMessage("vi", english) } : {};
}
