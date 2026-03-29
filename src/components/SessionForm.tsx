import { useState, useEffect } from 'react'
import { X, ClipboardPaste } from 'lucide-react'
import { format } from 'date-fns'
import { useApp } from '../context/AppContext'
import { parseClaudeCodeJSON } from '../lib/storage'
import type { Session } from '../lib/types'

interface SessionFormProps {
  onClose: () => void
  editSession?: Session | null
  preselectedProjectId?: string | null
}

export function SessionForm({ onClose, editSession, preselectedProjectId }: SessionFormProps) {
  const { state, dispatch } = useApp()
  const activeProjects = state.projects.filter((p) => p.status === 'active')

  const [projectId, setProjectId] = useState(editSession?.projectId ?? preselectedProjectId ?? '')
  const [date, setDate] = useState(editSession?.date ?? format(new Date(), 'yyyy-MM-dd'))
  const [hours, setHours] = useState(editSession?.hours?.toString() ?? '')
  const [tokenCost, setTokenCost] = useState(editSession?.tokenCost?.toString() ?? '')
  const [tokenCostIsApi, setTokenCostIsApi] = useState(editSession?.tokenCostIsApi ?? false)
  const [subscriptionCost, setSubscriptionCost] = useState(editSession?.subscriptionCost?.toString() ?? '')
  const [subscriptionDetail, setSubscriptionDetail] = useState(editSession?.subscriptionDetail ?? '')
  const [otherCost, setOtherCost] = useState(editSession?.otherCost?.toString() ?? '')
  const [otherDetail, setOtherDetail] = useState(editSession?.otherDetail ?? '')
  const [notes, setNotes] = useState(editSession?.notes ?? '')
  const [ccImport, setCcImport] = useState('')
  const [ccError, setCcError] = useState('')
  const [showImport, setShowImport] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [error, setError] = useState('')

  // Auto-select first project if only one exists
  useEffect(() => {
    if (!projectId && activeProjects.length === 1) {
      setProjectId(activeProjects[0].id)
    }
  }, [activeProjects, projectId])

  function getHourlyRate(): number {
    const project = state.projects.find((p) => p.id === projectId)
    return project?.hourlyRate ?? state.settings.defaultHourlyRate
  }

  function handleImportCC() {
    const result = parseClaudeCodeJSON(ccImport)
    if (result.success && result.data) {
      setDate(result.data.date)
      setHours(result.data.hours.toString())
      setTokenCost(result.data.tokenCost.toString())
      setNotes(result.data.notes)
      setCcError('')
      setShowImport(false)
    } else {
      setCcError(result.error ?? 'Error al importar')
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!projectId) {
      setError('Selecciona un proyecto')
      return
    }

    const h = Number(hours) || 0
    const tc = Number(tokenCost) || 0
    const sc = Number(subscriptionCost) || 0
    const oc = Number(otherCost) || 0

    if (h === 0 && tc === 0 && sc === 0 && oc === 0) {
      setError('Al menos un campo de costo debe ser mayor a 0')
      return
    }

    const sessionData = {
      projectId,
      date,
      hours: h,
      hourlyRateUsed: getHourlyRate(),
      tokenCost: tc,
      tokenCostIsApi: tokenCostIsApi,
      subscriptionCost: sc,
      subscriptionDetail: sc > 0 ? subscriptionDetail : '',
      otherCost: oc,
      otherDetail: oc > 0 ? otherDetail : '',
      notes,
    }

    if (editSession) {
      dispatch({ type: 'EDIT_SESSION', payload: { id: editSession.id, updates: sessionData } })
    } else {
      dispatch({ type: 'ADD_SESSION', payload: sessionData })
    }
    onClose()
  }

  function handleDelete() {
    if (editSession) {
      dispatch({ type: 'DELETE_SESSION', payload: { id: editSession.id } })
      onClose()
    }
  }

  return (
    <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-800">
            {editSession ? 'Editar Sesion' : 'Registrar Sesion'}
          </h2>
          <div className="flex items-center gap-2">
            {!editSession && (
              <button
                onClick={() => setShowImport(!showImport)}
                className="text-gray-400 hover:text-blue-600 p-1"
                title="Importar desde Claude Code"
              >
                <ClipboardPaste size={18} />
              </button>
            )}
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
              <X size={20} />
            </button>
          </div>
        </div>

        {showImport && (
          <div className="mb-4 p-3 bg-blue-50 rounded-lg">
            <label className="block text-sm text-blue-700 mb-1">Pegar JSON de Claude Code</label>
            <textarea
              value={ccImport}
              onChange={(e) => setCcImport(e.target.value)}
              className="w-full border border-blue-200 rounded-lg px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
              rows={4}
              placeholder='{"date":"2026-03-29","hours":2.5,"tokenCost":4.20,"notes":"..."}'
            />
            {ccError && <p className="text-red-500 text-sm mt-1">{ccError}</p>}
            <button
              onClick={handleImportCC}
              className="mt-2 bg-blue-600 text-white text-sm rounded-lg px-4 py-1.5 hover:bg-blue-700"
            >
              Importar
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm text-gray-500 mb-1">Proyecto</label>
            <select
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Seleccionar proyecto...</option>
              {activeProjects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm text-gray-500 mb-1">Fecha</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm text-gray-500 mb-1">
                Horas ({`$${getHourlyRate()}/h`})
              </label>
              <input
                type="number"
                value={hours}
                onChange={(e) => setHours(e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="0"
                step="0.25"
                min="0"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-500 mb-1">Tokens ($)</label>
              <input
                type="number"
                value={tokenCost}
                onChange={(e) => setTokenCost(e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="0"
                step="0.01"
                min="0"
              />
            </div>
          </div>

          {Number(tokenCost) > 0 && (
            <div className="flex items-center gap-3 px-1">
              <button
                type="button"
                onClick={() => setTokenCostIsApi(!tokenCostIsApi)}
                className={`relative w-10 h-5 rounded-full transition-colors ${tokenCostIsApi ? 'bg-blue-600' : 'bg-gray-300'}`}
              >
                <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${tokenCostIsApi ? 'left-5' : 'left-0.5'}`} />
              </button>
              <span className="text-sm text-gray-600">
                {tokenCostIsApi ? 'API (se suma al costo)' : 'Suscripcion (solo referencia, no suma)'}
              </span>
            </div>
          )}

          <div>
            <label className="block text-sm text-gray-500 mb-1">Suscripciones ($)</label>
            <input
              type="number"
              value={subscriptionCost}
              onChange={(e) => setSubscriptionCost(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="0"
              step="0.01"
              min="0"
            />
            {Number(subscriptionCost) > 0 && (
              <input
                type="text"
                value={subscriptionDetail}
                onChange={(e) => setSubscriptionDetail(e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 mt-2 text-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Que suscripciones? ej: Vercel Pro, Supabase"
              />
            )}
          </div>

          <div>
            <label className="block text-sm text-gray-500 mb-1">Otros gastos ($)</label>
            <input
              type="number"
              value={otherCost}
              onChange={(e) => setOtherCost(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="0"
              step="0.01"
              min="0"
            />
            {Number(otherCost) > 0 && (
              <input
                type="text"
                value={otherDetail}
                onChange={(e) => setOtherDetail(e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 mt-2 text-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Que gastos? ej: dominio, iconos premium"
              />
            )}
          </div>

          <div>
            <label className="block text-sm text-gray-500 mb-1">Notas</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              rows={2}
              placeholder="Que hiciste en esta sesion?"
            />
          </div>

          {error && <p className="text-red-500 text-sm">{error}</p>}

          <button
            type="submit"
            className="w-full bg-blue-600 text-white rounded-lg py-2.5 font-medium hover:bg-blue-700 transition-colors"
          >
            {editSession ? 'Guardar Cambios' : 'Guardar Sesion'}
          </button>

          {editSession && (
            <div className="pt-2 border-t border-gray-100">
              {confirmDelete ? (
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-500">Seguro que queres eliminar esta sesion?</span>
                  <button onClick={handleDelete} className="text-red-600 text-sm font-medium hover:text-red-700">Confirmar</button>
                  <button onClick={() => setConfirmDelete(false)} className="text-gray-500 text-sm hover:text-gray-700">Cancelar</button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="text-red-500 text-sm hover:text-red-700"
                >
                  Eliminar sesion
                </button>
              )}
            </div>
          )}
        </form>
      </div>
    </div>
  )
}
