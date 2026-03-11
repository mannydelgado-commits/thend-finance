// Research → Risk → Execution Loop
// Core orchestrator that runs the full fund workflow

import { ibkrClient } from '../SERVICES/brokers/ibkr-client'

interface StockAnalysis {
  symbol: string
  price: number | null
  // Net Cash
  debtEquity: number | null
  currentRatio: number | null
  // Valuation
  peRatio: number | null
  peg: number | null
  // Indicators
  atrPercent: number | null
  sma50: number | null
  percentFrom50MA: number | null
  // Scores
  piotroskiScore: number | null
  altmanZ: number | null
}

interface Thesis {
  symbol: string
  rating: 'strong_buy' | 'buy' | 'hold' | 'sell' | 'strong_sell'
  conviction: number // 1-10
  thesis: string
  risks: string[]
  catalysts: string[]
  targetPrice: number | null
  positionSize: 'core' | 'satellite' | 'none'
  createdAt: string
}

interface RiskCheck {
  allowed: boolean
  reason?: string
  warnings: string[]
}

interface ExecutionResult {
  success: boolean
  orderId?: string
  message: string
}

// Load watchlists
function loadWatchlists() {
  const fs = require('fs')
  const watchlistDir = './watchlists'
  const lists: Record<string, any> = {}
  
  try {
    const files = fs.readdirSync(watchlistDir)
    files.forEach((file: string) => {
      if (file.endsWith('.json')) {
        const name = file.replace('.json', '')
        lists[name] = JSON.parse(fs.readFileSync(`${watchlistDir}/${file}`, 'utf8'))
      }
    })
  } catch (e) {
    console.log('Error loading watchlists:', e)
  }
  
  return lists
}

// Risk limits
const RISK_LIMITS = {
  coreMaxPercent: 0.15,
  satelliteMaxPercent: 0.05,
  tradeMaxBps: 50,
  maxPositions: 20,
  stopLossPercent: 10,
  maxDailyLoss: 50000
}

const PORTFOLIO_VALUE = 1000000

// Research Agent: Analyze a stock
async function researchStock(symbol: string): Promise<Thesis> {
  console.log(`[Research] Analyzing ${symbol}...`)
  
  // Fetch data from Polygon
  const apiKey = process.env.POLYGON_API_KEY || ''
  
  let price = null
  let sma50 = null
  let atrPercent = null
  let percentFrom50MA = null
  
  try {
    // Get price data
    const prevRes = await fetch(`https://api.polygon.io/v2/aggs/ticker/${symbol}/prev?adjusted=true&apiKey=${apiKey}`)
    if (prevRes.ok) {
      const data = await prevRes.json()
      price = data.results?.[0]?.c || null
    }
    
    // Get 50-day data for SMA/ATR
    const fiftyDaysAgo = Math.floor((Date.now() - 50 * 24 * 60 * 60 * 1000) / 1000)
    const now = Math.floor(Date.now() / 1000)
    const histRes = await fetch(`https://api.polygon.io/v2/aggs/ticker/${symbol}/range/1/day/${fiftyDaysAgo}/${now}?adjusted=true&apiKey=${apiKey}`)
    if (histRes.ok) {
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
        const atr = atrSum / trValues.length
        atrPercent = price ? (atr / price) * 100 : null
        percentFrom50MA = sma50 && price ? ((price - sma50) / sma50) * 100 : null
      }
    }
  } catch (e) {
    console.log(`[Research] Error fetching data for ${symbol}:`, e)
  }
  
  // Generate thesis based on available data
  let rating: Thesis['rating'] = 'hold'
  let conviction = 5
  let positionSize: Thesis['positionSize'] = 'none'
  const risks: string[] = []
  const catalysts: string[] = []
  
  // Simple scoring logic
  let score = 0
  
  // Technical position
  if (percentFrom50MA !== null) {
    if (percentFrom50MA > 0 && percentFrom50MA < 10) {
      score += 2
      catalysts.push('Trading above 50MA, bullish trend')
    } else if (percentFrom50MA < -10) {
      score -= 2
      risks.push('Trading below 50MA, bearish trend')
    }
  }
  
  // Volatility check
  if (atrPercent !== null && atrPercent > 5) {
    risks.push('High volatility (ATR > 5%)')
    score -= 1
  } else if (atrPercent !== null && atrPercent < 2) {
    score += 1
    catalysts.push('Low volatility, stable price')
  }
  
  // Determine rating
  if (score >= 3) {
    rating = 'strong_buy'
    conviction = 8 + (score - 3)
    positionSize = 'core'
  } else if (score >= 1) {
    rating = 'buy'
    conviction = 6 + score
    positionSize = 'satellite'
  } else if (score <= -2) {
    rating = 'sell'
    conviction = 6 + Math.abs(score)
  } else if (score <= -3) {
    rating = 'strong_sell'
    conviction = 8 + Math.abs(score)
  }
  
  const thesis: Thesis = {
    symbol,
    rating,
    conviction: Math.min(10, conviction),
    thesis: generateThesisText(rating, score, price, sma50),
    risks,
    catalysts,
    targetPrice: price && sma50 ? price * 1.2 : null,
    positionSize,
    createdAt: new Date().toISOString()
  }
  
  console.log(`[Research] ${symbol} thesis: ${rating} (conviction: ${thesis.conviction})`)
  return thesis
}

// Generate thesis text
function generateThesisText(rating: Thesis['rating'], score: number, price: number | null, sma50: number | null): string {
  const priceStr = price ? `$${price.toFixed(2)}` : 'N/A'
  const smaStr = sma50 ? `$${sma50.toFixed(2)}` : 'N/A'
  
  const texts: Record<Thesis['rating'], string> = {
    strong_buy: `${rating} - Strong technical setup with score ${score}. Price ${priceStr} vs 50MA ${smaStr}. High conviction opportunity.`,
    buy: `${rating} - Positive technicals with score ${score}. Price ${priceStr} vs 50MA ${smaStr}.`,
    hold: `${rating} - Neutral setup with score ${score}. No clear directional bias.`,
    sell: `${rating} - Negative technicals with score ${score}. Price ${priceStr} vs 50MA ${smaStr}.`,
    strong_sell: `${rating} - Weak technical setup with score ${score}. Avoid.`
  }
  
  return texts[rating]
}

// Risk Agent: Check if trade is allowed
function checkRisk(symbol: string, side: 'buy' | 'sell', quantity: number, price: number, currentPositions: any[]): RiskCheck {
  const warnings: string[] = []
  const positionValue = quantity * price
  const positionPercent = positionValue / PORTFOLIO_VALUE
  
  // Check position size limits
  const existingPosition = currentPositions.find(p => p.symbol === symbol)
  const existingValue = existingPosition ? existingPosition.shares * existingPosition.currentPrice : 0
  const totalValue = existingValue + positionValue
  const totalPercent = totalValue / PORTFOLIO_VALUE
  
  // Determine if core or satellite
  const isCore = totalPercent > 0.10
  
  if (isCore && totalPercent > RISK_LIMITS.coreMaxPercent) {
    return { allowed: false, reason: `Core position would exceed ${RISK_LIMITS.coreMaxPercent * 100}% limit`, warnings }
  }
  
  if (!isCore && totalPercent > RISK_LIMITS.satelliteMaxPercent) {
    return { allowed: false, reason: `Satellite position would exceed ${RISK_LIMITS.satelliteMaxPercent * 100}% limit`, warnings }
  }
  
  // Check trade size limit (50 bps)
  const tradeBps = (positionValue / PORTFOLIO_VALUE) * 10000
  if (tradeBps > RISK_LIMITS.tradeMaxBps) {
    warnings.push(`Trade size (${tradeBps.toFixed(0)} bps) exceeds ${RISK_LIMITS.tradeMaxBps} bps limit`)
  }
  
  // Check max positions
  if (currentPositions.length >= RISK_LIMITS.maxPositions && !existingPosition) {
    warnings.push(`Max positions (${RISK_LIMITS.maxPositions}) reached`)
  }
  
  return { allowed: true, warnings }
}

// Execution Agent: Place order
async function executeTrade(symbol: string, side: 'buy' | 'sell', quantity: number): Promise<ExecutionResult> {
  console.log(`[Execution] ${side.toUpperCase()} ${quantity} shares of ${symbol}`)
  
  // Check if IBKR is connected (paper mode)
  if (!ibkrClient.isPaperMode()) {
    return { success: false, message: 'IBKR not connected' }
  }
  
  try {
    const result = await ibkrClient.placeOrder({
      symbol,
      side: side.toUpperCase() as 'BUY' | 'SELL',
      quantity,
      orderType: 'MKT'
    })
    
    return {
      success: result.status === 'filled',
      orderId: result.orderId,
      message: result.message || `Order ${result.status}`
    }
  } catch (e: any) {
    return { success: false, message: e.message }
  }
}

// Main loop: Research → Risk → Execute
export async function runResearchRiskExecutionLoop(symbols: string[], action?: { symbol: string, side: 'buy' | 'sell', quantity: number }) {
  console.log('\n=== Starting Research → Risk → Execution Loop ===\n')
  
  const results: any[] = []
  
  // Step 1: Research - analyze all symbols
  console.log('[Phase 1] Research - Analyzing watchlist...\n')
  const theses: Thesis[] = []
  
  for (const symbol of symbols.slice(0, 10)) { // Limit to 10 for rate limits
    try {
      const thesis = await researchStock(symbol)
      theses.push(thesis)
      results.push({ symbol, thesis })
    } catch (e) {
      console.log(`[Error] Failed to analyze ${symbol}:`, e)
    }
  }
  
  // Step 2: If action provided, run risk check and execute
  if (action) {
    console.log(`\n[Phase 2] Risk Check for ${action.side.toUpperCase()} ${action.symbol}...\n`)
    
    const thesis = theses.find(t => t.symbol === action.symbol)
    const price = thesis?.targetPrice || 100 // fallback
    
    const riskCheck = checkRisk(action.symbol, action.side, action.quantity, price, [])
    
    if (!riskCheck.allowed) {
      console.log(`[Risk] BLOCKED: ${riskCheck.reason}`)
      return { success: false, reason: riskCheck.reason, results }
    }
    
    if (riskCheck.warnings.length > 0) {
      console.log(`[Risk] Warnings: ${riskCheck.warnings.join(', ')}`)
    }
    
    console.log(`\n[Phase 3] Executing ${action.side.toUpperCase()}...\n`)
    const execResult = await executeTrade(action.symbol, action.side, action.quantity)
    
    console.log(`[Execution] Result: ${execResult.message}`)
  }
  
  console.log('\n=== Loop Complete ===\n')
  
  return {
    theses,
    action: action ? { ...action, executed: true } : null,
    timestamp: new Date().toISOString()
  }
}

// Export for use
export { Thesis, RiskCheck, ExecutionResult, RISK_LIMITS }
