import { useState, useEffect, useCallback } from 'react'
import Layout from '@/components/Layout'

const POLYGON_API_KEY = typeof window !== 'undefined' ? (process.env.NEXT_PUBLIC_POLYGON_API_KEY || '') : ''

interface StockData {
  symbol: string
  price: number | null
  change: number | null
  changePercent: number | null
  volume: number | null
  vwap: number | null
  lastUpdated: string
}

// Watchlist data (embedded for now - could be loaded from API)
const WATCHLISTS = {
  'Tech': {
    symbols: ['GOOGL', 'AMZN', 'AAPL', 'TEAM', 'DUOL', 'INTC', 'META', 'MSFT', 'NAVN', 'NFLX', 'OPEN', 'PLTR', 'SPGI', 'CRM', 'NOW', 'TSLA', 'UBER', 'WDAY'],
    category: 'core'
  },
  'Semiconductors + Memory + Glass': {
    symbols: ['MU', 'WDC', 'ASML', 'AVGO', 'ADI', 'TSM', 'AMAT', 'GLW', 'INTC', 'NVDA', 'AMD', 'QCOM', 'TXN', 'MRVL', 'AMAT', 'LRCX', 'KLAC', 'SNPS'],
    category: 'core'
  },
  'Photonics + Optics': {
    symbols: ['AXTI', 'OPTX', 'LITE', 'COHR', 'PLAB', 'LPTH', 'IQE', 'SOI', 'FNSR'],
    category: 'satellite'
  },
  'Energy + Commodities': {
    symbols: ['PPTA', 'SLV', 'FCX', 'ERO', 'LAC', 'GLD', 'ENPH', 'MP', 'UUUU', 'ABAT', 'GPH', 'BLOOM'],
    category: 'satellite'
  }
}

async function fetchStockData(symbol: string): Promise<StockData> {
  const url = `https://api.polygon.io/v2/aggs/ticker/${symbol}/prev?adjusted=true&apiKey=${POLYGON_API_KEY}`
  const res = await fetch(url)
  
  if (!res.ok) {
    throw new Error(`Failed to fetch ${symbol}`)
  }
  
  const data = await res.json()
  const q = data.results?.[0]
  
  return {
    symbol,
    price: q?.c || null,
    change: q?.c && q?.o ? q.c - q.o : null,
    changePercent: q?.c && q?.o ? ((q.c - q.o) / q.o) * 100 : null,
    volume: q?.v || null,
    vwap: q?.vw || null,
    lastUpdated: new Date().toISOString()
  }
}

export default function WatchlistPage() {
  const [selectedList, setSelectedList] = useState<string>('Tech')
  const [stockData, setStockData] = useState<StockData[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lastRefresh, setLastRefresh] = useState<string>('')
  const [progress, setProgress] = useState<{current: number, total: number}>({current: 0, total: 0})

  const loadWatchlist = useCallback(async () => {
    const symbols = WATCHLISTS[selectedList as keyof typeof WATCHLISTS]?.symbols || []
    if (symbols.length === 0) return
    
    setLoading(true)
    setError(null)
    setStockData([])
    setProgress({ current: 0, total: symbols.length })
    
    const results: StockData[] = []
    
    // Rate limit: 5 calls per minute for free tier
    // Process in batches with delay
    for (let i = 0; i < symbols.length; i++) {
      setProgress({ current: i + 1, total: symbols.length })
      
      try {
        const data = await fetchStockData(symbols[i])
        results.push(data)
        setStockData([...results])
      } catch (e: any) {
        results.push({
          symbol: symbols[i],
          price: null,
          change: null,
          changePercent: null,
          volume: null,
          vwap: null,
          lastUpdated: new Date().toISOString()
        })
      }
      
      // Rate limiting: wait after every 5 requests
      if ((i + 1) % 5 === 0 && i < symbols.length - 1) {
        await new Promise(r => setTimeout(r, 60000)) // Wait 1 minute
      } else {
        await new Promise(r => setTimeout(r, 200)) // Small delay
      }
    }
    
    setLoading(false)
    setLastRefresh(new Date().toLocaleTimeString())
  }, [selectedList])

  useEffect(() => {
    loadWatchlist()
  }, [loadWatchlist])

  const formatNumber = (n: number | null, decimals = 2): string => {
    if (n === null) return 'N/A'
    return n.toFixed(decimals)
  }

  const formatVolume = (n: number | null): string => {
    if (n === null) return 'N/A'
    if (n >= 1e9) return (n / 1e9).toFixed(1) + 'B'
    if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M'
    return n.toLocaleString()
  }

  return (
    <Layout>
      <div className="page-header">
        <h2>Watchlist Analysis</h2>
        <button className="refresh-btn" onClick={loadWatchlist} disabled={loading}>
          {loading ? `⟳ Loading ${progress.current}/${progress.total}...` : '↻ Refresh'}
        </button>
      </div>

      {/* Watchlist Selector */}
      <div className="tabs" style={{ marginBottom: '24px' }}>
        {Object.keys(WATCHLISTS).map(list => (
          <button
            key={list}
            className={`tab ${selectedList === list ? 'active' : ''}`}
            onClick={() => setSelectedList(list)}
          >
            {list}
          </button>
        ))}
      </div>

      {error && (
        <div className="card" style={{ borderColor: 'var(--danger)', marginBottom: '20px' }}>
          <p style={{ color: 'var(--danger)' }}>Error: {error}</p>
        </div>
      )}

      {lastRefresh && (
        <p style={{ color: 'var(--text-secondary)', fontSize: '12px', marginBottom: '16px' }}>
          Last refreshed: {lastRefresh} | Data source: Polygon API (manual refresh only)
        </p>
      )}

      {loading && (
        <div className="card" style={{ marginBottom: '20px' }}>
          <p>Loading {selectedList}... ({progress.current}/{progress.total})</p>
          <div style={{ 
            width: '100%', 
            height: '4px', 
            background: 'var(--bg-secondary)', 
            marginTop: '10px',
            borderRadius: '2px' 
          }}>
            <div style={{ 
              width: `${(progress.current / progress.total) * 100}%`, 
              height: '100%', 
              background: 'var(--accent)',
              borderRadius: '2px',
              transition: 'width 0.3s'
            }} />
          </div>
        </div>
      )}

      <div className="card">
        <h3>{selectedList} ({stockData.length} symbols)</h3>
        <table className="table">
          <thead>
            <tr>
              <th>Symbol</th>
              <th>Price</th>
              <th>Change</th>
              <th>Change %</th>
              <th>Volume</th>
              <th>VWAP</th>
            </tr>
          </thead>
          <tbody>
            {stockData.map(stock => (
              <tr key={stock.symbol}>
                <td style={{ fontWeight: '600' }}>{stock.symbol}</td>
                <td>${formatNumber(stock.price)}</td>
                <td style={{ 
                  color: stock.change !== null && stock.change >= 0 ? 'var(--success)' : 'var(--danger)' 
                }}>
                  {stock.change !== null ? (stock.change >= 0 ? '+' : '') + formatNumber(stock.change) : 'N/A'}
                </td>
                <td style={{ 
                  color: stock.changePercent !== null && stock.changePercent >= 0 ? 'var(--success)' : 'var(--danger)' 
                }}>
                  {stock.changePercent !== null ? (stock.changePercent >= 0 ? '+' : '') + formatNumber(stock.changePercent) + '%' : 'N/A'}
                </td>
                <td>{formatVolume(stock.volume)}</td>
                <td>${formatNumber(stock.vwap)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card" style={{ marginTop: '20px' }}>
        <h3>Category Info</h3>
        <p style={{ color: 'var(--text-secondary)' }}>
          <strong>Category:</strong> {WATCHLISTS[selectedList as keyof typeof WATCHLISTS]?.category} | {' '}
          <strong>Max Position:</strong> {WATCHLISTS[selectedList as keyof typeof WATCHLISTS]?.category === 'core' ? '15%' : '5%'}
        </p>
      </div>
    </Layout>
  )
}
