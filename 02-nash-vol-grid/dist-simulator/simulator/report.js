"use strict";
// ============================================================
// Simulator — Markdown Report Generator
//
// Reads the per-run SQLite DB and generates a human-readable
// markdown file with:
//   - Run metadata and configuration
//   - Simulator performance (trades, P&L, win rate, drawdown)
//   - Prediction engine accuracy (overall + by direction)
//   - Per-trade table with prediction alignment
// ============================================================
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateReport = generateReport;
const fs = __importStar(require("fs"));
const sim_db_1 = require("./sim-db");
// ============================================================
// HELPERS
// ============================================================
function pct(n, d) {
    if (d === 0)
        return "—";
    return `${((n / d) * 100).toFixed(1)}%`;
}
function fmt(n, decimals = 2, prefix = "") {
    if (n == null)
        return "—";
    const sign = n > 0 ? "+" : "";
    return `${prefix}${sign}${n.toFixed(decimals)}`;
}
function fmtUsd(n) {
    if (n == null)
        return "—";
    const sign = n > 0 ? "+" : "";
    return `${sign}$${Math.abs(n).toFixed(2)}`;
}
function median(values) {
    if (values.length === 0)
        return 0;
    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}
function computeSimStats(trades, startingWallet) {
    const closed = trades.filter(t => t.exit_price != null && t.pnl_usd != null);
    const totalPnl = closed.reduce((s, t) => s + (t.pnl_usd || 0), 0);
    const totalPnlPct = startingWallet > 0 ? (totalPnl / startingWallet) * 100 : 0;
    const wins = closed.filter(t => (t.pnl_usd || 0) > 0);
    const losses = closed.filter(t => (t.pnl_usd || 0) <= 0);
    const avgWin = wins.length > 0 ? wins.reduce((s, t) => s + (t.pnl_usd || 0), 0) / wins.length : 0;
    const avgLoss = losses.length > 0 ? losses.reduce((s, t) => s + (t.pnl_usd || 0), 0) / losses.length : 0;
    const grossProfit = wins.reduce((s, t) => s + (t.pnl_usd || 0), 0);
    const grossLoss = Math.abs(losses.reduce((s, t) => s + (t.pnl_usd || 0), 0));
    const profitFactor = grossLoss > 0 ? grossProfit / grossLoss : grossProfit > 0 ? Infinity : 0;
    // Max drawdown: peak-to-trough on running wallet
    let runningWallet = startingWallet;
    let peak = startingWallet;
    let maxDrawdown = 0;
    for (const trade of closed) {
        const pnl = trade.pnl_usd || 0;
        runningWallet += pnl;
        if (runningWallet > peak)
            peak = runningWallet;
        const dd = peak - runningWallet;
        if (dd > maxDrawdown)
            maxDrawdown = dd;
    }
    const holdTimes = closed.map(t => t.hold_minutes || 0).filter(h => h > 0);
    const avgHold = holdTimes.length > 0 ? holdTimes.reduce((a, b) => a + b, 0) / holdTimes.length : 0;
    const pnlValues = closed.map(t => t.pnl_usd || 0);
    const bestTrade = pnlValues.length > 0 ? Math.max(...pnlValues) : 0;
    const worstTrade = pnlValues.length > 0 ? Math.min(...pnlValues) : 0;
    const totalInvested = trades.reduce((s, t) => s + t.entry_amount_usd, 0);
    // Exit reason breakdown
    const exitBreakdown = {};
    for (const t of closed) {
        const r = t.exit_reason || "unknown";
        exitBreakdown[r] = (exitBreakdown[r] || 0) + 1;
    }
    // Role breakdown
    const roleBreakdown = {};
    for (const t of closed) {
        const role = t.role || "unknown";
        if (!roleBreakdown[role])
            roleBreakdown[role] = { trades: 0, pnl: 0, wins: 0 };
        roleBreakdown[role].trades++;
        roleBreakdown[role].pnl += t.pnl_usd || 0;
        if ((t.pnl_usd || 0) > 0)
            roleBreakdown[role].wins++;
    }
    return {
        total_trades: trades.length,
        closed_trades: closed.length,
        open_at_end: trades.length - closed.length,
        total_pnl_usd: totalPnl,
        total_pnl_pct: totalPnlPct,
        wins: wins.length,
        losses: losses.length,
        win_rate: closed.length > 0 ? wins.length / closed.length : 0,
        avg_win_usd: avgWin,
        avg_loss_usd: avgLoss,
        profit_factor: profitFactor,
        max_drawdown_usd: maxDrawdown,
        avg_hold_minutes: avgHold,
        median_hold_minutes: median(holdTimes),
        best_trade_usd: bestTrade,
        worst_trade_usd: worstTrade,
        total_invested_usd: totalInvested,
        exit_breakdown: exitBreakdown,
        role_breakdown: roleBreakdown,
    };
}
function computePredictionStats(predictions, trades) {
    const resolved = predictions.filter(p => p.prediction_result != null);
    const wins = resolved.filter(p => p.prediction_result === "win");
    const losses = resolved.filter(p => p.prediction_result === "loss");
    const neutralResolved = resolved.filter(p => p.prediction_result === "neutral");
    const scoreable = resolved.filter(p => p.prediction_result !== "neutral");
    const accuracy = scoreable.length > 0 ? wins.filter(p => p.prediction_result === "win").length / scoreable.length : 0;
    // By direction
    const byDirection = {};
    for (const p of resolved) {
        if (!byDirection[p.direction])
            byDirection[p.direction] = { total: 0, wins: 0, losses: 0 };
        byDirection[p.direction].total++;
        if (p.prediction_result === "win")
            byDirection[p.direction].wins++;
        if (p.prediction_result === "loss")
            byDirection[p.direction].losses++;
    }
    // By confidence bucket
    const confBuckets = [
        { label: "0.0–0.4", min: 0, max: 0.4 },
        { label: "0.4–0.6", min: 0.4, max: 0.6 },
        { label: "0.6–0.8", min: 0.6, max: 0.8 },
        { label: "0.8–1.0", min: 0.8, max: 1.01 },
    ];
    const byConfidence = confBuckets.map(bucket => {
        const inBucket = resolved.filter(p => p.confidence >= bucket.min && p.confidence < bucket.max && p.prediction_result !== "neutral");
        const bucketWins = inBucket.filter(p => p.prediction_result === "win");
        return {
            bucket: bucket.label,
            total: inBucket.length,
            wins: bucketWins.length,
            accuracy: inBucket.length > 0 ? bucketWins.length / inBucket.length : 0,
        };
    });
    // Alignment: does prediction direction match trade outcome?
    const tradeMap = new Map(trades.map(t => [t.id, t]));
    let aligned = 0, misaligned = 0, neutralAlign = 0;
    for (const p of resolved) {
        const trade = tradeMap.get(p.trade_id);
        if (!trade || trade.pnl_usd == null)
            continue;
        const tradeWon = trade.pnl_usd > 0;
        if (p.direction === "neutral") {
            neutralAlign++;
        }
        else if ((p.direction === "bullish" && tradeWon) ||
            (p.direction === "bearish" && !tradeWon)) {
            aligned++;
        }
        else {
            misaligned++;
        }
    }
    return {
        total: predictions.length,
        resolved: resolved.length,
        wins: wins.length,
        losses: losses.length,
        neutral: neutralResolved.length,
        accuracy,
        by_direction: byDirection,
        by_confidence: byConfidence,
        alignment_with_trade: { aligned, misaligned, neutral: neutralAlign },
    };
}
// ============================================================
// MARKDOWN GENERATION
// ============================================================
function generateReport(runDb, runName, reportPath) {
    const trades = (0, sim_db_1.simGetAllTrades)(runDb);
    const predictions = (0, sim_db_1.simGetAllPredictions)(runDb);
    const startingWallet = parseFloat((0, sim_db_1.simGetMeta)(runDb, "starting_wallet") || "600");
    const finalWallet = parseFloat((0, sim_db_1.simGetMeta)(runDb, "final_wallet") || "0");
    const warmupFrom = (0, sim_db_1.simGetMeta)(runDb, "warmup_from") || "?";
    const testFrom = (0, sim_db_1.simGetMeta)(runDb, "test_from") || "?";
    const testTo = (0, sim_db_1.simGetMeta)(runDb, "test_to") || "?";
    const startedAt = (0, sim_db_1.simGetMeta)(runDb, "started_at") || "?";
    const finishedAt = (0, sim_db_1.simGetMeta)(runDb, "finished_at") || "?";
    const boxFloor = (0, sim_db_1.simGetMeta)(runDb, "box_floor") || "?";
    const boxCeiling = (0, sim_db_1.simGetMeta)(runDb, "box_ceiling") || "?";
    const sizingMode = (0, sim_db_1.simGetMeta)(runDb, "sizing_mode") || "cash";
    const dcaArmorEnabled = (0, sim_db_1.simGetMeta)(runDb, "dca_armor_enabled") || "false";
    const dcaAnchorEnabled = (0, sim_db_1.simGetMeta)(runDb, "dca_anchor_enabled") || "false";
    const volGridEnabled = (0, sim_db_1.simGetMeta)(runDb, "vol_grid_enabled") || "false";
    const volGridBoxShifts = parseInt((0, sim_db_1.simGetMeta)(runDb, "vol_grid_box_shifts") || "0", 10);
    const volGridFinalFloor = parseFloat((0, sim_db_1.simGetMeta)(runDb, "vol_grid_final_floor") || "0");
    const volGridFinalCeiling = parseFloat((0, sim_db_1.simGetMeta)(runDb, "vol_grid_final_ceiling") || "0");
    const dcaArmorActions = parseInt((0, sim_db_1.simGetMeta)(runDb, "dca_armor_actions") || "0", 10);
    const dcaAnchorActions = parseInt((0, sim_db_1.simGetMeta)(runDb, "dca_anchor_actions") || "0", 10);
    const dcaArmorDeployed = parseFloat((0, sim_db_1.simGetMeta)(runDb, "dca_armor_deployed") || "0");
    const dcaAnchorDeployed = parseFloat((0, sim_db_1.simGetMeta)(runDb, "dca_anchor_deployed") || "0");
    const simStats = computeSimStats(trades, startingWallet);
    const predStats = computePredictionStats(predictions, trades);
    const lines = [];
    // ─── HEADER ─────────────────────────────────────────────────
    lines.push(`# Simulation Report: ${runName}`);
    lines.push("");
    lines.push(`| | |`);
    lines.push(`|---|---|`);
    lines.push(`| Run started | ${startedAt} |`);
    lines.push(`| Run finished | ${finishedAt} |`);
    lines.push(`| Warmup data | ${warmupFrom} |`);
    lines.push(`| Test period | ${testFrom} → ${testTo} |`);
    lines.push(`| Box | \$${boxFloor} — \$${boxCeiling} |`);
    lines.push(`| Sizing mode | ${sizingMode} |`);
    lines.push(`| DCA Armor | ${dcaArmorEnabled} |`);
    lines.push(`| DCA Anchor | ${dcaAnchorEnabled} |`);
    lines.push(`| Volatility grid | ${volGridEnabled} |`);
    if (volGridEnabled === "true") {
        lines.push(`| Vol grid shifts | ${volGridBoxShifts} |`);
        lines.push(`| Vol grid final box | \$${volGridFinalFloor.toFixed(5)} — \$${volGridFinalCeiling.toFixed(5)} |`);
    }
    lines.push(`| Starting wallet | \$${startingWallet.toFixed(2)} |`);
    lines.push(`| Final wallet | \$${finalWallet.toFixed(2)} |`);
    lines.push("");
    // ─── SIMULATOR RESULTS ──────────────────────────────────────
    lines.push("## Simulator Results");
    lines.push("");
    lines.push(`| Metric | Value |`);
    lines.push(`|---|---|`);
    lines.push(`| Total trades opened | ${simStats.total_trades} |`);
    lines.push(`| Closed trades | ${simStats.closed_trades} |`);
    lines.push(`| Still open at end | ${simStats.open_at_end} |`);
    lines.push(`| Total P&L | ${fmtUsd(simStats.total_pnl_usd)} (${fmt(simStats.total_pnl_pct, 2, "")}%) |`);
    lines.push(`| Win rate | ${pct(simStats.wins, simStats.closed_trades)} (${simStats.wins}W / ${simStats.losses}L) |`);
    lines.push(`| Avg win | ${fmtUsd(simStats.avg_win_usd)} |`);
    lines.push(`| Avg loss | ${fmtUsd(simStats.avg_loss_usd)} |`);
    lines.push(`| Profit factor | ${simStats.profit_factor === Infinity ? "∞" : simStats.profit_factor.toFixed(2)} |`);
    lines.push(`| Max drawdown | \$${simStats.max_drawdown_usd.toFixed(2)} |`);
    lines.push(`| Avg hold time | ${simStats.avg_hold_minutes.toFixed(0)} min |`);
    lines.push(`| Median hold time | ${simStats.median_hold_minutes.toFixed(0)} min |`);
    lines.push(`| Best trade | ${fmtUsd(simStats.best_trade_usd)} |`);
    lines.push(`| Worst trade | ${fmtUsd(simStats.worst_trade_usd)} |`);
    lines.push(`| Total capital deployed | \$${simStats.total_invested_usd.toFixed(2)} |`);
    lines.push("");
    if (dcaArmorActions > 0 || dcaAnchorActions > 0) {
        lines.push("### DCA Activity");
        lines.push("");
        lines.push(`| Mode | Actions | Deployed |`);
        lines.push(`|---|---:|---:|`);
        lines.push(`| DCA Armor | ${dcaArmorActions} | \$${dcaArmorDeployed.toFixed(2)} |`);
        lines.push(`| DCA Anchor | ${dcaAnchorActions} | \$${dcaAnchorDeployed.toFixed(2)} |`);
        lines.push("");
    }
    // Exit breakdown
    lines.push("### Exit Reason Breakdown");
    lines.push("");
    lines.push(`| Exit Reason | Count | % |`);
    lines.push(`|---|---|---|`);
    for (const [reason, count] of Object.entries(simStats.exit_breakdown).sort((a, b) => b[1] - a[1])) {
        lines.push(`| ${reason} | ${count} | ${pct(count, simStats.closed_trades)} |`);
    }
    lines.push("");
    // Role breakdown
    lines.push("### Position Tier Breakdown");
    lines.push("");
    lines.push(`| Tier | Trades | Win Rate | Total P&L |`);
    lines.push(`|---|---|---|---|`);
    for (const [role, data] of Object.entries(simStats.role_breakdown)) {
        lines.push(`| ${role} | ${data.trades} | ${pct(data.wins, data.trades)} | ${fmtUsd(data.pnl)} |`);
    }
    lines.push("");
    // ─── PREDICTION ENGINE RESULTS ──────────────────────────────
    lines.push("## Prediction Engine Results");
    lines.push("");
    lines.push(`| Metric | Value |`);
    lines.push(`|---|---|`);
    lines.push(`| Total predictions | ${predStats.total} |`);
    lines.push(`| Resolved | ${predStats.resolved} |`);
    lines.push(`| Wins | ${predStats.wins} |`);
    lines.push(`| Losses | ${predStats.losses} |`);
    lines.push(`| Neutral (unscored) | ${predStats.neutral} |`);
    lines.push(`| Accuracy (wins / scored) | ${pct(predStats.wins, predStats.resolved - predStats.neutral)} |`);
    lines.push(`| Aligned with trade outcome | ${predStats.alignment_with_trade.aligned} / ${predStats.alignment_with_trade.aligned + predStats.alignment_with_trade.misaligned} (${pct(predStats.alignment_with_trade.aligned, predStats.alignment_with_trade.aligned + predStats.alignment_with_trade.misaligned)}) |`);
    lines.push("");
    // By direction
    lines.push("### Accuracy by Predicted Direction");
    lines.push("");
    lines.push(`| Direction | Predictions | Wins | Win Rate |`);
    lines.push(`|---|---|---|---|`);
    for (const [dir, data] of Object.entries(predStats.by_direction)) {
        const scoreable = data.wins + data.losses;
        lines.push(`| ${dir} | ${data.total} | ${data.wins} | ${pct(data.wins, scoreable)} |`);
    }
    lines.push("");
    // By confidence
    lines.push("### Accuracy by Confidence Level");
    lines.push("");
    lines.push(`| Confidence | Predictions | Wins | Accuracy |`);
    lines.push(`|---|---|---|---|`);
    for (const bucket of predStats.by_confidence) {
        lines.push(`| ${bucket.bucket} | ${bucket.total} | ${bucket.wins} | ${bucket.total > 0 ? (bucket.accuracy * 100).toFixed(1) + "%" : "—"} |`);
    }
    lines.push("");
    // ─── PER-TRADE TABLE ─────────────────────────────────────────
    lines.push("## Per-Trade Detail");
    lines.push("");
    const closedTrades = trades.filter(t => t.exit_price != null);
    if (closedTrades.length === 0) {
        lines.push("_No closed trades in this simulation run._");
    }
    else {
        lines.push(`| # | Entry | Exit | Role | P&L | Pred Dir | Conf | Pred Result |`);
        lines.push(`|---|---|---|---|---|---|---|---|`);
        const predByTrade = new Map();
        for (const p of predictions)
            predByTrade.set(p.trade_id, p);
        // Show up to 200 trades to keep file manageable
        const displayTrades = closedTrades.slice(0, 200);
        for (const trade of displayTrades) {
            const pred = predByTrade.get(trade.id);
            const pnlStr = fmtUsd(trade.pnl_usd);
            const entryDate = trade.entry_time?.slice(0, 16) || "?";
            const exitDate = trade.exit_time?.slice(0, 16) || "?";
            const predDir = pred?.direction || "—";
            const predConf = pred ? `${(pred.confidence * 100).toFixed(0)}%` : "—";
            const predResult = pred?.prediction_result || "pending";
            lines.push(`| ${trade.id} | ${entryDate} | ${exitDate} | ${trade.role} | ${pnlStr} | ${predDir} | ${predConf} | ${predResult} |`);
        }
        if (closedTrades.length > 200) {
            lines.push(`| ... | | | | | | | |`);
            lines.push("");
            lines.push(`_Showing 200 of ${closedTrades.length} trades. See the run DB for full data._`);
        }
    }
    lines.push("");
    lines.push("---");
    lines.push(`_Generated by CrabTrap Simulator — ${new Date().toISOString()}_`);
    fs.writeFileSync(reportPath, lines.join("\n"), "utf8");
    console.log(`[report] Saved to ${reportPath}`);
}
