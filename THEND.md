# Thend.finance — AI-Native Fund Operating System

## Mission
Build an autonomous investment fund platform that executes research → risk → execution loop end-to-end, operated by 1-2 humans instead of 10 analysts.

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    THEND DESK (Human Supervisor)            │
│  Watchlist │ Research │ Risk Panel │ Execution Console       │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    ORCHESTRATOR LAYER                       │
│  Research Agent │ Risk Agent │ Execution Agent              │
│  5-hour checkpoint monitor                                 │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    DATA & SERVICES LAYER                    │
│  Polygon API │ Yahoo/Finviz (rate limited) │ IBKR (paper)   │
└─────────────────────────────────────────────────────────────┘
```

## Watchlists (79 symbols across 4 groups)

| Watchlist | Symbols | Category | Max Position |
|-----------|---------|----------|--------------|
| Tech | GOOGL, AMZN, AAPL, TEAM, INTC, META, MSFT, NFLX, PLTR, TSLA, UBER, WDAY... (18) | Core | 15% |
| Semiconductors + Memory + Glass | MU, WDC, ASML, AVGO, ADI, TSM, AMAT... (18) | Core | 15% |
| Photonics + Optics | AXTI, OPTX, LITE, COHR, PLAB, LITE, IQE... (9) | Satellite | 5% |
| Energy + Commodities | PPTA, SLV, FCX, ERO, LAC, GLD, ENPH, MP... (12) | Satellite | 5% |

## Dashboard Pages

1. **Dashboard** - Overview and system status
2. **Watchlist** - Comprehensive analysis of all watchlist symbols (NEW)
3. **Net Cash Security** - Debt/Equity, Current Ratio, Quick Ratio
4. **FCF Durability** - Piotroski F-Score, Altman Z-Score, Beneish M-Score
5. **Insider Activity** - Insider buys and sells
6. **Valuation** - PEG, EV/EBIT, EV/EBITDA, P/E
7. **Indicators** - ATR%, 50MA, price momentum

## Research → Risk → Execution Loop

1. **Research**: Analyzes symbols via Polygon API (price, volume, change)
2. **Risk**: Checks position limits (15% core / 5% satellite), trade size (50bps)
3. **Execution**: Places paper trades via IBKR client

## Data Source Issues

| Source | Status | Notes |
|--------|--------|-------|
| Polygon API | ✅ Working | Rate limited to 5 calls/min (free tier) |
| Yahoo Finance | ⚠️ Rate Limited | 429 errors, needs API key or proxy |
| Finviz | ⚠️ Rate Limited | 429 errors, needs alternative |
| IBKR (paper) | ✅ Ready | Paper trading mode |

**Solution**: Using Polygon as primary source with manual refresh button to respect rate limits.

## 5-Hour Checkpoint System

- **Script**: `monitor-loop.sh`
- **Cron**: `0 */5 * * *` (every 5 hours)
- **Checks**: Dashboard status, task queue, auto-restart

## Iterations

| Version | Focus | Status |
|---------|-------|--------|
| v0.1 | Project scaffold | ✅ |
| v0.2 | Data layer | ✅ |
| v0.3 | Risk config + IBKR | ✅ |
| v0.4 | Watchlists | ✅ |
| v0.5 | Research→Risk→Exec loop | ✅ |
| v0.6 | Comprehensive watchlist | ✅ |

## Tech Stack
- Frontend: React + Next.js + Chart.js
- Data: Polygon API (primary), Yahoo/Finviz (secondary, rate limited)
- Broker: Interactive Brokers (paper)
- Caching: Manual refresh only

## Last Updated
2026-03-11 22:45 HKT
