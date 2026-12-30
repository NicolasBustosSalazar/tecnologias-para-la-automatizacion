# Reporte de Pausa: `modo-academico` / Módulo 1 (`raices-y-graficos-base`)

- **Fecha:** 2026-12-29
- **Estado:** **Aprobado e integrado en `main`** (`APROBADO: raices-y-graficos-base`, `2026-12-30`)
- **Requisitos cubiertos:** `ADR-001`, `ADR-002`, `RNF-02`, `RNF-03`, `RNF-04`, `RNF-06`, `SEC-04`, base transversal para `RF-02` (exportación SVG), `RF-05` (`ChartLegendBar`), `RF-09` (completado de cuadrados / multiplicidades), `RF-11` (animación $y(t)$), `RF-15` (sustitución binomial `CT-05`) y `RF-16` (capas declarativas reversibles en `SPlaneChart`).
- **Rama:** `feature/modo-academico-raices-y-graficos-base`
- **Plan de referencia:** `docs/planes/2026-12-29-plan-modo-academico.md` (`v1.0.0`, Módulo 1)

---

## Qué se implementó

1. **Dependencias autorizadas y empaquetado (`ADR-002`, `AUD-F1-05`):**
   - Instalación con versiones exactas de `d3-scale@4.0.3` (licencia `ISC`) y `@types/d3-scale@4.0.9` (licencia `MIT`), manteniendo `0` vulnerabilidades en `npm audit`.
   - Configuración del grupo `d3-vendor` en `vite.config.ts` (`build.rolldownOptions.output.codeSplitting`) para preservar todos los chunks por debajo de `500 kB`.
2. **Contratos de dominio (`modelo-de-datos-y-contratos-internos.md` `v1.0.0`):**
   - Ampliación de `src/core/math/types.ts` con los contratos de factorización (`VectorGeometry`, `RealLinearFactor`, `CompletedSquareFactor`, `PolynomialFactorization`) y de servicios para los módulos 2 a 12 (`BlockReductionResult`, `EdoTransformResult`, `ResiduesResult`, `RouthResult`, `RootLocusResult`, `TransientAnalysisResult`, `InverseDesignRequest`/`InverseDesignResult`).
3. **Motor de raíces polinómicas y transformaciones puras (`src/core/math/polynomial/` — 100% cobertura `perFile`, `RNF-06`):**
   - `roots.ts`: aritmética compleja en `float64` y ángulo antihorario en $[0^\circ, 360^\circ)$; $\gcd$ polinómico mónico con tolerancia relativa calibrada (`1e-11`); descomposición libre de cuadrados (Yun / $\gcd(p, p')$) para detectar multiplicidades exactas ($m \ge 2$, verificada en `CT-11` $(s+3)^2$ y `CT-07` `8c` polos dobles en $\pm j$); fórmulas cerradas estables para grados 1 y 2; algoritmo de Aberth-Ehrlich con convergencia cúbica para grados 3 a 8; y `factorizePolynomial` con completado de cuadrados canónico $[(s+\sigma)^2 + \omega^2]$ y pares ordenados $(-\sigma; \pm j\omega)$ (`RF-09`).
   - `transform.ts`: sustitución binomial exacta $s = r - \sigma$ (`shiftPolynomialAxis`, verificada contra `CT-05` $5r^3 - 11r^2 + 12r - 5$), evaluación compleja de funciones racionales numéricas y de lazo abierto (`evaluateNumericRationalComplex`, `evaluateOpenLoopComplex`) y `computeVectorGeometry`.
4. **Componentes gráficos SVG reactivos reutilizables (`src/components/charts/`):**
   - `SPlaneChart.tsx`: plano complejo $s$ con `scaleLinear` (`d3-scale`), símbolos oficiales de `SRS Sec. 2.2` ($\triangle$ rojo, $\triangle$ + etiqueta púrpura $\pm j\omega$, $\circ$ naranja, $\times$ pizarra, vectores celestes punteados, asíntotas rojas punteadas, ramas LGR, arcos angulares $\varphi$, eje desplazado vertical $-\sigma$), `data-export-chart="true"` compatible con `serializeSvgElement`, ID `<clipPath>` único por instancia vía `useId()`, interacción `onPlaneClick` y `ChartLegendBar` integrado (`RF-05`).
   - `TimeResponseChart.tsx`: gráfica temporal $y(t)$ con `scaleLinear` (`d3-scale`), curva principal, consigna $r(t)$, línea $y(\infty) = P(0)$, bandas de establecimiento centradas en $y(\infty)$, marcadores temporales, saneamiento defensivo de muestras no finitas, animación con `requestAnimationFrame` + controles reproducir/pausar/reiniciar (`RF-11`), `data-export-chart="true"`, ID `<clipPath>` único vía `useId()` y `ChartLegendBar` integrado (`RF-05`).
5. **Suites TDD (`TC-MA01-01`..`TC-MA01-04`):**
   - `tests/core/math/roots.test.ts` (7 tests cubriendo aritmética compleja, grados 1–8, `CT-03`, `CT-05`, `CT-07` `8c`, `CT-08`, `CT-11`, polos cercanos distintos vs. fusión numérica y negativos `SEC-04`).
   - `tests/components/s-plane-chart.test.tsx` (2 tests cubriendo capas `SRS Sec. 2.2`, `ChartLegendBar`, serialización SVG `RF-02` e interacción por clic).
   - `tests/components/time-response-chart.test.tsx` (2 tests cubriendo curva, bandas, marcadores, controles de animación reproducir/pausar/reiniciar, serialización SVG y muestras vacías/no finitas).

---

## Archivos creados o modificados

- **Modificados:**
  - `package.json`, `package-lock.json`
  - `vite.config.ts`
  - `src/core/math/types.ts`
  - `docs/pruebas/matriz-trazabilidad.md`
  - `docs/STATUS.md`
  - `CHANGELOG.md`
- **Creados:**
  - `src/core/math/polynomial/roots.ts`
  - `src/core/math/polynomial/transform.ts`
  - `src/components/charts/SPlaneChart.tsx`
  - `src/components/charts/TimeResponseChart.tsx`
  - `tests/core/math/roots.test.ts`
  - `tests/components/s-plane-chart.test.tsx`
  - `tests/components/time-response-chart.test.tsx`
  - `docs/reportes/2026-12-29-modo-academico-raices-y-graficos-base.md`

---

## Supuestos aplicados

- **Tolerancia del MCD polinómico (`GCD_TOLERANCE = 1e-11`, `ROOT_MERGE_TOLERANCE = 1e-5`):** calibrada para detectar multiplicidades exactas en `float64` (como `CT-07` `8c` y `CT-11`) sin colapsar polos cercanos distintos (ej. $-1$ y $-1{,}001$). Reversible y cubierta por `TC-MA01-01`.
- **Estado inicial de animación en `TimeResponseChart` (`progress = 1`):** muestra la curva completa por defecto para que la vista estática, la exportación SVG/PNG (`RF-02`) y la impresión PDF muestren la trayectoria íntegra; al pulsar "Reproducir" inicia el trazado animado desde `0%` hasta `100%` con `requestAnimationFrame`.
- **IDs de `<clipPath>` vía `useId()`:** garantiza ausencia de colisiones SVG cuando convivan múltiples `SPlaneChart` o `TimeResponseChart` en una misma vista (ej. `modo-integrador` `RF-25` o comparador `RF-28`).

---

## Cómo probarlo manualmente

1. En la raíz del repositorio (Windows PowerShell), ejecutar:
   ```powershell
   npm.cmd run lint
   npm.cmd run typecheck
   npm.cmd run test:coverage
   npm.cmd run build
   npm.cmd audit --audit-level=moderate
   ```
2. Verificar en la tabla de cobertura de `test:coverage` que los **10/10** archivos de `src/core/math/**/*.ts` (incluyendo `roots.ts` y `transform.ts`) marcan `100%` en `Stmts`, `Branch`, `Funcs` y `Lines`.
3. Verificar en los tests `tests/components/s-plane-chart.test.tsx` y `tests/components/time-response-chart.test.tsx` la compatibilidad con `serializeSvgElement` (`src/core/export/chartExport.ts`) y la ausencia de `NaN`/`Infinity` en atributos SVG.
4. *(Nota de alcance)* Como el Módulo 1 es infraestructura pura + componentes base (no modifica `ModeWorkspaceShell.tsx`), la integración visual en los módulos de pantalla comenzará a verse en los Módulos 3 (`algebra-bloques-ui`) y 5 (`residuos-til-ui`).

---

## Evidencia de verificación

### Autorrevisión estática (`src/`)
- `0` ocurrencias de `console.*`, `eval(`, `new Function`, `dangerouslySetInnerHTML` en código ejecutable y `0` `TODO`.
- Sin cambios fuera de alcance (`ModeWorkspaceShell.tsx`, `useControlStore.ts` y `@xyflow/react` permanecen intactos).

### Verificaciones locales (`npm.cmd`)
- **`npm.cmd run lint`:** `exit 0` (`0` errores, `0` advertencias).
- **`npm.cmd run typecheck`:** `exit 0` (`tsc -b --noEmit` en modo `strict`).
- **`npm.cmd run test:coverage`:** `exit 0` — **16/16 archivos de test, 89/89 tests PASS**; cobertura global `90.35%` Stmts / `83.11%` Branch / `92.03%` Funcs / `90.17%` Lines; **100% / 100% / 100% / 100% `perFile`** en los **10/10** archivos de `src/core/math/**/*.ts` (`radiography.ts`, `types.ts`, `parser.ts`, `toRational.ts`, `tokenizer.ts`, `latex.ts`, `operations.ts`, `parametric.ts`, `roots.ts`, `transform.ts`).
- **`npm.cmd run build`:** `exit 0` — `✓ built in 322ms`, `0` advertencias de chunk `> 500 kB` (`index` `149.31 kB`, `react-vendor` `217.54 kB`, `katex-vendor` `260.96 kB`, `HelpDrawerPanel` `51.99 kB`). *(Nota: `d3-vendor` aparecerá emitido en `dist/assets/` a partir de Módulo 5 cuando `SPlaneChart`/`TimeResponseChart` sean importados por el árbol de la SPA; Vite hace tree-shaking mientras solo existan como módulos base).*
- **`npm.cmd audit --audit-level=moderate`:** `exit 0` — `found 0 vulnerabilities`.

### Verificación en GitHub Actions CI
- **Run `#52666453087`** (`ecf7f58`) y **Run `#52666642254`** (`1637d5a`) sobre `feature/modo-academico-raices-y-graficos-base`: **PASS** (`Lint, Typecheck, Tests, Build y Audit` + `Escaneo de secretos (SEC-05)` Gitleaks `v8.30.1`).

---

## No verificado

- Renderizado visual en navegador de `SPlaneChart` y `TimeResponseChart` dentro de `ModeWorkspaceShell` (no se conectan a pantallas en Módulo 1 por alcance explícito del plan; su verificación visual E2E en `1280×720` y `768×1024` corresponde a los Módulos 5, 7, 9, 11 y 12).
- `d3-vendor` emitido en `dist/assets/` en producción (tree-shaken mientras ningún módulo montado en `App.tsx` importe `SPlaneChart`/`TimeResponseChart`; se verificará al integrarlos en Módulo 5).

---

## Riesgos o deuda técnica

- Ningún bloqueo ni deuda crítica. Se mantiene el pendiente no bloqueante `VACÍO-04` (entradas 12–13 de la tabla de Laplace) heredado de `nucleo-ui-navegacion`.

---

## Próximo paso propuesto

1. Esperar tu revisión y aprobación explícita: **`APROBADO: raices-y-graficos-base`**.
2. Con tu aprobación y CI en verde, integrar `feature/modo-academico-raices-y-graficos-base` en `main` e iniciar el **Módulo 2 (`algebra-bloques-motor`)** en `feature/modo-academico-algebra-bloques-motor`.
