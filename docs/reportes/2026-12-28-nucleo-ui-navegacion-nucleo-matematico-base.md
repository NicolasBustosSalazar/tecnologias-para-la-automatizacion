## Reporte de Pausa: `nucleo-ui-navegacion` / Módulo 2 (`nucleo-matematico-base`)

- **Fecha:** 2026-12-28
- **Requisitos cubiertos:** `RF-31` (motor de parser algebraico seguro para los 4 modos), `RF-04` (cálculo puro y determinista de la Radiografía del Sistema), `SUP-03` (mapa de disponibilidad `availableModules` por modo de entrada), `RNF-01` (benchmark puro orden 6 $< 5\text{ ms}$), `RNF-02` (precisión `float64` con error relativo $\le 10^{-12}$ en `CT-01` y `CT-10`), `RNF-05` / `SEC-01` (prohibición de evaluación dinámica y lista blanca léxica cerrada por contexto), `SEC-04` (límites duros: longitud $\le 256$, profundidad $\le 16$, grado $\le 8$), `RNF-06` (umbral estricto 100% por archivo en `src/core/math/**/*.ts`), `ADR-001` (motor matemático puro sin dependencias de React ni DOM), `AUD-02`, `AUD-05`
- **Rama:** `feature/nucleo-ui-navegacion-nucleo-matematico-base`
- **Qué se implementó:**
  - `src/core/math/types.ts`: tipos matemáticos fundamentales (`Complex`, `RealPolynomial`, `LinearInK`, `ParametricPolynomial`, `NumericRationalFunction`, `RationalFunction`, `ParametricRationalFunction`, `EvaluateParametricRational`, `PoleOrZero`, `CalculationStep`, `SystemRadiography`, `ParserContextOptions`) y clase de error tipado `MathParserError` con códigos estructurados y constantes de cotas `SEC-04` (`MAX_EXPRESSION_LENGTH = 256`, `MAX_PAREN_DEPTH = 16`, `MAX_POLYNOMIAL_DEGREE = 8`).
  - `src/core/math/polynomial/operations.ts`: aritmética exacta en `float64` para `RealPolynomial` (normalización, grado, suma, resta, escalado, negación, producto con cota de grado, potencia binaria, división euclidiana, derivada, evaluación de Horner real/compleja y MCD entero escalar).
  - `src/core/math/polynomial/parametric.ts`: aritmética afín en $K$ (`LinearInK`, `ParametricPolynomial`, `ParametricRationalFunction`, `evaluateParametricRational`), normalización canónica de `RationalFunction` de lazo abierto y simplificación de factores enteros comunes exactos (preservando `CT-01` y `CT-10` sin distorsionar decimales como `CT-12`), rechazando términos no lineales en $K$ (`NONLINEAR_IN_K`) y denominadores nulos (`ZERO_DENOMINATOR`).
  - `src/core/math/polynomial/latex.ts`: formateo LaTeX canónico con separador decimal español `{,}`, redondeo acotado de presentación (`2 | 3` decimales) y paleta semántica `SRS Sec. 2.2` vía `\textcolor{#hex}{...}` verificada contra KaTeX `0.19.4` con `trust: false` y `strict: "warn"`.
  - `src/core/math/parser/tokenizer.ts`: analizador léxico con lista blanca cerrada (`SEC-01`, `SEC-04`) que normaliza `,` a `.`, `S` a `s` y `k` a `K`, acepta `=` solo con `allowEquals: true`, acepta `a`/`K1`/`K2` solo con `allowExtraParams: true`, y rechaza payloads maliciosos o fuera de lista blanca en $O(L)$ antes del parsing.
  - `src/core/math/parser/parser.ts`: analizador sintáctico por descenso recursivo con precedencia matemática estándar (`-s^2 = -(s^2)`), asociatividad derecha en potencias y multiplicación implícita segura (`3K`, `15(s+2)`, `(s+3)(s+10)`, `s(s+4)`, `(s+1)2`), rechazando secuencias ambiguas (`2 3`, `s 2`, `s^^2`).
  - `src/core/math/parser/toRational.ts`: evaluación tipada del AST hacia `RationalFunction` (`parseOpenLoopRational`), `ParametricRationalFunction` (`parseParametricRational`) y `ParametricPolynomial` (`parseCharacteristicPolynomial`), admitiendo grado `0..8` en bloques constantes (`H = 1`, `H = 1/3`, `0,1`) y validando orden de sistema `1..8`, exponentes enteros no negativos y ausencia de división por cero.
  - `src/core/math/radiography.ts`: función pura `computeSystemRadiography` para los 4 modos (`G_and_H`, `GH_open_loop`, `P_closed_loop`, `q_characteristic`), derivando $G(s)H(s)$, $P(s)$ simbólico y evaluado en `gainK`, $q(s)$, ecuación característica en LaTeX y mapa `availableModules` (`SUP-03`).
  - `vite.config.ts`: activación del umbral de cobertura estricto del 100% (`lines`, `functions`, `branches`, `statements`, `perFile: true`) en `src/core/math/**/*.ts` (`RNF-06`, verificado contra tipos de Vitest `5.1.2`).
  - Suites TDD `tests/core/math/polynomial.test.ts` (`TC-02-01`), `tests/core/math/parser.test.ts` (`TC-02-02`..`TC-02-05`) y `tests/core/math/radiography.test.ts` (`TC-02-06`).
- **Archivos creados o modificados:**
  - Código fuente (8 nuevos): `src/core/math/types.ts`, `src/core/math/polynomial/operations.ts`, `src/core/math/polynomial/parametric.ts`, `src/core/math/polynomial/latex.ts`, `src/core/math/parser/tokenizer.ts`, `src/core/math/parser/parser.ts`, `src/core/math/parser/toRational.ts`, `src/core/math/radiography.ts`
  - Configuración (1 modificado): `vite.config.ts`
  - Tests (3 nuevos): `tests/core/math/polynomial.test.ts`, `tests/core/math/parser.test.ts`, `tests/core/math/radiography.test.ts`
  - Documentación (4): `docs/pruebas/matriz-trazabilidad.md`, `CHANGELOG.md`, `docs/STATUS.md`, `docs/reportes/2026-12-28-nucleo-ui-navegacion-nucleo-matematico-base.md`
- **Supuestos aplicados:**
  - En modo `GH_open_loop` (modo `b`), `closedLoopP` y `closedLoopPEvaluated` se dejan indefinidos en lugar de asumir silenciosamente realimentación unitaria $H(s) = 1$, ya que $P(s) = G(s)/(1+G(s)H(s))$ y $y(\infty) = P(0)$ dependen de separar $G$ y $H$ (como en `TP8-Ej2` con $H = 1/3$). En ese modo se habilitan `estabilidad-routh` y `lugar-raices`.
  - En modo `P_closed_loop` (modo `c`), `availableModules` habilita `residuos-til`, `estabilidad-routh` y `respuesta-transitoria`, deshabilitando `lugar-raices` (por `SUP-03`), `modo-integrador` (requiere LGR) y `algebra-bloques` (no hay bloques $G/H$ separados).
  - La simplificación de fracciones racionales cancela únicamente el MCD escalar entero común exacto (cuando todos los coeficientes no nulos son enteros $\le 10^{12}$), resolviendo exactamente `TP8-Ej2` (`3K / (s^2+8s+2+K)`) sin alterar coeficientes decimales como `CT-12` (`750/38.5`) ni plantas como `0.8/(20s+1)`.
  - No se modificó `src/store/useControlStore.ts` para respetar el alcance estricto del Módulo 2; la unificación de `AppMode` y `AcademicModuleId` queda registrada para el Módulo 3.
  - En la autorrevisión del diff se detectó y corrigió un caso borde en `formatLatexNumber` al formatear valores pequeños (`0.003`, `-0.001`) con `decimals = 2` (evitando cadena vacía o `'-'`), con test de regresión agregado en `tests/core/math/polynomial.test.ts`.
- **Cómo probarlo manualmente:**
  1. Ejecutar `npm.cmd run test:coverage` en la raíz del repositorio y confirmar que los 6 archivos de test (`49/49` tests) pasan y que los 8 archivos bajo `src/core/math/` muestran `100%` en `Stmts`, `Branch`, `Funcs` y `Lines`.
  2. Ejecutar `npm.cmd run lint`, `npm.cmd run typecheck`, `npm.cmd run build` y `npm.cmd audit --audit-level=moderate` confirmando salida con código `0` y `0` vulnerabilidades.
- **Evidencia de verificación:**

```text
npm.cmd run lint                 -> eslint . -> EXIT: 0
npm.cmd run typecheck            -> tsc -b --noEmit -> EXIT: 0
npm.cmd run test:coverage        -> 6 files, 49 passed (49) en 2.58s -> EXIT: 0
  Cobertura por archivo en src/core/math/** (umbral estricto 100% perFile activo):
  - src/core/math/types.ts                  : 100% Stmts | 100% Branch | 100% Funcs | 100% Lines
  - src/core/math/radiography.ts            : 100% Stmts | 100% Branch | 100% Funcs | 100% Lines
  - src/core/math/parser/tokenizer.ts       : 100% Stmts | 100% Branch | 100% Funcs | 100% Lines
  - src/core/math/parser/parser.ts          : 100% Stmts | 100% Branch | 100% Funcs | 100% Lines
  - src/core/math/parser/toRational.ts      : 100% Stmts | 100% Branch | 100% Funcs | 100% Lines
  - src/core/math/polynomial/operations.ts  : 100% Stmts | 100% Branch | 100% Funcs | 100% Lines
  - src/core/math/polynomial/parametric.ts  : 100% Stmts | 100% Branch | 100% Funcs | 100% Lines
  - src/core/math/polynomial/latex.ts       : 100% Stmts | 100% Branch | 100% Funcs | 100% Lines
npm.cmd run build                -> tsc -b && vite build -> ✓ built in 330ms -> EXIT: 0
npm.cmd audit --audit-level=mod  -> found 0 vulnerabilities -> EXIT: 0
Verificación navegador (localhost:5173):
  - Landing Page + Modo Académico + Modo Simulación sin regresiones, 0 errores de consola y 0 peticiones fallidas
GitHub Actions CI (Run #52321179118, commit 488478e):
  - Lint, Typecheck, Tests, Build y Audit: PASS (23s)
  - Escaneo de secretos (SEC-05, Gitleaks v8.30.1 SHA256): PASS (5s)
  - URL: https://github.com/NicolasBustosSalazar/tecnologias-para-la-automatizacion/actions/runs/52321179118
```

- **Estado de cierre:** **Aprobado (`APROBADO: nucleo-matematico-base`) e integrado en `main` el `2026-12-28`.**
- **No verificado:**
  - Integración con `useControlStore` y UI de ingreso directo (fuera de alcance del Módulo 2; planificados para Módulos 3 y 4).
- **Riesgos o deuda técnica:**
  - Se mantiene el aviso previo de `vite build` sobre el chunk principal (`506.93 kB`, `152.19 kB` gzip) originado por `katex` + `react` (sin aumento en este módulo).
  - Duplicación temporal de los tipos `AppMode` y `AcademicModuleId` entre `src/store/useControlStore.ts` (Módulo 1) y `src/core/math/types.ts` (Módulo 2), a unificar al ampliar `useControlStore.ts` en el Módulo 3.
- **Próximo paso propuesto:** Tras tu revisión, verificación de CI y aprobación explícita (**`APROBADO: nucleo-matematico-base`**), integrar `feature/nucleo-ui-navegacion-nucleo-matematico-base` en `main` y, cuando lo indiques, iniciar el **Módulo 3 (`estado-catalogo-persistencia`)**.
