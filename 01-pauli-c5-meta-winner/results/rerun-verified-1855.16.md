# Simulation Report: sim-mon-20260101_20260511-1778522430297-47504

| | |
|---|---|
| Run started | 2026-05-11T18:00:30.308Z |
| Run finished | 2026-05-11T18:00:57.284Z |
| Warmup data | 2025-11-25 |
| Test period | 2026-01-01 → 2026-05-11 |
| Box | $0.023025 — $0.026857 |
| Sizing mode | equity |
| DCA Armor | true |
| DCA Anchor | false |
| Volatility grid | false |
| Starting wallet | $1000.00 |
| Final wallet | $1855.16 |

## Simulator Results

| Metric | Value |
|---|---|
| Total trades opened | 421 |
| Closed trades | 421 |
| Still open at end | 0 |
| Total P&L | +$855.16 (+85.52%) |
| Win rate | 99.0% (417W / 4L) |
| Avg win | +$2.19 |
| Avg loss | $14.99 |
| Profit factor | 15.26 |
| Max drawdown | $51.47 |
| Avg hold time | 2891 min |
| Median hold time | 200 min |
| Best trade | +$17.71 |
| Worst trade | $20.18 |
| Total capital deployed | $54183.58 |

### DCA Activity

| Mode | Actions | Deployed |
|---|---:|---:|
| DCA Armor | 680 | $16178.04 |
| DCA Anchor | 0 | $0.00 |

### Exit Reason Breakdown

| Exit Reason | Count | % |
|---|---|---|
| ceiling_tp | 256 | 60.8% |
| time_exit | 120 | 28.5% |
| take_profit | 35 | 8.3% |
| trailing_stop | 6 | 1.4% |
| final_settlement | 4 | 1.0% |

### Position Tier Breakdown

| Tier | Trades | Win Rate | Total P&L |
|---|---|---|---|
| quick_flip | 186 | 100.0% | +$236.85 |
| mid_rider | 130 | 100.0% | +$210.42 |
| bag_holder | 105 | 96.2% | +$407.89 |

## Prediction Engine Results

| Metric | Value |
|---|---|
| Total predictions | 421 |
| Resolved | 421 |
| Wins | 115 |
| Losses | 221 |
| Neutral (unscored) | 85 |
| Accuracy (wins / scored) | 34.2% |
| Aligned with trade outcome | 115 / 336 (34.2%) |

### Accuracy by Predicted Direction

| Direction | Predictions | Wins | Win Rate |
|---|---|---|---|
| bearish | 223 | 3 | 1.3% |
| neutral | 85 | 0 | — |
| bullish | 113 | 112 | 99.1% |

### Accuracy by Confidence Level

| Confidence | Predictions | Wins | Accuracy |
|---|---|---|---|
| 0.0–0.4 | 0 | 0 | — |
| 0.4–0.6 | 139 | 65 | 46.8% |
| 0.6–0.8 | 133 | 33 | 24.8% |
| 0.8–1.0 | 64 | 17 | 26.6% |

## Per-Trade Detail

| # | Entry | Exit | Role | P&L | Pred Dir | Conf | Pred Result |
|---|---|---|---|---|---|---|---|
| 1 | 2026-01-01T00:00 | 2026-01-01T01:15 | quick_flip | +$2.53 | bearish | 50% | loss |
| 2 | 2026-01-01T00:05 | 2026-01-01T01:10 | quick_flip | +$2.70 | bearish | 50% | loss |
| 3 | 2026-01-01T00:10 | 2026-01-01T01:20 | mid_rider | +$4.39 | bearish | 67% | loss |
| 4 | 2026-01-01T00:15 | 2026-01-01T01:15 | quick_flip | +$2.85 | bearish | 67% | loss |
| 5 | 2026-01-01T00:20 | 2026-01-01T01:15 | quick_flip | +$2.63 | bearish | 67% | loss |
| 6 | 2026-01-01T00:25 | 2026-01-01T01:20 | mid_rider | +$3.56 | neutral | 0% | neutral |
| 7 | 2026-01-01T00:30 | 2026-01-01T01:15 | quick_flip | +$2.63 | neutral | 0% | neutral |
| 8 | 2026-01-01T00:35 | 2026-01-01T01:15 | quick_flip | +$2.74 | neutral | 0% | neutral |
| 9 | 2026-01-01T00:40 | 2026-01-01T01:15 | quick_flip | +$0.60 | neutral | 0% | neutral |
| 10 | 2026-01-01T02:05 | 2026-01-01T19:15 | bag_holder | +$6.63 | bullish | 100% | win |
| 11 | 2026-01-01T02:10 | 2026-01-01T19:15 | bag_holder | +$6.63 | bullish | 86% | win |
| 12 | 2026-01-01T02:15 | 2026-01-01T19:15 | bag_holder | +$4.63 | bullish | 86% | win |
| 13 | 2026-01-01T02:20 | 2026-01-01T19:15 | bag_holder | +$4.11 | bullish | 86% | win |
| 14 | 2026-01-01T02:30 | 2026-01-01T19:15 | bag_holder | +$3.68 | neutral | 0% | neutral |
| 15 | 2026-01-01T02:35 | 2026-01-01T15:40 | mid_rider | +$0.83 | neutral | 0% | neutral |
| 16 | 2026-01-01T02:40 | 2026-01-01T15:40 | mid_rider | +$0.92 | bullish | 50% | win |
| 17 | 2026-01-01T02:45 | 2026-01-01T19:15 | bag_holder | +$3.42 | bullish | 50% | win |
| 18 | 2026-01-01T03:20 | 2026-01-01T15:40 | mid_rider | +$0.61 | bullish | 67% | win |
| 19 | 2026-01-01T03:40 | 2026-01-01T19:15 | bag_holder | +$0.87 | bullish | 50% | win |
| 20 | 2026-01-01T16:05 | 2026-01-01T19:15 | bag_holder | +$3.38 | bullish | 83% | win |
| 21 | 2026-01-01T16:30 | 2026-01-01T17:35 | quick_flip | +$2.00 | bullish | 100% | win |
| 22 | 2026-01-01T16:40 | 2026-01-01T17:35 | quick_flip | +$1.87 | bullish | 83% | win |
| 23 | 2026-01-01T20:40 | 2026-01-01T20:45 | quick_flip | +$0.50 | bullish | 50% | win |
| 24 | 2026-01-01T21:10 | 2026-01-01T21:15 | quick_flip | +$0.23 | neutral | 33% | neutral |
| 25 | 2026-01-01T21:15 | 2026-01-01T22:30 | quick_flip | +$0.27 | neutral | 33% | neutral |
| 26 | 2026-01-01T21:55 | 2026-01-01T22:25 | quick_flip | +$0.62 | neutral | 33% | neutral |
| 27 | 2026-01-01T23:20 | 2026-01-01T23:25 | quick_flip | +$0.12 | bullish | 50% | win |
| 28 | 2026-01-01T23:25 | 2026-01-01T23:30 | quick_flip | +$0.50 | neutral | 0% | neutral |
| 29 | 2026-01-02T01:45 | 2026-01-02T02:30 | quick_flip | +$0.78 | bullish | 67% | win |
| 30 | 2026-01-02T01:50 | 2026-01-02T02:30 | quick_flip | +$0.82 | bullish | 67% | win |
| 31 | 2026-01-02T08:00 | 2026-01-02T11:00 | quick_flip | +$0.60 | neutral | 0% | neutral |
| 32 | 2026-01-02T08:30 | 2026-01-02T11:30 | quick_flip | +$1.03 | bullish | 50% | win |
| 33 | 2026-01-02T08:40 | 2026-01-02T16:40 | mid_rider | +$3.36 | neutral | 33% | neutral |
| 34 | 2026-01-02T08:45 | 2026-01-02T11:45 | quick_flip | +$0.53 | neutral | 33% | neutral |
| 35 | 2026-01-02T08:50 | 2026-01-02T23:35 | bag_holder | +$7.27 | neutral | 33% | neutral |
| 36 | 2026-01-02T08:55 | 2026-01-02T16:55 | mid_rider | +$2.99 | bullish | 50% | win |
| 37 | 2026-01-02T09:00 | 2026-01-02T12:00 | quick_flip | +$0.04 | bullish | 50% | win |
| 38 | 2026-01-02T09:35 | 2026-01-02T23:35 | bag_holder | +$6.44 | bullish | 67% | win |
| 39 | 2026-01-02T09:40 | 2026-01-02T12:40 | quick_flip | +$0.48 | bullish | 50% | win |
| 40 | 2026-01-02T10:15 | 2026-01-02T13:15 | quick_flip | +$0.21 | bearish | 67% | loss |
| 41 | 2026-01-02T11:00 | 2026-01-02T14:00 | quick_flip | +$0.27 | bullish | 67% | win |
| 42 | 2026-01-02T11:05 | 2026-01-02T19:05 | mid_rider | +$0.33 | bullish | 67% | win |
| 43 | 2026-01-02T11:45 | 2026-01-02T14:45 | quick_flip | +$2.66 | bullish | 67% | win |
| 44 | 2026-01-02T11:50 | 2026-01-02T19:50 | mid_rider | +$2.91 | bullish | 67% | win |
| 45 | 2026-01-02T12:05 | 2026-01-02T20:05 | mid_rider | +$1.89 | bullish | 67% | win |
| 46 | 2026-01-02T12:40 | 2026-01-02T19:40 | mid_rider | +$1.72 | bullish | 50% | win |
| 47 | 2026-01-02T13:15 | 2026-01-02T16:30 | mid_rider | +$3.92 | bullish | 50% | win |
| 48 | 2026-01-02T21:05 | 2026-01-02T23:05 | mid_rider | +$9.00 | bearish | 50% | loss |
| 49 | 2026-01-02T21:15 | 2026-01-02T22:45 | quick_flip | +$3.40 | bearish | 50% | loss |
| 50 | 2026-01-04T06:30 | 2026-01-04T14:05 | mid_rider | +$0.15 | bearish | 67% | loss |
| 51 | 2026-01-04T06:40 | 2026-01-04T09:40 | quick_flip | +$0.77 | bearish | 67% | loss |
| 52 | 2026-01-04T06:45 | 2026-01-04T13:45 | mid_rider | +$0.36 | bearish | 67% | loss |
| 53 | 2026-01-04T06:50 | 2026-01-04T09:50 | quick_flip | +$0.50 | bearish | 67% | loss |
| 54 | 2026-01-04T06:55 | 2026-01-04T09:55 | quick_flip | +$0.56 | bearish | 67% | loss |
| 55 | 2026-01-04T07:00 | 2026-01-04T14:00 | mid_rider | +$0.68 | bearish | 67% | loss |
| 56 | 2026-01-04T07:05 | 2026-01-04T10:05 | quick_flip | +$0.32 | bearish | 67% | loss |
| 57 | 2026-01-04T07:10 | 2026-01-04T16:20 | bag_holder | +$2.22 | bearish | 67% | loss |
| 58 | 2026-01-04T07:15 | 2026-01-04T16:20 | bag_holder | +$2.04 | bearish | 67% | loss |
| 59 | 2026-01-04T07:20 | 2026-01-04T16:20 | bag_holder | +$2.30 | bearish | 67% | loss |
| 60 | 2026-01-04T07:25 | 2026-01-04T14:25 | mid_rider | +$0.52 | bearish | 67% | loss |
| 61 | 2026-01-04T07:30 | 2026-01-04T16:20 | bag_holder | +$2.19 | bearish | 67% | loss |
| 62 | 2026-01-04T07:35 | 2026-01-04T14:35 | mid_rider | +$0.02 | bearish | 67% | loss |
| 63 | 2026-01-04T07:40 | 2026-01-04T14:40 | mid_rider | +$0.16 | neutral | 0% | neutral |
| 64 | 2026-01-04T07:45 | 2026-01-04T14:05 | quick_flip | +$0.16 | neutral | 0% | neutral |
| 65 | 2026-01-04T07:50 | 2026-01-04T16:20 | bag_holder | +$1.96 | neutral | 0% | neutral |
| 66 | 2026-01-04T07:55 | 2026-01-04T14:05 | quick_flip | +$0.16 | bearish | 67% | loss |
| 67 | 2026-01-04T08:00 | 2026-01-04T14:00 | quick_flip | +$0.20 | bearish | 67% | loss |
| 68 | 2026-01-04T08:05 | 2026-01-04T15:05 | mid_rider | +$0.71 | bearish | 67% | loss |
| 69 | 2026-01-04T08:10 | 2026-01-04T14:00 | quick_flip | +$0.20 | bearish | 67% | loss |
| 70 | 2026-01-04T08:15 | 2026-01-04T14:00 | quick_flip | +$0.09 | bearish | 67% | loss |
| 71 | 2026-01-04T08:20 | 2026-01-04T15:20 | mid_rider | +$0.04 | bearish | 67% | loss |
| 72 | 2026-01-04T09:40 | 2026-01-04T15:55 | mid_rider | +$1.67 | bearish | 50% | loss |
| 73 | 2026-01-04T09:50 | 2026-01-04T15:55 | mid_rider | +$1.76 | bearish | 50% | loss |
| 74 | 2026-01-04T19:05 | 2026-01-04T19:55 | quick_flip | +$0.64 | bullish | 50% | win |
| 75 | 2026-01-04T19:15 | 2026-01-04T19:55 | quick_flip | +$0.48 | neutral | 0% | neutral |
| 76 | 2026-01-04T19:40 | 2026-01-04T20:15 | mid_rider | +$1.12 | neutral | 0% | neutral |
| 77 | 2026-01-04T23:05 | 2026-01-05T00:05 | quick_flip | +$0.39 | bearish | 67% | loss |
| 78 | 2026-01-04T23:10 | 2026-01-05T00:05 | quick_flip | +$0.63 | bearish | 67% | loss |
| 79 | 2026-01-04T23:15 | 2026-01-05T01:00 | mid_rider | +$1.25 | bearish | 67% | loss |
| 80 | 2026-01-04T23:20 | 2026-01-05T00:05 | quick_flip | +$0.52 | bearish | 67% | loss |
| 81 | 2026-01-04T23:25 | 2026-01-05T00:05 | quick_flip | +$0.54 | bearish | 67% | loss |
| 82 | 2026-01-04T23:30 | 2026-01-05T01:00 | mid_rider | +$1.07 | bearish | 67% | loss |
| 83 | 2026-01-04T23:35 | 2026-01-05T00:05 | quick_flip | +$0.36 | bearish | 67% | loss |
| 84 | 2026-01-04T23:45 | 2026-01-05T00:05 | quick_flip | +$0.48 | bearish | 67% | loss |
| 85 | 2026-01-04T23:50 | 2026-01-05T00:05 | quick_flip | +$0.36 | bearish | 67% | loss |
| 86 | 2026-01-04T23:55 | 2026-01-05T00:05 | quick_flip | +$0.45 | bearish | 100% | loss |
| 87 | 2026-01-05T00:00 | 2026-01-05T01:00 | mid_rider | +$0.98 | bearish | 100% | loss |
| 88 | 2026-01-05T00:20 | 2026-01-05T00:50 | quick_flip | +$0.92 | bearish | 67% | loss |
| 89 | 2026-01-05T00:25 | 2026-01-05T00:50 | quick_flip | +$1.01 | bearish | 83% | loss |
| 90 | 2026-01-05T00:30 | 2026-01-05T01:00 | mid_rider | +$1.62 | bearish | 83% | loss |
| 91 | 2026-01-05T00:35 | 2026-01-05T00:50 | quick_flip | +$0.97 | bearish | 83% | loss |
| 92 | 2026-01-05T00:40 | 2026-01-05T00:50 | quick_flip | +$0.74 | bearish | 83% | loss |
| 93 | 2026-01-05T02:20 | 2026-01-05T02:30 | quick_flip | +$0.11 | bullish | 50% | win |
| 94 | 2026-01-05T02:25 | 2026-01-05T02:30 | quick_flip | +$0.49 | bearish | 50% | loss |
| 95 | 2026-01-05T02:35 | 2026-01-05T15:30 | mid_rider | +$1.14 | bearish | 50% | loss |
| 96 | 2026-01-05T02:40 | 2026-01-05T15:30 | mid_rider | +$1.09 | bearish | 50% | loss |
| 97 | 2026-01-05T02:45 | 2026-01-05T15:30 | mid_rider | +$1.09 | bearish | 50% | loss |
| 98 | 2026-01-05T02:50 | 2026-01-05T15:30 | mid_rider | +$1.12 | bearish | 50% | loss |
| 99 | 2026-01-05T02:55 | 2026-01-05T15:30 | mid_rider | +$0.98 | bullish | 57% | win |
| 100 | 2026-01-05T03:00 | 2026-01-05T15:15 | mid_rider | +$0.06 | bullish | 57% | win |
| 101 | 2026-01-05T03:05 | 2026-01-05T12:55 | mid_rider | +$0.01 | bullish | 57% | win |
| 102 | 2026-01-05T03:10 | 2026-01-06T11:55 | bag_holder | +$4.08 | bullish | 57% | win |
| 103 | 2026-01-05T03:40 | 2026-01-05T15:15 | mid_rider | +$0.02 | bearish | 50% | loss |
| 104 | 2026-01-05T16:40 | 2026-01-05T23:45 | mid_rider | +$0.22 | bullish | 50% | win |
| 105 | 2026-01-05T16:45 | 2026-01-05T23:45 | mid_rider | +$0.32 | bullish | 50% | win |
| 106 | 2026-01-05T16:50 | 2026-01-05T23:50 | mid_rider | +$0.35 | bullish | 50% | win |
| 107 | 2026-01-05T16:55 | 2026-01-05T23:55 | mid_rider | +$0.46 | bearish | 50% | loss |
| 108 | 2026-01-05T17:00 | 2026-01-06T00:00 | mid_rider | +$0.34 | bearish | 50% | loss |
| 109 | 2026-01-05T17:05 | 2026-01-05T20:05 | quick_flip | +$0.05 | bearish | 50% | loss |
| 110 | 2026-01-05T17:10 | 2026-01-06T11:55 | bag_holder | +$3.26 | neutral | 0% | neutral |
| 111 | 2026-01-05T17:15 | 2026-01-06T00:55 | mid_rider | +$0.17 | neutral | 0% | neutral |
| 112 | 2026-01-05T17:40 | 2026-01-06T11:55 | bag_holder | +$4.52 | neutral | 33% | neutral |
| 113 | 2026-01-05T17:45 | 2026-01-06T01:15 | mid_rider | +$0.11 | neutral | 33% | neutral |
| 114 | 2026-01-05T18:05 | 2026-01-06T11:55 | bag_holder | +$4.52 | bullish | 67% | win |
| 115 | 2026-01-05T18:10 | 2026-01-06T11:55 | bag_holder | +$7.93 | bullish | 67% | win |
| 116 | 2026-01-05T18:15 | 2026-01-06T01:15 | mid_rider | +$0.19 | bullish | 67% | win |
| 117 | 2026-01-05T18:20 | 2026-01-06T11:55 | bag_holder | +$7.28 | bullish | 67% | win |
| 118 | 2026-01-05T18:25 | 2026-01-06T11:55 | bag_holder | +$5.51 | bullish | 50% | win |
| 119 | 2026-01-05T18:30 | 2026-01-06T11:55 | bag_holder | +$4.17 | bullish | 50% | win |
| 120 | 2026-01-05T18:35 | 2026-01-05T22:50 | quick_flip | +$0.16 | bullish | 50% | win |
| 121 | 2026-01-05T20:30 | 2026-01-06T04:45 | mid_rider | +$0.05 | bullish | 50% | win |
| 122 | 2026-01-06T13:00 | 2026-01-06T13:10 | quick_flip | +$0.85 | neutral | 33% | neutral |
| 123 | 2026-01-06T13:05 | 2026-01-06T13:10 | quick_flip | +$0.40 | neutral | 33% | neutral |
| 124 | 2026-01-06T13:15 | 2026-01-06T13:20 | quick_flip | +$0.82 | bullish | 50% | win |
| 125 | 2026-01-06T13:30 | 2026-01-06T13:35 | quick_flip | +$0.73 | bullish | 50% | win |
| 126 | 2026-01-06T13:50 | 2026-01-06T15:40 | quick_flip | +$0.66 | bullish | 50% | win |
| 127 | 2026-01-06T13:55 | 2026-01-06T15:40 | quick_flip | +$0.66 | neutral | 0% | neutral |
| 128 | 2026-01-06T14:00 | 2026-01-06T15:45 | mid_rider | +$1.32 | neutral | 0% | neutral |
| 129 | 2026-01-06T14:05 | 2026-01-06T15:40 | quick_flip | +$0.60 | neutral | 0% | neutral |
| 130 | 2026-01-06T14:10 | 2026-01-07T00:00 | bag_holder | +$10.32 | bullish | 50% | win |
| 131 | 2026-01-06T14:15 | 2026-01-06T15:45 | mid_rider | +$1.75 | bullish | 50% | win |
| 132 | 2026-01-06T14:20 | 2026-01-06T15:40 | quick_flip | +$0.63 | bullish | 50% | win |
| 133 | 2026-01-06T15:30 | 2026-01-07T00:00 | bag_holder | +$8.45 | bullish | 50% | win |
| 134 | 2026-01-06T15:35 | 2026-01-06T15:40 | quick_flip | +$0.17 | bullish | 50% | win |
| 135 | 2026-01-06T16:05 | 2026-01-06T23:05 | mid_rider | +$1.70 | bullish | 50% | win |
| 136 | 2026-01-06T16:10 | 2026-01-06T16:15 | quick_flip | +$0.63 | neutral | 33% | neutral |
| 137 | 2026-01-06T16:25 | 2026-01-06T23:25 | mid_rider | +$1.95 | bullish | 83% | win |
| 138 | 2026-01-06T16:30 | 2026-01-06T23:30 | mid_rider | +$2.47 | bullish | 83% | win |
| 139 | 2026-01-06T16:35 | 2026-01-06T23:35 | mid_rider | +$1.98 | bullish | 83% | win |
| 140 | 2026-01-06T17:45 | 2026-01-06T20:45 | quick_flip | +$4.27 | bearish | 67% | loss |
| 141 | 2026-01-06T20:40 | 2026-01-07T00:00 | bag_holder | +$5.05 | bearish | 86% | loss |
| 142 | 2026-01-06T20:50 | 2026-01-07T00:00 | bag_holder | +$5.70 | bearish | 86% | loss |
| 143 | 2026-01-06T21:10 | 2026-01-06T23:45 | quick_flip | +$1.79 | bullish | 67% | win |
| 144 | 2026-01-06T21:15 | 2026-01-06T23:45 | quick_flip | +$1.15 | bullish | 67% | win |
| 145 | 2026-01-06T21:20 | 2026-01-06T23:55 | mid_rider | +$1.73 | bullish | 67% | win |
| 146 | 2026-01-06T21:25 | 2026-01-06T23:45 | quick_flip | +$0.44 | bullish | 67% | win |
| 147 | 2026-01-07T01:00 | 2026-04-06T08:40 | bag_holder | +$0.11 | bullish | 67% | win |
| 148 | 2026-01-07T01:05 | 2026-04-06T08:40 | bag_holder | +$0.42 | bullish | 67% | win |
| 149 | 2026-01-07T01:15 | 2026-04-06T08:30 | bag_holder | +$0.98 | bullish | 67% | win |
| 150 | 2026-01-07T01:20 | 2026-04-06T08:30 | bag_holder | +$1.40 | bullish | 67% | win |
| 151 | 2026-01-07T01:25 | 2026-04-05T23:45 | bag_holder | +$0.28 | bearish | 50% | loss |
| 152 | 2026-01-07T01:30 | 2026-04-05T23:35 | bag_holder | +$0.30 | bearish | 50% | loss |
| 153 | 2026-01-07T03:25 | 2026-04-06T00:10 | bag_holder | +$0.10 | bullish | 83% | win |
| 154 | 2026-04-06T16:35 | 2026-04-07T22:20 | bag_holder | +$9.90 | bearish | 67% | loss |
| 155 | 2026-04-06T16:50 | 2026-04-07T22:20 | bag_holder | +$9.38 | bearish | 67% | loss |
| 156 | 2026-04-06T16:55 | 2026-04-07T22:20 | bag_holder | +$9.01 | bearish | 83% | loss |
| 157 | 2026-04-06T17:00 | 2026-04-07T22:20 | bag_holder | +$6.36 | bearish | 83% | loss |
| 158 | 2026-04-06T17:05 | 2026-04-06T20:05 | quick_flip | +$0.30 | bearish | 83% | loss |
| 159 | 2026-04-06T17:10 | 2026-04-07T22:20 | bag_holder | +$5.95 | bearish | 83% | loss |
| 160 | 2026-04-06T17:15 | 2026-04-07T22:20 | bag_holder | +$5.73 | bearish | 83% | loss |
| 161 | 2026-04-06T17:20 | 2026-04-07T22:20 | bag_holder | +$5.72 | bearish | 83% | loss |
| 162 | 2026-04-06T19:20 | 2026-04-07T22:20 | bag_holder | +$5.96 | bearish | 67% | loss |
| 163 | 2026-04-08T03:45 | 2026-04-08T05:50 | quick_flip | +$1.54 | bullish | 50% | win |
| 164 | 2026-04-08T03:55 | 2026-04-08T05:50 | quick_flip | +$1.64 | bearish | 50% | loss |
| 165 | 2026-04-08T04:00 | 2026-04-08T07:20 | mid_rider | +$1.98 | bearish | 50% | loss |
| 166 | 2026-04-08T14:55 | 2026-04-08T15:25 | quick_flip | +$2.18 | bearish | 50% | loss |
| 167 | 2026-04-08T18:20 | 2026-04-08T20:15 | quick_flip | +$4.65 | neutral | 0% | neutral |
| 168 | 2026-04-08T18:25 | 2026-04-08T20:10 | quick_flip | +$3.50 | neutral | 0% | neutral |
| 169 | 2026-04-08T18:45 | 2026-04-09T20:50 | bag_holder | +$9.48 | neutral | 0% | neutral |
| 170 | 2026-04-08T18:50 | 2026-04-08T20:00 | quick_flip | +$2.15 | neutral | 0% | neutral |
| 171 | 2026-04-08T18:55 | 2026-04-09T20:50 | bag_holder | +$8.38 | bearish | 83% | loss |
| 172 | 2026-04-08T19:00 | 2026-04-08T22:05 | mid_rider | +$3.54 | bearish | 83% | loss |
| 173 | 2026-04-08T19:05 | 2026-04-08T20:15 | quick_flip | +$2.04 | bearish | 83% | loss |
| 174 | 2026-04-08T23:00 | 2026-04-09T20:50 | bag_holder | +$10.34 | bearish | 67% | loss |
| 175 | 2026-04-08T23:05 | 2026-04-09T20:50 | bag_holder | +$10.34 | bearish | 67% | loss |
| 176 | 2026-04-08T23:25 | 2026-04-09T20:50 | bag_holder | +$11.63 | bearish | 83% | loss |
| 177 | 2026-04-08T23:30 | 2026-04-09T20:50 | bag_holder | +$11.63 | bearish | 83% | loss |
| 178 | 2026-04-08T23:40 | 2026-04-09T20:50 | bag_holder | +$9.88 | bearish | 83% | loss |
| 179 | 2026-04-09T00:00 | 2026-04-09T20:50 | bag_holder | +$9.56 | bearish | 50% | loss |
| 180 | 2026-04-09T00:10 | 2026-04-09T15:35 | mid_rider | +$0.62 | bearish | 50% | loss |
| 181 | 2026-04-09T18:00 | 2026-04-09T20:00 | quick_flip | +$2.19 | bullish | 50% | win |
| 182 | 2026-04-09T18:10 | 2026-04-09T20:45 | quick_flip | +$2.22 | bullish | 50% | win |
| 183 | 2026-04-09T18:15 | 2026-04-09T20:50 | mid_rider | +$4.17 | bullish | 50% | win |
| 184 | 2026-04-09T18:20 | 2026-04-09T20:45 | quick_flip | +$2.33 | bullish | 50% | win |
| 185 | 2026-04-09T18:55 | 2026-04-09T20:50 | bag_holder | +$4.21 | bullish | 50% | win |
| 186 | 2026-04-09T23:30 | 2026-04-10T00:30 | quick_flip | +$2.37 | neutral | 33% | neutral |
| 187 | 2026-04-09T23:35 | 2026-04-10T00:30 | quick_flip | +$1.93 | neutral | 33% | neutral |
| 188 | 2026-04-09T23:40 | 2026-04-10T01:35 | mid_rider | +$3.60 | neutral | 33% | neutral |
| 189 | 2026-04-09T23:45 | 2026-04-10T00:30 | quick_flip | +$2.36 | neutral | 33% | neutral |
| 190 | 2026-04-09T23:50 | 2026-04-10T01:50 | bag_holder | +$4.19 | neutral | 33% | neutral |
| 191 | 2026-04-09T23:55 | 2026-04-10T01:35 | mid_rider | +$3.29 | neutral | 33% | neutral |
| 192 | 2026-04-10T00:00 | 2026-04-10T00:30 | quick_flip | +$2.29 | neutral | 33% | neutral |
| 193 | 2026-04-10T00:10 | 2026-04-10T01:50 | bag_holder | +$4.03 | bearish | 50% | loss |
| 194 | 2026-04-10T00:20 | 2026-04-10T00:30 | quick_flip | +$1.34 | bearish | 50% | loss |
| 195 | 2026-04-10T21:20 | 2026-04-10T22:05 | quick_flip | +$1.65 | neutral | 0% | neutral |
| 196 | 2026-04-11T00:40 | 2026-04-11T01:35 | quick_flip | +$0.73 | bearish | 67% | loss |
| 197 | 2026-04-11T00:45 | 2026-04-11T01:30 | quick_flip | +$1.34 | bearish | 67% | loss |
| 198 | 2026-04-11T00:50 | 2026-04-11T02:20 | mid_rider | +$2.16 | bearish | 67% | loss |
| 199 | 2026-04-11T00:55 | 2026-04-11T01:35 | quick_flip | +$0.78 | bearish | 83% | loss |
| 200 | 2026-04-11T01:00 | 2026-04-11T01:35 | quick_flip | +$0.67 | bearish | 83% | loss |
| ... | | | | | | | |

_Showing 200 of 421 trades. See the run DB for full data._

---
_Generated by CrabTrap Simulator — 2026-05-11T18:00:57.289Z_