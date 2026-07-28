# Monad Bot Contest Variants - 2026-05-11

An experiment archive for comparing five winning and placing Monad trading-bot
configurations against the same historical simulation window. The variants
cover meta-adaptive, volatility-grid, regime/momentum, compound-allocation, and
DCA-anchor strategies.

Each numbered folder is a reproducible snapshot containing:

- the TypeScript simulator source and compiled `dist-simulator` output;
- a `run-backtest.ps1` launcher with that strategy's exact command-line flags;
- the matching Jan 1-May 11, 2026 backtest artifacts under `results/`; and
- a strategy-specific README describing the configuration.

The results are historical simulations, not guarantees of future performance.

## Leaderboard

| Rank | Folder | Strategy | Final | Return | Trades |
|---:|---|---|---:|---:|---:|
| 1 | `01-pauli-c5-meta-winner` | C5 meta adaptive box + compound allocator | $1855.16 | +85.52% | 421 |
| 2 | `02-nash-vol-grid` | Volatility adaptive grid + tuned DCA Armor | $1821.62 | +82.16% | 228 |
| 3 | `03-carver-regime-momentum` | Regime/momentum overlay + box auto-adjust | $1653.86 | +65.39% | 706 |
| 4 | `04-faraday-compound-allocator` | Aggressive compound allocator | $1632.38 | +63.24% | 217 |
| 5 | `05-epicurus-dca-anchor-v3` | DCA Anchor V3 + Armor | $1405.43 | +40.54% | 381 |

## How To Rerun

From any variant folder:

```powershell
.\run-backtest.ps1
```

The script runs `npm install` if dependencies are missing, compiles TypeScript, then runs that variant's pinned simulator command.
