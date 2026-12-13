import { useEffect, useMemo, useState, type ReactNode } from "react";
import { I18nextProvider } from "react-i18next";
import { useSettingsStore } from "../stores/SettingsStore";
import { createAppI18n } from "../i18n/i18n";
import { browserLocale, DEFAULT_LOCALE, matchBrowserLocale } from "../i18n/locales";

interface TranslationProviderProps {
  children?: ReactNode;
}

export default function TranslationProvider({ children }: TranslationProviderProps) {
  const preference = useSettingsStore((state) => state.settings.locale);
  const getDesktopLocale = window.api?.settings?.getLocale;
  const [systemLocale, setSystemLocale] = useState(browserLocale);
  const [ready, setReady] = useState(!getDesktopLocale);
  const locale = preference === "auto" ? systemLocale : preference;
  const instance = useMemo(() => createAppI18n(locale), [locale]);

  useEffect(() => {
    let latest = 0;
    const refresh = () => {
      const detected = matchBrowserLocale();
      const fallback = detected ?? DEFAULT_LOCALE;
      if (!getDesktopLocale) {
        setSystemLocale(fallback);
        return;
      }
      const request = ++latest;
      const legacyPreference = useSettingsStore.getState().settings.locale;
      void getDesktopLocale({ browserLocale: detected, legacyPreference }).then((result) => {
        if (request === latest) {
          const store = useSettingsStore.getState();
          if (result?.preference && store.settings.locale === legacyPreference && result.preference !== legacyPreference) {
            store.updateSettings({ locale: result.preference });
          }
          setSystemLocale(result?.systemLocale ?? fallback);
          setReady(true);
        }
      }).catch(() => {
        if (request === latest) {
          setSystemLocale(fallback);
          setReady(true);
        }
      });
    };
    refresh();
    window.addEventListener("languagechange", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      latest++;
      window.removeEventListener("languagechange", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [getDesktopLocale, preference]);

  useEffect(() => {
    if (!ready) {
      return;
    }
    const previousLanguage = document.documentElement.lang;
    document.documentElement.lang = locale;
    return () => {
      document.documentElement.lang = previousLanguage;
    };
  }, [locale, ready]);

  return ready ? <I18nextProvider i18n={instance}>{children}</I18nextProvider> : null;
}
