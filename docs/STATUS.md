# Estado del Proyecto (`STATUS.md`)

- **Proyecto:** Plataforma Web Interactiva — Tecnologías para la Automatización (ex Teoría de Control)
- **Última actualización:** 2026-12-28
- **Clasificación del trabajo:** Nivel 3 (Sistema completo)
- **Etapa actual del ciclo de vida:** **Etapa 4 (Implementación por módulo) — Módulos 0 y 1 aprobados e integrados en `main`; listo para iniciar Módulo 2 (`nucleo-matematico-base`) en nueva sesión**
- **Repositorio Git:** `main` sincronizada con `origin/main` en `https://github.com/NicolasBustosSalazar/tecnologias-para-la-automatizacion` (CI en verde en GitHub Actions; `npm.cmd` obligatorio en Windows/PowerShell por `ExecutionPolicy`)
- **Código de producto:** Módulos 0 (`andamiaje-ci`) y 1 (`landing-shell`) en `main` (`10/10` tests pasando en `3` suites; `lint`, `typecheck`, `test:coverage`, `build`, `npm audit` = 0 vulnerabilidades y Gitleaks `v8.30.1` en verde)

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
| Matriz de pruebas | `docs/pruebas/matriz-trazabilidad.md` | — | **Actualizada** (`RF-01`, `RF-03`, `SEC-02`, `SEC-05` pasando; `10/10` tests en verde) | Actualizar por módulo |
| Reporte Módulo 0 | `docs/reportes/2026-12-28-nucleo-ui-navegacion-andamiaje-ci.md` | — | **Aprobado e integrado en `main`** | `APROBADO: andamiaje-ci` (Cerrada) |
| Reporte Módulo 1 | `docs/reportes/2026-12-28-nucleo-ui-navegacion-landing-shell.md` | — | **Aprobado e integrado en `main`** | `APROBADO: landing-shell` (Cerrada) |

---

## 2. Módulos Realizados y Pendientes

1. **Feature `nucleo-ui-navegacion` (`docs/planes/2026-12-28-plan-nucleo-ui-navegacion.md` `v1.0.0`):**
   - **Módulo 0 `andamiaje-ci`** — **Hecho** (aprobado e integrado en `main`, `2026-12-28`; Vite `8.4.6`, React `19.3.1`, TypeScript `6.0.3`, Tailwind `4.3.5`, `@fontsource/inter` `6.0.1`, KaTeX `0.19.4`, Zustand `5.1.1`, ESLint `10.17.0`, Vitest `5.1.2`, CI `.github/workflows/ci.yml`).
   - **Módulo 1 `landing-shell`** — **Hecho** (aprobado e integrado en `main`, `2026-12-28`; `LandingPage`, `AppHeader`, `ModeWorkspaceShell`, `StepViewContainer`, `AppIcons` SVG propios, `useControlStore` slice UI; CI `#52314557495` en verde).
   - **Módulo 2 `nucleo-matematico-base`** — **Siguiente módulo** (`src/core/math/types.ts`, `polynomial/`, `parser/` con lista blanca `SEC-01`/`SEC-04`, `radiography.ts`, umbral 100% cobertura en `src/core/math/**`, tests `TC-02-01`..`TC-02-06`).
   - **Módulo 3 `estado-catalogo-persistencia`** — `Pendiente` (`RF-02`, 12 presets, `localStorage`, `.ctrlproj`, exportación SVG/PNG).
   - **Módulo 4 `ingreso-directo-radiografia`** — `Pendiente` (`RF-31`, `RF-04`, `SUP-03`).
   - **Módulo 5 `ayuda-contextual-leyendas`** — `Pendiente` (`RF-05`, `HelpDrawer`, `HelpTrigger`, `ChartLegendBar`).
2. **Feature `modo-academico`:** `algebra-bloques`, `residuos-til`, `estabilidad-routh`, `lugar-raices`, `respuesta-transitoria`, `modo-integrador` — `Pendiente de planificar` (tras cerrar `nucleo-ui-navegacion`).
3. **Feature `modo-simulacion-control`:** `estrategias-control`, `escenarios-fisicos` — `Pendiente de planificar`.

---

## 3. Decisiones Abiertas, Deuda Técnica y Bloqueos

- **Bloqueo de proceso (Regla Global 6):** Esperando indicación explícita del usuario en la nueva conversación para iniciar el **Módulo 2 (`nucleo-matematico-base`)**.
- **Pendiente no bloqueante (`VACÍO-04`):** Faltan entradas 12 y 13 de la tabla completa de Laplace (citadas por TP4) para el formulario de ayuda de `RF-05` (Módulo 5); no bloquea Módulos 2 a 4.
- **Deuda técnica menor registrada:**
  - `vite build` advierte que el chunk principal pesa `506.93 kB` (`152.19 kB` gzip) por agrupar `katex` + `react`; planificar *code splitting* (`manualChunks` / `import()`) cuando se sumen las vistas pesadas de `modo-academico`.
  - `@fontsource/inter` incluye 32 `.woff2` (todos los subsets); en una optimización futura puede acotarse a `latin-400..700.css`.
  - El umbral estricto del 100% de cobertura en `src/core/math/**` (`RNF-06`) debe activarse en `vite.config.ts` al crear `src/core/math/` en el Módulo 2.

---

## 4. Próximo Paso Exacto (para la nueva conversación)

1. Leer `docs/STATUS.md`, `.agents/rules/proyecto.md`, `docs/SRS.md` (`v1.0.0`), `docs/diseno/modelo-de-datos-y-contratos-internos.md` (`v1.0.0`), `docs/diseno/seguridad-y-amenazas.md` (`v1.0.0`) y la sección **Módulo 2** de `docs/planes/2026-12-28-plan-nucleo-ui-navegacion.md` (`v1.0.0`).
2. Tras indicación del usuario para arrancar el Módulo 2, crear la rama **`feature/nucleo-ui-navegacion-nucleo-matematico-base`** desde `main` (sin instalar dependencias nuevas).
3. Aplicar TDD escribiendo primero `TC-02-01`..`TC-02-06` (`tests/core/math/polynomial.test.ts`, `tests/core/math/parser.test.ts`, `tests/core/math/radiography.test.ts`) e implementar exclusivamente `src/core/math/types.ts`, `src/core/math/polynomial/{operations,parametric,latex}.ts`, `src/core/math/parser/{tokenizer,parser,toRational}.ts` y `src/core/math/radiography.ts`, activando el umbral 100% en `src/core/math/**` (`RNF-06`) y cerrando con `/cerrar-modulo`.
