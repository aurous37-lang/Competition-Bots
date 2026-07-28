// ============================================================
// Simulator — Multi-Timeframe Candle Aggregation
//
// Pure functions only — no DB calls, no side effects.
//
// Takes an array of 5-minute SimCandle[] and aggregates them
// into higher timeframe bars (15m, 30m, 1h, 4h).
// OHLCV semantics are preserved properly (first open, last
// close, max high, min low, sum volume).
// ============================================================

import type { SimCandle } from "./sim-db";

// ============================================================
// TYPES
// ============================================================

export interface TimeframeBar {
  timestamp: number;   // Unix epoch seconds (start of bar)
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  candle_count: number;  // how many 5m candles composed this bar
}

export type Timeframe = 15 | 30 | 60 | 240;

// ============================================================
// AGGREGATION
// ============================================================

/**
 * Aggregate 5-minute candles into a higher timeframe.
 * Groups candles into windows of `periodMinutes`, then
 * reduces each window into a single OHLCV bar.
 *
 * @param candles   Sorted oldest-first 5m candles
 * @param periodMinutes  Target timeframe in minutes (must be multiple of 5)
 */
export function aggregateCandles(candles: SimCandle[], periodMinutes: number): TimeframeBar[] {
  if (candles.length === 0) return [];

  const periodSeconds = periodMinutes * 60;
  const bars: TimeframeBar[] = [];

  // Align to the timeframe boundary for the first candle
  const firstTs = candles[0].timestamp;
  const barStart0 = Math.floor(firstTs / periodSeconds) * periodSeconds;

  let barStart = barStart0;
  let group: SimCandle[] = [];

  for (const candle of candles) {
    // If this candle belongs to the next bar, flush current group
    while (candle.timestamp >= barStart + periodSeconds) {
      if (group.length > 0) {
        bars.push(reduceGroup(group, barStart));
        group = [];
      }
      barStart += periodSeconds;
    }
    group.push(candle);
  }

  // Flush final group
  if (group.length > 0) {
    bars.push(reduceGroup(group, barStart));
  }

  return bars;
}

function reduceGroup(candles: SimCandle[], barTimestamp: number): TimeframeBar {
  return {
    timestamp: barTimestamp,
    open: candles[0].open,
    high: Math.max(...candles.map(c => c.high)),
    low: Math.min(...candles.map(c => c.low)),
    close: candles[candles.length - 1].close,
    volume: candles.reduce((sum, c) => sum + c.volume, 0),
    candle_count: candles.length,
  };
}

/**
 * Return the last `count` completed bars at the given timeframe.
 * "Completed" means the bar's time window is fully elapsed —
 * the current (partial) bar at the end of the candle slice is excluded.
 *
 * @param candles     Sorted 5m candle history (most recent at the end)
 * @param tf          Timeframe in minutes: 15, 30, 60, or 240
 * @param count       Number of bars to return
 */
export function getTimeframeBars(candles: SimCandle[], tf: Timeframe, count: number): TimeframeBar[] {
  const all = aggregateCandles(candles, tf);

  // Drop the last bar if it's incomplete (fewer candles than expected)
  const expectedCandles = tf / 5;
  const complete = all[all.length - 1]?.candle_count === expectedCandles
    ? all
    : all.slice(0, -1);

  return complete.slice(-count);
}

/**
 * Helper: extract just close prices from TimeframeBar[]
 */
export function barCloses(bars: TimeframeBar[]): number[] {
  return bars.map(b => b.close);
}

/**
 * Helper: extract (timestamp, high, low) tuples for pivot detection
 */
export function barPivots(bars: TimeframeBar[]): Array<{ ts: number; high: number; low: number; close: number }> {
  return bars.map(b => ({ ts: b.timestamp, high: b.high, low: b.low, close: b.close }));
}
