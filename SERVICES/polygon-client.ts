import axios from 'axios'

const POLYGON_BASE_URL = 'https://api.polygon.io/v2'

interface PolygonConfig {
  apiKey: string
}

let config: PolygonConfig | null = null

export function initPolygonClient(apiKey: string) {
  config = { apiKey }
}

export async function getPolygonQuote(symbol: string) {
  if (!config) {
    throw new Error('Polygon client not initialized. Call initPolygonClient first.')
  }

  try {
    const url = `${POLYGON_BASE_URL}/aggs/ticker/${symbol}/prev`
    const { data } = await axios.get(url, {
      params: {
        adjusted: true,
        apiKey: config.apiKey,
      },
      timeout: 10000,
    })

    if (data.results && data.results.length > 0) {
      const result = data.results[0]
      return {
        symbol,
        open: result.o,
        high: result.h,
        low: result.l,
        close: result.c,
        volume: result.v,
        vwap: result.vw,
        timestamp: result.t,
      }
    }

    return null
  } catch (error) {
    console.error(`Error fetching Polygon quote for ${symbol}:`, error)
    throw error
  }
}

export async function getPolygonHistorical(
  symbol: string,
  from: string,
  to: string,
  multiplier: number = 1,
  timespan: string = 'day'
) {
  if (!config) {
    throw new Error('Polygon client not initialized')
  }

  try {
    const url = `${POLYGON_BASE_URL}/aggs/ticker/${symbol}/range/${multiplier}/${timespan}/${from}/${to}`
    const { data } = await axios.get(url, {
      params: {
        adjusted: true,
        apiKey: config.apiKey,
      },
      timeout: 10000,
    })

    return data.results || []
  } catch (error) {
    console.error(`Error fetching Polygon historical for ${symbol}:`, error)
    throw error
  }
}

// Get API key from environment
export function getPolygonApiKey(): string | undefined {
  return process.env.POLYGON_API_KEY
}
