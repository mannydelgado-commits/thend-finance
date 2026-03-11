import { useState } from 'react'
import Layout from '@/components/Layout'
import StockSearch from '@/components/StockSearch'

export default function Dashboard() {
  const [selectedSymbol, setSelectedSymbol] = useState('AAPL')

  const handleSearch = (symbol: string) => {
    setSelectedSymbol(symbol)
  }

  return (
    <Layout>
      <div className="page-header">
        <h2>Thend Desk</h2>
        <button className="refresh-btn" onClick={() => window.location.reload()}>
          ↻ Refresh Data
        </button>
      </div>

      <StockSearch onSearch={handleSearch} />

      <div className="metrics-grid">
        <div className="metric-card">
          <div className="metric-label">Current Symbol</div>
          <div className="metric-value">{selectedSymbol}</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Status</div>
          <div className="metric-value" style={{ fontSize: '18px' }}>
            <span className="status-dot green"></span>
            System Active
          </div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Data Source</div>
          <div className="metric-value" style={{ fontSize: '16px' }}>Yahoo + Finviz</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Last Update</div>
          <div className="metric-value" style={{ fontSize: '16px' }}>
            {new Date().toLocaleTimeString()}
          </div>
        </div>
      </div>

      <div className="card">
        <h3>Welcome to Thend Finance</h3>
        <p style={{ color: 'var(--text-secondary)', lineHeight: '1.6' }}>
          This is your AI-native fund operating system. Use the search above to select a stock,
          then navigate through the tabs to analyze:
        </p>
        <ul style={{ color: 'var(--text-secondary)', marginTop: '16px', marginLeft: '20px', lineHeight: '2' }}>
          <li><strong style={{ color: 'var(--text-primary)' }}>Net Cash Security</strong> — Debt/Equity, Current Ratio, Quick Ratio</li>
          <li><strong style={{ color: 'var(--text-primary)' }}>FCF Durability</strong> — Piotroski F-Score, Altman Z-Score, Beneish M-Score</li>
          <li><strong style={{ color: 'var(--text-primary)' }}>Insider Activity</strong> — Insider buys and sells</li>
          <li><strong style={{ color: 'var(--text-primary)' }}>Valuation</strong> — PEG, EV/EBIT, EV/EBITDA, P/E</li>
          <li><strong style={{ color: 'var(--text-primary)' }}>Indicators</strong> — ATR%, 50MA, price momentum</li>
        </ul>
      </div>
    </Layout>
  )
}
