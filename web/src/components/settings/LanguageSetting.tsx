import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useSettingsStore } from "../../stores/SettingsStore";
import { useNotificationStore } from "../../stores/NotificationStore";
import { SelectField } from "../ui_primitives";
import { LOCALE_OPTIONS } from "../../i18n/locales";
import { resolveLocalePreference } from "@nodetool-ai/protocol/interface-locale";

interface LanguageSettingProps {
  compact?: boolean;
}

export default function LanguageSetting({ compact = false }: LanguageSettingProps) {
  const { t } = useTranslation();
  const locale = useSettingsStore((state) => state.settings.locale);
  const updateSettings = useSettingsStore((state) => state.updateSettings);
  const [saving, setSaving] = useState(false);
  const changeLanguage = async (value: string): Promise<void> => {
    const next = resolveLocalePreference(value);
    const setDesktopLocale = window.api?.settings?.setLocale;
    if (!setDesktopLocale) {
      updateSettings({ locale: next });
      return;
    }
    setSaving(true);
    try {
      if (!await setDesktopLocale(next)) {
        throw new Error("Desktop did not save the locale");
      }
      updateSettings({ locale: next });
    } catch {
      useNotificationStore.getState().addNotification({ type: "error", content: t("i18n-next103.saveState.error") });
    } finally {
      setSaving(false);
    }
  };

  return (
    <SelectField
      label={t("language.label")}
      description={compact ? undefined : t("language.description")}
      hideLabel={compact}
      size={compact ? "small" : "medium"}
      value={locale}
      options={[{ value: "auto", label: t("language.auto") }, ...LOCALE_OPTIONS]}
      disabled={saving}
      onChange={(value) => { void changeLanguage(value); }}
    />
  );
}
