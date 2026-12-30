# Plan de Implementación — Feature `modo-academico`

- **Versión:** 1.0.0 *(aprobado: `APROBADO: plan modo-academico` + autorización de `d3-scale`, `@types/d3-scale` y `@xyflow/react`)*
- **Fecha:** 2026-12-29
- **Estado:** Aprobado (`APROBADO: plan modo-academico` — Etapa 3 cerrada; Etapa 4 en curso: Módulo 1 `raices-y-graficos-base`)
- **Feature:** `modo-academico`
- **Requisitos cubiertos:** `RF-06`..`RF-25`, `RNF-01`..`RNF-06`, `SEC-01`..`SEC-05`, `SUP-01`..`SUP-03`, `CT-01`..`CT-13`, `CU-05`..`CU-12`
- **Referencias normativas:** `docs/SRS.md` (`v1.0.0`), `docs/casos-de-uso/casos-de-uso-v1.md` (`v1.0.0`), `docs/adr/ADR-001-arquitectura-y-motor-matematico.md` (`Aceptado`), `docs/adr/ADR-002-graficos-animados-editor-bloques-ui.md` (`Aceptado`), `docs/diseno/modelo-de-datos-y-contratos-internos.md` (`v1.0.0`), `docs/diseno/seguridad-y-amenazas.md` (`v1.0.0`), `.agents/rules/proyecto.md`

> **Precondición verificada:** `APROBADO: requisitos` (`docs/SRS.md` `v1.0.0` y `casos-de-uso-v1.md` `v1.0.0`), `APROBADO: diseño` (`ADR-001`, `ADR-002`, `modelo-de-datos-y-contratos-internos.md` `v1.0.0`, `seguridad-y-amenazas.md` `v1.0.0`) y release base `v0.1.0` (`nucleo-ui-navegacion`) integrados en `main`.
>
> **Nota sobre Módulo 0:** El proyecto no es nuevo; el Módulo 0 de andamiaje, `.gitignore`, linters, CI en GitHub Actions (lint, typecheck, tests, build, `npm audit`, Gitleaks) y umbral estricto del 100% `perFile` en `src/core/math/**/*.ts` ya existen en `main` (`v0.1.0`). Por ello se inicia directamente en el **Módulo 1 (`raices-y-graficos-base`)**, que provee los cimientos matemáticos y gráficos transversales definidos en `ADR-001` y `ADR-002`.

---

## 1. Descomposición (`Feature > Módulo > Funcionalidad`) y Orden por Dependencias

La taxonomía oficial de `docs/SRS.md` Sección 1.2 organiza la feature `modo-academico` en 6 módulos de negocio (`algebra-bloques`, `residuos-til`, `estabilidad-routh`, `lugar-raices`, `respuesta-transitoria`, `modo-integrador`). Para respetar el tamaño revisable en una sesión (Reglas Globales Sección 9: orientativo $\le 10$ archivos y $\le 400$ líneas efectivas por entrega) y garantizar 100% de cobertura por archivo en `src/core/math/**/*.ts` (`RNF-06`) antes de montar cada vista interactiva, la feature se descompone en **12 entregas modulares** ordenadas estrictamente por dependencias:

| Orden | Entrega / Submódulo | Módulo SRS (`1.2`) | Rama | Funcionalidades (ID y RF/RNF) | Depende de |
| :---: | :--- | :--- | :--- | :--- | :--- |
| 1 | `raices-y-graficos-base` | Transversal (`ADR-001`, `ADR-002`) | `feature/modo-academico-raices-y-graficos-base` | `F-MA01-01` (`ADR-001`, `RNF-02`, `RNF-06`), `F-MA01-02` (`ADR-002`, `RF-02`, `RF-05`, `RNF-03`, `RNF-04`) | `nucleo-ui-navegacion` (`v0.1.0`) |
| 2 | `algebra-bloques-motor` | `algebra-bloques` | `feature/modo-academico-algebra-bloques-motor` | `F-MA02-01` (`RF-06`, `SEC-01`, `SEC-04`), `F-MA02-02` (`RF-06`, `RF-07`, `CT-01`, `CT-12`, `CT-13`), `F-MA02-03` (`RF-08`, `RNF-05`, `SEC-01`, `SEC-04`) | Módulo 1 |
| 3 | `algebra-bloques-ui` | `algebra-bloques` | `feature/modo-academico-algebra-bloques-ui` | `F-MA03-01` (`RF-06`, `CU-05`), `F-MA03-02` (`RF-07`, `RF-04`, `RF-03`, `CU-05`), `F-MA03-03` (`RF-08`, `CU-06`) | Módulo 2 |
| 4 | `residuos-til-motor` | `residuos-til` | `feature/modo-academico-residuos-til-motor` | `F-MA04-01` (`RF-09`), `F-MA04-02` (`RF-10`, `CT-02`, `CT-03`, `CT-11`, `RNF-02`), `F-MA04-03` (`RF-11`) | Módulo 1 |
| 5 | `residuos-til-ui` | `residuos-til` | `feature/modo-academico-residuos-til-ui` | `F-MA05-01` (`RF-09`, `RF-10`, `CU-07`), `F-MA05-02` (`RF-11`, `RF-05`, `CU-07`) | Módulos 1 y 4 |
| 6 | `estabilidad-routh-motor` | `estabilidad-routh` | `feature/modo-academico-estabilidad-routh-motor` | `F-MA06-01` (`RF-12`), `F-MA06-02` (`RF-13`, `CT-04`, `CT-06`), `F-MA06-03` (`RF-14`, `CT-07`, `SRS Sec. 7`), `F-MA06-04` (`RF-15`, `CT-05`) | Módulo 1 |
| 7 | `estabilidad-routh-ui` | `estabilidad-routh` | `feature/modo-academico-estabilidad-routh-ui` | `F-MA07-01` (`RF-12`, `RF-13`, `CU-08`), `F-MA07-02` (`RF-14`, `CT-07`, `CU-08`), `F-MA07-03` (`RF-15`, `CT-05`, `CU-08`) | Módulos 1 y 6 |
| 8 | `lugar-raices-motor` | `lugar-raices` | `feature/modo-academico-lugar-raices-motor` | `F-MA08-01` (`RF-16`, `CT-08`, `CT-10`), `F-MA08-02` (`RF-17`), `F-MA08-03` (`RF-18`, `RF-19`, `CT-08`), `F-MA08-04` (`RF-20`, `RNF-01`) | Módulos 1, 4 y 6 |
| 9 | `lugar-raices-ui` | `lugar-raices` | `feature/modo-academico-lugar-raices-ui` | `F-MA09-01` (`RF-16`, `RF-17`, `CU-09`), `F-MA09-02` (`RF-18`, `RF-19`, `CU-09`), `F-MA09-03` (`RF-20`, `RNF-01`, `CU-09`) | Módulos 1, 4 y 8 |
| 10 | `respuesta-transitoria-motor` | `respuesta-transitoria` | `feature/modo-academico-respuesta-transitoria-motor` | `F-MA10-01` (`RF-21`, `CT-09`, `SRS Sec. 2.3`), `F-MA10-02` (`RF-22`, `CT-10`, `SUP-01`), `F-MA10-03` (`RF-23`, `SUP-01`, `SUP-02`), `F-MA10-04` (`RF-24`, `CT-10`, `CT-11`, `CT-12`) | Módulos 1 y 4 |
| 11 | `respuesta-transitoria-ui` | `respuesta-transitoria` | `feature/modo-academico-respuesta-transitoria-ui` | `F-MA11-01` (`RF-21`, `RF-22`, `RF-23`, `CU-10`), `F-MA11-02` (`RF-24`, `CU-11`) | Módulos 1 y 10 |
| 12 | `modo-integrador` | `modo-integrador` | `feature/modo-academico-modo-integrador` | `F-MA12-01` (`RF-25`, `CU-12`, `CT-10`), `F-MA12-02` (`RF-25`, `RF-02`, `CU-12`) | Módulos 1 a 11 |

---

## 2. Detalle por Módulo, Casos de Prueba y DoD

Todos los módulos comparten el **DoD Base** de `docs/templates/dod-modulo.md` (Reglas Globales Sección 10): casos de prueba positivos y negativos pasando, `npm.cmd run lint`, `npm.cmd run typecheck`, `npm.cmd run test:coverage` (con 100% `perFile` en `src/core/math/**/*.ts`), `npm.cmd run build` (sin advertencia de chunk $> 500\text{ kB}$ ni violaciones CSP), sin secretos ni `console.*` en `src/`, actualización de `docs/STATUS.md`, `docs/pruebas/matriz-trazabilidad.md` y `CHANGELOG.md`, diff autorrevisado y reporte de pausa en `docs/reportes/`.

---

### Módulo 1: `raices-y-graficos-base` *(Raíces polinómicas, sustitución binomial y gráficos SVG base)*
- **Rama:** `feature/modo-academico-raices-y-graficos-base`
- **Depende de:** `nucleo-ui-navegacion` (`v0.1.0`)
- **Dependencias npm a instalar en este módulo (sujetas a confirmación explícita — Sección 3.1):** `d3-scale` (`4.0.3`, ISC) y `@types/d3-scale` (`4.0.9`, MIT).
- **Archivos previstos (9 archivos: 6 en `src/`/config + 3 en `tests/`):**
  - `package.json`, `package-lock.json`, `vite.config.ts` (agrega grupo `d3-vendor` en `codeSplitting`)
  - `src/core/math/types.ts` (incorpora los contratos de `modelo-de-datos-y-contratos-internos.md` Secciones 4.1–4.5 para `modo-academico`)
  - `src/core/math/polynomial/roots.ts` (aritmética compleja auxiliar, $\gcd(q, q')$ / descomposición *square-free* para multiplicidades exactas, fórmulas cerradas grados 1–2, Aberth-Ehrlich grados 3–8, agrupación en `PoleOrZero[]` y completado de cuadrados $[(s+\sigma)^2 + \omega^2]$)
  - `src/core/math/polynomial/transform.ts` (sustitución binomial exacta $s = r - \sigma$, evaluación racional compleja $G(s_1)H(s_1)$ y vectores/ángulos en $[0^\circ, 360^\circ)$)
  - `src/components/charts/SPlaneChart.tsx` (gráfico SVG reactivo con `d3-scale`, `data-export-chart="true"`, símbolos exactos de `SRS Sec. 2.2`, capas declarativas reversibles, eje desplazado $-\sigma$, interacción clic opcional y `ChartLegendBar` integrado)
  - `src/components/charts/TimeResponseChart.tsx` (gráfico SVG reactivo con `d3-scale`, `data-export-chart="true"`, curva $y(t)$ animable con `requestAnimationFrame` + controles reproducir/pausar/reiniciar, $r(t)$, $y(\infty)$, bandas $\pm 5\%/\pm 2\%/\pm 1\%/\pm x\%$, marcadores temporales y `ChartLegendBar` integrado)
  - `tests/core/math/roots.test.ts`, `tests/components/s-plane-chart.test.tsx`, `tests/components/time-response-chart.test.tsx`
- **Alcance incluido:**
  - `F-MA01-01` (`ADR-001`, `RNF-02`, `RNF-06`): Cálculo determinista de raíces hasta grado $n = 8$ en `float64` con tolerancia relativa $\le 10^{-6}$ (incluyendo detección exacta de multiplicidad vía $\gcd$), completado de cuadrados y sustitución binomial $s = r - \sigma$.
  - `F-MA01-02` (`ADR-002`, `RF-02`, `RF-05`, `RNF-03`, `RNF-04`): Componentes `SPlaneChart` y `TimeResponseChart` centralizados en `src/components/charts/`, exportables a SVG/PNG (`chartExport.ts`) y con leyendas fijas de `SRS Sec. 2.2`.
- **Explícitamente NO incluye:**
  - Instalación de `@xyflow/react` (se instala recién en Módulo 3).
  - Lógica de negocio de `algebra-bloques`, `residuos-til`, `estabilidad-routh`, `lugar-raices` o `respuesta-transitoria`.
  - Cambios en `ModeWorkspaceShell.tsx` ni en `useControlStore.ts`.
- **Casos de prueba derivados:**

| ID Caso | Funcionalidad / Req | Tipo | Escenario (Positivo / Negativo) | Resultado esperado |
| :--- | :--- | :--- | :--- | :--- |
| `TC-MA01-01` | `F-MA01-01` (`ADR-001`, `RNF-02`, `CT-03`, `CT-07`, `CT-11`) | Unitario | Positivo: raíces de grado 1–8 incluyendo $s^2+2s+5$ (`CT-03`), $(s+3)^2$ (`CT-11`, multiplicidad 2) y $(s^2+1)^2(s^2+s+1)$ (`CT-07` `8c`, polos dobles en $\pm j$) | Raíces y multiplicidades exactas con error $\le 10^{-6}$ y completado de cuadrados $[(s+1)^2+2^2]$ |
| `TC-MA01-02` | `F-MA01-01` (`RF-15`, `CT-05`, `SEC-04`) | Unitario | Positivo y negativo: sustitución binomial $s = r - 1$ en $5s^3+4s^2+5s+1$; negativos con grado 0, grado $> 8$ o `NaN`/`Infinity` | Produce $5r^3 - 11r^2 + 12r - 5$ exacto; rechaza grado inválido y no finitos con `MathParserError` |
| `TC-MA01-03` | `F-MA01-02` (`ADR-002`, `RF-02`, `RF-05`, `SRS 2.2`) | Integración | Positivo y negativo: renderizar `SPlaneChart` con polos reales/complejos, ceros, entrada $1/s$, vectores, asíntotas y eje desplazado; invocar con listas vacías y clic en plano $s$ | Muestra símbolos oficiales ($\triangle$, $\pm j\omega$, $\circ$, $\times$), `data-export-chart="true"`, `ChartLegendBar`, emite coordenada compleja al clic y maneja vacío sin excepción |
| `TC-MA01-04` | `F-MA01-02` (`ADR-002`, `RF-02`, `RF-05`, `RF-11`) | Integración | Positivo y negativo: renderizar `TimeResponseChart` con $y(t)$, $r(t)$, $y(\infty)$, bandas y marcadores; operar reproducir/pausar/reiniciar; pasar muestras vacías o no finitas | Renderiza curva, bandas y `ChartLegendBar`, alterna estado de animación y degrada de forma segura sin `NaN` en atributos SVG |

- **DoD del Módulo 1:**
  - DoD Base (`docs/templates/dod-modulo.md`) + 100% cobertura `perFile` en `roots.ts` y `transform.ts` (`RNF-06`).
  - `npm.cmd audit --audit-level=moderate` en `0` vulnerabilidades tras instalar `d3-scale` y `@types/d3-scale`.
  - `npm.cmd run build` sin advertencias de chunk $> 500\text{ kB}$ y con `d3-vendor` separado.
  - **Verificación manual:**
    1. Correr `npm.cmd run test:coverage` y confirmar 100% en todos los archivos de `src/core/math/**/*.ts`.
    2. Verificar que los SVG generados por `SPlaneChart` y `TimeResponseChart` sean serializables por `serializeSvgElement` (`chartExport.ts`).

---

### Módulo 2: `algebra-bloques-motor` *(Validador topológico, reducción canónica, superposición $N(s)$ y parser EDO)*
- **Rama:** `feature/modo-academico-algebra-bloques-motor`
- **Depende de:** Módulo 1 (`raices-y-graficos-base`)
- **Archivos previstos (6 archivos: 4 en `src/core/math/blocks/` + 2 en `tests/`):**
  - `src/core/math/blocks/validator.ts` (validación topológica de `BlockDiagramState`: nodos desconectados, lazos sin cierre, denominador nulo, falta $R(s)$/$Y(s)$, grado $> 8$, expresiones inválidas, límites `SEC-04` $\le 50$ nodos / $100$ aristas)
  - `src/core/math/blocks/reducer.ts` (reducción canónica paso a paso: serie, paralelo, realimentación simple y anidada `feedback-canonical`, transposición de punto de suma cuando aplica y superposición lineal para perturbación $N(s)$ en salida o entre bloques; admite ganancias estáticas de grado 0 para `CT-12` y `CT-13`)
  - `src/core/math/blocks/edoParser.ts` (tokenizador y parser seguro Contexto 2 de `SEC-01`: `y`, `r`, derivadas con prima `y'`.. hasta orden 8 y notación `d/dt`, `d^n/dt^n` con $1 \le n \le 8$, coeficientes reales constantes con `.` y `,`, rechazo estricto de no linealidades y payloads)
  - `src/core/math/blocks/edoTransform.ts` (Transformada de Laplace término a término con condiciones iniciales nulas $d^n/dt^n \to s^n$, factor común de $Y(s)$ y $R(s)$, despeje de $P(s) = Y(s)/R(s)$ y generación de `EdoTransformResult` + `CalculationStep[]`)
  - `tests/core/math/blocks-reducer.test.ts`, `tests/core/math/edo-parser.test.ts`
- **Alcance incluido:**
  - `F-MA02-01` (`RF-06`, `SEC-01`, `SEC-04`): Validación topológica exhaustiva previa a la reducción, identificando `nodeIds` conflictivos.
  - `F-MA02-02` (`RF-06`, `RF-07`, `CT-01`, `CT-12`, `CT-13`): Reducción paso a paso con snapshots intermedios, soporte de factores $K, 2K, 3K, aK$, superposición de perturbaciones $N(s)$ ($P_R(s), P_N(s), Y(s) = P_R(s)R(s) + P_N(s)N(s)$) y extracción de $G(s), H(s)$ equivalentes.
  - `F-MA02-03` (`RF-08`, `RNF-05`, `SEC-01`, `SEC-04`): Entrada por EDO lineal de coeficientes constantes hasta orden 8.
- **Explícitamente NO incluye:**
  - Editor visual `@xyflow/react` ni componentes React (`->` Módulo 3).
  - Modificación de `radiography.ts` (los resultados estáticos de orden 0 como `CT-12`/`CT-13` se entregan desde `reducer.ts` y la UI avisa que la Radiografía dinámica requiere orden $\ge 1$, preservando `TC-02-06f`).
- **Casos de prueba derivados:**

| ID Caso | Funcionalidad / Req | Tipo | Escenario (Positivo / Negativo) | Resultado esperado |
| :--- | :--- | :--- | :--- | :--- |
| `TC-MA02-01` | `F-MA02-02` (`RF-07`, `CT-01`, `CT-12`, `CT-13`) | Unitario | Positivo: reducir `TP3-Ej8` ($G=K/(s+1), H_1=s, H_2=0{,}1$), `CT-12` ($G_1=30, G_2=25, H=0{,}05$) y `CT-13` ($G=600, H=0{,}003$) | Reproduce exactamente $P(s)=\frac{K}{(1+K)s+1+0{,}1K}$, $P=\frac{750}{38{,}5}$ y $P=\frac{600}{2{,}8}$ con pasos intermedios ordenados |
| `TC-MA02-02` | `F-MA02-02` (`RF-06`) | Unitario | Positivo: diagrama con perturbación $N(s)$ inyectada en suma de salida (tipo TP6-Ej10) y en suma intermedia entre $G_1$ y $G_2$ | Obtiene $P_N(s)=\frac{1}{1+GH}$ en salida, $P_N(s)=\frac{G_2}{1+G_1 G_2 H}$ intermedia y `totalOutputLatex` $Y(s)=P_R(s)R(s)+P_N(s)N(s)$ |
| `TC-MA02-03` | `F-MA02-01` (`RF-06`, `SEC-01`, `SEC-04`) | Unitario | Negativo: bloque desconectado, lazo sin cierre, denominador nulo (`1/(s-s)`), sin $R(s)$ o $Y(s)$, $> 50$ nodos / $> 100$ aristas, grado $> 8$ o payload `alert(1)` | Retorna `valid: false` con `TopologyValidationIssue` específico y `nodeIds` exactos sin lanzar excepción no controlada |
| `TC-MA02-04` | `F-MA02-03` (`RF-08`) | Unitario | Positivo: parsear `y'' + 2y' + 5y = 5r` y `d^2y/dt^2 + 2 dy/dt + 5y = 5r` (y derivadas con coma decimal) | Genera pasos de sustitución $d^n/dt^n \to s^n$, factor común de $Y(s)$ y $R(s)$ y $P(s) = \frac{5}{s^2+2s+5}$ |
| `TC-MA02-05` | `F-MA02-03` (`RF-08`, `SEC-01`, `SEC-04`) | Unitario | Negativo: EDO no lineal (`y^2 + y = r`, `y*y' = r`), orden 9 (`d^9y/dt^9 + y = r`), falta `y` o `r`, payloads `eval`, `window`, `__proto__`, `;` | Rechazo inmediato con `MathParserError` descriptivo sin ejecutar código |

- **DoD del Módulo 2:**
  - DoD Base + 100% cobertura `perFile` en los 4 archivos de `src/core/math/blocks/`.
  - `CT-01`, `CT-12` y `CT-13` verificados dentro de `RNF-02` ($\le 10^{-6}$).
  - **Verificación manual:** Ejecutar `npm.cmd run test:coverage` verificando 100% en `src/core/math/blocks/*.ts` y 0 usos de `eval`/`Function`.

---

### Módulo 3: `algebra-bloques-ui` *(Constructor visual `@xyflow/react`, pasos de reducción y pestaña EDO)*
- **Rama:** `feature/modo-academico-algebra-bloques-ui`
- **Depende de:** Módulo 2 (`algebra-bloques-motor`)
- **Dependencias npm a instalar en este módulo (sujetas a confirmación explícita — Sección 3.1):** `@xyflow/react` (`13.1.0`, MIT).
- **Archivos previstos (9 archivos: 7 en `src/`/config + 2 en `tests/`):**
  - `package.json`, `package-lock.json`, `vite.config.ts` (agrega grupo `xyflow-vendor` en `codeSplitting`)
  - `src/features/modo-academico/algebra-bloques/components/BlockCanvasNodes.tsx` (nodos personalizados $G_i/H_i$, ganancia $K$, punto de suma `+/-`, bifurcación, $R(s)$, $Y(s)$, $N(s)$ con vista previa KaTeX)
  - `src/features/modo-academico/algebra-bloques/components/BlockDiagramCanvas.tsx` (lienzo interactivo `@xyflow/react` con paleta, edición de bloque seleccionado, botón añadir $N(s)$, resaltado de nodos con `TopologyValidationIssue` y sincronización con `activeSystem.blockDiagram`)
  - `src/features/modo-academico/algebra-bloques/components/BlockReductionStepsView.tsx` (pasos canónicos y superposición $N(s)$ en `StepViewContainer`, botón "Aplicar a Radiografía del Sistema")
  - `src/features/modo-academico/algebra-bloques/components/EdoInputPanel.tsx` (pestaña EDO con vista previa LaTeX, resolución paso a paso y carga de $P(s)$ en el store)
  - `src/features/modo-academico/algebra-bloques/AlgebraBloquesModule.tsx` (contenedor con pestañas Bloques / EDO, cargado vía `React.lazy`)
  - Actualización de `src/features/nucleo-ui-navegacion/components/ModeWorkspaceShell.tsx` (integra `AlgebraBloquesModule` lazy y preserva compatibilidad `SUP-03` permitiendo ver pasos de EDO recién resuelta o iniciar nuevo diagrama sin alterar `radiography.availableModules`)
  - `tests/features/modo-academico/algebra-bloques.test.tsx`, `tests/features/modo-academico/edo-input.test.tsx`
- **Alcance incluido:**
  - `F-MA03-01` (`RF-06`, `CU-05`): Edición visual de diagramas de bloques y perturbaciones $N(s)$ con vista previa KaTeX y reporte visual de errores topológicos (`FE-01`).
  - `F-MA03-02` (`RF-07`, `RF-04`, `RF-03`, `CU-05`): Reducción paso a paso integrada con `StepViewContainer` y envío automático a `SystemRadiographyPanel` (con aviso informativo si el resultado es ganancia estática de orden 0 como `CT-12`/`CT-13`).
  - `F-MA03-03` (`RF-08`, `CU-06`): Pestaña de entrada por EDO con paso a paso y actualización de `activeSystem.P`.
- **Explícitamente NO incluye:**
  - Módulos `residuos-til`, `estabilidad-routh`, `lugar-raices`, `respuesta-transitoria` y `modo-integrador`.
- **Casos de prueba derivados:**

| ID Caso | Funcionalidad / Req | Tipo | Escenario (Positivo / Negativo) | Resultado esperado |
| :--- | :--- | :--- | :--- | :--- |
| `TC-MA03-01` | `F-MA03-01`, `F-MA03-02` (`RF-06`, `RF-07`, `CT-01`, `CU-05`) | Integración | Positivo: cargar preset `TP3-Ej8`, pulsar "Reducir diagrama" y verificar pasos + `SystemRadiographyPanel` | Muestra los pasos canónicos intermedios, obtiene $P(s)=\frac{K}{(1+K)s+1+0{,}1K}$ y actualiza la Radiografía |
| `TC-MA03-02` | `F-MA03-01`, `F-MA03-02` (`RF-06`) | Integración | Positivo: editar expresión de un bloque verificando vista previa KaTeX y añadir perturbación $N(s)$ | Actualiza la expresión validada y al reducir muestra $P_R(s)$, $P_N(s)$ y $Y(s)=P_R(s)R(s)+P_N(s)N(s)$ |
| `TC-MA03-03` | `F-MA03-01` (`RF-06`, `CU-05` FE-01) | Integración | Negativo: intentar reducir un diagrama con bloque desconectado o expresión con denominador nulo | Impide la reducción, lista los errores con nodos resaltados y mantiene intacto el estado global previo |
| `TC-MA03-04` | `F-MA03-03` (`RF-08`, `CU-06`) | Integración | Positivo y negativo: ingresar `y'' + 2y' + 5y = 5r` en pestaña EDO; luego probar `y^2 + y = r` y orden 9 | Caso válido muestra sustitución de Laplace, factor común y carga $P(s)=\frac{5}{s^2+2s+5}$ en el store; inválidos muestran error claro |

- **DoD del Módulo 3:**
  - DoD Base + `npm.cmd audit --audit-level=moderate` en `0` vulnerabilidades tras instalar `@xyflow/react`.
  - `npm.cmd run build` sin advertencias de chunk $> 500\text{ kB}$ (`xyflow-vendor` aislado y cargado lazy).
  - Verificación en `vite preview` de cero peticiones externas, cero violaciones CSP (`AUD-F1-03`) y cero desbordamiento horizontal en `1280×720` y `768×1024`.
  - **Verificación manual:**
    1. Cargar `TP3-Ej8` en `algebra-bloques`, reducir paso a paso y activar "Ver todo desarrollado", confirmando `CT-01` en la Radiografía fija al pie.
    2. Añadir un bloque suelto sin conectar y pulsar "Reducir diagrama" verificando el resaltado de error.
    3. Pasar a pestaña EDO, ingresar `y'' + 2y' + 5y = 5r`, comprobar $P(s)=\frac{5}{s^2+2s+5}$ y verificar que `residuos-til` y `respuesta-transitoria` quedan habilitados mientras `lugar-raices` queda bloqueado (`SUP-03`).

---

### Módulo 4: `residuos-til-motor` *(Factorización, residuos gráficos/analíticos, TIL y TVF)*
- **Rama:** `feature/modo-academico-residuos-til-motor`
- **Depende de:** Módulo 1 (`raices-y-graficos-base`)
- **Archivos previstos (6 archivos: 4 en `src/core/math/residues/` + 2 en `tests/`):**
  - `src/core/math/residues/factorization.ts` (forma $Y(s)=P(s)R(s)$ para escalón $1/s$ e impulso $1$, división euclidiana para término constante $b$ si $\deg(N)=\deg(D)$, rechazo de impropias, clasificación de polos reales simples, reales múltiples $(s+p_k)^r$ y completado de cuadrados $[(s+\sigma)^2+\omega^2]$)
  - `src/core/math/residues/graphical.ts` (residuos gráficos para polos reales simples con signo $(-1)^r$ contando polos y ceros reales estrictamente a la derecha con multiplicidad, y para polos complejos conjugados con $R_{PC} > 0$, factor $2$, distancia $2\omega_d$ al conjugado $s_2$ y fase $\varphi = \sum\varphi_z - \sum_{k \neq 1,2}\varphi_{p_k}$ en $[0^\circ, 360^\circ)$ excluyendo $s_1, s_2$)
  - `src/core/math/residues/analyticMultiple.ts` (diferenciación racional exacta de $(s+p_k)^r Y(s)$ y cálculo analítico de $A_{ir} = \frac{1}{(r-i)!}[\frac{d^{r-i}}{ds^{r-i}}(s+p_k)^r Y(s)]_{s=-p_k}$ para $i=1,\dots,r$ en polos reales múltiples de orden $r \ge 2$)
  - `src/core/math/residues/til.ts` (tabla TIL de cátedra: $+R_{PC}e^{-\sigma t}\sin(\omega_d t+\varphi)$, $\frac{t^{i-1}}{(i-1)!}e^{-p_k t}$, verificación del Teorema del Valor Final con alerta ante polos en SPD o en $j\omega$ distintos de $1/s$, función `evaluateY(t)` y `CalculationStep[]`)
  - `tests/core/math/residues-factorization-graphical.test.ts`, `tests/core/math/residues-multiple-til.test.ts`
- **Alcance incluido:**
  - `F-MA04-01` (`RF-09`): Factorización, completado de cuadrados y selector de entrada (`step` / `impulse`).
  - `F-MA04-02` (`RF-10`, `CT-02`, `CT-03`, `CT-11`, `RNF-02`): Residuos gráficos (simples y complejos), analíticos (múltiples) y término constante $b$ en grado igual.
  - `F-MA04-03` (`RF-11`): Antitransformada TIL, evaluador exacto `evaluateY(t)` y control estricto de aplicabilidad del TVF.
- **Explícitamente NO incluye:**
  - Entrada rampa $1/s^2$ (`CT-14`, diferido a Fase 2 según `docs/SRS.md` Sección 1.3).
  - Interfaz React (`->` Módulo 5).
- **Casos de prueba derivados:**

| ID Caso | Funcionalidad / Req | Tipo | Escenario (Positivo / Negativo) | Resultado esperado |
| :--- | :--- | :--- | :--- | :--- |
| `TC-MA04-01` | `F-MA04-02` (`RF-10`, `CT-02`, `RNF-02`) | Unitario | Positivo: $P(s)=\frac{15(s+2)}{(s+3)(s+10)}$ con escalón $1/s$ | $R_0 = 1$, $R_{-3} = 5/7$, $R_{-10} = -12/7$ dentro de $10^{-6}$ y $y(\infty) = 1$ |
| `TC-MA04-02` | `F-MA04-01`, `F-MA04-02` (`RF-09`, `RF-10`, `CT-03`, `RNF-02`) | Unitario | Positivo: $P(s)=\frac{10(s+2)}{(s+4)(s^2+2s+5)}$ con escalón $1/s$ | Completado $[(s+1)^2+2^2]$, pares $(-1;\pm j2)$, $R_0=1$, $R_{-4}=\frac{5}{13}$, $R_{PC}=\frac{5}{\sqrt{13}}$, $\varphi = -86{,}820170^\circ$ (excluyendo $s_1, s_2$) dentro de $10^{-6}$ |
| `TC-MA04-03` | `F-MA04-01`, `F-MA04-02`, `F-MA04-03` (`RF-09`..`RF-11`, `CT-11`) | Unitario | Positivo: $P(s)=\frac{9}{(s+3)^2}$ con escalón $1/s$ | Polo real múltiple $s=-3$ ($r=2$), $R_1=1$, $A_{12}=-1$, $A_{22}=-3$ y `evaluateY(t)` coincide con $1 - e^{-3t} - 3te^{-3t}$ ($\le 10^{-6}$) |
| `TC-MA04-04` | `F-MA04-02`, `F-MA04-03` (`RF-10`, `RF-11`, `CU-07` FA-01) | Unitario | Positivo y borde: (a) grado igual con impulso ($P(s)=\frac{2s+4}{s+1}, R(s)=1$); (b) sistema con polo en $s=+1$ y otro con polos en $\pm j2$ | (a) Incluye término constante $b = 2$; (b) `finalValueTheorem.applicable === false` con alerta explícita y sin `value` finito |
| `TC-MA04-05` | `F-MA04-01` (`RF-09`, `SEC-04`) | Unitario | Negativo: función impropia $\deg(N) > \deg(D)$ o denominador nulo o grado resultante de $Y(s) > 9$ tras multiplicar por $1/s$ | Rechazo controlado con `MathParserError` descriptivo |

- **DoD del Módulo 4:**
  - DoD Base + 100% cobertura `perFile` en los 4 archivos de `src/core/math/residues/`.
  - `CT-02`, `CT-03` y `CT-11` verificados contra expresiones analíticas exactas (`RNF-02`).
  - **Verificación manual:** Ejecutar `npm.cmd run test:coverage` confirmando 100% en `src/core/math/residues/*.ts`.

---

### Módulo 5: `residuos-til-ui` *(Vista paso a paso de Residuos, plano $s$ con vectores y $y(t)$ animada)*
- **Rama:** `feature/modo-academico-residuos-til-ui`
- **Depende de:** Módulo 1 (`raices-y-graficos-base`) y Módulo 4 (`residuos-til-motor`)
- **Archivos previstos (5 archivos: 4 en `src/` + 1 en `tests/`):**
  - `src/features/modo-academico/residuos-til/components/ResiduesVectorPanel.tsx` (completado de cuadrados, tabla de vectores/longitudes/ángulos, desarrollo analítico $A_{ir}$ para polos múltiples y `SPlaneChart` con vectores celestes punteados)
  - `src/features/modo-academico/residuos-til/components/TilTimeResponsePanel.tsx` (expresión $y(t)$ en KaTeX, tarjeta/alerta del Teorema del Valor Final y `TimeResponseChart` animado con reproducir/pausar/reiniciar)
  - `src/features/modo-academico/residuos-til/ResiduosTilModule.tsx` (selector de entrada escalón $1/s$ / impulso $1$ con nota de rampa diferida a Fase 2, `StepViewContainer` y lectura reactiva de `activeSystem`)
  - Actualización de `src/features/nucleo-ui-navegacion/components/ModeWorkspaceShell.tsx` (integra `ResiduosTilModule`)
  - `tests/features/modo-academico/residuos-til.test.tsx`
- **Alcance incluido:**
  - `F-MA05-01` (`RF-09`, `RF-10`, `CU-07`): Flujo guiado de factorización, completado de cuadrados y cálculo geométrico/analítico de residuos.
  - `F-MA05-02` (`RF-11`, `RF-05`, `CU-07`): Renderizado de TIL, alerta TVF no aplicable, gráfica animada con controles y `ChartLegendBar`.
- **Explícitamente NO incluye:**
  - Entrada rampa $1/s^2$ (`CT-14`, Fase 2).
- **Casos de prueba derivados:**

| ID Caso | Funcionalidad / Req | Tipo | Escenario (Positivo / Negativo) | Resultado esperado |
| :--- | :--- | :--- | :--- | :--- |
| `TC-MA05-01` | `F-MA05-01`, `F-MA05-02` (`RF-09`..`RF-11`, `CT-02`, `CT-03`, `CT-11`) | Integración | Positivo: cargar `TP3-Ej5`, `TP3-Ej9` y `TP4-Ej5` en `residuos-til` | Renderiza completado de cuadrados, residuos exactos, vectores en `SPlaneChart`, `ChartLegendBar`, $y(t)$ y `TimeResponseChart` sin `.katex-error` |
| `TC-MA05-02` | `F-MA05-01`, `F-MA05-02` (`RF-03`, `RF-09`, `RF-11`) | Integración | Positivo: cambiar entrada de escalón a impulso, alternar "Ver todo desarrollado" y operar controles reproducir/pausar | Recalcula $Y(s)$ y $y(t)$ en vivo, preserva estado al conmutar vista y alterna el estado de animación |
| `TC-MA05-03` | `F-MA05-02` (`RF-11`, `CU-07` FA-01) | Integración | Negativo / borde: cargar $P(s) = \frac{1}{s-1}$ (inestable) y $P(s) = \frac{1}{s^2+4}$ (polos en $\pm j2$) | Muestra alerta destacada indicando que el Teorema del Valor Final no es aplicable y no muestra $y(\infty)$ finito |

- **DoD del Módulo 5:**
  - DoD Base + verificación visual en `1280×720` y `768×1024` de símbolos `SRS Sec. 2.2`, `ChartLegendBar` visible y exportación SVG/PNG desde el Header (`RF-02`).
  - **Verificación manual:**
    1. Cargar `TP3-Ej9` (`CT-03`) y recorrer paso a paso hasta $y(t)$ verificando $[(s+1)^2+2^2]$, vectores celestes, $\varphi \approx -86{,}82^\circ$ y animación reproducir/pausar.
    2. Cargar `TP4-Ej5` (`CT-11`) verificando polos múltiples $A_{12}=-1, A_{22}=-3$.

---

### Módulo 6: `estabilidad-routh-motor` *(Condiciones necesarias, Routh paramétrico en $K$, Casos 1 y 2, desplazamiento de eje)*
- **Rama:** `feature/modo-academico-estabilidad-routh-motor`
- **Depende de:** Módulo 1 (`raices-y-graficos-base`)
- **Archivos previstos (7 archivos: 5 en `src/core/math/routh/` + 2 en `tests/`):**
  - `src/core/math/routh/rationalInK.ts` (aritmética exacta de expresiones racionales en $K$ para celdas cruzadas de la tabla de Routh, simplificación, formato LaTeX y evaluación de signo por intervalos entre puntos críticos)
  - `src/core/math/routh/necessaryConditions.ts` (evaluación de las 3 condiciones necesarias de `RF-12`: coeficientes reales, mismo signo, polinomio completo y expandido)
  - `src/core/math/routh/tableBuilder.ts` (tabla numérica y paramétrica $s^n \dots s^0$ con `formulaLatex` y `crossRefs`, Caso Especial 1 $\varepsilon \to 0^+$ y Caso Especial 2 fila completa de ceros con $A(s)$, $dA(s)/ds$, raíces con multiplicidad vía `roots.ts` y `RouthSpecialCaseBanner[]` en cada fila nula)
  - `src/core/math/routh/kIntervals.ts` (despeje exacto de intervalos de estabilidad en $K$, $K_{\text{crit}}$, distinción analítico vs. físico $K > 0$ y mínima inestabilidad con `HalfLineInterval[]` para `CT-04` y `CT-06`)
  - `src/core/math/routh/index.ts` (orquestador `evaluateRouth` y `evaluateAxisShift` para $s = r - \sigma$ — `RF-15`, `CT-05` — devolviendo `RouthResult` y `CalculationStep[]`)
  - `tests/core/math/routh-numeric-special.test.ts`, `tests/core/math/routh-parametric-k.test.ts`
- **Alcance incluido:**
  - `F-MA06-01` (`RF-12`): Verificación de condiciones necesarias previa a la tabla.
  - `F-MA06-02` (`RF-13`, `CT-04`, `CT-06`): Tabla paso a paso con fórmulas cruzadas, intervalos de $K$, $K_{\text{crit}}$ y mínima inestabilidad (analítica vs. física $K > 0$).
  - `F-MA06-03` (`RF-14`, `CT-07`, `SRS Sec. 7`): Casos Especiales 1 ($\varepsilon$) y 2 (fila completa de ceros con $A(s)$, $dA(s)/ds$, raíces repetidas en $j\omega \implies$ **inestable**, banners obligatorios).
  - `F-MA06-04` (`RF-15`, `CT-05`): Desplazamiento de eje $s = r - \sigma$, tabla en $r$ y conteo en $(-\sigma, 0)$ y $(-\infty, -\sigma)$.
- **Explícitamente NO incluye:**
  - Componentes visuales de tabla, semirrectas ni plano $s$ (`->` Módulo 7).
- **Casos de prueba derivados:**

| ID Caso | Funcionalidad / Req | Tipo | Escenario (Positivo / Negativo) | Resultado esperado |
| :--- | :--- | :--- | :--- | :--- |
| `TC-MA06-01` | `F-MA06-01` (`RF-12`) | Unitario | Positivo y negativo: polinomio completo positivo vs. coeficiente negativo vs. término faltante | Detecta coeficiente negativo (inestable) y término faltante (en el mejor caso, marginalmente estable) antes de armar la tabla |
| `TC-MA06-02` | `F-MA06-02` (`RF-13`, `CT-04`, `CT-06`, `RNF-02`) | Unitario | Positivo: `CT-04` ($s^3+6s^2+12s+K=0$) y `CT-06` ($3s^4+s^3+5s^2+12s+1+15K=0$) | `CT-04`: $0 < K < 72$, $K_{\text{crit}} = 72$; `CT-06`: inestable $\forall K$, mín. inestab. analítica $K < -\frac{373}{15} \approx -24{,}866667$ (1 cambio), físico $K > 0$ mínimo 2 polos en SPD, `halfLines` pobladas |
| `TC-MA06-03` | `F-MA06-03` (`RF-14`, `CT-07`, `SRS Sec. 7`) | Unitario | Positivo: `CT-07` `8a` ($s^4+s^3+3s^2+3s+10=0$) y `8c` ($s^6+s^5+3s^4+2s^3+3s^2+s+1=0$), más un caso marginalmente estable con raíces simples en $\pm j\omega$ | `8a`: Caso 1 $\varepsilon$, 2 cambios, `unstable`; `8c`: 2 banners `all-zero-row`, polos dobles en $\pm j$, veredicto **`unstable`**; raíces simples en $\pm j\omega$: `marginally-stable` |
| `TC-MA06-04` | `F-MA06-04` (`RF-15`, `CT-05`) | Unitario | Positivo: $5s^3+4s^2+5s+1=0$ con desplazamiento $\sigma = 1$ (eje en $-1$) | $q(r) = 5r^3 - 11r^2 + 12r - 5$, 3 polos en $(-1, 0)$ y 0 en $(-\infty, -1)$ |
| `TC-MA06-05` | `F-MA06-01`..`F-MA06-04` (`SEC-04`) | Unitario | Negativo: polinomio grado 0, grado $> 8$, coeficiente no finito o $\sigma \le 0$ inválido en desplazamiento | Rechazo controlado con `MathParserError` sin división por cero ni bucles |

- **DoD del Módulo 6:**
  - DoD Base + 100% cobertura `perFile` en los 5 archivos de `src/core/math/routh/`.
  - `CT-04`, `CT-05`, `CT-06` y `CT-07` (`8a` y `8c`) pasando dentro de `RNF-02`.
  - **Verificación manual:** Ejecutar `npm.cmd run test:coverage` verificando 100% en `src/core/math/routh/*.ts`.

---

### Módulo 7: `estabilidad-routh-ui` *(Tabla interactiva, cartel Caso 2 obligatorio, semirrectas de $K$ y eje desplazado)*
- **Rama:** `feature/modo-academico-estabilidad-routh-ui`
- **Depende de:** Módulo 1 (`raices-y-graficos-base`) y Módulo 6 (`estabilidad-routh-motor`)
- **Archivos previstos (7 archivos: 6 en `src/` + 1 en `tests/`):**
  - `src/features/modo-academico/estabilidad-routh/components/RouthTableView.tsx` (tabla $s^n \dots s^0$ con inspección de operaciones cruzadas `formulaLatex`, conteo de cambios de signo en 1.ª columna y marca visual de $\varepsilon$ / auxiliar)
  - `src/features/modo-academico/estabilidad-routh/components/RouthSpecialCaseBannerCard.tsx` (cartel destacado obligatorio **"Caso especial: fila completa de ceros"** de `RF-14`, independiente de tooltips y ayuda)
  - `src/features/modo-academico/estabilidad-routh/components/KHalfLinesChart.tsx` (gráfico SVG reactivo `data-export-chart="true"` de semirrectas superpuestas para intervalos de $K$ y mínima inestabilidad, distinguiendo rango analítico vs. físico $K > 0$ — `RF-13`, `SRS Sec. 2.3`)
  - `src/features/modo-academico/estabilidad-routh/components/AxisShiftPanel.tsx` (selector de desplazamiento $-\sigma$, tabla en $r$ y `SPlaneChart` con eje vertical animado en $-\sigma$ — `RF-15`)
  - `src/features/modo-academico/estabilidad-routh/EstabilidadRouthModule.tsx` (integración en `StepViewContainer` + clasificación de polos y condiciones necesarias `RF-12`)
  - Actualización de `src/features/nucleo-ui-navegacion/components/ModeWorkspaceShell.tsx` (integra `EstabilidadRouthModule`)
  - `tests/features/modo-academico/estabilidad-routh.test.tsx`
- **Alcance incluido:**
  - `F-MA07-01` (`RF-12`, `RF-13`, `CU-08`): Visualización de condiciones necesarias, tabla de Routh con fórmulas cruzadas, intervalos de $K$ y semirrectas de mínima inestabilidad.
  - `F-MA07-02` (`RF-14`, `CT-07`, `CU-08`): Cartel obligatorio de Caso 2 en todas las filas nulas tanto en vista paso a paso como en "Ver todo desarrollado".
  - `F-MA07-03` (`RF-15`, `CT-05`, `CU-08`): Desplazamiento de eje $-\sigma$ acoplado a `SPlaneChart`.
- **Explícitamente NO incluye:**
  - Lugar de las Raíces (`->` Módulos 8 y 9).
- **Casos de prueba derivados:**

| ID Caso | Funcionalidad / Req | Tipo | Escenario (Positivo / Negativo) | Resultado esperado |
| :--- | :--- | :--- | :--- | :--- |
| `TC-MA07-01` | `F-MA07-02` (`RF-14`, `CT-07`, `RF-03`) | Integración | Positivo: cargar `TP6-Ej8c` en vista paso a paso y en "Ver todo desarrollado" | Aparecen 2 carteles "Caso especial: fila completa de ceros" con potencia de $s$, $A(s)$, $dA(s)/ds$, polos dobles $\pm j$, veredicto **inestable** y explicación de que 0 cambios no garantizan estabilidad |
| `TC-MA07-02` | `F-MA07-01` (`RF-12`, `RF-13`, `CT-04`, `CT-06`) | Integración | Positivo: cargar `TP6-Ej2a`, `TP6-Ej6` y `TP6-Ej8a` | Muestra tabla, operaciones cruzadas, semirrectas SVG en `TP6-Ej6` distinguiendo analítico ($K < -24{,}87$) vs. físico ($K > 0$, 2 polos SPD) y caso $\varepsilon$ en `8a` |
| `TC-MA07-03` | `F-MA07-03` (`RF-15`, `CT-05`) | Integración | Positivo y negativo: cargar `TP6-Ej4`, aplicar desplazamiento `-1`; luego ingresar texto inválido o desplazamiento `0`/`+2` | Caso válido muestra $5r^3-11r^2+12r-5=0$, 3 polos en $(-1, 0)$ y eje desplazado en `SPlaneChart`; inválido muestra aviso sin romper la vista |

- **DoD del Módulo 7:**
  - DoD Base + verificación de los 5 presets de TP6 (`TP6-Ej2a`, `TP6-Ej4`, `TP6-Ej6`, `TP6-Ej8a`, `TP6-Ej8c`).
  - **Verificación manual:**
    1. Cargar `TP6-Ej8c`, comprobar ambos carteles de fila de ceros en modo paso a paso y al activar "Ver todo desarrollado" sin abrir tooltips ni ayuda.
    2. Cargar `TP6-Ej6` y comprobar las semirrectas superpuestas y la alerta analítico vs. físico.
    3. Cargar `TP6-Ej4` y aplicar eje en `-1` comprobando el eje desplazado en `SPlaneChart`.

---

### Módulo 8: `lugar-raices-motor` *(7 Reglas de Cátedra, puente con Routh, punto $s_1$ y barrido de ramas)*
- **Rama:** `feature/modo-academico-lugar-raices-motor`
- **Depende de:** Módulo 1 (`raices-y-graficos-base`), Módulo 4 (`residuos-til-motor`) y Módulo 6 (`estabilidad-routh-motor`)
- **Archivos previstos (7 archivos: 5 en `src/core/math/root-locus/` + 2 en `tests/`):**
  - `src/core/math/root-locus/rules1to4.ts` (Regla 1 polos/ceros y $n$ ramas; Regla 2 segmentos del eje real por conteo impar a la derecha; Regla 3 asíntotas $n-m$, centroide $\sigma_a = \frac{\sum\text{Re}(p_i)-\sum\text{Re}(z_j)}{n-m}$ en coordenadas reales con nota pedagógica sobre $(s+a_i)$ y ángulos $\pm 180^\circ(2k+1)/(n-m)$; Regla 4 $K(s)=-D(s)/N(s)$, $dK/ds = 0$ y validación $K > 0$)
  - `src/core/math/root-locus/rule5JwCrossings.ts` (Regla 5: puente con `evaluateRouth` Caso 2 + método alternativo $s = j\omega$ para $n \ge 3$; respuesta explícita "no corresponde" en 2.º orden sin cruce)
  - `src/core/math/root-locus/rules6to7TestPoint.ts` (Regla 6: prueba libre por condición de ángulo $\sum\varphi_z - \sum\varphi_p \equiv \pm 180^\circ(2k+1)$ bloqueando $K$ si no pertenece; sugerencia automática de $s_1$ válido en $n=2$ y $n \ge 3$; $K$ por condición de módulo $\|G(s_1)H(s_1)\|=1$; Regla 7: verificación por producto de distancias $K=\prod d_{\text{polos}}/\prod d_{\text{ceros}}$ escalado por `kMultiplier`)
  - `src/core/math/root-locus/branches.ts` (barrido adaptativo continuo de ramas $K \in [0, K_{\max}]$ con refinamiento cerca de rupturas y cruces $j\omega$, emparejamiento continuo por rama y tabla de clasificación por tramos de $K$ incluyendo nota teórica $K = 0$)
  - `src/core/math/root-locus/index.ts` (orquestador `computeRootLocus` y `evaluateTestPoint` produciendo `RootLocusResult` y `CalculationStep<RootLocusLayerState>[]`)
  - `tests/core/math/root-locus-rules.test.ts`, `tests/core/math/root-locus-branches.test.ts`
- **Alcance incluido:**
  - `F-MA08-01` (`RF-16`, `CT-08`, `CT-10`): Reglas 1 a 4 exactas y estado de capas reversibles `RootLocusLayerState`.
  - `F-MA08-02` (`RF-17`): Regla 5 con doble verificación (Routh + $s=j\omega$).
  - `F-MA08-03` (`RF-18`, `RF-19`, `CT-08`): Reglas 6 y 7 (prueba libre, sugerencia válida en $n=2$ y $n \ge 3$, módulo y distancias).
  - `F-MA08-04` (`RF-20`, `RNF-01`): Curvas continuas del LGR y tabla por tramos de $K$.
- **Explícitamente NO incluye:**
  - Interfaz de 2 columnas y deslizador React (`->` Módulo 9).
- **Casos de prueba derivados:**

| ID Caso | Funcionalidad / Req | Tipo | Escenario (Positivo / Negativo) | Resultado esperado |
| :--- | :--- | :--- | :--- | :--- |
| `TC-MA08-01` | `F-MA08-01`, `F-MA08-03` (`RF-16`, `RF-18`, `RF-19`, `CT-08`, `RNF-02`) | Unitario | Positivo: `CT-08` ($G(s)=\frac{K}{s(s+4)}, H=1$) con punto de prueba $s_1 = -2 + j$ | $\sigma_a = -2$, ruptura $s = -2, K = 4$; Regla 5 `applicable: false`; en $s_1 = -2 + j$: ángulo $-180^\circ$, `belongsToLocus: true`, $K_{\text{módulo}} = K_{\text{distancias}} = 5$ ($\le 10^{-6}$) |
| `TC-MA08-02` | `F-MA08-02`, `F-MA08-03` (`RF-17`, `RF-18`) | Unitario | Positivo: orden 3 $G(s)H(s)=\frac{K}{s(s+1)(s+2)}$ ($s^3+3s^2+2s+K=0$) | Regla 5 obtiene $K_{\text{crit}} = 6$ y cruces $s = \pm j\sqrt{2}$ por Routh y por $s=j\omega$; "Sugerir punto válido" propone $s_1$ complejo exacto sobre la rama con `belongsToLocus: true` |
| `TC-MA08-03` | `F-MA08-01`, `F-MA08-04` (`RF-16`, `RF-20`, `CT-10`, `RNF-01`) | Unitario | Positivo: `TP8-Ej2` ($G=\frac{3K}{s^2+8s+2}, H=\frac{1}{3}$) + benchmark de cálculo LGR en orden 6 | Ruptura $s = -4, K = 14$; tabla de tramos incluye nota $K=0$, $K < 14$, $K = 14$, $K > 14$; benchmark orden 6 corre en $< 50\text{ ms}$ |
| `TC-MA08-04` | `F-MA08-03`, `F-MA08-01` (`RF-18`, `CU-09` FE-01) | Unitario | Negativo: punto $s_1 = -1 + j$ fuera del LGR en `CT-08`; y función de lazo abierto sin $K$ simbólica o grado 0 | En $s_1$ fuera del LGR: `belongsToLocus: false`, `kByMagnitude` y `kByDistances` son `undefined`; entradas inválidas lanzan `MathParserError` |

- **DoD del Módulo 8:**
  - DoD Base + 100% cobertura `perFile` en los 5 archivos de `src/core/math/root-locus/`.
  - `CT-08`, `CT-10` (ruptura) y `s^3+3s^2+2s+K=0` verificados dentro de `RNF-02`.
  - **Verificación manual:** Ejecutar `npm.cmd run test:coverage` confirmando 100% en `src/core/math/root-locus/*.ts`.

---

### Módulo 9: `lugar-raices-ui` *(Vista reversible de 2 columnas, prueba $s_1$ y deslizador $K$ sincronizado con $y(t)$)*
- **Rama:** `feature/modo-academico-lugar-raices-ui`
- **Depende de:** Módulo 1 (`raices-y-graficos-base`), Módulo 4 (`residuos-til-motor`) y Módulo 8 (`lugar-raices-motor`)
- **Archivos previstos (6 archivos: 5 en `src/` + 1 en `tests/`):**
  - `src/features/modo-academico/lugar-raices/components/RootLocusInteractiveCanvas.tsx` (plano $s$ sticky a la derecha con capas gobernadas por `visibleRules` para reversibilidad limpia, clic sobre el plano para probar $s_1$, vectores celestes en Regla 7 y polos dinámicos en $K$ actual)
  - `src/features/modo-academico/lugar-raices/components/TestPointControls.tsx` (controles Regla 6 prueba libre / "Sugerir punto válido sobre el L.R.", suma angular, bloqueo de $K$ fuera del LGR y tabla de distancias Regla 7)
  - `src/features/modo-academico/lugar-raices/components/GainSliderSyncPanel.tsx` (tabla por tramos de $K$ con nota $K=0$, slider sincronizado con `useControlStore.setGainK` y `TimeResponseChart` acoplado en $< 150\text{ ms}$)
  - `src/features/modo-academico/lugar-raices/LugarRaicesModule.tsx` (layout responsivo 2 columnas en desktop / apilado en tablet $\ge 768\text{ px}$ con `StepViewContainer`)
  - Actualización de `src/features/nucleo-ui-navegacion/components/ModeWorkspaceShell.tsx` (integra `LugarRaicesModule`)
  - `tests/features/modo-academico/lugar-raices.test.tsx`
- **Alcance incluido:**
  - `F-MA09-01` (`RF-16`, `RF-17`, `CU-09`): Recorrido reversible de las 7 reglas con remoción limpia de capas al retroceder.
  - `F-MA09-02` (`RF-18`, `RF-19`, `CU-09`): Interacción completa de Reglas 6 y 7.
  - `F-MA09-03` (`RF-20`, `RNF-01`, `CU-09`): Clasificación por tramos de $K$ y sincronización en vivo de slider $K$, plano $s$ y $y(t)$ ($< 150\text{ ms}$).
- **Explícitamente NO incluye:**
  - Análisis completo de métricas transitorias ni diseño inverso (`->` Módulos 10 y 11).
- **Casos de prueba derivados:**

| ID Caso | Funcionalidad / Req | Tipo | Escenario (Positivo / Negativo) | Resultado esperado |
| :--- | :--- | :--- | :--- | :--- |
| `TC-MA09-01` | `F-MA09-01` (`RF-16`, `CU-09` FA-01) | Integración | Positivo: en `TP7-Ej1b`, avanzar de Regla 1 a Regla 6 y retroceder a Regla 4 | Las capas SVG de Reglas 5 y 6 se remueven limpiamente al volver a Regla 4; en "Ver todo desarrollado" se muestran las 7 capas |
| `TC-MA09-02` | `F-MA09-02` (`RF-18`, `RF-19`, `CT-08`, `CU-09` FE-01) | Integración | Positivo y negativo: en Regla 6 probar $s_1 = -2 + j$ y botón "Sugerir punto válido"; luego probar $s_1 = -1 + j$ | $s_1$ válido muestra $-180^\circ$, $K=5$ y vectores celestes en Regla 7; $s_1$ fuera del LGR muestra cálculo angular, informa no pertenencia y bloquea $K$ |
| `TC-MA09-03` | `F-MA09-03` (`RF-20`, `RNF-01`) | Integración | Positivo: mover el slider $K$ en `TP8-Ej2` (ej. de $K=10$ a $K=20$) y medir latencia de actualización | Actualiza `activeSystem.gainK`, polos sobre las ramas en `SPlaneChart` y curva `y(t)` en `TimeResponseChart` en $< 150\text{ ms}$ |

- **DoD del Módulo 9:**
  - DoD Base + verificación de latencia del slider $K < 150\text{ ms}$ (`RNF-01`) y responsividad en `1280×720` (2 columnas) y `768×1024`.
  - **Verificación manual:**
    1. Cargar `TP7-Ej1b`, recorrer Reglas 1 a 7, retroceder de Regla 6 a Regla 4 verificando remoción visual limpia, probar un punto fuera del LGR y luego "Sugerir punto válido".
    2. Arrastrar el slider $K$ verificando movimiento fluido de polos y curva $y(t)$.

---

### Módulo 10: `respuesta-transitoria-motor` *(Doble método, métricas referidas a $y(\infty)$, orden $> 2$ y diseño inverso)*
- **Rama:** `feature/modo-academico-respuesta-transitoria-motor`
- **Depende de:** Módulo 1 (`raices-y-graficos-base`) y Módulo 4 (`residuos-til-motor`)
- **Archivos previstos (6 archivos: 4 en `src/core/math/transient/` + 2 en `tests/`):**
  - `src/core/math/transient/secondOrder.ts` (cálculo paralelo Pitágoras + igualación a forma estándar de $\omega_n, \zeta, \varphi, \omega_d, y(\infty)=P(0)$; alerta de polos desplazados $\omega_n^2=c\neq K$; tabla verificada de regímenes de $\zeta$ con fórmula real sin $j$ para $\zeta>1$, rango óptimo $0{,}4<\zeta<0{,}8$ y umbral $\zeta=0{,}69$; métricas $t_r=t_c/2$, $t_c, t_p, S_p, S_{p\%}, T, t_{s5\%}=3T, t_{s2\%}=4T, t_{s1\%}=4{,}6T$ y $t_{sx\%}$ logarítmico configurable; alertas de inviabilidad de banda)
  - `src/core/math/transient/higherOrder.ts` (política `RF-23`: evaluación de cociente $|\text{Re}(p_{\text{lejano}})| / |\text{Re}(p_{\text{dominante}})| \ge 5$ y ausencia de cero cercano $|\text{Re}(z)| < 5|\text{Re}(p_{\text{dominante}})|$ `SUP-02`; reducción a 2.º orden equivalente conservando $y(\infty)=P(0)$ cuando aplica; o bloqueo de fórmulas cerradas y medición numérica precisa sobre $y(t)$ respecto de $y(\infty)$ con $t_r=t_c/2$ `SUP-01`)
  - `src/core/math/transient/inverseDesign.ts` (las 4 modalidades de `RF-24`: `by-overshoot-range` vía $a=\pi^2/[\ln(S_p)]^2, \zeta=\sqrt{1/(a+1)}$; `by-gain-range` con tramo de polos $s_{1,2}$; `by-target-zeta-wn` despejando $K, K_1, K_2, a$; `by-zero-steady-error` imponiendo $P(0)=1$ en sistemas estables, soportando `CT-12` y `CT-11`)
  - `src/core/math/transient/index.ts` (orquestador `analyzeTransientResponse` y `solveInverseDesign` generando `TransientAnalysisResult`, `InverseDesignResult` y `CalculationStep[]`)
  - `tests/core/math/transient-analysis.test.ts`, `tests/core/math/inverse-design.test.ts`
- **Alcance incluido:**
  - `F-MA10-01` (`RF-21`, `CT-09`, `SRS Sec. 2.3`): Parámetros del sistema por doble método y clasificación de regímenes.
  - `F-MA10-02` (`RF-22`, `CT-10`, `SUP-01`, `SRS Sec. 2.1`): Métricas temporales referidas a $y(\infty)$ y campo configurable $t_{sx\%}$.
  - `F-MA10-03` (`RF-23`, `SUP-01`, `SUP-02`): Política completa para orden $> 2$.
  - `F-MA10-04` (`RF-24`, `CT-10`, `CT-11`, `CT-12`): Diseño inverso en 4 modalidades.
- **Explícitamente NO incluye:**
  - Interfaz React (`->` Módulo 11).
- **Casos de prueba derivados:**

| ID Caso | Funcionalidad / Req | Tipo | Escenario (Positivo / Negativo) | Resultado esperado |
| :--- | :--- | :--- | :--- | :--- |
| `TC-MA10-01` | `F-MA10-01` (`RF-21`, `CT-09`, `RNF-02`, `SRS 2.3`) | Unitario | Positivo: `TP5-Ej7` ($G=\frac{K}{s^2+8s+10}, H=1, K=22$) | $s_{1,2}=-4\pm j4$, $\omega_n=5{,}656854$, $\zeta=0{,}707107$, $y(\infty)=0{,}6875$, $S_{p\%}=4{,}321392\%$; ambos métodos coinciden ($\le 10^{-12}$); emite `displaced-poles` y `ts5-not-viable` |
| `TC-MA10-02` | `F-MA10-02` (`RF-22`, `CT-10`, `SUP-01`, `RNF-02`) | Unitario | Positivo: `TP8-Ej2` ($K=20$) + campo configurable $t_{sx\%}$ (ej. $x = 0{,}5\%$) | $y(\infty)=2{,}727273$, $\omega_n=4{,}690416$, $\zeta=0{,}852803$, $t_c=1{,}058231$, $t_p=1{,}282550$, $S_{p\%}=0{,}591538\%$, $t_r=0{,}529115$, $t_{s5\%}=0{,}75$, $t_{s2\%}=1{,}0$, $t_{s1\%}=1{,}15$ ($\le 10^{-6}$), alerta $S_{p\%}<1\%$ y $t_{sx\%}$ logarítmico exacto |
| `TC-MA10-03` | `F-MA10-03` (`RF-23`, `SUP-01`, `SUP-02`) | Unitario | Positivo y borde: orden 3 con (a) polos $-1\pm j, -10$; (b) polos $-1\pm j, -2$; (c) polos $-1\pm j, -10$ y cero en $-3$ | (a) `dominant-poles-approx` (cociente $10 \ge 5$); (b) `numerical-higher-order` (cociente $2 < 5$) con $t_r=t_c/2$ medido sobre $y(t)$ respecto de $y(\infty)$; (c) cero cercano (`SUP-02`) bloquea aproximación y pasa a `numerical-higher-order` |
| `TC-MA10-04` | `F-MA10-04` (`RF-24`, `CT-10`, `CT-11`, `CT-12`) | Unitario | Positivo: (a) `CT-10` $7\%\le S_p\le 9\%$; (b) rango $K \in [20, 40]$; (c) despeje por $\zeta, \omega_n$ objetivo; (d) error nulo `CT-12` y `CT-11` | (a) $0{,}608335\le \zeta \le 0{,}646082$ y $36{,}330483\le K \le 41{,}234937$; (b) tramo de polos $s_{1,2}$; (c) parámetros resueltos exactos; (d) $H=\frac{749}{750}$ y $K=9$ |
| `TC-MA10-05` | `F-MA10-01`..`F-MA10-04` (`RF-24`, `SEC-04`) | Unitario | Negativo: sistema inestable en diseño de error nulo, $S_p \notin (0, 100)$, $K_{\min} > K_{\max}$, banda $x\% \le 0$ o $\ge 100$ | Emite error/advertencia controlada sin `NaN` ni `Infinity` |

- **DoD del Módulo 10:**
  - DoD Base + 100% cobertura `perFile` en los 4 archivos de `src/core/math/transient/`.
  - `CT-09`, `CT-10`, `CT-11` y `CT-12` verificados dentro de `RNF-02`.
  - **Verificación manual:** Ejecutar `npm.cmd run test:coverage` confirmando 100% en `src/core/math/transient/*.ts`.

---

### Módulo 11: `respuesta-transitoria-ui` *(Doble método visual, bandas sobre $y(t)$, aviso orden $> 2$ y Diseño Inverso)*
- **Rama:** `feature/modo-academico-respuesta-transitoria-ui`
- **Depende de:** Módulo 1 (`raices-y-graficos-base`) y Módulo 10 (`respuesta-transitoria-motor`)
- **Archivos previstos (6 archivos: 5 en `src/` + 1 en `tests/`):**
  - `src/features/modo-academico/respuesta-transitoria/components/SystemParamsDualMethodCard.tsx` (comparación paralela Método Gráfico con `SPlaneChart` vs. Igualación a forma estándar, tabla de regímenes de $\zeta$, rango óptimo/umbral $0{,}69$ y alerta de polos desplazados)
  - `src/features/modo-academico/respuesta-transitoria/components/TransientMetricsPanel.tsx` (tarjetas de $t_r, t_c, t_p, S_p, S_{p\%}, T, t_{s5\%}, t_{s2\%}, t_{s1\%}$, input $t_{sx\%}$, badge/aviso `RF-23`, alertas de inviabilidad de banda y `TimeResponseChart` con marcadores y bandas centradas en $y(\infty)$)
  - `src/features/modo-academico/respuesta-transitoria/components/InverseDesignPanel.tsx` (4 modalidades de `RF-24`, desarrollo paso a paso, sombreado del tramo de polos en `SPlaneChart` y botón "Aplicar al sistema activo")
  - `src/features/modo-academico/respuesta-transitoria/RespuestaTransitoriaModule.tsx` (integración en `StepViewContainer`)
  - Actualización de `src/features/nucleo-ui-navegacion/components/ModeWorkspaceShell.tsx` (integra `RespuestaTransitoriaModule`)
  - `tests/features/modo-academico/respuesta-transitoria.test.tsx`
- **Alcance incluido:**
  - `F-MA11-01` (`RF-21`, `RF-22`, `RF-23`, `CU-10`): Vista paso a paso de parámetros, métricas referidas a $y(\infty)$, bandas animadas y política de orden $> 2$.
  - `F-MA11-02` (`RF-24`, `CU-11`): Interfaz de Diseño Inverso con aplicación directa al estado global.
- **Explícitamente NO incluye:**
  - Encadenamiento integral estilo TP8 (`->` Módulo 12).
- **Casos de prueba derivados:**

| ID Caso | Funcionalidad / Req | Tipo | Escenario (Positivo / Negativo) | Resultado esperado |
| :--- | :--- | :--- | :--- | :--- |
| `TC-MA11-01` | `F-MA11-01` (`RF-21`, `RF-22`, `CT-09`, `CT-10`) | Integración | Positivo: cargar `TP5-Ej7` ($K=22$) y `TP8-Ej2` ($K=20$), modificar banda configurable $t_{sx\%}$ | Muestra ambos métodos, alerta de polos desplazados, alertas de inviabilidad de banda ($t_{s5\%}$ en `TP5-Ej7`; $S_{p\%}<1\%$ en `TP8-Ej2`), métricas y bandas sobre `TimeResponseChart` |
| `TC-MA11-02` | `F-MA11-01` (`RF-23`, `CU-10` FA-01/FA-02) | Integración | Positivo: ingresar orden 3 dominante ($-1\pm j, -10$) y luego no dominante ($-1\pm j, -2$) | En dominante etiqueta "Aproximación por Polos Dominantes"; en no dominante bloquea fórmulas cerradas de 2.º orden y muestra aviso teórico + medición numérica |
| `TC-MA11-03` | `F-MA11-02` (`RF-24`, `CT-10`, `CU-11`) | Integración | Positivo y negativo: en Diseño Inverso sobre `TP8-Ej2`, resolver $7\% \le S_p \le 9\%$ y pulsar "Aplicar al sistema activo"; luego ingresar $S_p = 120\%$ o $K_{\min} > K_{\max}$ | Calcula $36{,}33 \le K \le 41{,}23$ y actualiza `activeSystem.gainK` al aplicar; entradas inválidas muestran error claro sin modificar el store |

- **DoD del Módulo 11:**
  - DoD Base + verificación de alertas pedagógicas `SRS Sec. 2.3` y leyendas `SRS Sec. 2.2` en `1280×720` y `768×1024`.
  - **Verificación manual:**
    1. Cargar `TP5-Ej7` verificando alerta de polos desplazados e inviabilidad de $t_{s5\%}$.
    2. Cargar `TP8-Ej2`, comprobar métricas con $K=20$, abrir Diseño Inverso con $7\% \le S_p \le 9\%$, aplicar $K$ y verificar actualización inmediata de la curva.

---

### Módulo 12: `modo-integrador` *(Flujo continuo unificado estilo TP8 + exportación PDF/`.ctrlproj`)*
- **Rama:** `feature/modo-academico-modo-integrador`
- **Depende de:** Módulos 1 a 11 (todos los módulos académicos previos)
- **Archivos previstos (5 archivos: 4 en `src/` + 1 en `tests/`):**
  - `src/features/modo-academico/modo-integrador/components/IntegratorSummaryPrintHeader.tsx` (cabecera institucional, tabla resumen de resultados y estilos `@media print` limpios para PDF)
  - `src/features/modo-academico/modo-integrador/ModoIntegradorModule.tsx` (encadenamiento continuo en una sola vista: Bloques/Entrada $\to$ Radiografía $\to$ Routh + Desplazamiento $\to$ LGR 7 Reglas $\to$ Respuesta Transitoria + Diseño Inverso $\to$ Curva $y(t)$ y acciones de exportación PDF/`.ctrlproj`, sincronizado con `StepViewContainer` y `useControlStore`)
  - Actualización de `src/features/nucleo-ui-navegacion/components/ModeWorkspaceShell.tsx` (integra `ModoIntegradorModule` y remueve el placeholder `buildPreviewSteps` del Modo Académico)
  - Actualización de `src/styles/tokens.css` (si se requieren ajustes menores de salto de página `@media print` para el resumen integrador)
  - `tests/features/modo-academico/modo-integrador.test.tsx`
- **Alcance incluido:**
  - `F-MA12-01` (`RF-25`, `CU-12`, `CT-10`): Flujo unificado continuo sin cambiar de pantalla componiendo los motores y componentes ya probados (DRY).
  - `F-MA12-02` (`RF-25`, `RF-02`, `CU-12`): Exportación del desarrollo en PDF imprimible (`window.print()` con `@media print`) y `.ctrlproj`.
- **Explícitamente NO incluye:**
  - Módulos de `modo-simulacion-control` (`RF-26`..`RF-30`, feature siguiente).
  - Nueva lógica matemática duplicada (toda la matemática proviene de `src/core/math/`).
- **Casos de prueba derivados:**

| ID Caso | Funcionalidad / Req | Tipo | Escenario (Positivo / Negativo) | Resultado esperado |
| :--- | :--- | :--- | :--- | :--- |
| `TC-MA12-01` | `F-MA12-01` (`RF-25`, `CT-10`, `CU-12`) | Integración | Positivo: cargar `TP8-Ej2` en `modo-integrador`, recorrer las 6 etapas encadenadas y activar "Ver todo desarrollado" | Muestra Bloques/Entrada, Radiografía, Routh, LGR (ruptura $s=-4, K=14$), Transitoria ($K=20 \implies y(\infty)=2{,}73, t_c=1{,}06\text{ s}, S_{p\%}=0{,}59\%$), Diseño Inverso ($7\%..9\% \implies 36{,}33..41{,}23$) y $y(t)$ sin cambiar de módulo |
| `TC-MA12-02` | `F-MA12-02` (`RF-25`, `RF-02`, `CU-12`) | Integración | Positivo: exportar `.ctrlproj` e invocar "Imprimir resumen PDF" desde `modo-integrador` | Exporta JSON válido reimportable y dispara `window.print()` con la cabecera imprimible y resultados en el DOM |
| `TC-MA12-03` | `F-MA12-01` (`SUP-03`, `RF-31`) | Integración | Negativo: con sistema ingresado solo como $P(s)$ o $q(s)$, intentar acceder a `modo-integrador` | El módulo queda bloqueado conforme a `SUP-03` con aviso explicativo y botones de acceso a los módulos habilitados |

- **DoD del Módulo 12:**
  - DoD Base + verificación E2E en `vite preview` recorriendo `TP8-Ej2` completo en `1280×720` y `768×1024` (0 errores consola, 0 `.katex-error`, 0 peticiones externas, 0 violaciones CSP, 0 desbordamiento horizontal).
  - **Verificación manual:**
    1. Seleccionar `TP8-Ej2` desde el Header, abrir `Modo Integrador (TP8)`, activar "Ver todo desarrollado", comprobar todos los resultados de `CT-10`, previsualizar impresión PDF y exportar/reimportar `.ctrlproj`.

---

## 3. Riesgos, Dependencias Externas, Costos y Credenciales

### 3.1 Dependencias npm nuevas propuestas (requieren confirmación explícita — Reglas Globales Sección 11)

Conforme a `ADR-002` (`Aceptado`), se requieren únicamente **dos librerías de producción** (y un paquete de tipos de desarrollo), verificadas directamente contra el registro oficial de npm el `2026-12-29` (sin instalar todavía):

| Dependencia | Tipo | Versión verificada (`npm view`) | Licencia | Última actualización | Compatibilidad | Módulo de instalación | Justificación (`ADR` / `RF`) |
| :--- | :---: | :---: | :---: | :---: | :--- | :---: | :--- |
| `d3-scale` | Prod | `4.0.3` | `ISC` | `2026-11-03` | ESM puro, sin DOM imperativo | Módulo 1 | Escalas lineales y *ticks* precisos para `SPlaneChart` y `TimeResponseChart` (`ADR-002`, `RF-10`, `RF-11`, `RF-16`..`RF-22`) |
| `@types/d3-scale` | Dev | `4.0.9` | `MIT` | `2026-10-04` | TS `6.0.3` `strict` | Módulo 1 | Tipado estricto para `d3-scale` |
| `@xyflow/react` | Prod | `13.1.0` | `MIT` | `2026-12-10` | `peerDependencies`: `react >= 18`, `react-dom >= 18` (compatible con React `19.3.1`) | Módulo 3 | Editor nodal visual de diagramas de bloques y perturbaciones (`ADR-002`, `RF-06`, `RF-07`) |

> **Política de instalación:** Se solicita confirmación explícita de estas 3 dependencias junto con la aprobación del plan para evitar instalaciones sin autorizar y no dejar paquetes sin uso antes de su módulo (`d3-scale` + `@types/d3-scale` se instalan en Módulo 1; `@xyflow/react` en Módulo 3). En ambos casos se fijarán versiones exactas en `package.json`, se ejecutará `npm.cmd audit --audit-level=moderate` y se configurarán chunks dedicados (`d3-vendor`, `xyflow-vendor`) con carga lazy de `AlgebraBloquesModule` para preservar el límite $< 500\text{ kB}$ por chunk (`AUD-F1-05`) y cero llamadas externas bajo CSP (`AUD-F1-03`).

### 3.2 Riesgos técnicos y mitigaciones

1. **Precisión de raíces múltiples y polinomios mal condicionados en `float64` (`ADR-001`, `CT-07` `8c`, `CT-11`):**
   - *Riesgo:* Aberth-Ehrlich directo sobre $(s^2+1)^2(s^2+s+1)$ o $(s+3)^2$ pierde la mitad de dígitos de precisión y puede separar un polo doble en dos polos distintos, rompiendo la clasificación **inestable** de `CT-07` `8c` y el método analítico $A_{ir}$ de `CT-11`.
   - *Mitigación:* Ejecutar factorización *square-free* vía $\gcd(q, q')$ con tolerancia relativa calibrada **antes** de Aberth-Ehrlich, resolviendo únicamente factores libres de cuadrados y multiplicidades exactas, validado en `TC-MA01-01`, `TC-MA04-03` y `TC-MA06-03`.
2. **Aritmética simbólica en $K$ en la tabla de Routh (`RF-13`, `CT-04`, `CT-06`):**
   - *Riesgo:* Las filas intermedias de Routh con parámetro $K$ generan cocientes de polinomios en $K$ (no solo expresiones lineales `a + bK`).
   - *Mitigación:* Representar cada celda paramétrica en `src/core/math/routh/rationalInK.ts` como cociente de polinomios en $K$ (`num(K)/den(K)`), analizar cambios de signo sobre todos los intervalos determinados por raíces reales de numeradores/denominadores de la 1.ª columna, y diferenciar explícitamente el dominio analítico del físico ($K > 0$).
3. **Sistemas estáticos de orden 0 en `CT-12` y `CT-13` frente a `MIN_ORDER_NOT_MET` en `radiography.ts`:**
   - *Riesgo:* `CT-12` ($G_1=30, G_2=25, H=0{,}05$) y `CT-13` ($G=600, H=0{,}003$) son bloques puramente proporcionales (grado 0), mientras que `computeSystemRadiography` exige orden dinámico $1 \le n \le 8$ (`TC-02-06f`).
   - *Mitigación:* El motor de reducción de bloques (`Módulo 2`) y el diseño inverso de error nulo (`Módulo 10`) admiten orden $0$; la UI de `algebra-bloques` (`Módulo 3`) presenta el resultado exacto de la reducción canónica y muestra un aviso claro indicando que los módulos dinámicos en el plano $s$ requieren orden $\ge 1$, sin relajar las validaciones existentes en `radiography.ts`.
4. **Compatibilidad entre `CU-06` (EDO produce `P(s)`) y `SUP-03` (modo `P_closed_loop` marca `algebra-bloques` sin $G/H$):**
   - *Riesgo:* Al resolver una EDO en `algebra-bloques` y cargar `P(s)` en el store (`directInputMode: 'P_closed_loop'`), bloquear la pantalla inmediatamente ocultaría al estudiante los pasos de Laplace recién generados.
   - *Mitigación:* Mantener intacto `radiography.availableModules` (`TC-02-06d`, `TC-04-01`) y permitir en `ModeWorkspaceShell` / `AlgebraBloquesModule` visualizar el desarrollo de la EDO recién calculada (`inputOrigin === 'edo'`) y el acceso a "Nuevo diagrama / Nueva EDO" con aviso explícito de `SUP-03` para los módulos incompatibles (`lugar-raices`).
5. **Rendimiento en sliders (`RNF-01` $< 150\text{ ms}$) y tamaño de bundle con `@xyflow/react`:**
   - *Riesgo:* Recalcular el LGR completo o re-renderizar múltiples KaTeX al arrastrar el slider de $K$, o incluir `@xyflow/react` en el chunk inicial.
   - *Mitigación:* Precomputar las ramas del LGR una sola vez por sistema (memoizado sobre `openLoopGH`) y en el slider de $K$ solo evaluar raíces cerradas en `gainK` y muestreo de $y(t)$ (`< 10 ms`); aislar `@xyflow/react` en `AlgebraBloquesModule` con `React.lazy` + `xyflow-vendor` y validar que no dispare llamadas externas bajo `connect-src 'none'`.
6. **Diferencia entre material de cátedra y matemática exacta (`docs/SRS.md` Sección 7):**
   - *Riesgo:* Reproducir el error de diapositivas en `CT-07` `8c` (donde el material dice "estable" pese a polos dobles en $\pm j$).
   - *Mitigación:* Aplicar el resultado matemático verificado (**inestable**) con explicación pedagógica explícita en el cartel obligatorio de Caso 2 (`RF-14`, `TC-MA06-03`, `TC-MA07-01`).

### 3.3 Costos y credenciales
- **Costos:** \$0. Aplicación 100% frontend estática sin backend ni servicios pagos (`docs/SRS.md` Sección 1.4). CI y hosting estático en GitHub Actions / GitHub Pages sin costo adicional.
- **Credenciales necesarias:** Ninguna para la aplicación, los tests ni el CI. Cualquier variable local opcional de `.env.example` (`VITE_APP_ENV`, `VITE_APP_VERSION`, `VITE_BASE_PATH`) debe ser cargada por el usuario en `.env.local` (excluido por `.gitignore`); nunca se solicitarán ni almacenarán secretos en el repositorio.

---

## 4. Puerta de Aprobación (Etapa 3)

- **Estado:** **Cerrada** (`2026-12-29`) mediante aprobación explícita `APROBADO: plan modo-academico` y autorización expresa de las dependencias `d3-scale` (`4.0.3`), `@types/d3-scale` (`4.0.9`) y `@xyflow/react` (`13.1.0`).
