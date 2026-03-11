import { useState, useEffect } from 'react'
import Layout from '@/components/Layout'
import StockSearch from '@/components/StockSearch'

interface InsiderTrade {
  insider: string
  date: string
  type: 'BUY' | 'SELL'
  shares: number
  price: number
  totalValue: number
}

interface InsiderData {
  symbol: string
  trades: InsiderTrade[]
  lastUpdated: string
}

// Placeholder - insider data requires paid Polygon subscription or other source
async function fetchInsiderData(symbol: string): Promise<InsiderData> {
  // Insider data not available in Polygon free tier
  return {
    symbol,
    trades: [],
    lastUpdated: new Date().toISOString()
  }
}

export default function InsiderPage() {
  const [symbol, setSymbol] = useState('AAPL')
  const [data, setData] = useState<InsiderData | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lastRefresh, setLastRefresh] = useState<string>('')

  const handleRefresh = async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await fetchInsiderData(symbol)
      setData(result)
      setLastRefresh(new Date().toLocaleTimeString())
    } catch (e: any) {
      setError(e.message || 'Failed to fetch data')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { handleRefresh() }, [symbol])

  const totalBuys = data?.trades.filter(t => t.type === 'BUY').reduce((sum, t) => sum + t.totalValue, 0) || 0
  const totalSells = data?.trades.filter(t => t.type === 'SELL').reduce((sum, t) => sum + t.totalValue, 0) || 0

  return (
    <Layout>
      <div className="page-header">
        <h2>Insider Buying & Selling</h2>
        <button className="refresh-btn" onClick={handleRefresh} disabled={loading}>
          {loading ? '⟳ Loading...' : '↻ Refresh'}
        </button>
      </div>

      <StockSearch onSearch={setSymbol} />

      {error && <div className="card" style={{borderColor:'var(--danger)',marginBottom:20}}><p style={{color:'var(--danger)'}}>Error: {error}</p></div>}

      {lastRefresh && <p style={{color:'var(--text-secondary)',fontSize:12,marginBottom:16}}>Last refreshed: {lastRefresh}</p>}

      {loading ? <div className="card">Loading...</div> : data ? (
        <>
          <div className="metrics-grid">
            <div className="metric-card"><div className="metric-label">Total Insider Buys</div><div className="metric-value positive">${(totalBuys/1000000).toFixed(2)}M</div></div>
            <div className="metric-card"><div className="metric-label">Total Insider Sells</div><div className="metric-value negative">${(totalSells/1000000).toFixed(2)}M</div></div>
            <div className="metric-card"><div className="metric-label">Net Insider Flow</div><div className={`metric-value ${totalBuys-totalSells>=0?'positive':'negative'}`}>${((totalBuys-totalSells)/1000000).toFixed(2)}M</div></div>
            <div className="metric-card"><div className="metric-label">Transactions</div><div className="metric-value">{data.trades.length}</div></div>
          </div>

          <div className="card">
            <h3>Insider Transactions</h3>
            <p style={{color:'var(--text-secondary)',marginBottom:16}}>
              Note: Insider data requires paid data source. Manual entry or alternative provider needed.
            </p>
            <p style={{color:'var(--text-secondary)'}}>No insider data available for {symbol}</p>
          </div>
        </>
      ) : null}
    </Layout>
  )
}
