// ============================================================
// Simulator — Prediction Engine Wrapper
//
// Runs the pattern engine against the candle history at each
// trade action, saves the prediction to the run DB, and
// resolves it (win/loss) when the position closes.
//
// No lookahead: only candles up to and including the current
// bar are passed to analyzePatternsMultiTimeframe.
// ============================================================

import type Database from "better-sqlite3";
import { analyzePatternsMultiTimeframe } from "./pattern-engine";
import {
  simSavePrediction,
  simResolvePrediction,
} from "./sim-db";
import type { SimCandle } from "./sim-db";
import type { SimBoxConfig } from "./sim-strategy";

// ============================================================
// SAVE PREDICTION at trade open
// ============================================================

export function saveTradePrediction(
  db: Database.Database,
  tradeId: number,
  action: "buy" | "sell",
  candlesUpToNow: SimCandle[],
  box: SimBoxConfig,
  candleTimestamp: number
): void {
  const analysis = analyzePatternsMultiTimeframe(candlesUpToNow, {
    floor: box.floor,
    ceiling: box.ceiling,
  });

  simSavePrediction(db, {
    trade_id: tradeId,
    action,
    direction: analysis.direction,
    confidence: analysis.confidence,
    predicted_target: analysis.predicted_target,
    patterns: JSON.stringify(analysis.patterns),
    timeframes: JSON.stringify(analysis.timeframes),
    prediction_result: null,
    resolved_price: null,
    timestamp: new Date(candleTimestamp * 1000).toISOString(),
  });
}

// ============================================================
// RESOLVE PREDICTION at trade close
// ============================================================

export function resolveTradePrediction(
  db: Database.Database,
  tradeId: number,
  exitPrice: number,
  exitCandleTimestamp: number
): void {
  simResolvePrediction(
    db,
    tradeId,
    exitPrice,
    new Date(exitCandleTimestamp * 1000).toISOString()
  );
}
