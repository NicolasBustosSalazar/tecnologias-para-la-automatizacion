# Estado del Proyecto (`STATUS.md`)

- **Proyecto:** Plataforma Web Interactiva — Tecnologías para la Automatización (ex Teoría de Control)
- **Última actualización:** 2026-12-29
- **Clasificación del trabajo:** Nivel 3 (Sistema completo)
- **Etapa actual del ciclo de vida:** **Etapa 5 (`/auditar-feature` sobre `nucleo-ui-navegacion`) ejecutada en rama `chore/auditoria-nucleo-ui-navegacion` — Informe emitido (`0` Críticos, `0` Altos, `2` Medios, `6` Bajos); esperando decisión sobre hallazgos y aprobación explícita `APROBADO: feature nucleo-ui-navegacion`**
- **Repositorio Git:** `main` sincronizada con `origin/main` en `https://github.com/NicolasBustosSalazar/tecnologias-para-la-automatizacion` (CI + despliegue estático GitHub Pages vía `.github/workflows/deploy-pages.yml` en GitHub Actions; `npm.cmd` obligatorio en Windows/PowerShell por `ExecutionPolicy`)
- **Código de producto:** Feature `nucleo-ui-navegacion` completa en `main` — Módulos 0 (`andamiaje-ci`), 1 (`landing-shell`), 2 (`nucleo-matematico-base`), 3 (`estado-catalogo-persistencia`), 4 (`ingreso-directo-radiografia`) y 5 (`ayuda-contextual-leyendas`) (`69/69` tests pasando en `12` suites; **100%** de cobertura por archivo en `src/core/math/**/*.ts`; `lint`, `typecheck`, `test:coverage`, `build`, `npm audit` = 0 vulnerabilidades y Gitleaks `v8.30.1` en verde)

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
| Matriz de pruebas | `docs/pruebas/matriz-trazabilidad.md` | — | **Actualizada** (`RF-01`, `RF-02`, `RF-03`, `RF-04`, `RF-05`, `RF-31`, `SEC-01`, `SEC-02`, `SEC-03`, `SEC-05`, `RNF-03`, `RNF-04`, `RNF-06` pasando; `69/69` tests) | Actualizar por módulo |
| Reporte Módulo 0 | `docs/reportes/2026-12-28-nucleo-ui-navegacion-andamiaje-ci.md` | — | **Aprobado e integrado en `main`** | `APROBADO: andamiaje-ci` (Cerrada) |
| Reporte Módulo 1 | `docs/reportes/2026-12-28-nucleo-ui-navegacion-landing-shell.md` | — | **Aprobado e integrado en `main`** | `APROBADO: landing-shell` (Cerrada) |
| Reporte Módulo 2 | `docs/reportes/2026-12-28-nucleo-ui-navegacion-nucleo-matematico-base.md` | — | **Aprobado e integrado en `main`** (`49/49` tests, 100% cobertura en `src/core/math/**`, CI `#52321179118`) | `APROBADO: nucleo-matematico-base` (Cerrada) |
| Reporte Módulo 3 | `docs/reportes/2026-12-28-nucleo-ui-navegacion-estado-catalogo-persistencia.md` | — | **Aprobado e integrado en `main`** (`58/58` tests, 12 presets, `.ctrlproj` `SEC-03`/`SEC-04`, CI `#52326014310`) | `APROBADO: estado-catalogo-persistencia` (Cerrada) |
| Reporte Módulo 4 | `docs/reportes/2026-12-29-nucleo-ui-navegacion-ingreso-directo-radiografia.md` | — | **Aprobado e integrado en `main`** (`62/62` tests, `RF-04` + `RF-31` + `SUP-03`, CI `#52625328033`) | `APROBADO: ingreso-directo-radiografia` (Cerrada) |
| Reporte Módulo 5 | `docs/reportes/2026-12-29-nucleo-ui-navegacion-ayuda-contextual-leyendas.md` | — | **Aprobado e integrado en `main`** (`69/69` tests, `RF-05` + `SRS Sec. 2.2/2.3/7`, QA visual `1280×800`/`768×1024`, CI `#52637093318`) | `APROBADO: ayuda-contextual-leyendas` (Cerrada) |
| Auditoría Etapa 5 | `docs/reportes/2026-12-29-auditoria-nucleo-ui-navegacion.md` | — | **Emitida en `chore/auditoria-nucleo-ui-navegacion`** (`0` Críticos, `0` Altos, `2` Medios `AUD-F1-01`/`AUD-F1-02`, `6` Bajos `AUD-F1-03`..`AUD-F1-08`; E2E `vite preview` PASS) | Pendiente `APROBADO: feature nucleo-ui-navegacion` |

---

## 2. Módulos Realizados y Pendientes

1. **Feature `nucleo-ui-navegacion` (`docs/planes/2026-12-28-plan-nucleo-ui-navegacion.md` `v1.0.0`):**
   - **Módulo 0 `andamiaje-ci`** — **Hecho** (aprobado e integrado en `main`, `2026-12-28`; Vite `8.4.6`, React `19.3.1`, TypeScript `6.0.3`, Tailwind `4.3.5`, `@fontsource/inter` `6.0.1`, KaTeX `0.19.4`, Zustand `5.1.1`, ESLint `10.17.0`, Vitest `5.1.2`, CI `.github/workflows/ci.yml`).
   - **Módulo 1 `landing-shell`** — **Hecho** (aprobado e integrado en `main`, `2026-12-28`; `LandingPage`, `AppHeader`, `ModeWorkspaceShell`, `StepViewContainer`, `AppIcons` SVG propios, `useControlStore` slice UI; CI `#52314557495` en verde).
   - **Módulo 2 `nucleo-matematico-base`** — **Hecho** (aprobado e integrado en `main`, `2026-12-28`; `src/core/math/types.ts`, `polynomial/{operations,parametric,latex}.ts`, `parser/{tokenizer,parser,toRational}.ts`, `radiography.ts`, umbral 100% por archivo en `src/core/math/**/*.ts`, `TC-02-01`..`TC-02-06`; CI `#52321179118` en verde).
   - **Módulo 3 `estado-catalogo-persistencia`** — **Hecho** (aprobado e integrado en `main`, `2026-12-28`; 12 presets verificados, `CtrlProjFileV1` `SEC-03`/`SEC-04`, `localStorage`, exportación SVG/PNG/PDF, `PresetMenu` + `ProjectIOControls` en `AppHeader`, `TC-03-01`..`TC-03-05`; CI `#52326014310` en verde).
   - **Módulo 4 `ingreso-directo-radiografia`** — **Hecho** (aprobado e integrado en `main`, `2026-12-29`; `SemanticTooltipFormula`, `DirectInputPanel`, `SystemRadiographyPanel`, integración `ModeWorkspaceShell` con bloqueos `SUP-03`, `TC-04-01`..`TC-04-03`; CI `#52625328033` en verde).
   - **Módulo 5 `ayuda-contextual-leyendas`** — **Hecho** (aprobado e integrado en `main`, `2026-12-29`; `helpContent.ts`, `HelpDrawer`, `HelpTrigger`, `ChartLegendBar`, integración en `App` y `ModeWorkspaceShell`, `TC-05-01`..`TC-05-04`; CI `#52637093318` en verde).
2. **Feature `modo-academico`:** `algebra-bloques`, `residuos-til`, `estabilidad-routh`, `lugar-raices`, `respuesta-transitoria`, `modo-integrador` — `Pendiente de planificar` (tras cerrar `nucleo-ui-navegacion`).
3. **Feature `modo-simulacion-control`:** `estrategias-control`, `escenarios-fisicos` — `Pendiente de planificar`.

---

## 3. Decisiones Abiertas, Deuda Técnica y Bloqueos

- **Bloqueo de proceso (Regla Global 6 / Etapa 5):** Informe de `/auditar-feature` guardado en `docs/reportes/2026-12-29-auditoria-nucleo-ui-navegacion.md` (rama `chore/auditoria-nucleo-ui-navegacion`). Esperando decisión explícita del usuario sobre si corregir los hallazgos Medios (`AUD-F1-01`, `AUD-F1-02`) / Bajos (`AUD-F1-03`..`AUD-F1-08`) antes de cerrar la puerta con `APROBADO: feature nucleo-ui-navegacion`.
- **Hallazgos registrados de auditoría Etapa 5 (pendientes de aprobación para corrección):**
  - Medios: `AUD-F1-01` (validar `file.size <= 256 KB` antes de `file.text()` en `ProjectIOControls.tsx`) y `AUD-F1-02` (validar finitud de `kMultiplier * gainK` en modo `GH_open_loop` + `ErrorBoundary` en `App.tsx`).
  - Bajos: `AUD-F1-03` (`referrer` / meta CSP en `index.html`), `AUD-F1-04` (SHA pinning en Actions y validación futura de `blockDiagram.nodes[].data.expression`), `AUD-F1-05` (chunk principal `672.81 kB` y subsets de `@fontsource/inter`), `AUD-F1-06` (`README.md` desactualizado en Módulo 1), `AUD-F1-07` (`@media print` incompleto en Header/Sidebar), `AUD-F1-08` (ajustes menores de UX/responsividad en tablet y botón flotante `Ayuda`).
- **Pendiente no bloqueante (`VACÍO-04`):** Faltan entradas 12 y 13 de la tabla completa de Laplace (citadas por TP4); en el formulario de Módulo 5 (`src/data/helpContent.ts`) quedaron incluidas las entradas 1 a 11 verificadas con nota explícita `VACÍO-04` hasta recibir el anexo oficial de cátedra.

---

## 4. Próximo Paso Exacto

1. Esperar decisión del usuario sobre los hallazgos de `docs/reportes/2026-12-29-auditoria-nucleo-ui-navegacion.md` (Opción A: corregir `AUD-F1-01`, `AUD-F1-02` y `AUD-F1-06`; Opción B: corregir todos los hallazgos aplicables; Opción C: emitir `APROBADO: feature nucleo-ui-navegacion` para cerrar Etapa 5).
2. Tras el cierre de Etapa 5 e integración en `main`, definir si se ejecuta `/release` (tag `v0.1.0`) o se avanza a **Etapa 3 (`/planificar-feature`)** para `modo-academico`.
