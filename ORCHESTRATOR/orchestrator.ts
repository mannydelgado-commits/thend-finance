// Main Orchestrator - coordinates all agents and manages task queue

import { createResearchAgent } from './agents/research-agent'
import { createRiskAgent } from './agents/risk-agent'
import { createExecutionAgent } from './agents/execution-agent'

interface Task {
  id: string
  iteration: string
  description: string
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'BLOCKED'
  priority: 'P0' | 'P1' | 'P2'
  agent?: string
  subtasks: string[]
  createdAt: string
  updatedAt: string
}

interface OrchestratorState {
  version: string
  tasks: Task[]
  lastUpdated: string
}

class Orchestrator {
  researchAgent = createResearchAgent()
  riskAgent = createRiskAgent()
  executionAgent = createExecutionAgent()

  private tasks: Map<string, Task> = new Map()

  constructor() {
    this.loadTasks()
  }

  loadTasks() {
    // Load from task-queue.json if exists
    // In production, this would read from file system
  }

  saveTasks() {
    // Save to task-queue.json
    // In production, this would write to file system
  }

  addTask(task: Omit<Task, 'id' | 'createdAt' | 'updatedAt'>) {
    const id = `task_${Date.now()}`
    const now = new Date().toISOString()
    const fullTask: Task = {
      ...task,
      id,
      createdAt: now,
      updatedAt: now,
    }
    this.tasks.set(id, fullTask)
    this.saveTasks()
    return fullTask
  }

  updateTask(id: string, updates: Partial<Task>) {
    const task = this.tasks.get(id)
    if (!task) return null
    
    const updated = { ...task, ...updates, updatedAt: new Date().toISOString() }
    this.tasks.set(id, updated)
    this.saveTasks()
    return updated
  }

  getTask(id: string): Task | null {
    return this.tasks.get(id) || null
  }

  getAllTasks(): Task[] {
    return Array.from(this.tasks.values())
  }

  getTasksByStatus(status: Task['status']): Task[] {
    return Array.from(this.tasks.values()).filter(t => t.status === status)
  }

  getNextTask(): Task | null {
    const pending = this.getTasksByStatus('PENDING')
    if (pending.length === 0) return null
    
    // Get highest priority
    const p0 = pending.filter(t => t.priority === 'P0')
    if (p0.length > 0) return p0[0]
    
    const p1 = pending.filter(t => t.priority === 'P1')
    if (p1.length > 0) return p1[0]
    
    return pending[0]
  }

  // Research workflow
  async runResearch(symbol: string, metrics: any) {
    const thesis = this.researchAgent.generateThesis(symbol, metrics)
    return thesis
  }

  // Risk workflow
  runRiskCheck() {
    return this.riskAgent.checkLimits()
  }

  // Execution workflow
  createOrder(symbol: string, side: 'buy' | 'sell', quantity: number, type: Order['type'] = 'market') {
    return this.executionAgent.createOrder({
      symbol,
      side,
      type,
      quantity,
    })
  }

  // Full loop
  async runFullLoop(symbol: string, metrics: any, orderRequest: { side: 'buy' | 'sell'; quantity: number }) {
    // 1. Research
    const thesis = await this.runResearch(symbol, metrics)
    
    // 2. Risk check
    const riskAlerts = this.runRiskCheck()
    
    // 3. Execute if no critical alerts
    const criticalAlerts = riskAlerts.filter(a => a.type === 'critical')
    if (criticalAlerts.length > 0) {
      return { success: false, reason: 'Risk limits breached', thesis, riskAlerts }
    }

    const order = this.createOrder(symbol, orderRequest.side, orderRequest.quantity)
    return { success: true, thesis, riskAlerts, order }
  }
}

export const orchestrator = new Orchestrator()
export type { Task, OrchestratorState }
