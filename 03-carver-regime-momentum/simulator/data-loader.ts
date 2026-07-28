// ============================================================
// Simulator — Historical Data Loader
//
// Fetches MON 5-minute OHLCV candles from Coinbase and stores
// them in the main simulator candles DB. Run once to backfill,
// then use --sync to append only newer candles.
//
// Usage:
//   node dist-simulator/simulator/data-loader.js --from 2026-01-01 --to 2026-04-29
//   node dist-simulator/simulator/data-loader.js --sync
// ============================================================

import {
  openMainCandlesDb,
  insertMainCandle,
  getLatestCandleTimestamp,
  getEarliestCandleTimestamp,
  getCandleCount,
  getMainDbPath,
  type SimCandle,
} from "./sim-db";

const COINBASE_CANDLES_URL = "https://api.exchange.coinbase.com/products/MON-USD/candles";
const GRANULARITY = 300; // 5 minutes in seconds
const MAX_PER_REQUEST = 300;
const BATCH_DELAY_MS = 600; // rate-limit courtesy delay
const FETCH_TIMEOUT_MS = 20_000;

// ============================================================
// FETCH
// ============================================================

async function fetchBatch(startTs: number, endTs: number): Promise<SimCandle[]> {
  const url = `${COINBASE_CANDLES_URL}?granularity=${GRANULARITY}&start=${new Date(startTs * 1000).toISOString()}&end=${new Date(endTs * 1000).toISOString()}`;

  let resp: Response;
  try {
    resp = await fetch(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
  } catch (err: any) {
    console.error(`[data-loader] Fetch error: ${err.message}`);
    return [];
  }

  if (!resp.ok) {
    const body = await resp.text().catch(() => "");
    console.error(`[data-loader] HTTP ${resp.status}: ${body.slice(0, 120)}`);
    return [];
  }

  let raw: any;
  try {
    raw = await resp.json();
  } catch {
    console.error("[data-loader] Failed to parse response JSON");
    return [];
  }

  if (!Array.isArray(raw)) {
    console.error("[data-loader] Unexpected response format");
    return [];
  }

  // Coinbase format: [timestamp, low, high, open, close, volume]
  return (raw as any[])
    .filter(c => Array.isArray(c) && c.length >= 6)
    .map(c => ({
      timestamp: c[0] as number,
      low: c[1] as number,
      high: c[2] as number,
      open: c[3] as number,
      close: c[4] as number,
      volume: c[5] as number,
    }))
    .sort((a, b) => a.timestamp - b.timestamp);
}

// ============================================================
// LOAD (full backfill for a date range)
// ============================================================

export interface LoadOptions {
  coin?: string;
  fromDate: string;    // ISO date string: "2026-01-01"
  toDate: string;      // ISO date string: "2026-04-29"
  dbPath?: string;
}

export interface LoadResult {
  candles_fetched: number;
  candles_inserted: number;
  batches: number;
  oldest: string | null;
  newest: string | null;
  elapsed_ms: number;
}

export async function loadHistoricalData(opts: LoadOptions): Promise<LoadResult> {
  const dbPath = opts.dbPath || getMainDbPath(opts.coin || "mon");
  const db = openMainCandlesDb(dbPath);

  const fromTs = Math.floor(new Date(opts.fromDate).getTime() / 1000);
  const toTs = Math.floor(new Date(opts.toDate + "T23:59:59Z").getTime() / 1000);

  console.log(`[data-loader] Loading ${opts.coin || "MON"} candles from ${opts.fromDate} → ${opts.toDate}`);
  console.log(`[data-loader] DB: ${dbPath}`);

  const existingCount = getCandleCount(db);
  if (existingCount > 0) {
    const earliest = getEarliestCandleTimestamp(db);
    const latest = getLatestCandleTimestamp(db);
    console.log(`[data-loader] DB already has ${existingCount} candles (${new Date((earliest || 0) * 1000).toISOString().slice(0, 10)} → ${new Date((latest || 0) * 1000).toISOString().slice(0, 10)})`);
    console.log("[data-loader] Inserting only candles not already in DB (deduplication via UNIQUE constraint)");
  }

  const startTime = Date.now();
  let totalFetched = 0;
  let totalInserted = 0;
  let batchCount = 0;

  let cursor = fromTs;
  while (cursor < toTs) {
    const batchEnd = Math.min(cursor + MAX_PER_REQUEST * GRANULARITY, toTs);

    const candles = await fetchBatch(cursor, batchEnd);
    batchCount++;

    let batchInserted = 0;
    for (const candle of candles) {
      if (insertMainCandle(db, candle)) batchInserted++;
    }

    totalFetched += candles.length;
    totalInserted += batchInserted;

    const pct = Math.round(((cursor - fromTs) / (toTs - fromTs)) * 100);
    process.stdout.write(
      `\r[data-loader] Batch ${batchCount}: fetched ${candles.length}, inserted ${batchInserted} | total: ${totalInserted} new | ${pct}%   `
    );

    cursor = batchEnd + GRANULARITY;

    if (cursor < toTs) {
      await new Promise(r => setTimeout(r, BATCH_DELAY_MS));
    }
  }

  process.stdout.write("\n");

  const elapsed = Date.now() - startTime;
  const earliest = getEarliestCandleTimestamp(db);
  const latest = getLatestCandleTimestamp(db);

  db.close();

  const result: LoadResult = {
    candles_fetched: totalFetched,
    candles_inserted: totalInserted,
    batches: batchCount,
    oldest: earliest ? new Date(earliest * 1000).toISOString() : null,
    newest: latest ? new Date(latest * 1000).toISOString() : null,
    elapsed_ms: elapsed,
  };

  console.log(`[data-loader] Done: ${totalInserted} new candles inserted (${totalFetched} fetched, ${batchCount} batches) in ${(elapsed / 1000).toFixed(1)}s`);
  console.log(`[data-loader] DB range: ${result.oldest?.slice(0, 10) || "?"} → ${result.newest?.slice(0, 10) || "?"}`);

  return result;
}

// ============================================================
// SYNC (append only candles newer than latest in DB)
// ============================================================

export async function syncLatestCandles(coin: string = "mon", dbPath?: string): Promise<LoadResult> {
  const resolvedPath = dbPath || getMainDbPath(coin);
  const db = openMainCandlesDb(resolvedPath);

  const latest = getLatestCandleTimestamp(db);
  db.close();

  if (!latest) {
    console.log("[data-loader] No existing candles found. Run --from/--to for initial load.");
    return { candles_fetched: 0, candles_inserted: 0, batches: 0, oldest: null, newest: null, elapsed_ms: 0 };
  }

  const fromDate = new Date((latest + GRANULARITY) * 1000).toISOString().slice(0, 10);
  const toDate = new Date().toISOString().slice(0, 10);

  if (fromDate > toDate) {
    console.log("[data-loader] DB is already up to date.");
    return { candles_fetched: 0, candles_inserted: 0, batches: 0, oldest: null, newest: null, elapsed_ms: 0 };
  }

  console.log(`[data-loader] Syncing new candles from ${fromDate} → ${toDate}`);
  return loadHistoricalData({ coin, fromDate, toDate, dbPath: resolvedPath });
}

// ============================================================
// CLI
// ============================================================

if (require.main === module) {
  const args = process.argv.slice(2);
  const getArg = (flag: string) => {
    const i = args.indexOf(flag);
    return i >= 0 ? args[i + 1] : undefined;
  };

  const coin = getArg("--coin") || "mon";
  const isSync = args.includes("--sync");
  const fromDate = getArg("--from");
  const toDate = getArg("--to") || new Date().toISOString().slice(0, 10);

  (async () => {
    if (isSync) {
      await syncLatestCandles(coin);
    } else if (fromDate) {
      await loadHistoricalData({ coin, fromDate, toDate });
    } else {
      console.log("Usage:");
      console.log("  data-loader --from 2026-01-01 [--to 2026-04-29] [--coin mon]");
      console.log("  data-loader --sync [--coin mon]");
      process.exit(1);
    }
  })().catch(err => {
    console.error("[data-loader] Fatal:", err.message);
    process.exit(1);
  });
}
