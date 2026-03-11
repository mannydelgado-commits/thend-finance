import axios from 'axios'
import * as cheerio from 'cheerio'

const YAHOO_BASE_URL = 'https://finance.yahoo.com/quote'

export interface YahooQuoteData {
  symbol: string
  price?: number
  peRatio?: number
  pegRatio?: number
  eps?: number
  beta?: number
  marketCap?: number
  dividendYield?: number
 52WeekHigh?: number
 52WeekLow?: number
  volume?: number
  avgVolume?: number
}

export async function scrapeYahooFinance(symbol: string): Promise<YahooQuoteData> {
  try {
    const url = `${YAHOO_BASE_URL}/${symbol}`
    const { data } = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      },
      timeout: 10000
    })

    const $ = cheerio.load(data)
    
    // Extract data from the page
    const priceText = $('fin-streamer[data-field="regularMarketPrice"]').first().attr('value')
    const price = priceText ? parseFloat(priceText) : undefined

    // Extract key statistics
    const getValue = (label: string): number | undefined => {
      const elem = $(`td:contains("${label}")`).next('td')
      const text = elem.text().replace(/[,.B$M]/g, '')
      return text ? parseFloat(text) : undefined
    }

    return {
      symbol,
      price,
      peRatio: getValue('PE Ratio (TTM)'),
      pegRatio: getValue('PEG Ratio (TTM)'),
      eps: getValue('EPS (TTM)'),
      beta: getValue('Beta (5Y Monthly)'),
      marketCap: getValue('Market Cap'),
      dividendYield: getValue('Dividend Yield'),
    }
  } catch (error) {
    console.error(`Error scraping Yahoo Finance for ${symbol}:`, error)
    throw error
  }
}

// Scrape balance sheet data
export async function scrapeYahooBalanceSheet(symbol: string) {
  try {
    const url = `${YAHOO_BASE_URL}/${symbol}/balance-sheet`
    const { data } = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36'
      },
      timeout: 10000
    })

    const $ = cheerio.load(data)
    // Parse balance sheet data
    // Implementation depends on Yahoo's current HTML structure
    
    return {}
  } catch (error) {
    console.error(`Error scraping balance sheet for ${symbol}:`, error)
    throw error
  }
}
