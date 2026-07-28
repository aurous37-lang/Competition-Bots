# CrabTrap Backtesting Simulator — Overview

## What This Is

A standalone backtesting system that replays historical MON price data through two parallel engines:

1. **Simulator** — runs the same entry/exit strategy logic as the live MonLoop, as if it had been trading during that time period
2. **Prediction Engine** — generates a directional forecast (bullish / bearish / neutral) for every trade the simulator takes, and scores itself win or loss when the position closes

Neither engine cheats. At each bar, both can only see candles that existed at that moment in time. No lookahead.

The goal is to establish a baseline: how well does the current strategy perform historically, and how accurate is the pattern engine's directional calls? Once both have track records, improvements to the prediction engine can be evaluated before they touch live trading logic.

---

## Rationale

### Why a Separate Simulator Folder?

The live MonLoop is a production system managing real money. Backtesting code has no place in that critical path. The `simulator/` folder is completely self-contained — it imports pure utility functions from the live codebase (indicators, config loaders) but never touches the live trading database or any live network calls.

### Why Not Use the Live Strategy Code Directly?

The live `evaluateEntry` and `evaluateExit` functions in `strategy.ts` query the live SQLite database directly (to check open positions, tier counts, exposure). Wiring those into a simulator would require DB isolation hacks.

Instead, `sim-strategy.ts` reimplements the same entry/exit logic with the same parameter profiles, but takes positions as an argument rather than fetching them from a DB. This keeps the simulator's behavior faithful to the live loop while remaining fully self-contained.

The regime profiles (`TIGHT`, `NORMAL`, `VOLATILE`) and all numeric parameters are copied verbatim from `strategy.ts`. If the live strategy changes, `sim-strategy.ts` should be updated to match.

### Why a Separate "Main Candles DB"?

Fetching 3+ months of 5-minute candles from Coinbase takes ~87 paginated API requests. That's a one-time cost. Once done, every future simulation run reads from the local SQLite file instantly — no network calls, no rate limits, no waiting.

The main candles DB (`~/.competition-simulator/simulator/data/main-simulator-db-mon.sqlite`) is the canonical historical record. It is never written to during a simulation run — only by the data loader. This makes it safe to run multiple simulations in parallel against the same data.

### Why a Per-Run DB + Markdown Report?

Each simulation run gets its own timestamped SQLite file and a companion markdown report. This means:

- You can compare runs side-by-side (different date ranges, different box configs, different starting wallets)
- The raw data (every trade, every prediction) is queryable via any SQLite browser
- The markdown gives a human-readable summary you can read and share without any tooling

### Why Store 3 Months of Warmup Data?

Technical indicators need history to be meaningful. RSI requires 14+ bars, EMA(21) requires 21+ bars, and the multi-timeframe pattern engine needs at least 12 five-minute candles to form a single 1-hour bar. Without warmup data, the first several hours of simulation would produce degenerate indicator values and every entry would be blocked by "insufficient data."

By loading data starting 2 months before the test window, the first simulated trade fires with fully-calibrated indicators — the same conditions as a live bot that has been running for months.

The 3-month storage policy (configured in `simulator-config.json`) is a rolling window. The main DB will grow ~5MB per 3 months of 5m data, which is negligible.

---

## Architecture

```
simulator/
  data-loader.ts       Coinbase API pagination → main candles DB
  sim-db.ts            DB schemas: main candles DB + per-run results DB
  multi-timeframe.ts   Pure: aggregate 5m candles → 15m / 30m / 1h bars
  pattern-engine.ts    Pure: trend structure + EMA slope + MTF agreement → PatternAnalysis
  sim-strategy.ts      Sim-aware entry/exit evaluation (same logic as live loop, no DB calls)
  sim-executor.ts      Virtual wallet + position tracking, writes sim_trades to run DB
  prediction-sim.ts    Saves predictions at trade open, resolves win/loss at close
  replay-engine.ts     Time-compressed loop: warmup phase then test phase
  report.ts            Reads run DB → generates markdown summary
  run.ts               CLI entrypoint
  tsconfig.json        Compiles to dist-simulator/ (separate from live loop dist/)
  simulator-config.json  Default settings (created on first run in ~/.competition-simulator/simulator/)
```

### Data Flow

```
Coinbase API
    │
    ▼  (data-loader, run once)
main-simulator-db-mon.sqlite
    │
    ▼  (replay-engine reads, never writes)
┌───────────────────────────────────────┐
│  Warmup Phase                         │
│  Candles processed, no trades         │
│  Indicators fill up their history     │
└───────────────────────────────────────┘
    │
    ▼
┌───────────────────────────────────────┐
│  Test Phase (1 candle per second)     │
│                                       │
│  For each candle:                     │
│    1. Build market + indicators       │
│    2. Check exit signals (open pos)   │
│    3. Check entry signal              │
│    4. Run prediction engine           │
│    5. Write trades + predictions      │
│       to per-run DB                   │
└───────────────────────────────────────┘
    │
    ▼
sim-mon-{from}_{to}-{ts}.sqlite  ←── per-run trades + predictions
sim-mon-{from}_{to}-{ts}.md      ←── human-readable report
```

---

## Pattern Engine — Phase 1 Signals

Three signals, each evaluated independently on 15m, 30m, and 1h timeframes:

### 1. Trend Structure
Identifies pivot highs and lows over the last 10 bars of each timeframe. If both pivot highs and pivot lows are ascending, the signal votes bullish. If both are descending, it votes bearish. Mixed or insufficient pivots vote neutral.

Fallback when pivot count is insufficient: compares the last 4 bars' close prices for simple ascending/descending pattern.

### 2. EMA Slope
Computes EMA(9) on the close prices of each timeframe's bars, comparing the current EMA to the previous bar's EMA. A rising EMA votes bullish; a falling EMA votes bearish.

This uses the same EMA algorithm as the live loop (`market.ts computeEMA`).

### 3. MTF Agreement (bonus signal)
If all available timeframe trend signals vote in the same direction, one additional bonus vote is added. This rewards strong cross-timeframe conviction and increases confidence when all lenses agree.

### Confidence and Direction
Each timeframe contributes 2 votes (trend + EMA). With 3 timeframes + the MTF bonus, the maximum is 7 votes. Confidence = majority votes / total votes. A direction requires ≥ 50% agreement to be called; otherwise the result is neutral.

### Predicted Target
- Bullish: box ceiling
- Bearish: box floor
- Neutral: midpoint of box

### Win/Loss Scoring
A prediction is resolved when its associated trade closes:
- Bullish prediction + trade exits above entry = **win**
- Bullish prediction + trade exits below entry = **loss**
- Bearish prediction + trade exits below entry = **win**
- Bearish prediction + trade exits above entry = **loss**
- Neutral prediction = **unscored** (excluded from accuracy calculation)

---

## Files That Are NOT Changed

The simulator is purely additive. The following live trading files are untouched:

- `src/trading/MonLoop/strategy.ts`
- `src/trading/MonLoop/guards.ts`
- `src/trading/MonLoop/loop.ts`
- `src/trading/MonLoop/pattern-db.ts`
- `src/trading/MonLoop/market.ts`
- `trading-config.example.json`
- `~/.competition-simulator/trading/trading.db` (live DB — never touched)

---

## Known Limitations (Phase 1)

- **Volume data** — 24h volume in simulation is computed as the sum of per-candle volumes × price over the last 288 bars. This is Coinbase-exchange volume only, not total market volume. The live loop's volume kill switch is calibrated against total market volume (CoinGecko). Volume signals and volume kill switches in the simulator will behave differently from the live loop. This is acceptable for a first baseline.

- **VWAP** — computed from candle volumes (high × low × close / 3 × volume), which is correct in structure but uses Coinbase-only volume rather than the full market's. The live loop uses the same approach, so the comparison is internally consistent.

- **Box config** — the simulator reads `~/.competition-simulator/trading-config.json` for box floor/ceiling. If you changed the box parameters since the test period, the simulation will use current parameters against historical data, not the parameters that were live at the time. Future work: snapshot box config changes over time.

- **Pattern engine uses close prices for high/low approximation in `getTimeframeBars`** — when a timeframe bar has fewer 5m candles than expected (incomplete bar at the current edge), the bar is excluded. The high/low of aggregated bars are the true high/low across all constituent 5m candles (correct OHLCV semantics).

- **No DCA Armor** — the live loop has a DCA armor system that dollar-cost-averages into underwater positions. This is not simulated. Positions hold at their original entry price until an exit condition fires.

- **Tier demotion as non-trade** — when a Quick Flip demotes to Mid Rider (or Mid Rider to Bag Holder) because it's underwater past its time limit, the simulator updates the role and continues holding rather than closing. This matches the live loop's "no-loss" policy.
