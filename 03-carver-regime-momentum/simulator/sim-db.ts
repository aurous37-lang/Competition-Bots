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

import Database from "better-sqlite3";
import * as fs from "fs";
import * as path from "path";
import * as os from "os";

// ============================================================
// PATH HELPERS
// ============================================================

export function getSimulatorBasePath(): string {
  return path.join(os.homedir(), ".competition-simulator", "simulator");
}

export function getMainDbPath(coin: string = "mon"): string {
  return path.join(getSimulatorBasePath(), "data", `main-simulator-db-${coin.toLowerCase()}.sqlite`);
}

export function buildRunDbName(coin: string, fromDate: string, toDate: string): string {
  const from = fromDate.replace(/-/g, "");
  const to = toDate.replace(/-/g, "");
  const runId = `${Date.now()}-${process.pid}`;
  return `sim-${coin.toLowerCase()}-${from}_${to}-${runId}`;
}

export function getRunDbPath(runName: string): string {
  return path.join(getSimulatorBasePath(), "runs", `${runName}.sqlite`);
}

export function getRunReportPath(runName: string): string {
  return path.join(getSimulatorBasePath(), "runs", `${runName}.md`);
}

// ============================================================
// MAIN CANDLES DATABASE (canonical history)
// ============================================================

export interface SimCandle {
  timestamp: number;   // Unix epoch seconds
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export function openMainCandlesDb(dbPath: string): Database.Database {
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  const db = new Database(dbPath);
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

export function insertMainCandle(db: Database.Database, candle: SimCandle): boolean {
  try {
    db.prepare(`
      INSERT OR IGNORE INTO sim_candles (timestamp, open, high, low, close, volume)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(candle.timestamp, candle.open, candle.high, candle.low, candle.close, candle.volume);
    return true;
  } catch {
    return false;
  }
}

export function getLatestCandleTimestamp(db: Database.Database): number | null {
  const row = db.prepare("SELECT MAX(timestamp) as ts FROM sim_candles").get() as { ts: number | null };
  return row?.ts ?? null;
}

export function getEarliestCandleTimestamp(db: Database.Database): number | null {
  const row = db.prepare("SELECT MIN(timestamp) as ts FROM sim_candles").get() as { ts: number | null };
  return row?.ts ?? null;
}

export function getCandleCount(db: Database.Database): number {
  const row = db.prepare("SELECT COUNT(*) as n FROM sim_candles").get() as { n: number };
  return row.n;
}

export function getCandlesInRange(
  db: Database.Database,
  fromTs: number,
  toTs: number
): SimCandle[] {
  return db.prepare(
    "SELECT timestamp, open, high, low, close, volume FROM sim_candles WHERE timestamp >= ? AND timestamp <= ? ORDER BY timestamp ASC"
  ).all(fromTs, toTs) as SimCandle[];
}

export function getAllCandles(db: Database.Database): SimCandle[] {
  return db.prepare(
    "SELECT timestamp, open, high, low, close, volume FROM sim_candles ORDER BY timestamp ASC"
  ).all() as SimCandle[];
}

// ============================================================
// PER-RUN DATABASE (trades + predictions)
// ============================================================

export interface SimTrade {
  id?: number;
  entry_price: number;
  entry_amount_usd: number;
  entry_amount_units: number;         // MON tokens bought
  entry_time: string;                  // ISO string (simulated)
  role: string;                        // quick_flip | mid_rider | bag_holder
  regime_at_entry: string;
  zone_at_entry: string;
  confluence_score: number;
  dip_from_high_pct: number;
  rsi_at_entry: number | null;
  exit_price: number | null;
  exit_time: string | null;
  exit_reason: string | null;
  pnl_usd: number | null;
  pnl_pct: number | null;
  hold_minutes: number | null;
  wallet_after: number | null;         // running wallet balance after close
  max_upside_pct: number;              // peak P&L% seen while open
}

export interface SimDcaLog {
  id?: number;
  timestamp: string;
  mode: string;
  round: number;
  position_id: number;
  position_tier: string;
  old_entry: number;
  new_entry: number;
  dca_amount_usd: number;
  old_size_usd: number;
  new_size_usd: number;
  entry_improvement_pct: number;
  remaining_cash: number;
  positions_still_underwater: number;
}

export interface SimPrediction {
  id?: number;
  trade_id: number;
  action: string;                      // 'buy' | 'sell'
  direction: string;                   // 'bullish' | 'bearish' | 'neutral'
  confidence: number;
  predicted_target: number;
  patterns: string;                    // JSON array
  timeframes: string;                  // JSON array
  prediction_result: string | null;    // 'win' | 'loss' | 'neutral' | null
  resolved_price: number | null;
  timestamp: string;
}

export function openRunDb(dbPath: string): Database.Database {
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  const db = new Database(dbPath);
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

export function simOpenTrade(db: Database.Database, trade: Omit<SimTrade, "id" | "exit_price" | "exit_time" | "exit_reason" | "pnl_usd" | "pnl_pct" | "hold_minutes" | "wallet_after">): number {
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
  return result.lastInsertRowid as number;
}

export function simCloseTrade(
  db: Database.Database,
  id: number,
  exitPrice: number,
  exitReason: string,
  exitTime: string,
  walletAfter: number
): void {
  const trade = db.prepare("SELECT * FROM sim_trades WHERE id = ?").get(id) as SimTrade | null;
  if (!trade) return;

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

export function simUpdateMaxUpside(db: Database.Database, id: number, maxUpsidePct: number): void {
  db.prepare("UPDATE sim_trades SET max_upside_pct = ? WHERE id = ? AND exit_price IS NULL")
    .run(maxUpsidePct, id);
}

export function simUpdateRole(db: Database.Database, id: number, newRole: string): void {
  db.prepare("UPDATE sim_trades SET role = ? WHERE id = ? AND exit_price IS NULL")
    .run(newRole, id);
}

export function simReinforceTrade(
  db: Database.Database,
  id: number,
  dcaAmountUsd: number,
  dcaAmountUnits: number,
  newEntryPrice: number
): void {
  db.prepare(`
    UPDATE sim_trades SET
      entry_price = ?,
      entry_amount_usd = entry_amount_usd + ?,
      entry_amount_units = entry_amount_units + ?
    WHERE id = ? AND exit_price IS NULL
  `).run(newEntryPrice, dcaAmountUsd, dcaAmountUnits, id);
}

export function simLogDcaAction(db: Database.Database, action: Omit<SimDcaLog, "id">): number {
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
  return result.lastInsertRowid as number;
}

export function simGetOpenTrades(db: Database.Database): SimTrade[] {
  return db.prepare("SELECT * FROM sim_trades WHERE exit_price IS NULL ORDER BY id ASC").all() as SimTrade[];
}

export function simGetAllTrades(db: Database.Database): SimTrade[] {
  return db.prepare("SELECT * FROM sim_trades ORDER BY id ASC").all() as SimTrade[];
}

export function simGetAllPredictions(db: Database.Database): SimPrediction[] {
  return db.prepare("SELECT * FROM sim_predictions ORDER BY id ASC").all() as SimPrediction[];
}

export function simSavePrediction(db: Database.Database, prediction: Omit<SimPrediction, "id">): number {
  const result = db.prepare(`
    INSERT INTO sim_predictions (
      trade_id, action, direction, confidence, predicted_target,
      patterns, timeframes, prediction_result, resolved_price, timestamp
    ) VALUES (
      @trade_id, @action, @direction, @confidence, @predicted_target,
      @patterns, @timeframes, @prediction_result, @resolved_price, @timestamp
    )
  `).run(prediction);
  return result.lastInsertRowid as number;
}

export function simResolvePrediction(
  db: Database.Database,
  tradeId: number,
  exitPrice: number,
  resolvedAt: string
): void {
  const preds = db.prepare(
    "SELECT * FROM sim_predictions WHERE trade_id = ? AND prediction_result IS NULL"
  ).all(tradeId) as SimPrediction[];

  for (const pred of preds) {
    const entryTrade = db.prepare("SELECT entry_price FROM sim_trades WHERE id = ?").get(tradeId) as { entry_price: number } | null;
    if (!entryTrade) continue;

    const priceWentUp = exitPrice > entryTrade.entry_price;
    let result: string;

    if (pred.direction === "neutral") {
      result = "neutral";
    } else if (pred.direction === "bullish") {
      result = priceWentUp ? "win" : "loss";
    } else {
      result = priceWentUp ? "loss" : "win";
    }

    db.prepare(`
      UPDATE sim_predictions SET
        prediction_result = ?, resolved_price = ?
      WHERE id = ?
    `).run(result, exitPrice, pred.id);
  }
}

export function simSetMeta(db: Database.Database, key: string, value: string): void {
  db.prepare("INSERT OR REPLACE INTO sim_meta (key, value) VALUES (?, ?)").run(key, value);
}

export function simGetMeta(db: Database.Database, key: string): string | null {
  const row = db.prepare("SELECT value FROM sim_meta WHERE key = ?").get(key) as { value: string } | null;
  return row?.value ?? null;
}
