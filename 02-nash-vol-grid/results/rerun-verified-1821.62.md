# Simulation Report: sim-mon-20260101_20260511-1778521618149-34468

| | |
|---|---|
| Run started | 2026-05-11T17:46:58.159Z |
| Run finished | 2026-05-11T17:47:07.139Z |
| Warmup data | 2025-11-25 |
| Test period | 2026-01-01 → 2026-05-11 |
| Box | $0.023025 — $0.026857 |
| Sizing mode | equity |
| DCA Armor | true |
| DCA Anchor | false |
| Volatility grid | true |
| Vol grid shifts | 909 |
| Vol grid final box | $0.03328 — $0.03639 |
| Starting wallet | $1000.00 |
| Final wallet | $1821.62 |

## Simulator Results

| Metric | Value |
|---|---|
| Total trades opened | 228 |
| Closed trades | 228 |
| Still open at end | 0 |
| Total P&L | +$821.62 (+82.16%) |
| Win rate | 97.8% (223W / 5L) |
| Avg win | +$4.06 |
| Avg loss | $16.83 |
| Profit factor | 10.76 |
| Max drawdown | $75.27 |
| Avg hold time | 3295 min |
| Median hold time | 195 min |
| Best trade | +$34.50 |
| Worst trade | $22.00 |
| Total capital deployed | $40885.42 |

### DCA Activity

| Mode | Actions | Deployed |
|---|---:|---:|
| DCA Armor | 490 | $11844.36 |
| DCA Anchor | 0 | $0.00 |

### Exit Reason Breakdown

| Exit Reason | Count | % |
|---|---|---|
| ceiling_tp | 144 | 63.2% |
| time_exit | 47 | 20.6% |
| take_profit | 24 | 10.5% |
| trailing_stop | 8 | 3.5% |
| final_settlement | 5 | 2.2% |

### Position Tier Breakdown

| Tier | Trades | Win Rate | Total P&L |
|---|---|---|---|
| quick_flip | 109 | 100.0% | +$228.64 |
| mid_rider | 59 | 100.0% | +$160.60 |
| bag_holder | 60 | 91.7% | +$432.38 |

## Prediction Engine Results

| Metric | Value |
|---|---|
| Total predictions | 228 |
| Resolved | 228 |
| Wins | 73 |
| Losses | 101 |
| Neutral (unscored) | 54 |
| Accuracy (wins / scored) | 42.0% |
| Aligned with trade outcome | 73 / 174 (42.0%) |

### Accuracy by Predicted Direction

| Direction | Predictions | Wins | Win Rate |
|---|---|---|---|
| bearish | 104 | 4 | 3.8% |
| neutral | 54 | 0 | — |
| bullish | 70 | 69 | 98.6% |

### Accuracy by Confidence Level

| Confidence | Predictions | Wins | Accuracy |
|---|---|---|---|
| 0.0–0.4 | 0 | 0 | — |
| 0.4–0.6 | 80 | 42 | 52.5% |
| 0.6–0.8 | 67 | 21 | 31.3% |
| 0.8–1.0 | 27 | 10 | 37.0% |

## Per-Trade Detail

| # | Entry | Exit | Role | P&L | Pred Dir | Conf | Pred Result |
|---|---|---|---|---|---|---|---|
| 1 | 2026-01-01T00:00 | 2026-01-01T01:15 | quick_flip | +$2.50 | bearish | 50% | loss |
| 2 | 2026-01-01T00:05 | 2026-01-01T01:10 | quick_flip | +$1.88 | bearish | 50% | loss |
| 3 | 2026-01-01T00:10 | 2026-01-01T01:20 | mid_rider | +$3.04 | bearish | 67% | loss |
| 4 | 2026-01-01T00:15 | 2026-01-01T01:15 | quick_flip | +$2.10 | bearish | 67% | loss |
| 5 | 2026-01-01T00:20 | 2026-01-01T01:15 | quick_flip | +$2.04 | bearish | 67% | loss |
| 6 | 2026-01-01T00:25 | 2026-01-01T01:20 | mid_rider | +$2.78 | neutral | 0% | neutral |
| 7 | 2026-01-01T00:30 | 2026-01-01T01:15 | quick_flip | +$2.30 | neutral | 0% | neutral |
| 8 | 2026-01-01T00:35 | 2026-01-01T01:15 | quick_flip | +$2.35 | neutral | 0% | neutral |
| 9 | 2026-01-01T00:40 | 2026-01-01T01:15 | quick_flip | +$2.33 | neutral | 0% | neutral |
| 10 | 2026-01-01T00:55 | 2026-01-01T01:15 | quick_flip | +$1.77 | neutral | 0% | neutral |
| 11 | 2026-01-01T02:05 | 2026-01-01T19:15 | bag_holder | +$3.16 | bullish | 100% | win |
| 12 | 2026-01-01T02:10 | 2026-01-01T19:15 | bag_holder | +$3.16 | bullish | 86% | win |
| 13 | 2026-01-01T02:15 | 2026-01-01T15:35 | mid_rider | +$0.19 | bullish | 86% | win |
| 14 | 2026-01-01T02:20 | 2026-01-01T15:35 | mid_rider | +$0.50 | bullish | 86% | win |
| 15 | 2026-01-01T02:25 | 2026-01-01T15:35 | mid_rider | +$0.30 | neutral | 0% | neutral |
| 16 | 2026-01-01T02:30 | 2026-01-01T15:35 | mid_rider | +$0.07 | neutral | 0% | neutral |
| 17 | 2026-01-01T02:35 | 2026-01-01T19:15 | bag_holder | +$2.75 | neutral | 0% | neutral |
| 18 | 2026-01-01T02:40 | 2026-01-01T19:15 | bag_holder | +$2.32 | bullish | 50% | win |
| 19 | 2026-01-01T02:45 | 2026-01-01T19:15 | bag_holder | +$2.54 | bullish | 50% | win |
| 20 | 2026-01-01T03:20 | 2026-01-01T19:15 | bag_holder | +$5.71 | bullish | 67% | win |
| 21 | 2026-01-01T03:40 | 2026-01-01T15:40 | mid_rider | +$0.74 | bullish | 50% | win |
| 22 | 2026-01-01T03:45 | 2026-01-01T19:15 | bag_holder | +$5.41 | bullish | 50% | win |
| 23 | 2026-01-01T03:50 | 2026-01-01T19:15 | bag_holder | +$5.53 | bullish | 50% | win |
| 24 | 2026-01-01T03:55 | 2026-01-01T15:40 | mid_rider | +$0.44 | bearish | 50% | loss |
| 25 | 2026-01-01T16:35 | 2026-01-01T17:35 | quick_flip | +$2.06 | bullish | 100% | win |
| 26 | 2026-01-01T16:45 | 2026-01-01T17:35 | quick_flip | +$1.67 | bullish | 83% | win |
| 27 | 2026-01-01T20:40 | 2026-01-01T20:45 | quick_flip | +$0.60 | bullish | 50% | win |
| 28 | 2026-01-01T21:10 | 2026-01-01T21:15 | quick_flip | +$0.25 | neutral | 33% | neutral |
| 29 | 2026-01-01T21:15 | 2026-01-01T22:30 | quick_flip | +$0.29 | neutral | 33% | neutral |
| 30 | 2026-01-01T21:55 | 2026-01-01T22:25 | quick_flip | +$0.57 | neutral | 33% | neutral |
| 31 | 2026-01-01T23:20 | 2026-01-01T23:25 | quick_flip | +$0.12 | bullish | 50% | win |
| 32 | 2026-01-01T23:25 | 2026-01-01T23:30 | quick_flip | +$0.53 | neutral | 0% | neutral |
| 33 | 2026-01-02T01:45 | 2026-01-02T02:30 | quick_flip | +$0.63 | bullish | 67% | win |
| 34 | 2026-01-02T01:50 | 2026-01-02T02:30 | quick_flip | +$0.79 | bullish | 67% | win |
| 35 | 2026-01-02T08:30 | 2026-01-02T11:45 | quick_flip | +$0.46 | bullish | 50% | win |
| 36 | 2026-01-02T08:40 | 2026-01-02T11:55 | quick_flip | +$0.12 | neutral | 33% | neutral |
| 37 | 2026-01-02T08:45 | 2026-01-02T17:25 | mid_rider | +$2.68 | neutral | 33% | neutral |
| 38 | 2026-01-02T08:50 | 2026-01-02T12:05 | quick_flip | +$0.36 | neutral | 33% | neutral |
| 39 | 2026-01-02T08:55 | 2026-01-02T23:35 | bag_holder | +$14.09 | bullish | 50% | win |
| 40 | 2026-01-02T09:05 | 2026-01-02T17:45 | mid_rider | +$2.86 | bullish | 50% | win |
| 41 | 2026-01-02T10:15 | 2026-01-02T18:55 | mid_rider | +$1.49 | bearish | 67% | loss |
| 42 | 2026-01-02T10:40 | 2026-01-02T23:35 | bag_holder | +$5.91 | bullish | 83% | win |
| 43 | 2026-01-02T10:50 | 2026-01-02T19:30 | mid_rider | +$1.18 | bullish | 83% | win |
| 44 | 2026-01-02T11:45 | 2026-01-02T15:00 | quick_flip | +$1.60 | bullish | 67% | win |
| 45 | 2026-01-02T11:50 | 2026-01-02T15:05 | quick_flip | +$1.61 | bullish | 67% | win |
| 46 | 2026-01-02T12:05 | 2026-01-02T15:20 | quick_flip | +$0.91 | bullish | 67% | win |
| 47 | 2026-01-02T12:40 | 2026-01-02T15:55 | quick_flip | +$1.26 | bullish | 50% | win |
| 48 | 2026-01-02T21:05 | 2026-01-02T23:15 | mid_rider | +$10.71 | bearish | 50% | loss |
| 49 | 2026-01-02T21:15 | 2026-01-02T23:00 | quick_flip | +$3.90 | bearish | 50% | loss |
| 50 | 2026-01-03T06:45 | 2026-01-03T10:00 | quick_flip | +$1.79 | bearish | 67% | loss |
| 51 | 2026-01-04T06:30 | 2026-01-04T09:45 | quick_flip | +$1.74 | bearish | 67% | loss |
| 52 | 2026-01-04T06:40 | 2026-01-04T09:55 | quick_flip | +$1.78 | bearish | 67% | loss |
| 53 | 2026-01-04T06:45 | 2026-01-04T13:45 | mid_rider | +$0.86 | bearish | 67% | loss |
| 54 | 2026-01-04T06:50 | 2026-01-04T10:05 | quick_flip | +$1.17 | bearish | 67% | loss |
| 55 | 2026-01-04T07:00 | 2026-01-04T10:15 | quick_flip | +$0.89 | bearish | 67% | loss |
| 56 | 2026-01-04T07:05 | 2026-01-04T14:05 | mid_rider | +$1.67 | bearish | 67% | loss |
| 57 | 2026-01-04T07:10 | 2026-01-04T14:10 | mid_rider | +$1.27 | bearish | 67% | loss |
| 58 | 2026-01-04T07:15 | 2026-01-04T16:20 | bag_holder | +$3.90 | bearish | 67% | loss |
| 59 | 2026-01-04T07:20 | 2026-01-04T14:20 | mid_rider | +$0.57 | bearish | 67% | loss |
| 60 | 2026-01-04T09:45 | 2026-01-04T15:55 | mid_rider | +$3.32 | bearish | 50% | loss |
| 61 | 2026-01-04T09:50 | 2026-01-04T15:55 | mid_rider | +$4.21 | bearish | 50% | loss |
| 62 | 2026-01-04T09:55 | 2026-01-04T13:50 | quick_flip | +$0.06 | bearish | 67% | loss |
| 63 | 2026-01-04T10:00 | 2026-01-04T15:55 | mid_rider | +$1.98 | bearish | 67% | loss |
| 64 | 2026-01-04T10:05 | 2026-01-04T15:55 | mid_rider | +$4.23 | bearish | 67% | loss |
| 65 | 2026-01-04T10:15 | 2026-01-04T15:55 | mid_rider | +$4.17 | bearish | 83% | loss |
| 66 | 2026-01-04T19:05 | 2026-01-04T19:55 | quick_flip | +$1.57 | bullish | 50% | win |
| 67 | 2026-01-04T19:15 | 2026-01-04T19:55 | quick_flip | +$1.09 | neutral | 0% | neutral |
| 68 | 2026-01-04T19:40 | 2026-01-04T20:15 | mid_rider | +$2.55 | neutral | 0% | neutral |
| 69 | 2026-01-04T23:05 | 2026-01-05T00:05 | quick_flip | +$0.58 | bearish | 67% | loss |
| 70 | 2026-01-04T23:10 | 2026-01-05T00:05 | quick_flip | +$1.07 | bearish | 67% | loss |
| 71 | 2026-01-04T23:15 | 2026-01-05T01:00 | mid_rider | +$3.02 | bearish | 67% | loss |
| 72 | 2026-01-04T23:20 | 2026-01-05T00:05 | quick_flip | +$0.76 | bearish | 67% | loss |
| 73 | 2026-01-04T23:25 | 2026-01-05T00:05 | quick_flip | +$0.79 | bearish | 67% | loss |
| 74 | 2026-01-04T23:30 | 2026-01-05T01:00 | mid_rider | +$3.33 | bearish | 67% | loss |
| 75 | 2026-01-04T23:35 | 2026-01-05T00:05 | quick_flip | +$0.52 | bearish | 67% | loss |
| 76 | 2026-01-04T23:45 | 2026-01-05T00:05 | quick_flip | +$0.71 | bearish | 67% | loss |
| 77 | 2026-01-04T23:50 | 2026-01-05T00:05 | quick_flip | +$0.52 | bearish | 67% | loss |
| 78 | 2026-01-04T23:55 | 2026-01-05T00:05 | quick_flip | +$0.65 | bearish | 100% | loss |
| 79 | 2026-01-05T00:00 | 2026-01-05T01:00 | mid_rider | +$3.49 | bearish | 100% | loss |
| 80 | 2026-01-05T00:20 | 2026-01-05T00:50 | quick_flip | +$2.17 | bearish | 67% | loss |
| 81 | 2026-01-05T00:25 | 2026-01-05T00:50 | quick_flip | +$2.15 | bearish | 83% | loss |
| 82 | 2026-01-05T00:40 | 2026-01-05T01:00 | mid_rider | +$1.89 | bearish | 83% | loss |
| 83 | 2026-01-05T02:20 | 2026-01-05T02:30 | quick_flip | +$0.26 | bullish | 50% | win |
| 84 | 2026-01-05T02:25 | 2026-01-05T02:30 | quick_flip | +$1.20 | bearish | 50% | loss |
| 85 | 2026-01-05T02:35 | 2026-01-05T12:55 | mid_rider | +$0.37 | bearish | 50% | loss |
| 86 | 2026-01-05T02:40 | 2026-01-05T12:55 | mid_rider | +$0.66 | bearish | 50% | loss |
| 87 | 2026-01-05T02:45 | 2026-01-05T12:50 | mid_rider | +$0.03 | bearish | 50% | loss |
| 88 | 2026-01-05T02:50 | 2026-01-05T12:55 | mid_rider | +$0.52 | bearish | 50% | loss |
| 89 | 2026-01-05T16:40 | 2026-01-06T01:15 | mid_rider | +$1.17 | bullish | 50% | win |
| 90 | 2026-01-05T16:45 | 2026-01-06T00:55 | mid_rider | +$0.00 | bullish | 50% | win |
| 91 | 2026-01-05T16:50 | 2026-01-06T00:55 | mid_rider | +$0.10 | bullish | 50% | win |
| 92 | 2026-01-05T17:00 | 2026-01-06T00:55 | mid_rider | +$0.02 | bearish | 50% | loss |
| 93 | 2026-01-05T17:10 | 2026-01-06T01:10 | mid_rider | +$0.02 | neutral | 0% | neutral |
| 94 | 2026-01-05T17:15 | 2026-01-06T01:15 | mid_rider | +$0.60 | neutral | 0% | neutral |
| 95 | 2026-01-05T17:40 | 2026-01-06T01:15 | mid_rider | +$0.39 | neutral | 33% | neutral |
| 96 | 2026-01-06T01:45 | 2026-01-06T05:00 | quick_flip | +$4.32 | neutral | 0% | neutral |
| 97 | 2026-01-06T01:50 | 2026-01-06T04:55 | quick_flip | +$2.89 | neutral | 0% | neutral |
| 98 | 2026-01-06T01:55 | 2026-01-06T08:25 | mid_rider | +$1.06 | bearish | 67% | loss |
| 99 | 2026-01-06T03:35 | 2026-01-06T06:35 | quick_flip | +$1.99 | bearish | 67% | loss |
| 100 | 2026-01-06T03:50 | 2026-01-06T07:05 | quick_flip | +$1.96 | bearish | 50% | loss |
| 101 | 2026-01-06T03:55 | 2026-01-06T10:55 | mid_rider | +$5.11 | bullish | 50% | win |
| 102 | 2026-01-06T05:35 | 2026-01-06T07:20 | quick_flip | +$2.28 | neutral | 33% | neutral |
| 103 | 2026-01-06T05:45 | 2026-01-06T11:30 | mid_rider | +$9.65 | neutral | 33% | neutral |
| 104 | 2026-01-06T05:50 | 2026-01-06T06:55 | quick_flip | +$1.34 | neutral | 33% | neutral |
| 105 | 2026-01-06T07:35 | 2026-01-06T10:35 | quick_flip | +$5.87 | bullish | 83% | win |
| 106 | 2026-01-06T07:45 | 2026-01-06T10:45 | quick_flip | +$6.72 | bullish | 67% | win |
| 107 | 2026-01-06T08:00 | 2026-01-06T11:30 | mid_rider | +$7.17 | bearish | 50% | loss |
| 108 | 2026-01-06T08:05 | 2026-01-06T10:10 | quick_flip | +$3.12 | bearish | 50% | loss |
| 109 | 2026-01-06T08:10 | 2026-01-06T10:10 | quick_flip | +$0.64 | bearish | 50% | loss |
| 110 | 2026-01-06T08:25 | 2026-01-06T10:10 | quick_flip | +$3.27 | bearish | 50% | loss |
| 111 | 2026-01-06T08:30 | 2026-01-06T10:10 | quick_flip | +$0.62 | bearish | 50% | loss |
| 112 | 2026-01-06T13:00 | 2026-01-06T13:20 | quick_flip | +$3.10 | neutral | 33% | neutral |
| 113 | 2026-01-06T13:05 | 2026-01-06T13:20 | quick_flip | +$2.20 | neutral | 33% | neutral |
| 114 | 2026-01-06T13:10 | 2026-01-06T15:45 | mid_rider | +$4.37 | bullish | 50% | win |
| 115 | 2026-01-06T13:15 | 2026-01-06T13:20 | quick_flip | +$1.60 | bullish | 50% | win |
| 116 | 2026-01-06T13:30 | 2026-01-06T13:35 | quick_flip | +$1.43 | bullish | 50% | win |
| 117 | 2026-01-06T13:50 | 2026-01-06T15:45 | quick_flip | +$3.82 | bullish | 50% | win |
| 118 | 2026-01-06T13:55 | 2026-01-06T15:45 | mid_rider | +$3.55 | neutral | 0% | neutral |
| 119 | 2026-01-06T14:15 | 2026-01-06T15:45 | quick_flip | +$2.78 | bullish | 50% | win |
| 120 | 2026-01-06T14:20 | 2026-01-07T00:00 | bag_holder | +$15.57 | bullish | 50% | win |
| 121 | 2026-01-06T15:30 | 2026-01-06T15:45 | mid_rider | +$1.94 | bullish | 50% | win |
| 122 | 2026-01-06T15:35 | 2026-01-06T15:45 | quick_flip | +$0.12 | bullish | 50% | win |
| 123 | 2026-01-06T16:05 | 2026-01-06T16:15 | quick_flip | +$1.17 | bullish | 50% | win |
| 124 | 2026-01-06T16:10 | 2026-01-07T00:00 | bag_holder | +$12.49 | neutral | 33% | neutral |
| 125 | 2026-01-06T16:25 | 2026-01-07T00:00 | bag_holder | +$15.56 | bullish | 83% | win |
| 126 | 2026-01-06T21:25 | 2026-01-06T23:45 | quick_flip | +$1.68 | bullish | 67% | win |
| 127 | 2026-01-06T21:30 | 2026-01-07T00:00 | bag_holder | +$5.16 | bullish | 67% | win |
| 128 | 2026-01-07T01:00 | 2026-04-06T08:40 | bag_holder | +$0.23 | bullish | 67% | win |
| 129 | 2026-01-07T01:05 | 2026-04-06T08:40 | bag_holder | +$0.52 | bullish | 67% | win |
| 130 | 2026-01-07T01:15 | 2026-04-06T08:30 | bag_holder | +$1.74 | bullish | 67% | win |
| 131 | 2026-01-07T01:20 | 2026-04-06T08:30 | bag_holder | +$1.92 | bullish | 67% | win |
| 132 | 2026-04-06T16:35 | 2026-04-07T22:25 | bag_holder | +$18.97 | bearish | 67% | loss |
| 133 | 2026-04-06T16:50 | 2026-04-07T22:25 | bag_holder | +$18.62 | bearish | 67% | loss |
| 134 | 2026-04-06T16:55 | 2026-04-07T22:25 | bag_holder | +$18.37 | bearish | 83% | loss |
| 135 | 2026-04-06T17:00 | 2026-04-07T22:25 | bag_holder | +$15.64 | bearish | 83% | loss |
| 136 | 2026-04-08T03:45 | 2026-04-08T05:50 | quick_flip | +$3.92 | bullish | 50% | win |
| 137 | 2026-04-08T03:55 | 2026-04-08T05:50 | quick_flip | +$3.65 | bearish | 50% | loss |
| 138 | 2026-04-08T04:00 | 2026-04-08T07:20 | mid_rider | +$4.41 | bearish | 50% | loss |
| 139 | 2026-04-08T14:55 | 2026-04-08T15:25 | quick_flip | +$5.57 | bearish | 50% | loss |
| 140 | 2026-04-08T18:20 | 2026-04-08T20:20 | quick_flip | +$4.39 | neutral | 0% | neutral |
| 141 | 2026-04-08T18:25 | 2026-04-08T20:15 | quick_flip | +$6.04 | neutral | 0% | neutral |
| 142 | 2026-04-08T18:45 | 2026-04-09T20:50 | bag_holder | +$18.00 | neutral | 0% | neutral |
| 143 | 2026-04-08T19:00 | 2026-04-08T20:15 | quick_flip | +$5.63 | bearish | 83% | loss |
| 144 | 2026-04-08T23:00 | 2026-04-09T20:50 | bag_holder | +$15.92 | bearish | 67% | loss |
| 145 | 2026-04-08T23:05 | 2026-04-09T20:50 | bag_holder | +$12.40 | bearish | 67% | loss |
| 146 | 2026-04-08T23:25 | 2026-04-09T20:50 | bag_holder | +$17.16 | bearish | 83% | loss |
| 147 | 2026-04-08T23:30 | 2026-04-09T20:50 | bag_holder | +$17.16 | bearish | 83% | loss |
| 148 | 2026-04-08T23:35 | 2026-04-09T20:50 | bag_holder | +$17.93 | bearish | 83% | loss |
| 149 | 2026-04-08T23:50 | 2026-04-09T20:50 | bag_holder | +$14.79 | bearish | 83% | loss |
| 150 | 2026-04-09T23:30 | 2026-04-10T00:55 | quick_flip | +$4.75 | neutral | 33% | neutral |
| 151 | 2026-04-09T23:40 | 2026-04-10T00:55 | quick_flip | +$5.54 | neutral | 33% | neutral |
| 152 | 2026-04-09T23:45 | 2026-04-10T01:35 | mid_rider | +$8.51 | neutral | 33% | neutral |
| 153 | 2026-04-09T23:50 | 2026-04-10T00:55 | quick_flip | +$4.00 | neutral | 33% | neutral |
| 154 | 2026-04-10T00:00 | 2026-04-10T02:30 | bag_holder | +$8.75 | neutral | 33% | neutral |
| 155 | 2026-04-10T00:20 | 2026-04-10T01:35 | mid_rider | +$4.77 | bearish | 50% | loss |
| 156 | 2026-04-10T21:20 | 2026-04-10T22:05 | quick_flip | +$4.22 | neutral | 0% | neutral |
| 157 | 2026-04-11T00:40 | 2026-04-11T01:35 | quick_flip | +$1.98 | bearish | 67% | loss |
| 158 | 2026-04-11T00:45 | 2026-04-11T01:35 | quick_flip | +$1.90 | bearish | 67% | loss |
| 159 | 2026-04-11T00:50 | 2026-04-11T04:00 | mid_rider | +$5.28 | bearish | 67% | loss |
| 160 | 2026-04-11T00:55 | 2026-04-11T01:35 | quick_flip | +$1.69 | bearish | 83% | loss |
| 161 | 2026-04-11T01:00 | 2026-04-11T01:55 | quick_flip | +$4.45 | bearish | 83% | loss |
| 162 | 2026-04-11T01:05 | 2026-04-11T04:05 | mid_rider | +$7.18 | bearish | 83% | loss |
| 163 | 2026-04-11T01:15 | 2026-04-11T01:55 | quick_flip | +$3.04 | bearish | 83% | loss |
| 164 | 2026-04-11T01:20 | 2026-04-11T01:55 | quick_flip | +$3.08 | bearish | 83% | loss |
| 165 | 2026-04-11T20:20 | 2026-04-11T21:05 | quick_flip | +$2.20 | bullish | 50% | win |
| 166 | 2026-04-11T20:25 | 2026-04-11T21:05 | quick_flip | +$2.29 | bearish | 67% | loss |
| 167 | 2026-04-11T20:30 | 2026-04-13T22:30 | bag_holder | +$1.91 | bearish | 67% | loss |
| 168 | 2026-04-11T22:10 | 2026-04-11T22:40 | quick_flip | +$0.90 | bearish | 50% | loss |
| 169 | 2026-04-11T23:00 | 2026-04-13T22:30 | bag_holder | +$1.31 | neutral | 0% | neutral |
| 170 | 2026-04-11T23:05 | 2026-04-13T22:30 | bag_holder | +$1.65 | neutral | 0% | neutral |
| 171 | 2026-04-11T23:10 | 2026-04-13T22:30 | bag_holder | +$1.49 | bearish | 50% | loss |
| 172 | 2026-04-11T23:15 | 2026-04-13T22:30 | bag_holder | +$1.31 | bearish | 50% | loss |
| 173 | 2026-04-11T23:20 | 2026-04-13T22:30 | bag_holder | +$1.38 | bearish | 50% | loss |
| 174 | 2026-04-11T23:30 | 2026-04-13T22:30 | bag_holder | +$1.38 | bearish | 50% | loss |
| 175 | 2026-04-12T01:00 | 2026-04-13T22:30 | bag_holder | +$0.98 | neutral | 33% | neutral |
| 176 | 2026-04-14T00:30 | 2026-04-14T02:00 | quick_flip | +$9.12 | bullish | 50% | win |
| 177 | 2026-04-14T00:35 | 2026-04-14T02:00 | quick_flip | +$7.39 | bullish | 50% | win |
| 178 | 2026-04-14T00:40 | 2026-04-14T03:30 | mid_rider | +$5.82 | bullish | 50% | win |
| 179 | 2026-04-14T00:45 | 2026-04-14T02:00 | quick_flip | +$4.06 | bullish | 50% | win |
| 180 | 2026-04-14T14:40 | 2026-04-16T02:30 | bag_holder | +$34.50 | neutral | 33% | neutral |
| 181 | 2026-04-14T14:45 | 2026-04-16T02:30 | bag_holder | +$17.44 | neutral | 33% | neutral |
| 182 | 2026-04-14T15:00 | 2026-04-16T02:30 | bag_holder | +$18.18 | bearish | 50% | loss |
| 183 | 2026-04-14T15:25 | 2026-04-15T01:05 | mid_rider | +$0.24 | bearish | 67% | loss |
| 184 | 2026-04-14T16:15 | 2026-04-15T01:50 | mid_rider | +$0.39 | neutral | 0% | neutral |
| 185 | 2026-04-14T16:25 | 2026-04-15T01:50 | mid_rider | +$0.42 | neutral | 33% | neutral |
| 186 | 2026-04-14T16:35 | 2026-04-15T01:40 | mid_rider | +$0.44 | neutral | 33% | neutral |
| 187 | 2026-04-14T16:40 | 2026-04-16T02:30 | bag_holder | +$28.50 | bearish | 50% | loss |
| 188 | 2026-04-16T07:45 | 2026-04-16T07:55 | quick_flip | +$1.32 | bullish | 50% | win |
| 189 | 2026-04-16T08:35 | 2026-04-16T13:05 | mid_rider | +$5.33 | neutral | 0% | neutral |
| 190 | 2026-04-16T13:35 | 2026-04-17T15:35 | bag_holder | +$16.00 | bullish | 67% | win |
| 191 | 2026-04-16T13:45 | 2026-04-17T15:35 | bag_holder | +$16.25 | bullish | 50% | win |
| 192 | 2026-04-16T13:50 | 2026-04-17T15:35 | bag_holder | +$14.30 | bullish | 50% | win |
| 193 | 2026-04-16T13:55 | 2026-04-17T15:35 | bag_holder | +$10.47 | bearish | 67% | loss |
| 194 | 2026-04-16T15:05 | 2026-04-17T15:35 | bag_holder | +$11.20 | bearish | 50% | loss |
| 195 | 2026-04-16T15:10 | 2026-04-17T15:35 | bag_holder | +$11.23 | neutral | 33% | neutral |
| 196 | 2026-04-16T15:15 | 2026-04-17T15:35 | bag_holder | +$11.23 | neutral | 33% | neutral |
| 197 | 2026-04-16T15:20 | 2026-04-17T15:35 | bag_holder | +$10.93 | neutral | 33% | neutral |
| 198 | 2026-04-17T17:00 | 2026-05-10T10:20 | bag_holder | +$1.38 | bullish | 50% | win |
| 199 | 2026-04-17T17:05 | 2026-05-10T10:20 | bag_holder | +$1.38 | bullish | 50% | win |
| 200 | 2026-04-17T17:20 | 2026-05-10T10:05 | bag_holder | +$0.54 | neutral | 0% | neutral |
| ... | | | | | | | |

_Showing 200 of 228 trades. See the run DB for full data._

---
_Generated by CrabTrap Simulator — 2026-05-11T17:47:07.144Z_