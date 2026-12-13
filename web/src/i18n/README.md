# Web translations

The web app uses i18next and react-i18next. `AppThemeRoot` supplies
`TranslationProvider` to the web and Electron renderer. The language selector
in Settings → General → Appearance defaults to Follow system. Electron checks the
OS preferred language list first. The renderer checks the browser language list
when Electron finds no supported match. Both fall back to English if neither
list matches a catalog. The app checks again on launch, window focus, and
browser `languagechange` events. An explicit choice overrides system detection
and persists until the user selects Follow system.

The workspace and Studio home headers also show this selector. Electron stores
the preference in its desktop settings for startup, menus, and the tray. On
first sync it migrates a supported legacy choice from the renderer if the
desktop setting is absent. The renderer derives its display locale separately
from that saved preference. Missing renderer messages use English. Catalog
coverage does not include hardcoded labels, native utilities, or metadata.
App-owned desktop labels currently have English and Vietnamese copy only.

Add messages to [locales/en.json](locales/en.json), then add matching keys to
each supported full catalog in [locales/](locales/). Register supported languages
in [locales.ts](locales.ts) and bundle their resources in [i18n.ts](i18n.ts).
Catalog tests check key coverage and interpolation names. For Vietnamese,
[`catalogs.test.ts`](__tests__/catalogs.test.ts) enforces coverage of the sections
listed there, placeholder and markup parity, and an allowlist of untranslated
product names, format names and shared terms. Catalog coverage does not establish
that all visible labels or runtime states are localized. Run
`node web/scripts/vi-catalog.mjs` from the root to count distinct Vietnamese values,
invariants and missing English keys by group. Validate completed translation
shards with `--check <shard.json>...` before using `--apply <shard.json>...`.
The importer checks the English source against `HEAD`, refuses stale entries,
and keeps existing Vietnamese text. Review terminology and natural phrasing
before applying a shard. Vietnamese uses `quy trình` for workflow, `nút` for
node, `bảng phân cảnh` for storyboard, `kịch bản` for script, `dòng thời gian`
for timeline, and `kho dữ liệu` for vault. Do not translate saved titles or
technical IDs to match the glossary.
A plural message also needs every form the locale's plural rules select.
Russian and Polish add `_few` and `_many` next to `_one` and `_other`.
French, Italian, Portuguese, and Spanish also need `_many`.
The Spanish, Portuguese, French, Italian, Polish, Swedish, Norwegian Bokmål,
Dutch, Korean, Japanese, and Hindi catalogs are machine translated and need
native-speaker review for terminology and grammar.
Product terms in the Korean, Japanese, and Simplified Chinese catalogs match
the localized READMEs and the marketing pages under `/ko`, `/ja`, and `/zh`:

| English | Korean | Japanese | Chinese |
|---|---|---|---|
| Agent | 에이전트 | エージェント | 智能体 |
| Workflow | 워크플로 | ワークフロー | 工作流 |
| Node | 노드 | ノード | 节点 |
| Timeline | 타임라인 | タイムライン | 时间线 |
| Storyboard | 스토리보드 | 絵コンテ | 故事板 |
| Asset | 에셋 | アセット | 素材 |
| Reference (an entity in code) | 레퍼런스 | リファレンス | 参考 |
| Provider | 프로바이더 | プロバイダー | 服务商 |
| Skill | 스킬 | スキル | 技能 |
| Secret | 시크릿 | シークレット | 密钥 |
| Generations (history) | 생성 기록 | 生成履歴 | 生成记录 |

Use semantic keys grouped by feature. Translate complete sentences and preserve
interpolation names. Pass counts to i18next for plurals instead of joining words.

```tsx
import { useTranslation } from "react-i18next";
import { EditorButton } from "../components/ui_primitives";

const { t } = useTranslation();
return <EditorButton>{t("common.save")}</EditorButton>;
```

Translate accessible labels, tooltips, and empty states along with visible text.
Leave user content, resource IDs, provider names, and machine-readable values
intact. The [node metadata display layer](nodeMetadataDisplay.ts) translates
reviewed built-in titles and descriptions by node type. The
[field display layer](nodeFieldDisplay.ts) also translates property labels,
port labels, help, and enum captions. An override requires the correct stable
identity and an exact English source match. Unreviewed or changed copy falls
back to the original. Neither layer changes graph data, enum values, ComfyUI
values, or the canonical search index. Node search also checks separate
Vietnamese title aliases, with or without accents, in either interface language.
[Unconfirmed enum captions](nodeEnumVerbatim.json) display the exact provider
code. This list is not a translation and applies only to matching property,
option position, and source value. [Vietnamese source notes](nodeHelpLimitationsVi.ts)
explain documented limits on exact matches without claiming to translate the
unresolved descriptions or codes. Resolve display copy at render time so a
change of language updates it. The editor names new Timeline tracks at creation
in the current language. Imported, saved, and user-supplied track names are
not reinterpreted when the language changes.

Catalogs ship with the app and require no network requests. Missing translated
messages fall back to English. Interpolation returns plain text for React to
escape. Never insert translation output as HTML. Use `Intl.NumberFormat` and
`Intl.DateTimeFormat` with the selected locale when migrating formatted values.

Tests can wrap components in `TranslationProvider`, or supply an isolated
`createAppI18n(locale)` instance to `I18nextProvider`.
