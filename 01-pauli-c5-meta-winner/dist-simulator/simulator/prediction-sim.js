"use strict";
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
Object.defineProperty(exports, "__esModule", { value: true });
exports.saveTradePrediction = saveTradePrediction;
exports.resolveTradePrediction = resolveTradePrediction;
const pattern_engine_1 = require("./pattern-engine");
const sim_db_1 = require("./sim-db");
// ============================================================
// SAVE PREDICTION at trade open
// ============================================================
function saveTradePrediction(db, tradeId, action, candlesUpToNow, box, candleTimestamp) {
    const analysis = (0, pattern_engine_1.analyzePatternsMultiTimeframe)(candlesUpToNow, {
        floor: box.floor,
        ceiling: box.ceiling,
    });
    (0, sim_db_1.simSavePrediction)(db, {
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
function resolveTradePrediction(db, tradeId, exitPrice, exitCandleTimestamp) {
    (0, sim_db_1.simResolvePrediction)(db, tradeId, exitPrice, new Date(exitCandleTimestamp * 1000).toISOString());
}
