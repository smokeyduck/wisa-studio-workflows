import { z } from "zod";

export const interfaceLocaleSchema = z.enum([
  "en", "de", "fi", "ru", "zh-CN", "es", "pt", "fr", "it", "pl",
  "sv", "nb", "nl", "ko", "ja", "hi", "vi"
]);
export const localePreferenceSchema = z.union([z.literal("auto"), interfaceLocaleSchema]);
export type InterfaceLocale = z.infer<typeof interfaceLocaleSchema>;
export type LocalePreference = z.infer<typeof localePreferenceSchema>;

export const desktopLanguageRequestSchema = z.object({
  browserLocale: interfaceLocaleSchema.nullable(),
  legacyPreference: localePreferenceSchema,
}).strict();
export type DesktopLanguageRequest = z.infer<typeof desktopLanguageRequestSchema>;

export interface DesktopLanguageState {
  readonly preference: LocalePreference | null;
  readonly systemLocale: InterfaceLocale | null;
}

/** A supported catalog for the supplied locale, without an English default. */
export function matchInterfaceLocale(value: unknown): InterfaceLocale | null {
  if (typeof value !== "string") {
    return null;
  }
  let canonical: string | undefined;
  try {
    [canonical] = Intl.getCanonicalLocales(value.trim().replaceAll("_", "-"));
  } catch {
    return null;
  }
  if (!canonical) {
    return null;
  }
  const exact = interfaceLocaleSchema.safeParse(canonical);
  if (exact.success) {
    return exact.data;
  }
  const [base] = canonical.split("-");
  if (base === "zh") {
    return "zh-CN";
  }
  if (base === "no" || base === "nn") {
    return "nb";
  }
  const result = interfaceLocaleSchema.safeParse(base);
  return result.success ? result.data : null;
}

export function preferredInterfaceLocale(languages: readonly string[]): InterfaceLocale | null {
  for (const language of languages) {
    const locale = matchInterfaceLocale(language);
    if (locale) {
      return locale;
    }
  }
  return null;
}

export function resolveLocalePreference(value: unknown): LocalePreference {
  return matchInterfaceLocale(value) ?? "auto";
}
