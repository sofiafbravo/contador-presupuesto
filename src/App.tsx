import { useState } from 'react'
import { LayoutDashboard, Settings as SettingsIcon, Plus, FolderOpen } from 'lucide-react'
import { useApp } from './context/AppContext'
import { Dashboard } from './components/Dashboard'
import { ProjectDetail } from './components/ProjectDetail'
import { ProjectCard } from './components/ProjectCard'
import { SessionForm } from './components/SessionForm'
import { ProjectForm } from './components/ProjectForm'
import { Settings } from './components/Settings'
import type { Session } from './lib/types'

type View = 'dashboard' | 'projects' | 'settings'

function App() {
  const { state } = useApp()
  const [view, setView] = useState<View>('dashboard')
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null)
  const [showSessionForm, setShowSessionForm] = useState(false)
  const [showProjectForm, setShowProjectForm] = useState(false)
  const [editSession, setEditSession] = useState<Session | null>(null)

  const activeProjects = state.projects.filter((p) => p.status === 'active')

  function handleNewSession() {
    setEditSession(null)
    setShowSessionForm(true)
  }

  function handleEditSession(session: Session) {
    setEditSession(session)
    setShowSessionForm(true)
  }

  function handleSelectProject(id: string) {
    setSelectedProjectId(id)
    setView('dashboard')
  }

  // Mobile: projects list view
  const projectsListView = (
    <div className="p-4">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-bold text-gray-800">Proyectos</h1>
        <button
          onClick={() => setShowProjectForm(true)}
          className="bg-blue-600 text-white rounded-lg px-3 py-1.5 text-sm font-medium flex items-center gap-1 hover:bg-blue-700"
        >
          <Plus size={16} /> Nuevo
        </button>
      </div>
      <div className="space-y-1">
        {activeProjects.map((p) => (
          <ProjectCard
            key={p.id}
            projectId={p.id}
            isSelected={false}
            onClick={() => handleSelectProject(p.id)}
          />
        ))}
      </div>
    </div>
  )

  return (
    <div className="flex flex-col md:flex-row h-screen bg-gray-50">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 bg-white border-r border-gray-100 flex-col shrink-0">
        <div className="p-4 border-b border-gray-100">
          <h1 className="text-lg font-bold text-gray-800">Presupuesto</h1>
          <p className="text-xs text-gray-400">Costos por proyecto</p>
        </div>

        <nav className="p-2">
          <button
            onClick={() => { setView('dashboard'); setSelectedProjectId(null) }}
            className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm ${
              view === 'dashboard' && !selectedProjectId
                ? 'bg-blue-50 text-blue-700 font-medium'
                : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            <LayoutDashboard size={18} /> Dashboard
          </button>
          <button
            onClick={() => { setView('settings'); setSelectedProjectId(null) }}
            className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm ${
              view === 'settings'
                ? 'bg-blue-50 text-blue-700 font-medium'
                : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            <SettingsIcon size={18} /> Configuracion
          </button>
        </nav>

        <div className="flex-1 overflow-y-auto border-t border-gray-100 mt-2">
          <div className="px-4 py-2 flex items-center justify-between">
            <span className="text-xs text-gray-400 uppercase tracking-wide">Proyectos</span>
            <button
              onClick={() => setShowProjectForm(true)}
              className="text-blue-600 hover:text-blue-700"
            >
              <Plus size={16} />
            </button>
          </div>
          {activeProjects.map((p) => (
            <ProjectCard
              key={p.id}
              projectId={p.id}
              isSelected={selectedProjectId === p.id}
              onClick={() => handleSelectProject(p.id)}
            />
          ))}
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto pb-20 md:pb-0">
        {view === 'settings' ? (
          <Settings />
        ) : view === 'projects' && !selectedProjectId ? (
          projectsListView
        ) : selectedProjectId ? (
          <ProjectDetail
            projectId={selectedProjectId}
            onBack={() => { setSelectedProjectId(null); setView('projects') }}
            onEditSession={handleEditSession}
            onNewSession={handleNewSession}
          />
        ) : (
          <Dashboard onCreateProject={() => setShowProjectForm(true)} />
        )}
      </main>

      {/* Floating Add Button */}
      {view !== 'settings' && activeProjects.length > 0 && (
        <button
          onClick={handleNewSession}
          className="fixed bottom-24 md:bottom-6 right-4 md:right-6 bg-blue-600 text-white w-14 h-14 rounded-full shadow-lg flex items-center justify-center hover:bg-blue-700 transition-colors z-40"
          title="Registrar sesion"
        >
          <Plus size={24} />
        </button>
      )}

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 flex items-center justify-around py-2 px-4 z-30 safe-area-bottom">
        <NavButton
          icon={<LayoutDashboard size={22} />}
          label="Dashboard"
          active={view === 'dashboard' && !selectedProjectId}
          onClick={() => { setView('dashboard'); setSelectedProjectId(null) }}
        />
        <NavButton
          icon={<FolderOpen size={22} />}
          label="Proyectos"
          active={view === 'projects' || !!selectedProjectId}
          onClick={() => { setView('projects'); setSelectedProjectId(null) }}
        />
        <NavButton
          icon={<SettingsIcon size={22} />}
          label="Config"
          active={view === 'settings'}
          onClick={() => { setView('settings'); setSelectedProjectId(null) }}
        />
      </nav>

      {/* Modals */}
      {showSessionForm && (
        <SessionForm
          onClose={() => { setShowSessionForm(false); setEditSession(null) }}
          editSession={editSession}
          preselectedProjectId={selectedProjectId}
        />
      )}
      {showProjectForm && (
        <ProjectForm onClose={() => setShowProjectForm(false)} />
      )}
    </div>
  )
}

function NavButton({ icon, label, active, onClick }: {
  icon: React.ReactNode
  label: string
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      className={`flex flex-col items-center gap-0.5 px-4 py-1 rounded-lg transition-colors ${
        active ? 'text-blue-600' : 'text-gray-400'
      }`}
    >
      {icon}
      <span className="text-[10px] font-medium">{label}</span>
    </button>
  )
}

export default App
