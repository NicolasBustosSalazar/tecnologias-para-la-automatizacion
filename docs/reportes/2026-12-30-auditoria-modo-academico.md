# Auditoría Integral de Feature — `modo-academico` (`RF-06`..`RF-25`, Etapa 5)

- **Fecha:** 2026-12-30
- **Rama auditada:** `main` (HEAD `efa40f7` — `docs(modo-integrador): registrar aprobacion APROBADO: modo-integrador e integracion en main [RF-25][RF-02][CU-12]`)
- **Alcance de la auditoría:** Feature completa **`modo-academico`** (12/12 módulos aprobados e integrados: `raices-y-graficos-base`, `algebra-bloques-motor`, `algebra-bloques-ui`, `residuos-til-motor`, `residuos-til-ui`, `estabilidad-routh-motor`, `estabilidad-routh-ui`, `lugar-raices-motor`, `lugar-raices-ui`, `respuesta-transitoria-motor`, `respuesta-transitoria-ui`, `modo-integrador`; requisitos `RF-06`..`RF-25`) + verificación de regresión sobre `nucleo-ui-navegacion` (`v0.1.0`; `RF-01`..`RF-05`, `RF-31`) y `RNF-01`..`RNF-06`, `SEC-01`..`SEC-05`.
- **Referencias normativas:** `docs/SRS.md` (`v1.0.0`), `docs/casos-de-uso/casos-de-uso-v1.md` (`v1.0.0`), `docs/diseno/modelo-de-datos-y-contratos-internos.md` (`v1.0.0`), `docs/diseno/seguridad-y-amenazas.md` (`v1.0.0`), `docs/adr/ADR-001-arquitectura-y-motor-matematico.md`, `docs/adr/ADR-002-componentes-ui-y-visualizacion.md`, `docs/planes/2026-12-29-plan-modo-academico.md` (`v1.0.0`), `docs/pruebas/matriz-trazabilidad.md`, `.agents/rules/proyecto.md`.
- **Veredicto de auditoría:** **APROBABLE CON OBSERVACIONES (0 hallazgos Críticos, 0 Altos, 3 Medios, 3 Bajos)**. Se recomienda remediar los hallazgos Medios (`AUD-MA-01`, `AUD-MA-02`, `AUD-MA-03`) y la inexactitud normativa `SUP-03` de documentación (`AUD-MA-06`) en una rama `fix/auditoria-modo-academico` antes de cerrar la puerta de Etapa 5 (`APROBADO: feature modo-academico`) y pasar a Etapa 6 (`/release v0.2.0`).
- **Modificaciones aplicadas durante la auditoría:** Ninguna sobre código de producto, pruebas ni configuración (protocolo estricto de `/auditar-feature`).

---

## 1. Suite Completa de Verificación y Evidencia Real

### 1.1 Verificaciones automatizadas locales (Windows PowerShell + `npm.cmd`, sobre `main` @ `efa40f7`)

| Verificación | Comando ejecutado | Exit code | Resultado real observado |
| :--- | :--- | :---: | :--- |
| Lint y reglas de seguridad (`SEC-01`) | `npm.cmd run lint` (`eslint .`) | `0` | **PASS** — `0` errores, `0` warnings (`no-eval`, `no-implied-eval`, `no-new-func`, `@typescript-eslint/no-explicit-any`). |
| Typecheck estricto (`strict: true`) | `npm.cmd run typecheck` (`tsc -b --noEmit`) | `0` | **PASS** — `0` errores de tipado en app y tests. |
| Tests + cobertura V8 (`RNF-06`) | `npm.cmd run test:coverage` (`vitest run --coverage`) | `0` | **PASS** — **33/33 archivos de test, 158/158 tests en verde** (`16.70 s`). Global: **92.23% Stmts / 85.13% Branch / 89.89% Funcs / 92.16% Lines**. Umbral estricto `RNF-06` (`src/core/math/**/*.ts`, `perFile: true`): **32/32 archivos al 100% / 100% / 100% / 100%**. |
| Build de producción (`vite build`) | `npm.cmd run build` (`tsc -b && vite build`) | `0` | **PASS** — `132` módulos transformados en `400 ms`. **`0` chunks > 500 kB**. Chunk más grande: `katex-vendor` (`260.96 kB`), `react-vendor` (`218.82 kB`), `xyflow-vendor` (`189.77 kB` + `16.03 kB` CSS, aislado), `index` (`149.43 kB`). |
| Auditoría de dependencias (`SEC-05`) | `npm.cmd audit --audit-level=moderate` | `0` | **PASS** — `found 0 vulnerabilities`. |

**Observaciones de cobertura y compilación (informativas):**
- En `vitest run --coverage` se emite el aviso esperado de `KaTeX` (`strict: 'warn'`) en `TC-00-02a` al bloquear `\htmlClass` (`SEC-02`).
- En `vite build` aparece la nota informativa del bundler `[MODULE_LEVEL_DIRECTIVE] "use no memo"` originada en la dependencia transitiva `node_modules/react-compiler-runtime/dist/index.js` (proveniente de `@xyflow/react@13.1.0`), sin impacto funcional.
- Archivos fuera de `src/core/math/` con menor cobertura unitaria/integración (no sujetos al 100% de `RNF-06`, registrados por transparencia):
  - `src/features/modo-academico/modo-integrador/ModoIntegradorModule.tsx`: `65.38%` Stmts / `49.81%` Branch / `65.57%` Funcs
  - `src/features/modo-academico/respuesta-transitoria/RespuestaTransitoriaModule.tsx`: `70.68%` Stmts
  - `src/features/modo-academico/algebra-bloques/components/BlockDiagramCanvas.tsx`: `71.76%` Stmts
  - `src/core/export/chartExport.ts`: `73.56%` Stmts (ramas de rasterización `<canvas>`/`Image` en `jsdom`)
  - `src/features/modo-academico/respuesta-transitoria/components/TransientMetricsPanel.tsx`: `73.75%` Stmts
  - `src/features/nucleo-ui-navegacion/components/HelpDrawerPanel.tsx`: `76.47%` Stmts
  - `src/features/modo-academico/lugar-raices/components/GainSliderSyncPanel.tsx`: `78.12%` Stmts
  - `src/core/persistence/storage.ts`: `78.78%` Stmts
  - `src/features/modo-academico/respuesta-transitoria/components/InverseDesignPanel.tsx`: `79.91%` Stmts

### 1.2 Pipeline de CI remoto (GitHub Actions sobre `main` @ `efa40f7`)

| Workflow | Run ID | Estado | Duración | Cobertura |
| :--- | :--- | :---: | :---: | :--- |
| `CI` (`.github/workflows/ci.yml`) | `#52835387356` | `completed` / **`success`** | `1m8s` | Lint, Typecheck, Tests + Coverage `RNF-06`, Build, `npm audit`, Gitleaks `v8.30.1` historial completo (`SEC-05`). |
| `Deploy GitHub Pages` (`.github/workflows/deploy-pages.yml`) | `#52835387412` | `completed` / **`success`** | `59s` | Compilación bajo subpath Pages y publicación de artefacto estático. |

### 1.3 Verificación E2E en navegador real sobre build de producción (`vite preview`)

Ejecutada sobre `http://127.0.0.1:4173/` (`npm.cmd run preview -- --host 127.0.0.1 --port 4173 --strictPort`, origen verificado en `BROWSER_HOST_FACTS`, `0` orígenes bloqueados) en viewports **`1280×720`** (escritorio) y **`768×1024`** (tablet):

| Flujo / Vista | Evidencia real observada | Estado |
| :--- | :--- | :---: |
| **Landing Page (`1280×720`)** | `<meta name="referrer" content="no-referrer">` y `<meta http-equiv="Content-Security-Policy">` presentes en el DOM; `16` peticiones `GET` todas a `127.0.0.1:4173` (HTTP `200`); `xyflow-vendor` y `d3-vendor` **no** cargados en Landing; `0` `.katex-error`; `0` desborde horizontal (`828.8 <= 1280`). | **PASS** |
| **Mód. 03 — Estabilidad (Routh-Hurwitz)** | `TP6-Ej8a`: cartel Caso 1 (`ε`), `"2 cambios de signo"`, pero confirmado **`AUD-MA-02`** (columna `"Signo 1.ª col."` en fila `s^1` muestra `"ε→0⁺"` sin signo `"−"` y `0` badges `"Cambio"` en la tabla). `TP6-Ej8c` ("Ver todo desarrollado"): `2` carteles `"Caso especial: fila completa de ceros"`, veredicto `"Inestable"`, `r = 2`, `0` `.katex-error`. `TP6-Ej6`: SVG `KHalfLinesChart` renderizado con contraste analítico (`K < -24,87`, 1 cambio) vs. físico (`K > 0`, mínimo 2 polos SPD). `TP6-Ej4` (`AxisShiftPanel = -1`): `3` polos en `(-1, 0)`, `0` en `(-∞, -1)`, línea `"Re(s) = -1"` en `SPlaneChart`. | **PASS con `AUD-MA-02`** |
| **Mód. 04 — Lugar de las Raíces** | `TP7-Ej1b`: layout 2 columnas en `1280×720` (`sideBySide = true`), `0` desborde; paso Regla 6 -> Regla 4 limpia capas 5–6 en SVG; `s1 = -1 + j` bloquea cálculo de `K` (`-153,43° ≠ ±180°(2k+1)`); `"Sugerir punto válido sobre el L.R."` entrega `s1 = -2 + j`, `K_módulo = 5` y `K_distancias = 5`; `0` `.katex-error`. | **PASS** |
| **Mód. 05 — Respuesta Transitoria y Diseño Inverso** | `TP5-Ej7`: doble método (`≤ 10⁻¹²`), alerta de polos desplazados, tabla de 5 regímenes de `ζ`, alerta `t_s5%` no viable. `TP8-Ej2`: `y(∞) = 2,73`, alerta `S_p% = 0,59% < 1%`, Diseño Inverso `7%..9%` -> `36,33 ≤ K ≤ 41,23` con tramo sombreado en `SPlaneChart`. Reproducción **`AUD-MA-03`** confirmada: `TP3-Ej8` -> Error nulo -> despejar `H = 0,9` -> `"Aplicar al sistema activo"` -> `Modo Integrador` muestra Etapa 1 reduciendo el diagrama antiguo de `TP3-Ej8` (`7 nodos`, `P = K/((1+K)s+1+0,1K)`) mientras Etapa 2 muestra `H = 0,9` (`P = K/(s+1+0,9K)`). | **PASS con `AUD-MA-03`** |
| **Mód. 06 — Modo Integrador (`1280×720` y `768×1024`)** | `TP8-Ej2` en `"Vista completa (6 pasos)"`: 6 etapas visibles, `0` `.katex-error`, `0` desborde horizontal en `1280×720` y `768×1024`; sidebar colapsable accesible, `Decimales UI` (`2` / `3`) operativo, botón flotante `Ayuda` sin solapamiento con `Paso anterior`/`Paso siguiente` (verificado visualmente en captura `final_step_61.png`). En orden 6 (`G = K/[(s+1)..(s+6)], H = 1`) con 6 etapas abiertas se registró fricción de latencia (`OP_TIMEOUT` en el primer clic de `"Aplicar sistema"`, ver `AUD-MA-01`). | **PASS con `AUD-MA-01`** |
| **Totales red / CSP / consola** | `0` violaciones CSP; `0` peticiones a orígenes externos; `0` `.katex-error`. *(Nota de consola: se observaron 2 `IndexSizeError` en `Range.setEnd` reportados en `http://127.0.0.1:4173/:21`; se verificó que `dist/index.html` posee solo 19 líneas y `src/` tiene `0` usos de `setEnd`/`createRange`/`getSelection`, por lo que provienen del harness de automatización del navegador al seleccionar texto sobre nodos dinámicos, no del código de la SPA.)* | **PASS** |

---

## 2. Auditoría de la Matriz de Trazabilidad (`docs/pruebas/matriz-trazabilidad.md`)

Se contrastaron las filas de `docs/pruebas/matriz-trazabilidad.md` contra los **33/33 archivos reales** presentes en `tests/`:

- **Requisitos de la feature `modo-academico` (`RF-06`..`RF-25`):** **20/20** están mapeados con casos de prueba (`TC-MA01-01`..`TC-MA12-03`), Casos Testigo (`CT-01`..`CT-13`), tests unitarios de motor y tests de integración UI, todos en estado **Pasa**.
- **Requisitos base en regresión (`RF-01`..`RF-05`, `RF-31`):** **6/6** mapeados y en estado **Pasa**.
- **Requisitos fuera del alcance de esta feature (correctamente excluidos):** **5/31** (`RF-26`..`RF-30` de la futura feature `modo-simulacion-control`), `CT-14` (entrada rampa `1/s^2`, diferida a Fase 2 según `docs/SRS.md` Sección 1.3) y el límite runtime de pasos RK4 dentro de `SEC-04` (el esquema `.ctrlproj` ya valida `MAX_RK4_STEPS = 50 000`).
- **Huecos de casos negativos / regresión detectados durante la auditoría (a incorporar si se aprueban las correcciones):**
  1. Falta test de regresión en `tests/features/modo-academico/estabilidad-routh.test.tsx` que afirme el renderizado del signo `−` y los 2 badges `"Cambio"` en la tabla de `TP6-Ej8a` (`AUD-MA-02`).
  2. Falta test de regresión en `tests/features/modo-academico/respuesta-transitoria.test.tsx` y `modo-integrador.test.tsx` que verifique la limpieza de `blockDiagram` y `sourcePresetId` al aplicar `H` desde Diseño Inverso sobre un sistema con diagrama previo como `TP3-Ej8` (`AUD-MA-03`).
  3. Falta test de rendimiento/no-recomputación en `ModoIntegradorModule` y `EstabilidadRouthModule` al variar `K` sin cambiar la estructura del sistema (`AUD-MA-01`).

---

## 3. Contraste Requisito por Requisito (`docs/SRS.md` `v1.0.0`)

### 3.1 Requisitos Funcionales de `modo-academico` (`RF-06`..`RF-25`)

| ID | Descripción resumida (`docs/SRS.md`) | Estado | Evidencia y observaciones |
| :--- | :--- | :---: | :--- |
| `RF-06` | Editor interactivo de diagramas de bloques, superposición `N(s)` y validación topológica | **Cumple** | `src/core/math/blocks/validator.ts` (100%), `BlockDiagramCanvas.tsx`, `BlockCanvasNodes.tsx`; `TC-MA02-02`, `TC-MA02-03`, `TC-MA03-01`..`03`. |
| `RF-07` | Reducción canónica paso a paso (`CT-01`, `CT-12`, `CT-13`) y transferencia a Radiografía | **Cumple** | `src/core/math/blocks/reducer.ts` (100%), `BlockReductionStepsView.tsx`; `TC-MA02-01`, `TC-MA03-01`, `TC-MA03-02`, `TC-MA03-03b`. |
| `RF-08` | Entrada por EDO lineal (prima y Leibniz) y Laplace paso a paso (`SEC-01` Contexto 2) | **Cumple** | `edoParser.ts` + `edoTransform.ts` (100%), `EdoInputPanel.tsx`; `TC-MA02-04`, `TC-MA02-05`, `TC-MA03-04`, `TC-MA03-04b`. |
| `RF-09` | Selector Escalón/Impulso (`Y(s) = P(s)R(s)`), factorización y completado de cuadrados | **Cumple** | `roots.ts` + `residues/factorization.ts` (100%), `ResiduosTilModule.tsx`; `TC-MA01-01`, `TC-MA04-02`, `TC-MA04-03`, `TC-MA04-05`, `TC-MA05-01`..`02`. |
| `RF-10` | Residuos por método gráfico (reales y complejos, excluyendo `s1,s2`) y analítico `A_ir` para múltiples (`CT-02`, `CT-03`, `CT-11`) | **Cumple** | `residues/graphical.ts` + `residues/analyticMultiple.ts` (100%), `ResiduesVectorPanel.tsx`; `TC-MA04-01`..`04`, `TC-MA05-01`, `TC-MA05-03`, `AUD-MA5-03`, `AUD-MA5-07`. |
| `RF-11` | TIL paso a paso, evaluación `y(t)` animada y verificación TVF con alerta `tvf-not-applicable` | **Cumple** | `residues/til.ts` (100%), `TilTimeResponsePanel.tsx`, `TimeResponseChart.tsx`; `TC-MA01-04`, `TC-MA04-01`..`04`, `TC-MA05-01`..`03`. |
| `RF-12` | 3 condiciones necesarias de Routh-Hurwitz y mapa de polos SPI / `jω` / SPD | **Cumple** | `routh/necessaryConditions.ts` (100%), `EstabilidadRouthModule.tsx`; `TC-MA06-01`, `TC-MA06-05`, `TC-MA07-02`, `TC-MA07-03`. |
| `RF-13` | Tabla Routh numérica y paramétrica en `K`, `K_crit`, contraste analítico vs. físico `K > 0` y semirrectas (`CT-04`, `CT-06`) | **Cumple** | `routh/rationalInK.ts`, `tableBuilder.ts`, `kIntervals.ts` (100%), `RouthTableView.tsx`, `KHalfLinesChart.tsx`; `TC-MA06-02`, `TC-MA07-02` + E2E `TP6-Ej6`. *(Ver `AUD-MA-01` sobre recálculo innecesario al mover `K` en Radiografía.)* |
| `RF-14` | Casos especiales Routh (Caso 1 `ε → 0⁺` y Caso 2 fila completa de ceros con cartel permanente, `CT-07` `8a`/`8c`) | **Parcial** | Caso 2 (`TP6-Ej8c` doble fila nula, 2 carteles permanentes, `r = 2`, veredicto `Inestable`) y motor de Caso 1 (`TP6-Ej8a`, `signChanges = 2`, `unstable`) cumplen 100%; pero **`AUD-MA-02`**: en `RouthTableView` (`TP6-Ej8a`), la columna `"Signo 1.ª col."` en fila `s^1` omite el signo `−` y no renderiza los 2 badges `"Cambio"`, contradiciendo visualmente el encabezado `"2 cambios de signo en 1.ª columna"`. |
| `RF-15` | Estabilidad relativa por desplazamiento de eje `s = r - σ` (`CT-05`) | **Cumple** | `transform.ts` + `routh/index.ts` (100%), `AxisShiftPanel.tsx`; `TC-MA01-02`, `TC-MA06-04`, `TC-MA06-05`, `TC-MA07-03` + E2E `TP6-Ej4`. *(Ver `AUD-MA-05`: reinicio del desplazamiento al variar `K`.)* |
| `RF-16` | LGR Reglas 1–4, layout 2 columnas y capas reversibles (`CT-08`, `CT-10`) | **Cumple** | `root-locus/rules1to4.ts` (100%), `RootLocusInteractiveCanvas.tsx`, `LugarRaicesModule.tsx`; `TC-MA08-01`, `TC-MA08-03`, `TC-MA09-01` + E2E `TP7-Ej1b`. |
| `RF-17` | LGR Regla 5 (cruces eje `jω` por puente Routh Caso 2 y `s = jω`; aviso "no corresponde" en 2.º orden) | **Cumple** | `root-locus/rule5JwCrossings.ts` (100%); `TC-MA08-01`, `TC-MA08-02`, `TC-MA09-01` + E2E `TP7-Ej1b`. |
| `RF-18` | LGR Regla 6 (condición de ángulo, prueba libre, bloqueo estricto de `K` fuera del LGR y sugerencia válida) | **Cumple** | `root-locus/rules6to7TestPoint.ts` (100%), `TestPointControls.tsx`; `TC-MA08-01`..`02`, `TC-MA09-02` + E2E `TP7-Ej1b`. *(Ver observación menor `AUD-MA-04` sobre multiplicidades `r ≥ 2` en tabla.)* |
| `RF-19` | LGR Regla 7 (verificación geométrica de `K` por distancias coincidente con módulo) | **Cumple** | `root-locus/rules6to7TestPoint.ts` (100%), `TestPointControls.tsx`; `TC-MA08-01`..`02`, `TC-MA09-02` + E2E `K = 5`. *(Ver observación menor `AUD-MA-04` sobre display de `^r` y `monicGainFactor ≠ 1`.)* |
| `RF-20` | Trazado continuo de ramas, tabla por tramos de `K` (con nota `K = 0`) y deslizador `K` sincronizado con `y(t)` | **Cumple** | `root-locus/branches.ts` (100%), `GainSliderSyncPanel.tsx`, `LugarRaicesModule.tsx` (estabilizado por `openLoopKey`); `TC-MA08-03`, `TC-MA09-03`. *(Para el uso del mismo panel dentro de `ModoIntegradorModule`, ver `AUD-MA-01`.)* |
| `RF-21` | Parámetros dinámicos de 2.º orden (`ω_n, ζ, σ, ω_d`), doble método paralelo (`≤ 10⁻¹²`), alerta polos desplazados y tabla de 5 regímenes de `ζ` (`CT-09`) | **Cumple** | `transient/secondOrder.ts` (100%), `SystemParamsDualMethodCard.tsx`; `TC-MA10-01`, `TC-MA11-01` + E2E `TP5-Ej7`. |
| `RF-22` | Métricas temporales referidas a `y(∞) = P(0)` (`t_r = t_c/2`, `t_c, t_p, S_p, T, t_s5/2/1/x%`) y alertas de inviabilidad (`CT-10`) | **Cumple** | `transient/secondOrder.ts` (100%), `TransientMetricsPanel.tsx`; `TC-MA10-02`, `TC-MA11-01` + E2E `TP8-Ej2`. |
| `RF-23` | Sistemas de orden superior: criterio de polos dominantes (`≥ 5`) sin cero cercano (`SUP-02`) o bloqueo + medición numérica (`SUP-01`) | **Cumple** | `transient/higherOrder.ts` (100%), `RespuestaTransitoriaModule.tsx`; `TC-MA10-03`, `TC-MA11-02`. |
| `RF-24` | Diseño inverso en 4 modalidades (`S_p`, rango `K`, `ζ/ω_n`, error nulo), tramo sombreado en plano `s` y aplicación al sistema activo (`CT-10`, `CT-11`, `CT-12`) | **Parcial** | El motor `transient/inverseDesign.ts` (100%) y las 4 modalidades UI cumplen (`TC-MA10-04`, `TC-MA11-03` + E2E); pero **`AUD-MA-03`**: `handleApplyFeedbackH` conserva `blockDiagram` y `sourcePresetId` obsoletos al aplicar un nuevo `H` sobre un proyecto con diagrama de bloques previo (reproducido en `TP3-Ej8`). |
| `RF-25` | Modo Integrador estilo TP8 (6 etapas continuas, `SUP-03` solo modo `a`, exportación `.ctrlproj` e impresión PDF) | **Parcial** | El flujo de 6 etapas en `TP8-Ej2`, `SUP-03`, exportación `.ctrlproj` y `@media print` cumplen (`TC-MA12-01`..`03` + E2E `1280×720` y `768×1024`); pero hereda **`AUD-MA-03`** (Etapa 1 diverge de Etapa 2 tras aplicar `H` desde Diseño Inverso sobre presets con diagrama personalizado) y **`AUD-MA-01`** (recomputación de Routh×2 + LGR en cada tick del deslizador `K`). |

### 3.2 Regresión de Requisitos Base (`nucleo-ui-navegacion`, `v0.1.0`)

| ID | Estado | Evidencia |
| :--- | :---: | :--- |
| `RF-01` (Landing y navegación sin recarga) | **Cumple** | `landing-shell.test.tsx` + E2E Landing (`1280×720`). |
| `RF-02` (12 presets, `.ctrlproj`, exportación SVG/PNG/PDF) | **Cumple** | `ctrlproj-schema.test.ts`, `chart-export.test.ts`, `presets-and-io.test.tsx`, `modo-integrador.test.tsx`. *(Nota vinculada a `AUD-MA-03`: si se exporta `.ctrlproj` tras aplicar `H` en Diseño Inverso sobre `TP3-Ej8`, el archivo incluiría el `blockDiagram` previo desincronizado.)* |
| `RF-03` (Paso a paso vs. "Ver todo desarrollado") | **Cumple** | `step-view-container.test.tsx` + verificación en Módulos 1–6 y E2E. |
| `RF-04` (Radiografía transversal y tooltips técnicos) | **Cumple** | `radiography.test.ts`, `direct-input-radiography.test.tsx`, `error-boundary.test.tsx`. |
| `RF-05` (Ayuda contextual diferida, formulario y `ChartLegendBar`) | **Cumple** | `help-drawer.test.tsx`, `chart-legend-bar.test.tsx`, chunk `HelpDrawerPanel` diferido. |
| `RF-31` (Ingreso directo 4 modos y política `SUP-03`) | **Cumple** | `parser.test.ts`, `direct-input-radiography.test.tsx`, `modo-integrador.test.tsx` (`TC-MA12-03`). |

### 3.3 Requisitos No Funcionales (`RNF-01`..`RNF-06`)

| ID | Criterio (`docs/SRS.md`) | Estado | Evidencia real |
| :--- | :--- | :---: | :--- |
| `RNF-01` | Recálculo y renderizado en sliders `< 150 ms` hasta orden 6 | **Parcial** | En `SystemRadiographyPanel` (`< 5 ms`) y `LugarRaicesModule` (`openLoopKey` estable, LGR orden 6 `< 50 ms`, `TC-MA08-03b`, `TC-MA09-03`) cumple con holgura. En `ModoIntegradorModule` el cálculo puro en orden 6 tarda `6,26 ms` promedio (`8,22 ms` máx), pero el 83% (`5,22 ms`) es recomputación redundante de Routh×2 y LGR que además fuerza re-renders masivos de KaTeX/SVG en `"Vista completa (6 pasos)"` (**`AUD-MA-01`**). |
| `RNF-02` | Precisión `float64`, tolerancia relativa `≤ 10⁻⁶` en `CT-01`..`CT-13` | **Cumple** | Los 13 casos testigo `CT-01`..`CT-13` pasan dentro de `≤ 10⁻⁶` (`≤ 10⁻¹²` en doble método de 2.º orden y verificación `K_módulo = K_distancias`). *(Nota informativa: con el redondeo UI por defecto de 2 decimales, `CT-12` `H = 749/750 = 0,998667` se muestra como `1` en el chip hasta seleccionar `3` decimales en `Decimales UI`, donde muestra `0,999`.)* |
| `RNF-03` | Material Design 3, *Inter* + *KaTeX* local, alto contraste, leyendas visibles | **Cumple** | Fuentes `.woff2` empaquetadas localmente (sin CDN), `0` `.katex-error`, `ChartLegendBar` integrado, coma decimal `{,}`, símbolos `SRS Sec. 2.2` y alertas `SRS Sec. 2.3`. |
| `RNF-04` | Responsividad `≥ 1280×720` y `≥ 768 px` | **Cumple** | Verificado en `vite preview` a `1280×720` y `768×1024`: `0` desborde horizontal, sidebar colapsable, `Decimales UI` accesible, `Ayuda` sin solapamiento. |
| `RNF-05` | Parser seguro sin `eval`/`Function`, sanitización KaTeX, CSP estricta | **Cumple** | `0` usos peligrosos en `src/`, `trust: false` en KaTeX, CSP estricta + `no-referrer` en `dist/index.html`, `0` violaciones CSP y `0` llamadas externas en E2E. |
| `RNF-06` | Cobertura unitaria 100% en `src/core/math/` | **Cumple** | **32/32 archivos** en `src/core/math/**/*.ts` al **100%** `perFile` en sentencias, ramas, funciones y líneas. |

---

## 4. Auditoría de Seguridad (OWASP Top 10, `SEC-01`..`SEC-05`, Secretos y Dependencias)

### 4.1 Checklist OWASP Top 10 (2021) — Contexto SPA 100% Frontend (`ADR-001`)

| Categoría OWASP | Aplicabilidad | Control verificado y evidencia | Estado |
| :--- | :---: | :--- | :---: |
| `A01` Broken Access Control | N/A (sin backend/roles) | Sin autenticación ni recursos remotos (`docs/SRS.md` Sec. 1.4). Política funcional `SUP-03` aplicada en `radiography.ts` y `ModeWorkspaceShell.tsx`. | **N/A / Cumple** |
| `A02` Cryptographic Failures | Baja | Sin credenciales, tokens ni transmisión por red (`connect-src 'none'`). `Referrer-Policy: no-referrer` en `index.html`. | **Cumple** |
| `A03` Injection (XSS / Code / LaTeX) | **Crítica** | `0` ocurrencias de `eval(`, `new Function`, `Function(`, `innerHTML`, `outerHTML`, `document.write`, `javascript:`, `dangerouslySetInnerHTML` (solo comentario JSDoc en `KatexFormula.tsx:42`), `setTimeout('...')` en `src/`. Parser algebraico y EDO con lista blanca cerrada (`SEC-01`, `TC-02-03`, `TC-MA02-05`). `katex.render` siempre con `trust: false` y `strict: 'warn'` (`KatexFormula.tsx:58`, `SemanticTooltipFormula.tsx:212`, `SEC-02`, `TC-00-02a`, `TC-04-03b`). | **Cumple** |
| `A04` Insecure Design | **Alta** | Límites duros contra DoS en cliente (`SEC-04`): expresión `≤ 256` chars, paréntesis `≤ 16`, grado `≤ 8`, diagrama `≤ 50` nodos / `100` aristas, `.ctrlproj ≤ 256 KB` validado antes de `file.text()`. | **Cumple** |
| `A05` Security Misconfiguration | **Alta** | `dist/index.html` inyecta `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob:; connect-src 'none'; object-src 'none'; base-uri 'self'; form-action 'self'" />` y `<meta name="referrer" content="no-referrer" />`. `0` violaciones CSP en E2E. *(Nota: headers HTTP como `X-Frame-Options` / `frame-ancestors` dependen del hosting GitHub Pages y no son configurables por meta tag; documentado como restricción de entorno estático.)* | **Cumple** |
| `A06` Vulnerable and Outdated Components | **Alta** | Dependencias fijadas en `package.json`; `npm.cmd audit --audit-level=moderate` devuelve **`0` vulnerabilidades**; CI ejecuta `npm audit` en cada push/PR (`SEC-05`). | **Cumple** |
| `A07` Identification and Authentication Failures | N/A | Sin sesiones ni autenticación (`docs/SRS.md` Sec. 1.4). | **N/A** |
| `A08` Software and Data Integrity Failures | **Alta** | Importación `.ctrlproj` y lectura `localStorage` validadas por lista blanca estricta (`schemaVersion === "1.0.0"`, finitud numérica, rechazo de `__proto__`/`constructor`/`prototype` en todos los niveles, `SEC-03`, `TC-03-03`..`04`). Workflows de GitHub Actions con versiones fijadas y SHA/tags auditados. | **Cumple** |
| `A09` Security Logging and Monitoring Failures | Baja (cliente) | `0` llamadas `console.*` en `src/`. Manejo controlado de errores mediante `ErrorBoundary` y mensajes estructurados sin filtrar trazas internas ni secretos. | **Cumple** |
| `A10` Server-Side Request Forgery (SSRF) | N/A | Sin backend; `0` llamadas `fetch`/`XMLHttpRequest`/`WebSocket`/`EventSource` en `src/` y CSP `connect-src 'none'`. | **N/A / Cumple** |

### 4.2 Validación en servidor y rate limiting

- **No aplicables** en `v1.0.0` al ser una SPA 100% estática en navegador sin backend ni endpoints (`ADR-001`, `docs/SRS.md` Sección 1.4). Toda entrada de usuario (texto algebraico, EDO, coordenadas, parámetros de diseño inverso, JSON `.ctrlproj` y `localStorage`) se valida en la frontera del motor puro y del esquema de persistencia antes de mutar el store.

### 4.3 Escaneo de secretos en repositorio e historial Git completo

- **`.gitignore`:** Excluye `.env`, `.env.*` (con excepción controlada `!.env.example`), claves y artefactos locales.
- **Historial Git completo (`81` commits en `main`):**
  - `0` archivos sensibles (`.env*` distintos de `.env.example`, `.pem`, `.key`) rastreados en toda la historia.
  - `0` coincidencias de patrones de credenciales/claves (`AKIA*`, `ghp_*`, `gho_*`, `github_pat_*`, `sk-*`, `AIza*`, `PRIVATE KEY`) en todos los commits.
  - Escaneo automatizado **Gitleaks `v8.30.1`** ejecutado sobre historial completo en CI `#52835387356` con resultado **`success`**.

---

## 5. Auditoría de Datos Personales y Cumplimiento Legal (Ley 25.326)

| Dimensión | Evaluación verificada |
| :--- | :--- |
| **Qué se recopila** | Ningún dato personal, identificador de usuario, correo, IP ni telemetría. Solo estado técnico de modelos matemáticos (`G(s), H(s), K`, diagramas de bloques) y preferencias locales de interfaz (`displayDecimals`, modo/módulo activo). |
| **Finalidad** | Continuidad local de sesión de estudio y exportación/importación de ejercicios de la cátedra (`RF-02`). |
| **Dónde se almacena** | Exclusivamente en `localStorage` del navegador del usuario (`src/core/persistence/storage.ts`, clave versionada) y en archivos `.ctrlproj` guardados bajo acción explícita del usuario. `0` cookies (`document.cookie`), `0` `sessionStorage`, `0` `indexedDB`, `0` transmisiones de red (`connect-src 'none'`). |
| **Cómo se elimina** | Eliminación inmediata desde los controles de almacenamiento del navegador (`Datos del sitio` / `localStorage.clear()`) o reemplazo al cargar otro preset/proyecto. |
| **Cumplimiento `.agents/rules/proyecto.md` Sec. 5 / Ley 25.326** | **Cumple** — No existe recolección, tratamiento ni cesión de datos personales. Política declarada y coherente en `docs/diseno/seguridad-y-amenazas.md` Sección 4. |

---

## 6. Rendimiento y Operación

### 6.1 Benchmark empírico de rendimiento (`RNF-01`, `AUD-MA-01`)

Para cuantificar el impacto real del hallazgo `AUD-MA-01`, se ejecutó un benchmark sobre el código fuente exacto (`Vite SSR` sobre `src/core/math/**`, réplica del cómputo disparado por cada tick del deslizador `K` en `ModoIntegradorModule.tsx`):

| Sistema evaluado (`G(s), H(s) = 1`) | Promedio actual / tick | Máximo actual / tick | Desglose promedio (`rad / routh×2 / lgr / trans / til×2`) | Con memo estable (`rad + trans + til×1`) |
| :--- | :---: | :---: | :--- | :---: |
| Orden 2 (`TP8-Ej2`: `3K/(s²+8s+2)`) | `1,78 ms` | `3,88 ms` | `0,10 / 0,21 / 0,73 / 0,55 / 0,19 ms` | `0,74 ms` (`-58%`) |
| Orden 4 (`K/[(s+1)..(s+4)]`) | `4,92 ms` | `9,96 ms` | `0,11 / 0,48 / 2,29 / 1,67 / 0,38 ms` | `1,97 ms` (`-60%`) |
| Orden 6 (`K/[(s+1)..(s+6)]`) | `6,26 ms` | `8,22 ms` | `0,07 / 1,33 / 3,89 / 0,63 / 0,34 ms` | `0,87 ms` (`-86%`) |

- **Interpretación:** En cómputo matemático puro, incluso orden 6 se mantiene en `6,26 ms` (`<< 150 ms`), pero **`83%` del tiempo (`5,22 ms`) es trabajo redundante** (Routh se calcula incluso dos veces cuando no hay `minInstabilityRange`, y LGR completo se recalcula entero). Al producirse nuevas referencias de objeto en `routhData` y `lgrData` en cada tick de `K`, React además vuelve a reconciliar los árboles KaTeX y SVG de las Etapas 3 y 4 cuando `"Vista completa (6 pasos)"` está abierta (en el QA E2E se observó un `OP_TIMEOUT` al pulsar `"Aplicar sistema"` en orden 6 con las 6 etapas desplegadas, y ciclos E2E de `203–222 ms` por tick con `ArrowRight`, cifra que incluye el overhead de IPC/auto-wait del runner `webview_browser`).

### 6.2 Manejo de errores, logs y documentación operativa

- **Manejo de errores:** `ErrorBoundary` en raíz, `MathParserError` tipado con códigos claros, validación defensiva previa a cada cálculo y recuperación silenciosa en `storage.ts` ante JSON corrupto.
- **Logs:** `0` llamadas `console.*` en `src/` (sin fuga de datos ni ruido en producción).
- **Respaldo y Runbook:** `docs/operacion/runbook-despliegue-y-rollback.md` (`v1.0.0`) documenta entornos, `VITE_BASE_PATH`, checklist pre-release, despliegue GitHub Pages, prueba de humo, rollback sin reescritura de historial y procedimiento de hotfix. *(Sugerencia para Etapa 6: ampliar la tabla de prueba de humo de su Sección 5 para incluir una verificación rápida de los módulos 3–6 de `modo-academico`.)*
- **Manual de usuario y `README.md`:** Desactualizados en versión `v0.1.0` / Módulos 1–5 y con una contradicción de política `SUP-03` en `docs/operacion/manual-de-usuario.md:57-60` (registrado en `AUD-MA-06`).

---

## 7. Hallazgos Clasificados por Severidad

**Resumen:** `0` Críticos · `0` Altos · **`3` Medios** · **`3` Bajos**.

| ID | Severidad | Requisitos | Ubicación | Descripción y evidencia | Recomendación |
| :--- | :---: | :---: | :--- | :--- | :--- |
| `AUD-MA-01` | **Media** | `RNF-01`, `RF-20`, `RF-25`, `RF-13` | `src/features/modo-academico/modo-integrador/ModoIntegradorModule.tsx:513-608`, `src/features/modo-academico/estabilidad-routh/EstabilidadRouthModule.tsx:136-208`, `src/store/useControlStore.ts:270-281` | `setGainK` genera nuevas referencias de `characteristicPoly` y `openLoopGH` en cada tick del deslizador `K`. A diferencia de `LugarRaicesModule.tsx:60-80` (que memoiza por clave estructural `openLoopKey`), `ModoIntegradorModule` recalcula `routhData` (llamando además a `buildParametricRouthTable` y `analyzeParametricKIntervals` por segunda vez cuando no hay `minInstabilityRange`), `lgrData` entero y `computeResiduesAndTil` dos veces (`tilData` + `GainSliderSyncPanel`) en cada tick de `K` (`83%` de CPU redundante en orden 6 y re-renders innecesarios de KaTeX/SVG en `"Vista completa"`). Lo mismo ocurre con `computeState` en `EstabilidadRouthModule` al variar `K` desde la cabecera colapsable de Radiografía. | Estabilizar las claves estructurales (`characteristicPolyKey`, `openLoopKey`) en `ModoIntegradorModule` y `EstabilidadRouthModule` (como ya hace `LugarRaicesModule`), reutilizar `halfLines` desde `evaluateRouth` sin doble construcción de tabla paramétrica y compartir `tilData` con `GainSliderSyncPanel` en lugar de calcular TIL dos veces. |
| `AUD-MA-02` | **Media** | `RF-14`, `CT-07` (`8a`), `CU-08` | `src/core/math/routh/tableBuilder.ts:349-355`, `src/features/modo-academico/estabilidad-routh/components/RouthTableView.tsx:20-33, 75-88, 185-211` | **Confirmado en E2E (`TP6-Ej8a`):** En Caso Especial 1 (`ε → 0⁺`), `tableBuilder.ts` evalúa exactamente `signNearZeroPositive` (`-1`) para contar `signChanges = 2`, pero asigna `numericFirstCol = undefined` a filas con expresiones racionales en `ε` (fila `s^1`: `(3ε-10)/ε`) sin exponer el signo límite. En consecuencia, `RouthTableView` renderiza `"ε→0⁺"` sin signo `−` y **`0` badges `"Cambio"`** en toda la tabla, contradiciendo visualmente el encabezado `"2 cambios de signo en 1.ª columna"`. | Agregar campo opcional `firstColLimitSign?: -1 \| 0 \| 1` en `RouthRow` (poblado con `signNearZeroPositive` en `buildNumericRouthTable`), usarlo en `RouthTableView.getNumericSign` (mostrando `− (ε→0⁺)` y los 2 badges `"Cambio"`), mantener 100% `perFile` en `src/core/math/` y añadir test de regresión en `estabilidad-routh.test.tsx`. |
| `AUD-MA-03` | **Media** | `RF-24`, `RF-25`, `RF-02` | `src/features/modo-academico/respuesta-transitoria/RespuestaTransitoriaModule.tsx:204-219`, `src/features/modo-academico/modo-integrador/ModoIntegradorModule.tsx:763-778` | **Confirmado en E2E (`TP3-Ej8`):** Al aplicar un nuevo bloque `H` calculado en Diseño Inverso (`Error estacionario nulo -> Despejar H`), `handleApplyFeedbackH` realiza `{ ...projectBase, G: openLoopG, H: newH }`, preservando `blockDiagram` y `sourcePresetId` del proyecto anterior. Al abrir `Modo Integrador` (Etapa 1) o `Álgebra de Bloques`, se sigue reduciendo el diagrama antiguo de `TP3-Ej8` (`P = K/((1+K)s+1+0,1K)`) en contradicción directa con Etapa 2 (`H = 0,9`, `P = K/(s+1+0,9K)`), y cualquier exportación `.ctrlproj` posterior arrastraría un `blockDiagram` inconsistente. | Al aplicar `H` desde Diseño Inverso, limpiar explícitamente `blockDiagram: undefined`, `sourcePresetId: undefined` y `extraParams: undefined` (igual que hace `DirectInputPanel.tsx` al construir un proyecto nuevo) y agregar test de regresión cubriendo `TP3-Ej8 -> Diseño Inverso H -> Modo Integrador`. |
| `AUD-MA-04` | **Baja** | `RF-18`, `RF-19` | `src/core/math/root-locus/rules6to7TestPoint.ts:44-76, 107-110`, `src/core/math/root-locus/index.ts:363-374`, `src/features/modo-academico/lugar-raices/components/TestPointControls.tsx:146-186, 223-240, 343-354` | El cálculo numérico `float64` de `angleSumDeg`, `kByMagnitude` y `kByDistances` es exacto (`RNF-02`), pero el desglose visual de Reglas 6 y 7 omite la multiplicidad `r ≥ 2` en `TestPointEvaluation.vectors` y no muestra el factor `monicGainFactor ≠ 1` en la fórmula desplegada de `K_distancias` (por ejemplo, en `2K/(s(s+4))` el cociente visual `∏d_p / ∏d_z` da `5` mientras `K_distancias = 2,5`). | Exponer `multiplicity` en cada vector de `TestPointEvaluation.vectors` y mostrar `^r` y el factor `1 / |k_mónico|` en el desarrollo KaTeX de Reglas 6 y 7 cuando correspondan. |
| `AUD-MA-05` | **Baja** | `RF-15`, `RF-25` | `src/features/modo-academico/estabilidad-routh/EstabilidadRouthModule.tsx:133`, `src/features/modo-academico/modo-integrador/ModoIntegradorModule.tsx:875`, `src/features/modo-academico/estabilidad-routh/components/AxisShiftPanel.tsx:87` | `systemKey` incluye `:K=${gainK}`. Si el estudiante aplica un desplazamiento de eje (ej. `-1`) en un sistema paramétrico y luego mueve el deslizador `K` (Etapa 4 o Radiografía), `AxisShiftPanel` descarta el desplazamiento aplicado en lugar de recalcularlo automáticamente para el nuevo `K`. | Desacoplar `systemKey` de `gainK` (usar clave estructural del sistema), de modo que `AxisShiftPanel` recalcule `evaluateAxisShift(numericPoly, activeSigma)` en vivo al variar `K` y solo se reinicie al cambiar de ejercicio/modelo. |
| `AUD-MA-06` | **Baja** | `RF-02`, `SUP-03` (Docs) | `docs/operacion/manual-de-usuario.md:3, 9-23, 57-60`, `README.md:7-14` | `docs/operacion/manual-de-usuario.md:57-60` afirma erróneamente que los modos de ingreso `b` (`G(s)H(s)`), `c` (`P(s)`) y `d` (`q(s)`) habilitan **"Modo Integrador"**, contradiciendo `docs/SRS.md` (`RF-25`, `RF-31`, `SUP-03`), `radiography.ts` y `TC-MA12-03` (solo habilitado en modo `a`). Además, tanto el manual (`v0.1.0`) como `README.md` (estado congelado en Módulos 1–5, `18/18` archivos, `12/31` RF) requieren actualización para reflejar los 12/12 módulos integrados de `modo-academico`. | Corregir la tabla `SUP-03` en `docs/operacion/manual-de-usuario.md` y actualizar ambos documentos antes o al inicio de Etapa 6 (`/release v0.2.0`). |

---

## 8. Detención Obligatoria y Decisión Requerida (Puerta Etapa 5)

En cumplimiento de `/auditar-feature` (Paso 8) y las Reglas Globales (Secciones 5 y 6):
- **No se modificó código de producto, tests ni documentación operativa durante esta auditoría.**
- La puerta de Etapa 5 solo se cierra con CI en verde y aprobación explícita del usuario (`APROBADO: feature modo-academico`).

### Opciones de resolución

1. **Opción A (Recomendada) — Remediar los 6 hallazgos (`AUD-MA-01`..`AUD-MA-06`) en rama `fix/auditoria-modo-academico` antes de cerrar Etapa 5:**
   - *Pros:* Elimina las 3 inconsistencias funcionales/rendimiento de severidad Media (`AUD-MA-01`, `AUD-MA-02`, `AUD-MA-03`), pule los 2 detalles pedagógicos (`AUD-MA-04`, `AUD-MA-05`), alinea `README.md` y `manual-de-usuario.md` (`AUD-MA-06`) y deja `v0.2.0` sin deuda conocida ni contradicciones con el SRS.
   - *Contras:* Requiere un ciclo corto adicional de implementación, tests de regresión, QA y merge antes de `/release v0.2.0`.
2. **Opción B — Remediar solo los 3 hallazgos Medios (`AUD-MA-01`..`AUD-MA-03`) + corrección normativa `AUD-MA-06`:**
   - *Pros:* Cierra todas las inconsistencias funcionales, de rendimiento y documentales normativas en un diff aún más acotado, difiriendo `AUD-MA-04` y `AUD-MA-05` como deuda menor documentada.
   - *Contras:* Deja abiertos dos detalles pedagógicos menores en LGR (`r ≥ 2` / `monicGainFactor`) y persistencia del desplazamiento de eje al mover `K`.
3. **Opción C — Aceptar los 6 hallazgos como deuda técnica documentada y cerrar Etapa 5 ahora:**
   - *Pros:* Permite avanzar de inmediato a Etapa 6 (`/release v0.2.0`) dado que no hay hallazgos Críticos ni Altos y CI está en verde.
   - *Contras:* Publicaría `v0.2.0` con las inconsistencias visibles de `AUD-MA-02` (`TP6-Ej8a`), `AUD-MA-03` (`TP3-Ej8` + Diseño Inverso `H`) y el recálculo redundante `AUD-MA-01` en `ModoIntegradorModule`.
