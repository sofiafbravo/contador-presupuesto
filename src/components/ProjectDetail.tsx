import { useState } from 'react'
import { ArrowLeft, Clock, Coins, CreditCard, Package, DollarSign, Pencil, Check, X } from 'lucide-react'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { useApp } from '../context/AppContext'
import { sessionTotal, projectTotal, projectHours, projectTotalGlobalSubCost, formatCurrency } from '../lib/calculations'
import { EmptyState } from './EmptyState'
import type { Session } from '../lib/types'

interface ProjectDetailProps {
  projectId: string
  onBack: () => void
  onEditSession: (session: Session) => void
  onNewSession: () => void
}

export function ProjectDetail({ projectId, onBack, onEditSession, onNewSession }: ProjectDetailProps) {
  const { state, dispatch } = useApp()
  const project = state.projects.find((p) => p.id === projectId)
  if (!project) return null

  const [editingCharged, setEditingCharged] = useState(false)
  const [chargedInput, setChargedInput] = useState(project.charged?.toString() ?? '')

  const sessions = state.sessions
    .filter((s) => s.projectId === projectId)
    .sort((a, b) => b.date.localeCompare(a.date))

  const total = projectTotal(sessions)
  const hours = projectHours(sessions)
  const tokenApiTotal = sessions.filter((x) => x.tokenCostIsApi).reduce((s, x) => s + x.tokenCost, 0)
  const tokenRefTotal = sessions.filter((x) => !x.tokenCostIsApi).reduce((s, x) => s + x.tokenCost, 0)
  const subTotal = sessions.reduce((s, x) => s + x.subscriptionCost, 0)
  const otherTotal = sessions.reduce((s, x) => s + x.otherCost, 0)
  const globalSubs = state.recurringSubscriptions.filter((r) => r.projectId === null)
  const globalSubCost = projectTotalGlobalSubCost(globalSubs, state.sessions, state.projects, projectId)
  const totalWithGlobal = total + globalSubCost
  const margin = project.charged !== null ? project.charged - totalWithGlobal : null

  function handleSaveCharged() {
    const value = chargedInput.trim() ? Number(chargedInput) : null
    dispatch({ type: 'UPDATE_PROJECT', payload: { id: projectId, updates: { charged: value } } })
    setEditingCharged(false)
  }

  const categories = [
    { icon: <Clock size={16} />, label: 'Horas', detail: `${hours.toFixed(1)}h`, amount: hours * (sessions[0]?.hourlyRateUsed ?? 0), color: 'bg-blue-500' },
    ...(tokenApiTotal > 0 ? [{ icon: <Coins size={16} />, label: 'Tokens API', detail: 'pago por uso', amount: tokenApiTotal, color: 'bg-orange-500' }] : []),
    ...(tokenRefTotal > 0 ? [{ icon: <Coins size={16} />, label: 'Tokens (ref)', detail: 'incluido en sub', amount: tokenRefTotal, color: 'bg-orange-200', isRef: true }] : []),
    { icon: <CreditCard size={16} />, label: 'Suscripciones', detail: '', amount: subTotal, color: 'bg-red-500' },
    { icon: <Package size={16} />, label: 'Otros', detail: '', amount: otherTotal, color: 'bg-purple-500' },
    { icon: <CreditCard size={16} />, label: 'Subs Globales', detail: 'prorrateado', amount: globalSubCost, color: 'bg-pink-500' },
  ].filter((c) => c.amount > 0)

  return (
    <div className="p-6">
      <button onClick={onBack} className="flex items-center gap-2 text-gray-500 hover:text-gray-700 mb-4">
        <ArrowLeft size={18} /> Volver
      </button>

      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-gray-800">{project.name}</h1>
            {project.status === 'completed' && (
              <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">Cerrado</span>
            )}
          </div>
          {project.hourlyRate && (
            <span className="text-sm text-gray-400">${project.hourlyRate}/h</span>
          )}
        </div>
        <div className="text-right">
          <p className="text-3xl font-bold text-green-600">{formatCurrency(totalWithGlobal)}</p>
          <p className="text-sm text-gray-400">{sessions.length} sesiones, {hours.toFixed(1)}h</p>
        </div>
      </div>

      {/* Project actions */}
      <div className="flex items-center gap-2 mb-6">
        {project.status === 'active' ? (
          <button
            onClick={() => dispatch({ type: 'ARCHIVE_PROJECT', payload: { id: projectId } })}
            className="text-sm text-orange-600 border border-orange-200 rounded-lg px-3 py-1.5 hover:bg-orange-50 transition-colors"
          >
            Cerrar proyecto (entregado)
          </button>
        ) : (
          <button
            onClick={() => dispatch({ type: 'REACTIVATE_PROJECT', payload: { id: projectId } })}
            className="text-sm text-blue-600 border border-blue-200 rounded-lg px-3 py-1.5 hover:bg-blue-50 transition-colors"
          >
            Reactivar proyecto
          </button>
        )}
      </div>

      {/* Cobrado & Margen */}
      <div className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="inline-flex p-2 rounded-lg bg-green-50 text-green-600">
            <DollarSign size={20} />
          </div>
          <div>
            <p className="text-xs text-gray-400 uppercase tracking-wide">Cobrado al cliente</p>
            {editingCharged ? (
              <div className="flex items-center gap-2 mt-1">
                <span className="text-gray-400">$</span>
                <input
                  type="number"
                  value={chargedInput}
                  onChange={(e) => setChargedInput(e.target.value)}
                  className="border border-gray-200 rounded-lg px-2 py-1 w-32 text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="0"
                  step="0.01"
                  min="0"
                  autoFocus
                />
                <button onClick={handleSaveCharged} className="text-green-600 hover:text-green-700"><Check size={18} /></button>
                <button onClick={() => setEditingCharged(false)} className="text-gray-400 hover:text-gray-600"><X size={18} /></button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <p className="text-lg font-semibold text-gray-800">
                  {project.charged !== null ? formatCurrency(project.charged) : 'Sin definir'}
                </p>
                <button onClick={() => { setChargedInput(project.charged?.toString() ?? ''); setEditingCharged(true) }} className="text-gray-400 hover:text-blue-600">
                  <Pencil size={14} />
                </button>
              </div>
            )}
          </div>
        </div>
        {margin !== null && (
          <div className="text-right">
            <p className="text-xs text-gray-400 uppercase tracking-wide">Margen</p>
            <p className={`text-xl font-bold ${margin >= 0 ? 'text-green-600' : 'text-red-500'}`}>
              {formatCurrency(margin)}
            </p>
            <p className={`text-xs ${margin >= 0 ? 'text-green-500' : 'text-red-400'}`}>
              {project.charged && project.charged > 0 ? `${((margin / project.charged) * 100).toFixed(0)}%` : ''}
            </p>
          </div>
        )}
      </div>

      {sessions.length === 0 ? (
        <EmptyState
          icon={<Clock size={48} />}
          title="Sin sesiones"
          description="Registra tu primera sesion de trabajo en este proyecto."
          action={
            <button
              onClick={onNewSession}
              className="bg-blue-600 text-white rounded-lg px-6 py-2.5 font-medium hover:bg-blue-700 transition-colors"
            >
              Registrar Primera Sesion
            </button>
          }
        />
      ) : (
        <>
          {/* Cost Breakdown */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
            {categories.map((cat) => {
              const isRef = 'isRef' in cat && cat.isRef
              return (
                <div key={cat.label} className={`border rounded-xl p-3 shadow-sm ${isRef ? 'bg-gray-50 border-dashed border-gray-200' : 'bg-white border-gray-100'}`}>
                  <div className="flex items-center gap-2 mb-1">
                    <div className={`w-2 h-2 rounded-full ${cat.color}`} />
                    <span className="text-xs text-gray-500">{cat.label}</span>
                  </div>
                  <p className={`text-lg font-semibold ${isRef ? 'text-gray-400' : 'text-gray-800'}`}>{formatCurrency(cat.amount)}</p>
                  {cat.detail && <p className="text-xs text-gray-400">{cat.detail}</p>}
                </div>
              )
            })}
          </div>

          {/* Session List */}
          <h2 className="text-lg font-semibold text-gray-700 mb-3">Sesiones</h2>
          <div className="space-y-2">
            {sessions.map((s) => (
              <button
                key={s.id}
                onClick={() => onEditSession(s)}
                className="w-full text-left bg-white border border-gray-100 rounded-xl p-3 md:p-4 shadow-sm hover:border-blue-200 transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-gray-700">
                      {format(new Date(s.date), "d MMM yyyy", { locale: es })}
                    </p>
                    <p className="text-sm text-gray-400 truncate">{s.notes || 'Sin notas'}</p>
                    <div className="flex items-center gap-2 text-xs text-gray-400 mt-1">
                      {s.hours > 0 && <span>{s.hours}h</span>}
                      {s.tokenCost > 0 && <span>tokens: ${s.tokenCost}{!s.tokenCostIsApi ? ' (ref)' : ''}</span>}
                    </div>
                  </div>
                  <p className="text-sm font-semibold text-green-600 whitespace-nowrap shrink-0">
                    {formatCurrency(sessionTotal(s))}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
