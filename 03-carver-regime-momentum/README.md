# 03 - Carver Regime Momentum

Final result: `$1000 -> $1653.86`, `+65.39%`.

This variant adds a regime/momentum overlay using multi-window trend, EMA trend, range, and range-position context. The winning profile was `lite`, which scaled entries and take-profit behavior without choking DCA Armor.

## Backtest

```powershell
.\run-backtest.ps1
```

Pinned command:

```powershell
node dist-simulator\simulator\run.js --coin mon --warmup 2025-11-25 --from 2026-01-01 --to 2026-05-11 --wallet 1000 --speed 0 --sizing equity --dca-armor --regime-momentum --momentum-profile lite --box-auto-adjust --settle-open
```

Original report/database are in `results/`.
