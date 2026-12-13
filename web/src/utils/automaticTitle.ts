// Track only objects created with an app-owned title in this renderer session.
// API responses and explicit renames are new objects and are not marked, even
// if their titles happen to match the English default.
interface AutomaticTitleCandidate {
  id?: string;
}

interface AutomaticTitleRecord extends AutomaticTitleCandidate {
  id: string;
}

const automaticTitles = new WeakSet<AutomaticTitleCandidate>();

export function markAutomaticTitle<T extends AutomaticTitleRecord>(record: T): T {
  automaticTitles.add(record);
  return record;
}

export function hasAutomaticTitle(record: AutomaticTitleCandidate | null | undefined): boolean {
  return record != null && automaticTitles.has(record);
}
