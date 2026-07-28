# 05 - Epicurus DCA Anchor V3

Final result: `$1000 -> $1405.43`, `+40.54%`.

This variant improves the DCA Anchor idea. It gives anchors a separate 4% budget, excludes them from normal/Armor slot accounting, targets deeper local-low breakdowns, and uses reserved anchor capital to rescue only the worst stuck position when the basket close is strongly net profitable.

## Backtest

```powershell
.\run-backtest.ps1
```

Pinned command:

```powershell
node dist-simulator\simulator\run.js --coin mon --warmup 2025-11-25 --from 2026-01-01 --to 2026-05-11 --wallet 1000 --speed 0 --sizing equity --dca-armor --dca-anchor
```

Original report/database are in `results/`.
