import { format, subMonths, startOfMonth, endOfMonth, isWithinInterval } from 'date-fns'
import type { Session, RecurringSubscription, Project, GlobalSubAllocation } from './types'

export function sessionTotal(session: Session): number {
  const tokenValue = session.tokenCostIsApi ? session.tokenCost : 0
  return (
    session.hours * session.hourlyRateUsed +
    tokenValue +
    session.subscriptionCost +
    session.otherCost
  )
}

export function projectTotal(sessions: Session[]): number {
  return sessions.reduce((sum, s) => sum + sessionTotal(s), 0)
}

export function projectHours(sessions: Session[]): number {
  return sessions.reduce((sum, s) => sum + s.hours, 0)
}

export interface MonthChange {
  currentMonth: number
  previousMonth: number
  percentage: number | null // null = no previous month data (first month)
}

export function monthOverMonth(sessions: Session[], today: Date = new Date()): MonthChange {
  const currentStart = startOfMonth(today)
  const currentEnd = endOfMonth(today)
  const prevStart = startOfMonth(subMonths(today, 1))
  const prevEnd = endOfMonth(subMonths(today, 1))

  const currentMonth = sessions
    .filter((s) => {
      const d = new Date(s.date)
      return isWithinInterval(d, { start: currentStart, end: currentEnd })
    })
    .reduce((sum, s) => sum + sessionTotal(s), 0)

  const previousMonth = sessions
    .filter((s) => {
      const d = new Date(s.date)
      return isWithinInterval(d, { start: prevStart, end: prevEnd })
    })
    .reduce((sum, s) => sum + sessionTotal(s), 0)

  const percentage = previousMonth === 0 ? null : ((currentMonth - previousMonth) / previousMonth) * 100

  return { currentMonth, previousMonth, percentage }
}

/**
 * Calculate how global subscriptions (projectId=null) are allocated across projects
 * based on hours worked in sessions for a given month.
 */
export function allocateGlobalSubs(
  globalSubs: RecurringSubscription[],
  sessions: Session[],
  projects: Project[],
  month: string // "YYYY-MM"
): GlobalSubAllocation[] {
  // Get hours per project for the given month
  const monthSessions = sessions.filter((s) => s.date.startsWith(month))
  const hoursByProject = new Map<string, number>()
  for (const s of monthSessions) {
    hoursByProject.set(s.projectId, (hoursByProject.get(s.projectId) ?? 0) + s.hours)
  }

  const totalHours = Array.from(hoursByProject.values()).reduce((a, b) => a + b, 0)
  if (totalHours === 0) return []

  return globalSubs
    .filter((sub) => sub.active)
    .map((sub) => {
      const allocations = Array.from(hoursByProject.entries()).map(([projectId, hours]) => {
        const project = projects.find((p) => p.id === projectId)
        return {
          projectId,
          projectName: project?.name ?? 'Desconocido',
          hours,
          amount: (hours / totalHours) * sub.amount,
        }
      })

      return {
        subscriptionId: sub.id,
        subscriptionName: sub.name,
        totalAmount: sub.amount,
        allocations,
      }
    })
}

/**
 * Get the prorated global subscription cost for a specific project in a month.
 */
export function projectGlobalSubCost(
  globalSubs: RecurringSubscription[],
  sessions: Session[],
  projects: Project[],
  projectId: string,
  month: string
): number {
  const allocs = allocateGlobalSubs(globalSubs, sessions, projects, month)
  return allocs.reduce((sum, a) => {
    const match = a.allocations.find((al) => al.projectId === projectId)
    return sum + (match?.amount ?? 0)
  }, 0)
}

/**
 * Get total prorated global subscription cost for a project across all months.
 */
export function projectTotalGlobalSubCost(
  globalSubs: RecurringSubscription[],
  sessions: Session[],
  projects: Project[],
  projectId: string
): number {
  const months = new Set(sessions.map((s) => s.date.slice(0, 7)))
  let total = 0
  for (const month of months) {
    total += projectGlobalSubCost(globalSubs, sessions, projects, projectId, month)
  }
  return total
}

/**
 * Get total prorated global subscription cost across all projects and months.
 */
export function totalGlobalSubCost(
  globalSubs: RecurringSubscription[],
  sessions: Session[],
  projects: Project[]
): number {
  const months = new Set(sessions.map((s) => s.date.slice(0, 7)))
  let total = 0
  for (const month of months) {
    const allocs = allocateGlobalSubs(globalSubs, sessions, projects, month)
    for (const a of allocs) {
      total += a.allocations.reduce((sum, al) => sum + al.amount, 0)
    }
  }
  return total
}

export function formatCurrency(amount: number): string {
  return '$' + amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export function formatMonth(date: Date): string {
  return format(date, 'yyyy-MM')
}
