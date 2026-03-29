import { createContext, useContext, useReducer, useEffect, type ReactNode } from 'react'
import { nanoid } from 'nanoid'
import type { AppState, Project, Session, Payment, RecurringSubscription, Settings } from '../lib/types'
import { DEFAULT_STATE } from '../lib/types'
import { load, save } from '../lib/storage'
import { checkRecurring } from '../lib/recurring'

type Action =
  | { type: 'ADD_PROJECT'; payload: { name: string; hourlyRate: number | null } }
  | { type: 'ARCHIVE_PROJECT'; payload: { id: string } }
  | { type: 'REACTIVATE_PROJECT'; payload: { id: string } }
  | { type: 'UPDATE_PROJECT'; payload: { id: string; updates: Partial<Project> } }
  | { type: 'ADD_SESSION'; payload: Omit<Session, 'id'> }
  | { type: 'EDIT_SESSION'; payload: { id: string; updates: Partial<Session> } }
  | { type: 'DELETE_SESSION'; payload: { id: string } }
  | { type: 'ADD_PAYMENT'; payload: Omit<Payment, 'id'> }
  | { type: 'DELETE_PAYMENT'; payload: { id: string } }
  | { type: 'ADD_RECURRING'; payload: Omit<RecurringSubscription, 'id'> }
  | { type: 'UPDATE_RECURRING'; payload: { id: string; updates: Partial<RecurringSubscription> } }
  | { type: 'DELETE_RECURRING'; payload: { id: string } }
  | { type: 'UPDATE_SETTINGS'; payload: Partial<Settings> }
  | { type: 'IMPORT_STATE'; payload: AppState }
  | { type: 'APPLY_RECURRING'; payload: { sessions: Session[]; subs: RecurringSubscription[] } }

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'ADD_PROJECT':
      return {
        ...state,
        projects: [
          ...state.projects,
          {
            id: nanoid(),
            name: action.payload.name,
            createdAt: new Date().toISOString(),
            status: 'active',
            hourlyRate: action.payload.hourlyRate,
            charged: null,
          },
        ],
      }
    case 'ARCHIVE_PROJECT':
      return {
        ...state,
        projects: state.projects.map((p) =>
          p.id === action.payload.id ? { ...p, status: 'completed' as const } : p
        ),
      }
    case 'REACTIVATE_PROJECT':
      return {
        ...state,
        projects: state.projects.map((p) =>
          p.id === action.payload.id ? { ...p, status: 'active' as const } : p
        ),
      }
    case 'UPDATE_PROJECT':
      return {
        ...state,
        projects: state.projects.map((p) =>
          p.id === action.payload.id ? { ...p, ...action.payload.updates } : p
        ),
      }
    case 'ADD_SESSION':
      return {
        ...state,
        sessions: [...state.sessions, { ...action.payload, id: nanoid() }],
      }
    case 'EDIT_SESSION':
      return {
        ...state,
        sessions: state.sessions.map((s) =>
          s.id === action.payload.id ? { ...s, ...action.payload.updates } : s
        ),
      }
    case 'DELETE_SESSION':
      return {
        ...state,
        sessions: state.sessions.filter((s) => s.id !== action.payload.id),
      }
    case 'ADD_PAYMENT':
      return {
        ...state,
        payments: [...state.payments, { ...action.payload, id: nanoid() }],
      }
    case 'DELETE_PAYMENT':
      return {
        ...state,
        payments: state.payments.filter((p) => p.id !== action.payload.id),
      }
    case 'ADD_RECURRING':
      return {
        ...state,
        recurringSubscriptions: [
          ...state.recurringSubscriptions,
          { ...action.payload, id: nanoid() },
        ],
      }
    case 'UPDATE_RECURRING':
      return {
        ...state,
        recurringSubscriptions: state.recurringSubscriptions.map((r) =>
          r.id === action.payload.id ? { ...r, ...action.payload.updates } : r
        ),
      }
    case 'DELETE_RECURRING':
      return {
        ...state,
        recurringSubscriptions: state.recurringSubscriptions.filter(
          (r) => r.id !== action.payload.id
        ),
      }
    case 'UPDATE_SETTINGS':
      return {
        ...state,
        settings: { ...state.settings, ...action.payload },
      }
    case 'IMPORT_STATE':
      return action.payload
    case 'APPLY_RECURRING':
      return {
        ...state,
        sessions: [...state.sessions, ...action.payload.sessions],
        recurringSubscriptions: state.recurringSubscriptions.map((r) => {
          const updated = action.payload.subs.find((u) => u.id === r.id)
          return updated ?? r
        }),
      }
    default:
      return state
  }
}

interface AppContextValue {
  state: AppState
  dispatch: React.Dispatch<Action>
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, DEFAULT_STATE, () => {
    const loaded = load()

    // Check recurring subscriptions on load
    const { newSessions, updatedSubs } = checkRecurring(loaded.recurringSubscriptions)
    if (newSessions.length > 0) {
      return {
        ...loaded,
        sessions: [...loaded.sessions, ...newSessions],
        recurringSubscriptions: loaded.recurringSubscriptions.map((r) => {
          const updated = updatedSubs.find((u) => u.id === r.id)
          return updated ?? r
        }),
      }
    }

    return loaded
  })

  // Persist to localStorage on every state change
  useEffect(() => {
    save(state)
  }, [state])

  return (
    <AppContext.Provider value={{ state, dispatch }}>
      {children}
    </AppContext.Provider>
  )
}

export function useApp() {
  const context = useContext(AppContext)
  if (!context) throw new Error('useApp must be used within AppProvider')
  return context
}
