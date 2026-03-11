// Execution Agent - handles order management and fills

interface Order {
  id: string
  symbol: string
  side: 'buy' | 'sell'
  type: 'market' | 'limit' | 'stop' | 'stop_limit'
  quantity: number
  limitPrice?: number
  stopPrice?: number
  status: 'pending' | 'filled' | 'partial' | 'cancelled' | 'rejected'
  filledQuantity: number
  filledPrice?: number
  filledAt?: string
  createdAt: string
  updatedAt: string
}

interface Fill {
  orderId: string
  symbol: string
  side: 'buy' | 'sell'
  quantity: number
  price: number
  commission: number
  executedAt: string
}

interface ExecutionAgent {
  // State
  orders: Map<string, Order>
  fills: Fill[]
  
  // Methods
  createOrder(order: Omit<Order, 'id' | 'status' | 'filledQuantity' | 'createdAt' | 'updatedAt'>): Order
  cancelOrder(orderId: string): boolean
  getOrder(orderId: string): Order | null
  getOrders(status?: Order['status']): Order[]
  getFills(): Fill[]
  simulateFill(orderId: string, price: number): Fill | null
}

export function createExecutionAgent(): ExecutionAgent {
  const orders = new Map<string, Order>()
  const fills: Fill[] = []

  return {
    createOrder(orderInput: Omit<Order, 'id' | 'status' | 'filledQuantity' | 'createdAt' | 'updatedAt'>): Order {
      const id = `ord_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
      const now = new Date().toISOString()

      const order: Order = {
        ...orderInput,
        id,
        status: 'pending',
        filledQuantity: 0,
        createdAt: now,
        updatedAt: now,
      }

      orders.set(id, order)

      // Auto-fill market orders immediately (simulation)
      if (order.type === 'market') {
        // In real implementation, this would wait for exchange confirmation
        setTimeout(() => {
          const mockPrice = order.side === 'buy' ? 100 : 100 // Would fetch real price
          this.simulateFill(id, mockPrice)
        }, 100)
      }

      return order
    },

    cancelOrder(orderId: string): boolean {
      const order = orders.get(orderId)
      if (!order || order.status !== 'pending') return false

      orders.set(orderId, {
        ...order,
        status: 'cancelled',
        updatedAt: new Date().toISOString(),
      })
      return true
    },

    getOrder(orderId: string): Order | null {
      return orders.get(orderId) || null
    },

    getOrders(status?: Order['status']): Order[] {
      const all = Array.from(orders.values())
      return status ? all.filter(o => o.status === status) : all
    },

    getFills(): Fill[] {
      return fills
    },

    simulateFill(orderId: string, price: number): Fill | null {
      const order = orders.get(orderId)
      if (!order || order.status !== 'pending') return null

      const commission = order.quantity * price * 0.001 // 0.1% commission
      const fill: Fill = {
        orderId,
        symbol: order.symbol,
        side: order.side,
        quantity: order.quantity,
        price,
        commission,
        executedAt: new Date().toISOString(),
      }

      fills.push(fill)

      // Update order status
      orders.set(orderId, {
        ...order,
        status: 'filled',
        filledQuantity: order.quantity,
        filledPrice: price,
        filledAt: fill.executedAt,
        updatedAt: new Date().toISOString(),
      })

      return fill
    },
  }
}
