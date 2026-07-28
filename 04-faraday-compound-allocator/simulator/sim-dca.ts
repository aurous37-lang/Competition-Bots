// ============================================================
// Simulator — DCA Armor + Anchor Logic
//
// DCA Armor mirrors the live CrabTrap-MON module: activate when
// deployed/underwater thresholds are hit, then reinforce underwater
// positions by severity while normal entries pause.
//
// DCA Anchor is an experimental always-on variant: near a local bottom,
// add a small reinforcement to underwater positions before full armor
// is needed.
// ============================================================

import type { SimCandle, SimTrade } from "./sim-db";
import type { DcaExecutionAllocation } from "./sim-executor";

export interface SimDcaArmorConfig {
  enabled: boolean;
  reserve_floor_pct: number;
  max_dca_multiplier: number;
  max_dca_rounds: number;
  dca_frequency_ms: number;
  min_dca_per_position: number;
  deployed_ratio_trigger: number;
  underwater_ratio_trigger: number;
  max_tx_usd: number;
}

export const DEFAULT_SIM_DCA_ARMOR_CONFIG: SimDcaArmorConfig = {
  enabled: true,
  reserve_floor_pct: 0.10,
  max_dca_multiplier: 2.0,
  max_dca_rounds: 4,
  dca_frequency_ms: 10 * 60 * 60 * 1000,
  min_dca_per_position: 2.0,
  deployed_ratio_trigger: 0.50,
  underwater_ratio_trigger: 0.50,
  max_tx_usd: 75,
};

export interface SimArmorState {
  active: boolean;
  activated_at: number | null;
  round: number;
  last_round_at: number | null;
  total_deployed: number;
  initial_deployable: number;
}

export interface SimDcaAnchorConfig {
  enabled: boolean;
  reserve_floor_pct: number;
  budget_reserve_pct: number;
  deploy_pct_equity: number;
  min_anchor_usd: number;
  max_anchor_usd: number;
  min_underwater_pct: number;
  local_low_lookback_bars: number;
  local_low_buffer_pct: number;
  bid_below_local_low_pct: number;
  min_anchor_drop_pct: number;
  min_anchor_discount_pct: number;
  min_stuck_positions: number;
  min_stuck_exposure_pct: number;
  cooldown_ms: number;
  max_dca_multiplier: number;
  max_targets: number;
  target_ttl_ms: number;
  max_open_anchors: number;
  rescue_enabled: boolean;
  anchor_take_profit_pct: number;
  basket_min_anchor_profit_usd: number;
  basket_min_net_profit_usd: number;
  basket_max_net_loss_usd: number;
  basket_stale_hold_ms: number;
}

export const DEFAULT_SIM_DCA_ANCHOR_CONFIG: SimDcaAnchorConfig = {
  enabled: false,
  reserve_floor_pct: 0.08,
  budget_reserve_pct: 0.04,
  deploy_pct_equity: 0.04,
  min_anchor_usd: 10.0,
  max_anchor_usd: 60,
  min_underwater_pct: 4.0,
  local_low_lookback_bars: 288,
  local_low_buffer_pct: 0.15,
  bid_below_local_low_pct: 0.75,
  min_anchor_drop_pct: 7.0,
  min_anchor_discount_pct: 3.0,
  min_stuck_positions: 4,
  min_stuck_exposure_pct: 0.18,
  cooldown_ms: 18 * 60 * 60 * 1000,
  max_dca_multiplier: 2.0,
  max_targets: 1,
  target_ttl_ms: 6 * 60 * 60 * 1000,
  max_open_anchors: 2,
  rescue_enabled: true,
  anchor_take_profit_pct: 12.0,
  basket_min_anchor_profit_usd: 1.0,
  basket_min_net_profit_usd: 10,
  basket_max_net_loss_usd: 0,
  basket_stale_hold_ms: 3 * 24 * 60 * 60 * 1000,
};

const ROUND_DEPLOY_PCTS = [0.25, 0.33, 0.50, 1.0];

export function createArmorState(): SimArmorState {
  return {
    active: false,
    activated_at: null,
    round: 0,
    last_round_at: null,
    total_deployed: 0,
    initial_deployable: 0,
  };
}

export interface SimAnchorState {
  target_price: number | null;
  target_set_at: number | null;
  last_anchor_at: number | null;
}

export function createAnchorState(): SimAnchorState {
  return {
    target_price: null,
    target_set_at: null,
    last_anchor_at: null,
  };
}

export function markToMarketValue(openPositions: SimTrade[], price: number): number {
  return openPositions.reduce((sum, position) => {
    return sum + position.entry_amount_units * price;
  }, 0);
}

function netUnrealized(openPositions: SimTrade[], price: number): number {
  return openPositions.reduce((sum, position) => {
    return sum + position.entry_amount_units * (price - position.entry_price);
  }, 0);
}

function underwaterPositions(openPositions: SimTrade[], price: number, minUnderwaterPct = 0): SimTrade[] {
  return openPositions.filter(position => {
    const pnlPct = ((price - position.entry_price) / position.entry_price) * 100;
    return pnlPct < -minUnderwaterPct;
  });
}

export function nonAnchorPositions(openPositions: SimTrade[]): SimTrade[] {
  return openPositions.filter(position => position.role !== "dca_anchor");
}

function anchorPositions(openPositions: SimTrade[]): SimTrade[] {
  return openPositions.filter(position => position.role === "dca_anchor");
}

function totalEntryUsd(openPositions: SimTrade[]): number {
  return openPositions.reduce((sum, position) => sum + position.entry_amount_usd, 0);
}

function weightedEntryPrice(openPositions: SimTrade[]): number | null {
  const totalUnits = openPositions.reduce((sum, position) => sum + position.entry_amount_units, 0);
  const totalUsd = totalEntryUsd(openPositions);
  return totalUnits > 0 ? totalUsd / totalUnits : null;
}

export function getAnchorReservedCash(
  openPositions: SimTrade[],
  cash: number,
  walletTotal: number,
  config: SimDcaAnchorConfig
): number {
  if (!config.enabled) return 0;

  const anchorExposure = totalEntryUsd(anchorPositions(openPositions));
  const reserveBudget = Math.max(0, walletTotal * config.budget_reserve_pct - anchorExposure);
  return Math.min(cash, reserveBudget);
}

function anchorTargetSetup(
  openPositions: SimTrade[],
  history: SimCandle[],
  candle: SimCandle,
  walletTotal: number,
  config: SimDcaAnchorConfig
): { targets: SimTrade[]; targetPrice: number } | null {
  const tradablePositions = nonAnchorPositions(openPositions);
  const targets = underwaterPositions(tradablePositions, candle.close, config.min_underwater_pct);
  if (targets.length < config.min_stuck_positions) return null;

  const stuckExposure = totalEntryUsd(targets);
  if (walletTotal > 0 && stuckExposure / walletTotal < config.min_stuck_exposure_pct) return null;

  const lookback = history.slice(-config.local_low_lookback_bars);
  if (lookback.length < Math.min(72, config.local_low_lookback_bars)) return null;

  const localLow = Math.min(...lookback.map(item => item.low));
  const localHigh = Math.max(...lookback.map(item => item.high));
  const dropFromHigh = localHigh > 0 ? ((localHigh - candle.close) / localHigh) * 100 : 0;
  if (dropFromHigh < config.min_anchor_drop_pct) return null;

  const weightedEntry = weightedEntryPrice(targets);
  if (weightedEntry == null) return null;

  const localLowBid = localLow * (1 - config.bid_below_local_low_pct / 100);
  const entryDiscountBid = weightedEntry * (1 - config.min_anchor_discount_pct / 100);
  const legacyBufferBid = localLow * (1 + config.local_low_buffer_pct / 100);
  const targetPrice = Math.min(localLowBid, entryDiscountBid, legacyBufferBid);

  return { targets, targetPrice };
}

export function calculateDcaAllocations(
  openPositions: SimTrade[],
  price: number,
  capitalToDeploy: number,
  minDcaPerPosition: number,
  maxDcaMultiplier: number,
  maxTargets = Number.POSITIVE_INFINITY
): DcaExecutionAllocation[] {
  const underwater = underwaterPositions(openPositions, price);
  if (underwater.length === 0 || capitalToDeploy < minDcaPerPosition) return [];

  const weighted = underwater
    .map(position => ({
      position,
      weight: Math.abs(((price - position.entry_price) / position.entry_price) * 100),
    }))
    .filter(item => item.weight > 0)
    .sort((a, b) => b.weight - a.weight)
    .slice(0, maxTargets);

  const totalWeight = weighted.reduce((sum, item) => sum + item.weight, 0);
  if (totalWeight <= 0) return [];

  const allocations: DcaExecutionAllocation[] = [];
  let remaining = capitalToDeploy;

  for (const item of weighted) {
    const position = item.position;
    let amount = capitalToDeploy * (item.weight / totalWeight);

    if (amount < minDcaPerPosition) continue;

    const maxDca = position.entry_amount_usd * (maxDcaMultiplier - 1);
    if (amount > maxDca) amount = maxDca;
    if (amount > remaining) amount = remaining;
    if (amount < minDcaPerPosition) continue;

    const oldUnits = position.entry_amount_units;
    const newUnits = price > 0 ? amount / price : 0;
    const totalUnits = oldUnits + newUnits;
    const totalInvested = position.entry_amount_usd + amount;
    const newEntry = totalUnits > 0 ? totalInvested / totalUnits : position.entry_price;
    const improvementPct = ((position.entry_price - newEntry) / position.entry_price) * 100;

    allocations.push({
      position_id: position.id!,
      old_entry: position.entry_price,
      new_entry: newEntry,
      dca_amount: amount,
      old_size_usd: position.entry_amount_usd,
      new_size_usd: position.entry_amount_usd + amount,
      improvement_pct: improvementPct,
      role: position.role,
    });

    remaining -= amount;
    if (remaining < minDcaPerPosition) break;
  }

  return allocations;
}

export function evaluateArmorTrigger(
  openPositions: SimTrade[],
  price: number,
  cash: number,
  walletTotal: number,
  config: SimDcaArmorConfig
): { shouldActivate: boolean; deployable: number; reason: string } {
  if (!config.enabled || openPositions.length === 0) {
    return { shouldActivate: false, deployable: 0, reason: "Armor disabled or no positions" };
  }

  const totalInvested = openPositions.reduce((sum, position) => sum + position.entry_amount_usd, 0);
  const deployedRatio = walletTotal > 0 ? totalInvested / walletTotal : 0;
  const underwaterRatio = openPositions.length > 0
    ? underwaterPositions(openPositions, price).length / openPositions.length
    : 0;
  const unrealized = netUnrealized(openPositions, price);
  const reserveFloor = walletTotal * config.reserve_floor_pct;
  const deployable = Math.max(0, cash - reserveFloor);

  if (deployedRatio < config.deployed_ratio_trigger) {
    return { shouldActivate: false, deployable, reason: "Deployed ratio below threshold" };
  }
  if (underwaterRatio < config.underwater_ratio_trigger) {
    return { shouldActivate: false, deployable, reason: "Underwater ratio below threshold" };
  }
  if (unrealized >= 0) {
    return { shouldActivate: false, deployable, reason: "Net unrealized is positive" };
  }
  if (deployable < config.min_dca_per_position) {
    return { shouldActivate: false, deployable, reason: "Deployable capital below minimum" };
  }

  return { shouldActivate: true, deployable, reason: "Armor trigger met" };
}

export function evaluateArmorExit(
  openPositions: SimTrade[],
  price: number,
  cash: number,
  walletTotal: number,
  state: SimArmorState,
  config: SimDcaArmorConfig
): { shouldExit: boolean; reason: string } {
  if (state.round >= config.max_dca_rounds) {
    return { shouldExit: true, reason: "Max rounds reached" };
  }
  if (netUnrealized(openPositions, price) >= 0) {
    return { shouldExit: true, reason: "Portfolio at collective breakeven" };
  }

  const underwaterRatio = openPositions.length > 0
    ? underwaterPositions(openPositions, price).length / openPositions.length
    : 0;
  if (underwaterRatio < config.underwater_ratio_trigger) {
    return { shouldExit: true, reason: "Underwater ratio dropped" };
  }

  const reserveFloor = walletTotal * config.reserve_floor_pct;
  if (cash <= reserveFloor) {
    return { shouldExit: true, reason: "Dry powder exhausted" };
  }

  return { shouldExit: false, reason: "" };
}

export function calculateArmorRound(
  openPositions: SimTrade[],
  price: number,
  cash: number,
  walletTotal: number,
  state: SimArmorState,
  config: SimDcaArmorConfig
): DcaExecutionAllocation[] {
  const reserveFloor = walletTotal * config.reserve_floor_pct;
  const availableCapital = Math.max(0, cash - reserveFloor);
  if (availableCapital < config.min_dca_per_position) return [];

  const roundIdx = Math.min(state.round, ROUND_DEPLOY_PCTS.length - 1);
  const capitalToDeploy = Math.min(
    availableCapital * ROUND_DEPLOY_PCTS[roundIdx],
    availableCapital,
    config.max_tx_usd
  );

  return calculateDcaAllocations(
    openPositions,
    price,
    capitalToDeploy,
    config.min_dca_per_position,
    config.max_dca_multiplier
  );
}

export function calculateAnchorLimitRound(
  openPositions: SimTrade[],
  history: SimCandle[],
  candle: SimCandle,
  cash: number,
  walletTotal: number,
  state: SimAnchorState,
  config: SimDcaAnchorConfig
): { allocations: DcaExecutionAllocation[]; fillPrice: number | null } {
  if (!config.enabled || openPositions.length === 0) return { allocations: [], fillPrice: null };

  const now = candle.timestamp;
  if (state.last_anchor_at != null && (now - state.last_anchor_at) * 1000 < config.cooldown_ms) {
    return { allocations: [], fillPrice: null };
  }

  if (state.target_price != null && state.target_set_at != null) {
    const expired = (now - state.target_set_at) * 1000 > config.target_ttl_ms;
    if (expired) {
      state.target_price = null;
      state.target_set_at = null;
    }
  }

  if (state.target_price == null) {
    const setup = anchorTargetSetup(openPositions, history, candle, walletTotal, config);
    if (setup == null) return { allocations: [], fillPrice: null };

    state.target_price = setup.targetPrice;
    state.target_set_at = now;
  }

  const targetPrice = state.target_price;
  if (targetPrice == null || candle.low > targetPrice) {
    return { allocations: [], fillPrice: null };
  }

  const targets = underwaterPositions(nonAnchorPositions(openPositions), targetPrice, config.min_underwater_pct);
  if (targets.length === 0) {
    state.target_price = null;
    state.target_set_at = null;
    return { allocations: [], fillPrice: null };
  }

  const reserveFloor = walletTotal * config.reserve_floor_pct;
  const availableCapital = Math.max(0, cash - reserveFloor);
  const capitalToDeploy = Math.min(
    availableCapital,
    walletTotal * config.deploy_pct_equity,
    config.max_anchor_usd
  );
  if (capitalToDeploy < config.min_anchor_usd) return { allocations: [], fillPrice: null };

  const allocations = calculateDcaAllocations(
    targets,
    targetPrice,
    capitalToDeploy,
    config.min_anchor_usd,
    config.max_dca_multiplier,
    config.max_targets
  );

  if (allocations.length === 0) return { allocations: [], fillPrice: null };

  state.last_anchor_at = now;
  state.target_price = null;
  state.target_set_at = null;

  return { allocations, fillPrice: targetPrice };
}

export function calculateAnchorLimitBuy(
  openPositions: SimTrade[],
  history: SimCandle[],
  candle: SimCandle,
  cash: number,
  walletTotal: number,
  state: SimAnchorState,
  config: SimDcaAnchorConfig
): { amountUsd: number; fillPrice: number | null } {
  if (!config.enabled || openPositions.length === 0) return { amountUsd: 0, fillPrice: null };

  const anchors = anchorPositions(openPositions);
  if (anchors.length >= config.max_open_anchors) return { amountUsd: 0, fillPrice: null };

  const now = candle.timestamp;
  if (state.last_anchor_at != null && (now - state.last_anchor_at) * 1000 < config.cooldown_ms) {
    return { amountUsd: 0, fillPrice: null };
  }

  if (state.target_price != null && state.target_set_at != null) {
    const expired = (now - state.target_set_at) * 1000 > config.target_ttl_ms;
    if (expired) {
      state.target_price = null;
      state.target_set_at = null;
    }
  }

  if (state.target_price == null) {
    const setup = anchorTargetSetup(openPositions, history, candle, walletTotal, config);
    if (setup == null) return { amountUsd: 0, fillPrice: null };

    state.target_price = setup.targetPrice;
    state.target_set_at = now;
  }

  const targetPrice = state.target_price;
  if (targetPrice == null || candle.low > targetPrice) {
    return { amountUsd: 0, fillPrice: null };
  }

  const reserveFloor = walletTotal * config.reserve_floor_pct;
  const availableCapital = Math.max(0, cash - reserveFloor);
  const anchorExposure = totalEntryUsd(anchors);
  const remainingAnchorBudget = Math.max(0, walletTotal * config.budget_reserve_pct - anchorExposure);
  const amountUsd = Math.min(
    availableCapital,
    remainingAnchorBudget,
    walletTotal * config.deploy_pct_equity,
    config.max_anchor_usd
  );

  if (amountUsd < config.min_anchor_usd) return { amountUsd: 0, fillPrice: null };

  state.last_anchor_at = now;
  state.target_price = null;
  state.target_set_at = null;

  return { amountUsd, fillPrice: targetPrice };
}

export function selectAnchorBasketExit(
  openPositions: SimTrade[],
  price: number,
  now: number,
  config: SimDcaAnchorConfig = DEFAULT_SIM_DCA_ANCHOR_CONFIG
): number[] {
  const anchors = anchorPositions(openPositions);
  if (anchors.length === 0) return [];

  const anchorItems = anchors.map(position => {
    const pnl = position.entry_amount_units * (price - position.entry_price);
    const pnlPct = ((price - position.entry_price) / position.entry_price) * 100;
    return { position, pnl, pnlPct };
  });
  const anchorPnl = anchorItems.reduce((sum, item) => sum + item.pnl, 0);
  const bestAnchorPnlPct = Math.max(...anchorItems.map(item => item.pnlPct));
  if (anchorPnl < config.basket_min_anchor_profit_usd && bestAnchorPnlPct < config.anchor_take_profit_pct) return [];

  const underwater = openPositions
    .filter(position => position.role !== "dca_anchor" && price < position.entry_price)
    .map(position => ({
      position,
      pnl: position.entry_amount_units * (price - position.entry_price),
      holdMs: (now - Math.floor(new Date(position.entry_time).getTime() / 1000)) * 1000,
    }))
    .filter(item => item.holdMs >= config.basket_stale_hold_ms || anchorPnl + item.pnl >= config.basket_min_net_profit_usd)
    .sort((a, b) => {
      const aEff = Math.abs(a.pnl) / Math.max(a.position.entry_amount_usd, 0.01);
      const bEff = Math.abs(b.pnl) / Math.max(b.position.entry_amount_usd, 0.01);
      return aEff - bEff;
    });

  if (underwater.length === 0) {
    return bestAnchorPnlPct >= config.anchor_take_profit_pct
      ? anchors.map(position => position.id!)
      : [];
  }

  const selected: number[] = anchors.map(position => position.id!);
  let basketPnl = anchorPnl;

  for (const item of underwater) {
    if (basketPnl + item.pnl < config.basket_min_net_profit_usd - config.basket_max_net_loss_usd) continue;
    selected.push(item.position.id!);
    basketPnl += item.pnl;
  }

  if (selected.length > anchors.length && basketPnl >= config.basket_min_net_profit_usd - config.basket_max_net_loss_usd) {
    return selected;
  }

  return bestAnchorPnlPct >= config.anchor_take_profit_pct ? anchors.map(position => position.id!) : [];
}
