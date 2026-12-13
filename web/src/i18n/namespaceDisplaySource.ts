import { getNamespaceDisplayName } from "../utils/nodeProvider";

export function formatNamespaceSegment(segment: string): string {
  const displayName = getNamespaceDisplayName(segment);
  if (displayName) {
    return displayName;
  }
  const label = segment.replaceAll("_", " ");
  return label.toLowerCase() === "openai" ? "OpenAI" : label;
}
