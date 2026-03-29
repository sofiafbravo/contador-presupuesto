export interface Project {
  id: string
  name: string
  createdAt: string
  status: 'active' | 'completed'
  hourlyRate: number | null
  charged: number | null
}

export interface Session {
  id: string
  projectId: string
  date: string
  hours: number
  hourlyRateUsed: number
  tokenCost: number
  tokenCostIsApi: boolean // true = API (se suma al costo), false = suscripcion (solo referencia)
  subscriptionCost: number
  subscriptionDetail: string
  otherCost: number
  otherDetail: string
  notes: string
}

export interface RecurringSubscription {
  id: string
  projectId: string | null  // null = global (prorrateada por horas entre todos los proyectos)
  name: string
  amount: number
  active: boolean
  lastAddedMonth: string // "YYYY-MM"
}

export interface Payment {
  id: string
  projectId: string
  date: string
  amount: number
  note: string
}

// Suscripcion global: se proratea entre proyectos segun horas del mes
// Ejemplo: Claude Code Max $200/mes, 40h totales en marzo
// Proyecto A: 20h → $100, Proyecto B: 15h → $75, Proyecto C: 5h → $25
export interface GlobalSubAllocation {
  subscriptionId: string
  subscriptionName: string
  totalAmount: number
  allocations: { projectId: string; projectName: string; hours: number; amount: number }[]
}

export interface Settings {
  defaultHourlyRate: number
  schemaVersion: number
}

export interface AppState {
  projects: Project[]
  sessions: Session[]
  payments: Payment[]
  recurringSubscriptions: RecurringSubscription[]
  settings: Settings
}

export const CURRENT_SCHEMA_VERSION = 3

export const DEFAULT_SETTINGS: Settings = {
  defaultHourlyRate: 15,
  schemaVersion: CURRENT_SCHEMA_VERSION,
}

export const DEFAULT_STATE: AppState = {
  projects: [],
  sessions: [],
  payments: [],
  recurringSubscriptions: [],
  settings: DEFAULT_SETTINGS,
}
