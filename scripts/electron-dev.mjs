#!/usr/bin/env node
import { spawn, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { platform } from "node:os";
import { fileURLToPath } from "node:url";
import { registerChildShutdownHandlers } from "./child-shutdown.mjs";
import { ensurePortsFree, resolveTargets } from "./dev-ports.mjs";
import { stopPreviousWindowsDevSession } from "./electron-dev-windows.mjs";

const requiredNode = readFileSync(new URL("../.nvmrc", import.meta.url), "utf8").trim();
const pinnedNodeFlag = "--using-pinned-node";
if (process.versions.node !== requiredNode) {
  const npmCli = process.env.npm_execpath;
  if (npmCli && !process.argv.includes(pinnedNodeFlag)) {
    console.log(`Using Node.js ${requiredNode} via npm (current version: ${process.version})`);
    const result = spawnSync(process.execPath, [
      npmCli, "exec", "--yes", `--package=node@${requiredNode}`, "--",
      "node", "scripts/electron-dev.mjs", pinnedNodeFlag
    ], { stdio: "inherit" });
    if (result.error) {
      console.error(`ERROR: Could not launch npm: ${result.error.message}`);
    }
    process.exit(result.status ?? 1);
  }
  console.error(`ERROR: Node.js ${requiredNode} required (found ${process.version})`);
  console.error("  Run: nvm use");
  process.exit(1);
}

const isWindows = platform() === "win32";
if (isWindows) {
  try {
    stopPreviousWindowsDevSession(fileURLToPath(new URL("../", import.meta.url)));
  } catch (error) {
    console.error(`ERROR: Could not clean up Electron dev processes: ${error.message}`);
    process.exit(1);
  }
}

// Neither port is reusable. Windows already stopped the previous session,
// so any remaining listener must be resolved by the user, not killed here.
const targets = resolveTargets(["api", "web"]);
if (!(await ensurePortsFree(targets, { strict: true, interactive: !isWindows && Boolean(process.stdin.isTTY) }))) {
  process.exit(1);
}

const env = { ...process.env, NODETOOL_NODE: process.execPath };
console.log("Starting Electron development mode...");
if (isWindows) {
  const script = fileURLToPath(new URL("electron-dev.ps1", import.meta.url));
  const child = spawn("powershell", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", script], { stdio: "inherit", env });
  registerChildShutdownHandlers({ child });
  child.on("error", (error) => {
    console.error(`ERROR: Could not launch PowerShell: ${error.message}`);
    process.exitCode = 1;
  });
  child.on("exit", (code) => { process.exitCode = code ?? 1; });
} else {
  const r = spawnSync("bash", ["scripts/electron-dev.sh"], { stdio: "inherit", env });
  process.exit(r.status ?? 1);
}
