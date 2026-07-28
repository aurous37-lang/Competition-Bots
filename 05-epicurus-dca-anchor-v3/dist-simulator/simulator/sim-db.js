"use strict";
// ============================================================
// Simulator — Database Layer
//
// Two separate SQLite databases:
//   1. main-simulator-db-{coin}.sqlite  — canonical OHLCV candle
//      history, written once via data-loader, read-only during runs
//   2. sim-{coin}-{from}_{to}-{ts}.sqlite — per-run results:
//      sim_trades + sim_predictions
//
// Both databases are stored under ~/.competition-simulator/simulator/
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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSimulatorBasePath = getSimulatorBasePath;
exports.getMainDbPath = getMainDbPath;
exports.buildRunDbName = buildRunDbName;
exports.getRunDbPath = getRunDbPath;
exports.getRunReportPath = getRunReportPath;
exports.openMainCandlesDb = openMainCandlesDb;
exports.insertMainCandle = insertMainCandle;
exports.getLatestCandleTimestamp = getLatestCandleTimestamp;
exports.getEarliestCandleTimestamp = getEarliestCandleTimestamp;
exports.getCandleCount = getCandleCount;
exports.getCandlesInRange = getCandlesInRange;
exports.getAllCandles = getAllCandles;
exports.openRunDb = openRunDb;
exports.simOpenTrade = simOpenTrade;
exports.simCloseTrade = simCloseTrade;
exports.simUpdateMaxUpside = simUpdateMaxUpside;
exports.simUpdateRole = simUpdateRole;
exports.simReinforceTrade = simReinforceTrade;
exports.simLogDcaAction = simLogDcaAction;
exports.simGetOpenTrades = simGetOpenTrades;
exports.simGetAllTrades = simGetAllTrades;
exports.simGetAllPredictions = simGetAllPredictions;
exports.simSavePrediction = simSavePrediction;
exports.simResolvePrediction = simResolvePrediction;
exports.simSetMeta = simSetMeta;
exports.simGetMeta = simGetMeta;
const better_sqlite3_1 = __importDefault(require("better-sqlite3"));
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const os = __importStar(require("os"));
// ============================================================
// PATH HELPERS
// ============================================================
function getSimulatorBasePath() {
    return path.join(os.homedir(), ".competition-simulator", "simulator");
}
function getMainDbPath(coin = "mon") {
    return path.join(getSimulatorBasePath(), "data", `main-simulator-db-${coin.toLowerCase()}.sqlite`);
}
function buildRunDbName(coin, fromDate, toDate) {
    const from = fromDate.replace(/-/g, "");
    const to = toDate.replace(/-/g, "");
    const runId = `${Date.now()}-${process.pid}`;
    return `sim-${coin.toLowerCase()}-${from}_${to}-${runId}`;
}
function getRunDbPath(runName) {
    return path.join(getSimulatorBasePath(), "runs", `${runName}.sqlite`);
}
function getRunReportPath(runName) {
    return path.join(getSimulatorBasePath(), "runs", `${runName}.md`);
}
function openMainCandlesDb(dbPath) {
    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir))
        fs.mkdirSync(dir, { recursive: true });
    const db = new better_sqlite3_1.default(dbPath);
    db.pragma("journal_mode = WAL");
    db.exec(`
    CREATE TABLE IF NOT EXISTS sim_candles (
      id        INTEGER PRIMARY KEY AUTOINCREMENT,
      timestamp INTEGER NOT NULL UNIQUE,
      open      REAL NOT NULL,
      high      REAL NOT NULL,
      low       REAL NOT NULL,
      close     REAL NOT NULL,
      volume    REAL NOT NULL
    )
  `);
    db.exec(`CREATE INDEX IF NOT EXISTS idx_sim_candles_ts ON sim_candles(timestamp)`);
    return db;
}
function insertMainCandle(db, candle) {
    try {
        db.prepare(`
      INSERT OR IGNORE INTO sim_candles (timestamp, open, high, low, close, volume)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(candle.timestamp, candle.open, candle.high, candle.low, candle.close, candle.volume);
        return true;
    }
    catch {
        return false;
    }
}
function getLatestCandleTimestamp(db) {
    const row = db.prepare("SELECT MAX(timestamp) as ts FROM sim_candles").get();
    return row?.ts ?? null;
}
function getEarliestCandleTimestamp(db) {
    const row = db.prepare("SELECT MIN(timestamp) as ts FROM sim_candles").get();
    return row?.ts ?? null;
}
function getCandleCount(db) {
    const row = db.prepare("SELECT COUNT(*) as n FROM sim_candles").get();
    return row.n;
}
function getCandlesInRange(db, fromTs, toTs) {
    return db.prepare("SELECT timestamp, open, high, low, close, volume FROM sim_candles WHERE timestamp >= ? AND timestamp <= ? ORDER BY timestamp ASC").all(fromTs, toTs);
}
function getAllCandles(db) {
    return db.prepare("SELECT timestamp, open, high, low, close, volume FROM sim_candles ORDER BY timestamp ASC").all();
}
function openRunDb(dbPath) {
    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir))
        fs.mkdirSync(dir, { recursive: true });
    const db = new better_sqlite3_1.default(dbPath);
    db.pragma("journal_mode = WAL");
    db.exec(`
    CREATE TABLE IF NOT EXISTS sim_trades (
      id                INTEGER PRIMARY KEY AUTOINCREMENT,
      entry_price       REAL NOT NULL,
      entry_amount_usd  REAL NOT NULL,
      entry_amount_units REAL NOT NULL,
      entry_time        TEXT NOT NULL,
      role              TEXT NOT NULL DEFAULT 'quick_flip',
      regime_at_entry   TEXT NOT NULL DEFAULT 'tight',
      zone_at_entry     TEXT NOT NULL DEFAULT 'mid',
      confluence_score  INTEGER NOT NULL DEFAULT 0,
      dip_from_high_pct REAL NOT NULL DEFAULT 0,
      rsi_at_entry      REAL,
      exit_price        REAL,
      exit_time         TEXT,
      exit_reason       TEXT,
      pnl_usd           REAL,
      pnl_pct           REAL,
      hold_minutes      REAL,
      wallet_after      REAL,
      max_upside_pct    REAL NOT NULL DEFAULT 0
    )
  `);
    db.exec(`
    CREATE TABLE IF NOT EXISTS sim_predictions (
      id                INTEGER PRIMARY KEY AUTOINCREMENT,
      trade_id          INTEGER NOT NULL REFERENCES sim_trades(id),
      action            TEXT NOT NULL,
      direction         TEXT NOT NULL,
      confidence        REAL NOT NULL,
      predicted_target  REAL NOT NULL,
      patterns          TEXT NOT NULL,
      timeframes        TEXT NOT NULL,
      prediction_result TEXT,
      resolved_price    REAL,
      timestamp         TEXT NOT NULL
    )
  `);
    db.exec(`
    CREATE TABLE IF NOT EXISTS sim_meta (
      key   TEXT PRIMARY KEY,
      value TEXT NOT NULL
    )
  `);
    db.exec(`
    CREATE TABLE IF NOT EXISTS sim_dca_log (
      id                         INTEGER PRIMARY KEY AUTOINCREMENT,
      timestamp                  TEXT NOT NULL,
      mode                       TEXT NOT NULL,
      round                      INTEGER NOT NULL,
      position_id                INTEGER NOT NULL REFERENCES sim_trades(id),
      position_tier              TEXT NOT NULL,
      old_entry                  REAL NOT NULL,
      new_entry                  REAL NOT NULL,
      dca_amount_usd             REAL NOT NULL,
      old_size_usd               REAL NOT NULL,
      new_size_usd               REAL NOT NULL,
      entry_improvement_pct      REAL NOT NULL,
      remaining_cash             REAL NOT NULL,
      positions_still_underwater INTEGER NOT NULL
    )
  `);
    db.exec(`CREATE INDEX IF NOT EXISTS idx_sim_predictions_trade ON sim_predictions(trade_id)`);
    db.exec(`CREATE INDEX IF NOT EXISTS idx_sim_dca_log_position ON sim_dca_log(position_id)`);
    return db;
}
function simOpenTrade(db, trade) {
    const result = db.prepare(`
    INSERT INTO sim_trades (
      entry_price, entry_amount_usd, entry_amount_units, entry_time,
      role, regime_at_entry, zone_at_entry, confluence_score,
      dip_from_high_pct, rsi_at_entry, max_upside_pct
    ) VALUES (
      @entry_price, @entry_amount_usd, @entry_amount_units, @entry_time,
      @role, @regime_at_entry, @zone_at_entry, @confluence_score,
      @dip_from_high_pct, @rsi_at_entry, @max_upside_pct
    )
  `).run(trade);
    return result.lastInsertRowid;
}
function simCloseTrade(db, id, exitPrice, exitReason, exitTime, walletAfter) {
    const trade = db.prepare("SELECT * FROM sim_trades WHERE id = ?").get(id);
    if (!trade)
        return;
    const pnlPct = ((exitPrice - trade.entry_price) / trade.entry_price) * 100;
    const pnlUsd = trade.entry_amount_usd * (pnlPct / 100);
    const holdMs = new Date(exitTime).getTime() - new Date(trade.entry_time).getTime();
    const holdMinutes = holdMs / 60_000;
    db.prepare(`
    UPDATE sim_trades SET
      exit_price = ?, exit_time = ?, exit_reason = ?,
      pnl_usd = ?, pnl_pct = ?, hold_minutes = ?, wallet_after = ?
    WHERE id = ?
  `).run(exitPrice, exitTime, exitReason, pnlUsd, pnlPct, holdMinutes, walletAfter, id);
}
function simUpdateMaxUpside(db, id, maxUpsidePct) {
    db.prepare("UPDATE sim_trades SET max_upside_pct = ? WHERE id = ? AND exit_price IS NULL")
        .run(maxUpsidePct, id);
}
function simUpdateRole(db, id, newRole) {
    db.prepare("UPDATE sim_trades SET role = ? WHERE id = ? AND exit_price IS NULL")
        .run(newRole, id);
}
function simReinforceTrade(db, id, dcaAmountUsd, dcaAmountUnits, newEntryPrice) {
    db.prepare(`
    UPDATE sim_trades SET
      entry_price = ?,
      entry_amount_usd = entry_amount_usd + ?,
      entry_amount_units = entry_amount_units + ?
    WHERE id = ? AND exit_price IS NULL
  `).run(newEntryPrice, dcaAmountUsd, dcaAmountUnits, id);
}
function simLogDcaAction(db, action) {
    const result = db.prepare(`
    INSERT INTO sim_dca_log (
      timestamp, mode, round, position_id, position_tier,
      old_entry, new_entry, dca_amount_usd, old_size_usd,
      new_size_usd, entry_improvement_pct, remaining_cash,
      positions_still_underwater
    ) VALUES (
      @timestamp, @mode, @round, @position_id, @position_tier,
      @old_entry, @new_entry, @dca_amount_usd, @old_size_usd,
      @new_size_usd, @entry_improvement_pct, @remaining_cash,
      @positions_still_underwater
    )
  `).run(action);
    return result.lastInsertRowid;
}
function simGetOpenTrades(db) {
    return db.prepare("SELECT * FROM sim_trades WHERE exit_price IS NULL ORDER BY id ASC").all();
}
function simGetAllTrades(db) {
    return db.prepare("SELECT * FROM sim_trades ORDER BY id ASC").all();
}
function simGetAllPredictions(db) {
    return db.prepare("SELECT * FROM sim_predictions ORDER BY id ASC").all();
}
function simSavePrediction(db, prediction) {
    const result = db.prepare(`
    INSERT INTO sim_predictions (
      trade_id, action, direction, confidence, predicted_target,
      patterns, timeframes, prediction_result, resolved_price, timestamp
    ) VALUES (
      @trade_id, @action, @direction, @confidence, @predicted_target,
      @patterns, @timeframes, @prediction_result, @resolved_price, @timestamp
    )
  `).run(prediction);
    return result.lastInsertRowid;
}
function simResolvePrediction(db, tradeId, exitPrice, resolvedAt) {
    const preds = db.prepare("SELECT * FROM sim_predictions WHERE trade_id = ? AND prediction_result IS NULL").all(tradeId);
    for (const pred of preds) {
        const entryTrade = db.prepare("SELECT entry_price FROM sim_trades WHERE id = ?").get(tradeId);
        if (!entryTrade)
            continue;
        const priceWentUp = exitPrice > entryTrade.entry_price;
        let result;
        if (pred.direction === "neutral") {
            result = "neutral";
        }
        else if (pred.direction === "bullish") {
            result = priceWentUp ? "win" : "loss";
        }
        else {
            result = priceWentUp ? "loss" : "win";
        }
        db.prepare(`
      UPDATE sim_predictions SET
        prediction_result = ?, resolved_price = ?
      WHERE id = ?
    `).run(result, exitPrice, pred.id);
    }
}
function simSetMeta(db, key, value) {
    db.prepare("INSERT OR REPLACE INTO sim_meta (key, value) VALUES (?, ?)").run(key, value);
}
function simGetMeta(db, key) {
    const row = db.prepare("SELECT value FROM sim_meta WHERE key = ?").get(key);
    return row?.value ?? null;
}
