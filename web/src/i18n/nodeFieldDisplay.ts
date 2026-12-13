import type { Property } from "../stores/ApiTypes";
import { lazyNodeAsset } from "./lazyNodeAsset";
import verbatimOptions from "./nodeEnumVerbatim.json";
import { NODE_HELP_LIMITATIONS_VI, OPAQUE_ENUM_HELP_SOURCES } from "./nodeHelpLimitationsVi";

type DisplayPair = readonly [source: string, translated: string];
type EnumMember = string | number;
type VerbatimOptionSource = readonly [sourceIndex: number, values: Readonly<Record<number, string>>];
const verbatimByNode = verbatimOptions as unknown as Readonly<Record<string, Readonly<Record<string, VerbatimOptionSource>>>>;
interface FieldCopy {
  name?: number;
  title?: number;
  description?: number;
  options?: readonly [sourceIndex: number, labels: Readonly<Record<number, number>>];
}
type FieldMap = Readonly<Record<string, FieldCopy>>;
interface FieldCatalog {
  pairs: readonly DisplayPair[];
  nodes: Readonly<Record<string, readonly [properties: FieldMap, outputs: FieldMap]>>;
}
interface FieldSource extends Partial<Pick<Property, "type" | "json_schema_extra">> {
  name: string;
  title?: string | null;
  description?: string | null;
}

const nodeFields = lazyNodeAsset<FieldCatalog>(async () =>
  (await import("./nodeFieldsVi.json")).default as unknown as FieldCatalog
);
export const useNodeFields = nodeFields.useAsset;

function lookup(asset: FieldCatalog | undefined, nodeType: string, section: 0 | 1, name: string): FieldCopy | undefined {
  if (!asset || !Object.hasOwn(asset.nodes, nodeType)) {
    return undefined;
  }
  const fields = asset.nodes[nodeType][section];
  return Object.hasOwn(fields, name) ? fields[name] : undefined;
}

function translated(asset: FieldCatalog | undefined, pair: number | undefined, source: unknown): string | undefined {
  const entry = pair === undefined ? undefined : asset?.pairs[pair];
  return entry?.[0] === source ? entry?.[1] : undefined;
}

export function nodeFieldDisplay(
  asset: FieldCatalog | undefined,
  nodeType: string,
  section: "properties" | "outputs",
  source: FieldSource
): { label?: string; help?: string } {
  const copy = lookup(asset, nodeType, section === "properties" ? 0 : 1, source.name);
  let help = translated(asset, copy?.description, source.description);
  if (asset && section === "properties") {
    const limitation = NODE_HELP_LIMITATIONS_VI.find((entry) =>
      entry.nodeType === nodeType && entry.field === source.name && entry.source === source.description);
    help = limitation?.note ?? help;
    const codes = opaqueEnumCodes(nodeType, source);
    if (codes.length) {
      const note = `Mô tả của nhà cung cấp không giải thích các mã ${codes.join(", ")}. Các mã này được giữ nguyên trong danh sách.`;
      help = [help ?? source.description, note].filter(Boolean).join("\n\n");
    }
  }
  return {
    label: translated(asset, copy?.title, source.title) ?? translated(asset, copy?.name, source.name),
    help
  };
}

interface EnumExtra {
  values?: EnumMember[];
  enum?: EnumMember[];
}

/** The same precedence defines the enum widget's options and the reviewed field path. */
export function nodeEnumValues(property: FieldSource): { sourceIndex: number; values?: EnumMember[] } {
  const extras = property.json_schema_extra as EnumExtra | undefined;
  const candidates = [
    property.type?.values,
    property.type?.type_args?.[0]?.values,
    extras?.values,
    extras?.enum,
    (property as EnumExtra).values,
    (property as EnumExtra).enum
  ];
  const sourceIndex = candidates.findIndex(Boolean);
  return { sourceIndex, values: candidates[sourceIndex] ?? undefined };
}

function verbatimSource(nodeType: string, propertyName: string): VerbatimOptionSource | undefined {
  const node = Object.hasOwn(verbatimByNode, nodeType) ? verbatimByNode[nodeType] : undefined;
  return node && Object.hasOwn(node, propertyName) ? node[propertyName] : undefined;
}

function opaqueEnumCodes(nodeType: string, property: FieldSource): string[] {
  const verbatim = verbatimSource(nodeType, property.name);
  if (!verbatim || !OPAQUE_ENUM_HELP_SOURCES.some((entry) =>
    entry.nodeType === nodeType && entry.field === property.name && entry.source === property.description)) {
    return [];
  }
  const { sourceIndex, values } = nodeEnumValues(property);
  return verbatim[0] === sourceIndex && values
    ? Object.entries(verbatim[1]).filter(([index, code]) => values[Number(index)] === code).map(([, code]) => code)
    : [];
}

export function nodeEnumDisplay(
  asset: FieldCatalog | undefined,
  nodeType: string,
  propertyName: string,
  sourceIndex: number,
  valueIndex: number,
  source: EnumMember
): string | undefined {
  const verbatim = verbatimSource(nodeType, propertyName);
  // An opaque provider code is the caption until its meaning is confirmed.
  if (typeof source === "string" && verbatim?.[0] === sourceIndex && verbatim[1][valueIndex] === source) {
    return source;
  }
  const options = lookup(asset, nodeType, 0, propertyName)?.options;
  return options?.[0] === sourceIndex ? translated(asset, options[1][valueIndex], source) : undefined;
}
