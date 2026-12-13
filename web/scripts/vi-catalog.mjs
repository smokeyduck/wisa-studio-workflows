import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
const englishPath = "web/src/i18n/locales/en.json";
const vietnameseUrl = new URL("../src/i18n/locales/vi.json", import.meta.url);
const id = (path) => JSON.stringify(path);
const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));
const normalizedCopy = (value) => value.trim().replace(/\s+/gu, " ").toLowerCase();

function* leaves(value, path = []) {
  if (typeof value === "string") {
    yield [id(path), value];
  } else if (value && typeof value === "object") {
    for (const [key, child] of Object.entries(value)) {
      yield* leaves(child, [...path, key]);
    }
  }
}

function signature(text) {
  return JSON.stringify([
    [...text.matchAll(/\{\{\s*(-?)\s*([^,\s{}]+)\s*(?:,\s*([^{}]+))?\}\}/gu)]
      .map(([, raw, name, format]) => [raw, name, format?.trim() ?? ""].join("|")).sort(),
    [...text.matchAll(/<\/?[\w-]+(?:\s[^<>]*)?\/?\s*>/gu)].map(([tag]) => tag).sort(),
    [...text.matchAll(/\\(?:[nrt\\]|u[0-9a-f]{4})|[\n\t\r]/giu)].map(([escape]) => escape).sort(),
  ]);
}

function checkRow(row, english, current, policy) {
  if (!row || typeof row !== "object" || Array.isArray(row) ||
      Object.keys(row).length !== 3 || !Array.isArray(row.path) || !row.path.length ||
      row.path.some((segment) => typeof segment !== "string" || !segment ||
        ["__proto__", "constructor", "prototype"].includes(segment)) ||
      typeof row.en !== "string" || typeof row.vi !== "string") {
    throw new Error("Expected a row with a string-array path and en/vi strings");
  }
  const key = id(row.path);
  if (english.get(key) !== row.en || current.get(key) !== row.en) {
    throw new Error(`Stale English or an unknown path: ${key}`);
  }
  if (!row.vi.trim() || row.vi !== row.vi.normalize("NFC") || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\ufffd]/u.test(row.vi)) {
    throw new Error(`Empty, non-NFC, or invalid text: ${key}`);
  }
  const protectedLiteral = policy.get(key) === row.en;
  if (!protectedLiteral && normalizedCopy(row.vi) === normalizedCopy(row.en)) {
    throw new Error(`Unchanged value without a known invariant: ${key}`);
  }
  if (/^(?:TODO|TBD|translation pending|chưa dịch|cần dịch|bản dịch ở đây)(?:\b|[.:])/iu.test(row.vi.trim())) {
    throw new Error(`Placeholder instead of a translation: ${key}`);
  }
  if (signature(row.en) !== signature(row.vi)) {
    throw new Error(`Interpolation, formatting, markup, or escape mismatch: ${key}`);
  }
  return key;
}

function insert(catalog, source, path, value) {
  let target = catalog;
  let english = source;
  for (const key of path.slice(0, -1)) {
    english = english[key];
    if (!Object.hasOwn(target, key) || target[key] === null) {
      target[key] = Array.isArray(english) ? [] : {};
    }
    target = target[key];
  }
  target[path.at(-1)] = value;
}

function coverage(english, vietnamese) {
  const groups = new Map();
  for (const [key, source] of english) {
    const group = JSON.parse(key)[0];
    const count = groups.get(group) ?? { total: 0, translated: 0, invariant: 0 };
    const value = vietnamese.get(key);
    count.total++;
    if (value?.trim() && normalizedCopy(value) === normalizedCopy(source)) {
      count.invariant++;
    } else if (value?.trim()) {
      count.translated++;
    }
    groups.set(group, count);
  }
  return [...groups].map(([group, count]) => ({ group, ...count, missing: count.total - count.translated - count.invariant }));
}

function main(args) {
  const currentObject = readJson(new URL("../src/i18n/locales/en.json", import.meta.url));
  const current = new Map(leaves(currentObject));
  const catalog = readJson(vietnameseUrl);
  const vietnamese = new Map(leaves(catalog));
  if (!args.length) {
    const groups = coverage(current, vietnamese);
    console.log(JSON.stringify({ groups, translated: groups.reduce((sum, group) => sum + group.translated, 0) }, null, 2));
    return;
  }
  const [mode, ...files] = args;
  if (!["--check", "--apply"].includes(mode) || !files.length) {
    throw new Error("Usage: node web/scripts/vi-catalog.mjs [--check|--apply <completed-shard.json> ...]");
  }
  const english = new Map(leaves(JSON.parse(execFileSync("git", ["show", `HEAD:${englishPath}`], {
    cwd: root, encoding: "utf8", maxBuffer: 8 * 1024 * 1024,
  }))));
  // Existing invariant keys were reviewed with the hand-authored catalog.
  const policy = new Map([...vietnamese].filter(([key, value]) => english.get(key) === value));
  const additions = new Map();
  const seen = new Set();
  const errors = [];
  let skipped = 0;
  for (const file of files) {
    const rows = readJson(file);
    if (!Array.isArray(rows) || !rows.length) {
      throw new Error(`Expected a non-empty completed shard: ${file}`);
    }
    let previous = "";
    for (const row of rows) {
      try {
        const key = checkRow(row, english, current, policy);
        if (seen.has(key) || key <= previous) {
          throw new Error(`Duplicate or unsorted path in ${file}: ${key}`);
        }
        seen.add(key);
        previous = key;
        if (vietnamese.has(key)) {
          skipped++;
        } else {
          additions.set(key, row);
        }
      } catch (error) {
        errors.push(`${error instanceof Error ? error.message : String(error)} (path ${id(row?.path)})`);
      }
    }
  }
  for (const [key, row] of additions) {
    const leaf = row.path.at(-1);
    if (!leaf.endsWith("_one")) {
      continue;
    }
    const other = id([...row.path.slice(0, -1), leaf.replace(/_one$/u, "_other")]);
    if (english.has(other) && !additions.has(other) && !vietnamese.has(other)) {
      errors.push(`Vietnamese plural requires the _other form: ${key} (path ${key})`);
    }
  }
  if (errors.length) {
    throw new Error(errors.join("\n"));
  }
  if (mode === "--apply" && additions.size) {
    for (const row of additions.values()) {
      insert(catalog, currentObject, row.path, row.vi);
    }
    writeFileSync(vietnameseUrl, `${JSON.stringify(catalog, null, 2)}\n`);
  }
  console.log(JSON.stringify({ checked: seen.size, keptExisting: skipped, additions: additions.size, applied: mode === "--apply" }));
}

try {
  main(process.argv.slice(2));
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
