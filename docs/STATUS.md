# Estado del Proyecto (`STATUS.md`)

- **Proyecto:** Plataforma Web Interactiva — Tecnologías para la Automatización (ex Teoría de Control)
- **Última actualización:** 2026-12-30
- **Clasificación del trabajo:** Nivel 3 (Sistema completo)
- **Etapa actual del ciclo de vida:** **Etapa 4 (Implementación por módulo) — Feature `modo-academico`: Módulo 11 (`respuesta-transitoria-ui`) EN PAUSA** — Esperando verificación manual y aprobación explícita (`APROBADO: respuesta-transitoria-ui`) en la rama `feature/modo-academico-respuesta-transitoria-ui`
- **Repositorio Git:** Rama `feature/modo-academico-respuesta-transitoria-ui` (base `main` `9440bcb`) | `https://github.com/NicolasBustosSalazar/tecnologias-para-la-automatizacion` | Tag vigente: `v0.1.0` (`655e025`) | Producción: `https://nicolasbustossalazar.github.io/tecnologias-para-la-automatizacion/`
- **Código de producto:** `nucleo-ui-navegacion` (`v0.1.0`) + Módulos 1–10 de `modo-academico` integrados en `main` + **Módulo 11 (`respuesta-transitoria-ui`) implementado y verificado en rama de feature** (`SystemParamsDualMethodCard.tsx`, `TransientMetricsPanel.tsx`, `InverseDesignPanel.tsx`, `RespuestaTransitoriaModule.tsx`, integración lazy en `ModeWorkspaceShell.tsx`, extensiones retrocompatibles de `SPlaneChart.tsx`/`TimeResponseChart.tsx`; `RF-21`..`RF-24`, `CU-10`, `CU-11`, `TC-MA11-01`..`TC-MA11-03`; `155/155` tests en `32` suites; **100%** de cobertura `perFile` en los **32/32** archivos de `src/core/math/**/*.ts`; `lint`, `typecheck`, `test:coverage`, `build` en `410 ms` con `RespuestaTransitoriaModule` lazy `102.80 kB` y `0` chunks `> 500 kB`, `npm audit` = 0 vulnerabilidades, QA visual `1280×720`/`768×1024` PASS)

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
| Matriz de pruebas | `docs/pruebas/matriz-trazabilidad.md` | — | **Actualizada** (`155/155` tests en `32` suites: `RF-01`..`RF-24`, `RF-31` completos, `TC-MA01-01`..`TC-MA11-03`, `CT-01`..`CT-13` completos dentro de `RNF-02`; `32/32` archivos de `src/core/math/**` al 100%) | Actualizar por módulo |
| Plan `modo-academico` | `docs/planes/2026-12-29-plan-modo-academico.md` | `1.0.0` | **Aprobado** (`RF-06`..`RF-25`, 12 entregas modulares + DoD; `d3-scale` `4.0.3`, `@types/d3-scale` `4.0.9` y `@xyflow/react` `13.1.0` autorizadas) | `APROBADO: plan modo-academico` (Cerrada) |
| Reporte Mód. 1 (`modo-academico`) | `docs/reportes/2026-12-29-modo-academico-raices-y-graficos-base.md` | — | **Aprobado e integrado en `main`** (`89/89` tests, 100% en `10/10` archivos de `src/core/math/**`, `d3-scale@4.0.3`, `npm audit` 0 vuln, CI `#52666642254` en verde) | `APROBADO: raices-y-graficos-base` (Cerrada) |
| Reporte Mód. 2 (`modo-academico`) | `docs/reportes/2026-12-30-modo-academico-algebra-bloques-motor.md` | — | **Aprobado e integrado en `main`** (`97/97` tests, 100% en `14/14` archivos de `src/core/math/**`, `CT-01`/`CT-12`/`CT-13`, `SEC-01` Contexto 2, `npm audit` 0 vuln, CI `#52671375961` en verde) | `APROBADO: algebra-bloques-motor` (Cerrada) |
| Reporte Mód. 3 (`modo-academico`) | `docs/reportes/2026-12-30-modo-academico-algebra-bloques-ui.md` | — | **Aprobado e integrado en `main`** (`104/104` tests, 100% en `14/14` archivos de `src/core/math/**`, `@xyflow/react@13.1.0` lazy + `xyflow-vendor`, QA visual `1280×720`/`768×1024` PASS, `npm audit` 0 vuln, CI `#52676285189` en verde) | `APROBADO: algebra-bloques-ui` (Cerrada) |
| Reporte Mód. 4 (`modo-academico`) | `docs/reportes/2026-12-30-modo-academico-residuos-til-motor.md` | — | **Aprobado e integrado en `main`** (`112/112` tests, 100% en `18/18` archivos de `src/core/math/**`, `CT-02`/`CT-03`/`CT-11`, `RF-09`..`RF-11`, `npm audit` 0 vuln, CI `#52679045091`/`#52680801912` en verde) | `APROBADO: residuos-til-motor` (Cerrada) |
| Reporte Mód. 5 (`modo-academico`) | `docs/reportes/2026-12-30-modo-academico-residuos-til-ui.md` | — | **Aprobado e integrado en `main`** (`119/119` tests, 100% en `18/18` archivos de `src/core/math/**`, `ResiduosTilModule` lazy `64.88 kB`, `TC-MA05-01`..`TC-MA05-03`, `AUD-MA5-01`..`AUD-MA5-09` cerrados, QA visual E2E `1280×720`/`768×1024` PASS, `npm audit` 0 vuln, CI `#52760033172` en verde) | `APROBADO: residuos-til-ui` (Cerrada) |
| Reporte Mód. 6 (`modo-academico`) | `docs/reportes/2026-12-30-modo-academico-estabilidad-routh-motor.md` | — | **Aprobado e integrado en `main`** (`129/129` tests, 100% en `23/23` archivos de `src/core/math/**`, `RF-12`..`RF-15`, `CT-04`/`CT-05`/`CT-06`/`CT-07` `8a`/`8c`, `TC-MA06-01`..`TC-MA06-05`, `npm audit` 0 vuln, CI `#52764665441` en verde) | `APROBADO: estabilidad-routh-motor` (Cerrada) |
| Reporte Mód. 7 (`modo-academico`) | `docs/reportes/2026-12-30-modo-academico-estabilidad-routh-ui.md` | — | **Aprobado e integrado en `main`** (`132/132` tests, 100% en `23/23` archivos de `src/core/math/**`, `EstabilidadRouthModule` lazy `60.51 kB`, `TC-MA07-01`..`TC-MA07-03`, 5 presets TP6 verificados, QA visual `1280×720`/`768×1024` 8/8 PASS, `npm audit` 0 vuln, CI `#52770694644` en verde) | `APROBADO: estabilidad-routh-ui` (Cerrada) |
| Reporte Mód. 8 (`modo-academico`) | `docs/reportes/2026-12-30-modo-academico-lugar-raices-motor.md` | — | **Aprobado e integrado en `main`** (`139/139` tests, 100% en `28/28` archivos de `src/core/math/**`, `RF-16`..`RF-20`, `CT-08`, `CT-10` ruptura, `s^3+3s^2+2s+K=0`, benchmark orden 6 `< 50 ms`, `TC-MA08-01`..`TC-MA08-04`, `npm audit` 0 vuln, CI `#52777516556` en verde) | `APROBADO: lugar-raices-motor` (Cerrada) |
| Reporte Mód. 9 (`modo-academico`) | `docs/reportes/2026-12-30-modo-academico-lugar-raices-ui.md` | — | **Aprobado e integrado en `main`** (`142/142` tests, 100% en `28/28` archivos de `src/core/math/**`, `LugarRaicesModule` lazy `56.24 kB`, `TC-MA09-01`..`TC-MA09-03`, slider `K < 150 ms`, QA visual `1280×720` 2 col. y `768×1024` 1 col. PASS, `npm audit` 0 vuln, CI `#52784425397` en verde) | `APROBADO: lugar-raices-ui` (Cerrada) |
| Reporte Mód. 10 (`modo-academico`) | `docs/reportes/2026-12-30-modo-academico-respuesta-transitoria-motor.md` | — | **Aprobado e integrado en `main`** (`152/152` tests, 100% en `32/32` archivos de `src/core/math/**`, `RF-21`..`RF-24`, `CT-09`..`CT-12`, `SUP-01`, `SUP-02`, `TC-MA10-01`..`TC-MA10-05`, `npm audit` 0 vuln, CI `#52815429581`/`#52815698727` en verde) | `APROBADO: respuesta-transitoria-motor` (Cerrada) |
| Reporte Mód. 11 (`modo-academico`) | `docs/reportes/2026-12-30-modo-academico-respuesta-transitoria-ui.md` | — | **En pausa** (`155/155` tests en `32` suites, 100% en `32/32` archivos de `src/core/math/**`, `RespuestaTransitoriaModule` lazy `102.80 kB`, `TC-MA11-01`..`TC-MA11-03`, QA visual `1280×720`/`768×1024` PASS, `npm audit` 0 vuln, CI `#52821371315` en verde) | Esperando `APROBADO: respuesta-transitoria-ui` |
| Auditoría corte Mód. 5 (`modo-academico`) | `docs/reportes/2026-12-30-auditoria-modo-academico-residuos-til-ui.md` | — | **Remediada e integrada en `main` (`AUD-MA5-01`..`AUD-MA5-09` cerrados)** (`0` hallazgos abiertos; E2E `vite preview` PASS; CI `#52760033172` en verde; puerta Etapa 5 completa de `modo-academico` pendiente de Módulos 6–12) | `APROBADO: remediación Opción A` (Cerrada) |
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
   - **Módulo 5 `residuos-til-ui`** (`RF-09`..`RF-11`) — **Hecho** (aprobado e integrado en `main`, `2026-12-30`; `ResiduesVectorPanel.tsx`, `TilTimeResponsePanel.tsx`, `ResiduosTilModule.tsx`, integración lazy en `ModeWorkspaceShell.tsx`, `TC-MA05-01`..`TC-MA05-03`, remediación `AUD-MA5-01`..`AUD-MA5-09`, QA visual `1280×720`/`768×1024` PASS, CI `#52760033172` en verde)
   - **Módulo 6 `estabilidad-routh-motor`** (`RF-12`..`RF-15`) — **Hecho** (aprobado e integrado en `main`, `2026-12-30`; `rationalInK.ts`, `necessaryConditions.ts`, `tableBuilder.ts`, `kIntervals.ts`, `index.ts`, `TC-MA06-01`..`TC-MA06-05`, `CT-04`/`CT-05`/`CT-06`/`CT-07` `8a`/`8c`, 100% `perFile` en `23/23` archivos de `src/core/math/**/*.ts`, CI `#52764665441` en verde)
   - **Módulo 7 `estabilidad-routh-ui`** (`RF-12`..`RF-15`) — **Hecho** (aprobado e integrado en `main`, `2026-12-30`; `RouthTableView.tsx`, `RouthSpecialCaseBannerCard.tsx`, `KHalfLinesChart.tsx`, `AxisShiftPanel.tsx`, `EstabilidadRouthModule.tsx` lazy `60.51 kB`, integración `ModeWorkspaceShell.tsx`, `TC-MA07-01`..`TC-MA07-03`, QA visual `1280×720`/`768×1024` 8/8 PASS, CI `#52770694644` en verde)
   - **Módulo 8 `lugar-raices-motor`** (`RF-16`..`RF-20`) — **Hecho** (aprobado e integrado en `main`, `2026-12-30`; `rules1to4.ts`, `rule5JwCrossings.ts`, `rules6to7TestPoint.ts`, `branches.ts`, `index.ts`, `TC-MA08-01`..`TC-MA08-04`, `CT-08`/`CT-10`/orden 3, benchmark orden 6 `< 50 ms`, 100% `perFile` en `28/28` archivos de `src/core/math/**/*.ts`, CI `#52777516556` en verde)
   - **Módulo 9 `lugar-raices-ui`** (`RF-16`..`RF-20`) — **Hecho** (aprobado e integrado en `main`, `2026-12-30`; `RootLocusInteractiveCanvas.tsx`, `TestPointControls.tsx`, `GainSliderSyncPanel.tsx`, `LugarRaicesModule.tsx` lazy `56.24 kB`, integración `ModeWorkspaceShell.tsx`, `SPlaneChart.tsx` ruptura/$j\omega$, `TC-MA09-01`..`TC-MA09-03`, slider `K < 150 ms`, QA visual `1280×720`/`768×1024` PASS, CI `#52784425397` en verde)
   - **Módulo 10 `respuesta-transitoria-motor`** (`RF-21`..`RF-24`) — **Hecho** (aprobado e integrado en `main`, `2026-12-30`; `secondOrder.ts`, `higherOrder.ts`, `inverseDesign.ts`, `index.ts`, `TC-MA10-01`..`TC-MA10-05`, `CT-09`..`CT-12`, `SUP-01`, `SUP-02`, 100% `perFile` en `32/32` archivos de `src/core/math/**/*.ts`, CI `#52815698727` en verde)
   - **Módulo 11 `respuesta-transitoria-ui`** (`RF-21`..`RF-24`) — **En pausa** (implementado en `feature/modo-academico-respuesta-transitoria-ui`, esperando `APROBADO: respuesta-transitoria-ui`)
   - **Módulo 12 `modo-integrador`** (`RF-25`) — `Planificado`
3. **Feature `modo-simulacion-control`:** `estrategias-control`, `escenarios-fisicos` — `Pendiente de planificar`.

---

## 3. Decisiones Abiertas, Deuda Técnica y Bloqueos

- **Estado de puertas:**
  - `nucleo-ui-navegacion`: Etapas 1 a 6 **CERRADAS** (`v0.1.0` publicada y verificada con prueba de humo `7/7` PASS en GitHub Pages).
  - `modo-academico`: Etapa 3 **CERRADA** (`APROBADO: plan modo-academico`); Módulos 1–10 **APROBADOS** e integrados en `main` (`raices-y-graficos-base`, `algebra-bloques-motor`, `algebra-bloques-ui`, `residuos-til-motor`, `residuos-til-ui` + remediación `AUD-MA5-01`..`AUD-MA5-09`, `estabilidad-routh-motor`, `estabilidad-routh-ui`, `lugar-raices-motor`, `lugar-raices-ui`, `respuesta-transitoria-motor`).
- **Hallazgos de auditoría (`nucleo-ui-navegacion` y corte Mód. 5 `modo-academico`):** **Todos cerrados (`0` abiertos)** — `AUD-F1-01`..`AUD-F1-08` y `AUD-MA5-01`..`AUD-MA5-09`.
- **Pendiente no bloqueante (`VACÍO-04`):** Faltan entradas 12 y 13 de la tabla completa de Laplace (citadas por TP4); en `src/data/helpContent.ts` están incluidas las entradas 1 a 11 verificadas con nota explícita `VACÍO-04` hasta recibir el anexo oficial de cátedra.

---

## 4. Próximo Paso Exacto

1. Revisión manual del Módulo 11 (`respuesta-transitoria-ui`) por el usuario y validación del CI de GitHub Actions en la rama `feature/modo-academico-respuesta-transitoria-ui`.
2. Recibir aprobación explícita `APROBADO: respuesta-transitoria-ui` para integrar la rama en `main` (`--ff-only`) y habilitar, cuando el usuario lo indique explícitamente, el inicio del **Módulo 12 (`modo-integrador`, `RF-25`, `CU-12`)** en `feature/modo-academico-modo-integrador`.
