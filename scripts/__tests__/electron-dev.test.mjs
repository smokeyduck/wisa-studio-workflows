import { spawnSync } from "node:child_process";
import { copyFileSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { afterEach, expect, it } from "vitest";

const temporaryDirectories = [];
afterEach(() => {
  for (const dir of temporaryDirectories.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

function launch(pin, { viaNpm = false, args = [], childStatus = 0 } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "electron-dev-test-"));
  temporaryDirectories.push(dir);
  mkdirSync(join(dir, "scripts"));
  for (const file of ["electron-dev.mjs", "dev-ports.mjs", "child-shutdown.mjs", "electron-dev-windows.mjs"]) {
    copyFileSync(new URL(`../${file}`, import.meta.url), join(dir, "scripts", file));
  }
  writeFileSync(join(dir, ".nvmrc"), `${pin}\n`);
  const capture = join(dir, "spawn.json");
  const preload = join(dir, "mock-spawn.mjs");
  const npmCli = join(dir, "npm-cli.js");
  const env = { ...process.env, NODETOOL_NODE: "/stale/node" };
  for (const key of Object.keys(env)) {
    if (key.toLowerCase() === "npm_execpath") {
      delete env[key];
    }
  }
  if (viaNpm) {
    env.npm_execpath = npmCli;
  }
  writeFileSync(preload, `import childProcess from "node:child_process";
import { EventEmitter } from "node:events";
import { writeFileSync } from "node:fs";
import { syncBuiltinESMExports } from "node:module";
function record(command, args, options) {
  writeFileSync(${JSON.stringify(capture)}, JSON.stringify({ command, args, node: options.env?.NODETOOL_NODE }));
}
childProcess.spawnSync = (command, args, options) => {
  record(command, args, options);
  return { status: ${childStatus} };
};
childProcess.spawn = (command, args, options) => {
  record(command, args, options);
  const child = new EventEmitter();
  process.nextTick(() => child.emit("exit", ${childStatus}));
  return child;
};
childProcess.execFileSync = (command) => {
  if (command === "powershell") return "[]";
  throw new Error("nothing listens");
};
syncBuiltinESMExports();
`);
  const result = spawnSync(process.execPath, ["--import", pathToFileURL(preload).href, "scripts/electron-dev.mjs", ...args], {
    cwd: dir, encoding: "utf8", env
  });
  return { result, capture, npmCli };
}

it("launches with the pinned Node and passes that executable to the backend", () => {
  const {result, capture} = launch(process.versions.node);
  expect(result.stderr).toBe("");
  expect(result.status).toBe(0);
  const child = JSON.parse(readFileSync(capture, "utf8"));
  expect(child.node).toBe(process.execPath);
});

it("relaunches through npm with the pinned Node and returns the child exit code", () => {
  const { result, capture, npmCli } = launch("99.0.0", { viaNpm: true, childStatus: 7 });
  expect(result.status).toBe(7);
  expect(JSON.parse(readFileSync(capture, "utf8"))).toMatchObject({
    command: process.execPath,
    args: [npmCli, "exec", "--yes", "--package=node@99.0.0", "--", "node", "scripts/electron-dev.mjs", "--using-pinned-node"]
  });
});

it("fails without invoking npm again if the relaunched Node is still wrong", () => {
  const { result } = launch("99.0.0", { viaNpm: true, args: ["--using-pinned-node"] });
  expect(result.status).toBe(1);
  expect(result.stderr).toContain("Node.js 99.0.0 required");
});

it("rejects a different Node version when launched directly without npm", () => {
  const {result} = launch("99.0.0");
  expect(result.status).toBe(1);
  expect(result.stderr).toContain("Node.js 99.0.0 required");
  expect(result.stderr).toContain("nvm use");
});
