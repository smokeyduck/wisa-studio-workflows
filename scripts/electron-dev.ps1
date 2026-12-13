#!/usr/bin/env pwsh
param(
    [string]$WebDevServerUrl = $env:NT_WEB_DEV_SERVER_URL
)

if (-not $WebDevServerUrl) {
    $WebDevServerUrl = "http://127.0.0.1:3000"
}

$ErrorActionPreference = "Stop"
$WebProc = $null

function Stop-WebServer {
    if ($WebProc -and -not $WebProc.HasExited) {
        # Stop the tree, not only npm.cmd, which would orphan Vite.
        & taskkill /PID $WebProc.Id /T /F 2>$null | Out-Null
    }
}

# Conda is optional — only Python nodes need it, and the backend starts
# without Python support when no environment is active (server.ts warns and
# continues). Mirrors scripts/electron-dev.sh, which has no conda check.
if ($env:CONDA_PREFIX) {
    Write-Host "Detected conda environment: $($env:CONDA_DEFAULT_ENV)"
} else {
    Write-Host "No conda environment active - Python nodes will be unavailable. Run 'conda activate <env>' first to enable them." -ForegroundColor Yellow
}

Write-Host "Building stale backend workspaces..."
node scripts/build-stale-websocket-workspaces.mjs --electron
if ($LASTEXITCODE -ne 0) {
    Write-Error "ERROR: Backend workspace build failed."
    exit 1
}

try {
    Write-Host "Starting web Vite server on $WebDevServerUrl..."
    $WebUri = [Uri]$WebDevServerUrl
    $WebDir = Join-Path $PSScriptRoot "..\web"
    # Share the console so Vite's output and startup errors stay visible.
    $WebProc = Start-Process -FilePath "npm.cmd" -ArgumentList @(
        "run", "dev", "--", "--host", $WebUri.Host, "--port", "$($WebUri.Port)", "--strictPort"
    ) -WorkingDirectory $WebDir -NoNewWindow -PassThru

    Write-Host "Building Electron main/preload bundle while Vite starts..."
    npm.cmd --prefix electron run vite:build
    if ($LASTEXITCODE -ne 0) {
        throw "Electron main/preload build failed (exit $LASTEXITCODE)."
    }

    Write-Host "Waiting for Vite server..."
    $Deadline = [DateTime]::UtcNow.AddMinutes(5)
    $Ready = $false
    while ([DateTime]::UtcNow -lt $Deadline) {
        if ($WebProc.HasExited) {
            throw "Vite exited before it was ready (exit $($WebProc.ExitCode))."
        }
        try {
            $Response = Invoke-WebRequest -Uri $WebDevServerUrl -Method HEAD -UseBasicParsing -TimeoutSec 2
            if ($Response.StatusCode -eq 200) {
                $Ready = $true
                break
            }
        } catch {
            Start-Sleep -Milliseconds 500
        }
    }
    if (-not $Ready -or $WebProc.HasExited) {
        throw "Vite server did not become ready at $WebDevServerUrl."
    }

    Write-Host "Starting Electron in dev mode..."
    $env:NT_ELECTRON_DEV_MODE = "1"
    $env:NT_WEB_DEV_SERVER_URL = $WebDevServerUrl
    npm.cmd --prefix electron run start:devmode
    exit $LASTEXITCODE
} finally {
    Stop-WebServer
}
