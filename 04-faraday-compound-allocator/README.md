# 04 - Faraday Compound Allocator

Final result: `$1000 -> $1632.38`, `+63.24%`.

This variant focuses on capital allocation. It raises allowable heat, sizes from marked equity, recycles profits into larger future entries, and removes the Armor reserve so DCA can deploy faster and heavier during recoverable drawdowns.

## Backtest

```powershell
.\run-backtest.ps1
```

Pinned command:

```powershell
node dist-simulator\simulator\run.js --coin mon --warmup 2025-11-25 --from 2026-01-01 --to 2026-05-11 --wallet 1000 --speed 0 --sizing equity --dca-armor --allocator compound --regime-momentum --momentum-profile balanced
```

Original report/database are in `results/`.
