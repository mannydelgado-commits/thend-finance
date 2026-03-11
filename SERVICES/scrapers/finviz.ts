import axios from 'axios'
import * as cheerio from 'cheerio'

const FINVIZ_BASE_URL = 'https://finviz.com/quote.ashx'

export interface FinvizData {
  symbol: string
  index?: string
  pe?: number
  fwdPE?: number
  peg?: number
  ps?: number
  pb?: number
  pr?: number
  pc?: number
  pfcf?: number
  dividend?: number
  dividendYield?: number
  roa?: number
  roe?: number
  roi?: number
  currentRatio?: number
  quickRatio?: number
  debtEquity?: number
  ltDebtEquity?: number
  grossMargin?: number
  operatingMargin?: number
  profitMargin?: number
  earningsDate?: string
  targetPrice?: number
  insiderOwn?: number
  insiderTrans?: number
  instOwn?: number
  instTrans?: number
  floatShort?: number
  avgVolume?: number
  change?: number
  volume?: number
}

export async function scrapeFinviz(symbol: string): Promise<FinvizData> {
  try {
    const url = `${FINVIZ_BASE_URL}?t=${symbol}`
    const { data } = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36'
      },
      timeout: 10000
    })

    const $ = cheerio.load(data)
    const table = $('table.screener-table')
    
    const result: FinvizData = { symbol }
    
    // Parse table rows
    table.find('tr.screener-body-table-row').each((_, row) => {
      const cells = $(row).find('td')
      const name = $(cells[0]).text().trim()
      const value = $(cells[1]).text().trim()
      
      // Map common fields
      const fieldMap: Record<string, keyof FinvizData> = {
        'P/E': 'pe',
        'Forward P/E': 'fwdPE',
        'PEG': 'peg',
        'P/S': 'ps',
        'P/B': 'pb',
        'P/R': 'pr',
        'P/C': 'pc',
        'P/FCF': 'pfcf',
        'Dividend': 'dividend',
        'Dividend Yield': 'dividendYield',
        'ROA': 'roa',
        'ROE': 'roe',
        'ROI': 'roi',
        'Current Ratio': 'currentRatio',
        'Quick Ratio': 'quickRatio',
        'Debt/Equity': 'debtEquity',
        'LT Debt/Equity': 'ltDebtEquity',
        'Gross Margin': 'grossMargin',
        'Operating Margin': 'operatingMargin',
        'Profit Margin': 'profitMargin',
        'Earnings': 'earningsDate',
        'Target Price': 'targetPrice',
        'Insider Ownership': 'insiderOwn',
        'Insider Transactions': 'insiderTrans',
        'Institutional Ownership': 'instOwn',
        'Institutional Transactions': 'instTrans',
        'Short Float': 'floatShort',
        'Average Volume': 'avgVolume',
        'Volume': 'volume',
        'Change': 'change',
      }
      
      const field = fieldMap[name]
      if (field) {
        const numValue = parseFloat(value.replace('%', '').replace('B', '').replace('M', '').replace('K', ''))
        if (!isNaN(numValue)) {
          (result as any)[field] = name.includes('%') || name.includes('Margin') || name.includes('Ownership') || name.includes('Yield') 
            ? numValue / 100 
            : numValue
        }
      }
    })

    return result
  } catch (error) {
    console.error(`Error scraping Finviz for ${symbol}:`, error)
    throw error
  }
}

// Scrape insider transactions
export async function scrapeFinvizInsiders(symbol: string) {
  try {
    const url = `${FINVIZ_BASE_URL}?t=${symbol}`
    const { data } = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36'
      },
      timeout: 10000
    })

    const $ = cheerio.load(data)
    // Parse insider trading table
    // Implementation depends on current Finviz HTML structure
    
    return []
  } catch (error) {
    console.error(`Error scraping insider data for ${symbol}:`, error)
    throw error
  }
}
