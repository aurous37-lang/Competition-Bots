# 02 - Nash Vol Grid

Final result: `$1000 -> $1821.62`, `+82.16%`.

This variant adds `--vol-grid`, a 48h ATR/range adaptive grid that shifts the trading box, scales position behavior by realized volatility, and pairs with tuned DCA Armor. It came close to the winner by solving the same fixed-box problem from a volatility-first angle.

## Backtest

```powershell
.\run-backtest.ps1
```

Pinned command:

```powershell
node dist-simulator\simulator\run.js --coin mon --warmup 2025-11-25 --from 2026-01-01 --to 2026-05-11 --wallet 1000 --speed 0 --sizing equity --dca-armor --vol-grid --settle-open --allocator compound --dca-reserve 0 --dca-multiplier 3.0 --dca-rounds 7 --dca-frequency-hours 4 --dca-deployed-trigger 0.32 --dca-underwater-trigger 0.28 --dca-max-tx 300
```

Original report/database are in `results/`.
