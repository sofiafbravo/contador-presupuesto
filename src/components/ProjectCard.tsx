import { FolderOpen } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { projectTotal, formatCurrency } from '../lib/calculations'

interface ProjectCardProps {
  projectId: string
  isSelected: boolean
  onClick: () => void
}

export function ProjectCard({ projectId, isSelected, onClick }: ProjectCardProps) {
  const { state } = useApp()
  const project = state.projects.find((p) => p.id === projectId)
  if (!project) return null

  const sessions = state.sessions.filter((s) => s.projectId === projectId)
  const total = projectTotal(sessions)

  return (
    <button
      onClick={onClick}
      className={`w-full text-left px-4 py-3 flex items-center gap-3 transition-colors ${
        isSelected
          ? 'bg-blue-50 border-r-2 border-blue-600'
          : 'hover:bg-gray-50'
      }`}
    >
      <FolderOpen size={18} className={isSelected ? 'text-blue-600' : 'text-gray-400'} />
      <div className="flex-1 min-w-0">
        <p className={`text-sm font-medium truncate ${isSelected ? 'text-blue-700' : 'text-gray-700'}`}>
          {project.name}
        </p>
        <p className="text-xs text-gray-400">{sessions.length} sesiones</p>
      </div>
      <span className={`text-sm font-semibold ${isSelected ? 'text-blue-600' : 'text-green-600'}`}>
        {formatCurrency(total)}
      </span>
    </button>
  )
}
