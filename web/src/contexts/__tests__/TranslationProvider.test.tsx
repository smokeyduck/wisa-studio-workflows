import { act, render, screen } from "@testing-library/react";
import type { DesktopLanguageState } from "@nodetool-ai/protocol/interface-locale";
import { useTranslation } from "react-i18next";
import TranslationProvider from "../TranslationProvider";
import { useSettingsStore } from "../../stores/SettingsStore";

function TranslatedLabel() {
  const { t } = useTranslation();
  return <span>{t("common.save")}</span>;
}

afterEach(() => {
  act(() => useSettingsStore.getState().resetSettings());
  localStorage.clear();
});

it.each([
  ["zh-CN", "保存"],
  ["de", "Speichern"],
  ["fi", "Tallenna"],
  ["ru", "Сохранить"],
  ["vi", "Lưu"]
] as const)(
  "switches mounted consumers and document language and persists %s",
  (locale, saveLabel) => {
    render(
      <TranslationProvider>
        <TranslatedLabel />
      </TranslationProvider>
    );
    expect(screen.getByText("Save")).toBeTruthy();
    act(() => useSettingsStore.getState().updateSettings({ locale }));
    expect(screen.getByText(saveLabel)).toBeTruthy();
    expect(document.documentElement.lang).toBe(locale);
    expect(
      JSON.parse(localStorage.getItem("settings-storage") ?? "{}").state
        .settings.locale
    ).toBe(locale);
    act(() => useSettingsStore.getState().resetSettings());
    expect(screen.getByText("Save")).toBeTruthy();
    expect(document.documentElement.lang).toBe("en");
  }
);

it("restores Vietnamese from a stored vi-VN selection on a fresh mount", async () => {
  localStorage.setItem(
    "settings-storage",
    JSON.stringify({ state: { settings: { locale: "vi-VN" } }, version: 0 })
  );
  await useSettingsStore.persist.rehydrate();
  expect(useSettingsStore.getState().settings.locale).toBe("vi");

  render(
    <TranslationProvider>
      <TranslatedLabel />
    </TranslationProvider>
  );
  expect(screen.getByText("Lưu")).toBeTruthy();
  expect(document.documentElement.lang).toBe("vi");
});

it("provides initialized English translations to tests without a provider", () => {
  render(<TranslatedLabel />);
  expect(screen.getByText("Save")).toBeTruthy();
});

it.each([
  {},
  { locale: "invalid" },
  { locale: "zh-CN" },
  { locale: "de" },
  { locale: "fi" },
  { locale: "ru" }
])(
  "rehydrates old and validated locale settings: %p",
  async (settings) => {
    localStorage.setItem(
      "settings-storage",
      JSON.stringify({ state: { settings }, version: 0 })
    );
    await useSettingsStore.persist.rehydrate();
    expect(useSettingsStore.getState().settings.locale).toBe(
      "locale" in settings && settings.locale !== "invalid"
        ? settings.locale
        : "auto"
    );
  }
);

it("uses the desktop system locale only in auto mode and keeps manual choices on restart", async () => {
  let desktop: DesktopLanguageState = { preference: null, systemLocale: "vi" };
  const getLocale = jest.fn(async () => desktop);
  const original = Object.getOwnPropertyDescriptor(window, "api");
  Object.defineProperty(window, "api", { configurable: true, value: { settings: { getLocale } } });
  try {
    const mount = () => render(<TranslationProvider><TranslatedLabel /></TranslationProvider>);
    const first = mount();
    expect(await screen.findByText("Lưu")).toBeTruthy();
    expect(useSettingsStore.getState().settings.locale).toBe("auto");
    expect(getLocale).toHaveBeenCalledWith({ browserLocale: "en", legacyPreference: "auto" });
    expect(document.documentElement.lang).toBe("vi");
    first.unmount();

    // Simulate a different loopback origin with no renderer settings.
    desktop = { preference: "en", systemLocale: "vi" };
    const second = mount();
    expect(await screen.findByText("Save")).toBeTruthy();
    expect(useSettingsStore.getState().settings.locale).toBe("en");
    desktop = { preference: "en", systemLocale: "de" };
    await act(async () => { window.dispatchEvent(new Event("focus")); });
    expect(screen.getByText("Save")).toBeTruthy();

    desktop = { preference: "auto", systemLocale: "de" };
    await act(async () => { window.dispatchEvent(new Event("languagechange")); });
    expect(screen.getByText("Speichern")).toBeTruthy();
    expect(useSettingsStore.getState().settings.locale).toBe("auto");
    second.unmount();

    desktop = { preference: "vi", systemLocale: "de" };
    mount();
    expect(await screen.findByText("Lưu")).toBeTruthy();
    expect(useSettingsStore.getState().settings.locale).toBe("vi");
    desktop = { preference: "auto", systemLocale: null };
    await act(async () => { window.dispatchEvent(new Event("focus")); });
    expect(screen.getByText("Save")).toBeTruthy();
    expect(document.documentElement.lang).toBe("en");
  } finally {
    if (original) {
      Object.defineProperty(window, "api", original);
    } else {
      Reflect.deleteProperty(window, "api");
    }
  }
});
