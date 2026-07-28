# 01 - Pauli C5 Meta Winner

Final result: `$1000 -> $1855.16`, `+85.52%`.

This is the recovered winning contest variant. It uses the C5 meta strategy, compound allocation, adaptive box behavior, historical window weighting, tuned slower DCA Armor, and final settlement. The main edge was continuing to trade after MON drifted above the original fixed box.

Recovered C5 compound defaults:

| Setting | Value |
|---|---:|
| Entry size multiplier | `0.78` |
| Armor reserve floor | `0.02` |
| Armor multiplier | `2.8` |
| Armor rounds | `7` |
| Armor cadence | `11.2h` |
| Armor deployed trigger | `0.34` |
| Armor underwater trigger | `0.30` |
| Armor max ticket | `$225` |

## Backtest

```powershell
.\run-backtest.ps1
```

Pinned command:

```powershell
node dist-simulator\simulator\run.js --coin mon --warmup 2025-11-25 --from 2026-01-01 --to 2026-05-11 --wallet 1000 --speed 0 --sizing equity --c5-meta --allocator compound
```

Original report/database are in `results/`.
