import type { AppState } from './types'
import { DEFAULT_STATE, CURRENT_SCHEMA_VERSION } from './types'

const STORAGE_KEY = 'contador-presupuesto'

export function load(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ...DEFAULT_STATE }

    const parsed = JSON.parse(raw) as Partial<AppState>
    const state = {
      projects: parsed.projects ?? [],
      sessions: parsed.sessions ?? [],
      payments: parsed.payments ?? [],
      recurringSubscriptions: parsed.recurringSubscriptions ?? [],
      settings: {
        defaultHourlyRate: parsed.settings?.defaultHourlyRate ?? DEFAULT_STATE.settings.defaultHourlyRate,
        schemaVersion: parsed.settings?.schemaVersion ?? 0,
      },
    }

    return migrate(state)
  } catch {
    console.warn('Datos corruptos en localStorage. Usando valores por defecto.')
    return { ...DEFAULT_STATE }
  }
}

export function save(state: AppState): { success: boolean; error?: string } {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    return { success: true }
  } catch (e) {
    if (e instanceof DOMException && e.name === 'QuotaExceededError') {
      return { success: false, error: 'Almacenamiento lleno. Exporta y limpia proyectos completados.' }
    }
    return { success: false, error: 'Error al guardar datos.' }
  }
}

export function exportJSON(state: AppState): string {
  return JSON.stringify(state, null, 2)
}

export function importJSON(jsonStr: string): { success: boolean; state?: AppState; error?: string } {
  if (!jsonStr.trim()) {
    return { success: false, error: 'Archivo vacio.' }
  }

  try {
    const parsed = JSON.parse(jsonStr)

    if (!parsed || typeof parsed !== 'object') {
      return { success: false, error: 'Formato JSON invalido.' }
    }

    // Validate expected structure
    if (!Array.isArray(parsed.projects) || !Array.isArray(parsed.sessions)) {
      return { success: false, error: 'Estructura de datos no reconocida. Se esperan campos "projects" y "sessions".' }
    }

    const state: AppState = {
      projects: parsed.projects ?? [],
      sessions: parsed.sessions ?? [],
      payments: parsed.payments ?? [],
      recurringSubscriptions: parsed.recurringSubscriptions ?? [],
      settings: {
        defaultHourlyRate: parsed.settings?.defaultHourlyRate ?? DEFAULT_STATE.settings.defaultHourlyRate,
        schemaVersion: parsed.settings?.schemaVersion ?? 0,
      },
    }

    return { success: true, state: migrate(state) }
  } catch {
    return { success: false, error: 'Archivo JSON invalido.' }
  }
}

export function parseClaudeCodeJSON(jsonStr: string): {
  success: boolean
  data?: { date: string; hours: number; tokenCost: number; notes: string }
  error?: string
} {
  try {
    const parsed = JSON.parse(jsonStr)
    if (!parsed || typeof parsed !== 'object') {
      return { success: false, error: 'Formato invalido.' }
    }
    return {
      success: true,
      data: {
        date: parsed.date ?? new Date().toISOString().slice(0, 10),
        hours: Number(parsed.hours) || 0,
        tokenCost: Number(parsed.tokenCost) || 0,
        notes: parsed.notes ?? '',
      },
    }
  } catch {
    return { success: false, error: 'JSON invalido. Revisa el formato.' }
  }
}

function migrate(state: AppState): AppState {
  const current = { ...state }

  // v1 → v2: add tokenCostIsApi field to sessions (default false = subscription)
  if (current.settings.schemaVersion < 2) {
    current.sessions = current.sessions.map((s) => ({
      ...s,
      tokenCostIsApi: (s as unknown as Record<string, unknown>).tokenCostIsApi === true,
    }))
  }

  // v2 → v3: add payments array
  if (current.settings.schemaVersion < 3) {
    current.payments = current.payments ?? []
  }

  current.settings.schemaVersion = CURRENT_SCHEMA_VERSION
  return current
}
