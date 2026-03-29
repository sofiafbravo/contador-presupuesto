# TODOS - Contador de Presupuesto

## Completado (2026-03-29)

- [x] Init proyecto (Vite + React + Tailwind + TypeScript)
- [x] Data layer (localStorage CRUD, export/import, migrations)
- [x] Session form (single form, all costs, CC hook import)
- [x] Project CRUD (crear, archivar, reactivar)
- [x] Dashboard (summary cards, project list, filtros por fecha)
- [x] Project detail (cost breakdown, session list, edit/delete)
- [x] Settings (tarifa, export/import, recurring subs)
- [x] Cobrado/margen per project + total facturado en dashboard
- [x] Suscripciones globales prorrateadas por horas
- [x] Tokens API vs suscripcion (toggle, no suma si es sub)
- [x] Cerrar proyecto (entregado) con seccion en dashboard
- [x] Mobile-first responsive + PWA + deploy Vercel
- [x] Numeros con separadores de mil
- [x] **Seguimiento de cobros**: Payment model, historial de pagos por proyecto, saldo pendiente, cards cobrado/pendiente en Dashboard
- [x] **Fix: Dashboard global subs**: Costo total del Dashboard no incluia subs globales prorrateadas. Ahora usa totalGlobalSubCost()
- [x] **Archivado de sesiones**: Directorio sessions/ con JSONs por sesion para cargar en la app

## Backlog - Proximas prioridades

### P1 - Alta prioridad
- [ ] **Tests unitarios**: 31 tests planificados (storage, calculations, recurring, components). Framework listo (Vitest + RTL).
  - Effort: S (CC: ~10 min)
  - Blocker: ninguno

### P2 - Media prioridad
- [ ] **Charts (Recharts)**: Grafico de gasto por mes (line chart) y desglose por categoria (pie chart) en project detail
  - Effort: M (CC: ~15 min)
  - Depends on: suficientes datos cargados para que tenga sentido visual

- [ ] **Cobrado UI mejorado**: Poder editar cobrado desde el dashboard sin entrar al proyecto
  - Effort: S (CC: ~5 min)

### P3 - Baja prioridad
- [ ] **PDF export**: Boton "Generar Resumen" que crea PDF del proyecto para compartir con clientes
  - Effort: M (CC: ~15 min)
  - Lib: html2pdf.js o jspdf

- [ ] **Duplicar ultima sesion**: Boton "Copiar ultima sesion" que pre-llena el formulario
  - Effort: S (CC: ~3 min)

## Deuda tecnica

- [ ] **Idempotencia en recurring check**: Si abris dos tabs, el check de suscripciones recurrentes podria crear duplicados. Baja probabilidad (tool personal, un tab). Fix: check if entry for sub+month already exists before adding.
- [ ] **localStorage backup automatico**: No hay proteccion contra borrado accidental del browser. El export/import manual es el unico backup. Posible mejora: auto-export a un JSON en disco via una API simple.
- [ ] **Tests de componentes**: Solo hay test plan, no hay tests escritos aun. Los lib/ tests son triviales (pure functions), los component tests necesitan RTL.
- [ ] **Dashboard "Este Mes" no incluye subs globales**: La card "Este Mes" usa monthOverMonth() que solo suma sessionTotal sin subs globales. Menor impacto, pero inconsistente con el costo total.
