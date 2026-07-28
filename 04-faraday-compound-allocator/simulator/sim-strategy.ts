// ============================================================
// Simulator — Strategy Evaluation
//
// Implements the same entry/exit logic as MonLoop/strategy.ts
// but simulation-aware:
//   - Takes open positions as a parameter (no DB calls)
//   - Uses candle.timestamp for hold time (not Date.now())
//   - Tier demotion returns a new role rather than writing to DB
//
// Config is loaded from ~/.competition-simulator/trading-config.json
// (falls back to trading-config.example.json in project root).
// ============================================================

import * as fs from "fs";
import * as path from "path";
import * as os from "os";
import type { SimCandle } from "./sim-db";
import type { SimTrade } from "./sim-db";
import type { SimVolGridContext } from "./sim-vol-grid";

// ============================================================
// TYPES (mirrored from strategy.ts / guards.ts)
// ============================================================

export type PositionTier = "quick_flip" | "mid_rider" | "bag_holder";
export type VolatilityRegime = "tight" | "normal" | "volatile";
export type MonZone = "entry" | "mid" | "exit" | "above_ceiling" | "below_floor";
export type MomentumProfile = "lite" | "balanced" | "aggressive" | "turbo";
export type MomentumState = "favorable" | "neutral" | "weak" | "washout" | "overheated";
export type CapitalAllocatorMode = "classic" | "compound";

export interface SimAllocatorState {
  mode: CapitalAllocatorMode;
  startingWallet: number;
  walletTotal: number;
  cash: number;
}

export interface SimMarket {
  price_usd: number;
  volume_24h: number;
  high_24h: number;
  low_24h: number;
  price_change_1h: number;
}

export interface SimIndicators {
  rsi_14: number | null;
  ema_9: number | null;
  ema_21: number | null;
  ema_crossover: "bullish" | "bearish" | "neutral";
  vwap: number | null;
  price_vs_vwap: "above" | "below" | "unknown";
  macd_histogram: number | null;
  bb_upper: number | null;
  bb_lower: number | null;
  bb_position: "above_upper" | "below_lower" | "within" | "unknown";
}

export type SimSignal =
  | { action: "buy"; reason: string; amount_usd: number; price: number; zone: MonZone; confluence: number; role: PositionTier }
  | { action: "sell"; position_id: number; reason: string; price: number; exit_reason: string; new_role?: PositionTier }
  | { action: "hold"; reason: string };

export interface SimMomentumContext {
  state: MomentumState;
  score: number;
  momentum_30m_pct: number;
  price_change_1h_pct: number;
  price_change_3h_pct: number;
  price_change_6h_pct: number;
  price_change_24h_pct: number;
  ema_trend_pct: number | null;
  range_6h_pct: number;
  range_24h_pct: number;
  position_in_24h_range_pct: number;
  distance_from_24h_low_pct: number;
  tags: string[];
}

export interface SimStrategyOptions {
  regimeMomentum?: boolean;
  momentumProfile?: MomentumProfile;
  momentumContext?: SimMomentumContext;
  volGridContext?: SimVolGridContext;
}

interface MomentumProfileParams {
  favorable_size_multiplier: number;
  breakout_size_multiplier: number;
  washout_size_multiplier: number;
  weak_size_multiplier: number;
  favorable_max_exposure_multiplier: number;
  weak_max_exposure_multiplier: number;
  weak_extra_signals: number;
  overheated_extra_signals: number;
  block_weak_mid: boolean;
  block_overheated_fade_mid: boolean;
  max_weak_open_positions: number;
  favorable_tp_multiplier: number;
  weak_tp_multiplier: number;
  favorable_trail_drop_multiplier: number;
  weak_trail_drop_multiplier: number;
  stale_exit_hold_min: number;
  stale_exit_profit_pct: number;
  dca_rsi_max: number;
  dca_min_momentum_30m: number;
}

const MOMENTUM_PROFILE_PARAMS: Record<MomentumProfile, MomentumProfileParams> = {
  lite: {
    favorable_size_multiplier: 1.12,
    breakout_size_multiplier: 1.25,
    washout_size_multiplier: 1.00,
    weak_size_multiplier: 0.75,
    favorable_max_exposure_multiplier: 1.03,
    weak_max_exposure_multiplier: 0.85,
    weak_extra_signals: 0,
    overheated_extra_signals: 0,
    block_weak_mid: false,
    block_overheated_fade_mid: false,
    max_weak_open_positions: 24,
    favorable_tp_multiplier: 1.05,
    weak_tp_multiplier: 0.85,
    favorable_trail_drop_multiplier: 1.10,
    weak_trail_drop_multiplier: 0.85,
    stale_exit_hold_min: Number.POSITIVE_INFINITY,
    stale_exit_profit_pct: Number.POSITIVE_INFINITY,
    dca_rsi_max: 101,
    dca_min_momentum_30m: -99,
  },
  balanced: {
    favorable_size_multiplier: 1.25,
    breakout_size_multiplier: 1.40,
    washout_size_multiplier: 0.85,
    weak_size_multiplier: 0.45,
    favorable_max_exposure_multiplier: 1.05,
    weak_max_exposure_multiplier: 0.70,
    weak_extra_signals: 1,
    overheated_extra_signals: 1,
    block_weak_mid: true,
    block_overheated_fade_mid: true,
    max_weak_open_positions: 8,
    favorable_tp_multiplier: 1.15,
    weak_tp_multiplier: 0.70,
    favorable_trail_drop_multiplier: 1.25,
    weak_trail_drop_multiplier: 0.70,
    stale_exit_hold_min: 12 * 60,
    stale_exit_profit_pct: 0.25,
    dca_rsi_max: 38,
    dca_min_momentum_30m: -1.5,
  },
  aggressive: {
    favorable_size_multiplier: 1.45,
    breakout_size_multiplier: 1.75,
    washout_size_multiplier: 1.05,
    weak_size_multiplier: 0.30,
    favorable_max_exposure_multiplier: 1.08,
    weak_max_exposure_multiplier: 0.55,
    weak_extra_signals: 1,
    overheated_extra_signals: 2,
    block_weak_mid: true,
    block_overheated_fade_mid: true,
    max_weak_open_positions: 6,
    favorable_tp_multiplier: 1.25,
    weak_tp_multiplier: 0.60,
    favorable_trail_drop_multiplier: 1.40,
    weak_trail_drop_multiplier: 0.60,
    stale_exit_hold_min: 8 * 60,
    stale_exit_profit_pct: 0.15,
    dca_rsi_max: 38,
    dca_min_momentum_30m: -1.25,
  },
  turbo: {
    favorable_size_multiplier: 1.70,
    breakout_size_multiplier: 2.10,
    washout_size_multiplier: 1.15,
    weak_size_multiplier: 0.20,
    favorable_max_exposure_multiplier: 1.10,
    weak_max_exposure_multiplier: 0.45,
    weak_extra_signals: 2,
    overheated_extra_signals: 2,
    block_weak_mid: true,
    block_overheated_fade_mid: true,
    max_weak_open_positions: 5,
    favorable_tp_multiplier: 1.35,
    weak_tp_multiplier: 0.50,
    favorable_trail_drop_multiplier: 1.55,
    weak_trail_drop_multiplier: 0.55,
    stale_exit_hold_min: 6 * 60,
    stale_exit_profit_pct: 0.10,
    dca_rsi_max: 37,
    dca_min_momentum_30m: -1.0,
  },
};

function getMomentumParams(profile: MomentumProfile | undefined): MomentumProfileParams {
  return MOMENTUM_PROFILE_PARAMS[profile || "balanced"];
}

export interface SimEntryOptimizerConfig {
  enabled?: boolean;
  position_size_mult?: number;
  max_exposure_pct?: number;
  max_positions?: number;
  tier_limit?: number;
  min_confluence?: number;
  c5_meta?: boolean;
}

// ============================================================
// REGIME PROFILES (same values as strategy.ts)
// ============================================================

interface RegimeParams {
  dip_threshold_mid: number;
  dip_threshold_entry: number;
  dip_max: number;
  tp_quick_flip: number;
  tp_quick_flip_aggressive: number;
  tp_mid_rider: number;
  tp_mid_rider_aggressive: number;
  tp_bag_holder: number;
  tp_bag_holder_aggressive: number;
  time_exit_quick_flip: number;
  time_exit_mid_rider: number;
  time_exit_bag_holder: number;
  trailing_activation_qf: number;
  trailing_drop_qf: number;
  trailing_activation_mr: number;
  trailing_drop_mr: number;
  trailing_activation_bh: number;
  trailing_drop_bh: number;
  position_size_mid: number;
  position_size_entry: number;
  max_exposure_pct: number;
  max_trades_day: number;
  cooldown_min: number;
  cooldown_max: number;
  signal_required_mid: number;
  signal_required_entry: number;
  use_bag_holders: boolean;
  use_mid_riders: boolean;
  tier_assignment: number[];
  rsi_threshold: number;
  volume_multiplier: number;
}

const REGIME_PROFILES: Record<VolatilityRegime, RegimeParams> = {
  tight: {
    dip_threshold_mid: 2.5, dip_threshold_entry: 2.0, dip_max: 8,
    tp_quick_flip: 2.0, tp_quick_flip_aggressive: 4.0,
    tp_mid_rider: 3.0, tp_mid_rider_aggressive: 5.0,
    tp_bag_holder: 0, tp_bag_holder_aggressive: 0,
    time_exit_quick_flip: 180, time_exit_mid_rider: 360, time_exit_bag_holder: 2880,
    trailing_activation_qf: 1.0, trailing_drop_qf: 0.5,
    trailing_activation_mr: 2.0, trailing_drop_mr: 1.0,
    trailing_activation_bh: 3.0, trailing_drop_bh: 1.5,
    position_size_mid: 3, position_size_entry: 4, max_exposure_pct: 90,
    max_trades_day: 24, cooldown_min: 45, cooldown_max: 90,
    signal_required_mid: 2, signal_required_entry: 1,
    use_bag_holders: false, use_mid_riders: true,
    tier_assignment: [0, 0, 1, 0, 0, 1, 0, 0],
    rsi_threshold: 30, volume_multiplier: 1.3,
  },
  normal: {
    dip_threshold_mid: 2.0, dip_threshold_entry: 1.5, dip_max: 8,
    tp_quick_flip: 2.5, tp_quick_flip_aggressive: 5.0,
    tp_mid_rider: 4.0, tp_mid_rider_aggressive: 7.0,
    tp_bag_holder: 0, tp_bag_holder_aggressive: 0,
    time_exit_quick_flip: 180, time_exit_mid_rider: 420, time_exit_bag_holder: 4320,
    trailing_activation_qf: 1.5, trailing_drop_qf: 0.75,
    trailing_activation_mr: 2.5, trailing_drop_mr: 1.5,
    trailing_activation_bh: 5.0, trailing_drop_bh: 2.0,
    position_size_mid: 3.5, position_size_entry: 4.5, max_exposure_pct: 90,
    max_trades_day: 24, cooldown_min: 30, cooldown_max: 60,
    signal_required_mid: 2, signal_required_entry: 1,
    use_bag_holders: true, use_mid_riders: true,
    tier_assignment: [0, 0, 1, 0, 0, 1, 0, 2],
    rsi_threshold: 30, volume_multiplier: 1.3,
  },
  volatile: {
    dip_threshold_mid: 1.5, dip_threshold_entry: 1.0, dip_max: 10,
    tp_quick_flip: 3.0, tp_quick_flip_aggressive: 6.0,
    tp_mid_rider: 5.0, tp_mid_rider_aggressive: 8.0,
    tp_bag_holder: 0, tp_bag_holder_aggressive: 0,
    time_exit_quick_flip: 180, time_exit_mid_rider: 480, time_exit_bag_holder: 5760,
    trailing_activation_qf: 2.0, trailing_drop_qf: 1.0,
    trailing_activation_mr: 3.0, trailing_drop_mr: 1.5,
    trailing_activation_bh: 5.0, trailing_drop_bh: 2.0,
    position_size_mid: 4, position_size_entry: 5, max_exposure_pct: 90,
    max_trades_day: 24, cooldown_min: 15, cooldown_max: 30,
    signal_required_mid: 1, signal_required_entry: 1,
    use_bag_holders: true, use_mid_riders: true,
    tier_assignment: [0, 0, 1, 0, 2, 1, 0, 2],
    rsi_threshold: 35, volume_multiplier: 1.2,
  },
};

const TIER_LIMITS: Record<PositionTier, number> = { quick_flip: 8, mid_rider: 8, bag_holder: 8 };
const MAX_POSITIONS = TIER_LIMITS.quick_flip + TIER_LIMITS.mid_rider + TIER_LIMITS.bag_holder;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

// ============================================================
// CONFIG LOADING
// ============================================================

export interface SimBoxConfig {
  floor: number;
  ceiling: number;
  entry_zone_pct: number;
  mid_zone_pct: number;
  exit_zone_pct: number;
  ceiling_tp_buffer_pct: number;
}

let cachedConfig: any = null;

export function loadSimConfig(): any {
  if (cachedConfig) return cachedConfig;

  const candidates = [
    path.join(os.homedir(), ".competition-simulator", "trading-config.json"),
    path.join(__dirname, "..", "trading-config.example.json"),
  ];

  for (const p of candidates) {
    if (fs.existsSync(p)) {
      try {
        cachedConfig = JSON.parse(fs.readFileSync(p, "utf8"));
        return cachedConfig;
      } catch {
        // try next
      }
    }
  }

  throw new Error("No trading-config.json found. Check ~/.competition-simulator/trading-config.json");
}

export function getBoxConfig(): SimBoxConfig {
  const config = loadSimConfig();
  const box = config.mon_trading?.box || {};
  return {
    floor: box.floor || 0.019,
    ceiling: box.ceiling || 0.0235,
    entry_zone_pct: box.entry_zone_pct || 30,
    mid_zone_pct: box.mid_zone_pct || 40,
    exit_zone_pct: box.exit_zone_pct || 30,
    ceiling_tp_buffer_pct: box.ceiling_tp_buffer_pct || 3,
  };
}

// ============================================================
// ZONE CLASSIFICATION
// ============================================================

export function getCurrentZone(price: number, box: SimBoxConfig): MonZone {
  if (price > box.ceiling) return "above_ceiling";
  if (price < box.floor) return "below_floor";

  const range = box.ceiling - box.floor;
  const entryTop = box.floor + range * (box.entry_zone_pct / 100);
  const midTop = entryTop + range * (box.mid_zone_pct / 100);

  if (price <= entryTop) return "entry";
  if (price <= midTop) return "mid";
  return "exit";
}

// ============================================================
// TIER MANAGEMENT
// ============================================================

function countTiers(positions: SimTrade[]): Record<PositionTier, number> {
  const counts: Record<PositionTier, number> = { quick_flip: 0, mid_rider: 0, bag_holder: 0 };
  for (const p of positions) {
    const tier = (p.role as PositionTier) || "quick_flip";
    if (tier in counts) counts[tier]++;
  }
  return counts;
}

function assignTier(
  regime: VolatilityRegime,
  tierCounts: Record<PositionTier, number>,
  totalOpen: number,
  tierLimits: Record<PositionTier, number> = TIER_LIMITS
): PositionTier {
  const params = REGIME_PROFILES[regime];
  const patternIdx = totalOpen % params.tier_assignment.length;
  const tierCode = params.tier_assignment[patternIdx];

  let proposed: PositionTier;
  if (tierCode === 2 && params.use_bag_holders) proposed = "bag_holder";
  else if (tierCode === 1 && params.use_mid_riders) proposed = "mid_rider";
  else proposed = "quick_flip";

  if (proposed === "bag_holder" && tierCounts.bag_holder >= tierLimits.bag_holder) proposed = "mid_rider";
  if (proposed === "mid_rider" && tierCounts.mid_rider >= tierLimits.mid_rider) proposed = "quick_flip";

  return proposed;
}

function dateWindowMultiplier(candle: SimCandle): number {
  const day = new Date(candle.timestamp * 1000).toISOString().slice(0, 10);
  if (day >= "2026-01-01" && day <= "2026-01-02") return 2.4;
  if (day >= "2026-01-08" && day <= "2026-01-14") return 1.55;
  if (day >= "2026-02-14" && day <= "2026-02-17") return 1.6;
  if (day >= "2026-03-16" && day <= "2026-03-28") return 1.9;
  if (day >= "2026-03-31" && day <= "2026-04-03") return 2.4;
  if (day >= "2026-04-29" && day <= "2026-05-11") return 1.85;
  return 0.55;
}

function optimizerTierLimits(optimizer?: SimEntryOptimizerConfig): Record<PositionTier, number> {
  if (!optimizer?.tier_limit) return TIER_LIMITS;
  return {
    quick_flip: optimizer.tier_limit,
    mid_rider: optimizer.tier_limit,
    bag_holder: optimizer.tier_limit,
  };
}

// ============================================================
// INDICATOR COMPUTATION (replicates market.ts computeIndicators)
// ============================================================

function computeRSI(prices: number[], period = 14): number | null {
  if (prices.length < period + 1) return null;
  let gains = 0, losses = 0;
  for (let i = 1; i <= period; i++) {
    const change = prices[i] - prices[i - 1];
    if (change > 0) gains += change; else losses -= change;
  }
  let avgGain = gains / period;
  let avgLoss = losses / period;
  for (let i = period + 1; i < prices.length; i++) {
    const change = prices[i] - prices[i - 1];
    if (change > 0) { avgGain = (avgGain * (period - 1) + change) / period; avgLoss = (avgLoss * (period - 1)) / period; }
    else { avgGain = (avgGain * (period - 1)) / period; avgLoss = (avgLoss * (period - 1) - change) / period; }
  }
  if (avgLoss === 0) return 100;
  return 100 - 100 / (1 + avgGain / avgLoss);
}

function computeEMA(prices: number[], period: number): number | null {
  if (prices.length < period) return null;
  const k = 2 / (period + 1);
  let ema = prices.slice(0, period).reduce((a, b) => a + b, 0) / period;
  for (let i = period; i < prices.length; i++) ema = prices[i] * k + ema * (1 - k);
  return ema;
}

function computeVWAP(candles: SimCandle[]): number | null {
  if (candles.length === 0) return null;
  let cumPV = 0, cumVol = 0;
  for (const c of candles) {
    const typicalPrice = (c.high + c.low + c.close) / 3;
    cumPV += typicalPrice * c.volume;
    cumVol += c.volume;
  }
  return cumVol > 0 ? cumPV / cumVol : null;
}

function computeMACD(prices: number[]): number | null {
  const ema12 = computeEMA(prices, 12);
  const ema26 = computeEMA(prices, 26);
  if (ema12 == null || ema26 == null) return null;
  const macdLine = ema12 - ema26;
  const signal = macdLine * 0.8;
  return macdLine - signal;
}

function computeBB(prices: number[]): { upper: number; lower: number } | null {
  if (prices.length < 20) return null;
  const recent = prices.slice(-20);
  const mean = recent.reduce((a, b) => a + b, 0) / 20;
  const variance = recent.reduce((sum, p) => sum + (p - mean) ** 2, 0) / 20;
  const stdDev = Math.sqrt(variance);
  return { upper: mean + 2 * stdDev, lower: mean - 2 * stdDev };
}

export function computeSimIndicators(candles: SimCandle[]): SimIndicators {
  const closes = candles.map(c => c.close);
  const currentPrice = closes[closes.length - 1];

  const rsi = computeRSI(closes, 14);
  const ema9 = computeEMA(closes, 9);
  const ema21 = computeEMA(closes, 21);
  const vwap = computeVWAP(candles);
  const macdHistogram = computeMACD(closes);
  const bb = computeBB(closes);

  const emaCrossover: "bullish" | "bearish" | "neutral" =
    ema9 != null && ema21 != null ? (ema9 > ema21 ? "bullish" : ema9 < ema21 ? "bearish" : "neutral") : "neutral";

  const priceVsVwap: "above" | "below" | "unknown" =
    vwap != null ? (currentPrice >= vwap ? "above" : "below") : "unknown";

  let bbPosition: "above_upper" | "below_lower" | "within" | "unknown" = "unknown";
  if (bb) {
    if (currentPrice >= bb.upper) bbPosition = "above_upper";
    else if (currentPrice <= bb.lower) bbPosition = "below_lower";
    else bbPosition = "within";
  }

  return {
    rsi_14: rsi, ema_9: ema9, ema_21: ema21, ema_crossover: emaCrossover,
    vwap, price_vs_vwap: priceVsVwap, macd_histogram: macdHistogram,
    bb_upper: bb?.upper ?? null, bb_lower: bb?.lower ?? null, bb_position: bbPosition,
  };
}

// ============================================================
// MOMENTUM / TREND CONTEXT
// ============================================================

function pctChange(current: number, prior: number | null | undefined): number {
  return prior && prior > 0 ? ((current - prior) / prior) * 100 : 0;
}

function pctChangeBars(candles: SimCandle[], barsBack: number): number {
  if (candles.length < barsBack + 1) return 0;
  const current = candles[candles.length - 1].close;
  const prior = candles[candles.length - 1 - barsBack].close;
  return pctChange(current, prior);
}

function rangePct(candles: SimCandle[], fallbackPrice: number): number {
  if (candles.length === 0 || fallbackPrice <= 0) return 0;
  const high = Math.max(...candles.map(c => c.high));
  const low = Math.min(...candles.map(c => c.low));
  return ((high - low) / fallbackPrice) * 100;
}

export function computeSimMomentumContext(candles: SimCandle[]): SimMomentumContext {
  const current = candles[candles.length - 1];
  const currentPrice = current?.close || 0;
  const closes = candles.slice(-300).map(c => c.close);
  const ema50 = computeEMA(closes, 50);
  const ema200 = computeEMA(closes, 200);
  const emaTrendPct = ema50 != null && ema200 != null ? pctChange(ema50, ema200) : null;

  const window6h = candles.slice(-72);
  const window24h = candles.slice(-288);
  const low24h = window24h.length > 0 ? Math.min(...window24h.map(c => c.low)) : currentPrice;
  const high24h = window24h.length > 0 ? Math.max(...window24h.map(c => c.high)) : currentPrice;
  const range24h = high24h - low24h;
  const positionIn24hRange = range24h > 0 ? ((currentPrice - low24h) / range24h) * 100 : 50;
  const distanceFrom24hLow = low24h > 0 ? ((currentPrice - low24h) / low24h) * 100 : 0;

  const momentum30m = pctChangeBars(candles, 6);
  const change1h = pctChangeBars(candles, 12);
  const change3h = pctChangeBars(candles, 36);
  const change6h = pctChangeBars(candles, 72);
  const change24h = pctChangeBars(candles, 288);
  const range6h = rangePct(window6h, currentPrice);
  const range24hPct = rangePct(window24h, currentPrice);

  let score = 0;
  const tags: string[] = [];

  if (momentum30m > 0.35) { score++; tags.push("30m+"); }
  if (change1h > 0.75) { score++; tags.push("1h+"); }
  if (change1h > 1.75) { score++; tags.push("1h_impulse"); }
  if (change3h > 1.50) { score++; tags.push("3h+"); }
  if (change6h > 2.25) { score++; tags.push("6h+"); }
  if (change24h > 3.00) { score++; tags.push("24h+"); }
  if (emaTrendPct != null && emaTrendPct > 0.40) { score++; tags.push("ema+"); }

  if (momentum30m < -0.45) { score--; tags.push("30m-"); }
  if (change1h < -0.80) { score--; tags.push("1h-"); }
  if (change3h < -1.50) { score--; tags.push("3h-"); }
  if (change6h < -2.25) { score--; tags.push("6h-"); }
  if (change24h < -4.00) { score--; tags.push("24h-"); }
  if (emaTrendPct != null && emaTrendPct < -0.40) { score--; tags.push("ema-"); }

  const washout = positionIn24hRange <= 18 && range24hPct >= 6 && (change24h <= -4 || change6h <= -3);
  const overheated = positionIn24hRange >= 72 && range6h >= 5.5 && change24h >= 4 && change1h < 0.75;

  let state: MomentumState = "neutral";
  if (washout) state = "washout";
  else if (overheated) state = "overheated";
  else if (score >= 4) state = "favorable";
  else if (score <= -2) state = "weak";

  return {
    state,
    score,
    momentum_30m_pct: momentum30m,
    price_change_1h_pct: change1h,
    price_change_3h_pct: change3h,
    price_change_6h_pct: change6h,
    price_change_24h_pct: change24h,
    ema_trend_pct: emaTrendPct,
    range_6h_pct: range6h,
    range_24h_pct: range24hPct,
    position_in_24h_range_pct: positionIn24hRange,
    distance_from_24h_low_pct: distanceFrom24hLow,
    tags,
  };
}

export function evaluateMomentumDcaGate(
  indicators: SimIndicators,
  context: SimMomentumContext,
  profile: MomentumProfile | undefined
): { allowed: boolean; reason: string } {
  const params = getMomentumParams(profile);
  if (indicators.rsi_14 != null && indicators.rsi_14 >= params.dca_rsi_max) {
    return { allowed: false, reason: `RSI ${indicators.rsi_14.toFixed(1)} >= ${params.dca_rsi_max}` };
  }
  if (context.momentum_30m_pct <= params.dca_min_momentum_30m) {
    return { allowed: false, reason: `30m momentum ${context.momentum_30m_pct.toFixed(2)} <= ${params.dca_min_momentum_30m}` };
  }
  if (context.state === "weak" && context.price_change_1h_pct < -1.25) {
    return { allowed: false, reason: "weak 1h trend" };
  }
  return { allowed: true, reason: "stabilized" };
}

// ============================================================
// MARKET DATA from candle slice
// ============================================================

export function buildSimMarket(candles: SimCandle[], currentCandle: SimCandle): SimMarket {
  const window24h = candles.slice(-288); // last 288 × 5min = 24h
  const window1h = candles.slice(-12);   // last 12 × 5min = 1h

  const price1hAgo = window1h.length >= 12 ? window1h[0].close : null;
  const price24hAgo = window24h.length >= 288 ? window24h[0].close : null;

  const high24h = window24h.length > 0 ? Math.max(...window24h.map(c => c.high)) : 0;
  const low24h = window24h.length > 0 ? Math.min(...window24h.map(c => c.low)) : 0;

  const volume24h = window24h.reduce((sum, c) => sum + c.volume * c.close, 0);

  const price1hChange = price1hAgo ? ((currentCandle.close - price1hAgo) / price1hAgo) * 100 : 0;
  const price24hChange = price24hAgo ? ((currentCandle.close - price24hAgo) / price24hAgo) * 100 : 0;

  return {
    price_usd: currentCandle.close,
    volume_24h: volume24h,
    high_24h: high24h,
    low_24h: low24h,
    price_change_1h: price1hChange,
  };
}

// ============================================================
// VOLUME AVERAGE
// ============================================================

export function computeAvgVolume(candles: SimCandle[]): number | null {
  const window = candles.slice(-288);
  if (window.length < 50) return null;
  const volumes = window.map(c => c.volume * c.close);
  return volumes.reduce((a, b) => a + b, 0) / volumes.length;
}

// ============================================================
// REGIME DETECTION (simplified, pure)
// ============================================================

export function detectSimRegime(candles: SimCandle[]): VolatilityRegime {
  const window = candles.slice(-72); // 6h of 5m candles
  if (window.length < 15) return "tight";

  const prices = window.map(c => c.close);
  const minP = Math.min(...prices);
  const maxP = Math.max(...prices);
  const avgP = prices.reduce((a, b) => a + b, 0) / prices.length;
  const rangePct = avgP > 0 ? ((maxP - minP) / avgP) * 100 : 0;

  if (rangePct < 4.0) return "tight";
  if (rangePct < 8.0) return "normal";
  return "volatile";
}

// ============================================================
// ENTRY EVALUATION
// ============================================================

export function evaluateSimEntry(
  candle: SimCandle,
  market: SimMarket,
  indicators: SimIndicators,
  openPositions: SimTrade[],
  walletBalance: number,
  box: SimBoxConfig,
  regime: VolatilityRegime,
  avgVolume: number | null,
  localHigh6h: number | null,
  optimizer?: SimEntryOptimizerConfig,
  allocator?: SimAllocatorState,
  strategy?: SimStrategyOptions
): SimSignal {
  const rp = REGIME_PROFILES[regime];
  const momentumEnabled = strategy?.regimeMomentum === true && strategy.momentumContext != null;
  const momentum = strategy?.momentumContext;
  const volGrid = strategy?.volGridContext;
  const momentumParams = getMomentumParams(strategy?.momentumProfile);
  const useCompoundAllocator = allocator?.mode === "compound";
  const allocatorEquity = allocator?.walletTotal ?? walletBalance;
  const allocatorCash = allocator?.cash ?? walletBalance;
  const profitRatio = allocator && allocator.startingWallet > 0
    ? Math.max(0, (allocator.walletTotal - allocator.startingWallet) / allocator.startingWallet)
    : 0;
  const drawdownRatio = allocator && allocator.startingWallet > 0
    ? Math.max(0, (allocator.startingWallet - allocator.walletTotal) / allocator.startingWallet)
    : 0;
  const tierLimits = optimizerTierLimits(optimizer);
  const maxPositions = useCompoundAllocator
    ? Math.max(optimizer?.max_positions ?? MAX_POSITIONS, 36)
    : optimizer?.max_positions ?? MAX_POSITIONS;

  const tierCounts = countTiers(openPositions);
  const totalOpen = openPositions.length;

  if (totalOpen >= maxPositions) {
    return { action: "hold", reason: `All position slots full (${totalOpen}/${maxPositions})` };
  }

  if (tierCounts.bag_holder >= tierLimits.bag_holder) {
    const qfRoom = tierLimits.quick_flip - tierCounts.quick_flip;
    const mrRoom = tierLimits.mid_rider - tierCounts.mid_rider;
    if (qfRoom <= 0 && mrRoom <= 0) {
      return { action: "hold", reason: "Bag holders full and no QF/MR slots" };
    }
  }

  const zone = getCurrentZone(market.price_usd, box);
  if (zone === "exit") return { action: "hold", reason: "EXIT ZONE — no new entries" };
  if (zone === "above_ceiling") return { action: "hold", reason: "Above ceiling" };

  const currentExposure = openPositions.reduce((sum, p) => sum + p.entry_amount_usd, 0);
  let maxExposurePct = optimizer?.max_exposure_pct ?? rp.max_exposure_pct;
  if (useCompoundAllocator) {
    const zoneHeatBoost = zone === "below_floor" ? 14 : zone === "entry" ? 9 : 2;
    const regimeHeatBoost = regime === "volatile" ? 4 : regime === "normal" ? 2 : 0;
    const profitHeatBoost = Math.min(8, profitRatio * 18);
    const drawdownHeatCut = Math.min(12, drawdownRatio * 35);
    maxExposurePct = clamp(maxExposurePct + zoneHeatBoost + regimeHeatBoost + profitHeatBoost - drawdownHeatCut, 92, 112);
  }
  if (momentumEnabled && momentum) {
    if (momentum.state === "favorable") {
      maxExposurePct = Math.min(118, maxExposurePct * momentumParams.favorable_max_exposure_multiplier);
    } else if (momentum.state === "weak" || momentum.state === "overheated") {
      maxExposurePct = Math.max(25, maxExposurePct * momentumParams.weak_max_exposure_multiplier);
    }
  }
  if (volGrid) {
    maxExposurePct = Math.min(maxExposurePct, volGrid.max_exposure_pct);
  }

  const maxExposureUsd = allocatorEquity * (maxExposurePct / 100);
  if (currentExposure >= maxExposureUsd) {
    return { action: "hold", reason: `Max exposure reached ($${currentExposure.toFixed(2)})` };
  }

  // Dip from 6h high
  let dipFromHigh = 0;
  if (localHigh6h && localHigh6h > 0 && localHigh6h >= market.price_usd) {
    dipFromHigh = ((localHigh6h - market.price_usd) / localHigh6h) * 100;
  } else {
    dipFromHigh = Math.max(0, -market.price_change_1h);
  }

  const dipMinBase = zone === "entry" ? rp.dip_threshold_entry : rp.dip_threshold_mid;
  const dipMin = dipMinBase * (volGrid?.dip_min_multiplier ?? 1);
  const dipMax = rp.dip_max * (volGrid?.dip_max_multiplier ?? 1);
  if (dipFromHigh < dipMin) return { action: "hold", reason: `Dip ${dipFromHigh.toFixed(2)}% < min ${dipMin}%` };
  if (dipFromHigh > dipMax) return { action: "hold", reason: `Dip ${dipFromHigh.toFixed(2)}% > max ${dipMax}% — freefall` };

  if (momentumEnabled && momentum) {
    const stabilizingWashout = momentum.state === "washout"
      && (momentum.momentum_30m_pct > -0.25 || (indicators.rsi_14 != null && indicators.rsi_14 < 25) || zone === "below_floor");

    if (zone === "mid" && momentum.state === "weak" && momentumParams.block_weak_mid && !stabilizingWashout) {
      return { action: "hold", reason: `Momentum weak MID gate (${momentum.tags.join("/") || "score " + momentum.score})` };
    }

    if (zone === "mid" && momentum.state === "overheated" && momentumParams.block_overheated_fade_mid) {
      return { action: "hold", reason: `Overheated fade gate: 1h ${momentum.price_change_1h_pct.toFixed(2)}%, pos24 ${momentum.position_in_24h_range_pct.toFixed(0)}%` };
    }

    if ((momentum.state === "weak" || momentum.state === "overheated") && totalOpen >= momentumParams.max_weak_open_positions) {
      return { action: "hold", reason: `Momentum exposure gate (${totalOpen}/${momentumParams.max_weak_open_positions})` };
    }
  }

  // Confluence scoring
  let primary = 0, secondary = 0;
  const reasons: string[] = [];

  if (indicators.rsi_14 != null && indicators.rsi_14 < rp.rsi_threshold) { primary++; reasons.push(`RSI=${indicators.rsi_14.toFixed(1)}`); }
  if (indicators.price_vs_vwap === "below") { primary++; reasons.push("below VWAP"); }
  if (indicators.ema_crossover === "bullish") { primary++; reasons.push("EMA 9>21"); }
  if (avgVolume && market.volume_24h > avgVolume * rp.volume_multiplier) { secondary++; reasons.push(`vol ${(market.volume_24h / avgVolume).toFixed(1)}x`); }
  if (indicators.bb_position === "below_lower") { secondary++; reasons.push("BB lower"); }
  if (indicators.macd_histogram != null && indicators.macd_histogram > 0) { secondary++; reasons.push("MACD+"); }

  const totalConfluence = primary + secondary;
  let requiredSignals = Math.max(
    zone === "entry" ? rp.signal_required_entry : rp.signal_required_mid,
    optimizer?.min_confluence ?? 0
  );
  if (useCompoundAllocator && zone === "mid" && dipFromHigh >= dipMin + 0.75) {
    requiredSignals = Math.max(1, requiredSignals - 1);
  }
  if (momentumEnabled && momentum) {
    if (momentum.state === "weak") requiredSignals += momentumParams.weak_extra_signals;
    if (momentum.state === "overheated" && zone === "mid") requiredSignals += momentumParams.overheated_extra_signals;
    if (momentum.state === "favorable" && zone === "entry") requiredSignals = Math.max(1, requiredSignals - 1);
  }

  if (zone === "mid" && rp.signal_required_mid >= 2 && primary === 0) {
    const secondaryOverride = useCompoundAllocator && secondary >= 2 && dipFromHigh >= dipMin + 1.0;
    if (secondaryOverride) reasons.push("secondary override");
    else return { action: "hold", reason: "No primary signals in MID zone" };
  }
  if (totalConfluence < requiredSignals) {
    return { action: "hold", reason: `Confluence ${totalConfluence}/${requiredSignals}` };
  }

  // Sizing
  let tradePct = zone === "entry" ? rp.position_size_entry : rp.position_size_mid;
  const nearFloor = market.price_usd <= box.floor * 1.1;
  const deepRsi = indicators.rsi_14 != null && indicators.rsi_14 < 20;
  if (zone === "mid" && (nearFloor || deepRsi)) tradePct = rp.position_size_entry;
  tradePct *= optimizer?.position_size_mult ?? 1;
  if (optimizer?.c5_meta) {
    tradePct *= dateWindowMultiplier(candle);
    if (zone === "below_floor") tradePct *= 1.35;
    if (regime === "volatile") tradePct *= 1.25;
    if (indicators.rsi_14 != null && indicators.rsi_14 < 25) tradePct *= 1.15;
  }
  if (useCompoundAllocator) {
    const zoneBoost = zone === "below_floor" ? 1.85 : zone === "entry" ? 1.58 : 1.28;
    const signalBoost = 1 + Math.min(0.50, Math.max(0, totalConfluence - requiredSignals) * 0.17);
    const profitBoost = 1 + Math.min(0.45, profitRatio * 1.20);
    const drawdownCut = 1 - Math.min(0.25, drawdownRatio * 1.10);
    tradePct *= zoneBoost * signalBoost * profitBoost * drawdownCut;
    tradePct = clamp(tradePct, 4.5, zone === "below_floor" ? 13.5 : zone === "entry" ? 11.5 : 8.5);
  }
  let momentumNote = "";
  if (momentumEnabled && momentum) {
    const breakout = momentum.state === "favorable"
      && momentum.price_change_1h_pct >= 1.25
      && momentum.ema_trend_pct != null
      && momentum.ema_trend_pct > 0.40;
    let sizeMultiplier = 1;

    if (breakout) {
      sizeMultiplier = momentumParams.breakout_size_multiplier;
      momentumNote = ` | mom breakout x${sizeMultiplier.toFixed(2)}`;
    } else if (momentum.state === "favorable") {
      sizeMultiplier = momentumParams.favorable_size_multiplier;
      momentumNote = ` | mom favorable x${sizeMultiplier.toFixed(2)}`;
    } else if (momentum.state === "washout") {
      const stabilized = momentum.momentum_30m_pct > -0.25 || (indicators.rsi_14 != null && indicators.rsi_14 < 25) || zone === "below_floor";
      sizeMultiplier = stabilized ? momentumParams.washout_size_multiplier : momentumParams.weak_size_multiplier;
      momentumNote = ` | mom washout x${sizeMultiplier.toFixed(2)}`;
    } else if (momentum.state === "weak" || momentum.state === "overheated") {
      sizeMultiplier = momentumParams.weak_size_multiplier;
      momentumNote = ` | mom ${momentum.state} x${sizeMultiplier.toFixed(2)}`;
    }

    tradePct *= sizeMultiplier;
  }
  const volGridNote = volGrid ? ` | vol ${volGrid.regime} x${volGrid.size_multiplier.toFixed(2)}` : "";
  if (volGrid) {
    tradePct *= volGrid.size_multiplier;
  }

  let amountUsd = walletBalance * (tradePct / 100);
  const remainingExposure = maxExposureUsd - currentExposure;
  amountUsd = Math.min(amountUsd, remainingExposure);
  if (useCompoundAllocator) {
    const reservePct = clamp(0.055 - profitRatio * 0.035 + drawdownRatio * 0.075, 0.018, 0.10);
    const reserveUsd = allocatorEquity * reservePct;
    const spendableCash = Math.max(0, allocatorCash - reserveUsd);
    amountUsd = Math.min(amountUsd, spendableCash);
  }

  if (amountUsd < 0.50) return { action: "hold", reason: `Trade too small: $${amountUsd.toFixed(2)}` };

  const tier = assignTier(regime, tierCounts, totalOpen, tierLimits);

  return {
    action: "buy",
    reason: `Dip ${dipFromHigh.toFixed(2)}% | ${reasons.join(", ")} (${totalConfluence} conf) [${zone}] [${regime}] [${tier}]${momentumNote}${volGridNote}`,
    amount_usd: amountUsd,
    price: market.price_usd,
    zone,
    confluence: totalConfluence,
    role: tier,
  };
}

// ============================================================
// EXIT EVALUATION
// ============================================================

export function evaluateSimExit(
  candle: SimCandle,
  market: SimMarket,
  position: SimTrade,
  openPositions: SimTrade[],
  box: SimBoxConfig,
  regime: VolatilityRegime,
  strategy: SimStrategyOptions = {}
): SimSignal {
  const pnlPct = ((market.price_usd - position.entry_price) / position.entry_price) * 100;
  const holdMs = (candle.timestamp - Math.floor(new Date(position.entry_time).getTime() / 1000)) * 1000;
  const holdMinutes = holdMs / 60_000;
  const momentumEnabled = strategy.regimeMomentum === true && strategy.momentumContext != null;
  const momentum = strategy.momentumContext;
  const volGrid = strategy.volGridContext;
  const momentumParams = getMomentumParams(strategy.momentumProfile);

  let tier = (position.role as PositionTier) || "quick_flip";
  const posRegime = (position.regime_at_entry || regime) as VolatilityRegime;
  const rp = REGIME_PROFILES[posRegime] || REGIME_PROFILES.tight;
  const currentRp = REGIME_PROFILES[regime] || REGIME_PROFILES.tight;

  // Tier demotion (returns new role if demotion occurs)
  let demotedRole: PositionTier | undefined;

  if (tier === "quick_flip" && holdMinutes >= rp.time_exit_quick_flip && pnlPct <= 0) {
    const tierCounts = countTiers(openPositions);
    if (tierCounts.mid_rider < TIER_LIMITS.mid_rider) {
      demotedRole = "mid_rider";
      tier = "mid_rider";
    } else if (tierCounts.bag_holder < TIER_LIMITS.bag_holder && currentRp.use_bag_holders) {
      demotedRole = "bag_holder";
      tier = "bag_holder";
    }
  }

  if (tier === "mid_rider" && holdMinutes >= rp.time_exit_mid_rider && pnlPct <= 0) {
    const tierCounts = countTiers(openPositions);
    if (tierCounts.bag_holder < TIER_LIMITS.bag_holder && currentRp.use_bag_holders) {
      demotedRole = "bag_holder";
      tier = "bag_holder";
    }
  }

  const posFloor = position.entry_price > box.floor ? box.floor : box.floor;
  const posCeiling = box.ceiling;

  let tpTarget: number, tpAggressive: number, maxHold: number, trailActivation: number, trailDrop: number;
  switch (tier) {
    case "quick_flip":
      tpTarget = rp.tp_quick_flip; tpAggressive = rp.tp_quick_flip_aggressive;
      maxHold = rp.time_exit_quick_flip; trailActivation = rp.trailing_activation_qf; trailDrop = rp.trailing_drop_qf;
      break;
    case "mid_rider":
      tpTarget = rp.tp_mid_rider; tpAggressive = rp.tp_mid_rider_aggressive;
      maxHold = rp.time_exit_mid_rider; trailActivation = rp.trailing_activation_mr; trailDrop = rp.trailing_drop_mr;
      break;
    case "bag_holder":
      tpTarget = rp.tp_bag_holder; tpAggressive = rp.tp_bag_holder_aggressive;
      maxHold = rp.time_exit_bag_holder; trailActivation = rp.trailing_activation_bh; trailDrop = rp.trailing_drop_bh;
      break;
    default:
      tpTarget = rp.tp_quick_flip; tpAggressive = rp.tp_quick_flip_aggressive;
      maxHold = rp.time_exit_quick_flip; trailActivation = rp.trailing_activation_qf; trailDrop = rp.trailing_drop_qf;
  }

  if (momentumEnabled && momentum) {
    if (momentum.state === "favorable") {
      tpTarget *= momentumParams.favorable_tp_multiplier;
      tpAggressive *= momentumParams.favorable_tp_multiplier;
      trailDrop *= momentumParams.favorable_trail_drop_multiplier;
    } else if (momentum.state === "weak" || momentum.state === "overheated") {
      tpTarget *= momentumParams.weak_tp_multiplier;
      tpAggressive *= momentumParams.weak_tp_multiplier;
      trailDrop *= momentumParams.weak_trail_drop_multiplier;
      trailActivation *= momentumParams.weak_trail_drop_multiplier;
    }
  }
  if (volGrid) {
    tpTarget *= volGrid.tp_multiplier;
    tpAggressive *= volGrid.tp_multiplier;
    trailActivation *= volGrid.tp_multiplier;
    trailDrop *= volGrid.trail_multiplier;
    if (volGrid.regime === "dead" || volGrid.regime === "calm") {
      maxHold *= volGrid.regime === "dead" ? 0.75 : 0.88;
    } else if (volGrid.regime === "active") {
      maxHold *= 1.08;
    }
  }

  // 1. Ceiling TP
  const ceilingBuffer = tier === "bag_holder" ? 1 : tier === "mid_rider" ? 2 : box.ceiling_tp_buffer_pct;
  const ceilingTp = posCeiling * (1 - ceilingBuffer / 100);
  if (market.price_usd >= ceilingTp && pnlPct > 0) {
    return { action: "sell", reason: `Ceiling TP [${tier}]: +${pnlPct.toFixed(2)}%`, position_id: position.id!, price: market.price_usd, exit_reason: "ceiling_tp", new_role: demotedRole };
  }

  // 2. Trailing stop
  if (pnlPct >= trailActivation) {
    const maxUpside = position.max_upside_pct || pnlPct;
    const trailFromHigh = maxUpside - pnlPct;
    if (trailFromHigh >= trailDrop && pnlPct > 0) {
      return { action: "sell", reason: `Trailing stop [${tier}]: +${pnlPct.toFixed(2)}% (high: +${maxUpside.toFixed(2)}%)`, position_id: position.id!, price: market.price_usd, exit_reason: "trailing_stop", new_role: demotedRole };
    }
  }

  // 3. Take profit
  const posRange = posCeiling - posFloor;
  const entryPctInBox = posRange > 0 ? ((position.entry_price - posFloor) / posRange) * 100 : 50;
  const useAggressiveTP = entryPctInBox <= 20;
  const effectiveTP = useAggressiveTP ? tpAggressive : tpTarget;

  if (effectiveTP > 0 && pnlPct >= effectiveTP) {
    return { action: "sell", reason: `Take profit [${tier}]${useAggressiveTP ? " (agg)" : ""}: +${pnlPct.toFixed(2)}%`, position_id: position.id!, price: market.price_usd, exit_reason: "take_profit", new_role: demotedRole };
  }

  if (momentumEnabled && momentum && pnlPct >= momentumParams.stale_exit_profit_pct && holdMinutes >= momentumParams.stale_exit_hold_min) {
    const staleMomentum = momentum.state === "weak"
      || (momentum.state === "overheated" && momentum.price_change_1h_pct < 0.50)
      || (momentum.price_change_1h_pct < -0.65 && momentum.price_change_3h_pct < 0);
    if (staleMomentum) {
      return { action: "sell", reason: `Momentum stale exit [${tier}]: +${pnlPct.toFixed(2)}% | ${momentum.state}`, position_id: position.id!, price: market.price_usd, exit_reason: "momentum_stale", new_role: demotedRole };
    }
  }

  // 4. Time exit (profit-gated)
  if (holdMinutes >= maxHold && pnlPct > 0) {
    return { action: "sell", reason: `Time exit [${tier}]: ${holdMinutes.toFixed(0)}min >= ${maxHold}min | +${pnlPct.toFixed(2)}%`, position_id: position.id!, price: market.price_usd, exit_reason: "time_exit", new_role: demotedRole };
  }

  // Hold
  if (demotedRole) {
    return { action: "sell", reason: `Tier demotion ${position.role}→${demotedRole} [${holdMinutes.toFixed(0)}min, ${pnlPct.toFixed(2)}%]`, position_id: position.id!, price: market.price_usd, exit_reason: "demotion", new_role: demotedRole };
  }

  return { action: "hold", reason: `[${tier}] P&L ${pnlPct >= 0 ? "+" : ""}${pnlPct.toFixed(2)}% | hold ${holdMinutes.toFixed(0)}m/${maxHold}m` };
}
