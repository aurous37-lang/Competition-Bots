// ============================================================
// Simulator — Volatility-Adaptive Grid Helpers
//
// Builds an opt-in adaptive trading box and per-bar grid controls
// from recent ATR/range movement. The goal is to compound mean
// reversion while spacing entries wider during chop/freefall.
// ============================================================

import type { SimCandle, SimTrade } from "./sim-db";
import type { SimBoxConfig } from "./sim-strategy";

export type VolGridRegime = "dead" | "calm" | "normal" | "active" | "shock";

export interface SimVolGridContext {
  enabled: true;
  atr_pct: number;
  realized_pct: number;
  range_24h_pct: number;
  trend_1h_pct: number;
  trend_6h_pct: number;
  efficiency_ratio: number;
  regime: VolGridRegime;
  entry_spacing_pct: number;
  cooldown_minutes: number;
  size_multiplier: number;
  tp_multiplier: number;
  trail_multiplier: number;
  dip_min_multiplier: number;
  dip_max_multiplier: number;
  max_exposure_pct: number;
  last_entry_ts: number | null;
}

export interface SimVolGridState {
  box: SimBoxConfig;
  last_box_adjust_ts: number | null;
  last_entry_ts: number | null;
  box_shifts: number;
}

const BOX_ADJUST_INTERVAL_SECONDS = 60 * 60;
const BOX_LOOKBACK_BARS = 576; // 48h of 5m candles
const MAX_BOX_SHIFT_PCT = 5;

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function avg(values: number[]): number {
  return values.length > 0 ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
}

function computeAtrPct(candles: SimCandle[], period = 48): number {
  if (candles.length < 2) return 0;

  const start = Math.max(1, candles.length - period);
  const trs: number[] = [];

  for (let i = start; i < candles.length; i++) {
    const candle = candles[i];
    const prevClose = candles[i - 1].close;
    trs.push(Math.max(
      candle.high - candle.low,
      Math.abs(candle.high - prevClose),
      Math.abs(candle.low - prevClose)
    ));
  }

  const current = candles[candles.length - 1].close;
  return current > 0 ? (avg(trs) / current) * 100 : 0;
}

function computeRealizedPct(candles: SimCandle[], period = 72): number {
  if (candles.length < 2) return 0;

  const start = Math.max(1, candles.length - period);
  const returns: number[] = [];

  for (let i = start; i < candles.length; i++) {
    const prev = candles[i - 1].close;
    if (prev > 0) returns.push(((candles[i].close - prev) / prev) * 100);
  }

  if (returns.length === 0) return 0;
  const mean = avg(returns);
  const variance = avg(returns.map(value => (value - mean) ** 2));
  return Math.sqrt(variance) * Math.sqrt(returns.length);
}

function pctChange(candles: SimCandle[], bars: number): number {
  if (candles.length <= bars) return 0;
  const current = candles[candles.length - 1].close;
  const prior = candles[candles.length - 1 - bars].close;
  return prior > 0 ? ((current - prior) / prior) * 100 : 0;
}

function computeEfficiencyRatio(candles: SimCandle[], period = 72): number {
  if (candles.length <= period) return 0;

  const start = candles.length - 1 - period;
  const netMove = Math.abs(candles[candles.length - 1].close - candles[start].close);
  let path = 0;

  for (let i = start + 1; i < candles.length; i++) {
    path += Math.abs(candles[i].close - candles[i - 1].close);
  }

  return path > 0 ? clamp(netMove / path, 0, 1) : 0;
}

function limitShift(current: number, target: number): number {
  if (current <= 0) return target;
  return clamp(target, current * (1 - MAX_BOX_SHIFT_PCT / 100), current * (1 + MAX_BOX_SHIFT_PCT / 100));
}

export function createVolGridState(initialBox: SimBoxConfig): SimVolGridState {
  return {
    box: { ...initialBox },
    last_box_adjust_ts: null,
    last_entry_ts: null,
    box_shifts: 0,
  };
}

export function computeVolGridContext(history: SimCandle[], lastEntryTs: number | null): SimVolGridContext {
  const current = history[history.length - 1];
  const currentPrice = current?.close || 0;
  const window24h = history.slice(-288);
  const atrPct = computeAtrPct(history, 48);
  const realizedPct = computeRealizedPct(history, 72);
  const range24hPct = window24h.length > 0 && currentPrice > 0
    ? ((Math.max(...window24h.map(c => c.high)) - Math.min(...window24h.map(c => c.low))) / currentPrice) * 100
    : 0;
  const trend1h = pctChange(history, 12);
  const trend6h = pctChange(history, 72);
  const efficiency = computeEfficiencyRatio(history, 72);

  let regime: VolGridRegime = "normal";
  if (trend1h <= -3.5 || (trend6h <= -7 && realizedPct >= 3.5)) regime = "shock";
  else if (atrPct < 0.32 && range24hPct < 6.5) regime = "dead";
  else if (atrPct < 0.40 && range24hPct < 8.0) regime = "calm";
  else if (atrPct >= 0.58 || range24hPct >= 11.5 || realizedPct >= 3.7) regime = "active";

  const baseSpacing = clamp(atrPct * 0.35, 0.08, 0.35);
  const baseCooldown = regime === "dead" ? 5 : regime === "shock" ? 5 : 0;

  let sizeMultiplier = 1.08;
  let tpMultiplier = 1.0;
  let trailMultiplier = 1.0;
  let dipMinMultiplier = 1.0;
  let dipMaxMultiplier = 1.0;
  let maxExposurePct = 96;
  let spacing = baseSpacing;

  switch (regime) {
    case "dead":
      sizeMultiplier = 0.95;
      tpMultiplier = 0.82;
      trailMultiplier = 0.82;
      dipMinMultiplier = 1.12;
      dipMaxMultiplier = 0.92;
      maxExposurePct = 90;
      spacing = Math.max(baseSpacing, 0.25);
      break;
    case "calm":
      sizeMultiplier = 1.00;
      tpMultiplier = 0.90;
      trailMultiplier = 0.90;
      dipMinMultiplier = 1.04;
      maxExposurePct = 94;
      spacing = Math.max(baseSpacing, 0.18);
      break;
    case "active":
      sizeMultiplier = efficiency > 0.42 && trend6h > 0 ? 1.20 : 1.28;
      tpMultiplier = 1.10;
      trailMultiplier = 1.08;
      dipMinMultiplier = 0.95;
      dipMaxMultiplier = 1.15;
      maxExposurePct = 104;
      spacing = Math.max(baseSpacing, 0.12);
      break;
    case "shock":
      sizeMultiplier = 0.90;
      tpMultiplier = 1.00;
      trailMultiplier = 1.12;
      dipMinMultiplier = 1.15;
      dipMaxMultiplier = 0.85;
      maxExposurePct = 88;
      spacing = Math.max(baseSpacing, 0.45);
      break;
    default:
      break;
  }

  return {
    enabled: true,
    atr_pct: atrPct,
    realized_pct: realizedPct,
    range_24h_pct: range24hPct,
    trend_1h_pct: trend1h,
    trend_6h_pct: trend6h,
    efficiency_ratio: efficiency,
    regime,
    entry_spacing_pct: spacing,
    cooldown_minutes: baseCooldown,
    size_multiplier: sizeMultiplier,
    tp_multiplier: tpMultiplier,
    trail_multiplier: trailMultiplier,
    dip_min_multiplier: dipMinMultiplier,
    dip_max_multiplier: dipMaxMultiplier,
    max_exposure_pct: maxExposurePct,
    last_entry_ts: lastEntryTs,
  };
}

export function maybeAdjustVolGridBox(state: SimVolGridState, history: SimCandle[]): SimBoxConfig {
  const candle = history[history.length - 1];
  if (!candle || history.length < 72) return state.box;

  if (
    state.last_box_adjust_ts != null &&
    candle.timestamp - state.last_box_adjust_ts < BOX_ADJUST_INTERVAL_SECONDS
  ) {
    return state.box;
  }

  const lookback = history.slice(-BOX_LOOKBACK_BARS);
  if (lookback.length < 72) return state.box;

  const current = candle.close;
  const atrPct = computeAtrPct(history, 48);
  const rawFloor = Math.min(...lookback.map(item => item.low));
  const rawCeiling = Math.max(...lookback.map(item => item.high));
  if (rawFloor <= 0 || rawCeiling <= rawFloor) return state.box;

  const range = rawCeiling - rawFloor;
  const rangePct = current > 0 ? (range / current) * 100 : 0;
  const trim = clamp(0.04 + (atrPct < 0.35 && rangePct < 8 ? 0.02 : 0) - (atrPct > 0.65 ? 0.01 : 0), 0.025, 0.075);
  const targetFloor = rawFloor + range * trim;
  const targetCeiling = rawCeiling - range * trim;

  const nextFloor = limitShift(state.box.floor, targetFloor);
  const nextCeiling = limitShift(state.box.ceiling, targetCeiling);
  const minWidth = Math.max(state.box.ceiling - state.box.floor, state.box.floor * 0.08);
  if (nextCeiling - nextFloor < minWidth * 0.7) {
    state.last_box_adjust_ts = candle.timestamp;
    return state.box;
  }

  if (
    Math.abs(nextFloor - state.box.floor) / state.box.floor > 0.001 ||
    Math.abs(nextCeiling - state.box.ceiling) / state.box.ceiling > 0.001
  ) {
    state.box = {
      ...state.box,
      floor: nextFloor,
      ceiling: Math.max(nextCeiling, nextFloor * 1.02),
    };
    state.box_shifts++;
  }

  state.last_box_adjust_ts = candle.timestamp;
  return state.box;
}

export function recordVolGridEntry(state: SimVolGridState, timestamp: number): void {
  state.last_entry_ts = timestamp;
}

export function getVolGridEntryBlock(
  candle: SimCandle,
  price: number,
  openPositions: SimTrade[],
  context: SimVolGridContext
): string | null {
  if ((context.regime === "dead" || context.regime === "shock") && context.last_entry_ts != null) {
    const minutesSinceEntry = (candle.timestamp - context.last_entry_ts) / 60;
    if (minutesSinceEntry < context.cooldown_minutes) {
      return `Vol grid cooldown ${minutesSinceEntry.toFixed(0)}m < ${context.cooldown_minutes}m`;
    }
  }

  const gridPositions = openPositions.filter(position => position.role !== "dca_anchor");
  const useSpacingGate = context.regime === "shock" || (context.regime === "dead" && gridPositions.length >= 10);
  if (useSpacingGate && gridPositions.length >= 4 && price > 0) {
    const nearestDistancePct = Math.min(...gridPositions.map(position => Math.abs((price - position.entry_price) / price) * 100));
    if (nearestDistancePct < context.entry_spacing_pct) {
      return `Vol grid spacing ${nearestDistancePct.toFixed(2)}% < ${context.entry_spacing_pct.toFixed(2)}%`;
    }
  }

  if (context.regime === "shock" && context.trend_1h_pct < -4.5) {
    return `Vol grid shock guard ${context.trend_1h_pct.toFixed(2)}%/1h`;
  }

  return null;
}
