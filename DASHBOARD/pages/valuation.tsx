import { useState, useEffect } from 'react'
import Layout from '@/components/Layout'
import StockSearch from '@/components/StockSearch'

interface ValuationMetrics {
  symbol: string
  price: number | null
  change: number | null
  changePercent: number | null
  peRatio: number | null
  evEbit: number | null
  evEbitda: number | null
  marketCap: number | null
  lastUpdated: string
}

// Fetch from Polygon API with better error handling
async function fetchValuationData(symbol: string): Promise<ValuationMetrics> {
  const apiKey = process.env.NEXT_PUBLIC_POLYGON_API_KEY || ''
  if (!apiKey) throw new Error('Polygon API key not configured')
  
  // Rate limiting: wait before making request
  await new Promise(resolve => setTimeout(resolve, 15000)) // Wait 15 seconds between calls
  
  // Get previous close
  const url = `https://api.polygon.io/v2/aggs/ticker/${symbol}/prev?adjusted=true&apiKey=${apiKey}`
  const res = await fetch(url)
  
  if (res.status === 429) {
    throw new Error('Rate limited - please wait 15 seconds and try again. Polygon free tier allows 5 calls per minute.')
  }
  
  if (!res.ok) throw new Error(`Polygon API error: ${res.status}`)
  const data = await res.json()
  
  const q = data.results?.[0]
  const price = q?.c || null
  
  return {
    symbol,
    price,
    change: q?.c && q?.o ? q.c - q.o : null,
    changePercent: q?.c && q?.o ? ((q.c - q.o) / q.o) * 100 : null,
    peRatio: null, // Not available in Polygon free tier
    evEbit: null,
    evEbitda: null,
    marketCap: q?.v ? q.v * price : null, // Approximate
    lastUpdated: new Date().toISOString()
  }
}

export default function ValuationPage() {
  const [symbol, setSymbol] = useState('AAPL')
  const [data, setData] = useState<ValuationMetrics | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lastRefresh, setLastRefresh] = useState<string>('')
  const [cooldown, setCooldown] = useState<number>(0)

  const handleRefresh = async () => {
    if (cooldown > 0) return
    
    setLoading(true)
    setError(null)
    try {
      const result = await fetchValuationData(symbol)
      setData(result)
      setLastRefresh(new Date().toLocaleTimeString())
      // Set cooldown after successful call
      setCooldown(15)
    } catch (e: any) {
      setError(e.message || 'Failed to fetch data')
    } finally {
      setLoading(false)
    }
  }

  // Countdown timer for rate limiting
  useEffect(() => {
    if (cooldown > 0) {
      const timer = setTimeout(() => setCooldown(cooldown - 1), 1000)
      return () => clearTimeout(timer)
    }
  }, [cooldown])

  // Initial load
  useEffect(() => {
    handleRefresh()
  }, [symbol])

  const getValuationClass = (value: number | null, thresholds: { low: number; high: number }): string => {
    if (value === null) return ''
    return value < thresholds.low ? 'positive' : value > thresholds.high ? 'negative' : 'neutral'
  }

  return (
    <Layout>
      <div className="page-header">
        <h2>General Valuation</h2>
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
          <p style={{ color: 'var(--text-secondary)', fontSize: '12px', marginTop: '8px' }}>
            Note: Polygon free tier allows 5 API calls per minute. Please wait {cooldown || 15} seconds between refreshes.
          </p>
        </div>
      )}

      {lastRefresh && !error && (
        <p style={{ color: 'var(--text-secondary)', fontSize: '12px', marginBottom: '16px' }}>
          Last refreshed: {lastRefresh} | Data source: Polygon API (rate limited - please wait between refreshes)
        </p>
      )}

      {loading ? (
        <div className="card">Loading...</div>
      ) : data ? (
        <>
          <div className="metrics-grid">
            <div className="metric-card">
              <div className="metric-label">Current Price</div>
              <div className="metric-value">${data.price?.toFixed(2) || 'N/A'}</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Change</div>
              <div className={`metric-value ${data.change !== null && data.change >= 0 ? 'positive' : 'negative'}`}>
                {data.change !== null ? (data.change >= 0 ? '+' : '') + data.change.toFixed(2) : 'N/A'}
              </div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Change %</div>
              <div className={`metric-value ${data.changePercent !== null && data.changePercent >= 0 ? 'positive' : 'negative'}`}>
                {data.changePercent !== null ? (data.changePercent >= 0 ? '+' : '') + data.changePercent.toFixed(2) + '%' : 'N/A'}
              </div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Market Cap</div>
              <div className="metric-value" style={{ fontSize: '18px' }}>
                {data.marketCap ? (data.marketCap / 1e9).toFixed(1) + 'B' : 'N/A'}
              </div>
            </div>
          </div>

          <div className="card">
            <h3>Valuation Metrics</h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '16px', fontSize: '13px' }}>
              Note: PE Ratio, EV/EBIT, EV/EBITDA require premium data sources. Showing price data from Polygon API.
            </p>
            <table className="table">
              <thead>
                <tr><th>Metric</th><th>Value</th><th>Status</th></tr>
              </thead>
              <tbody>
                <tr>
                  <td>PEG Ratio</td>
                  <td>N/A</td>
                  <td><span className="status-dot yellow"></span>Requires premium</td>
                </tr>
                <tr>
                  <td>EV/EBIT</td>
                  <td>N/A</td>
                  <td><span className="status-dot yellow"></span>Requires premium</td>
                </tr>
                <tr>
                  <td>EV/EBITDA</td>
                  <td>N/A</td>
                  <td><span className="status-dot yellow"></span>Requires premium</td>
                </tr>
                <tr>
                  <td>P/E Ratio</td>
                  <td>N/A</td>
                  <td><span className="status-dot yellow"></span>Requires premium</td>
                </tr>
              </tbody>
            </table>
          </div>
        </>
      ) : null}
    </Layout>
  )
}
