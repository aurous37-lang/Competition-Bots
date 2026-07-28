# Simulation Report: sim-mon-20260101_20260511-1778521618143-28300

| | |
|---|---|
| Run started | 2026-05-11T17:46:58.154Z |
| Run finished | 2026-05-11T17:47:10.530Z |
| Warmup data | 2025-11-25 |
| Test period | 2026-01-01 → 2026-05-11 |
| Box | $0.023025 — $0.026857 |
| Sizing mode | equity |
| DCA Armor | true |
| DCA Anchor | false |
| Volatility grid | false |
| Starting wallet | $1000.00 |
| Final wallet | $1662.06 |

## Simulator Results

| Metric | Value |
|---|---|
| Total trades opened | 285 |
| Closed trades | 285 |
| Still open at end | 0 |
| Total P&L | +$662.06 (+66.21%) |
| Win rate | 98.9% (282W / 3L) |
| Avg win | +$2.62 |
| Avg loss | $25.94 |
| Profit factor | 9.51 |
| Max drawdown | $66.78 |
| Avg hold time | 4149 min |
| Median hold time | 375 min |
| Best trade | +$30.75 |
| Worst trade | $42.61 |
| Total capital deployed | $35626.86 |

### DCA Activity

| Mode | Actions | Deployed |
|---|---:|---:|
| DCA Armor | 837 | $14255.08 |
| DCA Anchor | 0 | $0.00 |

### Exit Reason Breakdown

| Exit Reason | Count | % |
|---|---|---|
| ceiling_tp | 172 | 60.4% |
| time_exit | 79 | 27.7% |
| take_profit | 28 | 9.8% |
| trailing_stop | 3 | 1.1% |
| final_settlement | 3 | 1.1% |

### Position Tier Breakdown

| Tier | Trades | Win Rate | Total P&L |
|---|---|---|---|
| quick_flip | 115 | 100.0% | +$141.29 |
| mid_rider | 87 | 100.0% | +$113.82 |
| bag_holder | 83 | 96.4% | +$406.96 |

## Prediction Engine Results

| Metric | Value |
|---|---|
| Total predictions | 285 |
| Resolved | 285 |
| Wins | 99 |
| Losses | 125 |
| Neutral (unscored) | 61 |
| Accuracy (wins / scored) | 44.2% |
| Aligned with trade outcome | 99 / 224 (44.2%) |

### Accuracy by Predicted Direction

| Direction | Predictions | Wins | Win Rate |
|---|---|---|---|
| bearish | 128 | 3 | 2.3% |
| neutral | 61 | 0 | — |
| bullish | 96 | 96 | 100.0% |

### Accuracy by Confidence Level

| Confidence | Predictions | Wins | Accuracy |
|---|---|---|---|
| 0.0–0.4 | 0 | 0 | — |
| 0.4–0.6 | 100 | 55 | 55.0% |
| 0.6–0.8 | 86 | 29 | 33.7% |
| 0.8–1.0 | 38 | 15 | 39.5% |

## Per-Trade Detail

| # | Entry | Exit | Role | P&L | Pred Dir | Conf | Pred Result |
|---|---|---|---|---|---|---|---|
| 1 | 2026-01-01T00:00 | 2026-01-01T01:15 | quick_flip | +$2.55 | bearish | 50% | loss |
| 2 | 2026-01-01T00:05 | 2026-01-01T01:10 | quick_flip | +$2.70 | bearish | 50% | loss |
| 3 | 2026-01-01T00:10 | 2026-01-01T01:20 | mid_rider | +$4.39 | bearish | 67% | loss |
| 4 | 2026-01-01T00:15 | 2026-01-01T01:15 | quick_flip | +$2.88 | bearish | 67% | loss |
| 5 | 2026-01-01T00:20 | 2026-01-01T01:15 | quick_flip | +$2.65 | bearish | 67% | loss |
| 6 | 2026-01-01T00:25 | 2026-01-01T01:20 | mid_rider | +$3.59 | neutral | 0% | neutral |
| 7 | 2026-01-01T00:30 | 2026-01-01T01:15 | quick_flip | +$2.65 | neutral | 0% | neutral |
| 8 | 2026-01-01T00:35 | 2026-01-01T01:15 | quick_flip | +$2.78 | neutral | 0% | neutral |
| 9 | 2026-01-01T00:40 | 2026-01-01T01:15 | quick_flip | +$0.62 | neutral | 0% | neutral |
| 10 | 2026-01-01T02:05 | 2026-01-01T19:15 | bag_holder | +$7.37 | bullish | 100% | win |
| 11 | 2026-01-01T02:10 | 2026-01-01T19:15 | bag_holder | +$7.37 | bullish | 86% | win |
| 12 | 2026-01-01T02:15 | 2026-01-01T19:15 | bag_holder | +$5.49 | bullish | 86% | win |
| 13 | 2026-01-01T02:30 | 2026-01-01T19:15 | bag_holder | +$3.97 | neutral | 0% | neutral |
| 14 | 2026-01-01T02:35 | 2026-01-01T15:40 | mid_rider | +$0.96 | neutral | 0% | neutral |
| 15 | 2026-01-01T02:40 | 2026-01-01T15:40 | mid_rider | +$1.06 | bullish | 50% | win |
| 16 | 2026-01-01T02:45 | 2026-01-01T15:40 | mid_rider | +$0.99 | bullish | 50% | win |
| 17 | 2026-01-01T03:20 | 2026-01-01T19:15 | bag_holder | +$3.48 | bullish | 67% | win |
| 18 | 2026-01-01T03:40 | 2026-01-01T15:40 | mid_rider | +$0.83 | bullish | 50% | win |
| 19 | 2026-01-01T16:05 | 2026-01-01T17:45 | mid_rider | +$2.80 | bullish | 83% | win |
| 20 | 2026-01-01T16:30 | 2026-01-01T17:35 | quick_flip | +$2.00 | bullish | 100% | win |
| 21 | 2026-01-01T16:40 | 2026-01-01T19:15 | bag_holder | +$3.46 | bullish | 83% | win |
| 22 | 2026-01-01T16:50 | 2026-01-01T17:35 | quick_flip | +$1.24 | bullish | 83% | win |
| 23 | 2026-01-01T20:40 | 2026-01-01T20:45 | quick_flip | +$0.50 | bullish | 50% | win |
| 24 | 2026-01-01T21:10 | 2026-01-01T21:15 | quick_flip | +$0.23 | neutral | 33% | neutral |
| 25 | 2026-01-01T21:15 | 2026-01-01T22:30 | quick_flip | +$0.27 | neutral | 33% | neutral |
| 26 | 2026-01-01T21:55 | 2026-01-01T22:25 | quick_flip | +$0.62 | neutral | 33% | neutral |
| 27 | 2026-01-01T23:20 | 2026-01-01T23:25 | quick_flip | +$0.12 | bullish | 50% | win |
| 28 | 2026-01-01T23:25 | 2026-01-01T23:30 | quick_flip | +$0.50 | neutral | 0% | neutral |
| 29 | 2026-01-02T01:45 | 2026-01-02T02:30 | quick_flip | +$0.78 | bullish | 67% | win |
| 30 | 2026-01-02T01:50 | 2026-01-02T02:30 | quick_flip | +$0.82 | bullish | 67% | win |
| 31 | 2026-01-02T08:00 | 2026-01-02T11:00 | quick_flip | +$0.60 | neutral | 0% | neutral |
| 32 | 2026-01-02T08:30 | 2026-01-02T11:30 | quick_flip | +$2.18 | bullish | 50% | win |
| 33 | 2026-01-02T08:40 | 2026-01-02T16:40 | mid_rider | +$5.76 | neutral | 33% | neutral |
| 34 | 2026-01-02T08:50 | 2026-01-02T11:50 | quick_flip | +$0.53 | neutral | 33% | neutral |
| 35 | 2026-01-02T08:55 | 2026-01-02T23:35 | bag_holder | +$8.59 | bullish | 50% | win |
| 36 | 2026-01-02T09:00 | 2026-01-02T17:00 | mid_rider | +$3.05 | bullish | 50% | win |
| 37 | 2026-01-02T09:35 | 2026-01-02T12:35 | quick_flip | +$0.70 | bullish | 67% | win |
| 38 | 2026-01-02T09:40 | 2026-01-02T23:35 | bag_holder | +$6.49 | bullish | 50% | win |
| 39 | 2026-01-02T11:00 | 2026-01-02T23:35 | bag_holder | +$7.30 | bullish | 67% | win |
| 40 | 2026-01-02T11:45 | 2026-01-02T23:35 | bag_holder | +$8.90 | bullish | 67% | win |
| 41 | 2026-01-02T11:50 | 2026-01-02T23:35 | bag_holder | +$9.56 | bullish | 67% | win |
| 42 | 2026-01-02T12:05 | 2026-01-02T15:05 | quick_flip | +$1.78 | bullish | 67% | win |
| 43 | 2026-01-02T12:40 | 2026-01-02T14:45 | quick_flip | +$2.51 | bullish | 50% | win |
| 44 | 2026-01-02T21:05 | 2026-01-02T23:15 | mid_rider | +$6.62 | bearish | 50% | loss |
| 45 | 2026-01-02T21:15 | 2026-01-02T23:00 | quick_flip | +$3.37 | bearish | 50% | loss |
| 46 | 2026-01-04T06:30 | 2026-01-04T14:00 | mid_rider | +$0.01 | bearish | 67% | loss |
| 47 | 2026-01-04T06:40 | 2026-01-04T09:40 | quick_flip | +$0.79 | bearish | 67% | loss |
| 48 | 2026-01-04T06:45 | 2026-01-04T13:45 | mid_rider | +$0.37 | bearish | 67% | loss |
| 49 | 2026-01-04T06:50 | 2026-01-04T09:50 | quick_flip | +$0.51 | bearish | 67% | loss |
| 50 | 2026-01-04T06:55 | 2026-01-04T09:55 | quick_flip | +$0.57 | bearish | 67% | loss |
| 51 | 2026-01-04T07:00 | 2026-01-04T14:00 | mid_rider | +$0.69 | bearish | 67% | loss |
| 52 | 2026-01-04T07:05 | 2026-01-04T10:05 | quick_flip | +$0.33 | bearish | 67% | loss |
| 53 | 2026-01-04T07:10 | 2026-01-04T16:20 | bag_holder | +$2.26 | bearish | 67% | loss |
| 54 | 2026-01-04T07:15 | 2026-01-04T16:20 | bag_holder | +$2.44 | bearish | 67% | loss |
| 55 | 2026-01-04T07:20 | 2026-01-04T16:20 | bag_holder | +$2.34 | bearish | 67% | loss |
| 56 | 2026-01-04T07:25 | 2026-01-04T14:25 | mid_rider | +$0.53 | bearish | 67% | loss |
| 57 | 2026-01-04T07:30 | 2026-01-04T16:20 | bag_holder | +$2.23 | bearish | 67% | loss |
| 58 | 2026-01-04T07:35 | 2026-01-04T14:00 | quick_flip | +$0.03 | bearish | 67% | loss |
| 59 | 2026-01-04T07:40 | 2026-01-04T14:40 | mid_rider | +$0.31 | neutral | 0% | neutral |
| 60 | 2026-01-04T07:45 | 2026-01-04T14:00 | quick_flip | +$0.02 | neutral | 0% | neutral |
| 61 | 2026-01-04T07:50 | 2026-01-04T16:20 | bag_holder | +$2.58 | neutral | 0% | neutral |
| 62 | 2026-01-04T07:55 | 2026-01-04T14:00 | quick_flip | +$0.02 | bearish | 67% | loss |
| 63 | 2026-01-04T08:00 | 2026-01-04T12:05 | quick_flip | +$0.01 | bearish | 67% | loss |
| 64 | 2026-01-04T08:05 | 2026-01-04T15:05 | mid_rider | +$0.78 | bearish | 67% | loss |
| 65 | 2026-01-04T08:10 | 2026-01-04T12:05 | quick_flip | +$0.01 | bearish | 67% | loss |
| 66 | 2026-01-04T08:15 | 2026-01-04T14:00 | quick_flip | +$0.15 | bearish | 67% | loss |
| 67 | 2026-01-04T08:20 | 2026-01-04T15:20 | mid_rider | +$0.07 | bearish | 67% | loss |
| 68 | 2026-01-04T09:40 | 2026-01-04T15:55 | mid_rider | +$1.31 | bearish | 50% | loss |
| 69 | 2026-01-04T09:50 | 2026-01-04T15:55 | mid_rider | +$1.98 | bearish | 50% | loss |
| 70 | 2026-01-04T19:05 | 2026-01-04T19:55 | quick_flip | +$0.66 | bullish | 50% | win |
| 71 | 2026-01-04T19:15 | 2026-01-04T19:55 | quick_flip | +$0.49 | neutral | 0% | neutral |
| 72 | 2026-01-04T19:40 | 2026-01-04T20:15 | mid_rider | +$1.14 | neutral | 0% | neutral |
| 73 | 2026-01-04T23:05 | 2026-01-05T00:05 | quick_flip | +$0.40 | bearish | 67% | loss |
| 74 | 2026-01-04T23:10 | 2026-01-05T00:05 | quick_flip | +$0.64 | bearish | 67% | loss |
| 75 | 2026-01-04T23:15 | 2026-01-05T01:00 | mid_rider | +$2.53 | bearish | 67% | loss |
| 76 | 2026-01-04T23:20 | 2026-01-05T00:05 | quick_flip | +$0.53 | bearish | 67% | loss |
| 77 | 2026-01-04T23:25 | 2026-01-05T00:05 | quick_flip | +$0.55 | bearish | 67% | loss |
| 78 | 2026-01-04T23:30 | 2026-01-05T01:00 | mid_rider | +$3.24 | bearish | 67% | loss |
| 79 | 2026-01-04T23:35 | 2026-01-05T00:05 | quick_flip | +$0.36 | bearish | 67% | loss |
| 80 | 2026-01-04T23:45 | 2026-01-05T00:05 | quick_flip | +$0.49 | bearish | 67% | loss |
| 81 | 2026-01-04T23:50 | 2026-01-05T00:05 | quick_flip | +$0.36 | bearish | 67% | loss |
| 82 | 2026-01-04T23:55 | 2026-01-05T00:05 | quick_flip | +$0.45 | bearish | 100% | loss |
| 83 | 2026-01-05T00:00 | 2026-01-05T01:00 | mid_rider | +$3.59 | bearish | 100% | loss |
| 84 | 2026-01-05T00:20 | 2026-01-05T00:50 | quick_flip | +$1.11 | bearish | 67% | loss |
| 85 | 2026-01-05T00:25 | 2026-01-05T00:50 | quick_flip | +$1.03 | bearish | 83% | loss |
| 86 | 2026-01-05T00:30 | 2026-01-05T01:00 | mid_rider | +$1.66 | bearish | 83% | loss |
| 87 | 2026-01-05T00:40 | 2026-01-05T00:50 | quick_flip | +$0.75 | bearish | 83% | loss |
| 88 | 2026-01-05T02:20 | 2026-01-05T02:30 | quick_flip | +$0.11 | bullish | 50% | win |
| 89 | 2026-01-05T02:25 | 2026-01-05T02:30 | quick_flip | +$0.50 | bearish | 50% | loss |
| 90 | 2026-01-05T02:35 | 2026-01-05T12:40 | mid_rider | +$0.19 | bearish | 50% | loss |
| 91 | 2026-01-05T02:40 | 2026-01-05T12:40 | mid_rider | +$0.27 | bearish | 50% | loss |
| 92 | 2026-01-05T02:45 | 2026-01-05T12:40 | mid_rider | +$0.27 | bearish | 50% | loss |
| 93 | 2026-01-05T02:50 | 2026-01-05T12:40 | mid_rider | +$0.22 | bearish | 50% | loss |
| 94 | 2026-01-05T02:55 | 2026-01-05T10:00 | mid_rider | +$0.06 | bullish | 57% | win |
| 95 | 2026-01-05T03:00 | 2026-01-05T10:00 | mid_rider | +$0.18 | bullish | 57% | win |
| 96 | 2026-01-05T16:40 | 2026-01-05T19:40 | quick_flip | +$0.09 | bullish | 50% | win |
| 97 | 2026-01-05T16:45 | 2026-01-05T23:45 | mid_rider | +$0.42 | bullish | 50% | win |
| 98 | 2026-01-05T16:50 | 2026-01-05T23:50 | mid_rider | +$0.45 | bullish | 50% | win |
| 99 | 2026-01-05T16:55 | 2026-01-05T23:55 | mid_rider | +$0.55 | bearish | 50% | loss |
| 100 | 2026-01-05T17:00 | 2026-01-05T20:00 | quick_flip | +$0.42 | bearish | 50% | loss |
| 101 | 2026-01-05T17:05 | 2026-01-06T00:05 | mid_rider | +$0.23 | bearish | 50% | loss |
| 102 | 2026-01-05T17:10 | 2026-01-06T00:50 | mid_rider | +$0.08 | neutral | 0% | neutral |
| 103 | 2026-01-05T17:15 | 2026-01-06T11:55 | bag_holder | +$4.61 | neutral | 0% | neutral |
| 104 | 2026-01-05T17:40 | 2026-01-06T01:15 | mid_rider | +$0.20 | neutral | 33% | neutral |
| 105 | 2026-01-05T17:45 | 2026-01-06T11:55 | bag_holder | +$7.94 | neutral | 33% | neutral |
| 106 | 2026-01-05T18:05 | 2026-01-06T01:15 | mid_rider | +$0.20 | bullish | 67% | win |
| 107 | 2026-01-05T18:10 | 2026-01-06T11:55 | bag_holder | +$9.23 | bullish | 67% | win |
| 108 | 2026-01-05T18:15 | 2026-01-06T11:55 | bag_holder | +$5.86 | bullish | 67% | win |
| 109 | 2026-01-05T18:20 | 2026-01-06T01:25 | mid_rider | +$0.10 | bullish | 67% | win |
| 110 | 2026-01-05T18:25 | 2026-01-06T11:55 | bag_holder | +$6.86 | bullish | 50% | win |
| 111 | 2026-01-05T18:30 | 2026-01-06T11:55 | bag_holder | +$5.49 | bullish | 50% | win |
| 112 | 2026-01-05T18:35 | 2026-01-06T11:55 | bag_holder | +$4.01 | bullish | 50% | win |
| 113 | 2026-01-05T18:40 | 2026-01-06T11:55 | bag_holder | +$4.67 | bullish | 67% | win |
| 114 | 2026-01-05T20:00 | 2026-01-05T23:05 | quick_flip | +$0.06 | bearish | 50% | loss |
| 115 | 2026-01-05T20:30 | 2026-01-06T04:45 | mid_rider | +$0.28 | bullish | 50% | win |
| 116 | 2026-01-06T13:00 | 2026-01-06T13:10 | quick_flip | +$0.89 | neutral | 33% | neutral |
| 117 | 2026-01-06T13:05 | 2026-01-06T13:10 | quick_flip | +$0.42 | neutral | 33% | neutral |
| 118 | 2026-01-06T13:15 | 2026-01-06T13:20 | quick_flip | +$0.86 | bullish | 50% | win |
| 119 | 2026-01-06T13:30 | 2026-01-06T13:35 | quick_flip | +$0.77 | bullish | 50% | win |
| 120 | 2026-01-06T13:50 | 2026-01-06T15:40 | quick_flip | +$0.69 | bullish | 50% | win |
| 121 | 2026-01-06T13:55 | 2026-01-06T15:40 | quick_flip | +$0.69 | neutral | 0% | neutral |
| 122 | 2026-01-06T14:00 | 2026-01-06T15:45 | mid_rider | +$1.40 | neutral | 0% | neutral |
| 123 | 2026-01-06T14:05 | 2026-01-06T15:40 | quick_flip | +$0.64 | neutral | 0% | neutral |
| 124 | 2026-01-06T14:10 | 2026-01-07T00:00 | bag_holder | +$9.61 | bullish | 50% | win |
| 125 | 2026-01-06T14:15 | 2026-01-06T15:45 | mid_rider | +$1.83 | bullish | 50% | win |
| 126 | 2026-01-06T14:20 | 2026-01-06T15:40 | quick_flip | +$0.66 | bullish | 50% | win |
| 127 | 2026-01-06T15:30 | 2026-01-07T00:00 | bag_holder | +$10.04 | bullish | 50% | win |
| 128 | 2026-01-06T15:35 | 2026-01-06T15:40 | quick_flip | +$0.17 | bullish | 50% | win |
| 129 | 2026-01-06T16:05 | 2026-01-06T23:05 | mid_rider | +$0.96 | bullish | 50% | win |
| 130 | 2026-01-06T16:10 | 2026-01-06T16:15 | quick_flip | +$0.65 | neutral | 33% | neutral |
| 131 | 2026-01-06T16:25 | 2026-01-06T23:25 | mid_rider | +$1.18 | bullish | 83% | win |
| 132 | 2026-01-06T16:30 | 2026-01-06T23:30 | mid_rider | +$2.65 | bullish | 83% | win |
| 133 | 2026-01-06T16:35 | 2026-01-06T23:35 | mid_rider | +$2.01 | bullish | 83% | win |
| 134 | 2026-01-06T21:15 | 2026-01-06T23:45 | quick_flip | +$1.19 | bullish | 67% | win |
| 135 | 2026-01-06T21:20 | 2026-01-07T00:00 | bag_holder | +$3.58 | bullish | 67% | win |
| 136 | 2026-01-06T21:25 | 2026-01-06T23:45 | quick_flip | +$0.96 | bullish | 67% | win |
| 137 | 2026-01-06T21:30 | 2026-01-06T23:45 | quick_flip | +$0.69 | bullish | 67% | win |
| 138 | 2026-01-07T01:00 | 2026-04-06T08:50 | bag_holder | +$0.27 | bullish | 67% | win |
| 139 | 2026-01-07T01:05 | 2026-04-06T08:50 | bag_holder | +$0.45 | bullish | 67% | win |
| 140 | 2026-01-07T01:15 | 2026-04-06T08:40 | bag_holder | +$0.26 | bullish | 67% | win |
| 141 | 2026-01-07T01:20 | 2026-04-06T08:30 | bag_holder | +$0.27 | bullish | 67% | win |
| 142 | 2026-01-07T01:25 | 2026-04-06T08:30 | bag_holder | +$0.90 | bearish | 50% | loss |
| 143 | 2026-01-07T03:25 | 2026-04-06T08:30 | bag_holder | +$0.49 | bullish | 83% | win |
| 144 | 2026-04-06T16:35 | 2026-04-07T22:20 | bag_holder | +$9.76 | bearish | 67% | loss |
| 145 | 2026-04-06T16:50 | 2026-04-07T22:20 | bag_holder | +$9.11 | bearish | 67% | loss |
| 146 | 2026-04-06T16:55 | 2026-04-07T22:20 | bag_holder | +$8.65 | bearish | 83% | loss |
| 147 | 2026-04-06T17:00 | 2026-04-07T22:20 | bag_holder | +$3.95 | bearish | 83% | loss |
| 148 | 2026-04-06T17:05 | 2026-04-06T20:05 | quick_flip | +$0.31 | bearish | 83% | loss |
| 149 | 2026-04-06T17:10 | 2026-04-07T22:20 | bag_holder | +$3.48 | bearish | 83% | loss |
| 150 | 2026-04-06T17:20 | 2026-04-07T21:45 | mid_rider | +$0.67 | bearish | 83% | loss |
| 151 | 2026-04-06T17:25 | 2026-04-07T22:20 | bag_holder | +$4.47 | bearish | 83% | loss |
| 152 | 2026-04-06T17:35 | 2026-04-07T21:40 | mid_rider | +$0.04 | bearish | 83% | loss |
| 153 | 2026-04-06T18:10 | 2026-04-07T22:20 | bag_holder | +$3.31 | bearish | 83% | loss |
| 154 | 2026-04-06T18:25 | 2026-04-07T21:40 | mid_rider | +$0.03 | bearish | 67% | loss |
| 155 | 2026-04-06T18:35 | 2026-04-07T22:20 | bag_holder | +$1.54 | bearish | 67% | loss |
| 156 | 2026-04-08T03:45 | 2026-04-08T05:50 | quick_flip | +$1.54 | bullish | 50% | win |
| 157 | 2026-04-08T03:55 | 2026-04-08T05:50 | quick_flip | +$1.65 | bearish | 50% | loss |
| 158 | 2026-04-08T04:00 | 2026-04-08T07:20 | mid_rider | +$1.99 | bearish | 50% | loss |
| 159 | 2026-04-08T14:55 | 2026-04-08T15:25 | quick_flip | +$2.18 | bearish | 50% | loss |
| 160 | 2026-04-08T18:20 | 2026-04-08T20:10 | quick_flip | +$4.18 | neutral | 0% | neutral |
| 161 | 2026-04-08T18:25 | 2026-04-08T20:10 | quick_flip | +$3.76 | neutral | 0% | neutral |
| 162 | 2026-04-08T18:45 | 2026-04-09T20:50 | bag_holder | +$19.29 | neutral | 0% | neutral |
| 163 | 2026-04-08T18:50 | 2026-04-08T20:00 | quick_flip | +$2.16 | neutral | 0% | neutral |
| 164 | 2026-04-08T18:55 | 2026-04-09T20:50 | bag_holder | +$11.58 | bearish | 83% | loss |
| 165 | 2026-04-08T19:00 | 2026-04-08T22:05 | mid_rider | +$3.56 | bearish | 83% | loss |
| 166 | 2026-04-08T23:00 | 2026-04-09T20:50 | bag_holder | +$30.75 | bearish | 67% | loss |
| 167 | 2026-04-08T23:05 | 2026-04-09T20:50 | bag_holder | +$30.75 | bearish | 67% | loss |
| 168 | 2026-04-08T23:25 | 2026-04-09T08:40 | mid_rider | +$0.04 | bearish | 83% | loss |
| 169 | 2026-04-08T23:30 | 2026-04-09T08:40 | mid_rider | +$0.04 | bearish | 83% | loss |
| 170 | 2026-04-08T23:40 | 2026-04-09T08:40 | mid_rider | +$0.29 | bearish | 83% | loss |
| 171 | 2026-04-09T00:00 | 2026-04-09T20:50 | bag_holder | +$26.77 | bearish | 50% | loss |
| 172 | 2026-04-09T00:10 | 2026-04-09T08:40 | mid_rider | +$0.45 | bearish | 50% | loss |
| 173 | 2026-04-09T23:30 | 2026-04-10T00:30 | quick_flip | +$2.77 | neutral | 33% | neutral |
| 174 | 2026-04-09T23:35 | 2026-04-10T00:30 | quick_flip | +$1.89 | neutral | 33% | neutral |
| 175 | 2026-04-09T23:40 | 2026-04-10T01:35 | mid_rider | +$4.21 | neutral | 33% | neutral |
| 176 | 2026-04-09T23:45 | 2026-04-10T00:30 | quick_flip | +$2.68 | neutral | 33% | neutral |
| 177 | 2026-04-09T23:50 | 2026-04-10T01:50 | bag_holder | +$3.68 | neutral | 33% | neutral |
| 178 | 2026-04-09T23:55 | 2026-04-10T01:35 | mid_rider | +$2.63 | neutral | 33% | neutral |
| 179 | 2026-04-10T00:00 | 2026-04-10T00:30 | quick_flip | +$2.24 | neutral | 33% | neutral |
| 180 | 2026-04-10T00:20 | 2026-04-10T01:50 | bag_holder | +$2.75 | bearish | 50% | loss |
| 181 | 2026-04-10T21:20 | 2026-04-10T22:05 | quick_flip | +$1.68 | neutral | 0% | neutral |
| 182 | 2026-04-11T00:40 | 2026-04-11T01:35 | quick_flip | +$1.21 | bearish | 67% | loss |
| 183 | 2026-04-11T00:45 | 2026-04-11T01:30 | quick_flip | +$1.51 | bearish | 67% | loss |
| 184 | 2026-04-11T00:50 | 2026-04-11T02:20 | mid_rider | +$3.48 | bearish | 67% | loss |
| 185 | 2026-04-11T00:55 | 2026-04-11T01:30 | quick_flip | +$1.65 | bearish | 83% | loss |
| 186 | 2026-04-11T01:00 | 2026-04-11T01:35 | quick_flip | +$1.43 | bearish | 83% | loss |
| 187 | 2026-04-11T01:05 | 2026-04-11T02:20 | mid_rider | +$5.85 | bearish | 83% | loss |
| 188 | 2026-04-11T01:15 | 2026-04-11T01:55 | quick_flip | +$1.55 | bearish | 83% | loss |
| 189 | 2026-04-11T01:20 | 2026-04-11T01:55 | quick_flip | +$1.57 | bearish | 83% | loss |
| 190 | 2026-04-11T20:05 | 2026-04-11T21:20 | quick_flip | +$1.15 | bullish | 67% | win |
| 191 | 2026-04-11T20:20 | 2026-04-11T21:20 | quick_flip | +$1.05 | bullish | 50% | win |
| 192 | 2026-04-11T20:25 | 2026-04-13T22:30 | bag_holder | +$1.67 | bearish | 67% | loss |
| 193 | 2026-04-11T20:30 | 2026-04-11T21:20 | quick_flip | +$1.11 | bearish | 67% | loss |
| 194 | 2026-04-11T21:00 | 2026-04-11T21:20 | quick_flip | +$0.70 | bearish | 67% | loss |
| 195 | 2026-04-11T22:10 | 2026-04-11T22:40 | quick_flip | +$0.40 | bearish | 50% | loss |
| 196 | 2026-04-11T23:00 | 2026-04-13T22:30 | bag_holder | +$3.03 | neutral | 0% | neutral |
| 197 | 2026-04-11T23:05 | 2026-04-13T22:30 | bag_holder | +$1.74 | neutral | 0% | neutral |
| 198 | 2026-04-11T23:10 | 2026-04-13T22:30 | bag_holder | +$2.21 | bearish | 50% | loss |
| 199 | 2026-04-11T23:15 | 2026-04-13T22:30 | bag_holder | +$3.03 | bearish | 50% | loss |
| 200 | 2026-04-11T23:20 | 2026-04-13T22:30 | bag_holder | +$2.76 | bearish | 50% | loss |
| ... | | | | | | | |

_Showing 200 of 285 trades. See the run DB for full data._

---
_Generated by CrabTrap Simulator — 2026-05-11T17:47:10.533Z_