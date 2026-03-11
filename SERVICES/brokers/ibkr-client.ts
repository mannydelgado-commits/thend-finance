// Interactive Brokers API Client
// Paper trading mode - uses live market data but simulated execution

interface IBKRConfig {
  paper: boolean
  host: string
  port: number
  clientId: number
}

interface Order {
  symbol: string
  side: 'BUY' | 'SELL'
  quantity: number
  orderType: 'MKT' | 'LMT' | 'STP'
  limitPrice?: number
  stopPrice?: number
}

interface OrderResult {
  orderId: string
  status: 'submitted' | 'filled' | 'cancelled' | 'rejected'
  filledPrice?: number
  filledQuantity?: number
  message?: string
}

class IBKRClient {
  private config: IBKRConfig
  private connected: boolean = false
  private paperOrderId: number = 1000

  constructor(config?: Partial<IBKRConfig>) {
    this.config = {
      paper: true, // Paper trading mode
      host: config?.host || '127.0.0.1',
      port: config?.port || 7497,
      clientId: config?.clientId || 1
    }
  }

  async connect(): Promise<boolean> {
    // In paper mode, we simulate connection
    if (this.config.paper) {
      this.connected = true
      console.log('[IBKR] Connected in PAPER trading mode')
      return true
    }
    
    // Real IBKR Gateway connection would go here
    // Using IB Insync library or IB API
    return false
  }

  async disconnect(): Promise<void> {
    this.connected = false
    console.log('[IBKR] Disconnected')
  }

  async placeOrder(order: Order): Promise<OrderResult> {
    if (!this.connected) {
      return { orderId: '', status: 'rejected', message: 'Not connected' }
    }

    if (this.config.paper) {
      // Simulate order execution for paper trading
      const orderId = `PAPER_${this.paperOrderId++}`
      
      // In real implementation, would fetch live price and simulate fill
      return {
        orderId,
        status: 'filled',
        filledQuantity: order.quantity,
        filledPrice: 0, // Would fetch live price
        message: 'Paper order filled (simulated)'
      }
    }

    // Real IBKR order placement would go here
    return { orderId: '', status: 'rejected', message: 'Not implemented' }
  }

  async cancelOrder(orderId: string): Promise<boolean> {
    if (this.config.paper && orderId.startsWith('PAPER_')) {
      return true
    }
    return false
  }

  async getPositions(): Promise<any[]> {
    // Return empty for paper mode - would track internally
    return []
  }

  async getAccountValue(): Promise<{ cash: number; equity: number; buyingPower: number }> {
    // Placeholder values for paper trading
    return {
      cash: 1000000,
      equity: 1000000,
      buyingPower: 2000000
    }
  }

  isConnected(): boolean {
    return this.connected
  }

  isPaperMode(): boolean {
    return this.config.paper
  }
}

export const ibkrClient = new IBKRClient()
export { IBKRClient, Order, OrderResult }
