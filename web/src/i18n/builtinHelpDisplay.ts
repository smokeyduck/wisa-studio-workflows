import copy from "./builtinHelpVi.json";

/** Both inputs come from shipped settings or tutorial definitions, never from providers. */
export function builtinHelpDisplay(
  surface: keyof typeof copy,
  source: string,
  locale: string | undefined
): string {
  const entries: Readonly<Record<string, string>> = copy[surface];
  return locale === "vi" && Object.hasOwn(entries, source) ? entries[source] : source;
}
