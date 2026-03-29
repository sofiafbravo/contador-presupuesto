import { useState, useMemo } from 'react'
import { Clock, DollarSign, FolderOpen, TrendingDown, TrendingUp, Receipt, Calendar, Banknote } from 'lucide-react'
import { startOfMonth, endOfMonth, subMonths, startOfWeek, endOfWeek, startOfYear, endOfYear } from 'date-fns'
import { useApp } from '../context/AppContext'
import { projectTotal, projectHours, monthOverMonth, totalGlobalSubCost, projectTotalGlobalSubCost, formatCurrency } from '../lib/calculations'
import { EmptyState } from './EmptyState'

type DateFilter = 'all' | 'week' | 'month' | '3months' | 'year' | 'custom'

interface DashboardProps {
  onCreateProject: () => void
}

export function Dashboard({ onCreateProject }: DashboardProps) {
  const { state } = useApp()
  const activeProjects = state.projects.filter((p) => p.status === 'active')
  const completedProjects = state.projects.filter((p) => p.status === 'completed')
  const [dateFilter, setDateFilter] = useState<DateFilter>('all')
  const [customFrom, setCustomFrom] = useState('')
  const [customTo, setCustomTo] = useState('')

  const dateRange = useMemo(() => {
    const today = new Date()
    switch (dateFilter) {
      case 'week':
        return { from: startOfWeek(today, { weekStartsOn: 1 }), to: endOfWeek(today, { weekStartsOn: 1 }) }
      case 'month':
        return { from: startOfMonth(today), to: endOfMonth(today) }
      case '3months':
        return { from: startOfMonth(subMonths(today, 2)), to: endOfMonth(today) }
      case 'year':
        return { from: startOfYear(today), to: endOfYear(today) }
      case 'custom':
        return {
          from: customFrom ? new Date(customFrom) : new Date(0),
          to: customTo ? new Date(customTo + 'T23:59:59') : new Date(),
        }
      default:
        return null
    }
  }, [dateFilter, customFrom, customTo])

  const filteredSessions = useMemo(() => {
    if (!dateRange) return state.sessions
    return state.sessions.filter((s) => {
      const d = new Date(s.date)
      return d >= dateRange.from && d <= dateRange.to
    })
  }, [state.sessions, dateRange])

  if (activeProjects.length === 0) {
    return (
      <EmptyState
        icon={<FolderOpen size={48} />}
        title="Bienvenida!"
        description="Crea tu primer proyecto para empezar a trackear costos."
        action={
          <button
            onClick={onCreateProject}
            className="bg-blue-600 text-white rounded-lg px-6 py-2.5 font-medium hover:bg-blue-700 transition-colors"
          >
            Crear Primer Proyecto
          </button>
        }
      />
    )
  }

  const globalSubs = state.recurringSubscriptions.filter((r) => r.projectId === null)
  const allTotal = projectTotal(filteredSessions) + totalGlobalSubCost(globalSubs, filteredSessions, state.projects)
  const allHours = projectHours(filteredSessions)
  const mom = monthOverMonth(state.sessions)
  const allProjects = [...activeProjects, ...completedProjects]
  const totalCharged = allProjects.reduce((sum, p) => sum + (p.charged ?? 0), 0)
  const totalPaid = state.payments.reduce((sum, p) => sum + p.amount, 0)
  const totalPending = totalCharged - totalPaid
  const allCostWithGlobal = projectTotal(state.sessions) + totalGlobalSubCost(globalSubs, state.sessions, state.projects)
  const totalMargin = totalCharged > 0 ? totalCharged - allCostWithGlobal : null

  const filterLabel = {
    all: 'Todo',
    week: 'Esta semana',
    month: 'Este mes',
    '3months': 'Ultimos 3 meses',
    year: 'Este año',
    custom: 'Personalizado',
  }

  return (
    <div className="p-4 md:p-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-6">
        <h1 className="text-xl md:text-2xl font-bold text-gray-800">Dashboard</h1>
        <div className="flex items-center gap-1 overflow-x-auto pb-1">
          <Calendar size={16} className="text-gray-400 mr-1 shrink-0" />
          {(['all', 'week', 'month', '3months', 'year', 'custom'] as DateFilter[]).map((f) => (
            <button
              key={f}
              onClick={() => setDateFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                dateFilter === f
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-500 hover:bg-gray-100'
              }`}
            >
              {filterLabel[f]}
            </button>
          ))}
        </div>
      </div>

      {dateFilter === 'custom' && (
        <div className="flex items-center gap-3 mb-4 bg-gray-50 rounded-lg p-3">
          <label className="text-sm text-gray-500">Desde</label>
          <input
            type="date"
            value={customFrom}
            onChange={(e) => setCustomFrom(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <label className="text-sm text-gray-500">Hasta</label>
          <input
            type="date"
            value={customTo}
            onChange={(e) => setCustomTo(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
        <SummaryCard
          icon={<DollarSign size={20} />}
          label={dateFilter === 'all' ? 'Costo Total' : `Costo (${filterLabel[dateFilter]})`}
          value={formatCurrency(allTotal)}
          color="green"
        />
        <SummaryCard
          icon={
            mom.percentage !== null ? (
              mom.percentage > 0 ? <TrendingUp size={20} /> : <TrendingDown size={20} />
            ) : (
              <DollarSign size={20} />
            )
          }
          label="Este Mes"
          value={formatCurrency(mom.currentMonth)}
          color="blue"
          badge={
            mom.percentage !== null
              ? `${mom.percentage > 0 ? '+' : ''}${mom.percentage.toFixed(0)}%`
              : 'Primer mes'
          }
          badgeColor={mom.percentage !== null && mom.percentage > 0 ? 'red' : 'green'}
        />
        <SummaryCard
          icon={<Receipt size={20} />}
          label="Facturado"
          value={formatCurrency(totalCharged)}
          color="blue"
        />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
        <SummaryCard
          icon={<Banknote size={20} />}
          label="Cobrado"
          value={formatCurrency(totalPaid)}
          color="green"
        />
        {totalCharged > 0 && (
          <SummaryCard
            icon={<DollarSign size={20} />}
            label="Pendiente de Cobro"
            value={formatCurrency(totalPending)}
            color={totalPending > 0 ? 'orange' : 'green'}
          />
        )}
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        <SummaryCard
          icon={<FolderOpen size={20} />}
          label="Proyectos Activos"
          value={activeProjects.length.toString()}
          color="orange"
        />
        <SummaryCard
          icon={<Clock size={20} />}
          label={dateFilter === 'all' ? 'Horas Totales' : `Horas (${filterLabel[dateFilter]})`}
          value={`${allHours.toFixed(1)}h`}
          color="purple"
        />
        {totalMargin !== null && (
          <SummaryCard
            icon={<DollarSign size={20} />}
            label="Margen Total"
            value={formatCurrency(totalMargin)}
            color={totalMargin >= 0 ? 'green' : 'red'}
            badge={totalCharged > 0 ? `${((totalMargin / totalCharged) * 100).toFixed(0)}%` : undefined}
            badgeColor={totalMargin >= 0 ? 'green' : 'red'}
          />
        )}
      </div>

      {/* Project List */}
      <h2 className="text-lg font-semibold text-gray-700 mb-3">Proyectos</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {activeProjects.map((p) => {
          const sessions = filteredSessions.filter((s) => s.projectId === p.id)
          const total = projectTotal(sessions) + projectTotalGlobalSubCost(globalSubs, filteredSessions, state.projects, p.id)
          const hours = projectHours(sessions)
          const paid = state.payments.filter((pay) => pay.projectId === p.id).reduce((s, pay) => s + pay.amount, 0)
          const pending = p.charged !== null ? p.charged - paid : null

          return (
            <div key={p.id} className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-medium text-gray-800">{p.name}</h3>
                <span className="text-green-600 font-semibold">{formatCurrency(total)}</span>
              </div>
              <div className="flex items-center gap-4 text-sm text-gray-400">
                <span>{sessions.length} sesiones</span>
                <span>{hours.toFixed(1)}h</span>
                {p.charged !== null && (
                  <span className={p.charged - total >= 0 ? 'text-green-500' : 'text-red-400'}>
                    margen: {formatCurrency(p.charged - total)}
                  </span>
                )}
                {pending !== null && pending > 0 && (
                  <span className="text-orange-500">
                    pendiente: {formatCurrency(pending)}
                  </span>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* Completed Projects */}
      {completedProjects.length > 0 && (
        <>
          <h2 className="text-lg font-semibold text-gray-700 mb-3 mt-8">Proyectos Cerrados</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {completedProjects.map((p) => {
              const sessions = filteredSessions.filter((s) => s.projectId === p.id)
              const total = projectTotal(sessions) + projectTotalGlobalSubCost(globalSubs, filteredSessions, state.projects, p.id)
              const hours = projectHours(sessions)
              const paid = state.payments.filter((pay) => pay.projectId === p.id).reduce((s, pay) => s + pay.amount, 0)
              const pending = p.charged !== null ? p.charged - paid : null

              return (
                <div key={p.id} className="bg-gray-50 border border-gray-100 rounded-xl p-4 opacity-80">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <h3 className="font-medium text-gray-600">{p.name}</h3>
                      <span className="text-[10px] bg-gray-200 text-gray-500 px-1.5 py-0.5 rounded-full">Cerrado</span>
                    </div>
                    <span className="text-green-600 font-semibold">{formatCurrency(total)}</span>
                  </div>
                  <div className="flex items-center gap-4 text-sm text-gray-400">
                    <span>{sessions.length} sesiones</span>
                    <span>{hours.toFixed(1)}h</span>
                    {p.charged !== null && (
                      <span className={p.charged - total >= 0 ? 'text-green-500' : 'text-red-400'}>
                        margen: {formatCurrency(p.charged - total)}
                      </span>
                    )}
                    {pending !== null && pending > 0 && (
                      <span className="text-orange-500">
                        pendiente: {formatCurrency(pending)}
                      </span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}

function SummaryCard({
  icon,
  label,
  value,
  color,
  badge,
  badgeColor,
}: {
  icon: React.ReactNode
  label: string
  value: string
  color: string
  badge?: string
  badgeColor?: string
}) {
  const colorMap: Record<string, string> = {
    green: 'text-green-600 bg-green-50',
    blue: 'text-blue-600 bg-blue-50',
    orange: 'text-orange-600 bg-orange-50',
    purple: 'text-purple-600 bg-purple-50',
    red: 'text-red-600 bg-red-50',
  }

  return (
    <div className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm">
      <div className={`inline-flex p-2 rounded-lg mb-2 ${colorMap[color] ?? ''}`}>
        {icon}
      </div>
      <p className="text-xs text-gray-400 uppercase tracking-wide">{label}</p>
      <p className="text-2xl font-bold text-gray-800 mt-1">{value}</p>
      {badge && (
        <span className={`text-xs font-medium ${badgeColor === 'red' ? 'text-red-500' : 'text-green-500'}`}>
          {badge}
        </span>
      )}
    </div>
  )
}
