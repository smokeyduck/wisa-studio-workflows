import en from "../locales/en.json";
import de from "../locales/de.json";
import fi from "../locales/fi.json";
import ru from "../locales/ru.json";
import zhCN from "../locales/zh-CN.json";

import es from "../locales/es.json";
import pt from "../locales/pt.json";
import fr from "../locales/fr.json";
import italian from "../locales/it.json";
import pl from "../locales/pl.json";
import sv from "../locales/sv.json";
import nb from "../locales/nb.json";
import nl from "../locales/nl.json";
import ko from "../locales/ko.json";
import ja from "../locales/ja.json";
import hi from "../locales/hi.json";
import vi from "../locales/vi.json";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getLeaves(value: unknown, prefix = ""): Map<string, string> {
  const result = new Map<string, string>();
  if (!isRecord(value) && !Array.isArray(value)) {
    return result;
  }
  for (const [key, child] of Object.entries(value)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof child === "string") {
      result.set(path, child);
    } else if (isRecord(child) || Array.isArray(child)) {
      for (const [childPath, childValue] of getLeaves(child, path)) {
        result.set(childPath, childValue);
      }
    }
  }
  return result;
}

function getInterpolationNames(value: string): string[] {
  return [...value.matchAll(/{{\s*-?\s*([^,\s}]+)[^}]*}}/g)]
    .map((match) => match[1])
    .sort();
}

const PLURAL_SUFFIX = /_(zero|one|two|few|many|other)$/;

// Each locale needs every English key plus the plural forms its own plural
// rules select, such as `_few` and `_many` for Russian.
function getExpectedMessages(
  english: Map<string, string>,
  locale: string
): Map<string, string> {
  const categories = new Intl.PluralRules(locale).resolvedOptions()
    .pluralCategories;
  const expected = new Map(english);
  for (const [key, value] of english) {
    if (!key.endsWith("_other")) {
      continue;
    }
    const base = key.replace(PLURAL_SUFFIX, "");
    for (const category of categories) {
      if (!expected.has(`${base}_${category}`)) {
        expected.set(`${base}_${category}`, value);
      }
    }
  }
  return expected;
}

// These additions have Vietnamese copy and use the English fallback elsewhere.
const ENGLISH_FALLBACK_KEYS = new Set([
  "i18n-next11.chat.authentication",
  "i18n-next11.chat.connection",
  "i18n-next11.chat.remoteConnection",
  "nodeLibrary.categories.3d-models",
  "nodeLibrary.categories.agents",
  "nodeLibrary.categories.audio-ai",
  "nodeLibrary.categories.control-flow",
  "nodeLibrary.categories.image-ai",
  "nodeLibrary.categories.io",
  "nodeLibrary.categories.utility",
  "nodeLibrary.categories.video-ai",
  ...Object.keys(en.docsHelpLink).map((key) => `docsHelpLink.${key}`),
  ...Object.keys(en.scriptStoryboardControl).map((key) => `scriptStoryboardControl.${key}`),
  ...getLeaves(en.timelineCopy, "timelineCopy").keys(),
  ...getLeaves(en.dockChrome, "dockChrome").keys(),
  ...getLeaves(en.wisaDesktop, "wisaDesktop").keys(),
  ...Object.keys(en.workspaceNewItems).map((key) => `workspaceNewItems.${key}`)
]);

it.each([
  ["de", de],
  ["fi", fi],
  ["ru", ru],
  ["zh-CN", zhCN],
  ["es", es],
  ["pt", pt],
  ["fr", fr],
  ["it", italian],
  ["pl", pl],
  ["sv", sv],
  ["nb", nb],
  ["nl", nl],
  ["ko", ko],
  ["ja", ja],
  ["hi", hi]
])(
  "keeps English and %s catalog keys and interpolation names in sync",
  (locale, catalog) => {
    const english = getLeaves(en);
    const expected = getExpectedMessages(english, locale);
    const translated = getLeaves(catalog);

    expect(english.size).toBeGreaterThan(0);
    const required = [...expected.keys()].filter((key) => !ENGLISH_FALLBACK_KEYS.has(key));
    expect(required.filter((key) => !translated.has(key))).toEqual([]);
    expect([...translated.keys()].filter((key) => !expected.has(key))).toEqual([]);
    for (const [key, englishValue] of expected) {
      if (ENGLISH_FALLBACK_KEYS.has(key) && !translated.has(key)) {
        continue;
      }
      expect(getInterpolationNames(translated.get(key) ?? "")).toEqual(
        getInterpolationNames(englishValue)
      );
    }
  }
);

const COMPLETE_VI_SECTIONS = [
  "common",
  "language",
  "screen_remaining.studio",
  "screen_remaining.login",
  "screen_remaining.inspector",
  "screen_remaining.search",
  "screen_remaining.errorBoundary",
  "screen_remaining.graphViewer",
  "screen_remaining.common",
  "i18n-next99.studio",
  "batch2_20.appearance",
  "screens4_6.settings",
  "firstRun",
  "nodeLibrary",
  "i18n-next50-node-menu",
  "i18n-next74.nodeMenu",
  "i18n-next95",
  "i18n-next61",
  "i18n-next51.tabBar",
  "i18n-next51.documents",
  "i18n-next51.common",
  "i18n-next51.workflow",
  "pass3_32.projects.home",
  "pass3_4.setupFlow",
  "pass3_4.setupFooterField",
  "flowShell.titles",
  "flowShell.common",
  "flowShell.script",
  "flowShell.storyboard",
  "flowShell.video",
  "flowShell.refusals.script",
  "i18n-cont-panels-12",
  "i18n-next5.conversation",
  "i18n-next54",
  "i18n-next51.page",
  "batch2_0",
  "cloudAccount",
  "i18n-next11.chat",
  "toolPermissions",
  "i18n-next103.saveState",
  "i18n-next6.topBar",
  "pass3_26.timelineInspector",
  "timelineCopy",
  "dockChrome",
  "wisaDesktop",
  "workspaceNewItems",
  "docsHelpLink",
  "scriptStoryboardControl"
];

// These are product/format names, established Vietnamese terms, or pass-through text.
const VI_UNCHANGED_KEYS = [
  "screen_remaining.studio.video",
  "nodeLibrary.categories.video",
  "nodeLibrary.categories.3d-models",
  "i18n-next50-node-menu.library.deprecatedTitle",
  "i18n-next50-node-menu.quickActions.action.fal-dynamic",
  "i18n-next50-node-menu.quickActions.action.kie-dynamic",
  "i18n-next50-node-menu.quickActions.action.replicate-dynamic",
  "i18n-next50-node-menu.quickActions.action.constant-json",
  "i18n-next50-node-menu.quickActions.action.constant-video",
  "pass3_32.projects.home.flowNames.video",
  "pass3_32.projects.home.blankEntries.svg",
  "pass3_32.projects.home.textTemplates.md",
  "pass3_32.projects.home.textTemplates.json",
  "pass3_32.projects.home.textTemplates.yaml",
  "pass3_32.projects.home.textTemplates.csv",
  "pass3_32.projects.home.textTemplates.tsv",
  "pass3_32.projects.home.entryCards.video.title",
  "i18n-next99.studio.entryCards.video.title",
  "flowShell.titles.video",
  "i18n-next54.composer.mode.video",
  "i18n-next6.topBar.daw",
  "i18n-next6.topBar.video",
  "pass3_26.timelineInspector.shape.dashPlaceholder",
  "pass3_26.timelineInspector.shape.pathPlaceholder",
  "pass3_26.timelineInspector.timeRemap.easingPlaceholder",
  "wisaDesktop.documentType.svg",
  "wisaDesktop.documentType.jsscript",
  "wisaDesktop.execution.labels.api",
  "wisaDesktop.trackName.numbered",
  "pass3_30.timelineInspector.clipTypes.video",
  "pass3_30.timelineInspector.clipTypes.midi"
];

const getTags = (value: string): string[] =>
  [...value.matchAll(/<(\/?[\w-]+)(?:\s[^<>]*)?\s*(\/?)>/g)]
    .map(([, name, close]) => name + close)
    .sort();

it("keeps the partial Vietnamese catalog aligned with its English keys", () => {
  const english = getLeaves(en);
  const vietnamese = getLeaves(vi);
  const unchanged: string[] = [];
  const invalid = [];

  for (const [key, value] of vietnamese) {
    const original = english.get(key);
    if (!original || !value.trim() || value !== value.normalize("NFC")) {
      invalid.push(key);
      continue;
    }
    if (JSON.stringify(getInterpolationNames(value)) !== JSON.stringify(getInterpolationNames(original)) ||
      JSON.stringify(getTags(value)) !== JSON.stringify(getTags(original))) {
      invalid.push(key);
    }
    if (value.trim() === original.trim()) {
      unchanged.push(key);
    }
  }
  expect(vietnamese.size).toBeGreaterThan(0);
  expect(invalid).toEqual([]);
  expect(unchanged.sort()).toEqual([...VI_UNCHANGED_KEYS].sort());
});

it.each(COMPLETE_VI_SECTIONS)("covers every catalog key in the Vietnamese %s section", (section) => {
  const expected = [...getLeaves(en).keys()].filter((key) => key.startsWith(`${section}.`));
  const vietnamese = getLeaves(vi);

  expect(expected.length).toBeGreaterThan(0);
  expect(expected.filter((key) => !vietnamese.has(key))).toEqual([]);
});
