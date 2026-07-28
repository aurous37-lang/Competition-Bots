// ============================================================
// Simulator — Pattern Engine
//
// Pure functions only — no DB calls, no side effects.
// No lookahead: only candles up to (and including) the current
// index are visible to the engine.
//
// Phase 1 signals (statistically robust, no OHLCV required
// beyond what 5m candles provide):
//
//   1. Trend structure  — pivot highs/lows across 3 timeframes
//   2. EMA slope        — EMA(9) direction per timeframe
//   3. MTF agreement    — do 15m / 30m / 1h all agree?
//
// Output: PatternAnalysis with direction, confidence (0-1),
// predicted target price, detected pattern labels, and which
// timeframes were analyzed.
// ============================================================

import { getTimeframeBars, barCloses, barPivots, type TimeframeBar } from "./multi-timeframe";
import type { SimCandle } from "./sim-db";

// ============================================================
// TYPES
// ============================================================

export interface PatternAnalysis {
  direction: "bullish" | "bearish" | "neutral";
  confidence: number;           // 0–1: fraction of timeframe/signal votes agreeing
  predicted_target: number;     // price target (box ceiling for bullish, floor for bearish)
  patterns: string[];           // e.g. ["ascending_trend_15m", "ema_slope_up_30m"]
  timeframes: string[];         // which timeframes were analyzable given candle count
  signal_count: number;         // raw signal vote count
  total_signals: number;        // total possible signals
}

interface BoxBounds {
  floor: number;
  ceiling: number;
}

// ============================================================
// SIGNAL 1 — TREND STRUCTURE (pivot highs/lows)
// ============================================================

/**
 * Classify trend direction from the last N bars by looking at
 * whether the last 3 pivot highs/lows are ascending, descending,
 * or mixed. Requires at least 5 bars.
 */
function detectTrendStructure(bars: TimeframeBar[], label: string): {
  direction: "bullish" | "bearish" | "neutral";
  pattern: string | null;
} {
  if (bars.length < 5) return { direction: "neutral", pattern: null };

  const pivots = barPivots(bars.slice(-10)); // look at last 10 bars for pivot context

  // Simple pivot detection: a bar is a pivot high if its high > neighbours
  // and a pivot low if its low < neighbours
  const pivotHighs: number[] = [];
  const pivotLows: number[] = [];

  for (let i = 1; i < pivots.length - 1; i++) {
    if (pivots[i].high > pivots[i - 1].high && pivots[i].high > pivots[i + 1].high) {
      pivotHighs.push(pivots[i].high);
    }
    if (pivots[i].low < pivots[i - 1].low && pivots[i].low < pivots[i + 1].low) {
      pivotLows.push(pivots[i].low);
    }
  }

  // Need at least 2 pivot highs and 2 pivot lows to classify
  if (pivotHighs.length < 2 || pivotLows.length < 2) {
    // Fall back to simple last-3-bar trend
    const recent = bars.slice(-4);
    const closes = recent.map(b => b.close);
    const ascending = closes.every((c, i) => i === 0 || c >= closes[i - 1]);
    const descending = closes.every((c, i) => i === 0 || c <= closes[i - 1]);

    if (ascending) return { direction: "bullish", pattern: `higher_closes_${label}` };
    if (descending) return { direction: "bearish", pattern: `lower_closes_${label}` };
    return { direction: "neutral", pattern: null };
  }

  const lastHighs = pivotHighs.slice(-3);
  const lastLows = pivotLows.slice(-3);

  const highsAscending = lastHighs.every((h, i) => i === 0 || h > lastHighs[i - 1]);
  const highsDescending = lastHighs.every((h, i) => i === 0 || h < lastHighs[i - 1]);
  const lowsAscending = lastLows.every((l, i) => i === 0 || l > lastLows[i - 1]);
  const lowsDescending = lastLows.every((l, i) => i === 0 || l < lastLows[i - 1]);

  if (highsAscending && lowsAscending) {
    return { direction: "bullish", pattern: `ascending_trend_${label}` };
  }
  if (highsDescending && lowsDescending) {
    return { direction: "bearish", pattern: `descending_trend_${label}` };
  }

  // Partial — check if just highs or just lows agree
  if (highsAscending) return { direction: "bullish", pattern: `higher_highs_${label}` };
  if (lowsAscending) return { direction: "bullish", pattern: `higher_lows_${label}` };
  if (highsDescending) return { direction: "bearish", pattern: `lower_highs_${label}` };
  if (lowsDescending) return { direction: "bearish", pattern: `lower_lows_${label}` };

  return { direction: "neutral", pattern: null };
}

// ============================================================
// SIGNAL 2 — EMA SLOPE
// ============================================================

/**
 * Simple EMA calculation (same algorithm as market.ts computeEMA)
 */
function computeEMA(prices: number[], period: number): number | null {
  if (prices.length < period) return null;
  const k = 2 / (period + 1);
  let ema = prices.slice(0, period).reduce((a, b) => a + b, 0) / period;
  for (let i = period; i < prices.length; i++) {
    ema = prices[i] * k + ema * (1 - k);
  }
  return ema;
}

/**
 * Detect whether EMA(9) is sloping up or down on the given bars.
 * Compares current EMA to EMA calculated without the last bar.
 */
function detectEmaSlope(bars: TimeframeBar[], label: string): {
  direction: "bullish" | "bearish" | "neutral";
  pattern: string | null;
} {
  if (bars.length < 10) return { direction: "neutral", pattern: null };

  const closes = barCloses(bars);
  const currentEma = computeEMA(closes, 9);
  const previousEma = computeEMA(closes.slice(0, -1), 9);

  if (currentEma == null || previousEma == null) return { direction: "neutral", pattern: null };

  if (currentEma > previousEma * 1.0001) {
    return { direction: "bullish", pattern: `ema_slope_up_${label}` };
  }
  if (currentEma < previousEma * 0.9999) {
    return { direction: "bearish", pattern: `ema_slope_down_${label}` };
  }
  return { direction: "neutral", pattern: null };
}

// ============================================================
// MAIN ANALYZER
// ============================================================

/**
 * Analyze patterns across 15m, 30m, and 1h timeframes.
 * Uses only candles up to the current index (no lookahead).
 *
 * @param candles   All available candles up to and including current bar
 * @param box       Box bounds for price target projection
 */
export function analyzePatternsMultiTimeframe(
  candles: SimCandle[],
  box: BoxBounds
): PatternAnalysis {
  const noSignal: PatternAnalysis = {
    direction: "neutral",
    confidence: 0,
    predicted_target: (box.floor + box.ceiling) / 2,
    patterns: [],
    timeframes: [],
    signal_count: 0,
    total_signals: 0,
  };

  if (candles.length < 12) {
    // Need at least 1 hour of 5m candles for a 1h bar
    return noSignal;
  }

  // ─── Get timeframe bars (completed bars only) ───────────────
  const bars15m = getTimeframeBars(candles, 15, 20);
  const bars30m = getTimeframeBars(candles, 30, 15);
  const bars1h = getTimeframeBars(candles, 60, 12);

  const availableTimeframes: string[] = [];
  if (bars15m.length >= 5) availableTimeframes.push("15m");
  if (bars30m.length >= 5) availableTimeframes.push("30m");
  if (bars1h.length >= 5) availableTimeframes.push("1h");

  if (availableTimeframes.length === 0) return noSignal;

  // ─── Run signals per timeframe ────────────────────────────────
  type SignalDir = "bullish" | "bearish" | "neutral";

  interface TfSignals {
    trend: { direction: SignalDir; pattern: string | null };
    ema: { direction: SignalDir; pattern: string | null };
  }

  const tfResults: Record<string, TfSignals> = {};

  if (bars15m.length >= 5) {
    tfResults["15m"] = {
      trend: detectTrendStructure(bars15m, "15m"),
      ema: detectEmaSlope(bars15m, "15m"),
    };
  }
  if (bars30m.length >= 5) {
    tfResults["30m"] = {
      trend: detectTrendStructure(bars30m, "30m"),
      ema: detectEmaSlope(bars30m, "30m"),
    };
  }
  if (bars1h.length >= 5) {
    tfResults["1h"] = {
      trend: detectTrendStructure(bars1h, "1h"),
      ema: detectEmaSlope(bars1h, "1h"),
    };
  }

  // ─── Tally votes ──────────────────────────────────────────────
  let bullishVotes = 0;
  let bearishVotes = 0;
  let totalVotes = 0;
  const patterns: string[] = [];

  for (const [, signals] of Object.entries(tfResults)) {
    for (const sig of [signals.trend, signals.ema]) {
      totalVotes++;
      if (sig.direction === "bullish") {
        bullishVotes++;
        if (sig.pattern) patterns.push(sig.pattern);
      } else if (sig.direction === "bearish") {
        bearishVotes++;
        if (sig.pattern) patterns.push(sig.pattern);
      }
    }
  }

  // ─── MTF agreement bonus ─────────────────────────────────────
  // If all available timeframes trend signal agrees, add bonus vote
  const trendDirs = Object.values(tfResults).map(s => s.trend.direction);
  const allBullish = trendDirs.length >= 2 && trendDirs.every(d => d === "bullish");
  const allBearish = trendDirs.length >= 2 && trendDirs.every(d => d === "bearish");

  if (allBullish) {
    bullishVotes++;
    totalVotes++;
    patterns.push("mtf_agreement_bullish");
  } else if (allBearish) {
    bearishVotes++;
    totalVotes++;
    patterns.push("mtf_agreement_bearish");
  }

  // ─── Determine direction and confidence ──────────────────────
  if (totalVotes === 0) return noSignal;

  let direction: SignalDir;
  let majorityVotes: number;

  if (bullishVotes > bearishVotes) {
    direction = "bullish";
    majorityVotes = bullishVotes;
  } else if (bearishVotes > bullishVotes) {
    direction = "bearish";
    majorityVotes = bearishVotes;
  } else {
    direction = "neutral";
    majorityVotes = 0;
  }

  const confidence = totalVotes > 0 ? majorityVotes / totalVotes : 0;

  // Require at least 50% agreement to commit to a direction
  const finalDirection: SignalDir = confidence >= 0.5 ? direction : "neutral";

  // ─── Predicted target ────────────────────────────────────────
  const currentPrice = candles[candles.length - 1].close;
  let predicted_target: number;

  if (finalDirection === "bullish") {
    predicted_target = box.ceiling;
  } else if (finalDirection === "bearish") {
    predicted_target = box.floor;
  } else {
    // Neutral: mid-box
    predicted_target = (box.floor + box.ceiling) / 2;
    // Bias toward current price if outside box
    if (currentPrice > box.ceiling || currentPrice < box.floor) {
      predicted_target = currentPrice;
    }
  }

  return {
    direction: finalDirection,
    confidence: Math.round(confidence * 100) / 100,
    predicted_target,
    patterns,
    timeframes: availableTimeframes,
    signal_count: majorityVotes,
    total_signals: totalVotes,
  };
}
