// Risk Agent - monitors position limits, VaR, and alerts

interface Position {
  symbol: string
  shares: number
  entryPrice: number
  currentPrice: number
  pnl: number
  pnlPercent: number
}

interface RiskLimits {
  maxPositionSize: number      // Max $ per position
  maxSectorExposure: number    // Max $ per sector
  maxPortfolioLeverage: number // Max leverage
  stopLossPercent: number      // Default stop loss %
  maxLossPerDay: number       // Max daily loss $
}

interface RiskAlert {
  type: 'warning' | 'critical'
  message: string
  timestamp: string
}

interface RiskAgent {
  // State
  positions: Map<string, Position>
  limits: RiskLimits
  alerts: RiskAlert[]
  
  // Methods
  addPosition(position: Position): void
  removePosition(symbol: string): void
  updatePosition(symbol: string, currentPrice: number): void
  checkLimits(): RiskAlert[]
  calculatePortfolioVaR(confidence: number): number
  getPositions(): Position[]
  getAlerts(): RiskAlert[]
}

const DEFAULT_LIMITS: RiskLimits = {
  maxPositionSize: 100000,       // $100k max per position
  maxSectorExposure: 300000,    // $300k max per sector
  maxPortfolioLeverage: 1.5,     // 1.5x max leverage
  stopLossPercent: 10,          // 10% default stop loss
  maxLossPerDay: 50000,         // $50k max daily loss
}

export function createRiskAgent(limits?: Partial<RiskLimits>): RiskAgent {
  const positions = new Map<string, Position>()
  const alerts: RiskAlert[] = []
  const finalLimits = { ...DEFAULT_LIMITS, ...limits }

  return {
    addPosition(position: Position): void {
      // Check if position exceeds limits
      const positionValue = position.shares * position.currentPrice
      if (positionValue > finalLimits.maxPositionSize) {
        alerts.push({
          type: 'critical',
          message: `Position ${position.symbol} ($${positionValue.toFixed(0)}) exceeds max position size ($${finalLimits.maxPositionSize})`,
          timestamp: new Date().toISOString(),
        })
      }
      positions.set(position.symbol, position)
    },

    removePosition(symbol: string): void {
      positions.delete(symbol)
    },

    updatePosition(symbol: string, currentPrice: number): void {
      const position = positions.get(symbol)
      if (!position) return

      const newPnl = (currentPrice - position.entryPrice) * position.shares
      const pnlPercent = ((currentPrice - position.entryPrice) / position.entryPrice) * 100

      positions.set(symbol, {
        ...position,
        currentPrice,
        pnl: newPnl,
        pnlPercent,
      })

      // Check stop loss
      if (Math.abs(pnlPercent) > finalLimits.stopLossPercent) {
        alerts.push({
          type: 'critical',
          message: `Stop loss triggered for ${symbol}: ${pnlPercent.toFixed(2)}% loss`,
          timestamp: new Date().toISOString(),
        })
      }
    },

    checkLimits(): RiskAlert[] {
      const portfolioValue = Array.from(positions.values())
        .reduce((sum, p) => sum + p.shares * p.currentPrice, 0)
      
      const dailyPnl = Array.from(positions.values())
        .reduce((sum, p) => sum + p.pnl, 0)

      // Check daily loss limit
      if (Math.abs(dailyPnl) > finalLimits.maxLossPerDay) {
        alerts.push({
          type: 'critical',
          message: `Daily loss ($${dailyPnl.toFixed(0)}) exceeds max ($${finalLimits.maxLossPerDay})`,
          timestamp: new Date().toISOString(),
        })
      }

      return alerts.filter(a => a.timestamp > new Date(Date.now() - 3600000).toISOString())
    },

    calculatePortfolioVaR(confidence: number): number {
      // Simplified historical VaR calculation
      const positions = Array.from(this.positions.values())
      const portfolioValue = positions.reduce((sum, p) => sum + p.shares * p.currentPrice, 0)
      
      // Assume 2% daily volatility for simplicity
      const zScore = confidence === 0.95 ? 1.645 : confidence === 0.99 ? 2.326 : 1
      const volatility = 0.02
      
      return portfolioValue * volatility * zScore
    },

    getPositions(): Position[] {
      return Array.from(positions.values())
    },

    getAlerts(): RiskAlert[] {
      return alerts.slice(-10)
    },
  }
}
