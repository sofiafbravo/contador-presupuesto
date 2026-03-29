import { useState } from 'react'
import { Download, Upload, Plus, Trash2, Pause, Play } from 'lucide-react'
import { format } from 'date-fns'
import { useApp } from '../context/AppContext'
import { exportJSON, importJSON } from '../lib/storage'
import { formatCurrency } from '../lib/calculations'

export function Settings() {
  const { state, dispatch } = useApp()
  const [hourlyRate, setHourlyRate] = useState(state.settings.defaultHourlyRate.toString())
  const [importError, setImportError] = useState('')
  const [importSuccess, setImportSuccess] = useState(false)
  const [newSubName, setNewSubName] = useState('')
  const [newSubAmount, setNewSubAmount] = useState('')
  const [newSubProject, setNewSubProject] = useState('')
  const [showNewSub, setShowNewSub] = useState(false)

  function handleSaveRate() {
    const rate = Number(hourlyRate)
    if (rate > 0) {
      dispatch({ type: 'UPDATE_SETTINGS', payload: { defaultHourlyRate: rate } })
    }
  }

  function handleExport() {
    const json = exportJSON(state)
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `contador-presupuesto-${format(new Date(), 'yyyy-MM-dd')}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = () => {
      const result = importJSON(reader.result as string)
      if (result.success && result.state) {
        dispatch({ type: 'IMPORT_STATE', payload: result.state })
        setImportSuccess(true)
        setImportError('')
        setTimeout(() => setImportSuccess(false), 3000)
      } else {
        setImportError(result.error ?? 'Error al importar')
        setImportSuccess(false)
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  function handleAddRecurring() {
    if (!newSubName.trim() || !newSubAmount || !newSubProject) return

    dispatch({
      type: 'ADD_RECURRING',
      payload: {
        projectId: newSubProject === '__global__' ? null : newSubProject,
        name: newSubName.trim(),
        amount: Number(newSubAmount),
        active: true,
        lastAddedMonth: format(new Date(), 'yyyy-MM'),
      },
    })
    setNewSubName('')
    setNewSubAmount('')
    setNewSubProject('')
    setShowNewSub(false)
  }

  const activeProjects = state.projects.filter((p) => p.status === 'active')

  return (
    <div className="p-6 max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Configuracion</h1>

      {/* Hourly Rate */}
      <section className="mb-8">
        <h2 className="text-lg font-semibold text-gray-700 mb-3">Tarifa por hora (por defecto)</h2>
        <div className="flex items-center gap-3">
          <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden">
            <span className="px-3 text-gray-400">$</span>
            <input
              type="number"
              value={hourlyRate}
              onChange={(e) => setHourlyRate(e.target.value)}
              className="py-2 pr-3 w-24 text-gray-800 focus:outline-none"
              step="0.01"
              min="0"
            />
          </div>
          <button
            onClick={handleSaveRate}
            className="bg-blue-600 text-white rounded-lg px-4 py-2 text-sm font-medium hover:bg-blue-700 transition-colors"
          >
            Guardar
          </button>
        </div>
      </section>

      {/* Export / Import */}
      <section className="mb-8">
        <h2 className="text-lg font-semibold text-gray-700 mb-3">Datos</h2>
        <div className="flex items-center gap-3">
          <button
            onClick={handleExport}
            className="flex items-center gap-2 border border-gray-200 rounded-lg px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
          >
            <Download size={16} /> Exportar JSON
          </button>
          <label className="flex items-center gap-2 border border-gray-200 rounded-lg px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer">
            <Upload size={16} /> Importar JSON
            <input type="file" accept=".json" onChange={handleImport} className="hidden" />
          </label>
        </div>
        {importError && <p className="text-red-500 text-sm mt-2">{importError}</p>}
        {importSuccess && <p className="text-green-600 text-sm mt-2">Datos importados correctamente!</p>}
      </section>

      {/* Recurring Subscriptions */}
      <section className="mb-8">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold text-gray-700">Suscripciones Recurrentes</h2>
          <button
            onClick={() => setShowNewSub(!showNewSub)}
            className="text-blue-600 hover:text-blue-700 text-sm flex items-center gap-1"
          >
            <Plus size={16} /> Agregar
          </button>
        </div>

        {showNewSub && (
          <div className="bg-gray-50 rounded-xl p-4 mb-3 space-y-3">
            <input
              type="text"
              value={newSubName}
              onChange={(e) => setNewSubName(e.target.value)}
              placeholder="Nombre (ej: Vercel Pro)"
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <div className="flex gap-3">
              <input
                type="number"
                value={newSubAmount}
                onChange={(e) => setNewSubAmount(e.target.value)}
                placeholder="Monto mensual ($)"
                className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                step="0.01"
                min="0"
              />
              <select
                value={newSubProject}
                onChange={(e) => setNewSubProject(e.target.value)}
                className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Proyecto...</option>
                <option value="__global__">Global (prorratear por horas)</option>
                {activeProjects.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
            <button
              onClick={handleAddRecurring}
              disabled={!newSubName.trim() || !newSubAmount || !newSubProject}

              className="bg-blue-600 text-white rounded-lg px-4 py-2 text-sm font-medium hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Agregar Suscripcion
            </button>
          </div>
        )}

        {state.recurringSubscriptions.length === 0 ? (
          <p className="text-sm text-gray-400">No hay suscripciones recurrentes.</p>
        ) : (
          <div className="space-y-2">
            {state.recurringSubscriptions.map((sub) => {
              const project = state.projects.find((p) => p.id === sub.projectId)
              return (
                <div key={sub.id} className="flex items-center justify-between bg-white border border-gray-100 rounded-xl p-3 shadow-sm">
                  <div>
                    <p className="text-sm font-medium text-gray-700">{sub.name}</p>
                    <p className="text-xs text-gray-400">
                      {sub.projectId === null ? 'Global (prorrateado por horas)' : project?.name ?? 'Proyecto eliminado'}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-semibold text-gray-700">{formatCurrency(sub.amount)}/mes</span>
                    <button
                      onClick={() =>
                        dispatch({ type: 'UPDATE_RECURRING', payload: { id: sub.id, updates: { active: !sub.active } } })
                      }
                      className={`p-1.5 rounded-lg ${sub.active ? 'text-green-600 hover:bg-green-50' : 'text-gray-400 hover:bg-gray-50'}`}
                      title={sub.active ? 'Pausar' : 'Reactivar'}
                    >
                      {sub.active ? <Play size={16} /> : <Pause size={16} />}
                    </button>
                    <button
                      onClick={() => dispatch({ type: 'DELETE_RECURRING', payload: { id: sub.id } })}
                      className="text-red-400 hover:text-red-600 p-1.5 rounded-lg hover:bg-red-50"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* Project Management */}
      <section className="mb-8">
        <h2 className="text-lg font-semibold text-gray-700 mb-3">Proyectos</h2>
        {state.projects.map((p) => (
          <div key={p.id} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
            <div>
              <span className="text-sm text-gray-700">{p.name}</span>
              <span className={`ml-2 text-xs px-2 py-0.5 rounded-full ${
                p.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
              }`}>
                {p.status === 'active' ? 'Activo' : 'Archivado'}
              </span>
            </div>
            <button
              onClick={() =>
                dispatch({
                  type: p.status === 'active' ? 'ARCHIVE_PROJECT' : 'REACTIVATE_PROJECT',
                  payload: { id: p.id },
                })
              }
              className="text-sm text-blue-600 hover:text-blue-700"
            >
              {p.status === 'active' ? 'Archivar' : 'Reactivar'}
            </button>
          </div>
        ))}
      </section>
    </div>
  )
}
