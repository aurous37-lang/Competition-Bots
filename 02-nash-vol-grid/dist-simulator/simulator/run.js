"use strict";
// ============================================================
// Simulator — CLI Entrypoint
//
// Usage:
//
//   Setup (load historical candles — run once):
//     node dist-simulator/simulator/run.js --setup --from 2026-01-01 --to 2026-04-29
//
//   Sync (append candles newer than latest in DB):
//     node dist-simulator/simulator/run.js --sync
//
//   Run simulation:
//     node dist-simulator/simulator/run.js --from 2026-03-02 [--to 2026-04-29] [--warmup 2026-01-01]
//     node dist-simulator/simulator/run.js --from 2026-03-02 --wallet 1000 --coin mon --verbose
//     node dist-simulator/simulator/run.js --from 2026-03-02 --speed 0   (max speed, no delay)
//
//   Generate report from existing run DB:
//     node dist-simulator/simulator/run.js --report ~/.competition-simulator/simulator/runs/sim-mon-....sqlite
//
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
const path = __importStar(require("path"));
const fs = __importStar(require("fs"));
const sim_db_1 = require("./sim-db");
const data_loader_1 = require("./data-loader");
const replay_engine_1 = require("./replay-engine");
const report_1 = require("./report");
// ============================================================
// ARG PARSING
// ============================================================
const args = process.argv.slice(2);
function getArg(flag) {
    const i = args.indexOf(flag);
    return i >= 0 ? args[i + 1] : undefined;
}
function hasFlag(flag) {
    return args.includes(flag);
}
function getNumberArg(flag, fallback) {
    const raw = getArg(flag);
    if (raw == null)
        return fallback;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : fallback;
}
// ============================================================
// DEFAULTS & CONFIG
// ============================================================
function loadSimulatorConfig() {
    const configPath = path.join((0, sim_db_1.getSimulatorBasePath)(), "simulator-config.json");
    const defaults = {
        coin: "mon",
        starting_wallet_usd: 600,
        warmup_from: "2026-01-01",
        default_test_from: "2026-03-02",
        replay_speed_ms: 0,
    };
    if (fs.existsSync(configPath)) {
        try {
            return { ...defaults, ...JSON.parse(fs.readFileSync(configPath, "utf8")) };
        }
        catch {
            return defaults;
        }
    }
    // Write default config on first run
    const dir = path.dirname(configPath);
    if (!fs.existsSync(dir))
        fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(configPath, JSON.stringify(defaults, null, 2), "utf8");
    console.log(`[run] Created default simulator config: ${configPath}`);
    return defaults;
}
// ============================================================
// MAIN
// ============================================================
async function main() {
    const config = loadSimulatorConfig();
    const coin = getArg("--coin") || config.coin;
    const mainDbPath = (0, sim_db_1.getMainDbPath)(coin);
    // ─── --setup: backfill candles ─────────────────────────────
    if (hasFlag("--setup")) {
        const fromDate = getArg("--from");
        const toDate = getArg("--to") || new Date().toISOString().slice(0, 10);
        if (!fromDate) {
            console.error("Usage: run.js --setup --from 2026-01-01 [--to 2026-04-29]");
            process.exit(1);
        }
        await (0, data_loader_1.loadHistoricalData)({ coin, fromDate, toDate, dbPath: mainDbPath });
        return;
    }
    // ─── --sync: append newer candles ──────────────────────────
    if (hasFlag("--sync")) {
        await (0, data_loader_1.syncLatestCandles)(coin, mainDbPath);
        return;
    }
    // ─── --report: regenerate report from existing run DB ──────
    if (hasFlag("--report")) {
        const runDbPath = getArg("--report");
        if (!runDbPath || !fs.existsSync(runDbPath)) {
            console.error("Usage: run.js --report /path/to/sim-mon-....sqlite");
            process.exit(1);
        }
        const db = (0, sim_db_1.openRunDb)(runDbPath);
        const runName = path.basename(runDbPath, ".sqlite");
        const reportPath = runDbPath.replace(".sqlite", ".md");
        (0, report_1.generateReport)(db, runName, reportPath);
        db.close();
        return;
    }
    // ─── Run simulation ─────────────────────────────────────────
    const fromDate = getArg("--from") || config.default_test_from;
    const toDate = getArg("--to") || new Date().toISOString().slice(0, 10);
    const warmupFrom = getArg("--warmup") || config.warmup_from;
    const startingWallet = parseFloat(getArg("--wallet") || String(config.starting_wallet_usd));
    const speedMs = parseInt(getArg("--speed") || String(config.replay_speed_ms), 10);
    const verbose = hasFlag("--verbose");
    const sizingArg = getArg("--sizing") || "cash";
    if (sizingArg !== "cash" && sizingArg !== "equity") {
        console.error(`[run] --sizing must be "cash" or "equity"`);
        process.exit(1);
    }
    const c5Meta = hasFlag("--c5-meta");
    const regimeMomentum = hasFlag("--regime-momentum") || hasFlag("--c1-momentum");
    const momentumProfile = getArg("--momentum-profile") || "balanced";
    if (momentumProfile !== "lite" && momentumProfile !== "balanced" && momentumProfile !== "aggressive" && momentumProfile !== "turbo") {
        console.error(`[run] --momentum-profile must be "lite", "balanced", "aggressive", or "turbo"`);
        process.exit(1);
    }
    const allocatorArg = getArg("--allocator") || (hasFlag("--compound-allocator") ? "compound" : "classic");
    if (allocatorArg !== "classic" && allocatorArg !== "compound") {
        console.error(`[run] --allocator must be "classic" or "compound"`);
        process.exit(1);
    }
    const dcaArmor = hasFlag("--dca-armor") || c5Meta;
    const dcaAnchoring = hasFlag("--dca-anchoring");
    const dcaAnchor = hasFlag("--dca-anchor");
    const boxAutoAdjust = hasFlag("--box-auto-adjust") || c5Meta;
    const volGrid = hasFlag("--vol-grid");
    const channelStabilityGuard = hasFlag("--channel-stability-guard");
    const lockoutRecovery = hasFlag("--lockout-recovery");
    const settleOpenAtEnd = hasFlag("--settle-open") || c5Meta;
    const entryOptimizer = (c5Meta || hasFlag("--opt-entry"))
        ? {
            enabled: true,
            c5_meta: c5Meta,
            position_size_mult: getNumberArg("--size-mult", c5Meta && allocatorArg === "compound" ? 0.78 : c5Meta ? 1.0 : 1.0),
            max_exposure_pct: getNumberArg("--max-exposure", c5Meta ? 112 : 90),
            max_positions: getNumberArg("--max-positions", c5Meta ? 30 : 24),
            tier_limit: getNumberArg("--tier-limit", c5Meta ? 10 : 8),
            min_confluence: getNumberArg("--min-confluence", 0),
        }
        : undefined;
    const dcaArmorOverrides = {
        reserve_floor_pct: getNumberArg("--dca-reserve", allocatorArg === "compound" ? 0 : c5Meta ? 0.06 : 0.10),
        max_dca_multiplier: getNumberArg("--dca-multiplier", allocatorArg === "compound" ? 3.5 : c5Meta ? 2.6 : 2.0),
        max_dca_rounds: getNumberArg("--dca-rounds", allocatorArg === "compound" ? 8 : c5Meta ? 6 : 4),
        dca_frequency_ms: getNumberArg("--dca-frequency-hours", allocatorArg === "compound" ? 2 : c5Meta ? 4 : 10) * 60 * 60 * 1000,
        deployed_ratio_trigger: getNumberArg("--dca-deployed-trigger", allocatorArg === "compound" ? 0.25 : c5Meta ? 0.42 : 0.50),
        underwater_ratio_trigger: getNumberArg("--dca-underwater-trigger", allocatorArg === "compound" ? 0.25 : c5Meta ? 0.35 : 0.50),
        max_tx_usd: getNumberArg("--dca-max-tx", allocatorArg === "compound" ? 300 : c5Meta ? 125 : 75),
    };
    const dcaAnchorOverrides = {
        reserve_floor_pct: getNumberArg("--anchor-reserve", 0.08),
        budget_reserve_pct: getNumberArg("--anchor-budget", 0.04),
        deploy_pct_equity: getNumberArg("--anchor-deploy", 0.04),
        min_anchor_usd: getNumberArg("--anchor-min-usd", 10),
        max_anchor_usd: getNumberArg("--anchor-max-usd", 60),
        min_underwater_pct: getNumberArg("--anchor-min-underwater", 4),
        local_low_lookback_bars: getNumberArg("--anchor-lookback-bars", 288),
        bid_below_local_low_pct: getNumberArg("--anchor-bid-below-low", 0.75),
        min_anchor_drop_pct: getNumberArg("--anchor-drop", 7),
        min_anchor_discount_pct: getNumberArg("--anchor-discount", 3),
        min_stuck_positions: getNumberArg("--anchor-min-stuck", 4),
        min_stuck_exposure_pct: getNumberArg("--anchor-min-stuck-exposure", 0.18),
        cooldown_ms: getNumberArg("--anchor-cooldown-hours", 18) * 60 * 60 * 1000,
        max_targets: getNumberArg("--anchor-max-targets", 1),
        max_open_anchors: getNumberArg("--anchor-max-open", 2),
        rescue_enabled: !hasFlag("--no-anchor-rescue"),
        anchor_take_profit_pct: getNumberArg("--anchor-take-profit", 12),
        basket_min_anchor_profit_usd: getNumberArg("--anchor-basket-min-profit", 1),
        basket_min_net_profit_usd: getNumberArg("--anchor-basket-net-profit", 10),
        basket_max_net_loss_usd: getNumberArg("--anchor-basket-max-loss", 0),
        basket_stale_hold_ms: getNumberArg("--anchor-basket-stale-hours", 72) * 60 * 60 * 1000,
    };
    if (!fs.existsSync(mainDbPath)) {
        console.error(`[run] Main candles DB not found: ${mainDbPath}`);
        console.error(`[run] Run with --setup first: node run.js --setup --from ${warmupFrom}`);
        process.exit(1);
    }
    // Validate warmup is before test
    if (warmupFrom >= fromDate) {
        console.error(`[run] --warmup (${warmupFrom}) must be before --from (${fromDate})`);
        process.exit(1);
    }
    const runName = (0, sim_db_1.buildRunDbName)(coin, fromDate, toDate);
    const runDbPath = (0, sim_db_1.getRunDbPath)(runName);
    const reportPath = (0, sim_db_1.getRunReportPath)(runName);
    console.log(`[run] ===== CrabTrap Backtesting Simulator =====`);
    console.log(`[run] Coin:        ${coin.toUpperCase()}`);
    console.log(`[run] Warmup:      ${warmupFrom}`);
    console.log(`[run] Test period: ${fromDate} → ${toDate}`);
    console.log(`[run] Wallet:      $${startingWallet}`);
    console.log(`[run] Sizing:      ${sizingArg}`);
    console.log(`[run] Allocator:   ${allocatorArg}`);
    console.log(`[run] DCA Armor:   ${dcaArmor ? "on" : "off"}`);
    console.log(`[run] DCA AnchorG: ${dcaAnchoring ? "on" : "off"}`);
    console.log(`[run] DCA Anchor:  ${dcaAnchor ? "on" : "off"}`);
    console.log(`[run] Box adjust:  ${boxAutoAdjust ? "on" : "off"}`);
    console.log(`[run] Vol grid:    ${volGrid ? "on" : "off"}`);
    console.log(`[run] ChannelG:    ${channelStabilityGuard ? "on" : "off"}`);
    console.log(`[run] LockoutRec:  ${lockoutRecovery ? "on" : "off"}`);
    console.log(`[run] Settle open: ${settleOpenAtEnd ? "on" : "off"}`);
    console.log(`[run] C5 Meta:     ${c5Meta ? "on" : "off"}`);
    console.log(`[run] C1 Momentum: ${regimeMomentum ? momentumProfile : "off"}`);
    console.log(`[run] Speed:       ${speedMs === 0 ? "max" : speedMs + "ms/candle"}`);
    console.log(`[run] Run DB:      ${runDbPath}`);
    console.log(`[run] Report:      ${reportPath}`);
    console.log("");
    const mainDb = (0, sim_db_1.openMainCandlesDb)(mainDbPath);
    const runDb = (0, sim_db_1.openRunDb)(runDbPath);
    try {
        const stats = await (0, replay_engine_1.runReplay)({
            mainDb,
            runDb,
            warmupFrom,
            testFrom: fromDate,
            testTo: toDate,
            startingWallet,
            replaySpeedMs: speedMs,
            verbose,
            sizingMode: sizingArg,
            capitalAllocator: allocatorArg,
            dcaArmor,
            dcaAnchoring,
            dcaAnchor,
            boxAutoAdjust,
            volGrid,
            channelStabilityGuard,
            lockoutRecovery,
            c5Meta,
            settleOpenAtEnd,
            regimeMomentum,
            momentumProfile,
            entryOptimizer,
            dcaArmorOverrides,
            dcaAnchorOverrides,
        });
        console.log("\n[run] Generating report...");
        (0, report_1.generateReport)(runDb, runName, reportPath);
        console.log("\n[run] ===== Done =====");
        console.log(`[run] Trades:     ${stats.total_trades} opened, ${stats.open_at_end} still open`);
        console.log(`[run] Wallet:     $${startingWallet} → $${stats.final_wallet.toFixed(2)}`);
        console.log(`[run] Report:     ${reportPath}`);
        console.log(`[run] Database:   ${runDbPath}`);
    }
    finally {
        mainDb.close();
        runDb.close();
    }
}
main().catch(err => {
    console.error("[run] Fatal error:", err.message || err);
    process.exit(1);
});
