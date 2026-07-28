# CrabTrap Simulator — Startup Guide

## Prerequisites

- Node.js installed (same environment as the live loop)
- `npm install` completed in the project root
- `~/.competition-simulator/trading-config.json` exists (the live loop requires this too)
- Internet access for the initial candle data load

---

## Step 1 — Load Historical Candle Data

This step fetches MON 5-minute OHLCV candles from Coinbase and stores them locally. You only do this once. After that, `--sync` keeps it current.

```bash
npm run sim:setup -- --from 2026-01-01
```

This fetches all candles from January 1, 2026 through today and stores them in:
```
~/.competition-simulator/simulator/data/main-simulator-db-mon.sqlite
```

To specify an end date:
```bash
npm run sim:setup -- --from 2026-01-01 --to 2026-04-29
```

**Expected output:**
```
[data-loader] Loading MON candles from 2026-01-01 → 2026-04-29
[data-loader] Batch 1: fetched 300, inserted 300 | total: 300 new | 3%
[data-loader] Batch 2: fetched 300, inserted 300 | total: 600 new | 6%
...
[data-loader] Done: 25200 new candles inserted (87 batches) in 58.3s
```

This takes roughly 60–90 seconds due to Coinbase API rate-limit courtesy delays (600ms between requests). You will not need to do this again.

---

## Step 2 — Run a Simulation

```bash
npm run sim -- --from 2026-03-02
```

This runs a full simulation from March 2 through today, using January 1 as the warmup start (loaded in Step 1).

**Output files created in `~/.competition-simulator/simulator/runs/`:**
- `sim-mon-20260302_20260429-{ts}.sqlite` — full results database
- `sim-mon-20260302_20260429-{ts}.md` — human-readable report

---

## All Options

### `run.js` flags

| Flag | Default | Description |
|---|---|---|
| `--from DATE` | `2026-03-02` | Start of test period (ISO date: `YYYY-MM-DD`) |
| `--to DATE` | today | End of test period |
| `--warmup DATE` | `2026-01-01` | Start of warmup period (must be before `--from`) |
| `--wallet AMOUNT` | `600` | Starting USDC balance in dollars |
| `--coin SYMBOL` | `mon` | Coin to simulate (determines which main DB to use) |
| `--speed MS` | `0` | Milliseconds per candle. `0` = max speed, `1000` = 1 candle/sec |
| `--verbose` | off | Print every buy and sell to the terminal |

### `data-loader.js` flags (used by `sim:setup` and `sim:sync`)

| Flag | Description |
|---|---|
| `--from DATE` | Start date for backfill |
| `--to DATE` | End date for backfill (default: today) |
| `--coin SYMBOL` | Coin name (default: `mon`) |
| `--sync` | Append only candles newer than latest stored (no `--from` needed) |

---

## Common Workflows

### Run a simulation at max speed (no delay):
```bash
npm run sim -- --from 2026-03-02 --speed 0
```

### Run a simulation with verbose trade-by-trade output:
```bash
npm run sim -- --from 2026-03-02 --verbose
```

### Run with a different starting wallet:
```bash
npm run sim -- --from 2026-03-02 --wallet 1000
```

### Test a shorter window:
```bash
npm run sim -- --from 2026-04-01 --to 2026-04-28 --warmup 2026-01-01
```

### Keep the main candles DB current (run weekly or before each sim):
```bash
npm run sim:sync
```

### Regenerate a report from an existing run DB without re-simulating:
```bash
npm run sim:build
node dist-simulator/simulator/run.js --report ~/.competition-simulator/simulator/runs/sim-mon-20260302_20260429-1234567890.sqlite
```

---

## Simulator Config

On first run, a config file is created at:
```
~/.competition-simulator/simulator/simulator-config.json
```

Default contents:
```json
{
  "coin": "mon",
  "starting_wallet_usd": 600,
  "warmup_from": "2026-01-01",
  "default_test_from": "2026-03-02",
  "replay_speed_ms": 0
}
```

CLI flags override config values. Edit this file to change the defaults permanently (e.g., to update `default_test_from` as you roll forward in time).

---

## Understanding the Report

Each simulation run produces a `.md` file with three sections:

### Simulator Results
Covers what the strategy **would have done**: total trades, win rate, total P&L, profit factor, max drawdown, average hold time, exit reason breakdown (take profit vs trailing stop vs time exit), and a breakdown by position tier (Quick Flip / Mid Rider / Bag Holder).

### Prediction Engine Results
Covers how accurate the pattern engine's directional calls were:
- **Accuracy** — of all bullish/bearish predictions that resolved, what % were correct
- **By Direction** — does the engine do better on bullish calls vs bearish calls?
- **By Confidence Level** — are high-confidence predictions actually more accurate? (They should be if the signals are meaningful)
- **Alignment with trade outcome** — out of all predictions, how often did the engine agree with how the trade actually resolved?

### Per-Trade Detail
A table of every closed trade showing entry/exit dates, role, P&L, and the prediction that was attached to it — direction, confidence level, and final result.

---

## File Locations

| File | Path |
|---|---|
| Main candles DB | `~/.competition-simulator/simulator/data/main-simulator-db-mon.sqlite` |
| Per-run DB | `~/.competition-simulator/simulator/runs/sim-mon-{from}_{to}-{ts}.sqlite` |
| Per-run report | `~/.competition-simulator/simulator/runs/sim-mon-{from}_{to}-{ts}.md` |
| Simulator config | `~/.competition-simulator/simulator/simulator-config.json` |
| Build output | `dist-simulator/` (project root, gitignored) |

---

## Troubleshooting

### "No candles found between X and Y. Run data-loader first."
The main candles DB either doesn't exist or doesn't cover the requested date range. Run:
```bash
npm run sim:setup -- --from 2026-01-01
```

### "No trading-config.json found."
The simulator reads box config and strategy config from `~/.competition-simulator/trading-config.json`. Make sure this file exists (the `setup.js` script creates it from the example).

### Simulation produces zero trades
Check that the date range falls within the loaded candle data. If the test window starts before the main DB's earliest candle, there is no data to trade on. Check what's in the DB:
```bash
sqlite3 ~/.competition-simulator/simulator/data/main-simulator-db-mon.sqlite \
  "SELECT datetime(MIN(timestamp), 'unixepoch'), datetime(MAX(timestamp), 'unixepoch'), COUNT(*) FROM sim_candles"
```

### Prediction accuracy looks too low / all neutral
The prediction engine requires at least 12 five-minute candles for a 1h bar and at least 5 completed bars at each timeframe for pattern detection. Very short test windows (less than a few days) will produce many neutral predictions because there is insufficient warmup bar history even after the warmup phase. Ensure `--warmup` is at least 30 days before `--from`.

### Build errors after updating the live codebase
If changes were made to `strategy.ts` parameter values (regime profiles, tier limits), update the matching constants in `simulator/sim-strategy.ts` to keep the simulation faithful.

---

## What Comes Next

Once the simulator has a baseline, the next step is wiring the same prediction engine into the **live loop as a shadow system** — making predictions on every live trade without acting on them, storing results in `mon_predictions`, and tracking real-world accuracy over time. See the shadow prediction engine plan for details.

The simulation baseline gives us the expected accuracy floor before the live shadow engine starts collecting data.
