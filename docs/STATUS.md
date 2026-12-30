# Estado del Proyecto (`STATUS.md`)

- **Proyecto:** Plataforma Web Interactiva — Tecnologías para la Automatización (ex Teoría de Control)
- **Última actualización:** 2026-12-29
- **Clasificación del trabajo:** Nivel 3 (Sistema completo)
- **Etapa actual del ciclo de vida:** **Etapa 3 (`/planificar-feature`) EN PAUSA — Borrador de plan para `modo-academico` (`RF-06`..`RF-25`) redactado en `chore/plan-modo-academico`, esperando aprobación explícita (`APROBADO: plan modo-academico`) y confirmación de dependencias npm (`d3-scale`, `@types/d3-scale`, `@xyflow/react`)** *(Feature anterior `nucleo-ui-navegacion` liberada y etiquetada en `v0.1.0` -> `655e025`)*
- **Repositorio Git:** `main` sincronizada con `origin/main` en `https://github.com/NicolasBustosSalazar/tecnologias-para-la-automatizacion` | Tag vigente: `v0.1.0` (`655e025`) | Producción: `https://nicolasbustossalazar.github.io/tecnologias-para-la-automatizacion/` (CI + despliegue estático GitHub Pages vía `.github/workflows/deploy-pages.yml` con Actions fijadas por commit SHA; `npm.cmd` obligatorio en Windows/PowerShell por `ExecutionPolicy`)
- **Código de producto:** Feature `nucleo-ui-navegacion` aprobada e integrada en `main` (Módulos 0 a 5 + remediación `AUD-F1-01`..`AUD-F1-08`: `78/78` tests pasando en `13` suites; **100%** de cobertura por archivo en `src/core/math/**/*.ts`; `lint`, `typecheck`, `test:coverage`, `build` sin advertencia `> 500 kB`, `npm audit` = 0 vulnerabilidades, Gitleaks `v8.30.1` y E2E `vite preview` en `1280×720`/`768×1024` en verde)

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
| Matriz de pruebas | `docs/pruebas/matriz-trazabilidad.md` | — | **Actualizada** (`RF-01`..`RF-05`, `RF-31` pasando con `78/78` tests; `RF-06`..`RF-25` mapeados a `TC-MA01-01`..`TC-MA12-03` en estado `Planificado`) | Actualizar por módulo |
| Plan `modo-academico` | `docs/planes/2026-12-29-plan-modo-academico.md` | `0.1.0-draft` | **Borrador** (`RF-06`..`RF-25`, 12 entregas modulares + DoD + verificación de `d3-scale` `4.0.3`, `@types/d3-scale` `4.0.9`, `@xyflow/react` `13.1.0`) | Pendiente `APROBADO: plan modo-academico` |
| Reporte Módulo 0 | `docs/reportes/2026-12-28-nucleo-ui-navegacion-andamiaje-ci.md` | — | **Aprobado e integrado en `main`** | `APROBADO: andamiaje-ci` (Cerrada) |
| Reporte Módulo 1 | `docs/reportes/2026-12-28-nucleo-ui-navegacion-landing-shell.md` | — | **Aprobado e integrado en `main`** | `APROBADO: landing-shell` (Cerrada) |
| Reporte Módulo 2 | `docs/reportes/2026-12-28-nucleo-ui-navegacion-nucleo-matematico-base.md` | — | **Aprobado e integrado en `main`** (`49/49` tests, 100% cobertura en `src/core/math/**`, CI `#52321179118`) | `APROBADO: nucleo-matematico-base` (Cerrada) |
| Reporte Módulo 3 | `docs/reportes/2026-12-28-nucleo-ui-navegacion-estado-catalogo-persistencia.md` | — | **Aprobado e integrado en `main`** (`58/58` tests, 12 presets, `.ctrlproj` `SEC-03`/`SEC-04`, CI `#52326014310`) | `APROBADO: estado-catalogo-persistencia` (Cerrada) |
| Reporte Módulo 4 | `docs/reportes/2026-12-29-nucleo-ui-navegacion-ingreso-directo-radiografia.md` | — | **Aprobado e integrado en `main`** (`62/62` tests, `RF-04` + `RF-31` + `SUP-03`, CI `#52625328033`) | `APROBADO: ingreso-directo-radiografia` (Cerrada) |
| Reporte Módulo 5 | `docs/reportes/2026-12-29-nucleo-ui-navegacion-ayuda-contextual-leyendas.md` | — | **Aprobado e integrado en `main`** (`69/69` tests, `RF-05` + `SRS Sec. 2.2/2.3/7`, QA visual `1280×800`/`768×1024`, CI `#52637093318`) | `APROBADO: ayuda-contextual-leyendas` (Cerrada) |
| Auditoría Etapa 5 | `docs/reportes/2026-12-29-auditoria-nucleo-ui-navegacion.md` | — | **Aprobada e integrada en `main`** (`AUD-F1-01`..`AUD-F1-08` cerrados; `78/78` tests, `100%` en `src/core/math/**`, `build` sin advertencia `> 500 kB`, E2E `vite preview` PASS, CI `#52643649442` en verde) | `APROBADO: feature nucleo-ui-navegacion` (Cerrada) |
| Operación y Runbook | `docs/operacion/runbook-despliegue-y-rollback.md`, `docs/operacion/manual-de-usuario.md` | `1.0.0` | **Vigente (`v0.1.0`)** (entornos, checklist, humo, rollback `git revert`, hotfix y manual operativo `RF-01`..`RF-05`, `RF-31`) | `APROBADO: release v0.1.0` (Cerrada) |
| Release `v0.1.0` (Etapa 6) | `docs/reportes/2026-12-29-release-v0.1.0.md` | `0.1.0` | **Cerrado y desplegado** (tag anotado `v0.1.0` en `655e025`, `CI` `#52647901803` y `Deploy GitHub Pages` `#52647901813` en `success`, prueba de humo producción `7/7` PASS en `https://nicolasbustossalazar.github.io/tecnologias-para-la-automatizacion/`) | `APROBADO: release v0.1.0` + humo PASS (Cerrada) |

---

## 2. Módulos Realizados y Pendientes

1. **Feature `nucleo-ui-navegacion` (`docs/planes/2026-12-28-plan-nucleo-ui-navegacion.md` `v1.0.0`):**
   - **Módulo 0 `andamiaje-ci`** — **Hecho** (aprobado e integrado en `main`, `2026-12-28`; Vite `8.4.6`, React `19.3.1`, TypeScript `6.0.3`, Tailwind `4.3.5`, `@fontsource/inter` `6.0.1`, KaTeX `0.19.4`, Zustand `5.1.1`, ESLint `10.17.0`, Vitest `5.1.2`, CI `.github/workflows/ci.yml`).
   - **Módulo 1 `landing-shell`** — **Hecho** (aprobado e integrado en `main`, `2026-12-28`; `LandingPage`, `AppHeader`, `ModeWorkspaceShell`, `StepViewContainer`, `AppIcons` SVG propios, `useControlStore` slice UI; CI `#52314557495` en verde).
   - **Módulo 2 `nucleo-matematico-base`** — **Hecho** (aprobado e integrado en `main`, `2026-12-28`; `src/core/math/types.ts`, `polynomial/{operations,parametric,latex}.ts`, `parser/{tokenizer,parser,toRational}.ts`, `radiography.ts`, umbral 100% por archivo en `src/core/math/**/*.ts`, `TC-02-01`..`TC-02-06`; CI `#52321179118` en verde).
   - **Módulo 3 `estado-catalogo-persistencia`** — **Hecho** (aprobado e integrado en `main`, `2026-12-28`; 12 presets verificados, `CtrlProjFileV1` `SEC-03`/`SEC-04`, `localStorage`, exportación SVG/PNG/PDF, `PresetMenu` + `ProjectIOControls` en `AppHeader`, `TC-03-01`..`TC-03-05`; CI `#52326014310` en verde).
   - **Módulo 4 `ingreso-directo-radiografia`** — **Hecho** (aprobado e integrado en `main`, `2026-12-29`; `SemanticTooltipFormula`, `DirectInputPanel`, `SystemRadiographyPanel`, integración `ModeWorkspaceShell` con bloqueos `SUP-03`, `TC-04-01`..`TC-04-03`; CI `#52625328033` en verde).
   - **Módulo 5 `ayuda-contextual-leyendas`** — **Hecho** (aprobado e integrado en `main`, `2026-12-29`; `helpContent.ts`, `HelpDrawer`, `HelpTrigger`, `ChartLegendBar`, integración en `App` y `ModeWorkspaceShell`, `TC-05-01`..`TC-05-04`; CI `#52637093318` en verde).
2. **Feature `modo-academico` (`docs/planes/2026-12-29-plan-modo-academico.md` `v0.1.0-draft`, pendiente de aprobación):**
   - **Módulo 1 `raices-y-graficos-base`** (Transversal `ADR-001`/`ADR-002`) — `Planificado`
   - **Módulo 2 `algebra-bloques-motor`** (`RF-06`..`RF-08`) — `Planificado`
   - **Módulo 3 `algebra-bloques-ui`** (`RF-06`..`RF-08`) — `Planificado`
   - **Módulo 4 `residuos-til-motor`** (`RF-09`..`RF-11`) — `Planificado`
   - **Módulo 5 `residuos-til-ui`** (`RF-09`..`RF-11`) — `Planificado`
   - **Módulo 6 `estabilidad-routh-motor`** (`RF-12`..`RF-15`) — `Planificado`
   - **Módulo 7 `estabilidad-routh-ui`** (`RF-12`..`RF-15`) — `Planificado`
   - **Módulo 8 `lugar-raices-motor`** (`RF-16`..`RF-20`) — `Planificado`
   - **Módulo 9 `lugar-raices-ui`** (`RF-16`..`RF-20`) — `Planificado`
   - **Módulo 10 `respuesta-transitoria-motor`** (`RF-21`..`RF-24`) — `Planificado`
   - **Módulo 11 `respuesta-transitoria-ui`** (`RF-21`..`RF-24`) — `Planificado`
   - **Módulo 12 `modo-integrador`** (`RF-25`) — `Planificado`
3. **Feature `modo-simulacion-control`:** `estrategias-control`, `escenarios-fisicos` — `Pendiente de planificar`.

---

## 3. Decisiones Abiertas, Deuda Técnica y Bloqueos

- **Estado de puertas:**
  - `nucleo-ui-navegacion`: Etapas 1 a 6 **CERRADAS** (`v0.1.0` publicada y verificada con prueba de humo `7/7` PASS en GitHub Pages).
  - `modo-academico`: **Etapa 3 (`/planificar-feature`) en pausa** en la rama `chore/plan-modo-academico`, pendiente de aprobación explícita (`APROBADO: plan modo-academico`). No se instalarán dependencias ni se escribirá código de producto hasta cerrar esta puerta.
- **Decisión abierta (Regla Global 11 — dependencias npm nuevas):** Confirmación explícita para instalar `d3-scale` (`4.0.3`, ISC) + `@types/d3-scale` (`4.0.9`, MIT) en Módulo 1 y `@xyflow/react` (`13.1.0`, MIT) en Módulo 3, conforme a `ADR-002` y la Sección 3.1 del plan.
- **Hallazgos de auditoría Etapa 5 (`nucleo-ui-navegacion`):** **Todos cerrados (`0` abiertos)** — `AUD-F1-01`..`AUD-F1-08`.
- **Pendiente no bloqueante (`VACÍO-04`):** Faltan entradas 12 y 13 de la tabla completa de Laplace (citadas por TP4); en `src/data/helpContent.ts` están incluidas las entradas 1 a 11 verificadas con nota explícita `VACÍO-04` hasta recibir el anexo oficial de cátedra.

---

## 4. Próximo Paso Exacto

1. Esperar revisión y aprobación explícita del usuario: **`APROBADO: plan modo-academico`** (junto con la confirmación de las dependencias `d3-scale`, `@types/d3-scale` y `@xyflow/react`).
2. Una vez aprobado, promover `docs/planes/2026-12-29-plan-modo-academico.md` a `v1.0.0`, integrar la documentación del plan en `main` (vía rama `chore/plan-modo-academico` con CI en verde) e iniciar únicamente el **Módulo 1 (`raices-y-graficos-base`)** en su rama `feature/modo-academico-raices-y-graficos-base`.
