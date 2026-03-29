import { useState } from 'react'
import { X } from 'lucide-react'
import { useApp } from '../context/AppContext'

interface ProjectFormProps {
  onClose: () => void
}

export function ProjectForm({ onClose }: ProjectFormProps) {
  const { state, dispatch } = useApp()
  const [name, setName] = useState('')
  const [hourlyRate, setHourlyRate] = useState('')

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return

    dispatch({
      type: 'ADD_PROJECT',
      payload: {
        name: name.trim(),
        hourlyRate: hourlyRate ? Number(hourlyRate) : null,
      },
    })
    onClose()
  }

  return (
    <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-md" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-800">Nuevo Proyecto</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm text-gray-500 mb-1">Nombre del proyecto</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="ej: App Logistica MiPyme"
              autoFocus
            />
          </div>

          <div>
            <label className="block text-sm text-gray-500 mb-1">
              Tarifa por hora (${state.settings.defaultHourlyRate}/h por defecto)
            </label>
            <input
              type="number"
              value={hourlyRate}
              onChange={(e) => setHourlyRate(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder={`${state.settings.defaultHourlyRate}`}
              step="0.01"
              min="0"
            />
          </div>

          <button
            type="submit"
            disabled={!name.trim()}
            className="w-full bg-blue-600 text-white rounded-lg py-2.5 font-medium hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            Crear Proyecto
          </button>
        </form>
      </div>
    </div>
  )
}
