// Comprehensive scraper for Yahoo Finance and Finviz
// Handles rate limiting and provides fallback

import axios from 'axios'
import * as cheerio from 'cheerio'

const USER_AGENT = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'

// Rate limiting - delay between requests
const REQUEST_DELAY = 2000 // 2 seconds between requests
let lastRequestTime = 0

async function rateLimit() {
  const now = Date.now()
  const elapsed = now - lastRequestTime
  if (elapsed < REQUEST_DELAY) {
    await new Promise(resolve => setTimeout(resolve, REQUEST_DELAY - elapsed))
  }
  lastRequestTime = Date.now()
}

export interface StockData {
  symbol: string
  // Price data
  price: number | null
  change: number | null
  changePercent: number | null
  // Valuation
  peRatio: number | null
  pegRatio: number | null
  marketCap: number | null
  // Balance sheet
  debtEquity: number | null
  currentRatio: number | null
  // Technical
  sma50: number | null
  sma200: number | null
  atr: number | null
  // Insider
  insiderOwn: number | null
  // Additional
  dividend: number | null
  beta: number | null
  // Source
  sources: string[]
  lastUpdated: string
  error?: string
}

// Scrape Yahoo Finance
async function scrapeYahoo(symbol: string): Promise<Partial<StockData>> {
  await rateLimit()
  
  try {
    const url = `https://finance.yahoo.com/quote/${symbol}`
    const { data } = await axios.get(url, {
      headers: { 'User-Agent': USER_AGENT },
      timeout: 15000,
      validateStatus: () => true
    })
    
    if (data.includes('symbol lookup') || data.includes('Not Found')) {
      return { error: 'Symbol not found on Yahoo' }
    }
    
    const $ = cheerio.load(data)
    const result: Partial<StockData> = { sources: ['Yahoo'] }
    
    // Price
    const priceText = $('fin-streamer[data-field="regularMarketPrice"]').first().attr('value')
    if (priceText) result.price = parseFloat(priceText)
    
    // Change
    const changeText = $('fin-streamer[data-field="regularMarketChange"]').first().attr('value')
    if (changeText) result.change = parseFloat(changeText)
    
    const changePercentText = $('fin-streamer[data-field="regularMarketChangePercent"]').first().attr('value')
    if (changePercentText) result.changePercent = parseFloat(changePercentText.replace(/[()%]/g, ''))
    
    // PE Ratio
    const peElem = $('td:contains("PE Ratio (TTM)")').next('td')
    if (peElem.length) {
      const peText = peElem.text().replace(/,/g, '')
      result.peRatio = parseFloat(peText) || null
    }
    
    // Market Cap
    const capElem = $('td:contains("Market Cap")').next('td')
    if (capElem.length) {
      const capText = capElem.text()
      result.marketCap = parseMarketCap(capText)
    }
    
    // Beta
    const betaElem = $('td:contains("Beta (5Y Monthly)")').next('td')
    if (betaElem.length) {
      result.beta = parseFloat(betaElem.text()) || null
    }
    
    // Dividend
    const divElem = $('td:contains("Dividend Yield")').next('td')
    if (divElem.length) {
      const divText = divElem.text().replace(/[%
]/g, '')
      result.dividend = parseFloat(divText) / 100 || null
    }
    
    return result
  } catch (e: any) {
    return { error: `Yahoo error: ${e.message}` }
  }
}

// Scrape Finviz
async function scrapeFinviz(symbol: string): Promise<Partial<StockData>> {
  await rateLimit()
  
  try {
    const url = `https://finviz.com/quote.ashx?t=${symbol}`
    const { data } = await axios.get(url, {
      headers: { 'User-Agent': USER_AGENT },
      timeout: 15000,
      validateStatus: () => true
    })
    
    if (data.includes('Not found') || data.includes('Symbol not found')) {
      return { error: 'Symbol not found on Finviz' }
    }
    
    const $ = cheerio.load(data)
    const result: Partial<StockData> = { sources: ['Finviz'] }
    
    // Parse all table rows
    $('table.screener-table tr').each((_, row) => {
      const cells = $(row).find('td')
      if (cells.length < 2) return
      
      const label = $(cells[0]).text().trim()
      const value = $(cells[1]).text().trim()
      
      switch (label) {
        case 'P/E':
          result.peRatio = parseFloat(value) || null
          break
        case 'PEG':
          result.pegRatio = parseFloat(value) || null
          break
        case 'Debt/Equity':
          result.debtEquity = parseFloat(value) || null
          break
        case 'Current Ratio':
          result.currentRatio = parseFloat(value) || null
          break
        case 'Insider Ownership':
          result.insiderOwn = parseFloat(value.replace('%', '')) / 100 || null
          break
        case 'Beta':
          result.beta = parseFloat(value) || null
          break
        case 'Dividend %':
          result.dividend = parseFloat(value.replace('%', '')) / 100 || null
          break
      }
    })
    
    return result
  } catch (e: any) {
    return { error: `Finviz error: ${e.message}` }
  }
}

// Helper: Parse market cap
function parseMarketCap(text: string): number | null {
  if (!text || text === 'N/A') return null
  
  let multiplier = 1
  if (text.includes('T')) {
    multiplier = 1e12
  } else if (text.includes('B')) {
    multiplier = 1e9
  } else if (text.includes('M')) {
    multiplier = 1e6
  } else if (text.includes('K')) {
    multiplier = 1e3
  }
  
  const num = parseFloat(text.replace(/[^0-9.]/g, ''))
  return num * multiplier || null
}

// Main: Scrape both sources
export async function scrapeStock(symbol: string): Promise<StockData> {
  const base: StockData = {
    symbol,
    price: null,
    change: null,
    changePercent: null,
    peRatio: null,
    pegRatio: null,
    marketCap: null,
    debtEquity: null,
    currentRatio: null,
    sma50: null,
    sma200: null,
    atr: null,
    insiderOwn: null,
    dividend: null,
    beta: null,
    sources: [],
    lastUpdated: new Date().toISOString()
  }
  
  // Try Yahoo first
  const yahooData = await scrapeYahoo(symbol)
  if (yahooData.error) {
    console.log(`[${symbol}] Yahoo: ${yahooData.error}`)
  } else {
    Object.assign(base, yahooData)
  }
  
  // Then Finviz
  const finvizData = await scrapeFinviz(symbol)
  if (finvizData.error) {
    console.log(`[${symbol}] Finviz: ${finvizData.error}`)
  } else {
    // Merge, prefer non-null values
    Object.keys(finvizData).forEach(key => {
      const k = key as keyof StockData
      if (finvizData[k] !== null && finvizData[k] !== undefined && base[k] === null) {
        base[k] = finvizData[k]
      }
    })
    if (finvizData.sources) base.sources = [...base.sources, ...finvizData.sources]
  }
  
  base.lastUpdated = new Date().toISOString()
  return base
}

// Batch scrape with progress
export async function scrapeBatch(symbols: string[], onProgress?: (current: number, total: number, symbol: string) => void): Promise<StockData[]> {
  const results: StockData[] = []
  
  for (let i = 0; i < symbols.length; i++) {
    const symbol = symbols[i]
    
    if (onProgress) {
      onProgress(i + 1, symbols.length, symbol)
    }
    
    try {
      const data = await scrapeStock(symbol)
      results.push(data)
    } catch (e: any) {
      console.log(`[${symbol}] Error: ${e.message}`)
      results.push({
        symbol,
        error: e.message,
        price: null,
        change: null,
        changePercent: null,
        peRatio: null,
        pegRatio: null,
        marketCap: null,
        debtEquity: null,
        currentRatio: null,
        sma50: null,
        sma200: null,
        atr: null,
        insiderOwn: null,
        dividend: null,
        beta: null,
        sources: [],
        lastUpdated: new Date().toISOString()
      })
    }
  }
  
  return results
}
