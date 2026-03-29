# Template: App React + localStorage (sin backend)

Este documento explica como replicar este proyecto para un cliente o para otro uso. Es un template de app personal/interna con persistencia local.

## Que es

Una single-page app en React que:
- Guarda datos en localStorage (sin servidor, sin base de datos)
- Se deploya gratis en Vercel
- Es instalable como PWA en celular
- Tiene diseño mobile-first con bottom nav
- UI en español

## Como duplicar

### 1. Crear proyecto nuevo
```bash
mkdir mi-nueva-app && cd mi-nueva-app
npx create-vite@latest . --template react-ts
npm install
npm install -D tailwindcss @tailwindcss/vite
npm install lucide-react date-fns nanoid
npm install -D vitest @testing-library/react @testing-library/jest-dom jsdom
```

### 2. Configurar Tailwind v4
En `vite.config.ts`:
```ts
/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: { globals: true, environment: 'jsdom', setupFiles: './src/test-setup.ts' },
})
```

En `src/index.css`:
```css
@import "tailwindcss";
```

### 3. Estructura de archivos
```
src/
├── App.tsx                    # Layout: sidebar (desktop) + bottom nav (mobile)
├── main.tsx                   # Entry con Provider
├── components/                # Un componente por vista/modal
├── context/AppContext.tsx      # React Context + useReducer + localStorage
├── lib/
│   ├── types.ts               # Interfaces + defaults + schema version
│   ├── storage.ts             # load/save/export/import/migrate
│   └── calculations.ts        # Funciones puras para calculos
└── index.css
```

### 4. Patrones clave

**Persistencia con localStorage:**
```ts
// storage.ts
const KEY = 'mi-app'
export function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return DEFAULT_STATE
    return migrate(JSON.parse(raw))
  } catch {
    return DEFAULT_STATE
  }
}
export function save(state: AppState) {
  try { localStorage.setItem(KEY, JSON.stringify(state)) }
  catch (e) { /* QuotaExceededError */ }
}
```

**Context + auto-save:**
```tsx
// AppContext.tsx
const [state, dispatch] = useReducer(reducer, DEFAULT_STATE, () => load())
useEffect(() => { save(state) }, [state])
```

**Schema migrations:**
```ts
// storage.ts
function migrate(state: AppState): AppState {
  if (state.settings.schemaVersion < 2) {
    // add new fields with defaults
  }
  state.settings.schemaVersion = CURRENT_VERSION
  return state
}
```

**Mobile-first layout:**
```tsx
// App.tsx
<div className="flex flex-col md:flex-row h-screen">
  <aside className="hidden md:flex w-64">  {/* Desktop sidebar */}  </aside>
  <main className="flex-1 pb-20 md:pb-0">  {/* Content */}  </main>
  <nav className="md:hidden fixed bottom-0"> {/* Mobile bottom nav */} </nav>
</div>
```

**Numeros con formato:**
```ts
export function formatCurrency(amount: number): string {
  return '$' + amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}
```

### 5. PWA
En `public/manifest.json`:
```json
{
  "name": "Mi App",
  "short_name": "App",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#f9fafb",
  "theme_color": "#2563eb",
  "icons": [
    { "src": "/icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "/icon-512.png", "sizes": "512x512", "type": "image/png" }
  ]
}
```

En `index.html` agregar:
```html
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
<meta name="theme-color" content="#2563eb" />
<meta name="apple-mobile-web-app-capable" content="yes" />
<link rel="manifest" href="/manifest.json" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
```

### 6. Deploy
```bash
npx vercel --prod
```

### 7. Gotchas / lecciones aprendidas
- `create-vite . ` falla en directorio no vacio. Crear en /tmp y copiar.
- Tailwind v4 usa `@import "tailwindcss"` no `@tailwind base/components/utilities`
- Vitest config necesita `/// <reference types="vitest/config" />` en vite.config.ts
- Mobile layouts: usar `min-w-0 flex-1` para evitar overflow de texto, `shrink-0` para precios
- localStorage es per-browser per-origin. No hay sync entre dispositivos sin export/import manual.
- `safe-area-inset-bottom` para el notch del iPhone en bottom nav
- Para suscripciones globales prorrateadas: calcular on-the-fly, no guardar como sesiones
