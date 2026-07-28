"use strict";
// ============================================================
// Simulator — Virtual Executor
//
// Manages virtual wallet balance and open positions.
// Writes trade open/close events to the per-run SQLite DB.
// No real swaps — all execution is virtual.
// ============================================================
Object.defineProperty(exports, "__esModule", { value: true });
exports.initVirtualWallet = initVirtualWallet;
exports.getVirtualWallet = getVirtualWallet;
exports.executeAnchorBuy = executeAnchorBuy;
exports.executeBuy = executeBuy;
exports.executeSell = executeSell;
exports.executeBasketSell = executeBasketSell;
exports.executeDcaReinforcements = executeDcaReinforcements;
exports.updatePeakUpside = updatePeakUpside;
exports.computeLocalHigh6h = computeLocalHigh6h;
const sim_db_1 = require("./sim-db");
// ============================================================
// STATE
// ============================================================
let virtualWallet = 600; // starting USDC balance (overridden by config)
function initVirtualWallet(startingBalance) {
    virtualWallet = startingBalance;
}
function getVirtualWallet() {
    return virtualWallet;
}
function executeAnchorBuy(db, amountUsd, price, timestamp) {
    if (amountUsd > virtualWallet) {
        amountUsd = virtualWallet * 0.99;
    }
    if (amountUsd < 0.50 || price <= 0)
        return null;
    const units = amountUsd / price;
    const tradeId = (0, sim_db_1.simOpenTrade)(db, {
        entry_price: price,
        entry_amount_usd: amountUsd,
        entry_amount_units: units,
        entry_time: new Date(timestamp * 1000).toISOString(),
        role: "dca_anchor",
        regime_at_entry: "anchor",
        zone_at_entry: "anchor",
        confluence_score: 0,
        dip_from_high_pct: 0,
        rsi_at_entry: null,
        max_upside_pct: 0,
    });
    virtualWallet -= amountUsd;
    return {
        trade_id: tradeId,
        entry_price: price,
        amount_usd: amountUsd,
        units,
        role: "dca_anchor",
    };
}
function executeBuy(db, signal, candle, regime, indicators, dip_from_high_pct) {
    if (signal.amount_usd > virtualWallet) {
        // Clamp to available balance
        const clamped = virtualWallet * 0.99;
        if (clamped < 0.50)
            return null;
        signal = { ...signal, amount_usd: clamped };
    }
    const units = signal.amount_usd / signal.price;
    const tradeId = (0, sim_db_1.simOpenTrade)(db, {
        entry_price: signal.price,
        entry_amount_usd: signal.amount_usd,
        entry_amount_units: units,
        entry_time: new Date(candle.timestamp * 1000).toISOString(),
        role: signal.role,
        regime_at_entry: regime,
        zone_at_entry: signal.zone,
        confluence_score: signal.confluence,
        dip_from_high_pct,
        rsi_at_entry: indicators.rsi_14,
        max_upside_pct: 0,
    });
    virtualWallet -= signal.amount_usd;
    return {
        trade_id: tradeId,
        entry_price: signal.price,
        amount_usd: signal.amount_usd,
        units,
        role: signal.role,
    };
}
function executeSell(db, signal, candle) {
    const openTrades = (0, sim_db_1.simGetOpenTrades)(db);
    const trade = openTrades.find(t => t.id === signal.position_id);
    if (!trade)
        return null;
    const pnlPct = ((signal.price - trade.entry_price) / trade.entry_price) * 100;
    const pnlUsd = trade.entry_amount_usd * (pnlPct / 100);
    // If it's a tier demotion (not an actual exit), just update the role
    if (signal.exit_reason === "demotion" && signal.new_role) {
        (0, sim_db_1.simUpdateRole)(db, trade.id, signal.new_role);
        return null; // no actual sell
    }
    // Reclaim proceeds: original investment + P&L
    const proceeds = trade.entry_amount_usd + pnlUsd;
    virtualWallet += proceeds;
    const exitTime = new Date(candle.timestamp * 1000).toISOString();
    (0, sim_db_1.simCloseTrade)(db, trade.id, signal.price, signal.exit_reason, exitTime, virtualWallet);
    return {
        trade_id: trade.id,
        exit_price: signal.price,
        pnl_usd: pnlUsd,
        pnl_pct: pnlPct,
        exit_reason: signal.exit_reason,
        wallet_after: virtualWallet,
    };
}
function executeBasketSell(db, positionIds, price, timestamp, reason) {
    let closed = 0;
    let pnlUsdTotal = 0;
    let proceedsTotal = 0;
    const exitTime = new Date(timestamp * 1000).toISOString();
    for (const positionId of positionIds) {
        const trade = (0, sim_db_1.simGetOpenTrades)(db).find(t => t.id === positionId);
        if (!trade)
            continue;
        const pnlPct = ((price - trade.entry_price) / trade.entry_price) * 100;
        const pnlUsd = trade.entry_amount_usd * (pnlPct / 100);
        const proceeds = trade.entry_amount_usd + pnlUsd;
        virtualWallet += proceeds;
        (0, sim_db_1.simCloseTrade)(db, trade.id, price, reason, exitTime, virtualWallet);
        closed++;
        pnlUsdTotal += pnlUsd;
        proceedsTotal += proceeds;
    }
    return { closed, pnl_usd: pnlUsdTotal, proceeds: proceedsTotal };
}
function executeDcaReinforcements(db, allocations, price, timestamp, mode, round) {
    let deployed = 0;
    const positionsStillUnderwater = (0, sim_db_1.simGetOpenTrades)(db).filter(p => price < p.entry_price).length;
    for (const allocation of allocations) {
        if (allocation.dca_amount > virtualWallet)
            break;
        const units = price > 0 ? allocation.dca_amount / price : 0;
        if (units <= 0)
            continue;
        virtualWallet -= allocation.dca_amount;
        deployed += allocation.dca_amount;
        (0, sim_db_1.simReinforceTrade)(db, allocation.position_id, allocation.dca_amount, units, allocation.new_entry);
        (0, sim_db_1.simLogDcaAction)(db, {
            timestamp: new Date(timestamp * 1000).toISOString(),
            mode,
            round,
            position_id: allocation.position_id,
            position_tier: allocation.role,
            old_entry: allocation.old_entry,
            new_entry: allocation.new_entry,
            dca_amount_usd: allocation.dca_amount,
            old_size_usd: allocation.old_size_usd,
            new_size_usd: allocation.new_size_usd,
            entry_improvement_pct: allocation.improvement_pct,
            remaining_cash: virtualWallet,
            positions_still_underwater: positionsStillUnderwater,
        });
    }
    return deployed;
}
// ============================================================
// UPDATE PEAK UPSIDE (called every candle for open positions)
// ============================================================
function updatePeakUpside(db, openTrades, currentPrice) {
    for (const trade of openTrades) {
        const pnlPct = ((currentPrice - trade.entry_price) / trade.entry_price) * 100;
        if (pnlPct > trade.max_upside_pct) {
            (0, sim_db_1.simUpdateMaxUpside)(db, trade.id, pnlPct);
            // Update in-memory too (we read from DB but keep local sync)
            trade.max_upside_pct = pnlPct;
        }
    }
}
// ============================================================
// LOCAL HIGH (6h) helper
// ============================================================
function computeLocalHigh6h(candles) {
    const window6h = candles.slice(-72); // 72 × 5min = 6 hours
    if (window6h.length === 0)
        return null;
    return Math.max(...window6h.map(c => c.high));
}
