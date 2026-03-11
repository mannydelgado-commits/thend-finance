import { useState, useEffect } from 'react'
import Layout from '@/components/Layout'
import StockSearch from '@/components/StockSearch'

interface FCFMetrics {
  symbol: string
  piotroskiFScore: number | null
  altmanZScore: number | null
  beneishMScore: number | null
  lastUpdated: string
}

// Placeholder - FCF metrics require more detailed financial data
async function fetchFCFData(symbol: string): Promise<FCFMetrics> {
  // These metrics require detailed financial statements not available in Polygon free tier
  // Would need to integrate with other data sources or manual entry
  return {
    symbol,
    piotroskiFScore: null,
    altmanZScore: null,
    beneishMScore: null,
    lastUpdated: new Date().toISOString()
  }
}

export default function FCFPage() {
  const [symbol, setSymbol] = useState('AAPL')
  const [data, setData] = useState<FCFMetrics | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lastRefresh, setLastRefresh] = useState<string>('')

  const handleRefresh = async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await fetchFCFData(symbol)
      setData(result)
      setLastRefresh(new Date().toLocaleTimeString())
    } catch (e: any) {
      setError(e.message || 'Failed to fetch data')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { handleRefresh() }, [symbol])

  const getPiotroskiClass = (score: number | null): string => {
    if (score === null) return ''
    return score >= 7 ? 'positive' : score >= 4 ? 'neutral' : 'negative'
  }

  const getAltmanClass = (score: number | null): string => {
    if (score === null) return ''
    return score > 2.99 ? 'positive' : score > 1.81 ? 'neutral' : 'negative'
  }

  const getBeneishClass = (score: number | null): string => {
    if (score === null) return ''
    return score < -2.22 ? 'negative' : 'neutral'
  }

  return (
    <Layout>
      <div className="page-header">
        <h2>Free Cash Flow Durability</h2>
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
            <div className="metric-card">
              <div className="metric-label">Piotroski F-Score</div>
              <div className={`metric-value ${getPiotroskiClass(data.piotroskiFScore)}`}>
                {data.piotroskiFScore ?? 'N/A'}/9
              </div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Altman Z-Score</div>
              <div className={`metric-value ${getAltmanClass(data.altmanZScore)}`}>
                {data.altmanZScore?.toFixed(2) || 'N/A'}
              </div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Beneish M-Score</div>
              <div className={`metric-value ${getBeneishClass(data.beneishMScore)}`}>
                {data.beneishMScore?.toFixed(2) || 'N/A'}
              </div>
            </div>
          </div>

          <div className="card">
            <h3>Durability Interpretation</h3>
            <p style={{color:'var(--text-secondary)',marginBottom:16}}>
              Note: FCF metrics require detailed financial statements. Manual entry or paid data source needed.
            </p>
            <table className="table">
              <thead><tr><th>Metric</th><th>Value</th><th>Interpretation</th></tr></thead>
              <tbody>
                <tr><td>Piotroski F-Score</td><td>{data.piotroskiFScore ?? 'N/A'}/9</td><td>{data.piotroskiFScore && data.piotroskiFScore >= 7 ? 'Strong' : data.piotroskiFScore && data.piotroskiFScore >= 4 ? 'Mixed' : 'Weak'}</td></tr>
                <tr><td>Altman Z-Score</td><td>{data.altmanZScore?.toFixed(2) ?? 'N/A'}</td><td>{data.altmanZScore && data.altmanZScore > 2.99 ? 'Safe' : data.altmanZScore && data.altmanZScore > 1.81 ? 'Grey' : 'Distress'}</td></tr>
                <tr><td>Beneish M-Score</td><td>{data.beneishMScore?.toFixed(2) ?? 'N/A'}</td><td>{data.beneishMScore && data.beneishMScore < -2.22 ? 'Manipulated' : 'Unlikely'}</td></tr>
              </tbody>
            </table>
          </div>
        </>
      ) : null}
    </Layout>
  )
}
