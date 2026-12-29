# Estado del Proyecto (`STATUS.md`)

- **Proyecto:** Plataforma Web Interactiva — Tecnologías para la Automatización (ex Teoría de Control)
- **Última actualización:** 2026-12-29
- **Clasificación del trabajo:** Nivel 3 (Sistema completo)
- **Etapa actual del ciclo de vida:** **Etapa 4 (Implementación por módulo) — Módulo 4 (`ingreso-directo-radiografia`) implementado en rama `feature/nucleo-ui-navegacion-ingreso-directo-radiografia`; en pausa esperando verificación y aprobación explícita (`APROBADO: ingreso-directo-radiografia`)**
- **Repositorio Git:** `main` sincronizada con `origin/main` en `https://github.com/NicolasBustosSalazar/tecnologias-para-la-automatizacion`; trabajo del Módulo 4 en rama local `feature/nucleo-ui-navegacion-ingreso-directo-radiografia` (`npm.cmd` obligatorio en Windows/PowerShell por `ExecutionPolicy`)
- **Código de producto:** Módulos 0..3 en `main` + Módulo 4 (`ingreso-directo-radiografia`) en rama (`62/62` tests pasando en `10` suites; **100%** de cobertura por archivo en `src/core/math/**/*.ts`; `lint`, `typecheck`, `test:coverage`, `build`, `npm audit` = 0 vulnerabilidades y verificación visual en navegador `1280×800` y `768×1024` en verde)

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
| Matriz de pruebas | `docs/pruebas/matriz-trazabilidad.md` | — | **Actualizada** (`RF-01`, `RF-02`, `RF-03`, `RF-04`, `RF-31`, `SEC-01`, `SEC-02`, `SEC-03`, `SEC-05`, `RNF-06` pasando; `62/62` tests) | Actualizar por módulo |
| Reporte Módulo 0 | `docs/reportes/2026-12-28-nucleo-ui-navegacion-andamiaje-ci.md` | — | **Aprobado e integrado en `main`** | `APROBADO: andamiaje-ci` (Cerrada) |
| Reporte Módulo 1 | `docs/reportes/2026-12-28-nucleo-ui-navegacion-landing-shell.md` | — | **Aprobado e integrado en `main`** | `APROBADO: landing-shell` (Cerrada) |
| Reporte Módulo 2 | `docs/reportes/2026-12-28-nucleo-ui-navegacion-nucleo-matematico-base.md` | — | **Aprobado e integrado en `main`** (`49/49` tests, 100% cobertura en `src/core/math/**`, CI `#52321179118`) | `APROBADO: nucleo-matematico-base` (Cerrada) |
| Reporte Módulo 3 | `docs/reportes/2026-12-28-nucleo-ui-navegacion-estado-catalogo-persistencia.md` | — | **Aprobado e integrado en `main`** (`58/58` tests, 12 presets, `.ctrlproj` `SEC-03`/`SEC-04`, CI `#52326014310`) | `APROBADO: estado-catalogo-persistencia` (Cerrada) |
| Reporte Módulo 4 | `docs/reportes/2026-12-29-nucleo-ui-navegacion-ingreso-directo-radiografia.md` | — | **En pausa** (`62/62` tests, `RF-04` + `RF-31` + `SUP-03`, verificación navegador `1280×800` y `768×1024`) | Esperando `APROBADO: ingreso-directo-radiografia` |

---

## 2. Módulos Realizados y Pendientes

1. **Feature `nucleo-ui-navegacion` (`docs/planes/2026-12-28-plan-nucleo-ui-navegacion.md` `v1.0.0`):**
   - **Módulo 0 `andamiaje-ci`** — **Hecho** (aprobado e integrado en `main`, `2026-12-28`; Vite `8.4.6`, React `19.3.1`, TypeScript `6.0.3`, Tailwind `4.3.5`, `@fontsource/inter` `6.0.1`, KaTeX `0.19.4`, Zustand `5.1.1`, ESLint `10.17.0`, Vitest `5.1.2`, CI `.github/workflows/ci.yml`).
   - **Módulo 1 `landing-shell`** — **Hecho** (aprobado e integrado en `main`, `2026-12-28`; `LandingPage`, `AppHeader`, `ModeWorkspaceShell`, `StepViewContainer`, `AppIcons` SVG propios, `useControlStore` slice UI; CI `#52314557495` en verde).
   - **Módulo 2 `nucleo-matematico-base`** — **Hecho** (aprobado e integrado en `main`, `2026-12-28`; `src/core/math/types.ts`, `polynomial/{operations,parametric,latex}.ts`, `parser/{tokenizer,parser,toRational}.ts`, `radiography.ts`, umbral 100% por archivo en `src/core/math/**/*.ts`, `TC-02-01`..`TC-02-06`; CI `#52321179118` en verde).
   - **Módulo 3 `estado-catalogo-persistencia`** — **Hecho** (aprobado e integrado en `main`, `2026-12-28`; 12 presets verificados, `CtrlProjFileV1` `SEC-03`/`SEC-04`, `localStorage`, exportación SVG/PNG/PDF, `PresetMenu` + `ProjectIOControls` en `AppHeader`, `TC-03-01`..`TC-03-05`; CI `#52326014310` en verde).
   - **Módulo 4 `ingreso-directo-radiografia`** — **Implementado (en pausa de aprobación)** (`RF-31`, `RF-04`, `SUP-03`, `SemanticTooltipFormula`, `DirectInputPanel`, `SystemRadiographyPanel`, integración `ModeWorkspaceShell`, `TC-04-01`..`TC-04-03` en rama `feature/nucleo-ui-navegacion-ingreso-directo-radiografia`).
   - **Módulo 5 `ayuda-contextual-leyendas`** — `Siguiente tras aprobación del Módulo 4` (`RF-05`, `HelpDrawer`, `HelpTrigger`, `ChartLegendBar`).
2. **Feature `modo-academico`:** `algebra-bloques`, `residuos-til`, `estabilidad-routh`, `lugar-raices`, `respuesta-transitoria`, `modo-integrador` — `Pendiente de planificar` (tras cerrar `nucleo-ui-navegacion`).
3. **Feature `modo-simulacion-control`:** `estrategias-control`, `escenarios-fisicos` — `Pendiente de planificar`.

---

## 3. Decisiones Abiertas, Deuda Técnica y Bloqueos

- **Bloqueo de proceso (Regla Global 6):** Detención total tras `/cerrar-modulo` del **Módulo 4 (`ingreso-directo-radiografia`)**. Esperando verificación manual, ejecución de CI en GitHub Actions (si se publica la rama) y aprobación explícita (**`APROBADO: ingreso-directo-radiografia`**) antes de integrar en `main` o iniciar el Módulo 5.
- **Pendiente no bloqueante (`VACÍO-04`):** Faltan entradas 12 y 13 de la tabla completa de Laplace (citadas por TP4) para el formulario de ayuda de `RF-05` (Módulo 5); en Módulo 5 se incluirán las entradas 1 a 11 con nota explícita hasta recibirlas.
- **Deuda técnica menor registrada:**
  - `vite build` advierte que el chunk principal pesa `597.02 kB` (`177.00 kB` gzip) por agrupar `katex` + `react` + catálogo + componentes de ingreso/Radiografía; planificar *code splitting* (`build.rolldownOptions.output.codeSplitting` / `React.lazy`) al iniciar `modo-academico` (cuando se sume `@xyflow/react`).
  - `@fontsource/inter` incluye 32 `.woff2` (todos los subsets); en una optimización futura puede acotarse a `latin-400..700.css`.

---

## 4. Próximo Paso Exacto

1. Revisión y verificación manual del **Módulo 4 (`ingreso-directo-radiografia`)** en la rama `feature/nucleo-ui-navegacion-ingreso-directo-radiografia` (siguiendo los pasos de `docs/reportes/2026-12-29-nucleo-ui-navegacion-ingreso-directo-radiografia.md`).
2. Publicar la rama / abrir PR para confirmar CI en verde en GitHub Actions (si se desea verificar en remoto antes del merge) y emitir **`APROBADO: ingreso-directo-radiografia`** para integrar en `main`.
3. Tras la aprobación e indicación explícita del usuario, iniciar el **Módulo 5 (`ayuda-contextual-leyendas`)** en rama `feature/nucleo-ui-navegacion-ayuda-contextual-leyendas` (`RF-05`, `TC-05-01`..`TC-05-04`).
