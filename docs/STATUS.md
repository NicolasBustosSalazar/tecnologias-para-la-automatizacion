# Estado del Proyecto (`STATUS.md`)

- **Proyecto:** Plataforma Web Interactiva — Tecnologías para la Automatización (ex Teoría de Control)
- **Última actualización:** 2026-12-28
- **Clasificación del trabajo:** Nivel 3 (Sistema completo)
- **Etapa actual del ciclo de vida:** **Etapa 4 (Implementación por módulo) — Módulo 2 (`nucleo-matematico-base`) en pausa de revisión esperando aprobación explícita (`APROBADO: nucleo-matematico-base`)**
- **Repositorio Git:** Rama activa `feature/nucleo-ui-navegacion-nucleo-matematico-base` creada desde `main` (`https://github.com/NicolasBustosSalazar/tecnologias-para-la-automatizacion`; `npm.cmd` obligatorio en Windows/PowerShell por `ExecutionPolicy`)
- **Código de producto:** Módulos 0 (`andamiaje-ci`) y 1 (`landing-shell`) en `main`; Módulo 2 (`nucleo-matematico-base`) implementado en su rama (`49/49` tests pasando en `6` suites; **100%** de cobertura por archivo en `src/core/math/**/*.ts`; `lint`, `typecheck`, `test:coverage`, `build` y `npm audit` = 0 vulnerabilidades en verde)

---

## 1. Estado de Documentación y Puertas de Aprobación

| Artefacto | Ruta | Versión | Estado | Puerta |
| :--- | :--- | :---: | :--- | :--- |
| SRS | `docs/SRS.md` | `1.0.0` | **Aprobado** (`RF-01`..`RF-31`, `RNF-01`..`RNF-06`, `SUP-01`..`SUP-07`, `CT-01`..`CT-14`) | `APROBADO: requisitos` (Cerrada) |
| Casos de Uso | `docs/casos-de-uso/casos-de-uso-v1.md` | `1.0.0` | **Aprobado** (`CU-01`..`CU-15` y matriz RF -> CU) | `APROBADO: requisitos` (Cerrada) |
| Reglas del proyecto | `.agents/rules/proyecto.md` | — | **Vigente** (inglés técnico en código, español UI/docs/slugs, GitHub Actions, `npm.cmd`) | Confirmado |
| ADR-001 | `docs/adr/ADR-001-arquitectura-y-motor-matematico.md` | — | **Aceptado** (inmutable: SPA React+TS+Vite, motor puro `src/core/math/`, Zustand) | `APROBADO: diseño` (Cerrada) |
| ADR-002 | `docs/adr/ADR-002-graficos-animados-editor-bloques-ui.md` | — | **Aceptado** (inmutable: SVG propios + `d3-scale`, `@xyflow/react`, KaTeX `trust:false`, Tailwind) | `APROBADO: diseño` (Cerrada) |
| Modelo de datos | `docs/diseno/modelo-de-datos-y-contratos-internos.md` | `1.0.0` | **Aprobado** (`ParametricRationalFunction`, `CalculationStep`, `CtrlProjFileV1`, contratos completos) | `APROBADO: diseño` (Cerrada) |
| Seguridad y amenazas | `docs/diseno/seguridad-y-amenazas.md` | `1.0.0` | **Aprobado** (`SEC-01`..`SEC-05`, gramática léxica cerrada por contexto) | `APROBADO: diseño` (Cerrada) |
| Plan `nucleo-ui-navegacion` | `docs/planes/2026-12-28-plan-nucleo-ui-navegacion.md` | `1.0.0` | **Aprobado** (`@fontsource/inter` confirmado; SVG propios sin librería externa de íconos) | `APROBADO: plan nucleo-ui-navegacion` (Cerrada) |
| Matriz de pruebas | `docs/pruebas/matriz-trazabilidad.md` | — | **Actualizada** (`RF-01`, `RF-03`, `SEC-01`, `SEC-02`, `SEC-05`, `RNF-06` pasando; `RF-04`, `RF-31` motor en verde; `49/49` tests) | Actualizar por módulo |
| Reporte Módulo 0 | `docs/reportes/2026-12-28-nucleo-ui-navegacion-andamiaje-ci.md` | — | **Aprobado e integrado en `main`** | `APROBADO: andamiaje-ci` (Cerrada) |
| Reporte Módulo 1 | `docs/reportes/2026-12-28-nucleo-ui-navegacion-landing-shell.md` | — | **Aprobado e integrado en `main`** | `APROBADO: landing-shell` (Cerrada) |
| Reporte Módulo 2 | `docs/reportes/2026-12-28-nucleo-ui-navegacion-nucleo-matematico-base.md` | — | **En pausa de revisión** (`49/49` tests, 100% cobertura en `src/core/math/**`) | Pendiente `APROBADO: nucleo-matematico-base` |

---

## 2. Módulos Realizados y Pendientes

1. **Feature `nucleo-ui-navegacion` (`docs/planes/2026-12-28-plan-nucleo-ui-navegacion.md` `v1.0.0`):**
   - **Módulo 0 `andamiaje-ci`** — **Hecho** (aprobado e integrado en `main`, `2026-12-28`; Vite `8.4.6`, React `19.3.1`, TypeScript `6.0.3`, Tailwind `4.3.5`, `@fontsource/inter` `6.0.1`, KaTeX `0.19.4`, Zustand `5.1.1`, ESLint `10.17.0`, Vitest `5.1.2`, CI `.github/workflows/ci.yml`).
   - **Módulo 1 `landing-shell`** — **Hecho** (aprobado e integrado en `main`, `2026-12-28`; `LandingPage`, `AppHeader`, `ModeWorkspaceShell`, `StepViewContainer`, `AppIcons` SVG propios, `useControlStore` slice UI; CI `#52314557495` en verde).
   - **Módulo 2 `nucleo-matematico-base`** — **En pausa de revisión** (`feature/nucleo-ui-navegacion-nucleo-matematico-base`, `src/core/math/types.ts`, `polynomial/{operations,parametric,latex}.ts`, `parser/{tokenizer,parser,toRational}.ts`, `radiography.ts`, umbral 100% por archivo en `src/core/math/**/*.ts` activo en `vite.config.ts`, `TC-02-01`..`TC-02-06` pasando).
   - **Módulo 3 `estado-catalogo-persistencia`** — **Siguiente módulo (bloqueado hasta aprobar Módulo 2)** (`RF-02`, 12 presets, `localStorage`, `.ctrlproj`, exportación SVG/PNG).
   - **Módulo 4 `ingreso-directo-radiografia`** — `Pendiente` (`RF-31`, `RF-04`, `SUP-03`).
   - **Módulo 5 `ayuda-contextual-leyendas`** — `Pendiente` (`RF-05`, `HelpDrawer`, `HelpTrigger`, `ChartLegendBar`).
2. **Feature `modo-academico`:** `algebra-bloques`, `residuos-til`, `estabilidad-routh`, `lugar-raices`, `respuesta-transitoria`, `modo-integrador` — `Pendiente de planificar` (tras cerrar `nucleo-ui-navegacion`).
3. **Feature `modo-simulacion-control`:** `estrategias-control`, `escenarios-fisicos` — `Pendiente de planificar`.

---

## 3. Decisiones Abiertas, Deuda Técnica y Bloqueos

- **Bloqueo de proceso (Regla Global 6):** Esperando revisión del usuario, verificación de CI remoto (si se sube la rama) y aprobación explícita **`APROBADO: nucleo-matematico-base`** antes de integrar a `main` e iniciar el Módulo 3 (`estado-catalogo-persistencia`).
- **Pendiente no bloqueante (`VACÍO-04`):** Faltan entradas 12 y 13 de la tabla completa de Laplace (citadas por TP4) para el formulario de ayuda de `RF-05` (Módulo 5); no bloquea Módulos 3 y 4.
- **Deuda técnica menor registrada:**
  - `vite build` advierte que el chunk principal pesa `506.93 kB` (`152.19 kB` gzip) por agrupar `katex` + `react`; planificar *code splitting* (`manualChunks` / `import()`) cuando se sumen las vistas pesadas de `modo-academico`.
  - `@fontsource/inter` incluye 32 `.woff2` (todos los subsets); en una optimización futura puede acotarse a `latin-400..700.css`.
  - En el Módulo 3 (`estado-catalogo-persistencia`), unificar `AppMode` y `AcademicModuleId` de `src/store/useControlStore.ts` importándolos desde `src/core/math/types.ts` (evitando duplicación de tipos sin salir del alcance del Módulo 2).

---

## 4. Próximo Paso Exacto

1. Revisar el reporte de pausa `docs/reportes/2026-12-28-nucleo-ui-navegacion-nucleo-matematico-base.md` y verificar manualmente `npm.cmd run test:coverage` (confirmando 100% por archivo en `src/core/math/**/*.ts`).
2. Tras aprobación explícita **`APROBADO: nucleo-matematico-base`** (y CI remoto en verde al publicar la rama), integrar `feature/nucleo-ui-navegacion-nucleo-matematico-base` en `main`.
3. Solo tras nueva indicación explícita del usuario, iniciar el **Módulo 3 (`estado-catalogo-persistencia`)** en rama `feature/nucleo-ui-navegacion-estado-catalogo-persistencia`.
