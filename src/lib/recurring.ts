import { format, addMonths, isBefore, startOfMonth } from 'date-fns'
import { nanoid } from 'nanoid'
import type { RecurringSubscription, Session } from './types'

/**
 * Check recurring subscriptions and generate session entries for missed months.
 * Called on app load. For each active sub, if currentMonth > lastAddedMonth,
 * create session entries for each missing month.
 */
export function checkRecurring(
  subs: RecurringSubscription[],
  today: Date = new Date()
): { newSessions: Session[]; updatedSubs: RecurringSubscription[] } {
  const currentMonth = format(startOfMonth(today), 'yyyy-MM')
  const newSessions: Session[] = []
  const updatedSubs: RecurringSubscription[] = []

  for (const sub of subs) {
    // Skip global subs (projectId=null) — they're prorated dynamically, not stored as sessions
    if (!sub.active || sub.projectId === null) continue

    let monthCursor = addMonths(new Date(sub.lastAddedMonth + '-01'), 1)
    const currentMonthDate = startOfMonth(today)
    let lastAdded = sub.lastAddedMonth

    while (isBefore(monthCursor, currentMonthDate) || format(monthCursor, 'yyyy-MM') === currentMonth) {
      const monthStr = format(monthCursor, 'yyyy-MM')
      if (monthStr > sub.lastAddedMonth) {
        newSessions.push({
          id: nanoid(),
          projectId: sub.projectId!,
          date: format(monthCursor, 'yyyy-MM-dd'),
          hours: 0,
          hourlyRateUsed: 0,
          tokenCost: 0,
          tokenCostIsApi: false,
          subscriptionCost: sub.amount,
          subscriptionDetail: `${sub.name} (recurrente)`,
          otherCost: 0,
          otherDetail: '',
          notes: `Suscripcion recurrente: ${sub.name} - ${monthStr}`,
        })
        lastAdded = monthStr
      }
      monthCursor = addMonths(monthCursor, 1)
    }

    if (lastAdded !== sub.lastAddedMonth) {
      updatedSubs.push({ ...sub, lastAddedMonth: lastAdded })
    }
  }

  return { newSessions, updatedSubs }
}
