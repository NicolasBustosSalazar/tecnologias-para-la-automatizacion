# Reglas del Proyecto — Tecnologías para la Automatización (ex Teoría de Control)

Estas reglas complementan las Reglas Globales de Ingeniería de Software y nunca las contradicen.
**Estado:** Vigente (`APROBADO: requisitos` y `APROBADO: diseño` cerrados el 2026-12-27).

## 1. Identidad y denominación oficial
- **Nombre oficial en UI y documentación:** `Tecnologías para la Automatización (ex Teoría de Control)` (`docs/SRS.md` Sección 1.1).
- **Precedencia documental del proyecto:** `docs/SRS.md` prevalece sobre cualquier documento de Visión o apunte previo. Ante discrepancia entre diapositivas de cátedra y matemática exacta verificada, prevalece el resultado matemático correcto y la diferencia queda registrada en `docs/SRS.md` Sección 7.

## 2. Stack técnico (`Aceptado` — `ADR-001`, `ADR-002`)
> Estado: Aprobado mediante `APROBADO: diseño` (`2026-12-27`). Versiones base verificadas y fijadas en `package.json` durante el Módulo 0 (`2026-12-28`): React `19.3.1`, TypeScript `6.0.3`, Vite `8.4.6`, Tailwind CSS `4.3.5`, KaTeX `0.19.4`, `@fontsource/inter` `6.0.1`, Zustand `5.1.1`, ESLint `10.17.0`, Vitest `5.1.2`. Versiones de `@xyflow/react` y `d3-scale` permanecen **No verificadas** hasta las features de `modo-academico`.

- **Frontend:** React + TypeScript (modo `strict`) + Vite (SPA estática, sin backend productivo ni servicios pagos, `docs/SRS.md` Sección 1.4).
- **Motor matemático:** TypeScript puro en `src/core/math/`, sin dependencias de React ni DOM, precisión `IEEE-754` (`float64`, tolerancia relativa <= 1e-6 según `RNF-02`).
- **Gráficos y diagramas:** SVG reactivo en React + `d3-scale` + `@xyflow/react` (`ADR-002`).
- **Fórmulas matemáticas:** `KaTeX` con `trust: false` y `strict: "warn"` (`ADR-002`, `SEC-02`).
- **Estado y persistencia:** Zustand + `localStorage` + archivo `.ctrlproj` validado por esquema estricto (`RF-02`, `SEC-03`).
- **Estilos:** Tailwind CSS + tokens propios estilo Material Design 3 (`RNF-03`, `RNF-04`).
- **Tests:** Vitest (100% de cobertura unitaria en `src/core/math/`, `RNF-06`).

## 3. Idioma y convenciones de código (`Confirmado`)
- **Interfaz de usuario (UI), mensajes de error, alertas pedagógicas y documentación (`docs/`):** Español.
- **Identificadores de código (archivos, tipos, funciones, variables, tests):** Inglés técnico en código (`src/core/math/`, `Complex`, `RootLocusResult`, `evaluateRouth`), respetando `docs/diseno/modelo-de-datos-y-contratos-internos.md` y `ADR-001`/`ADR-002`. Nombres de features y módulos en la taxonomía y slugs en español según `docs/SRS.md` Sección 1.2 (`algebra-bloques`, `residuos-til`, `estabilidad-routh`, `lugar-raices`, `respuesta-transitoria`, `modo-integrador`, `estrategias-control`, `escenarios-fisicos`).
- **Formato de números en UI:** Redondeo a 2 o 3 decimales únicamente en la capa de presentación (`RNF-02`). Separador decimal consistente en español (coma en textos pedagógicos y fórmulas mostradas; entrada tolerante a `.` y `,` según `SEC-01`).

## 4. Convenciones obligatorias de cátedra (`docs/SRS.md` Sección 2)
- Lazo cerrado: $P(s) = Y(s)/R(s) = G(s)/(1 + G(s)H(s))$.
- Entrada escalón unitario: $1(t)$.
- Polos complejos: completado de cuadrados $[(s+\sigma)^2 + \omega^2]$ y pares $(-\sigma; \pm j\omega)$.
- Métricas temporales referidas a $y(\infty) = P(0)$, nunca asumiendo $y(\infty) = 1$: $t_r = t_c/2$, $t_{s5\%}=3T$, $t_{s2\%}=4T$, $t_{s1\%}=4{,}6T$.
- Código de colores y símbolos semánticos estrictos de `docs/SRS.md` Sección 2.2 (polo triángulo rojo, cero círculo naranja, entrada cruz negra, vectores celestes punteados, asíntotas rojas punteadas).
- Cartel obligatorio para Caso Especial 2 de Routh (`RF-14`) y alertas pedagógicas obligatorias de Sección 2.3.

## 5. Seguridad y normativa aplicable
- **Seguridad frontend (`RNF-05`, `docs/diseno/seguridad-y-amenazas.md`):**
  - Prohibido `eval`, `new Function`, `setTimeout(string)` y `dangerouslySetInnerHTML` sin saneamiento.
  - Parser léxico/sintáctico propio con lista blanca de tokens y límites duros (longitud <= 256, profundidad <= 16, grado n <= 8).
  - `KaTeX` siempre con `trust: false`.
  - Validación estricta de `.ctrlproj` y `localStorage` (<= 256 KB, rechazo de `__proto__`, `constructor`, `prototype`, `NaN`, `Infinity`).
  - Integrador RK4 con cota máxima de 50 000 pasos por ejecución.
- **Datos personales y normativa:** El MVP (`v1.0.0`) no recolecta datos personales, no tiene cuentas ni backend ni telemetría (`docs/SRS.md` Sección 1.4). Si una fase futura incorporara datos de usuarios en Argentina, aplicará la Ley 25.326 de Protección de Datos Personales.

## 6. Comandos de verificación y toolchain Windows (`AUD-09`)
- **Política de entorno Windows / PowerShell:** En esta estación de trabajo PowerShell bloquea `npm.ps1` por `ExecutionPolicy`. Todos los comandos locales y scripts documentados para Windows/PowerShell deben invocar explícitamente **`npm.cmd`** (verificado `npm 11.21.3` sobre `node v26.15.0`). En CI (GitHub Actions / Linux) se utiliza `npm`.

Comandos operativos (verificados en Módulo 0):
- **Dev:** `npm.cmd run dev`
- **Lint:** `npm.cmd run lint`
- **Typecheck:** `npm.cmd run typecheck`
- **Tests:** `npm.cmd run test`
- **Cobertura:** `npm.cmd run test:coverage`
- **Build:** `npm.cmd run build`
- **Auditoría de dependencias:** `npm.cmd audit --audit-level=moderate`

## 7. Repositorio Git, remoto y CI (`Confirmado`)
- **Repositorio Git:** Inicializado en rama principal `main` (`git init -b main`, `AUD-01` resuelto).
- **Proveedor remoto y CI:** **GitHub** con **GitHub Actions** en cada `push` y `PR` (lint, typecheck, tests, build, `npm audit` y escaneo de secretos — a configurar en el Módulo 0).
- **Ramas:** `main` siempre desplegable; nunca se commitea directo en `main`. Trabajo en ramas cortas `feature/<feature>-<modulo>`, `fix/<desc>`, `chore/<desc>`, `hotfix/<desc>`.
