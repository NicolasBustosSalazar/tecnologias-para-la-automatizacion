# Plan de Implementación — Feature `nucleo-ui-navegacion`

- **Versión:** 1.0.0 *(aprobado: `APROBADO: plan nucleo-ui-navegacion` + `@fontsource/inter` confirmado)*
- **Fecha:** 2026-12-28
- **Estado:** Aprobado (`APROBADO: plan nucleo-ui-navegacion` — Etapa 3 cerrada; Etapa 4 en curso: Módulo 0)
- **Feature:** `nucleo-ui-navegacion` (arrancando por andamiaje Módulo 0 y **Landing Page** en Módulo 1)
- **Requisitos cubiertos:** `RF-01`, `RF-02`, `RF-03`, `RF-04`, `RF-05`, `RF-31`, `RNF-01`, `RNF-02`, `RNF-03`, `RNF-04`, `RNF-05`, `RNF-06`, `SEC-01`..`SEC-05`, `CU-01`..`CU-04`
- **Referencias normativas:** `docs/SRS.md` (`v1.0.0`), `docs/casos-de-uso/casos-de-uso-v1.md` (`v1.0.0`), `docs/adr/ADR-001-arquitectura-y-motor-matematico.md` (`Aceptado`), `docs/adr/ADR-002-graficos-animados-editor-bloques-ui.md` (`Aceptado`), `docs/diseno/modelo-de-datos-y-contratos-internos.md` (`v1.0.0`), `docs/diseno/seguridad-y-amenazas.md` (`v1.0.0`), `.agents/rules/proyecto.md`

---

## 1. Descomposición (`Feature > Módulo > Funcionalidad`) y Orden por Dependencias

La taxonomía oficial de `docs/SRS.md` Sección 1.2 organiza la feature `nucleo-ui-navegacion` en dos módulos de negocio (`shell-navegacion` y `radiografia-sistema`). Para cumplir con el tamaño revisable en una sesión (Reglas Globales Sección 9: $\le 10$ archivos de código fuente + tests por entrega; en Módulo 0 se suman los archivos de configuración base del toolchain) y arrancar por la Landing Page tras el Módulo 0 obligatorio, la implementación se divide en **6 entregas modulares** ordenadas por dependencias:

| Orden | Entrega / Submódulo | Módulo SRS (`1.2`) | Rama | Funcionalidades (ID y RF/RNF) | Depende de |
| :---: | :--- | :--- | :--- | :--- | :--- |
| 0 | `andamiaje-ci` | Transversal (Módulo 0) | `feature/nucleo-ui-navegacion-andamiaje-ci` | `F-00-01` (`ADR-001`, `ADR-002`, `RNF-03`, `SEC-02`), `F-00-02` (`RNF-05`, `RNF-06`, `SEC-01`, `SEC-05`) | Ninguna |
| 1 | `landing-shell` | `shell-navegacion` | `feature/nucleo-ui-navegacion-landing-shell` | `F-01-01` (`RF-01`, `RNF-03`, `RNF-04`), `F-01-02` (`RF-01`, `CU-01`), `F-01-03` (`RF-03`, `CU-04`) | Módulo 0 |
| 2 | `nucleo-matematico-base` | Transversal (`src/core/math/` para `RF-31`, `RF-04`) | `feature/nucleo-ui-navegacion-nucleo-matematico-base` | `F-02-01` (`ADR-001`, `RNF-02`, `RNF-06`), `F-02-02` (`RF-31`, `RNF-05`, `SEC-01`, `SEC-04`), `F-02-03` (`RF-04`, `SUP-03`) | Módulo 0 |
| 3 | `estado-catalogo-persistencia` | `shell-navegacion` | `feature/nucleo-ui-navegacion-estado-catalogo-persistencia` | `F-03-01` (`RF-02`, `CU-02`), `F-03-02` (`RF-02`, `SEC-03`, `SEC-04`) | Módulos 1 y 2 |
| 4 | `ingreso-directo-radiografia` | `shell-navegacion` + `radiografia-sistema` | `feature/nucleo-ui-navegacion-ingreso-directo-radiografia` | `F-04-01` (`RF-31`, `CU-03`, `SUP-03`), `F-04-02` (`RF-04`, `SRS Sec. 2.2`) | Módulos 2 y 3 |
| 5 | `ayuda-contextual-leyendas` | `shell-navegacion` | `feature/nucleo-ui-navegacion-ayuda-contextual-leyendas` | `F-05-01` (`RF-05`, `CU-04`, `SRS Sec. 7`), `F-05-02` (`RF-05`, `SRS Sec. 2.2`) | Módulos 1 y 3 |

> **Nota sobre inicialización de ramas Git (`main` sin commits):** El repositorio fue inicializado con `git init -b main` y aún no tiene commits. Al iniciar el Módulo 0 se trabajará sobre la rama `feature/nucleo-ui-navegacion-andamiaje-ci` (incluyendo la documentación vigente y el andamiaje); el merge a `main` ocurrirá únicamente tras CI en verde y aprobación explícita del Módulo 0 (`Reglas Globales` Sección 9).

---

## 2. Detalle por Módulo, Casos de Prueba y DoD

### Módulo 0: `andamiaje-ci`
- **Rama:** `feature/nucleo-ui-navegacion-andamiaje-ci`
- **Depende de:** Ninguna
- **Archivos previstos:**
  - *Configuración base (9 archivos):* `package.json`, `package-lock.json`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`, `vite.config.ts`, `eslint.config.js`, `index.html`, `.github/workflows/ci.yml`.
  - *Código fuente y tests (6 archivos: 4 en `src/` + 2 en `tests/`):* `src/main.tsx`, `src/App.tsx` (placeholder mínimo de arranque), `src/styles/tokens.css` (paleta semántica exacta de `SRS Sec. 2.2` + tokens MD3 + tipografía *Inter* servida localmente sin CDN externo), `src/components/math/KatexFormula.tsx` (envoltorio seguro con `trust: false`, `strict: "warn"` + utilidad `escapeLatexText` para texto libre del usuario — `SEC-02`), `tests/setup.ts`, `tests/smoke/katex-security.test.tsx`.
- **Alcance incluido:**
  - `F-00-01`: Inicialización Vite + React + TypeScript (`strict: true`), Tailwind CSS, instalación de `zustand` (para uso desde Módulo 1 sin repetir `npm install`), tokens cromáticos de cátedra (`SRS Sec. 2.2`), tipografía *Inter* empaquetada localmente (`RNF-03` + cero llamadas externas en runtime según `seguridad-y-amenazas.md` Sección 4) y componente base `KatexFormula` + `escapeLatexText` (`SEC-02`).
  - `F-00-02`: Scripts `dev`, `lint`, `typecheck`, `test`, `test:coverage`, `build`; reglas ESLint `no-eval` y `no-implied-eval` (`SEC-01`); Vitest + `@vitest/coverage-v8` configurado para medir cobertura en `src/core/math/` sin fallar mientras el directorio esté vacío en Módulo 0 (el umbral estricto 100% se activa en Módulo 2 al incorporar `src/core/math/`); workflow CI en GitHub Actions (`.github/workflows/ci.yml`) con lint, typecheck, test, build, `npm audit --audit-level=moderate` y escaneo de secretos con `gitleaks` (`SEC-05`).
- **Explícitamente NO incluye:**
  - Landing Page definitiva ni Header (`RF-01` -> Módulo 1).
  - Store `useControlStore.ts` ni catálogo de ejercicios (`RF-02` -> Módulos 1 y 3).
  - Parser matemático ni aritmética polinómica (`RF-31` -> Módulo 2).
  - Instalación de `@xyflow/react` ni `d3-scale` (diferidos a las features de `modo-academico` que los consumen).
- **Casos de prueba derivados:**

| ID Caso | Funcionalidad / Req | Tipo | Escenario (Positivo / Negativo) | Resultado esperado |
| :--- | :--- | :--- | :--- | :--- |
| `TC-00-01` | `F-00-01` (`ADR-002`, `RNF-03`) | Unitario | Positivo: renderizar fórmula válida `P(s) = \frac{G(s)}{1+G(s)H(s)}` con `KatexFormula` | Genera markup KaTeX válido sin errores |
| `TC-00-02` | `F-00-01` (`SEC-02`) | Unitario | Negativo: (a) pasar `\href{javascript:alert(1)}{x}` y `\htmlClass{x}{y}` a `KatexFormula`; (b) pasar texto libre con comandos LaTeX (`\url{http://x}`, `$a_{1}$`, `%#&`) a `escapeLatexText` | (a) Bloqueado por `trust: false` sin enlaces `javascript:` ni atributos HTML inyectados; (b) `escapeLatexText` escapa metacaracteres impidiendo inyección LaTeX |
| `TC-00-03` | `F-00-02` (`SEC-01`, `RNF-05`) | Integración (Lint) | Negativo: verificación de reglas ESLint `no-eval` y `no-implied-eval` activas | Reglas activas y `npm.cmd run lint` en verde |
| `TC-00-04` | `F-00-02` (`RNF-06`, `SEC-05`) | Integración (Build/CI) | Positivo: ejecutar `lint`, `typecheck`, `test`, `test:coverage`, `build` y `npm.cmd audit` | Todos los comandos terminan con código 0 y `.github/workflows/ci.yml` incluye lint, typecheck, test, build, audit y escaneo de secretos |

- **DoD del Módulo 0:**
  - DoD base de `docs/templates/dod-modulo.md` (Reglas Globales Sección 10).
  - Versiones exactas de dependencias fijadas en `package.json` y verificadas contra documentación oficial (`ADR-001`, `ADR-002`).
  - Cero peticiones de red externas en runtime (fuente *Inter* y CSS KaTeX servidos desde el bundle local, `seguridad-y-amenazas.md` Sección 4).
  - Tokens CSS reflejan exactamente la tabla de colores de `docs/SRS.md` Sección 2.2.
  - **Verificación manual:**
    1. Correr `npm.cmd run dev`, abrir la URL local y comprobar en DevTools (pestaña Network) cero llamadas a dominios externos, carga de *Inter* y renderizado limpio de una fórmula KaTeX.
    2. Correr `npm.cmd run lint`, `npm.cmd run typecheck`, `npm.cmd run test`, `npm.cmd run test:coverage` y `npm.cmd run build` confirmando salida en verde.

---

### Módulo 1: `landing-shell` *(Landing Page, Header persistente y StepView)*
- **Rama:** `feature/nucleo-ui-navegacion-landing-shell`
- **Depende de:** Módulo 0 (`andamiaje-ci`)
- **Archivos previstos (9 archivos: 7 en `src/` + 2 en `tests/`):**
  - `src/store/useControlStore.ts` (único store de Zustand conforme a `modelo-de-datos-y-contratos-internos.md` Sección 2; inicializado en este módulo con `ui: UIState` y acciones de navegación/pasos, listo para ser ampliado con `activeSystem` y `simulation` en el Módulo 3 sin crear stores paralelos)
  - `src/components/icons/AppIcons.tsx` (íconos SVG propios en React — `ADR-002`, sin librería externa)
  - `src/features/nucleo-ui-navegacion/components/LandingPage.tsx`
  - `src/features/nucleo-ui-navegacion/components/AppHeader.tsx`
  - `src/features/nucleo-ui-navegacion/components/ModeWorkspaceShell.tsx` (navegación lateral colapsable de los 6 módulos académicos y 2 de simulación en estado placeholder)
  - `src/components/layout/StepViewContainer.tsx` (`RF-03`: vista paso a paso vs. "Ver todo desarrollado")
  - `src/App.tsx` (enrutado de estado SPA sin recarga)
  - `tests/features/nucleo-ui-navegacion/landing-shell.test.tsx`, `tests/components/step-view-container.test.tsx`
- **Alcance incluido:**
  - `F-01-01` (`RF-01`, `RNF-03`, `RNF-04`): Landing Page institucional con título oficial **"Tecnologías para la Automatización (ex Teoría de Control)"**, dos tarjetas interactivas ("Modo Académico / Aprendizaje" y "Modo Aplicación / Simulación"), estética Material Design 3 y diseño responsivo para escritorio ($\ge 1280\times 720$) y tablet ($\ge 768\text{ px}$).
  - `F-01-02` (`RF-01`, `CU-01`): Header persistente con marca/acceso a Landing y selector segmentado de modo ("Modo Académico" / "Modo Simulación") que alterna sin recargar página conservando el módulo activo y el estado en `useControlStore`.
  - `F-01-03` (`RF-03`, `CU-04` parcial): Componente genérico `StepViewContainer` que muestra por defecto únicamente el paso activo, permite avanzar, retroceder y saltar a cualquier paso anterior, e incluye el botón superior "Ver todo desarrollado" reversible sin pérdida de estado.
- **Explícitamente NO incluye:**
  - Nombre editable de proyecto (`projectName`), catálogo precargado ni exportación `.ctrlproj`/SVG/PNG (`RF-02` -> Módulo 3).
  - Parser matemático ni ingreso directo (`RF-31` -> Módulos 2 y 4).
  - Panel de Radiografía del Sistema (`RF-04` -> Módulo 4).
  - Botón flotante y drawer de ayuda (`RF-05` -> Módulo 5).
- **Casos de prueba derivados:**

| ID Caso | Funcionalidad / Req | Tipo | Escenario (Positivo / Negativo) | Resultado esperado |
| :--- | :--- | :--- | :--- | :--- |
| `TC-01-01` | `F-01-01` (`RF-01`, `CU-01`) | Integración | Positivo: render inicial muestra título oficial exacto y 2 tarjetas; clic en "Modo Académico / Aprendizaje" | Navega al entorno académico sin recarga (`window.location` intacta) y muestra Header persistente |
| `TC-01-02` | `F-01-01` (`RF-01`, `CU-01`) | Integración | Positivo: clic en tarjeta "Modo Aplicación / Simulación" desde Landing | Navega al entorno de simulación con selector segmentado en "Modo Simulación" |
| `TC-01-03` | `F-01-02` (`RF-01`, `CU-01`) | Integración | Positivo: seleccionar módulo `lugar-raices`, conmutar a Simulación desde el Header y volver a Académico | Se preserva `activeModule`, `showAllSteps` y `displayDecimals` en `useControlStore` sin reseteo |
| `TC-01-04` | `F-01-03` (`RF-03`) | Unitario / Integración | Positivo: en `StepViewContainer`, avanzar al paso 2, retroceder al 1, activar "Ver todo desarrollado" y volver a paso a paso | Solo el paso activo está expandido por defecto; en vista completa se muestran todos en orden; al volver se mantiene el índice actual sin perder datos ingresados |
| `TC-01-05` | `F-01-03` (`RF-03`) | Unitario | Negativo: índice fuera de rango (`-1` o `>= steps.length`) o lista de pasos vacía | Deshabilita botones en extremos y renderiza estado vacío seguro sin excepción |

- **DoD del Módulo 1:**
  - DoD base de `docs/templates/dod-modulo.md`.
  - Cumple criterios de aceptación de `RF-01` y `RF-03`, y `RNF-03`/`RNF-04`.
  - Iconografía 100% SVG propios en React (`ADR-002`).
  - **Verificación manual:**
    1. Abrir la app en viewports $1280\times 720$ y $768\times 1024$: verificar legibilidad, contraste, título oficial exacto y ausencia de desbordamiento horizontal.
    2. Hacer clic en ambas tarjetas de la Landing y conmutar con el selector segmentado del Header comprobando continuidad visual y de estado.
    3. Probar la barra colapsable de módulos y `StepViewContainer` alternando paso a paso y "Ver todo desarrollado".

---

### Módulo 2: `nucleo-matematico-base` *(Tipos, polinomios, parser seguro y cálculo puro de Radiografía)*
- **Rama:** `feature/nucleo-ui-navegacion-nucleo-matematico-base`
- **Depende de:** Módulo 0 (`andamiaje-ci`)
- **Archivos previstos (11 archivos: 8 en `src/` + 3 en `tests/`):**
  - `src/core/math/types.ts` (tipos de `modelo-de-datos-y-contratos-internos.md` `v1.0.0`)
  - `src/core/math/polynomial/operations.ts` (aritmética `RealPolynomial` en `float64`: normalización, suma, resta, producto, división euclidiana, derivada, Horner)
  - `src/core/math/polynomial/parametric.ts` (aritmética `ParametricPolynomial`, `ParametricRationalFunction`, `evaluateParametricRational`)
  - `src/core/math/polynomial/latex.ts` (formateo LaTeX canónico con colores semánticos de `SRS Sec. 2.2`)
  - `src/core/math/parser/tokenizer.ts` (lista blanca cerrada de `SEC-01` por contexto algebraico)
  - `src/core/math/parser/parser.ts` (AST por descenso recursivo con cotas `SEC-04`: longitud $\le 256$, paréntesis $\le 16$)
  - `src/core/math/parser/toRational.ts` (conversión del AST a `RationalFunction`, `ParametricPolynomial` o `ParametricRationalFunction`: admite grado $0 \le n \le 8$ en polinomios individuales y constantes como $H=1$ o $H=1/3$, validando orden del sistema $1 \le n \le 8$ al componer $G(s)H(s)$, $P(s)$ o $q(s)$)
  - `src/core/math/radiography.ts` (cálculo determinista puro de `SystemRadiography` y mapa `availableModules` según `SUP-03` — requerido por `useControlStore` al hidratar presets y `.ctrlproj` en Módulo 3)
  - `tests/core/math/polynomial.test.ts`, `tests/core/math/parser.test.ts`, `tests/core/math/radiography.test.ts`
- **Alcance incluido:**
  - `F-02-01` (`ADR-001`, `RNF-02`, `RNF-06`): Núcleo puro sin dependencias de React ni DOM, precisión `float64` y umbral de cobertura del **100%** en `src/core/math/**` activado en `vitest` (`RNF-06`).
  - `F-02-02` (`RF-31`, `RNF-05`, `SEC-01`, `SEC-04`): Parser seguro sin `eval`/`Function` que soporta expresiones racionales de los 12 ejercicios del catálogo (`RF-02`), constantes de grado $0$ ($H=1$, $H=1/3$, $H_2=0{,}1$), expresiones factorizadas (`(s+3)(s+10)`, `(s+3)^2`), decimales con `.` y `,`, ganancia simbólica `K`/`3K`, ecuaciones características `q(s) = 0` (`=` permitido únicamente en contexto `q_characteristic`), y parámetros `a`, `K1`, `K2` únicamente cuando el contexto los habilita (`SEC-01`).
  - `F-02-03` (`RF-04`, `SUP-03`): Función pura `computeSystemRadiography` que deriva $G(s)H(s)$, $P(s)$ simbólico (`ParametricRationalFunction`) y evaluado en `gainK`, $q(s)$, $1+G(s)H(s)=0$ y `availableModules` para los 4 modos de entrada (`G_and_H`, `GH_open_loop`, `P_closed_loop`, `q_characteristic`).
- **Explícitamente NO incluye:**
  - Cálculo de raíces de polinomios (Aberth-Ehrlich / $\gcd$, diferido a `modo-academico`).
  - Parser de EDO (`RF-08` -> `algebra-bloques`).
  - Componentes visuales React.
- **Casos de prueba derivados:**

| ID Caso | Funcionalidad / Req | Tipo | Escenario (Positivo / Negativo) | Resultado esperado |
| :--- | :--- | :--- | :--- | :--- |
| `TC-02-01` | `F-02-01` (`RNF-02`, `AUD-02`) | Unitario | Positivo: operaciones con polinomios reales y paramétricos (`CT-01`: $K / ((1+K)s + 1 + 0{,}1K)$ y `CT-10`: $3K / (s^2+8s+2+K)$) evaluados en $K=20$ | Coeficientes exactos en `float64` con error relativo $\le 10^{-12}$ ($\ll 10^{-6}$) |
| `TC-02-02` | `F-02-02` (`RF-31`, `RF-02`) | Unitario | Positivo: parsear expresiones del catálogo incluyendo constantes de grado 0 (`H = 1`, `H = 1/3`, `0,1`), factorizadas (`15(s+2)/((s+3)(s+10))`, `9/(s+3)^2`), paramétricas (`3K/(s^2+8s+2)`) y `3s^4+s^3+5s^2+12s+1+15K=0` | Produce `RationalFunction` y `ParametricPolynomial` exactos sin rechazar $H$ constante |
| `TC-02-03` | `F-02-02` (`SEC-01`, `RNF-05`) | Unitario | Negativo: payloads maliciosos (`alert(1)`, `process.exit()`, `window`, `globalThis`, `__proto__`, `constructor`, `1;2`, `<script>`) | Rechazo inmediato en tokenizador con error tipado sin evaluar código |
| `TC-02-04` | `F-02-02` (`SEC-04`, `RF-31`) | Unitario | Negativo: orden de sistema $n=0$ (ej. $q(s)=5$) o $n=9$ (`s^9+1`), expresión de 257 caracteres, 17 paréntesis anidados, división por cero (`1/(s-s)`), exponente no entero (`s^1.5`) | Rechazo inmediato con mensaje claro indicando la restricción violada |
| `TC-02-05` | `F-02-02` (`SEC-01`, `AUD-05`) | Unitario | Negativo y positivo contextual: (a) `=` fuera de modo `q_characteristic` rechazado; (b) `a`, `K1`, `K2` rechazados en modo estándar y aceptados únicamente cuando la opción contextual los habilita | Cumple gramática léxica cerrada de `seguridad-y-amenazas.md` Sección 2 |
| `TC-02-06` | `F-02-03` (`RF-04`, `CT-10`, `SUP-03`) | Unitario | Positivo: `computeSystemRadiography` sobre `TP8-Ej2` ($K=20$), modo `c` (solo $P(s)$), modo `d` (solo $q(s)$) y benchmark de orden 6 | `TP8-Ej2` deriva $GH$, $P(s)$, $P_{20}(s)=60/(s^2+8s+22)$ y $q(s)$ exactos; modos `c`/`d` aplican `SUP-03`; cálculo orden 6 corre en $< 5\text{ ms}$ (`RNF-01`) |

- **DoD del Módulo 2:**
  - DoD base de `docs/templates/dod-modulo.md`.
  - **Cobertura estricta del 100%** (líneas, ramas, funciones y sentencias) en `src/core/math/**` exigida por Vitest (`RNF-06`).
  - Verificación estática de ausencia de `eval` / `Function` (`SEC-01`).
  - **Verificación manual:** Ejecutar `npm.cmd run test:coverage` y confirmar 100% en todos los archivos de `src/core/math/`.

---

### Módulo 3: `estado-catalogo-persistencia` *(Store completo, catálogo precargado, `.ctrlproj` y exportación)*
- **Rama:** `feature/nucleo-ui-navegacion-estado-catalogo-persistencia`
- **Depende de:** Módulos 1 (`landing-shell`) y 2 (`nucleo-matematico-base`)
- **Archivos previstos (11 archivos: 8 en `src/` + 3 en `tests/`):**
  - `src/store/useControlStore.ts` (amplía el store único creado en Módulo 1 con `activeSystem: ActiveSystemState` y `simulation: SimulationState`, recalculando `radiography` vía `computeSystemRadiography` en cada cambio/hidratación, más persistencia defensiva en `localStorage`)
  - `src/data/presetsCatalog.ts` (los 12 ejercicios obligatorios de `RF-02` verificados contra `CT-01`..`CT-11`; en `TP3-Ej8` incluye $G(s)=K/(s+1)$ y realimentación equivalente $H(s)=s+0{,}1$ —que reproduce `CT-01`— junto al `BlockDiagramState` inicial de $H_1=s, H_2=0{,}1$ para cuando se implemente `algebra-bloques`)
  - `src/core/persistence/ctrlprojSchema.ts` (serializador + validador estricto de `CtrlProjFileV1` conforme a `SEC-03` y `SEC-04`)
  - `src/core/persistence/storage.ts` (lectura/escritura segura en `localStorage` con recuperación limpia ante datos corruptos)
  - `src/core/export/chartExport.ts` (exportación SVG con estilos embebidos, rasterización PNG en `<canvas>` temporal y disparo de resumen imprimible PDF con reglas `@media print`)
  - `src/features/nucleo-ui-navegacion/components/PresetMenu.tsx`
  - `src/features/nucleo-ui-navegacion/components/ProjectIOControls.tsx` (incluye edición de `projectName` en el Header, botones exportar/importar `.ctrlproj`, descargar gráfico e imprimir resumen)
  - `src/features/nucleo-ui-navegacion/components/AppHeader.tsx` (integra `PresetMenu` y `ProjectIOControls`)
  - `tests/core/persistence/ctrlproj-schema.test.ts`, `tests/core/export/chart-export.test.ts`, `tests/features/nucleo-ui-navegacion/presets-and-io.test.tsx`
- **Alcance incluido:**
  - `F-03-01` (`RF-02`, `CU-02`): Catálogo precargado de los 12 ejercicios (`TP3-Ej5`, `TP3-Ej8`, `TP3-Ej9`, `TP4-Ej5`, `TP5-Ej7`, `TP6-Ej2a`, `TP6-Ej4`, `TP6-Ej6`, `TP6-Ej8a`, `TP6-Ej8c`, `TP7-Ej1b`, `TP8-Ej2`), edición de `projectName`, carga en `useControlStore` con recálculo inmediato de `radiography`, persistencia en `localStorage` y preservación al conmutar de modo.
  - `F-03-02` (`RF-02`, `CU-02`, `SEC-03`, `SEC-04`): Exportación/importación `.ctrlproj` (`CtrlProjFileV1` con `ui`, `project`, `simulation`) + utilidades de descarga SVG/PNG e impresión PDF.
- **Explícitamente NO incluye:**
  - Formulario de ingreso directo por teclado (`RF-31` -> Módulo 4).
  - Panel visual de Radiografía (`RF-04` -> Módulo 4).
  - Ayuda contextual (`RF-05` -> Módulo 5).
- **Casos de prueba derivados:**

| ID Caso | Funcionalidad / Req | Tipo | Escenario (Positivo / Negativo) | Resultado esperado |
| :--- | :--- | :--- | :--- | :--- |
| `TC-03-01` | `F-03-01` (`RF-02`, `CU-02`, `CT-01`..`CT-11`) | Unitario / Integración | Positivo: cargar cada uno de los 12 ejercicios del catálogo desde `PresetMenu` | Carga exacta de $G(s), H(s), P(s), q(s), K$ y entrada; `radiography` recalculada correctamente (incluyendo `TP3-Ej8` = `CT-01` y `TP6-*` solo Routh); persiste en `localStorage` y sobrevive cambio de modo |
| `TC-03-02` | `F-03-02` (`RF-02`, `CU-02`) | Unitario | Positivo: exportar estado activo (`TP8-Ej2` + `ui` + `simulation`) a `.ctrlproj` y reimportarlo en un store limpio | Restaura exactamente planta, parámetros, modo de UI y configuración de simulación, recalculando `radiography` |
| `TC-03-03` | `F-03-02` (`SEC-03`, `SEC-04`, `CU-02` FE-01) | Unitario | Negativo: importar JSON malformado, `schemaVersion` desconocida, claves `__proto__`/`constructor`/`prototype`, coeficientes `NaN`/`Infinity`, grado $n=9$, archivo $> 256\text{ KB}$, `blockDiagram.nodes > 50` o `edges > 100` | Rechaza la importación con error descriptivo y deja intacto el estado previo del store |
| `TC-03-04` | `F-03-01` (`SEC-03`) | Unitario | Negativo: `localStorage` manipulado externamente con JSON corrupto o malicioso | Se descarta con seguridad sin romper el arranque y vuelve al estado inicial limpio |
| `TC-03-05` | `F-03-02` (`RF-02`, `ADR-002`) | Unitario | Positivo y negativo: serializar un nodo `<svg>` válido a string/Blob SVG y manejar invocación sin `<svg>` activo | Produce XML SVG válido con `xmlns` y estilos embebidos; retorna error controlado sin lanzar excepción cuando no hay gráfico |

- **DoD del Módulo 3:**
  - DoD base de `docs/templates/dod-modulo.md`.
  - Los 12 ejercicios del catálogo `RF-02` presentes y verificados numéricamente.
  - Controles `SEC-03` y `SEC-04` cubiertos por tests negativos.
  - **Verificación manual:**
    1. Seleccionar `TP8-Ej2` desde el Header, editar el título del proyecto, cambiar de Modo Académico a Simulación y recargar la página (F5) verificando persistencia.
    2. Exportar `.ctrlproj`, cargar `TP6-Ej4`, reimportar el `.ctrlproj` y confirmar restauración exacta.
    3. Intentar importar un archivo corrupto comprobando mensaje de error claro sin perder el proyecto actual.

---

### Módulo 4: `ingreso-directo-radiografia` *(Panel de ingreso directo `RF-31` y Radiografía `RF-04`)*
- **Rama:** `feature/nucleo-ui-navegacion-ingreso-directo-radiografia`
- **Depende de:** Módulos 2 (`nucleo-matematico-base`) y 3 (`estado-catalogo-persistencia`)
- **Archivos previstos (5 archivos: 4 en `src/` + 1 en `tests/`):**
  - `src/components/math/SemanticTooltipFormula.tsx` (renderizado KaTeX con código de colores `SRS Sec. 2.2` y tooltips técnicos interactivos)
  - `src/features/nucleo-ui-navegacion/components/DirectInputPanel.tsx` (los 4 modos de `RF-31`: `G_and_H`, `GH_open_loop`, `P_closed_loop`, `q_characteristic`)
  - `src/features/nucleo-ui-navegacion/components/SystemRadiographyPanel.tsx` (panel fijo/colapsable con las 4 tarjetas nodales)
  - Actualización de `src/features/nucleo-ui-navegacion/components/ModeWorkspaceShell.tsx` (deshabilitación con aviso según `radiography.availableModules` y barra colapsable de `SystemRadiographyPanel` en los módulos correspondientes)
  - `tests/features/nucleo-ui-navegacion/direct-input-radiography.test.tsx`
- **Alcance incluido:**
  - `F-04-01` (`RF-31`, `CU-03`, `SUP-03`): Interfaz de ingreso directo en 4 modos con vista previa KaTeX, validación mediante parser seguro (`RNF-05`), actualización del store y deshabilitación informativa de módulos incompatibles.
  - `F-04-02` (`RF-04`, `SRS Sec. 2.2`, `RNF-01`): Componente transversal "Radiografía del Sistema" reactivo, colapsable en cabecera, con las 4 expresiones coloreadas y tooltips al pasar el cursor (mostrando únicamente las expresiones disponibles en modos `c` y `d`).
- **Explícitamente NO incluye:**
  - Editor gráfico de diagramas de bloques (`RF-06`) ni entrada por EDO (`RF-08`).
  - Panel de ayuda flotante (`RF-05` -> Módulo 5).
- **Casos de prueba derivados:**

| ID Caso | Funcionalidad / Req | Tipo | Escenario (Positivo / Negativo) | Resultado esperado |
| :--- | :--- | :--- | :--- | :--- |
| `TC-04-01` | `F-04-01` (`RF-31`, `CU-03` FA-01/FA-02, `SUP-03`) | Integración | Positivo: ingresar `G` y `H` (`TP8-Ej2`), luego solo $P(s)$ (modo `c`) y luego solo $q(s)$ (modo `d`) | Modo `a` habilita todos los módulos; modo `c` deshabilita `lugar-raices` con aviso; modo `d` habilita únicamente `estabilidad-routh` y la Radiografía muestra solo $q(s)$ |
| `TC-04-02` | `F-04-01` (`RF-31`, `CU-03` FE-01, `RNF-05`) | Integración | Negativo: ingresar sintaxis inválida (`s^^2`, `alert(1)`) o grado $> 8$ (`s^9+1`) | Bloquea carga, muestra motivo específico y conserva el sistema activo previo |
| `TC-04-03` | `F-04-02` (`RF-04`, `SRS Sec. 2.2`) | Integración | Positivo: modificar $K$ o $G(s)$, colapsar/expandir panel e inspeccionar tooltips técnicos sobre términos coloreados | Las 4 tarjetas reflejan inmediatamente el cambio y muestran nombres técnicos en tooltip sin mutar estado |

- **DoD del Módulo 4:**
  - DoD base de `docs/templates/dod-modulo.md`.
  - Cumple todos los criterios de `RF-04`, `RF-31` y `SUP-03`.
  - **Verificación manual:**
    1. Ingresar `G = 3K/(s^2+8s+2)` y `H = 1/3` en modo (a), comprobar las 4 expresiones coloreadas, los tooltips y la respuesta inmediata ($< 150\text{ ms}$, `RNF-01`) al cambiar $K$.
    2. Probar modo (c) (solo `P(s)`) y modo (d) (solo `q(s)`) verificando el bloqueo con aviso en los módulos incompatibles.
    3. Probar expresiones maliciosas y de grado 9 comprobando mensajes de error claros.

---

### Módulo 5: `ayuda-contextual-leyendas` *(Ayuda flotante `RF-05` y barra de leyenda `SRS 2.2`)*
- **Rama:** `feature/nucleo-ui-navegacion-ayuda-contextual-leyendas`
- **Depende de:** Módulos 1 (`landing-shell`) y 3 (`estado-catalogo-persistencia`)
- **Archivos previstos (8 archivos: 6 en `src/` + 2 en `tests/`):**
  - `src/data/helpContent.ts` (contenido cerrado de las 4 pestañas: Guía de pantalla actual, Formulario oficial de cátedra con definición corregida de `SRS Sec. 7` y nota explícita de `VACÍO-04` para entradas 12–13 de Laplace, Mapa conceptual de conexiones, Errores frecuentes y alertas `SRS Sec. 2.3`)
  - `src/features/nucleo-ui-navegacion/components/HelpDrawer.tsx` (botón flotante esquina inferior derecha + panel lateral de 4 pestañas)
  - `src/components/help/HelpTrigger.tsx` (ícono `?` SVG propio reutilizable con popover/enlace a tema del formulario)
  - `src/components/charts/ChartLegendBar.tsx` (barra fija con símbolos SVG de `SRS Sec. 2.2`: $\triangle$ rojo, $\circ$ naranja, $\times$ negro, celeste punteado, rojo punteado)
  - Integración de `HelpDrawer` en `src/App.tsx` y `src/features/nucleo-ui-navegacion/components/ModeWorkspaceShell.tsx`
  - `tests/features/nucleo-ui-navegacion/help-drawer.test.tsx`, `tests/components/chart-legend-bar.test.tsx`
- **Alcance incluido:**
  - `F-05-01` (`RF-05`, `CU-04`): Botón flotante persistente y drawer lateral con las 4 pestañas de contenido cerrado sin alterar el estado del cálculo activo al abrir/cerrar.
  - `F-05-02` (`RF-05`, `SRS Sec. 2.2`): `HelpTrigger` (`?`) y `ChartLegendBar` fija con los símbolos normalizados lista para uso transversal en gráficos.
- **Explícitamente NO incluye:**
  - Componentes de gráficos `SPlaneChart` y `TimeResponseChart` (se implementarán al iniciar `modo-academico`).
  - Completar entradas 12 y 13 de la tabla de Laplace mientras `VACÍO-04` permanezca abierto (se documenta nota explícita hasta recibir el material).
- **Casos de prueba derivados:**

| ID Caso | Funcionalidad / Req | Tipo | Escenario (Positivo / Negativo) | Resultado esperado |
| :--- | :--- | :--- | :--- | :--- |
| `TC-05-01` | `F-05-01` (`RF-05`, `CU-04`) | Integración | Positivo: abrir drawer desde botón flotante, recorrer las 4 pestañas y cerrar | El estado matemático activo (`G, H, P, K`) permanece idéntico |
| `TC-05-02` | `F-05-01` (`RF-05`, `SRS Sec. 7`) | Unitario | Positivo: verificar en el formulario la definición de respuesta transitoria y estacionaria | Confirma que la transitoria tiende a cero cuando $t \to \infty$ y la estacionaria permanece |
| `TC-05-03` | `F-05-02` (`RF-05`, `SRS Sec. 2.2`) | Unitario | Positivo: renderizar `ChartLegendBar` en modo plano $s$ y en modo temporal | Muestra todos los símbolos SVG oficiales ($\triangle$, $\circ$, $\times$, vectores, asíntotas / $y(t)$, $r(t)$, $y(\infty)$, bandas) |
| `TC-05-04` | `F-05-02` (`RF-05`) | Unitario | Negativo: `HelpTrigger` invocado con un `topicId` inexistente | Maneja fallback seguro sin lanzar excepción en render |

- **DoD del Módulo 5:**
  - DoD base de `docs/templates/dod-modulo.md`.
  - Cumple todos los criterios de aceptación de `RF-05`.
  - **Verificación manual:**
    1. Con `TP8-Ej2` cargado, abrir el botón flotante de ayuda, recorrer las 4 pestañas, pulsar un ícono `?` y cerrar; verificar que el sistema activo no cambia.
    2. Comprobar que el drawer no bloquea controles de forma irrecuperable en viewport tablet ($768\text{ px}$).

---

## 3. Riesgos, Dependencias Externas, Costos y Credenciales

### 3.1 Dependencias npm propuestas para instalar en Módulo 0 (requieren confirmación explícita — Reglas Globales Sección 11)

Todas las dependencias de esta feature se instalan en una única tanda controlada durante el **Módulo 0**, dejando los Módulos 1 a 5 sin nuevas instalaciones:

| Dependencia | Tipo | Justificación (`ADR` / `RF` / `SEC`) | Licencia | Mantenimiento |
| :--- | :---: | :--- | :---: | :--- |
| `react`, `react-dom` | Prod | Base SPA aprobada (`ADR-001`) | MIT | Activo (Meta) |
| `zustand` | Prod | Único store global `useControlStore` (`ADR-001`, `RF-02`, `modelo-de-datos` Sec. 2) | MIT | Activo (pmndrs) |
| `katex` (+ `@types/katex`) | Prod / Dev | Renderizado LaTeX rápido y seguro con `trust: false` (`ADR-002`, `SEC-02`) | MIT | Activo |
| `@fontsource/inter` *(confirmado — Opción A)* | Prod | Empaqueta la tipografía *Inter* localmente (`RNF-03`) evitando llamadas HTTP externas a Google Fonts (`seguridad-y-amenazas.md` Sec. 4). | OFL-1.1 / MIT | Activo |
| `tailwindcss`, `@tailwindcss/vite` | Dev | Estética Material Design 3 y responsividad $\ge 768\text{ px}$ (`ADR-002`, `RNF-03`, `RNF-04`) | MIT | Activo |
| `vite`, `@vitejs/plugin-react`, `typescript` | Dev | Build estático y tipado estricto (`ADR-001`) | MIT / Apache-2.0 | Activo |
| `eslint`, `@eslint/js`, `typescript-eslint`, `eslint-plugin-react-hooks` | Dev | Lint y reglas `no-eval` / `no-implied-eval` (`SEC-01`) | MIT | Activo |
| `vitest`, `@vitest/coverage-v8`, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event` | Dev | Suite unitaria/integración y cobertura 100% en `src/core/math/` (`RNF-06`) | MIT | Activo |

> **Nota sobre versiones, iconografía y librerías diferidas:**
> - Las versiones exactas se consultarán contra la documentación oficial y el registro npm al ejecutar el Módulo 0 (estado actual: **No verificado**).
> - Conforme a `ADR-002`, toda la iconografía de UI y simbología de cátedra se implementará con **SVG propios en React** (sin librería externa de íconos).
> - `@xyflow/react` y `d3-scale` no se instalan en esta feature; se diferirán a los módulos de `modo-academico` que los consuman.

### 3.2 Riesgos técnicos y mitigaciones
1. **Gramática de expresiones algebraicas con multiplicación implícita (`3K`, `15(s+2)`, `(s+3)(s+10)`) y constantes de grado 0 (`H=1`, `H=1/3`):** Un parser ingenuo falla con multiplicación implícita o rechaza bloques de ganancia constante. *Mitigación:* normalización léxica determinista y distinción explícita entre grado individual ($0 \le n \le 8$) y orden del sistema ($1 \le n \le 8$), cubiertos en `TC-02-02` y `TC-02-04`.
2. **Rendimiento de renderizado KaTeX (`RNF-01`):** Re-renderizar múltiples bloques LaTeX puede introducir latencia. *Mitigación:* memoizar `KatexFormula` por cadena LaTeX (`React.memo` + `useMemo`) y medir latencia de cálculo puro en `TC-02-06`.
3. **Política de scripts en PowerShell Windows (`AUD-09`):** `npm.ps1` está bloqueado localmente. *Mitigación:* todos los comandos locales usarán `npm.cmd`, mientras que GitHub Actions (Linux) ejecutará `npm ci` / `npm run ...`.
4. **Vacío no bloqueante (`VACÍO-04`):** Faltan entradas 12 y 13 de la tabla de Laplace para el formulario de `RF-05`. *Mitigación:* incluir entradas 1 a 11 verificadas en Módulo 5 con nota explícita hasta recibir las 2 faltantes.

### 3.3 Costos y credenciales
- **Costos:** \$0. Aplicación 100% frontend estática sin backend ni servicios pagos (`docs/SRS.md` Sección 1.4). CI sobre GitHub Actions.
- **Credenciales necesarias:** Ninguna para la aplicación ni para el CI base. Si definís variables locales opcionales de `.env.example` (`VITE_APP_ENV`, `VITE_APP_VERSION`, `VITE_BASE_PATH`), cargalas vos mismo en `.env.local` (excluido por `.gitignore`); nunca se solicitarán ni se guardarán secretos en el repositorio.
