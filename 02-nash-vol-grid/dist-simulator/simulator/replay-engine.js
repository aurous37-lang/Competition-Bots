"use strict";
// ============================================================
// Simulator — Replay Engine
//
// Processes historical candles one-at-a-time (1 per second)
// to simulate what the live MonLoop strategy would have done.
//
// Phase 1 — WARMUP (before test_from):
//   Candles are processed but no trades are opened.
//   Indicators build up their required history.
//
// Phase 2 — TEST (test_from → test_to):
//   Full simulation: evaluate entry/exit signals each bar,
//   execute virtual trades, run the prediction engine.
//
// Neither phase peeks at future candles.
// ============================================================
Object.defineProperty(exports, "__esModule", { value: true });
exports.runReplay = runReplay;
const sim_db_1 = require("./sim-db");
const sim_strategy_1 = require("./sim-strategy");
const sim_executor_1 = require("./sim-executor");
const sim_dca_1 = require("./sim-dca");
const prediction_sim_1 = require("./prediction-sim");
const sim_vol_grid_1 = require("./sim-vol-grid");
// ============================================================
// HELPERS
// ============================================================
function tsToDate(ts) {
    return new Date(ts * 1000).toISOString().slice(0, 16).replace("T", " ");
}
function progressBar(done, total, width = 30) {
    const pct = total > 0 ? done / total : 0;
    const filled = Math.round(pct * width);
    return `[${"█".repeat(filled)}${"░".repeat(width - filled)}] ${(pct * 100).toFixed(1)}%`;
}
function shouldAdjustBox(candle) {
    const d = new Date(candle.timestamp * 1000);
    return d.getUTCMinutes() === 0;
}
function clampStep(current, target, maxStepPct = 5) {
    if (current <= 0)
        return target;
    const maxStep = current * (maxStepPct / 100);
    if (target > current + maxStep)
        return current + maxStep;
    if (target < current - maxStep)
        return current - maxStep;
    return target;
}
function calculateRollingBox(history, currentBox) {
    const lookback = history.slice(-576); // 2 days of 5-minute candles
    if (lookback.length < 144)
        return currentBox;
    const low = Math.min(...lookback.map(c => c.low));
    const high = Math.max(...lookback.map(c => c.high));
    if (low <= 0 || high <= low)
        return currentBox;
    const range = high - low;
    const targetFloor = low + range * 0.04;
    const targetCeiling = high - range * 0.04;
    const nextFloor = clampStep(currentBox.floor, targetFloor);
    const nextCeiling = clampStep(currentBox.ceiling, targetCeiling);
    const minWidth = Math.max(currentBox.ceiling - currentBox.floor, currentBox.floor * 0.08);
    if (nextCeiling - nextFloor < minWidth * 0.7) {
        return currentBox;
    }
    return {
        ...currentBox,
        floor: nextFloor,
        ceiling: nextCeiling,
    };
}
function evaluateChannelStabilityGuard(history, state) {
    const lookback = history.slice(-2016);
    if (lookback.length < 2)
        return { blockEntry: false, blockDca: false, rangePct: 0 };
    const rollingHigh = Math.max(...lookback.map(candle => candle.high));
    const rollingLow = Math.min(...lookback.map(candle => candle.low));
    const mid = (rollingHigh + rollingLow) / 2;
    const rangePct = mid > 0 ? ((rollingHigh - rollingLow) / mid) * 100 : 0;
    const isStable = rangePct <= 35.0;
    state.unstableStreak = isStable ? 0 : state.unstableStreak + 1;
    if (!isStable) {
        state.entryBlocks++;
        state.dcaBlocks++;
    }
    return { blockEntry: !isStable, blockDca: !isStable, rangePct };
}
function evaluateLockoutRecoveryState(currentTs, state) {
    if (state.lastEntryTs == null) {
        return { inRecovery: false, inLockout: false, maxPositionsOverride: null, minConfluence: null };
    }
    if (state.recoveryActiveUntil != null && currentTs < state.recoveryActiveUntil) {
        return { inRecovery: true, inLockout: false, maxPositionsOverride: 2, minConfluence: 3 };
    }
    const gapDays = (currentTs - state.lastEntryTs) / 86400;
    return { inRecovery: false, inLockout: gapDays >= 14, maxPositionsOverride: null, minConfluence: null };
}
function recordLockoutEntry(currentTs, state) {
    const triggered = state.lastEntryTs != null && (currentTs - state.lastEntryTs) / 86400 >= 14;
    state.lastEntryTs = currentTs;
    if (triggered) {
        state.recoveryActiveUntil = currentTs + 72 * 60 * 60;
        state.triggered++;
    }
}
function evaluateDcaAnchoringGate(indicators, momentum30mPct) {
    if (indicators.rsi_14 == null) {
        return { allowed: false, reason: "RSI unavailable" };
    }
    if (indicators.rsi_14 >= 38) {
        return { allowed: false, reason: `RSI ${indicators.rsi_14.toFixed(1)} >= 38` };
    }
    if (momentum30mPct <= -1.5) {
        return { allowed: false, reason: `30m momentum ${momentum30mPct.toFixed(2)} <= -1.50` };
    }
    if (momentum30mPct > 0) {
        return { allowed: false, reason: `30m momentum ${momentum30mPct.toFixed(2)} > 0` };
    }
    return {
        allowed: true,
        reason: `RSI ${indicators.rsi_14.toFixed(1)} < 38 and 30m momentum ${momentum30mPct.toFixed(2)} stabilized`,
    };
}
// ============================================================
// MAIN REPLAY
// ============================================================
async function runReplay(opts) {
    const { mainDb, runDb, warmupFrom, testFrom, testTo, startingWallet, replaySpeedMs, verbose, } = opts;
    const sizingMode = opts.sizingMode || "cash";
    const dcaArmorEnabled = opts.dcaArmor || false;
    const dcaAnchorEnabled = opts.dcaAnchor || false;
    const boxAutoAdjustEnabled = opts.boxAutoAdjust || opts.c5Meta || false;
    const volGridEnabled = opts.volGrid || false;
    const channelStabilityGuardEnabled = opts.channelStabilityGuard || false;
    const lockoutRecoveryEnabled = opts.lockoutRecovery || false;
    const settleOpenAtEnd = opts.settleOpenAtEnd || opts.c5Meta || false;
    const capitalAllocator = opts.capitalAllocator || "classic";
    const regimeMomentumEnabled = opts.regimeMomentum || false;
    const dcaAnchoringEnabled = opts.dcaAnchoring || false;
    const momentumProfile = opts.momentumProfile || "balanced";
    const dcaArmorConfig = {
        ...sim_dca_1.DEFAULT_SIM_DCA_ARMOR_CONFIG,
        ...(capitalAllocator === "compound" ? {
            reserve_floor_pct: 0,
            max_dca_multiplier: 3.5,
            max_dca_rounds: 8,
            dca_frequency_ms: 2 * 60 * 60 * 1000,
            min_dca_per_position: 1.0,
            deployed_ratio_trigger: 0.25,
            underwater_ratio_trigger: 0.25,
            max_tx_usd: 300,
        } : {}),
        ...opts.dcaArmorOverrides,
        enabled: dcaArmorEnabled,
    };
    const dcaAnchorConfig = {
        ...sim_dca_1.DEFAULT_SIM_DCA_ANCHOR_CONFIG,
        ...opts.dcaAnchorOverrides,
        enabled: dcaAnchorEnabled,
    };
    (0, sim_executor_1.initVirtualWallet)(startingWallet);
    const armorState = (0, sim_dca_1.createArmorState)();
    const anchorState = (0, sim_dca_1.createAnchorState)();
    const anchorRescueState = (0, sim_dca_1.createAnchorState)();
    let dcaArmorActions = 0;
    let dcaAnchoringBlocks = 0;
    let dcaAnchorActions = 0;
    let dcaArmorDeployed = 0;
    let dcaAnchorDeployed = 0;
    const channelState = { unstableStreak: 0, entryBlocks: 0, dcaBlocks: 0 };
    const lockoutState = {
        lastEntryTs: null,
        recoveryActiveUntil: null,
        triggered: 0,
        recoveryBars: 0,
        lockoutBars: 0,
    };
    const box = (0, sim_strategy_1.getBoxConfig)();
    let activeBox = { ...box };
    const volGridState = (0, sim_vol_grid_1.createVolGridState)(activeBox);
    const fullConfig = (0, sim_strategy_1.loadSimConfig)();
    // Save run metadata
    (0, sim_db_1.simSetMeta)(runDb, "warmup_from", warmupFrom);
    (0, sim_db_1.simSetMeta)(runDb, "test_from", testFrom);
    (0, sim_db_1.simSetMeta)(runDb, "test_to", testTo);
    (0, sim_db_1.simSetMeta)(runDb, "starting_wallet", String(startingWallet));
    (0, sim_db_1.simSetMeta)(runDb, "box_floor", String(box.floor));
    (0, sim_db_1.simSetMeta)(runDb, "box_ceiling", String(box.ceiling));
    (0, sim_db_1.simSetMeta)(runDb, "sizing_mode", sizingMode);
    (0, sim_db_1.simSetMeta)(runDb, "dca_armor_enabled", String(dcaArmorEnabled));
    (0, sim_db_1.simSetMeta)(runDb, "dca_anchor_enabled", String(dcaAnchorEnabled));
    (0, sim_db_1.simSetMeta)(runDb, "box_auto_adjust_enabled", String(boxAutoAdjustEnabled));
    (0, sim_db_1.simSetMeta)(runDb, "vol_grid_enabled", String(volGridEnabled));
    (0, sim_db_1.simSetMeta)(runDb, "channel_stability_guard_enabled", String(channelStabilityGuardEnabled));
    (0, sim_db_1.simSetMeta)(runDb, "lockout_recovery_enabled", String(lockoutRecoveryEnabled));
    (0, sim_db_1.simSetMeta)(runDb, "c5_meta_enabled", String(opts.c5Meta || false));
    (0, sim_db_1.simSetMeta)(runDb, "settle_open_at_end", String(settleOpenAtEnd));
    (0, sim_db_1.simSetMeta)(runDb, "capital_allocator", capitalAllocator);
    (0, sim_db_1.simSetMeta)(runDb, "regime_momentum_enabled", String(regimeMomentumEnabled));
    (0, sim_db_1.simSetMeta)(runDb, "dca_anchoring_enabled", String(dcaAnchoringEnabled));
    (0, sim_db_1.simSetMeta)(runDb, "momentum_profile", momentumProfile);
    (0, sim_db_1.simSetMeta)(runDb, "started_at", new Date().toISOString());
    const warmupFromTs = Math.floor(new Date(warmupFrom).getTime() / 1000);
    const testFromTs = Math.floor(new Date(testFrom).getTime() / 1000);
    const testToTs = Math.floor(new Date(testTo + "T23:59:59Z").getTime() / 1000);
    // Load all candles for both warmup and test periods
    const allCandles = (0, sim_db_1.getCandlesInRange)(mainDb, warmupFromTs, testToTs);
    if (allCandles.length === 0) {
        throw new Error(`No candles found between ${warmupFrom} and ${testTo}. Run data-loader first.`);
    }
    const warmupCandles = allCandles.filter(c => c.timestamp < testFromTs);
    const testCandles = allCandles.filter(c => c.timestamp >= testFromTs);
    console.log(`[replay] Warmup: ${warmupCandles.length} candles (${warmupFrom} → ${testFrom})`);
    console.log(`[replay] Test:   ${testCandles.length} candles (${testFrom} → ${testTo})`);
    console.log(`[replay] Starting wallet: $${startingWallet}`);
    console.log(`[replay] Box: $${box.floor} — $${box.ceiling}`);
    console.log(`[replay] Sizing mode: ${sizingMode}`);
    console.log(`[replay] DCA Armor: ${dcaArmorEnabled ? "on" : "off"}`);
    console.log(`[replay] DCA Anchor: ${dcaAnchorEnabled ? "on" : "off"}`);
    console.log(`[replay] Box auto-adjust: ${boxAutoAdjustEnabled ? "on" : "off"}`);
    console.log(`[replay] Vol grid: ${volGridEnabled ? "on" : "off"}`);
    console.log(`[replay] Channel guard: ${channelStabilityGuardEnabled ? "on" : "off"}`);
    console.log(`[replay] Lockout recovery: ${lockoutRecoveryEnabled ? "on" : "off"}`);
    console.log(`[replay] Settle open at end: ${settleOpenAtEnd ? "on" : "off"}`);
    console.log(`[replay] Allocator: ${capitalAllocator}`);
    console.log(`[replay] Regime momentum: ${regimeMomentumEnabled ? momentumProfile : "off"}`);
    if (opts.c5Meta)
        console.log(`[replay] Competitor 5 meta: on`);
    const startTime = Date.now();
    // ─── PHASE 1: WARMUP ──────────────────────────────────────────
    // Build indicator history without making trades
    const warmupHistory = [];
    process.stdout.write("[replay] Warming up indicators...");
    for (const candle of warmupCandles) {
        warmupHistory.push(candle);
    }
    console.log(` done (${warmupHistory.length} candles, ~${(warmupHistory.length * 5 / 60).toFixed(1)}h of history)`);
    // ─── PHASE 2: TEST ────────────────────────────────────────────
    // Full simulation: entry/exit + predictions
    const history = [...warmupHistory];
    let testBarsDone = 0;
    let totalTrades = 0;
    let lastProgressUpdate = 0;
    console.log(`[replay] Starting test simulation...`);
    for (const candle of testCandles) {
        history.push(candle);
        if (volGridEnabled) {
            activeBox = (0, sim_vol_grid_1.maybeAdjustVolGridBox)(volGridState, history);
        }
        else if (boxAutoAdjustEnabled && shouldAdjustBox(candle)) {
            activeBox = calculateRollingBox(history, activeBox);
        }
        const volGridContext = volGridEnabled ? (0, sim_vol_grid_1.computeVolGridContext)(history, volGridState.last_entry_ts) : undefined;
        // Build market state from candle slice (no lookahead)
        const market = (0, sim_strategy_1.buildSimMarket)(history, candle);
        const indicators = (0, sim_strategy_1.computeSimIndicators)(history.slice(-300)); // use last 300 bars for indicator calc
        const momentumContext = (0, sim_strategy_1.computeSimMomentumContext)(history);
        const regime = (0, sim_strategy_1.detectSimRegime)(history);
        const avgVolume = (0, sim_strategy_1.computeAvgVolume)(history);
        const localHigh6h = (0, sim_executor_1.computeLocalHigh6h)(history);
        const channelGuard = channelStabilityGuardEnabled
            ? evaluateChannelStabilityGuard(history, channelState)
            : { blockEntry: false, blockDca: false, rangePct: 0 };
        const lockoutRecovery = lockoutRecoveryEnabled
            ? evaluateLockoutRecoveryState(candle.timestamp, lockoutState)
            : { inRecovery: false, inLockout: false, maxPositionsOverride: null, minConfluence: null };
        if (lockoutRecovery.inRecovery)
            lockoutState.recoveryBars++;
        if (lockoutRecovery.inLockout)
            lockoutState.lockoutBars++;
        // Get current open positions from run DB
        const openPositions = (0, sim_db_1.simGetOpenTrades)(runDb);
        // Update peak upside for all open positions
        (0, sim_executor_1.updatePeakUpside)(runDb, openPositions, market.price_usd);
        // ── EXIT CHECKS ──────────────────────────────────────────
        for (const position of openPositions) {
            // Re-read latest state (role may have been updated by demotion)
            const latestPositions = (0, sim_db_1.simGetOpenTrades)(runDb);
            const latestPos = latestPositions.find(p => p.id === position.id);
            if (!latestPos)
                continue;
            if (latestPos.role === "dca_anchor")
                continue;
            const exitSignal = (0, sim_strategy_1.evaluateSimExit)(candle, market, latestPos, latestPositions, activeBox, regime, {
                regimeMomentum: regimeMomentumEnabled,
                momentumProfile,
                momentumContext,
                volGridContext,
            });
            if (exitSignal.action === "sell") {
                const result = (0, sim_executor_1.executeSell)(runDb, exitSignal, candle);
                if (result) {
                    (0, prediction_sim_1.resolveTradePrediction)(runDb, result.trade_id, result.exit_price, candle.timestamp);
                    if (verbose) {
                        const pnlSign = result.pnl_usd >= 0 ? "+" : "";
                        console.log(`  [${tsToDate(candle.timestamp)}] SELL #${result.trade_id} ${pnlSign}$${result.pnl_usd.toFixed(2)} (${pnlSign}${result.pnl_pct.toFixed(2)}%) via ${result.exit_reason} | wallet: $${result.wallet_after.toFixed(2)}`);
                    }
                }
            }
        }
        if (dcaAnchorEnabled) {
            const basketPositions = (0, sim_db_1.simGetOpenTrades)(runDb);
            const basketExitIds = (0, sim_dca_1.selectAnchorBasketExit)(basketPositions, market.price_usd, candle.timestamp, dcaAnchorConfig);
            if (basketExitIds.length > 0) {
                const result = (0, sim_executor_1.executeBasketSell)(runDb, basketExitIds, market.price_usd, candle.timestamp, "dca_anchor_basket");
                if (result.closed > 0) {
                    for (const tradeId of basketExitIds) {
                        (0, prediction_sim_1.resolveTradePrediction)(runDb, tradeId, market.price_usd, candle.timestamp);
                    }
                }
            }
        }
        // ── ENTRY CHECK ───────────────────────────────────────────
        // Refresh open positions after exits
        let openAfterExits = (0, sim_db_1.simGetOpenTrades)(runDb);
        let walletTotal = (0, sim_executor_1.getVirtualWallet)() + (0, sim_dca_1.markToMarketValue)(openAfterExits, market.price_usd);
        let skipNormalEntry = false;
        if (dcaAnchorEnabled) {
            if (dcaAnchorConfig.rescue_enabled) {
                const anchorAllocations = (0, sim_dca_1.calculateAnchorLimitRound)(openAfterExits, history.slice(0, -1), candle, (0, sim_executor_1.getVirtualWallet)(), walletTotal, anchorRescueState, dcaAnchorConfig);
                const anchorDeployed = anchorAllocations.fillPrice != null
                    ? (0, sim_executor_1.executeDcaReinforcements)(runDb, anchorAllocations.allocations, anchorAllocations.fillPrice, candle.timestamp, "dca_anchor", 1)
                    : 0;
                if (anchorDeployed > 0) {
                    dcaAnchorActions += anchorAllocations.allocations.length;
                    dcaAnchorDeployed += anchorDeployed;
                    openAfterExits = (0, sim_db_1.simGetOpenTrades)(runDb);
                    walletTotal = (0, sim_executor_1.getVirtualWallet)() + (0, sim_dca_1.markToMarketValue)(openAfterExits, market.price_usd);
                }
            }
            const anchorResult = (0, sim_dca_1.calculateAnchorLimitBuy)(openAfterExits, history.slice(0, -1), candle, (0, sim_executor_1.getVirtualWallet)(), walletTotal, anchorState, dcaAnchorConfig);
            const buyResult = anchorResult.fillPrice != null
                ? (0, sim_executor_1.executeAnchorBuy)(runDb, anchorResult.amountUsd, anchorResult.fillPrice, candle.timestamp)
                : null;
            if (buyResult) {
                totalTrades++;
                dcaAnchorActions += 1;
                dcaAnchorDeployed += buyResult.amount_usd;
                openAfterExits = (0, sim_db_1.simGetOpenTrades)(runDb);
                walletTotal = (0, sim_executor_1.getVirtualWallet)() + (0, sim_dca_1.markToMarketValue)(openAfterExits, market.price_usd);
            }
        }
        if (dcaArmorEnabled && !channelGuard.blockDca) {
            const anchorReserve = dcaAnchorEnabled
                ? (0, sim_dca_1.getAnchorReservedCash)(openAfterExits, (0, sim_executor_1.getVirtualWallet)(), walletTotal, dcaAnchorConfig)
                : 0;
            const armorCash = Math.max(0, (0, sim_executor_1.getVirtualWallet)() - anchorReserve);
            const armorPositions = (0, sim_dca_1.nonAnchorPositions)(openAfterExits);
            if (!armorState.active) {
                const trigger = (0, sim_dca_1.evaluateArmorTrigger)(armorPositions, market.price_usd, armorCash, walletTotal, dcaArmorConfig);
                if (trigger.shouldActivate) {
                    armorState.active = true;
                    armorState.activated_at = candle.timestamp;
                    armorState.round = 0;
                    armorState.last_round_at = null;
                    armorState.total_deployed = 0;
                    armorState.initial_deployable = trigger.deployable;
                }
            }
            if (armorState.active) {
                const exitCheck = (0, sim_dca_1.evaluateArmorExit)(armorPositions, market.price_usd, armorCash, walletTotal, armorState, dcaArmorConfig);
                if (exitCheck.shouldExit) {
                    armorState.active = false;
                }
                else {
                    const timeForRound = armorState.last_round_at == null
                        || (candle.timestamp - armorState.last_round_at) * 1000 >= dcaArmorConfig.dca_frequency_ms;
                    let dcaGate = { allowed: true, reason: "" };
                    if (dcaAnchoringEnabled) {
                        dcaGate = evaluateDcaAnchoringGate(indicators, momentumContext.momentum_30m_pct);
                    }
                    else if (regimeMomentumEnabled) {
                        dcaGate = (0, sim_strategy_1.evaluateMomentumDcaGate)(indicators, momentumContext, momentumProfile);
                    }
                    if (timeForRound && dcaGate.allowed) {
                        const allocations = (0, sim_dca_1.calculateArmorRound)(armorPositions, market.price_usd, armorCash, walletTotal, armorState, dcaArmorConfig);
                        const deployed = (0, sim_executor_1.executeDcaReinforcements)(runDb, allocations, market.price_usd, candle.timestamp, "dca_armor", armorState.round + 1);
                        if (deployed > 0) {
                            armorState.round += 1;
                            armorState.last_round_at = candle.timestamp;
                            armorState.total_deployed += deployed;
                            dcaArmorActions += allocations.length;
                            dcaArmorDeployed += deployed;
                            openAfterExits = (0, sim_db_1.simGetOpenTrades)(runDb);
                            walletTotal = (0, sim_executor_1.getVirtualWallet)() + (0, sim_dca_1.markToMarketValue)(openAfterExits, market.price_usd);
                        }
                    }
                    else if (timeForRound && !dcaGate.allowed) {
                        dcaAnchoringBlocks += 1;
                    }
                    skipNormalEntry = armorState.active;
                }
            }
        }
        if (skipNormalEntry) {
            testBarsDone++;
            continue;
        }
        if (channelGuard.blockEntry) {
            testBarsDone++;
            continue;
        }
        const anchorReserveForEntry = dcaAnchorEnabled
            ? (0, sim_dca_1.getAnchorReservedCash)(openAfterExits, (0, sim_executor_1.getVirtualWallet)(), walletTotal, dcaAnchorConfig)
            : 0;
        const normalCash = Math.max(0, (0, sim_executor_1.getVirtualWallet)() - anchorReserveForEntry);
        const sizingBalance = sizingMode === "equity" ? Math.max(0, walletTotal - anchorReserveForEntry) : normalCash;
        if (volGridContext) {
            const volGridBlock = (0, sim_vol_grid_1.getVolGridEntryBlock)(candle, market.price_usd, (0, sim_dca_1.nonAnchorPositions)(openAfterExits), volGridContext);
            if (volGridBlock) {
                testBarsDone++;
                continue;
            }
        }
        const effectiveEntryOptimizer = lockoutRecovery.maxPositionsOverride != null || lockoutRecovery.minConfluence != null
            ? {
                ...(opts.entryOptimizer || {}),
                max_positions: lockoutRecovery.maxPositionsOverride ?? opts.entryOptimizer?.max_positions,
                min_confluence: Math.max(opts.entryOptimizer?.min_confluence ?? 0, lockoutRecovery.minConfluence ?? 0),
            }
            : opts.entryOptimizer;
        const entrySignal = (0, sim_strategy_1.evaluateSimEntry)(candle, market, indicators, (0, sim_dca_1.nonAnchorPositions)(openAfterExits), sizingBalance, activeBox, regime, avgVolume, localHigh6h, effectiveEntryOptimizer, capitalAllocator === "compound"
            ? {
                mode: capitalAllocator,
                startingWallet,
                walletTotal: Math.max(0, walletTotal - anchorReserveForEntry),
                cash: normalCash,
            }
            : undefined, {
            regimeMomentum: regimeMomentumEnabled,
            momentumProfile,
            momentumContext,
            volGridContext,
        });
        if (entrySignal.action === "buy") {
            const signal = entrySignal.amount_usd > normalCash
                ? { ...entrySignal, amount_usd: normalCash * 0.99 }
                : entrySignal;
            if (signal.amount_usd < 0.50) {
                testBarsDone++;
                continue;
            }
            const dipFromHigh = localHigh6h && localHigh6h > market.price_usd
                ? ((localHigh6h - market.price_usd) / localHigh6h) * 100
                : Math.max(0, -market.price_change_1h);
            const buyResult = (0, sim_executor_1.executeBuy)(runDb, signal, candle, regime, indicators, dipFromHigh);
            if (buyResult) {
                totalTrades++;
                if (lockoutRecoveryEnabled)
                    recordLockoutEntry(candle.timestamp, lockoutState);
                if (volGridEnabled)
                    (0, sim_vol_grid_1.recordVolGridEntry)(volGridState, candle.timestamp);
                // Run prediction engine on candle history up to now (no lookahead)
                (0, prediction_sim_1.saveTradePrediction)(runDb, buyResult.trade_id, "buy", history, box, candle.timestamp);
                if (verbose) {
                    console.log(`  [${tsToDate(candle.timestamp)}] BUY  #${buyResult.trade_id} $${buyResult.amount_usd.toFixed(2)} @ $${buyResult.entry_price.toFixed(5)} [${entrySignal.role}][${regime}] | ${entrySignal.reason.slice(0, 80)}`);
                }
            }
        }
        testBarsDone++;
        // Progress display (every 100 bars or every 10s)
        const now = Date.now();
        if (!verbose && (now - lastProgressUpdate > 10_000 || testBarsDone % 500 === 0)) {
            const bar = progressBar(testBarsDone, testCandles.length);
            const walletStr = `$${(0, sim_executor_1.getVirtualWallet)().toFixed(2)}`;
            const openStr = `${(0, sim_db_1.simGetOpenTrades)(runDb).length} open`;
            process.stdout.write(`\r[replay] ${bar} | ${tsToDate(candle.timestamp)} | wallet: ${walletStr} | ${openStr} | ${totalTrades} trades   `);
            lastProgressUpdate = now;
        }
        // Simulated time compression delay
        if (replaySpeedMs > 0) {
            await new Promise(r => setTimeout(r, replaySpeedMs));
        }
    }
    if (!verbose)
        process.stdout.write("\n");
    let settledAtEnd = 0;
    if (settleOpenAtEnd && testCandles.length > 0) {
        const lastCandle = testCandles[testCandles.length - 1];
        const finalOpen = (0, sim_db_1.simGetOpenTrades)(runDb);
        if (finalOpen.length > 0) {
            const finalIds = finalOpen.map(position => position.id).filter(id => id != null);
            const result = (0, sim_executor_1.executeBasketSell)(runDb, finalIds, lastCandle.close, lastCandle.timestamp, "final_settlement");
            settledAtEnd = result.closed;
            for (const tradeId of finalIds) {
                (0, prediction_sim_1.resolveTradePrediction)(runDb, tradeId, lastCandle.close, lastCandle.timestamp);
            }
        }
    }
    const openAtEnd = (0, sim_db_1.simGetOpenTrades)(runDb).length;
    const finalWallet = (0, sim_executor_1.getVirtualWallet)();
    const elapsed = Date.now() - startTime;
    // Save final metadata
    (0, sim_db_1.simSetMeta)(runDb, "final_wallet", String(finalWallet));
    (0, sim_db_1.simSetMeta)(runDb, "total_trades", String(totalTrades));
    (0, sim_db_1.simSetMeta)(runDb, "open_at_end", String(openAtEnd));
    (0, sim_db_1.simSetMeta)(runDb, "dca_armor_actions", String(dcaArmorActions));
    (0, sim_db_1.simSetMeta)(runDb, "dca_anchoring_blocks", String(dcaAnchoringBlocks));
    (0, sim_db_1.simSetMeta)(runDb, "dca_anchor_actions", String(dcaAnchorActions));
    (0, sim_db_1.simSetMeta)(runDb, "dca_armor_deployed", String(dcaArmorDeployed));
    (0, sim_db_1.simSetMeta)(runDb, "dca_anchor_deployed", String(dcaAnchorDeployed));
    (0, sim_db_1.simSetMeta)(runDb, "settled_at_end", String(settledAtEnd));
    (0, sim_db_1.simSetMeta)(runDb, "channel_entry_blocks", String(channelState.entryBlocks));
    (0, sim_db_1.simSetMeta)(runDb, "channel_dca_blocks", String(channelState.dcaBlocks));
    (0, sim_db_1.simSetMeta)(runDb, "lockout_recovery_triggered", String(lockoutState.triggered));
    (0, sim_db_1.simSetMeta)(runDb, "lockout_recovery_bars", String(lockoutState.recoveryBars));
    (0, sim_db_1.simSetMeta)(runDb, "lockout_bars", String(lockoutState.lockoutBars));
    (0, sim_db_1.simSetMeta)(runDb, "vol_grid_box_shifts", String(volGridState.box_shifts));
    (0, sim_db_1.simSetMeta)(runDb, "vol_grid_final_floor", String(activeBox.floor));
    (0, sim_db_1.simSetMeta)(runDb, "vol_grid_final_ceiling", String(activeBox.ceiling));
    (0, sim_db_1.simSetMeta)(runDb, "finished_at", new Date().toISOString());
    console.log(`\n[replay] Complete:`);
    console.log(`  Warmup candles:  ${warmupCandles.length}`);
    console.log(`  Test candles:    ${testCandles.length}`);
    console.log(`  Trades opened:   ${totalTrades}`);
    console.log(`  DCA Armor:       ${dcaArmorActions} actions, $${dcaArmorDeployed.toFixed(2)} deployed`);
    console.log(`  DCA anchoring:   ${dcaAnchoringEnabled ? "on" : "off"} (${dcaAnchoringBlocks} blocked due rounds)`);
    console.log(`  DCA Anchor:      ${dcaAnchorActions} actions, $${dcaAnchorDeployed.toFixed(2)} deployed`);
    console.log(`  Channel guard:   ${channelStabilityGuardEnabled ? channelState.entryBlocks + " entry blocks" : "off"}`);
    console.log(`  Lockout recovery:${lockoutRecoveryEnabled ? " " + lockoutState.triggered + " triggers" : " off"}`);
    console.log(`  Vol grid shifts: ${volGridState.box_shifts}`);
    console.log(`  Settled at end:  ${settledAtEnd}`);
    console.log(`  Still open:      ${openAtEnd}`);
    console.log(`  Final wallet:    $${finalWallet.toFixed(2)} (started $${startingWallet})`);
    console.log(`  Elapsed:         ${(elapsed / 1000).toFixed(1)}s`);
    return {
        warmup_candles: warmupCandles.length,
        test_candles: testCandles.length,
        total_trades: totalTrades,
        open_at_end: openAtEnd,
        final_wallet: finalWallet,
        elapsed_ms: elapsed,
    };
}
