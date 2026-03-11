import { useState, useEffect } from 'react'

interface StockSearchProps {
  onSearch: (symbol: string) => void
}

export default function StockSearch({ onSearch }: StockSearchProps) {
  const [symbol, setSymbol] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (symbol.trim()) {
      onSearch(symbol.trim().toUpperCase())
    }
  }

  return (
    <div className="search-container">
      <form onSubmit={handleSubmit}>
        <input
          type="text"
          className="search-input"
          placeholder="Enter stock symbol (e.g., AAPL, TSLA, MSFT)..."
          value={symbol}
          onChange={(e) => setSymbol(e.target.value)}
        />
      </form>
    </div>
  )
}
