import { useState, useEffect } from 'react'
import Layout from '@/components/Layout'
import StockSearch from '@/components/StockSearch'

interface NetCashMetrics {
  symbol: string
  price: number | null
  change: number | null
  debtEquity: number | null
  ltDebtEquity: number | null
  currentRatio: number | null
  quickRatio: number | null
  lastUpdated: string
}

async function fetchNetCashData(symbol: string): Promise<NetCashMetrics> {
  const apiKey = process.env.NEXT_PUBLIC_POLYGON_API_KEY || ''
  if (!apiKey) throw new Error('Polygon API key not configured')
  
  // Rate limiting
  await new Promise(resolve => setTimeout(resolve, 15000))
  
  const url = `https://api.polygon.io/v2/aggs/ticker/${symbol}/prev?adjusted=true&apiKey=${apiKey}`
  const res = await fetch(url)
  
  if (res.status === 429) {
    throw new Error('Rate limited - please wait 15 seconds. Polygon free tier: 5 calls/min.')
  }
  
  if (!res.ok) throw new Error(`Polygon API error: ${res.status}`)
  const data = await res.json()
  
  const q = data.results?.[0]
  
  return {
    symbol,
    price: q?.c || null,
    change: q?.c && q?.o ? q.c - q.o : null,
    debtEquity: null,
    ltDebtEquity: null,
    currentRatio: null,
    quickRatio: null,
    lastUpdated: new Date().toISOString()
  }
}

export default function NetCashPage() {
  const [symbol, setSymbol] = useState('AAPL')
  const [data, setData] = useState<NetCashMetrics | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lastRefresh, setLastRefresh] = useState<string>('')
  const [cooldown, setCooldown] = useState<number>(0)

  const handleRefresh = async () => {
    if (cooldown > 0) return
    setLoading(true)
    setError(null)
    try {
      const result = await fetchNetCashData(symbol)
      setData(result)
      setLastRefresh(new Date().toLocaleTimeString())
      setCooldown(15)
    } catch (e: any) {
      setError(e.message || 'Failed to fetch data')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (cooldown > 0) {
      const timer = setTimeout(() => setCooldown(cooldown - 1), 1000)
      return () => clearTimeout(timer)
    }
  }, [cooldown])

  useEffect(() => { handleRefresh() }, [symbol])

  const getMetricClass = (value: number | null): string => {
    if (value === null) return ''
    return 'neutral'
  }

  return (
    <Layout>
      <div className="page-header">
        <h2>Net Cash Security Walls</h2>
        <button 
          className="refresh-btn" 
          onClick={handleRefresh} 
          disabled={loading || cooldown > 0}
          style={{ opacity: cooldown > 0 ? 0.5 : 1 }}
        >
          {cooldown > 0 ? `⟳ Wait ${cooldown}s` : loading ? '⟳ Loading...' : '↻ Refresh'}
        </button>
      </div>

      <StockSearch onSearch={setSymbol} />

      {error && (
        <div className="card" style={{ borderColor: 'var(--warning)', marginBottom: '20px', background: 'rgba(255,165,2,0.1)' }}>
          <p style={{ color: 'var(--warning)' }}>{error}</p>
        </div>
      )}

      {lastRefresh && !error && (
        <p style={{ color: 'var(--text-secondary)', fontSize: '12px', marginBottom: '16px' }}>
          Last refreshed: {lastRefresh} | Rate limit: wait {cooldown || 15}s between calls
        </p>
      )}

      {loading ? (
        <div className="card">Loading...</div>
      ) : data ? (
        <>
          <div className="metrics-grid">
            <div className="metric-card">
              <div className="metric-label">Price</div>
              <div className="metric-value">${data.price?.toFixed(2) || 'N/A'}</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Change</div>
              <div className={`metric-value ${data.change !== null && data.change >= 0 ? 'positive' : 'negative'}`}>
                {data.change !== null ? (data.change >= 0 ? '+' : '') + data.change.toFixed(2) : 'N/A'}
              </div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Debt/Equity</div>
              <div className={`metric-value ${getMetricClass(data.debtEquity)}`}>N/A</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Current Ratio</div>
              <div className={`metric-value ${getMetricClass(data.currentRatio)}`}>N/A</div>
            </div>
          </div>

          <div className="card">
            <h3>Security Wall Analysis</h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '16px' }}>
              Note: Balance sheet metrics (Debt/Equity, Current Ratio, Quick Ratio) require premium data.
            </p>
            <table className="table">
              <thead><tr><th>Metric</th><th>Value</th><th>Status</th></tr></thead>
              <tbody>
                <tr><td>Debt/Equity</td><td>N/A</td><td><span className="status-dot yellow"></span>Requires premium</td></tr>
                <tr><td>LT Debt/Equity</td><td>N/A</td><td><span className="status-dot yellow"></span>Requires premium</td></tr>
                <tr><td>Current Ratio</td><td>N/A</td><td><span className="status-dot yellow"></span>Requires premium</td></tr>
                <tr><td>Quick Ratio</td><td>N/A</td><td><span className="status-dot yellow"></span>Requires premium</td></tr>
              </tbody>
            </table>
          </div>
        </>
      ) : null}
    </Layout>
  )
}
