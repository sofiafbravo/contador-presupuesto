# Contador de Presupuesto

Personal project cost tracker for a freelance developer. Tracks hours, AI token costs, subscriptions, and misc expenses per project.

**Live:** https://contador-presupuesto.vercel.app

## Stack

- React 18 + TypeScript
- Vite
- Tailwind CSS v4
- lucide-react (icons)
- date-fns (dates)
- nanoid (IDs)
- localStorage (persistence, schema v3)
- Vitest + React Testing Library (tests)

## Commands

- `npm run dev` — Start dev server
- `npm run build` — Build for production
- `npm test` — Run tests with Vitest
- `npx vercel --prod` — Deploy to Vercel

## Architecture

```
src/
├── App.tsx                    # Layout: desktop sidebar + mobile bottom nav
├── main.tsx                   # Entry with AppProvider
├── components/
│   ├── Dashboard.tsx          # Summary cards, date filters, project list (active + closed)
│   ├── ProjectDetail.tsx      # Cost breakdown, cobrado/margen, pagos/saldo, sessions, close project
│   ├── ProjectCard.tsx        # Sidebar project item
│   ├── SessionForm.tsx        # Create/edit session, CC hook import, API vs sub toggle
│   ├── ProjectForm.tsx        # Create project modal (name + rate)
│   ├── Settings.tsx           # Rate, export/import, recurring subs (project + global)
│   └── EmptyState.tsx         # Reusable empty state
├── context/
│   └── AppContext.tsx          # React Context + useReducer, localStorage persist
├── lib/
│   ├── types.ts               # TypeScript interfaces, schema version, defaults
│   ├── storage.ts             # localStorage CRUD, export/import, migrations
│   ├── calculations.ts        # sessionTotal, projectTotal, monthOverMonth, allocateGlobalSubs, totalGlobalSubCost
│   ├── recurring.ts           # Auto-add recurring subs on app load
│   └── __tests__/             # Unit tests (planned)
└── index.css                  # Tailwind imports + safe-area
```

## Data Model

All data in localStorage. totalCost always derived, never stored. hourlyRateUsed is snapshot per session.

- `projects[]` — id, name, createdAt, status (active|completed), hourlyRate, charged
- `payments[]` — id, projectId, date, amount, note (payment tracking per project)
- `sessions[]` — id, projectId, date, hours, hourlyRateUsed, tokenCost, **tokenCostIsApi**, subscriptionCost, subscriptionDetail, otherCost, otherDetail, notes
- `recurringSubscriptions[]` — id, projectId (null = global prorate), name, amount, active, lastAddedMonth
- `settings` — defaultHourlyRate, schemaVersion (current: 3)

### Key behaviors
- **tokenCostIsApi**: false = subscription (reference only, no cost). true = API pay-per-use (sums to cost)
- **Global subs (projectId=null)**: Prorated across projects by hours worked per month
- **Schema migrations**: Run on load. v1→v2 added tokenCostIsApi (defaults false). v2→v3 added payments[]
- **Payments**: charged = monto facturado al cliente. payments[] = cobros reales. Saldo pendiente = charged - sum(payments)
- **Recurring subs**: On app load, check if months are missing, auto-create session entries

## Design

- Light theme, finance-app style (rounded cards, clean white bg)
- Mobile-first: bottom nav (Dashboard / Proyectos / Config)
- Desktop: sidebar navigation
- Spanish UI labels, English code
- Numbers with thousand separators (toLocaleString)
- Floating "+" button for session registration
- PWA installable on phone

## Testing

Run `npx vitest` or `npm test`.
Framework: Vitest + React Testing Library + jsdom.
Tests in `__tests__/` directories next to the code they test.
