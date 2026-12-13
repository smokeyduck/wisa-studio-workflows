import { matchInterfaceLocale, preferredInterfaceLocale, type InterfaceLocale } from "@nodetool-ai/protocol/interface-locale";

export type Locale = InterfaceLocale;
export const DEFAULT_LOCALE: Locale = "en";

export const LOCALE_OPTIONS = [
  { value: "en", label: "English" },
  { value: "de", label: "Deutsch" },
  { value: "fi", label: "Suomi" },
  { value: "ru", label: "Русский" },
  { value: "zh-CN", label: "简体中文" },
  { value: "es", label: "Español" },
  { value: "pt", label: "Português" },
  { value: "fr", label: "Français" },
  { value: "it", label: "Italiano" },
  { value: "pl", label: "Polski" },
  { value: "sv", label: "Svenska" },
  { value: "nb", label: "Norsk bokmål" },
  { value: "nl", label: "Nederlands" },
  { value: "ko", label: "한국어" },
  { value: "ja", label: "日本語" },
  { value: "hi", label: "हिन्दी" },
  { value: "vi", label: "Tiếng Việt" }
] as const;

export function resolveLocale(value: unknown): Locale {
  return matchInterfaceLocale(value) ?? DEFAULT_LOCALE;
}

export function matchBrowserLocale(
  languages: readonly string[] = typeof navigator === "undefined"
    ? []
    : navigator.languages?.length
      ? navigator.languages
      : [navigator.language]
): Locale | null {
  return preferredInterfaceLocale(languages);
}

export function browserLocale(languages?: readonly string[]): Locale {
  return matchBrowserLocale(languages) ?? DEFAULT_LOCALE;
}
