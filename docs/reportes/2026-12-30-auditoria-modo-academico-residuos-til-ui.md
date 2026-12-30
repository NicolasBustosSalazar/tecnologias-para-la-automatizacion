# Auditoría Integral (`/auditar-feature`) — Corte `feature/modo-academico-residuos-til-ui`

- **Proyecto:** Plataforma Web Interactiva — Tecnologías para la Automatización (ex Teoría de Control)
- **Fecha de auditoría:** 2026-12-30
- **Rama y commit auditados:** `feature/modo-academico-residuos-til-ui` @ `f2968246b8183982238a2c57cce90fcd3c7f5f41` (`docs(residuos-til-ui): registrar evidencia de CI en verde [SEC-05]`)
- **Alcance auditado:** Corte acumulado sobre la rama `feature/modo-academico-residuos-til-ui`, integrado por:
  - Feature base `nucleo-ui-navegacion` (`v0.1.0`: `RF-01`..`RF-05`, `RF-31`),
  - Módulos 1 a 4 de `modo-academico` ya integrados en `main` (`raices-y-graficos-base`, `algebra-bloques-motor`, `algebra-bloques-ui`, `residuos-til-motor`: `RF-06`..`RF-11` motor),
  - Módulo 5 de `modo-academico` en pausa de aprobación (`residuos-til-ui`: `RF-09`..`RF-11` UI, `CU-07`).
- **Aclaración formal de etapa y puertas (Reglas Globales Secciones 5 y 6):**
  - La feature completa `modo-academico` (`docs/planes/2026-12-29-plan-modo-academico.md` `v1.0.0`) comprende **12 módulos** (`RF-06`..`RF-25`). Los Módulos 6 a 12 (`estabilidad-routh`, `lugar-raices`, `respuesta-transitoria`, `modo-integrador`: `RF-12`..`RF-25`) están planificados y aún no implementados.
  - Por consiguiente, este informe cumple el procedimiento completo de `/auditar-feature` sobre el corte actual de `feature/modo-academico-residuos-til-ui`, pero **no cierra la puerta Etapa 5 de la feature completa `modo-academico`** (`APROBADO: feature modo-academico`, que aplica cuando los 12 módulos estén aprobados) ni sustituye la aprobación explícita del Módulo 5 (`APROBADO: residuos-til-ui`).
- **Referencias normativas:** `docs/SRS.md` (`v1.0.0`), `docs/casos-de-uso/casos-de-uso-v1.md` (`v1.0.0`), `docs/adr/ADR-001-arquitectura-y-motor-matematico.md` (`Aceptado`), `docs/adr/ADR-002-graficos-animados-editor-bloques-ui.md` (`Aceptado`), `docs/diseno/modelo-de-datos-y-contratos-internos.md` (`v1.0.0`), `docs/diseno/seguridad-y-amenazas.md` (`v1.0.0`), `docs/planes/2026-12-29-plan-modo-academico.md` (`v1.0.0`), `docs/pruebas/matriz-trazabilidad.md`, `.agents/rules/proyecto.md`.
- **Dictamen final (post-remediación Opción A `AUD-MA5-01`..`AUD-MA5-09`):** **REMEDIADO, VERIFICADO EN CI (`#52760033172`) E INTEGRADO EN `main`** (`0` Críticos, `0` Altos abiertos, `0` Medios abiertos, `0` Bajos abiertos; `119/119` tests en `23` suites, `100%` `perFile` en `18/18` archivos de `src/core/math/**/*.ts`, grafo de chunks acíclico con `0` descargas de `xyflow-vendor`/`d3-vendor` en Landing, E2E `1280×720`/`768×1024` PASS y CI remoto en verde). La puerta Etapa 5 de la feature completa `modo-academico` permanece abierta hasta completar Módulos 6 a 12.

---

## 1. Ejecución de Suite Completa y Verificaciones (Salida Real)

Todas las verificaciones locales se ejecutaron en limpio sobre `feature/modo-academico-residuos-til-ui` (`f296824`) en Windows/PowerShell mediante `npm.cmd` (`node v26.15.0`, `npm 11.21.3`), contrastadas contra GitHub Actions remoto y pruebas E2E sobre el build de producción (`vite preview` en `http://127.0.0.1:4173/`).

| Verificación | Comando / Entorno | Resultado | Evidencia real |
| :--- | :--- | :---: | :--- |
| Lint estático y reglas `SEC-01` | `npm.cmd run lint` (`eslint .`) | **PASS (`0`)** | 0 errores, 0 warnings (`no-eval`, `no-implied-eval`, `no-new-func`, `@typescript-eslint/no-explicit-any`). |
| Typecheck estricto | `npm.cmd run typecheck` (`tsc -b --noEmit`) | **PASS (`0`)** | 0 errores en `tsconfig.app.json` y `tsconfig.node.json` (`strict: true`). |
| Suite unitaria e integración + cobertura | `npm.cmd run test:coverage` (`vitest run --coverage`) | **PASS (`0`)** | **23/23 archivos, 115/115 tests pasando** en `12.02 s`. Cobertura global: `92.67%` Stmts / `85.70%` Branch / `91.10%` Funcs / `92.64%` Lines. |
| Umbral `RNF-06` (`src/core/math/**`) | `vite.config.ts` (`perFile: true`, 100%) | **PASS (`0`)** | **18/18 archivos de `src/core/math/**/*.ts` al 100%** en líneas, ramas, funciones y sentencias. |
| Build de producción | `npm.cmd run build` (`tsc -b && vite build`) | **PASS (`0`)** | Compilación en `575 ms`, `103` módulos, **0 advertencias de chunk > 500 kB** (`katex-vendor` `260.96 kB`, `xyflow-vendor` `258.08 kB`, `react-vendor` `205.59 kB`, `index` `151.89 kB`, `AlgebraBloquesModule` `77.91 kB`, `ResiduosTilModule` `61.48 kB`, `HelpDrawerPanel` `51.98 kB`, `d3-vendor` `8.94 kB`). Nota informativa `MODULE_LEVEL_DIRECTIVE` en `react-compiler-runtime` (`AUD-MA5-09`). |
| Auditoría de dependencias (`SEC-05`) | `npm.cmd audit --audit-level=moderate` | **PASS (`0`)** | `found 0 vulnerabilities`. |
| CI remoto sobre HEAD (`f296824`) | GitHub Actions Run `#52683118872` | **FAIL (`AUD-MA5-01`)** | `Escaneo de secretos (SEC-05)` (Gitleaks `v8.30.1` historial completo): **`success`**. `Lint, Typecheck, Tests, Build y Audit`: **`failure`** (`114 passed | 1 failed`: timeout de `1000 ms` en `TC-05-01` de `help-drawer.test.tsx:42` al cargar `React.lazy` bajo cobertura V8). El commit anterior `c7fd603` había pasado (`#52682942174`: `success`). |
| E2E flujos críticos (`CU-01`..`CU-07`) | Navegador real sobre `vite preview` (`http://127.0.0.1:4173/`, `1280×720` y `768×1024`) | **PASS** *(con observaciones)* | `0` errores de consola/CSP, `0` peticiones externas (`15/15` locales HTTP `200` en Landing), `0` `.katex-error`, `0 px` de overflow horizontal en ambos viewports, flujos `TP3-Ej8`, EDO, `TP3-Ej9`, `TP4-Ej5`, impulso, `1/(s-1)` (alerta TVF) y ayuda verificados. Observaciones registradas en `AUD-MA5-04`, `AUD-MA5-05` y nota de latencia `RNF-01`. |

### Detalle de cobertura relevante (`v8`, `vitest run --coverage`)

- **Motor matemático (`src/core/math/**/*.ts` — `RNF-06`):** `18/18` archivos al **100% / 100% / 100% / 100%** (`types.ts`, `radiography.ts`, `parser/{tokenizer,parser,toRational}.ts`, `polynomial/{operations,parametric,latex,roots,transform}.ts`, `blocks/{validator,reducer,edoParser,edoTransform}.ts`, `residues/{factorization,graphical,analyticMultiple,til}.ts`).
- **Módulo 5 (`src/features/modo-academico/residuos-til/`):**
  - `ResiduosTilModule.tsx`: `95.83%` Stmts / `83.33%` Branch / `95.83%` Funcs / `95.31%` Lines.
  - `ResiduesVectorPanel.tsx`: `96.66%` Stmts / `89.10%` Branch / `100%` Funcs / `96.29%` Lines.
  - `TilTimeResponsePanel.tsx`: `95.18%` Stmts / `87.83%` Branch / `95.83%` Funcs / `94.66%` Lines.
- **Gráficos transversales (`src/components/charts/`):** `ChartLegendBar.tsx` `100%`, `SPlaneChart.tsx` `93.08%` Stmts (`100%` Funcs), `TimeResponseChart.tsx` `96.36%` Stmts (`100%` Funcs).
- **Áreas fuera de `src/core/math/` con cobertura `< 80%` en sentencias (no incumplen `RNF-06`, registradas por transparencia):**
  - `src/core/export/chartExport.ts` (`70.12%` Stmts / `58.33%` Funcs): ramas de `Image.onload` y `canvas.toBlob` no ejecutables en `jsdom` (ejercitadas en navegador real).
  - `src/features/modo-academico/algebra-bloques/components/BlockDiagramCanvas.tsx` (`71.76%` Stmts / `63.81%` Branch): ramas interactivas de arrastre de canvas React Flow no disparadas en `jsdom`.
  - `src/features/nucleo-ui-navegacion/components/ProjectIOControls.tsx` (`76.19%` Stmts), `HelpDrawerPanel.tsx` (`76.47%` Stmts) y `src/core/persistence/storage.ts` (`78.78%` Stmts).

---

## 2. Auditoría de la Matriz de Trazabilidad (`docs/pruebas/matriz-trazabilidad.md`)

Se recorrió la matriz completa (`RF-01`..`RF-31`, `RNF-01`..`RNF-06`, `SEC-01`..`SEC-05`).

### 2.1 Resumen de cobertura por estado

- **RF completos con caso de prueba y test automatizado en verde (12/31):** `RF-01`..`RF-05`, `RF-31` (`nucleo-ui-navegacion`) y `RF-06`..`RF-11` (`modo-academico`, Módulos 1 a 5: `algebra-bloques` y `residuos-til`).
- **RF de `modo-academico` cubiertos parcialmente solo por infraestructura transversal de Módulo 1 (2/31):**
  - `RF-15`: sustitución binomial `CT-05` (`TC-MA01-02` en `roots.test.ts` pasa); faltan motor de Routh desplazado y UI (`TC-MA06-04`, `TC-MA07-03`, Módulos 6 y 7).
  - `RF-16`: lienzo `SPlaneChart` (`TC-MA01-03` en `s-plane-chart.test.tsx` pasa); faltan motor y UI de Reglas 1–4 del LGR (`TC-MA08-01`, `TC-MA09-01`, Módulos 8 y 9).
- **RF de `modo-academico` SIN test automatizado (planificados en Módulos 6 a 12 — 12/31):**
  - `RF-12`, `RF-13`, `RF-14` (`estabilidad-routh`, Módulos 6 y 7),
  - `RF-17`, `RF-18`, `RF-19`, `RF-20` (`lugar-raices`, Módulos 8 y 9),
  - `RF-21`, `RF-22`, `RF-23`, `RF-24` (`respuesta-transitoria`, Módulos 10 y 11),
  - `RF-25` (`modo-integrador`, Módulo 12).
- **RF de feature futura `modo-simulacion-control` SIN test ni plan (5/31):** `RF-26`, `RF-27`, `RF-28`, `RF-29`, `RF-30`.
- **Casos testigo diferidos a Fase 2:** `CT-14` (rampa `1/s^2`, TP4 Ej. 5b — diferido explícitamente en `docs/SRS.md` Sec. 1.3).

### 2.2 Trazabilidad detallada de RF implementados en la rama auditada (`RF-06`..`RF-11` + base)

| ID | Módulo SRS | Casos de prueba | Suites automatizadas verificadas | Estado en Matriz |
| :--- | :--- | :--- | :--- | :---: |
| `RF-01`..`RF-05`, `RF-31` | `nucleo-ui-navegacion` (`v0.1.0`) | `TC-00-01`..`TC-05-04`, `AUD-F1-01`..`AUD-F1-08` | `landing-shell`, `presets-and-io`, `step-view-container`, `radiography`, `error-boundary`, `direct-input-radiography`, `help-drawer`, `chart-legend-bar`, `parser`, `polynomial`, `ctrlproj-schema`, `chart-export`, `katex-security` | Completo *(con flakiness CI en `TC-05-01`, `AUD-MA5-01`)* |
| `RF-06` | `algebra-bloques` (Mód. 2 y 3) | `TC-MA02-02`, `TC-MA02-03`, `TC-MA03-01`..`TC-MA03-03` | `tests/core/math/blocks-reducer.test.ts`, `tests/features/modo-academico/algebra-bloques.test.tsx` | Completo *(falta regresión de persistencia `.ctrlproj` con `extraParams` por defecto, `AUD-MA5-02`)* |
| `RF-07` | `algebra-bloques` (Mód. 2 y 3) | `TC-MA02-01` (`CT-01`, `CT-12`, `CT-13`), `TC-MA03-01`, `TC-MA03-02`, `TC-MA03-03b` | `tests/core/math/blocks-reducer.test.ts`, `tests/features/modo-academico/algebra-bloques.test.tsx` | Completo |
| `RF-08` | `algebra-bloques` (Mód. 2 y 3) | `TC-MA02-04`, `TC-MA02-05`, `TC-MA03-04`, `TC-MA03-04b` | `tests/core/math/edo-parser.test.ts`, `tests/features/modo-academico/edo-input.test.tsx` | Completo |
| `RF-09` | `residuos-til` (Mód. 1, 4 y 5) | `TC-MA01-01`, `TC-MA04-02`, `TC-MA04-03`, `TC-MA04-05`, `TC-MA05-01`, `TC-MA05-02` | `tests/core/math/roots.test.ts`, `residues-factorization-graphical.test.ts`, `residues-multiple-til.test.ts`, `tests/features/modo-academico/residuos-til.test.tsx` | Completo |
| `RF-10` | `residuos-til` (Mód. 4 y 5) | `TC-MA04-01` (`CT-02`), `TC-MA04-02` (`CT-03`), `TC-MA04-03` (`CT-11`), `TC-MA04-04` (`b`), `TC-MA05-01`, `TC-MA05-03` | `residues-factorization-graphical.test.ts`, `residues-multiple-til.test.ts`, `tests/features/modo-academico/residuos-til.test.tsx` | Completo *(falta caso UI de polo complejo múltiple, `AUD-MA5-03`)* |
| `RF-11` | `residuos-til` (Mód. 1, 4 y 5) | `TC-MA01-04`, `TC-MA04-01`..`TC-MA04-04`, `TC-MA05-01`..`TC-MA05-03` | `tests/components/time-response-chart.test.tsx`, `residues-factorization-graphical.test.ts`, `residues-multiple-til.test.ts`, `tests/features/modo-academico/residuos-til.test.tsx` | Completo |

---

## 3. Contraste Requisito por Requisito contra `docs/SRS.md` (`v1.0.0`)

### 3.1 Requisitos Funcionales (`RF-01`..`RF-25`, `RF-31`)

| ID | Requisito | Estado | Evidencia de comportamiento real y observaciones |
| :--- | :--- | :---: | :--- |
| `RF-01` | Landing Page y Selección de Modo (`CU-01`) | **Cumple** | Título oficial exacto, 2 tarjetas, navegación SPA sin recarga, Header persistente; verificado en `landing-shell.test.tsx` y E2E (se confirmó además que pulsar `"Modo Académico"` activo mantiene el sidebar abierto, descartando observación previa — `AUD-MA5-09`). |
| `RF-02` | Estado Global, Catálogo y Exportación (`CU-02`) | **Parcial** *(observaciones `AUD-MA5-02`, `AUD-MA5-04`)* | Los 12 presets, `localStorage`, `.ctrlproj`, SVG/PNG y PDF funcionan en el flujo nominal (`presets-and-io.test.tsx`, `chart-export.test.ts`, E2E). Sin embargo: (1) al reducir un bloque con `extraParams` por defecto (`a`, `K1`, `K2`) sin editar su input numérico, `nextProject.extraParams` no se persiste y falla `serializeCtrlProj` (`AUD-MA5-02`); (2) en `"Ver todo desarrollado"` con 3 gráficos simultáneos en `residuos-til`, `findActiveChartSvg()` solo exporta el primero del DOM (`AUD-MA5-04`). |
| `RF-03` | Paso a Paso vs. Vista Completa (`CU-04`) | **Cumple** | `StepViewContainer` despliega un paso por defecto, alterna `"Ver todo desarrollado"` y conserva paso activo y señal `step`/`impulse` en `residuos-til` y `algebra-bloques` (`TC-01-04`, `TC-MA05-02`, E2E). |
| `RF-04` | Radiografía del Sistema (`CU-02`, `CU-03`, `CU-05`, `CU-06`) | **Cumple** | Panel fijo al cierre de `algebra-bloques` y colapsable en cabecera de `residuos-til` y módulos restantes; actualización reactiva ante `G(s)`, `H(s)` y `K` (verificado en E2E sobre `TP3-Ej8` y `TP4-Ej5` `K = 9 -> 16`). |
| `RF-05` | Ayuda Contextual y Leyendas Fijas (`CU-04`) | **Cumple** *(con `VACÍO-04` y flakiness CI `AUD-MA5-01`)* | `HelpDrawer` con 4 pestañas cerradas sin mutar estado (verificado en E2E con `0` errores CSP/consola), `HelpTrigger` en pasos de `algebra-bloques` y `residuos-til`, `ChartLegendBar` visible en `SPlaneChart` y `TimeResponseChart` (`3` barras visibles en E2E de `TP3-Ej9`). |
| `RF-31` | Ingreso Directo de Expresiones (`CU-03`, `SUP-03`) | **Cumple** | 4 modos (`a`..`d`), parser seguro, vista previa KaTeX, bloqueo `SUP-03` verificado en `TC-04-01`..`TC-04-02`, `TC-MA05-03` (modo `q(s)` bloquea `residuos-til`) y E2E (ingreso directo `P(s) = 1/(s-1)` en `residuos-til`). |
| `RF-06` | Constructor Visual de Diagramas de Bloques (`CU-05`) | **Parcial** *(observación `AUD-MA5-02`)* | Editor `@xyflow/react` con bloques $G_i/H_i$, ganancia $K$, puntos de suma `+/-`, perturbación $N(s)$ con superposición, vista previa KaTeX y validación topológica con resaltado `data-node-issue` (`TC-MA02-02`..`03`, `TC-MA03-01`..`03`, E2E). Presenta la brecha de sincronización de `extraParams` por defecto hacia el store/persistencia (`AUD-MA5-02`). |
| `RF-07` | Reducción Canónica Paso a Paso (`CU-05`) | **Cumple** | Reproduce exactamente `CT-01` (`TP3-Ej8`: $P(s)=\frac{K}{(1+K)s+1+0{,}1K}$), `CT-12` y `CT-13` (preservando aviso de orden 0 `TC-02-06f`), envía resultado automáticamente a Radiografía (`TC-MA02-01`, `TC-MA03-01`, `TC-MA03-03b`, E2E). |
| `RF-08` | Entrada Alternativa por EDO (`CU-06`) | **Cumple** | Soporta prima y Leibniz hasta orden 8, muestra los 4 pasos de Laplace y obtiene $P(s)=\frac{5}{s^2+2s+5}$ para $\ddot{y}+2\dot{y}+5y=5r$, rechaza no lineales/orden `> 8`/payloads y mantiene `SUP-03` sobre `lugar-raices` (`TC-MA02-04`..`05`, `TC-MA03-04`, E2E). |
| `RF-09` | Factorización, Completado de Cuadrados y Selector de Entrada (`CU-07`) | **Cumple** | Forma $Y(s)=P(s)R(s)$ con selector escalón (`1/s`) / impulso (`1`) y nota de alcance para rampa `1/s^2` (`CT-14` Fase 2), completa cuadrados `[(s+1)^2+2^2]` con pares `(-1; j2), (-1; -j2)` y detecta polo real múltiple `(s+3)^2` (`r=2`) (`TC-MA04-02`..`03`, `TC-MA05-01`..`02`, E2E). |
| `RF-10` | Cálculo Geométrico de Residuos y Analítico para Polos Múltiples (`CU-07`) | **Parcial** *(observación `AUD-MA5-03`)* | Cumple `CT-02`, `CT-03` (`R_PC=5/sqrt(13)`, `φ=-86,820170°` excluyendo `s₁,s₂`), `CT-11` (`R_1=1, A_12=-1, A_22=-3`) y término constante `b` (`deg(N)=deg(D)`) dentro de `RNF-02` en motor (`100%` cobertura) y UI (`TC-MA04-01`..`04`, `TC-MA05-01`..`03`, E2E). En el caso borde de polos **complejos múltiples** (`r >= 2`), la tabla analítica de `ResiduesVectorPanel.tsx` omite la fila `i = 1` y la fase `φᵢ` (`AUD-MA5-03`; el motor y `TilTimeResponsePanel` sí los calculan y muestran completos). |
| `RF-11` | TIL, Teorema del Valor Final y Gráfica Animada `y(t)` (`CU-07`) | **Cumple** | Construye `y(t)` con convención de cátedra (`+R_PC e^{-σt}sin(ω_d t + φ)`, `t^{i-1}/(i-1)! e^{-p_k t}`), emite alerta obligatoria `[data-alert-id="tvf-not-applicable"]` sin `y(∞)` finito ante polos en SPD (`1/(s-1)`) o eje imaginario (`1/(s^2+4)`), y anima `TimeResponseChart` con `Reproducir`/`Pausar`/`Reiniciar` (`TC-MA04-01`..`04`, `TC-MA05-01`..`03`, E2E). Nota interna de eficiencia de rAF en `AUD-MA5-06`. |
| `RF-12`..`RF-14` | Estabilidad (Routh-Hurwitz) (`CU-08`) | **No cumple** *(planificado Mód. 6–7)* | No implementado aún; corresponde a Módulos 6 y 7 del plan aprobado. |
| `RF-15` | Desplazamiento de Eje (`CU-08`) | **Parcial** *(planificado Mód. 6–7)* | Sustitución binomial `s = r - σ` implementada y verificada contra `CT-05` en Módulo 1 (`transform.ts`, `TC-MA01-02`); faltan tabla Routh desplazada y UI (Módulos 6–7). |
| `RF-16` | Motor Paso a Paso LGR Reglas 1–4 (`CU-09`) | **Parcial** *(planificado Mód. 8–9)* | Componente gráfico `SPlaneChart` con capas reversibles implementado en Módulo 1 (`TC-MA01-03`); faltan reglas del LGR y UI (Módulos 8–9). |
| `RF-17`..`RF-25` | LGR Reglas 5–7, Respuesta Transitoria y Modo Integrador (`CU-09`..`CU-12`) | **No cumple** *(planificado Mód. 8–12)* | No implementado aún; corresponde a Módulos 8 a 12 del plan aprobado. |

### 3.2 Requisitos No Funcionales (`RNF-01`..`RNF-06`)

| ID | Criterio SRS | Corte `feature/modo-academico-residuos-til-ui` | Sistema global | Evidencia |
| :--- | :--- | :---: | :---: | :--- |
| `RNF-01` | Recálculo y re-renderizado en sliders `< 150 ms` hasta orden 6 | **Parcial** *(observaciones `AUD-MA5-05`, `AUD-MA5-06` y límite de medición)* | **Parcial** *(pendiente LGR/simulación)* | Suites puras del motor corren en milisegundos (`radiography` orden 6 `< 5 ms`, `blocks-reducer` `43 ms` total, `residues-multiple-til` `74 ms` total). En E2E de `TP4-Ej5` (`K = 9 -> 16`), la actualización en DOM se completó al primer chequeo, pero el sandbox del navegador bloquea `evaluate`/`performance.now()`, por lo que la latencia pura in-page en `residuos-til` queda **No verificada** directamente en navegador real (se recomienda añadir benchmark automatizado `< 150 ms` en `residuos-til.test.tsx`). Además se detectaron sobrecarga de arranque por precarga de `xyflow-vendor` (`AUD-MA5-05`) y re-suscripción por frame de rAF (`AUD-MA5-06`). |
| `RNF-02` | Precisión `float64`, tolerancia relativa `<= 1e-6` frente a `CT-01`..`CT-13`; redondeo solo en UI | **Cumple** *(para `CT-01`, `CT-02`, `CT-03`, `CT-05`, `CT-10` parcial, `CT-11`, `CT-12`, `CT-13`)* | **Parcial** *(pendiente `CT-04`, `CT-06`..`CT-10` completos)* | Todos los casos testigo de Módulos 1–5 verificados dentro de `1e-6` en `float64`; redondeo a 2/3 decimales aislado en presentación (`formatLatexNumber`, `formatNumberEs`, con nota cosmética menor de ceros finales en `AUD-MA5-07`). |
| `RNF-03` | Estética MD3, *Inter* + *KaTeX*, alto contraste, leyendas visibles | **Cumple** *(nota menor `AUD-MA5-07`)* | **Cumple** *(para Módulos 1–5)* | Tipografía local `@fontsource/inter` (`8` `.woff2` latin/latin-ext), `KaTeX` local (`0` `.katex-error`), símbolos exactos de `SRS Sec. 2.2` y `ChartLegendBar` visibles en todos los gráficos de `residuos-til`. |
| `RNF-04` | Responsividad escritorio `>= 1280x720` y tablet `>= 768 px` | **Cumple** | **Parcial** *(pendiente Mód. 6–12)* | Verificado en `vite preview`: `0 px` de overflow horizontal en `1280×720` (`1264,8 px <= 1280 px`) y `768×1024` (`752,8 px <= 768 px`), sidebar colapsado en tablet, `Decimales UI` visible y gráficos SVG contenidos (`573,6 px <= 768 px`). |
| `RNF-05` | Parser seguro sin `eval`/`Function`; sin secretos | **Cumple** | **Cumple** | `0` usos de `eval`/`Function`/`innerHTML`/`dangerouslySetInnerHTML`, contextos léxicos cerrados 1 y 2 (`SEC-01`), Gitleaks `v8.30.1` `success` en historial completo (`52` commits). |
| `RNF-06` | Cobertura unitaria 100% en motor matemático en CI | **Parcial en CI actual** *(`AUD-MA5-01`)* | **Cumple en motor** *(18/18 al 100%)* | Umbral `perFile: true` al 100% verificado localmente sobre **18/18** archivos de `src/core/math/**/*.ts`; sin embargo el job de CI en HEAD `f296824` falló antes de completar el reporte de cobertura por el timeout intermitente de `TC-05-01` (`AUD-MA5-01`). |

---

## 4. Auditoría de Seguridad (OWASP Top 10, Secretos y Dependencias)

### 4.1 Checklist OWASP Top 10 (2021) y Controles `SEC-01`..`SEC-05`

| Categoría OWASP | Aplicabilidad MVP | Estado | Evidencia verificada en `f296824` |
| :--- | :---: | :---: | :--- |
| **A01 Broken Access Control** | No aplica (sin usuarios, roles ni backend — `SRS Sec. 1.4`) | **N/A** | Sin endpoints ni control de acceso de servidor. La restricción de dominio local `SUP-03` bloquea módulos incompatibles en UI y store (`TC-04-01`, `TC-MA03-04`, `TC-MA05-03`, E2E). |
| **A02 Cryptographic Failures** | Parcial (solo transporte HTTPS en GitHub Pages) | **Cumple** | Sin credenciales, claves ni datos personales almacenados ni transmitidos. |
| **A03 Injection (Código / XSS / LaTeX)** | Alta (`SEC-01`, `SEC-02`) | **Cumple** | Escaneo estático sobre todo `src/`, `index.html` y `vite.config.ts`: **`0`** ocurrencias de `eval(`, `new Function`, `Function(`, `innerHTML`, `document.write`, `javascript:`, `trust: true` (la única mención a `dangerouslySetInnerHTML` es un comentario JSDoc en `KatexFormula.tsx:42` explicando que NO se usa). Todas las invocaciones a `katex.render` (`KatexFormula.tsx:58`, `SemanticTooltipFormula.tsx:212`) fijan `trust: false` y `strict: 'warn'`. Parsers Contexto 1 (`parser.ts`) y Contexto 2 (`edoParser.ts`) con lista blanca estricta y tests negativos (`TC-02-03`, `TC-02-05`, `TC-MA02-03`, `TC-MA02-05`, `TC-MA03-04b`). |
| **A04 Insecure Design (DoS cliente / Prototype Pollution)** | Alta (`SEC-03`, `SEC-04`) | **Cumple** *(con nota `AUD-MA5-02`)* | Límites duros activos y probados: longitud `<= 256`, paréntesis `<= 16`, grado `<= 8` (`<= 9` en `Y(s)=P(s)/s`), `.ctrlproj <= 256 KB` validado antes de `file.text()`, `blockDiagram <= 50` nodos / `100` aristas, `RK4 <= 50 000` pasos, magnitud de graficado acotada a `1e7` (`TilTimeResponsePanel.tsx:23`) y captura controlada de funciones impropias (`TC-MA04-05`, `TC-MA05-03`). `ErrorBoundary` global activo en `App.tsx`. |
| **A05 Security Misconfiguration (Cabeceras / CSP / Red)** | Media | **Cumple** | `dist/index.html` incluye `<meta name="referrer" content="no-referrer" />` y `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob:; connect-src 'none'; object-src 'none'; base-uri 'self'; form-action 'self'" />`. Verificado en `vite preview` con **`0`** violaciones CSP y **`0`** peticiones externas. Validación en servidor y rate limiting HTTP no aplican por arquitectura SPA estática (`ADR-001`). |
| **A06 Vulnerable and Outdated Components** | Alta (`SEC-05`) | **Cumple** | `npm.cmd audit --audit-level=moderate` = **`0` vulnerabilidades**. Todas las dependencias de `package.json` (`react@19.3.1`, `@xyflow/react@13.1.0`, `d3-scale@4.0.3`, `katex@0.19.4`, `zustand@5.1.1`, `@fontsource/inter@6.0.1` y devDependencies) tienen versión exacta fijada sin `^`/`~`, y CI usa `npm ci`. |
| **A07 Identification & Authentication Failures** | No aplica (`SRS Sec. 1.4`) | **N/A** | Sin login, sesiones ni tokens en el MVP. |
| **A08 Software & Data Integrity Failures** | Media (`SEC-03`, `SEC-05`) | **Cumple** | Todas las GitHub Actions en `.github/workflows/ci.yml` y `deploy-pages.yml` están fijadas por commit SHA completo (`checkout`, `setup-node`, `configure-pages`, `upload-pages-artifact`, `deploy-pages`); Gitleaks `v8.30.1` se valida con checksum SHA-256 oficial; `ci.yml` limita `permissions: contents: read`; `localStorage` corrupto se purga y recupera de forma segura (`storage.ts`). |
| **A09 Security Logging & Monitoring Failures** | Baja (SPA local) | **Cumple** | **`0`** llamadas a `console.*` en todo `src/`; **`0`** errores o volcados sensibles en consola durante E2E. |
| **A10 Server-Side Request Forgery (SSRF)** | No aplica (`ADR-001`) | **N/A** | `0` usos de `fetch`, `XMLHttpRequest`, `WebSocket` ni `EventSource` en `src/`. |

### 4.2 Verificación de Secretos en Repositorio e Historial (`SEC-05`)

- **`.gitignore`:** Excluye `.env`, `.env.*` (permitiendo únicamente `.env.example`), `*.pem`, `*.key`, `*.p12`, `*.pfx` y `secrets.*`.
- **Escaneo completo del historial Git (`52` commits totales en el repositorio):**
  - Archivos sensibles rastreados históricamente (excluyendo `.env.example`): **`0`**.
  - Coincidencias de patrones de credenciales/llaves (`AKIA*`, `ghp_*`, `gho_*`, `github_pat_*`, `sk-*`, `AIza*`, bloques `PRIVATE KEY`) sobre `git log -p --all`: **`0`**.
  - **Gitleaks `v8.30.1`** sobre historial completo (`fetch-depth: 0`) en GitHub Actions Run `#52683118872` (HEAD `f296824`): **`success`**.

---

## 5. Auditoría de Datos Personales y Normativa (`.agents/rules/proyecto.md` Sec. 5)

| Dimensión | Evaluación verificada |
| :--- | :--- |
| **Qué se recolecta** | **Ningún dato personal.** No se solicitan ni registran nombres, correos, contraseñas, IP, identificadores de usuario/dispositivo, cookies ni telemetría (`0` referencias a `document.cookie`, `fetch`, `sessionStorage`, `indexedDB` en `src/`). |
| **Para qué y dónde se guarda** | Únicamente el estado técnico del ejercicio (`ui`, `project`, `simulation`) en `localStorage["tpa-control-workbench-v1"]` del navegador del usuario y en archivos `.ctrlproj` descargados voluntariamente (`RF-02`). |
| **Cómo se borra** | Borrado de datos del sitio en el navegador o vía `clearPersistedState()` / `resetAll()` en `useControlStore.ts`; ante corrupción de esquema, `loadPersistedState()` purga la clave automáticamente. |
| **Cumplimiento normativo (Ley 25.326)** | **Cumple.** Al no recolectar, almacenar ni transmitir datos personales (`0` peticiones externas verificadas en `vite preview`), el MVP `v1.0.0` respeta la exclusión declarada en `docs/SRS.md` Sec. 1.4 y `.agents/rules/proyecto.md` Sec. 5, manteniendo vigente la cláusula de aplicabilidad de la Ley 25.326 para fases futuras. |

---

## 6. Rendimiento, Manejo de Errores y Operación

- **Rendimiento y carga de bundle (`RNF-01`):**
  - El build genera `0` chunks `> 500 kB` (`575 ms`), y el motor matemático puro responde en pocos milisegundos.
  - **Dos oportunidades de mejora detectadas en auditoría:**
    1. `dist/index.html` precarga `xyflow-vendor` JS (`258.08 kB`) y descarga `xyflow-vendor.css` (`16.03 kB`) desde la Landing Page porque `index.js` importa símbolos compartidos desde `xyflow-vendor` (`AUD-MA5-05`).
    2. `TimeResponseChart.tsx` recrea el `useEffect` de `requestAnimationFrame` en cada frame por incluir `progress` en el array de dependencias (`AUD-MA5-06`).
  - **No verificado en navegador real:** La medición aislada in-page `< 150 ms` para el cambio de `K` en `ResiduosTilModule` (`TP4-Ej5`) no pudo obtenerse en el sandbox por bloqueo de `evaluate`/`performance.now()`.
- **Manejo de errores:**
  - `ResiduosTilModule.tsx` encapsula `computeResiduesAndTil` en `try/catch` devolviendo alerta controlada `role="alert"` (verificado con funciones impropias en `TC-MA05-03`), `ErrorBoundary` protege `App.tsx`, y los errores de parser/esquema están tipados (`MathParserError`, `CtrlProjValidationError`).
  - Brecha puntual detectada en `AlgebraBloquesModule.tsx` cuando se reducen bloques con `extraParams` por defecto sin guardar `resolvedExtraParams` en el store (`AUD-MA5-02`).
- **Logs:** `0` llamadas a `console.*` en `src/`; sin exposición de datos sensibles.
- **Respaldo y recuperación:** Sin base de datos remota (`ADR-001`); respaldo local mediante `.ctrlproj` (`RF-02`) — afectado en el caso particular de `AUD-MA5-02`.
- **Operación y documentación:** Runbook (`docs/operacion/runbook-despliegue-y-rollback.md`) y manual de usuario (`docs/operacion/manual-de-usuario.md`) vigentes para `v0.1.0` (a actualizar en Etapa 6 de `modo-academico`); `README.md` y `.agents/rules/proyecto.md` presentan desfase documental respecto a Módulos 1–5 (`AUD-MA5-08`).

---

## 7. Hallazgos Consolidados por Severidad

> **Política `/auditar-feature` (Paso 8):** No se aplicó ninguna corrección al código de producto durante esta auditoría. Los hallazgos listados a continuación solo se corrigen con aprobación explícita del usuario.

### Severidad Crítica (0)
- Ninguno.

### Severidad Alta (1)

| ID | Área / Req | Ubicación | Descripción e impacto | Recomendación |
| :--- | :--- | :--- | :--- | :--- |
| `AUD-MA5-01` | Confiabilidad CI / Puerta de merge (`RNF-06`, `SEC-05`, Reglas Globales Sec. 9) | `tests/features/nucleo-ui-navegacion/help-drawer.test.tsx:42`, GitHub Actions Run `#52683118872` (HEAD `f296824`) | El commit HEAD actual (`f296824`) **falló en CI** (`Lint, Typecheck, Tests, Build y Audit`: `failure`; `114/115` tests) por timeout de `1000 ms` en `findByRole('dialog', { name: /Panel de ayuda contextual/i })` de `TC-05-01` al importar en frío `React.lazy(() => import('./HelpDrawerPanel'))` bajo cobertura V8 con 23 suites en paralelo. Es la segunda ocurrencia consecutiva (`#52679190706` en Mód. 4 y `#52683118872` en Mód. 5), bloqueando la condición obligatoria de CI en verde sobre HEAD antes de integrar en `main`. | Elevar el timeout explícito de los `findByRole`/`findByText` que esperan carga `React.lazy` (ej. `{ timeout: 5000 }`) en `help-drawer.test.tsx` (y auditar otros tests sobre módulos lazy) sin relajar ninguna aserción funcional; opcionalmente evaluar `pool: 'vmThreads'` en Vitest para eliminar el 47% de overhead por creación de 23 entornos `jsdom`. |

### Severidad Media (3)

| ID | Área / Req | Ubicación | Descripción e impacto | Recomendación |
| :--- | :--- | :--- | :--- | :--- |
| `AUD-MA5-02` | Persistencia y exportación `.ctrlproj` (`RF-02`, `RF-06`, `SEC-03`) | `src/features/modo-academico/algebra-bloques/AlgebraBloquesModule.tsx:346-389, 445-480`, `src/core/persistence/ctrlprojSchema.ts:479-495` | Si el usuario introduce un bloque con parámetro extra (`a`, `K1`, `K2`, ej. `a/(s+4)`) y reduce el diagrama aceptando el valor por defecto `1` sin editar el input numérico, `handleReduceDiagram` calcula `resolvedExtraParams`, pero `syncReductionToStore` lee el estado `extraParams` aún vacío y omite `nextProject.extraParams`. Como consecuencia, `serializeCtrlProj` falla con `CtrlProjValidationError('INVALID_BLOCK_EXPRESSION')`: `localStorage` no persiste el cambio (`savePersistedState` retorna `false` en silencio) y `"Exportar proyecto (.ctrlproj)"` arroja error. | Pasar `resolvedExtraParams` a `syncReductionToStore` y sincronizar `setExtraParams(resolvedExtraParams)` al reducir + añadir test de regresión cubriendo reducción por defecto con `a` + persistencia `localStorage` + ida/vuelta `.ctrlproj`. |
| `AUD-MA5-03` | Exactitud UI en polos complejos múltiples (`RF-10`, `CU-07`) | `src/features/modo-academico/residuos-til/components/ResiduesVectorPanel.tsx:157-165, 452-468` | Para polos complejos conjugados repetidos de orden `r >= 2` (ej. `1/(s²+1)²`), `computeComplexMultipleResidues` genera términos con `multiplicity = i` (`i = 1..r`) y sin `vectors`. El filtro `multipleTerms` exige `term.kind === 'complex-conjugate' && (term.multiplicity ?? 1) > 1`, omitiendo el término `i = 1` tanto de la vista gráfica como de la tabla analítica de polos múltiples, y omitiendo la fase `φᵢ` en la columna de coeficiente (aunque `step.latexBlocks` y `TilTimeResponsePanel` sí los muestran completos). | Incluir en `multipleTerms` todo término `complex-conjugate` sin `vectors` (o cuyo polo asociado en `result.poles` tenga `multiplicity > 1`), formatear `R_PC,i` y `φᵢ` en la tabla, y agregar test de regresión en `residuos-til.test.tsx` con `P(s) = 1/(s²+1)²`. |
| `AUD-MA5-04` | Exportación de gráficos múltiples (`RF-02`, `RF-03`) | `src/core/export/chartExport.ts:54-60`, `src/features/nucleo-ui-navegacion/components/ProjectIOControls.tsx:117-137` | Cuando `"Ver todo desarrollado"` está activo en `residuos-til`, conviven `3` elementos `svg[data-export-chart="true"]` en el DOM (mapa inicial, plano `s` con vectores y respuesta temporal `y(t)`). `findActiveChartSvg()` ejecuta `querySelector(...)` y siempre exporta el primero (mapa inicial sin vectores), impidiendo descargar el plano con vectores o `y(t)` desde esa vista. Esto impactará también en LGR + `y(t)` (Mód. 9), Transitoria (Mód. 11) y Modo Integrador (Mód. 12). | Incorporar controles locales de descarga SVG/PNG por gráfico (o selector de gráfico activo en `ProjectIOControls`) reutilizando `exportChartAsSvg`/`exportChartAsPng`. |

### Severidad Baja (5)

| ID | Área / Req | Ubicación | Descripción e impacto | Recomendación |
| :--- | :--- | :--- | :--- | :--- |
| `AUD-MA5-05` | Rendimiento / Bundle (`RNF-01`) | `vite.config.ts:55-69`, `dist/index.html:11,14`, `dist/assets/index-*.js` | `index.js` importa `3` símbolos compartidos desde `xyflow-vendor-*.js`, provocando que `dist/index.html` incluya `<link rel="modulepreload">` de `xyflow-vendor` (`258.08 kB` JS) y `<link rel="stylesheet">` de `xyflow-vendor.css` (`16.03 kB`, verificado descargado en la Landing Page en E2E), anulando parcialmente el aislamiento `React.lazy` de `AlgebraBloquesModule`. | Ajustar `build.rolldownOptions.output.codeSplitting.groups` en `vite.config.ts` (ej. separar `zustand` en un chunk compartido liviano antes de `xyflow-vendor`) y confirmar en `dist/index.html` que `xyflow-vendor` solo se cargue bajo demanda al entrar a `algebra-bloques`. |
| `AUD-MA5-06` | Eficiencia de animación (`RNF-01`, `RF-11`) | `src/components/charts/TimeResponseChart.tsx:96-120` | `progress` figura en el array de dependencias del `useEffect` que ejecuta `requestAnimationFrame` y llama `setProgress(next)`. Cada frame cancela y reinstala el efecto recalculando `startTime`, generando overhead por frame y potencial deriva de duración. | Guardar el progreso inicial en un `useRef` y retirar `progress` de las dependencias del `useEffect`. |
| `AUD-MA5-07` | Pulido visual SVG y formato decimal (`RNF-02`, `RNF-03`) | `src/components/charts/SPlaneChart.tsx:515-525`, `src/features/modo-academico/residuos-til/components/ResiduesVectorPanel.tsx:34` | (a) Las etiquetas de distancia en `SPlaneChart.tsx` no tienen halo blanco (`paint-order: stroke`), pudiendo cruzarse con líneas punteadas o ejes. (b) Con `Decimales UI = 3`, `-86,820°` se muestra como `-86,82°` por recorte de ceros finales (matemáticamente correcto, detalle puramente estético). | Añadir halo `paint-order: stroke` con `stroke: var(--surface-card)` a las etiquetas de vectores/arcos en `SPlaneChart.tsx`; el recorte de ceros finales puede mantenerse o fijarse a preferencia de cátedra. |
| `AUD-MA5-08` | Documentación desactualizada | `README.md:7-22`, `.agents/rules/proyecto.md:11` | `README.md` aún refiere a `v0.1.0` como próximo hito `planificar-feature` para `modo-academico`, y `.agents/rules/proyecto.md:11` mantiene `@xyflow/react` y `d3-scale` como versiones `"No verificadas"`, pese a que Módulos 1–4 ya están en `main` (`d3-scale@4.0.3`, `@xyflow/react@13.1.0`). | Actualizar ambos documentos al integrar el cierre actual o en una pasada de mantenimiento aprobada. |
| `AUD-MA5-09` | Depuración de deuda previa y nota informativa de build | `docs/STATUS.md:78`, salida `vite build` (`react-compiler-runtime`) | (a) En E2E se verificó que pulsar `"Modo Académico"` activo **no** colapsa el sidebar; la nota previa en `STATUS.md:78` queda descartada. (b) `vite build` emite la nota informativa `[MODULE_LEVEL_DIRECTIVE] "use no memo"` en `node_modules/react-compiler-runtime/dist/index.js` (transitiva de `@xyflow/react@13.1.0`), sin impacto funcional ni en tamaño de chunks. | Retirar la nota descartada de `docs/STATUS.md` en la próxima actualización; sin acción requerida sobre `react-compiler-runtime`. |

---

## 8. Puertas de Cierre y Próximos Pasos (Detención Obligatoria)

Conforme a `/auditar-feature` (Paso 8) y las Reglas Globales (Secciones 5, 6 y 9), **se detiene toda modificación hasta recibir decisión explícita del usuario**:

1. **Bloqueante previo a integrar Módulo 5 (`feature/modo-academico-residuos-til-ui` -> `main`):**
   - El HEAD actual (`f296824`) tiene CI en rojo (`#52683118872`) por `AUD-MA5-01`. No se debe hacer merge a `main` hasta remediar `AUD-MA5-01` (y los hallazgos adicionales que el usuario apruebe) y confirmar CI en verde sobre el HEAD definitivo.
2. **Opciones propuestas al usuario:**
   - **Opción A (Recomendada — remediación focalizada `AUD-MA5-01`..`AUD-MA5-06`):** Remediar el bloqueante de CI (`AUD-MA5-01`), los 3 hallazgos medios (`AUD-MA5-02`..`AUD-MA5-04`) y los 2 ajustes de rendimiento (`AUD-MA5-05`, `AUD-MA5-06`) — opcionalmente incluyendo los 3 bajos documentales/visuales (`AUD-MA5-07`..`AUD-MA5-09`) — con tests de regresión, re-verificación completa y CI en verde sobre HEAD, antes de otorgar `APROBADO: residuos-til-ui`.
   - **Opción B (Mínima para desbloquear merge del Módulo 5):** Remediar únicamente `AUD-MA5-01` (CI estable en verde) y `AUD-MA5-03` (alcance directo de `residuos-til-ui`), registrando `AUD-MA5-02`, `AUD-MA5-04`..`AUD-MA5-08` como deuda técnica aprobada para una rama `chore/` posterior.
   - **Puerta Etapa 5 completa de la feature `modo-academico` (`APROBADO: feature modo-academico`):** Permanece abierta hasta implementar y aprobar los Módulos 6 a 12 (`RF-12`..`RF-25`).

---

## 9. Cierre de Remediación Opción A (`AUD-MA5-01`..`AUD-MA5-09`) y Evidencia Post-Remediación

Con aprobación explícita del usuario (`APROBADO: remediación Opción A (AUD-MA5-01..AUD-MA5-09)`) se aplicaron todas las correcciones sobre `feature/modo-academico-residuos-til-ui` con tests de regresión TDD y sin agregar dependencias npm.

### 9.1 Estado de Cierre por Hallazgo

| ID | Severidad | Estado | Corrección aplicada y evidencia |
| :--- | :---: | :---: | :--- |
| `AUD-MA5-01` | Alto | **Cerrado** | `tests/features/nucleo-ui-navegacion/help-drawer.test.tsx` (`TC-05-01`, `TC-05-01b`, `TC-05-02`, `TC-05-04`) y `tests/features/modo-academico/algebra-bloques.test.tsx` fijan `{ timeout: 5000 }` en los `findByRole` que esperan chunks `React.lazy`, manteniendo intactas todas las aserciones funcionales. |
| `AUD-MA5-02` | Medio | **Cerrado** | `src/features/modo-academico/algebra-bloques/AlgebraBloquesModule.tsx` incorpora `resolveDiagramExtraParams(...)`, pasa `resolvedExtraParams` a `syncReductionToStore` (y `onApplyToRadiography`) y sincroniza `setExtraParams(resolvedExtraParams)`. Verificado por regresión automatizada en `algebra-bloques.test.tsx` y en E2E sobre `vite preview` (`a*K/(s+4)` sin editar `a`, exportación `.ctrlproj` exitosa y persistencia tras reload en `localStorage`). |
| `AUD-MA5-03` | Medio | **Cerrado** | `src/features/modo-academico/residuos-til/components/ResiduesVectorPanel.tsx` incluye en `multipleTerms` todo término `complex-conjugate` sin `vectors` (cubriendo `i = 1..r`) y formatea `s₁,₂`, `R_PC,i` y `φ` en la tabla analítica. Verificado en `residuos-til.test.tsx` y en E2E con `P(s) = 1/(s^4+2s^2+1)` impulso (`2` filas: `i=1` `R_PC,1=0,5 · φ=0°`, `i=2` `R_PC,2=0,5 · φ=-90°`, alerta TVF y `0` `.katex-error`). |
| `AUD-MA5-04` | Medio | **Cerrado** | `src/core/export/chartExport.ts` incorpora `findAllChartSvgs` y priorización por viewport en `findActiveChartSvg`; `SPlaneChart.tsx` y `TimeResponseChart.tsx` añaden cabecera compacta (`print:hidden`) con botones directos `SVG` y `PNG` por gráfico; `ProjectIOControls.tsx` muestra selector `Gráfico activo (N)` en el menú `Proyecto` cuando conviven múltiples gráficos. Verificado en `chart-export.test.ts`, `s-plane-chart.test.tsx`, `time-response-chart.test.tsx`, `residuos-til.test.tsx` y E2E (exportación PNG directa del gráfico 3 y selector de 3 gráficos en Header). |
| `AUD-MA5-05` | Bajo | **Cerrado** | `vite.config.ts` reordena prioridades de `codeSplitting.groups` (`react-vendor` con `react|react-dom|scheduler|zustand|use-sync-external-store` en prioridad `25`, `katex-vendor` `20`, `d3-vendor` `18`, `xyflow-vendor` `15`), produciendo un grafo ESM estrictamente acíclico (`xyflow-vendor` `189.77 kB` JS + `16.03 kB` CSS solo en lazy load). Confirmado en `dist/index.html` y en E2E sobre Landing Page (`14/14` recursos locales, `0` `xyflow-vendor`, `0` `d3-vendor`, `0` errores de consola/CSP). |
| `AUD-MA5-06` | Bajo | **Cerrado** | `src/components/charts/TimeResponseChart.tsx` introduce `progressRef` y retira `progress` del array de dependencias del `useEffect` de `requestAnimationFrame`. Test de regresión en `time-response-chart.test.tsx` confirma `0` llamadas a `cancelAnimationFrame` entre frames intermedios y E2E confirma reproducción fluida. |
| `AUD-MA5-07` | Bajo | **Cerrado** | `src/components/charts/SPlaneChart.tsx` aplica clase `.ctrl-chart-label-halo` (`stroke="var(--surface-card)"`, `strokeWidth={3.5}`, `paint-order: stroke fill`) a etiquetas de vectores y arcos angulares, embebida también en `EMBEDDED_CHART_STYLES` de `chartExport.ts`. Verificado en `s-plane-chart.test.tsx`, `chart-export.test.ts` y E2E (`7` etiquetas con halo en `TP3-Ej9`). |
| `AUD-MA5-08` | Bajo | **Cerrado** | `README.md` y `.agents/rules/proyecto.md` actualizados con el avance real de Módulos 1–5 de `modo-academico` y versiones fijadas `d3-scale@4.0.3` (`@types/d3-scale@4.0.9`) y `@xyflow/react@13.1.0`. |
| `AUD-MA5-09` | Bajo | **Cerrado** | Depurada en `docs/STATUS.md` la observación descartada sobre el botón `"Modo Académico"` en Header; nota `MODULE_LEVEL_DIRECTIVE` de `react-compiler-runtime` documentada sin impacto operativo. |

### 9.2 Re-verificación Post-Remediación (Salida Real)

| Verificación | Comando / Entorno | Resultado | Evidencia real |
| :--- | :--- | :---: | :--- |
| Lint estático y reglas `SEC-01` | `npm.cmd run lint` | **PASS (`0`)** | 0 errores, 0 warnings; `0` llamadas a `console.*` en `src/`. |
| Typecheck estricto | `npm.cmd run typecheck` | **PASS (`0`)** | 0 errores en `tsconfig.app.json` y `tsconfig.node.json`. |
| Suite y cobertura (`RNF-06`) | `npm.cmd run test:coverage` | **PASS (`0`)** | **23/23 suites, 119/119 tests pasando** en `12.42 s`; cobertura global `92.72%` Stmts / `85.66%` Branch / `90.79%` Funcs / `92.69%` Lines; **18/18 archivos de `src/core/math/**/*.ts` al 100% `perFile`**. |
| Build de producción (`AUD-MA5-05`) | `npm.cmd run build` | **PASS (`0`)** | Compilación en `661 ms`, `0` chunks `> 500 kB`, grafo ESM acíclico (`0` `xyflow-vendor` / `d3-vendor` en `dist/index.html` e `index.js`). |
| Auditoría de dependencias (`SEC-05`) | `npm.cmd audit --audit-level=moderate` | **PASS (`0`)** | `found 0 vulnerabilities`. |
| E2E en navegador real (`1280×720` y `768×1024`) | `vite preview` (`http://127.0.0.1:4173/`) | **PASS** | Landing `14/14` locales con `0` `xyflow-vendor` y `0` `d3-vendor`; `01 Álgebra de Bloques` (`TP3-Ej8` + `a*K/(s+4)` + `.ctrlproj` + persistencia reload) PASS; `02 Residuos` (`1/(s^4+2s^2+1)` `2` filas `i=1..2`, `TP3-Ej9` `3` botones `SVG`/`PNG` + descarga PNG gráfico 3 + selector Header `Gráfico activo (3)` + `7` etiquetas `.ctrl-chart-label-halo` + animación `TimeResponseChart` + `0 px` overflow en `1280×720` y `768×1024`) PASS; `0` `.katex-error`, `0` errores consola/CSP. |
| CI remoto en GitHub Actions | `feature/modo-academico-residuos-til-ui` (`b665e3b`) | **PASS** | Run `#52760033172` (`success` en ambos jobs: `Lint, Typecheck, Tests, Build y Audit` y `Escaneo de secretos (SEC-05)` con Gitleaks `v8.30.1` en `7s`). |
