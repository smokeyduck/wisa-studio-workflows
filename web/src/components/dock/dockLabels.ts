import type { TFunction } from "i18next";
import { capitalizeLabel } from "../../stores/dock/DockLayout";
import type { DockPanelRegistration } from "./panelRegistry";

export function dockPanelTitle(panel: Pick<DockPanelRegistration, "title" | "titleKey">, t: TFunction): string {
  return panel.titleKey ? t(panel.titleKey, { defaultValue: panel.title }) : panel.title;
}

export function dockEditorTitle(editor: string, t: TFunction, fallback = capitalizeLabel(editor)): string {
  switch (editor) {
    case "timeline": return t("dockChrome.editors.timeline");
    case "sketch": return t("dockChrome.editors.sketch");
    case "game": return t("dockChrome.editors.game");
    case "app builder": return t("dockChrome.editors.appBuilder");
    default: return fallback;
  }
}

const PRESET_LABELS: Readonly<Record<string, string>> = {
  Default: "default", Canvas: "canvas", Scripting: "scripting", Animation: "animation", Wide: "wide",
  Essentials: "essentials", Painting: "painting", Compositing: "compositing", Assistant: "assistant",
  Editing: "editing", Script: "script", Review: "review"
};

export function dockPresetTitle(name: string, t: TFunction): string {
  return Object.hasOwn(PRESET_LABELS, name) ? t(`dockChrome.presets.${PRESET_LABELS[name]}`, { defaultValue: name }) : name;
}
