// Research Agent - handles thesis generation and data collection

interface Thesis {
  id: string
  symbol: string
  title: string
  thesis: string
  rating: 'strong_buy' | 'buy' | 'hold' | 'sell' | 'strong_sell'
  keyMetrics: Record<string, number>
  createdAt: string
  updatedAt: string
}

interface ResearchAgent {
  // State
  theses: Map<string, Thesis>
  
  // Methods
  generateThesis(symbol: string, metrics: any): Thesis
  updateThesis(symbol: string, updates: Partial<Thesis>): void
  getThesis(symbol: string): Thesis | null
  getAllTheses(): Thesis[]
  deleteThesis(symbol: string): void
}

export function createResearchAgent(): ResearchAgent {
  const theses = new Map<string, Thesis>()

  return {
    generateThesis(symbol: string, metrics: any): Thesis {
      const id = `thesis_${symbol}_${Date.now()}`
      const now = new Date().toISOString()
      
      // Simple rating logic based on metrics
      let rating: Thesis['rating'] = 'hold'
      const score = calculateScore(metrics)
      
      if (score >= 7) rating = 'strong_buy'
      else if (score >= 5) rating = 'buy'
      else if (score >= 3) rating = 'hold'
      else if (score >= 1) rating = 'sell'
      else rating = 'strong_sell'

      const thesis: Thesis = {
        id,
        symbol,
        title: `${symbol} Investment Thesis`,
        thesis: generateThesisText(symbol, metrics, rating),
        rating,
        keyMetrics: extractKeyMetrics(metrics),
        createdAt: now,
        updatedAt: now,
      }

      theses.set(symbol, thesis)
      return thesis
    },

    updateThesis(symbol: string, updates: Partial<Thesis>): void {
      const existing = theses.get(symbol)
      if (existing) {
        theses.set(symbol, {
          ...existing,
          ...updates,
          updatedAt: new Date().toISOString(),
        })
      }
    },

    getThesis(symbol: string): Thesis | null {
      return theses.get(symbol) || null
    },

    getAllTheses(): Thesis[] {
      return Array.from(theses.values())
    },

    deleteThesis(symbol: string): void {
      theses.delete(symbol)
    },
  }
}

function calculateScore(metrics: any): number {
  let score = 5 // Base score

  // Debt metrics (lower is better)
  if (metrics.debtEquity && metrics.debtEquity < 0.5) score += 1
  else if (metrics.debtEquity && metrics.debtEquity > 1.5) score -= 1

  // Profitability
  if (metrics.piotroskiFScore && metrics.piotroskiFScore >= 7) score += 1
  else if (metrics.piotroskiFScore && metrics.piotroskiFScore < 4) score -= 1

  // Valuation
  if (metrics.peRatio && metrics.peRatio < 15) score += 1
  else if (metrics.peRatio && metrics.peRatio > 30) score -= 1

  if (metrics.peg && metrics.peg < 1) score += 1
  else if (metrics.peg && metrics.peg > 2) score -= 1

  return Math.max(0, Math.min(10, score))
}

function generateThesisText(symbol: string, metrics: any, rating: Thesis['rating']): string {
  const ratingText = {
    strong_buy: 'strong buy',
    buy: 'buy',
    hold: 'hold',
    sell: 'sell',
    strong_sell: 'strong sell',
  }

  return `${symbol} presents a ${ratingText[rating]} opportunity based on current metrics. ` +
    `Key factors include: ${metrics.debtEquity ? `Debt/Equity of ${metrics.debtEquity.toFixed(2)}` : ''}, ` +
    `${metrics.piotroskiFScore ? `Piotroski F-Score of ${metrics.piotroskiFScore}/9` : ''}, ` +
    `and valuation metrics suggesting ${rating === 'strong_buy' || rating === 'buy' ? 'undervaluation' : 'overvaluation'}.`
}

function extractKeyMetrics(metrics: any): Record<string, number> {
  return {
    debtEquity: metrics.debtEquity,
    currentRatio: metrics.currentRatio,
    peRatio: metrics.peRatio,
    piotroskiFScore: metrics.piotroskiFScore,
    altmanZScore: metrics.altmanZScore,
  }
}
