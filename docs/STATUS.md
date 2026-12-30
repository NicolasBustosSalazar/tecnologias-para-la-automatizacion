# Estado del Proyecto (`STATUS.md`)

- **Proyecto:** Plataforma Web Interactiva — Tecnologías para la Automatización (ex Teoría de Control)
- **Última actualización:** 2026-12-30
- **Clasificación del trabajo:** Nivel 3 (Sistema completo)
- **Etapa actual del ciclo de vida:** **Etapa 4 (Implementación por módulo) — Feature `modo-academico`: Módulo 5 (`residuos-til-ui`) IMPLEMENTADO en rama `feature/modo-academico-residuos-til-ui`** — Detenido en puerta de pausa esperando verificación manual y aprobación explícita (`APROBADO: residuos-til-ui`)
- **Repositorio Git:** `main` sincronizada con `origin/main` en `https://github.com/NicolasBustosSalazar/tecnologias-para-la-automatizacion` (`38fab45`) | Rama activa de trabajo: `feature/modo-academico-residuos-til-ui` | Tag vigente: `v0.1.0` (`655e025`) | Producción: `https://nicolasbustossalazar.github.io/tecnologias-para-la-automatizacion/`
- **Código de producto:** `nucleo-ui-navegacion` (`v0.1.0`) + Módulos 1 (`raices-y-graficos-base`), 2 (`algebra-bloques-motor`), 3 (`algebra-bloques-ui`) y 4 (`residuos-til-motor`) integrados en `main` + Módulo 5 (`residuos-til-ui`) en rama `feature/modo-academico-residuos-til-ui` (`115/115` tests pasando en `23` suites; **100%** de cobertura `perFile` en los **18/18** archivos de `src/core/math/**/*.ts`; `lint`, `typecheck`, `test:coverage`, `build` en `383ms` con `ResiduosTilModule` lazy `61.48 kB` sin advertencia `> 500 kB`, `npm audit` = 0 vulnerabilidades, QA visual `vite preview` `1280×720` y `768×1024` PASS, CI `#52682942174` en verde)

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
| Matriz de pruebas | `docs/pruebas/matriz-trazabilidad.md` | — | **Actualizada** (`115/115` tests en `23` suites: `RF-01`..`RF-11`, `RF-31` + Módulos 1–5 `TC-MA01-01`..`TC-MA05-03`; `18/18` archivos de `src/core/math/**` al 100%) | Actualizar por módulo |
| Plan `modo-academico` | `docs/planes/2026-12-29-plan-modo-academico.md` | `1.0.0` | **Aprobado** (`RF-06`..`RF-25`, 12 entregas modulares + DoD; `d3-scale` `4.0.3`, `@types/d3-scale` `4.0.9` y `@xyflow/react` `13.1.0` autorizadas) | `APROBADO: plan modo-academico` (Cerrada) |
| Reporte Mód. 1 (`modo-academico`) | `docs/reportes/2026-12-29-modo-academico-raices-y-graficos-base.md` | — | **Aprobado e integrado en `main`** (`89/89` tests, 100% en `10/10` archivos de `src/core/math/**`, `d3-scale@4.0.3`, `npm audit` 0 vuln, CI `#52666642254` en verde) | `APROBADO: raices-y-graficos-base` (Cerrada) |
| Reporte Mód. 2 (`modo-academico`) | `docs/reportes/2026-12-30-modo-academico-algebra-bloques-motor.md` | — | **Aprobado e integrado en `main`** (`97/97` tests, 100% en `14/14` archivos de `src/core/math/**`, `CT-01`/`CT-12`/`CT-13`, `SEC-01` Contexto 2, `npm audit` 0 vuln, CI `#52671375961` en verde) | `APROBADO: algebra-bloques-motor` (Cerrada) |
| Reporte Mód. 3 (`modo-academico`) | `docs/reportes/2026-12-30-modo-academico-algebra-bloques-ui.md` | — | **Aprobado e integrado en `main`** (`104/104` tests, 100% en `14/14` archivos de `src/core/math/**`, `@xyflow/react@13.1.0` lazy + `xyflow-vendor`, QA visual `1280×720`/`768×1024` PASS, `npm audit` 0 vuln, CI `#52676285189` en verde) | `APROBADO: algebra-bloques-ui` (Cerrada) |
| Reporte Mód. 4 (`modo-academico`) | `docs/reportes/2026-12-30-modo-academico-residuos-til-motor.md` | — | **Aprobado e integrado en `main`** (`112/112` tests, 100% en `18/18` archivos de `src/core/math/**`, `CT-02`/`CT-03`/`CT-11`, `RF-09`..`RF-11`, `npm audit` 0 vuln, CI `#52679045091`/`#52680801912` en verde) | `APROBADO: residuos-til-motor` (Cerrada) |
| Reporte Mód. 5 (`modo-academico`) | `docs/reportes/2026-12-30-modo-academico-residuos-til-ui.md` | — | **En pausa de aprobación** (`115/115` tests, 100% en `18/18` archivos de `src/core/math/**`, `ResiduosTilModule` lazy `61.48 kB`, `TC-MA05-01`..`TC-MA05-03`, QA visual `1280×720`/`768×1024` PASS, `npm audit` 0 vuln, CI `#52682942174` en verde) | Pendiente `APROBADO: residuos-til-ui` |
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
   - **Módulo 0 `andamiaje-ci`** — **Hecho** (aprobado e integrado en `main`, `2026-12-28`).
   - **Módulo 1 `landing-shell`** — **Hecho** (aprobado e integrado en `main`, `2026-12-28`).
   - **Módulo 2 `nucleo-matematico-base`** — **Hecho** (aprobado e integrado en `main`, `2026-12-28`).
   - **Módulo 3 `estado-catalogo-persistencia`** — **Hecho** (aprobado e integrado en `main`, `2026-12-28`).
   - **Módulo 4 `ingreso-directo-radiografia`** — **Hecho** (aprobado e integrado en `main`, `2026-12-29`).
   - **Módulo 5 `ayuda-contextual-leyendas`** — **Hecho** (aprobado e integrado en `main`, `2026-12-29`).
2. **Feature `modo-academico` (`docs/planes/2026-12-29-plan-modo-academico.md` `v1.0.0` — Aprobado):**
   - **Módulo 1 `raices-y-graficos-base`** (Transversal `ADR-001`/`ADR-002`) — **Hecho** (aprobado e integrado en `main`, `2026-12-30`; `roots.ts`, `transform.ts`, `SPlaneChart.tsx`, `TimeResponseChart.tsx`, `d3-scale@4.0.3`, `TC-MA01-01`..`TC-MA01-04`, CI `#52666642254` en verde)
   - **Módulo 2 `algebra-bloques-motor`** (`RF-06`..`RF-08`) — **Hecho** (aprobado e integrado en `main`, `2026-12-30`; `validator.ts`, `reducer.ts`, `edoParser.ts`, `edoTransform.ts`, `TC-MA02-01`..`TC-MA02-05`, 100% `perFile` en `14/14` archivos de `src/core/math/**/*.ts`, CI `#52671375961` en verde)
   - **Módulo 3 `algebra-bloques-ui`** (`RF-06`..`RF-08`) — **Hecho** (aprobado e integrado en `main`, `2026-12-30`; `@xyflow/react@13.1.0` lazy + `xyflow-vendor`, `BlockCanvasNodes`, `BlockDiagramCanvas`, `BlockReductionStepsView`, `EdoInputPanel`, `AlgebraBloquesModule`, integración `ModeWorkspaceShell` preservando `SUP-03` y `TC-02-06d`/`TC-02-06f`, `TC-MA03-01`..`TC-MA03-04`, QA visual `vite preview` PASS, CI `#52676285189` en verde)
   - **Módulo 4 `residuos-til-motor`** (`RF-09`..`RF-11`) — **Hecho** (aprobado e integrado en `main`, `2026-12-30`; `factorization.ts`, `graphical.ts`, `analyticMultiple.ts`, `til.ts`, `TC-MA04-01`..`TC-MA04-05`, `CT-02`/`CT-03`/`CT-11`, 100% `perFile` en `18/18` archivos de `src/core/math/**/*.ts`, CI `#52679045091` en verde)
   - **Módulo 5 `residuos-til-ui`** (`RF-09`..`RF-11`) — **En pausa de aprobación** (rama `feature/modo-academico-residuos-til-ui`, `2026-12-30`; `ResiduesVectorPanel.tsx`, `TilTimeResponsePanel.tsx`, `ResiduosTilModule.tsx`, integración lazy en `ModeWorkspaceShell.tsx`, `TC-MA05-01`..`TC-MA05-03`, QA visual `vite preview` `1280×720`/`768×1024` PASS)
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
  - `modo-academico`: Etapa 3 **CERRADA** (`APROBADO: plan modo-academico`); Módulos 1 (`raices-y-graficos-base`), 2 (`algebra-bloques-motor`), 3 (`algebra-bloques-ui`) y 4 (`residuos-til-motor`) **APROBADOS** e integrados en `main`; Módulo 5 (`residuos-til-ui`) **EN PAUSA** esperando verificación manual y `APROBADO: residuos-til-ui` antes de integrar en `main`.
- **Hallazgos de auditoría Etapa 5 (`nucleo-ui-navegacion`):** **Todos cerrados (`0` abiertos)** — `AUD-F1-01`..`AUD-F1-08`.
- **Pendiente no bloqueante (`VACÍO-04`):** Faltan entradas 12 y 13 de la tabla completa de Laplace (citadas por TP4); en `src/data/helpContent.ts` están incluidas las entradas 1 a 11 verificadas con nota explícita `VACÍO-04` hasta recibir el anexo oficial de cátedra.
- **Deuda menor observada (fuera del alcance de Módulos 4 y 5):**
  - En la corrida `#52679190706` (commit solo de documentación `0286bb7`), `TC-05-01` (`tests/features/nucleo-ui-navegacion/help-drawer.test.tsx`) sufrió un timeout intermitente en `findByRole('dialog')` (`1000 ms` por defecto) al cargar en frío el chunk `React.lazy` de `HelpDrawerPanel` en paralelo bajo cobertura V8.
  - En el QA visual del Módulo 5 se observaron 2 mejoras visuales menores sobre componentes base previos (fuera del alcance de Módulo 5): halo blanco (`paint-order: stroke`) en etiquetas de longitud de `SPlaneChart.tsx` cuando cruzan trazos punteados/ejes, y el comportamiento de colapso de sidebar al volver a hacer clic sobre el modo ya activo en `AppHeader`/`useControlStore`.

---

## 4. Próximo Paso Exacto

1. Esperar verificación manual del usuario y aprobación explícita **`APROBADO: residuos-til-ui`** (con CI en verde) para integrar `feature/modo-academico-residuos-til-ui` en `main` (`--ff-only`) y habilitar posteriormente el **Módulo 6 (`estabilidad-routh-motor`)** en la rama `feature/modo-academico-estabilidad-routh-motor`.
