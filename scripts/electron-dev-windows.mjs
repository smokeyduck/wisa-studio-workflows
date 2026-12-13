import { execFileSync } from "node:child_process";
import { win32 } from "node:path";
import { killProcessTree } from "./child-shutdown.mjs";

function listProcesses() {
  const result = execFileSync("powershell", ["-NoProfile", "-NonInteractive", "-Command", `
    [Console]::OutputEncoding = [System.Text.UTF8Encoding]::new()
    $ErrorActionPreference = 'Stop'
    $items = Get-CimInstance Win32_Process -Filter "Name='node.exe' OR Name='powershell.exe' OR Name='cmd.exe' OR Name='electron.exe'" | Select-Object Name, ProcessId, ParentProcessId,
      CommandLine, ExecutablePath, @{Name='Started';Expression={$_.CreationDate.ToUniversalTime().Ticks.ToString()}}
    ConvertTo-Json -InputObject @($items) -Compress
  `], { encoding: "utf8", windowsHide: true, timeout: 10000, maxBuffer: 8 * 1024 * 1024 });
  return JSON.parse(result);
}

function pathKey(path) {
  return path && win32.isAbsolute(path) ? win32.normalize(path).toLowerCase() : undefined;
}

function commandArgs(command) {
  return Array.from((command ?? "").matchAll(/"([^"]*)"|([^\s"]+)/g), (match) => match[1] ?? match[2]);
}

function ownedProcesses(checkout, processes) {
  const key = (...path) => pathKey(win32.join(checkout, ...path));
  const launcherPath = key("scripts", "electron-dev.ps1");
  const runnerPath = key("electron", "dev-server-runner.cjs");
  const backendPath = key("packages", "server", "src", "main.ts");
  const electronPaths = new Set(["", "electron"].map((dir) => key(dir, "node_modules", "electron", "dist", "electron.exe")));
  const vitePaths = new Set(["", "web"].map((dir) => key(dir, "node_modules", "vite", "bin", "vite.js")));
  const entries = processes.map((item) => ({ ...item, args: commandArgs(item.CommandLine) }));
  const byPid = new Map(entries.map((item) => [item.ProcessId, item]));
  const backends = entries.filter(({ Name, args }) => Name === "node.exe"
    && pathKey(args[1]) === runnerPath && pathKey(args[2]) === backendPath);

  function startedByDevNpm(item) {
    const visited = new Set([item.ProcessId]);
    let child = item;
    for (;;) {
      const parent = byPid.get(child.ParentProcessId);
      // An exited parent PID can be reused by an unrelated process.
      if (!parent || !parent.Started || !child.Started || parent.Started > child.Started || visited.has(parent.ProcessId)) {
        return false;
      }
      if (parent.Name === "node.exe" && win32.basename(parent.args[1] ?? "").toLowerCase() === "npm-cli.js"
        && parent.args.includes("start:devmode")) {
        return true;
      }
      visited.add(parent.ProcessId);
      child = parent;
    }
  }

  const launchers = entries.filter(({ Name, args }) => Name === "powershell.exe"
    && args.some((arg, index) => arg.toLowerCase() === "-file" && pathKey(args[index + 1]) === launcherPath));
  const apps = entries.filter((item) => item.Name === "electron.exe" && item.args[1] === "."
    && electronPaths.has(pathKey(item.ExecutablePath)) && (startedByDevNpm(item)
      || backends.some((backend) => backend.ParentProcessId === item.ProcessId && backend.Started > item.Started)));
  const vite = entries.filter(({ Name, args }) => Name === "node.exe" && vitePaths.has(pathKey(args[1]))
    && args.some((arg, index) => arg === "--port" && args[index + 1] === "3000") && args.includes("--strictPort"));
  // Stop supervisors before workers. Otherwise the old Electron watchdog can
  // bind 7777 again while the next Electron is preparing its own backend.
  return launchers.length ? launchers : apps.length ? apps : [...backends, ...vite];
}

export function stopPreviousWindowsDevSession(checkout, {
  snapshot = listProcesses,
  stopTree = (pid) => killProcessTree(pid, "win32"),
} = {}) {
  let owned = ownedProcesses(checkout, snapshot());
  for (let attempt = 0; attempt < 3 && owned.length; attempt++) {
    for (const { ProcessId, Name } of owned) {
      console.log(`Stopping previous Electron dev process: ${Name} (PID ${ProcessId})`);
      stopTree(ProcessId);
    }
    owned = ownedProcesses(checkout, snapshot());
  }
  if (owned.length) {
    throw new Error(`Could not stop the previous Electron dev session (PID ${owned[0].ProcessId}). Quit it and try again.`);
  }
}
