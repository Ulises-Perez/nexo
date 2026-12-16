# Local-first checks for Nexo. Run before committing or deploying anything.
$ErrorActionPreference = 'Stop'
$env:BROWSERSLIST_IGNORE_OLD_DATA = '1'
$root = Split-Path -Parent $PSScriptRoot

function Step($name, $dir, [scriptblock]$action) {
    Write-Host "==> $name" -ForegroundColor Cyan
    Push-Location (Join-Path $root $dir)
    try {
        & $action
        if ($LASTEXITCODE -ne 0) { throw "$name failed (exit $LASTEXITCODE)" }
    } finally {
        Pop-Location
    }
}

Step 'Backend build' 'nexo-backend' { npm.cmd run build }
Step 'Desktop typecheck + build' 'nexo-desktop' { npm.cmd run build }
Step 'Worker typecheck' 'nexo-cloudflare-worker' { npx.cmd tsc --noEmit }

Write-Host 'All local checks passed.' -ForegroundColor Green
