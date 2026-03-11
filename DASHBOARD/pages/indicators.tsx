import { useState, useEffect } from 'react'
import Layout from '@/components/Layout'
import StockSearch from '@/components/StockSearch'

interface IndicatorMetrics {
  symbol: string
  price: number | null
  atrPercent: number | null
  sma50: number | null
  atrMultiple: number | null
  percentFrom50MA: number | null
  lastUpdated: string
}

async function fetchIndicatorData(symbol: string): Promise<IndicatorMetrics> {
  const apiKey = process.env.NEXT_PUBLIC_POLYGON_API_KEY || ''
  if (!apiKey) throw new Error('Polygon API key not configured')
  
  // Rate limiting
  await new Promise(resolve => setTimeout(resolve, 15000))
  
  const prevUrl = `https://api.polygon.io/v2/aggs/ticker/${symbol}/prev?adjusted=true&apiKey=${apiKey}`
  const prevRes = await fetch(prevUrl)
  
  if (prevRes.status === 429) {
    throw new Error('Rate limited - please wait 15 seconds. Polygon free tier: 5 calls/min.')
  }
  
  if (!prevRes.ok) throw new Error(`Polygon API error: ${prevRes.status}`)
  const prevData = await prevRes.json()
  
  const price = prevData.results?.[0]?.c || null
  
  // Get historical data for SMA/ATR
  const today = new Date()
  const fiftyDaysAgo = new Date(today.getTime() - 60 * 24 * 60 * 60 * 1000)
  const histUrl = `https://api.polygon.io/v2/aggs/ticker/${symbol}/range/1/day/${Math.floor(fiftyDaysAgo.getTime()/1000)}/${Math.floor(today.getTime()/1000)}?adjusted=true&apiKey=${apiKey}`
  const histRes = await fetch(histUrl)
  
  let sma50: number | null = null
  let atr: number | null = null
  
  if (histRes.ok && histRes.status !== 429) {
    const histData = await histRes.json()
    const results = histData.results || []
    
    if (results.length > 0) {
      const recent = results.slice(-50)
      const sum = recent.reduce((acc: number, r: any) => acc + r.c, 0)
      sma50 = sum / recent.length
      
      const trValues = results.map((r: any) => {
        const high = r.h, low = r.l
        const prevClose = results[results.indexOf(r) - 1]?.c || r.o
        return Math.max(high - low, Math.abs(high - prevClose), Math.abs(low - prevClose))
      })
      const atrSum = trValues.reduce((acc: number, v: number) => acc + v, 0)
      atr = atrSum / trValues.length
    }
  }
  
  const atrPercent = atr && price ? (atr / price) * 100 : null
  const percentFrom50MA = sma50 && price ? ((price - sma50) / sma50) * 100 : null
  const atrMultiple = atr && sma50 && price ? (price - sma50) / atr : null

  return {
    symbol,
    price,
    atrPercent,
    sma50,
    atrMultiple,
    percentFrom50MA,
    lastUpdated: new Date().toISOString()
  }
}

export default function IndicatorsPage() {
  const [symbol, setSymbol] = useState('AAPL')
  const [data, setData] = useState<IndicatorMetrics | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lastRefresh, setLastRefresh] = useState<string>('')
  const [cooldown, setCooldown] = useState<number>(0)

  const handleRefresh = async () => {
    if (cooldown > 0) return
    setLoading(true)
    setError(null)
    try {
      const result = await fetchIndicatorData(symbol)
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

  return (
    <Layout>
      <div className="page-header">
        <h2>General Indicators</h2>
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
              <div className="metric-label">Current Price</div>
              <div className="metric-value">${data.price?.toFixed(2) || 'N/A'}</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">ATR %</div>
              <div className="metric-value">{data.atrPercent?.toFixed(2) || 'N/A'}%</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">50-Day SMA</div>
              <div className="metric-value">${data.sma50?.toFixed(2) || 'N/A'}</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">% From 50MA</div>
              <div className={`metric-value ${data.percentFrom50MA !== null && data.percentFrom50MA > 0 ? 'positive' : 'negative'}`}>
                {data.percentFrom50MA?.toFixed(2) || 'N/A'}%
              </div>
            </div>
          </div>

          <div className="card">
            <h3>Technical Analysis</h3>
            <table className="table">
              <thead><tr><th>Indicator</th><th>Value</th><th>Interpretation</th></tr></thead>
              <tbody>
                <tr><td>ATR %</td><td>{data.atrPercent?.toFixed(2) || 'N/A'}%</td><td>{data.atrPercent !== null && data.atrPercent < 2 ? 'Low volatility' : data.atrPercent !== null && data.atrPercent > 4 ? 'High volatility' : 'Moderate'}</td></tr>
                <tr><td>50-Day SMA</td><td>${data.sma50?.toFixed(2) || 'N/A'}</td><td>Key support/resistance</td></tr>
                <tr><td>% From 50MA</td><td>{data.percentFrom50MA?.toFixed(2) || 'N/A'}%</td><td>{data.percentFrom50MA !== null && data.percentFrom50MA > 0 ? 'Bullish' : 'Bearish'}</td></tr>
                <tr><td>ATR Multiple</td><td>{data.atrMultiple?.toFixed(2) || 'N/A'}</td><td>{data.atrMultiple !== null && Math.abs(data.atrMultiple) < 1 ? 'Near support' : 'Away from 50MA'}</td></tr>
              </tbody>
            </table>
          </div>
        </>
      ) : null}
    </Layout>
  )
}
