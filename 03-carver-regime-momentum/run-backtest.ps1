$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

if (-not (Test-Path -LiteralPath "node_modules")) {
  npm install
}

npx tsc -p simulator\tsconfig.json
node dist-simulator\simulator\run.js --coin mon --warmup 2025-11-25 --from 2026-01-01 --to 2026-05-11 --wallet 1000 --speed 0 --sizing equity --dca-armor --regime-momentum --momentum-profile lite --box-auto-adjust --settle-open
