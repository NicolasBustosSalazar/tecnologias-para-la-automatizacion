# Auditoría Integral de Feature — `nucleo-ui-navegacion` (Etapa 5 `/auditar-feature`)

- **Proyecto:** Plataforma Web Interactiva — Tecnologías para la Automatización (ex Teoría de Control)
- **Feature auditada:** `nucleo-ui-navegacion` (Módulos 0 a 5: `andamiaje-ci`, `landing-shell`, `nucleo-matematico-base`, `estado-catalogo-persistencia`, `ingreso-directo-radiografia`, `ayuda-contextual-leyendas`)
- **Fecha de auditoría:** 2026-12-29
- **Commit auditado inicial (`main`):** `605388a` (`docs(ayuda-contextual-leyendas): registrar aprobacion del Modulo 5 e integracion en main [RF-05]`)
- **Rama del reporte y remediación:** `chore/auditoria-nucleo-ui-navegacion` (aprobación explícita `APROBADO: remediación Opción B (AUD-F1-01..AUD-F1-08)`)
- **Referencias normativas:** `docs/SRS.md` (`v1.0.0`), `docs/casos-de-uso/casos-de-uso-v1.md` (`v1.0.0`), `docs/adr/ADR-001-arquitectura-y-motor-matematico.md` (`Aceptado`), `docs/adr/ADR-002-graficos-animados-editor-bloques-ui.md` (`Aceptado`), `docs/diseno/modelo-de-datos-y-contratos-internos.md` (`v1.0.0`), `docs/diseno/seguridad-y-amenazas.md` (`v1.0.0`), `docs/planes/2026-12-28-plan-nucleo-ui-navegacion.md` (`v1.0.0`), `docs/pruebas/matriz-trazabilidad.md`, `.agents/rules/proyecto.md`
- **Dictamen final:** **APROBADA E INTEGRADA EN `main` (`APROBADO: feature nucleo-ui-navegacion`)** — `0` Críticos, `0` Altos, `0` Medios abiertos, `0` Bajos abiertos (`AUD-F1-01`..`AUD-F1-08` remediados y verificados con `78/78` tests en `13` suites, `100%` por archivo en `src/core/math/**/*.ts`, build sin advertencia `> 500 kB`, E2E sobre `vite preview` y CI en verde).

---

## 1. Ejecución de Suite Completa y Verificaciones (Salida Real)

Todas las verificaciones locales se ejecutaron sobre `main` (`605388a`) en Windows/PowerShell con `npm.cmd` (`node v26.15.0`, `npm 11.21.3`), complementadas por el CI remoto en GitHub Actions y pruebas E2E sobre el build de producción (`vite preview`).

| Verificación | Comando / Entorno | Resultado | Evidencia clave |
| :--- | :--- | :---: | :--- |
| Lint estático y reglas `SEC-01` | `npm.cmd run lint` (`eslint .`) | **PASS (`0`)** | 0 errores, 0 warnings (`no-eval`, `no-implied-eval`, `no-new-func`, `@typescript-eslint/no-explicit-any`). |
| Typecheck estricto | `npm.cmd run typecheck` (`tsc -b --noEmit`) | **PASS (`0`)** | 0 errores en `tsconfig.app.json` y `tsconfig.node.json` (`strict: true`). |
| Suite unitaria e integración + cobertura | `npm.cmd run test:coverage` (`vitest run --coverage`) | **PASS (`0`)** | **12/12 archivos, 69/69 tests pasando** en `6.76 s`. Cobertura global: `89.88%` Stmts / `83.13%` Branch / `91.25%` Funcs / `89.78%` Lines. |
| Umbral `RNF-06` (`src/core/math/**`) | `vitest.config` (`perFile: true`, 100%) | **PASS (`0`)** | **8/8 archivos de `src/core/math/**/*.ts` al 100%** en líneas, ramas, funciones y sentencias. |
| Build de producción | `npm.cmd run build` (`tsc -b && vite build`) | **PASS (`0`)** | Compilación en `364 ms`; `dist/assets/index-ZEs7wptk.js` (`672.81 kB`, `195.93 kB` gzip) y `index-C6a_bL27.css` (`80.10 kB`, `16.88 kB` gzip). Advertencia de chunk > 500 kB (`AUD-F1-05`). |
| Auditoría de dependencias (`SEC-05`) | `npm.cmd audit --audit-level=moderate` | **PASS (`0`)** | `found 0 vulnerabilities`. |
| CI remoto y escaneo de secretos (`main`) | GitHub Actions (`605388a`) | **PASS** | `CI` (`#52637723141`: lint, typecheck, coverage, build, audit, Gitleaks `v8.30.1` historial completo) y `Deploy GitHub Pages` (`#52637723190`) en verde. |
| E2E flujos críticos (`CU-01`..`CU-04`) | Navegador real sobre `vite preview` (`http://127.0.0.1:4173/`) | **PASS** | 5/5 bloques verificados; `11/11` cargas locales en arranque (`37/37` acumuladas), `0` peticiones externas, `0` errores de consola, `0` `.katex-error`. |

### Detalle de cobertura relevante (`v8`, `vitest run --coverage`)

- `src/core/math/types.ts`, `radiography.ts`, `parser/{tokenizer,parser,toRational}.ts`, `polynomial/{operations,parametric,latex}.ts`: **100% / 100% / 100% / 100%**.
- `src/App.tsx`, `ChartLegendBar.tsx`, `AppIcons.tsx`, `StepViewContainer.tsx`, `helpContent.ts`, `AppHeader.tsx`, `LandingPage.tsx`: **100%**.
- Áreas fuera del motor matemático con cobertura menor al 80% en sentencias (no incumplen `RNF-06`, registradas por transparencia):
  - `src/core/export/chartExport.ts` (`70.12%` Stmts / `58.33%` Funcs): ramas de decodificación `Image.onload` y `canvas.toBlob` en PNG no ejecutables en `jsdom` sin backend gráfico nativo.
  - `src/features/nucleo-ui-navegacion/components/ProjectIOControls.tsx` (`75.30%` Stmts / `64.70%` Branch): ramas de error de lectura de archivo e invocación `handleExportPng` / `handlePrint` desde UI.
  - `src/core/persistence/storage.ts` (`78.78%` Stmts) y `ctrlprojSchema.ts` (`79.37%` Stmts): ramas defensivas de cuotas/excepciones de `localStorage` y errores puntuales por subcampo.
  - `src/store/useControlStore.ts` (`86.48%` Stmts / `45.00%` Branch): ramas alternativas de hidratación cuando `storage` está ausente o `simulation` es `undefined`.

---

## 2. Auditoría de la Matriz de Trazabilidad (`docs/pruebas/matriz-trazabilidad.md`)

Se contrastaron los 6 requisitos funcionales pertenecientes a `nucleo-ui-navegacion` (`RF-01`, `RF-02`, `RF-03`, `RF-04`, `RF-05`, `RF-31`), los 4 casos de uso (`CU-01`..`CU-04`), los 6 RNF (`RNF-01`..`RNF-06`) y los 5 controles de seguridad (`SEC-01`..`SEC-05`).

- **Requisitos funcionales de `nucleo-ui-navegacion` sin caso de prueba o sin test automatizado:** **0 (cero)**. Los 6/6 RF (`100%`) cuentan con casos derivados (`TC-00-01`..`TC-05-04`) y pruebas unitarias/integración activas en verde.
- **Requisitos funcionales de features futuras (`RF-06`..`RF-30`):** `25/31` sin test, correctamente marcados como `Sin test` y pendientes de planificar en `modo-academico` y `modo-simulacion-control`.

| ID | Casos en Plan / Matriz | Suites automatizadas verificadas | Estado en Matriz |
| :--- | :--- | :--- | :---: |
| `RF-01` | `TC-01-01`, `TC-01-02`, `TC-01-03` | `tests/features/nucleo-ui-navegacion/landing-shell.test.tsx` (3 tests) | Completo |
| `RF-02` | `TC-03-01`..`TC-03-05` | `tests/core/persistence/ctrlproj-schema.test.ts` (3), `tests/core/export/chart-export.test.ts` (3), `tests/features/nucleo-ui-navegacion/presets-and-io.test.tsx` (3) | Completo |
| `RF-03` | `TC-01-04`, `TC-01-05` | `tests/components/step-view-container.test.tsx` (2) | Completo |
| `RF-04` | `TC-02-06`, `TC-04-03` | `tests/core/math/radiography.test.ts` (7), `tests/features/nucleo-ui-navegacion/direct-input-radiography.test.tsx` (4) | Completo |
| `RF-05` | `TC-05-01`, `TC-05-02`, `TC-05-03`, `TC-05-04` | `tests/features/nucleo-ui-navegacion/help-drawer.test.tsx` (4), `tests/components/chart-legend-bar.test.tsx` (3) | Completo |
| `RF-31` | `TC-02-02`..`TC-02-05`, `TC-04-01`, `TC-04-02` | `tests/core/math/parser.test.ts` (24), `tests/features/nucleo-ui-navegacion/direct-input-radiography.test.tsx` (4) | Completo |
| `RNF-01`..`RNF-06`, `SEC-01`..`SEC-05` | `TC-00-01`..`TC-00-04` + transversales | `tests/smoke/katex-security.test.tsx` (5) + `tests/core/math/polynomial.test.ts` (8) + CI | Completo para la feature (`RNF-01`, `RNF-02`, `SEC-04` parciales a nivel sistema global hasta `modo-academico`/`modo-simulacion-control`) |

---

## 3. Contraste Requisito por Requisito contra `docs/SRS.md` (`v1.0.0`)

### 3.1 Requisitos Funcionales de `nucleo-ui-navegacion`

| ID | Requisito | Estado | Evidencia de cumplimiento y observaciones |
| :--- | :--- | :---: | :--- |
| `RF-01` | Landing Page y Selección de Modo (`CU-01`) | **Cumple** | Título oficial exacto `"Tecnologías para la Automatización (ex Teoría de Control)"`, 2 tarjetas interactivas, navegación SPA sin recarga y Header persistente con selector segmentado que conserva estado (`LandingPage.tsx`, `AppHeader.tsx`, `TC-01-01`..`TC-01-03`, E2E Bloques 1–2). |
| `RF-02` | Estado Global, Catálogo Precargado y Exportación (`CU-02`) | **Cumple** | Store único Zustand (`useControlStore.ts`), persistencia en `localStorage` verificada tras `reload()`, los 12 presets obligatorios exactos (`TP3-Ej5` a `TP8-Ej2` verificados contra `CT-01`..`CT-11`), ida/vuelta `.ctrlproj` (`CtrlProjFileV1`), serialización SVG con estilos `SRS Sec. 2.2`, utilidades PNG/PDF (`TC-03-01`..`TC-03-05`, E2E Bloque 2). *Nota no bloqueante:* la descarga SVG/PNG sobre un gráfico real se ejercitará extremo a extremo cuando `modo-academico` incorpore `SPlaneChart`/`TimeResponseChart`; `@media print` tiene margen de mejora (`AUD-F1-07`). |
| `RF-03` | Control Paso a Paso vs. Vista Completa (`CU-04`) | **Cumple** | `StepViewContainer.tsx` renderiza expandido solo el paso activo por defecto, soporta avance/retroceso/salto directo y alternancia reversible `"Ver todo desarrollado"` sin pérdida de estado ni excepciones en límites (`TC-01-04`, `TC-01-05`, E2E Bloque 4). |
| `RF-04` | Radiografía del Sistema (`CU-02`, `CU-03`) | **Cumple** | `SystemRadiographyPanel.tsx` fija al cierre de `algebra-bloques` (`collapsible={false}`) y colapsable en cabecera de los demás módulos (`collapsible={true}`), con las 4 expresiones nodales en colores semánticos `SRS Sec. 2.2`, reactividad inmediata ante `G(s)`, `H(s)` y `K`, y tooltips por hover y teclado (`SemanticTooltipFormula.tsx`, `TC-02-06`, `TC-04-03`, E2E Bloque 3). |
| `RF-05` | Ayuda Contextual, Leyendas Fijas y Manual (`CU-04`) | **Cumple** *(con `VACÍO-04` documentado)* | Botón flotante esquina inferior derecha y `HelpDrawer.tsx` de 4 pestañas cerradas sin mutar `activeSystem`/`simulation`; definición corregida de respuesta transitoria (tiende a 0) y estacionaria (permanece) según `SRS Sec. 7`; tabla de Laplace entradas 1–11 con nota explícita `VACÍO-04` para entradas 12–13 (conforme a `docs/SRS.md` Sec. 6.1 y plan aprobado `v1.0.0`); `HelpTrigger` (`?`) con fallback seguro y `ChartLegendBar` con símbolos SVG propios de `SRS Sec. 2.2` (`TC-05-01`..`TC-05-04`, E2E Bloque 4). |
| `RF-31` | Ingreso Directo de Expresiones Algebraicas (`CU-03`, `SUP-03`) | **Cumple** | `DirectInputPanel.tsx` con los 4 modos (`a` `G_and_H`, `b` `GH_open_loop`, `c` `P_closed_loop`, `d` `q_characteristic`), vista previa KaTeX, parser seguro sin `eval`/`Function`, rechazo de grado `> 8` y payloads maliciosos conservando estado previo, deshabilitación informativa de módulos incompatibles (`SUP-03`) y visualización solo de expresiones disponibles en Radiografía (`TC-02-02`..`TC-02-05`, `TC-04-01`, `TC-04-02`, E2E Bloque 3). |

### 3.2 Requisitos No Funcionales (`RNF-01`..`RNF-06`)

| ID | Criterio SRS | Alcance `nucleo-ui-navegacion` | Alcance sistema global | Evidencia |
| :--- | :--- | :---: | :---: | :--- |
| `RNF-01` | Recálculo y re-renderizado en sliders `< 150 ms` hasta orden 6 | **Cumple** | **Parcial** *(pendiente LGR/simulación)* | Cálculo puro orden 6 en `< 5 ms` (`TC-02-06g`); actualización UI de `K` en Radiografía `< 150 ms` (`TC-04-03`). |
| `RNF-02` | Precisión `float64`, tolerancia relativa `<= 1e-6`, redondeo solo en UI | **Cumple** | **Parcial** *(pendiente `CT-02`..`CT-13` en `modo-academico`)* | Error relativo `<= 1e-12` en `CT-01` y `CT-10` (`TC-02-01`); redondeo 2/3 decimales aislado en `formatLatexNumber`. |
| `RNF-03` | Estética MD3, *Inter* + *KaTeX*, alto contraste, leyendas visibles | **Cumple** | **Cumple** *(base establecida)* | `@fontsource/inter` y `katex` locales (`0` CDN), tokens `SRS Sec. 2.2`, `ChartLegendBar`, `0` `.katex-error`. |
| `RNF-04` | Responsividad escritorio `>= 1280x720` y tablet `>= 768 px` | **Cumple** *(con obs. UX `AUD-F1-08`)* | **Parcial** *(pendiente vistas gráficas futuras)* | `0` desbordamiento horizontal en `1280x720` y `768x1024`; paneles colapsables y drawer cerrable en E2E. |
| `RNF-05` | Parser seguro sin `eval`/`Function`; sin secretos en repositorio | **Cumple** | **Cumple** *(controles activos en CI)* | Escaneo estático `0` usos inseguros, ESLint `no-eval`/`no-implied-eval`/`no-new-func`, Gitleaks `v8.30.1` en verde. |
| `RNF-06` | Cobertura unitaria 100% en motor matemático ejecutada en CI | **Cumple** | **Cumple** *(umbral forzado en CI)* | `100%` por archivo (líneas, ramas, funciones, sentencias) en `8/8` archivos de `src/core/math/**/*.ts` exigido por `vite.config.ts`. |

---

## 4. Auditoría de Seguridad (OWASP Top 10, Secretos y Dependencias)

### 4.1 Checklist OWASP Top 10 (2021) y Controles `SEC-01`..`SEC-05`

| Categoría OWASP | Aplicabilidad MVP | Estado | Evidencia y observaciones |
| :--- | :---: | :---: | :--- |
| **A01 Broken Access Control** | No aplica (sin usuarios, roles ni backend — `SRS Sec. 1.4`) | **N/A** | Sin endpoints ni autorización de servidor. Las restricciones de dominio local (`SUP-03`) bloquean módulos incompatibles en UI y store. |
| **A02 Cryptographic Failures** | Parcial (solo transporte en publicación) | **Cumple** | No almacena ni transmite credenciales, claves ni datos personales. Despliegue estático en GitHub Pages sobre HTTPS. |
| **A03 Injection (Código / XSS / LaTeX)** | Alta (`SEC-01`, `SEC-02`) | **Cumple** | Escaneo estático sobre `src/` e `index.html`: **0** ocurrencias de `eval`, `new Function`, `Function(`, `setTimeout(string)`, `dangerouslySetInnerHTML`, `innerHTML`, `document.write`, `javascript:`. ESLint exige `no-eval`, `no-implied-eval`, `no-new-func`. Parser con lista blanca cerrada (`tokenizer.ts`, `TC-02-03`, `TC-02-05`). Todas las llamadas a `katex.render` (`KatexFormula.tsx:61`, `SemanticTooltipFormula.tsx:215`) fijan `trust: false` y `strict: 'warn'` (`TC-00-02`, `TC-04-03b`). Payload `<img src=x onerror=alert(1)>` en `projectName` verificado inerte en E2E tras recarga. |
| **A04 Insecure Design (DoS cliente / Prototype Pollution)** | Alta (`SEC-03`, `SEC-04`) | **Cumple** *(post-remediación)* | `ctrlprojSchema.ts` rechaza recursivamente `__proto__`, `constructor`, `prototype`, propiedades fuera de lista blanca, `NaN`/`Infinity`, grado `> 8`, `> 256 KB`, nodos `> 50`, aristas `> 100` y pasos RK4 `> 50 000` (`TC-03-03`, `TC-03-04`). Parser aplica longitud `<= 256`, paréntesis `<= 16`, grado `<= 8` (`TC-02-04`). **Remediado:** `AUD-F1-01` (`ProjectIOControls.tsx` valida `file.size > MAX_CTRLPROJ_BYTES` antes de `file.text()`) y `AUD-F1-02` (`computeSystemRadiography` valida finitud en `openLoopGH` y `q(s)` ante `gainK` extremo + `ErrorBoundary` global en `App.tsx`). |
| **A05 Security Misconfiguration (Cabeceras / Red externa)** | Media | **Cumple** *(post-remediación)* | `0` peticiones externas en runtime (verificado en `vite preview` y `dist/`). Validación en servidor y límites de tasa HTTP no aplican por arquitectura SPA estática (`ADR-001`). **Remediado (`AUD-F1-03`):** `index.html` declara `<meta name="referrer" content="no-referrer" />` y `vite.config.ts` inyecta `<meta http-equiv="Content-Security-Policy">` solo en `vite build` (`connect-src 'none'`, `object-src 'none'`, `script-src 'self'`, `img-src 'self' data: blob:`). |
| **A06 Vulnerable and Outdated Components** | Alta (`SEC-05`) | **Cumple** | `npm.cmd audit --audit-level=moderate` = **`0` vulnerabilidades**. Todas las versiones en `package.json` están fijadas exactamente sin rangos `^`/`~`, y CI usa `npm ci`. |
| **A07 Identification & Authentication Failures** | No aplica (`SRS Sec. 1.4`) | **N/A** | Sin login, sesiones ni tokens en el MVP. |
| **A08 Software & Data Integrity Failures** | Media (`SEC-03`, `SEC-05`) | **Cumple** *(post-remediación)* | `localStorage` corrupto se purga y recupera sin fallo (`TC-03-04`); Gitleaks `v8.30.1` en CI se verifica por checksum SHA-256 oficial; `ci.yml` limita `permissions: contents: read`. **Remediado (`AUD-F1-04`):** todas las GitHub Actions en `ci.yml` y `deploy-pages.yml` fijadas por commit SHA verificado con comentario de versión, y `ctrlprojSchema.ts` valida `blockDiagram.nodes[].data.expression` con `parseOpenLoopRational` (`SEC-01`) manteniendo compatibilidad con `TP3-Ej8`. |
| **A09 Security Logging & Monitoring Failures** | Baja (SPA local) | **Cumple** | `0` llamadas a `console.*` en `src/`; `0` errores o fugas de estado en consola durante el recorrido E2E. |
| **A10 Server-Side Request Forgery (SSRF)** | No aplica (`ADR-001`) | **N/A** | Sin servidor ni peticiones salientes (`0` usos de `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`). |

### 4.2 Verificación de Secretos en Repositorio e Historial (`SEC-05`)

- **`.gitignore`:** Excluye `.env`, `.env.*` (permitiendo únicamente `.env.example` con valores ficticios), `*.pem`, `*.key`, `*.p12`, `*.pfx` y `secrets.*`.
- **Auditoría de historial Git (`22` commits totales en `main`):**
  - Archivos sensibles rastreados históricamente: **`0`**.
  - Coincidencias de patrones de credenciales/llaves (`AKIA*`, `ghp_*`, `gho_*`, `github_pat_*`, `sk-*`, `AIza*`, bloques `PRIVATE KEY`) en `git log -p --all`: **`0`**.
  - Escaneo automático **Gitleaks `v8.30.1`** sobre historial completo (`fetch-depth: 0`) en GitHub Actions (`#52637723141`): **PASS**.

---

## 5. Auditoría de Datos Personales y Normativa (`.agents/rules/proyecto.md` Sec. 5)

| Dimensión | Evaluación verificada |
| :--- | :--- |
| **Qué se recolecta** | **Ningún dato personal.** No se solicitan ni registran nombres de usuario, correos, contraseñas, direcciones IP, identificadores de dispositivo, cookies ni analítica (`0` referencias a `document.cookie`, `fetch`, `sessionStorage`, `indexedDB`). |
| **Para qué y dónde se guarda** | Solo el estado técnico del ejercicio (`ui`, `project`, `simulation`) se persiste en el navegador del usuario bajo `localStorage["tpa-control-workbench-v1"]` (`src/core/persistence/storage.ts`) y en archivos `.ctrlproj` que el usuario descarga voluntariamente en su equipo (`RF-02`). |
| **Cómo se borra** | Mediante borrado de datos del sitio en el navegador (o vía `clearPersistedState()` / `resetAll()` en `useControlStore.ts`). Si los datos locales se corrompen, `loadPersistedState()` elimina automáticamente la clave. |
| **Cumplimiento normativo (Ley 25.326)** | **Cumple.** Conforme a `docs/SRS.md` Sección 1.4, `.agents/rules/proyecto.md` Sección 5 y `docs/diseno/seguridad-y-amenazas.md` Sección 4, el MVP `v1.0.0` no trata datos personales y no envía tráfico a terceros (`0` peticiones externas verificadas en `vite preview`). La cláusula de aplicabilidad de la Ley 25.326 queda vigente y documentada para fases futuras. |

---

## 6. Rendimiento, Manejo de Errores y Operación

- **Rendimiento (`RNF-01`):**
  - Motor matemático puro (orden 6, `TC-02-06g`): `< 5 ms` (meta `< 150 ms`).
  - Recálculo reactivo de Radiografía ante cambio de `K` (`TC-04-03`): `< 150 ms`.
  - Tamaño de artefactos de build: `dist/assets/index-ZEs7wptk.js` = `672.81 kB` (`195.93 kB` gzip) y `32` fuentes `.woff2` de `@fontsource/inter` (incluyendo subsets cirílico/griego/vietnamita), disparando advertencia de Vite `> 500 kB` (`AUD-F1-05`).
- **Manejo de errores:**
  - Los errores de usuario y de formato están tipados (`MathParserError`, `CtrlProjValidationError`, `ChartExportResult`) y presentan mensajes accionables en español (`role="alert"`) sin corromper el estado previo.
  - Falta un `ErrorBoundary` global en React (`src/App.tsx`) como red de contención ante fallos inesperados de render (`AUD-F1-02`).
- **Logs:** `0` invocaciones a `console.*` en `src/`, sin exposición de datos sensibles.
- **Respaldo y recuperación:** Sin base de datos remota (`ADR-001`); el mecanismo de respaldo y portabilidad de proyectos del usuario es la exportación/importación `.ctrlproj` validada (`RF-02`, `TC-03-02`).
- **Documentación operativa y estado:** `docs/operacion/README.md` documenta la estructura pendiente para Etapa 6 (`/release`), pero `README.md` raíz quedó desactualizado en el Módulo 1 (`AUD-F1-06`).

---

## 7. Hallazgos Consolidados por Severidad

> **Política Etapa 5 (`/auditar-feature`):** No se aplicó ninguna modificación al código de producto durante esta auditoría. Los hallazgos listados a continuación solo se corrigen con aprobación explícita del usuario.

### Severidad Crítica (0)
- Ninguno.

### Severidad Alta (0)
- Ninguno.

### Severidad Media (2)

| ID | Área / Req | Ubicación | Descripción e impacto | Recomendación |
| :--- | :--- | :--- | :--- | :--- |
| `AUD-F1-01` | Seguridad DoS cliente (`SEC-04`, `RF-02`) | `src/features/nucleo-ui-navegacion/components/ProjectIOControls.tsx:84-92` | `handleFileChange` llama `await file.text()` antes de validar `file.size <= MAX_CTRLPROJ_BYTES` (`256 KB`). Un archivo `.ctrlproj` de gran tamaño (ej. decenas o cientos de MB) se carga completo en RAM del navegador antes de que `parseCtrlProjJson` lo rechace. | Comprobar `if (file.size > MAX_CTRLPROJ_BYTES)` antes de `await file.text()`, retornando inmediatamente la alerta de tamaño máximo + test de regresión. |
| `AUD-F1-02` | Resiliencia / Manejo de errores (`SEC-03`, `RF-04`) | `src/core/math/radiography.ts:216-235`, `src/features/nucleo-ui-navegacion/components/SystemRadiographyPanel.tsx:134-145`, `src/App.tsx` | En modo `GH_open_loop`, `computeSystemRadiography` solo verifica `cleanFloat(input.gainK)` sin validar el producto `c * kMultiplier * gainK`. Si se importa un `.ctrlproj` con `gainK` extremo (ej. `1e308` y `kMultiplier: 3`), supera `parseCtrlProjJson` pero desborda a `Infinity` durante el render de `SystemRadiographyPanel`, lanzando `MathParserError` no capturado por falta de `ErrorBoundary` en `App.tsx`. | (1) Validar que la evaluación de `openLoopGH` en `gainK` produzca coeficientes finitos dentro de `computeSystemRadiography` (o `SystemRadiographyPanel`), y (2) agregar un `ErrorBoundary` en `src/App.tsx` con opción de recuperación segura + test de regresión. |

### Severidad Baja (6)

| ID | Área / Req | Ubicación | Descripción e impacto | Recomendación |
| :--- | :--- | :--- | :--- | :--- |
| `AUD-F1-03` | Seguridad OWASP A05 (Cabeceras / CSP) | `index.html:1-12` | Al publicarse como SPA estática en GitHub Pages sin cabeceras HTTP personalizables, `index.html` no declara `<meta name="referrer" content="no-referrer" />` ni política CSP en meta tag para reforzar `connect-src 'none'` / `object-src 'none'` en producción. | Añadir `<meta name="referrer" content="no-referrer" />` y evaluar inyección condicional de meta CSP solo en `vite build` (evitando interferir con HMR en `vite dev` y respetando estilos inline de KaTeX). |
| `AUD-F1-04` | Seguridad OWASP A08 (CI y validación futura) | `.github/workflows/ci.yml`, `.github/workflows/deploy-pages.yml`, `src/core/persistence/ctrlprojSchema.ts:492-499` | (a) Las GitHub Actions están fijadas por tag mayor (`@v7`, `@v6`, `@v5`) y no por commit SHA completo. (b) `blockDiagram.nodes[].data.expression` se valida actualmente solo por longitud (`<= 256`), sin pasar por el parser léxico (pendiente del módulo `algebra-bloques`). | (a) Opcionalmente fijar las Actions por commit SHA con comentario de versión. (b) Al implementar `algebra-bloques`, validar/escapar `data.expression` con `parseOpenLoopRational` / `escapeLatexText` (`SEC-01`/`SEC-02`). |
| `AUD-F1-05` | Rendimiento / Bundle (`RNF-01`) | `vite.config.ts`, `src/main.tsx:3-6` | El chunk JS principal pesa `672.81 kB` (`195.93 kB` gzip), generando advertencia de Vite (`> 500 kB`), y `@fontsource/inter` empaqueta 32 `.woff2` incluyendo subsets no latinos (cirílico, griego, vietnamita). | Planificar *code splitting* (`React.lazy` para `HelpDrawer` / `helpContent` + chunking de `katex`) y acotar `@fontsource/inter` a `latin-400..700.css` + `latin-ext-400..700.css` antes o al iniciar `modo-academico`. |
| `AUD-F1-06` | Documentación | `README.md:5-9` | La sección `"Estado actual del proyecto"` en `README.md` todavía indica `"Módulos 0 y 1 aprobados... Siguiente módulo: Módulo 2"`, quedando desfasada respecto a `docs/STATUS.md` (Módulos 0 a 5 integrados). | Actualizar `README.md` al cerrar la auditoría/release de `nucleo-ui-navegacion`. |
| `AUD-F1-07` | Operación / Impresión PDF (`RF-02`) | `src/styles/tokens.css:65-70`, `src/features/nucleo-ui-navegacion/components/AppHeader.tsx`, `ModeWorkspaceShell.tsx` | Solo `HelpDrawer.tsx` lleva `print:hidden`; al invocar `"Imprimir resumen (PDF)"`, el encabezado sticky y el sidebar de navegación también se imprimen. | Añadir `print:hidden` en `AppHeader`, el `<aside>` sidebar y controles de edición al refinar la vista imprimible (o en `modo-integrador` `RF-25`). |
| `AUD-F1-08` | UX / Responsividad (`RNF-04`, `RF-04`) | `ModeWorkspaceShell.tsx:206-282`, `AppHeader.tsx:88-111`, `HelpDrawer.tsx:135`, `SemanticTooltipFormula.tsx:220-244` | Observaciones detectadas en E2E: (a) en scroll intermedio en `1280x720`, el botón flotante `"Ayuda"` puede superponerse parcialmente con `"Paso siguiente"`; (b) en tablet `768x1024`, el sidebar de `256 px` inicia expandido y no es `sticky`, y `Decimales UI` se oculta bajo `< 1024 px`; (c) en fracciones KaTeX complejas, el hover puede requerir apuntar directo al símbolo coloreado sobre `.vlist`. | Evaluar ajustes menores de layout (`sticky` en sidebar, colapso inicial en `< 1024 px`, margen/posición del botón flotante o `pointer-events` en spans contenedores de fracciones) en la pasada de pulido aprobada o en `modo-academico`. |

---

## 8. Cierre de Remediación Opción B (`AUD-F1-01`..`AUD-F1-08`) y Evidencia Final

Con aprobación explícita del usuario (`APROBADO: remediación Opción B (AUD-F1-01..AUD-F1-08)`) se ejecutaron las correcciones sobre la rama `chore/auditoria-nucleo-ui-navegacion` con enfoque TDD, sin incorporar dependencias npm nuevas.

### 8.1 Estado de Cierre por Hallazgo

| ID | Severidad | Estado | Corrección aplicada y evidencia |
| :--- | :---: | :---: | :--- |
| `AUD-F1-01` | Medio | **Cerrado** | `ProjectIOControls.tsx` valida `file.size > MAX_CTRLPROJ_BYTES` (`256 KB`) antes de invocar `await file.text()`. Test de regresión en `tests/features/nucleo-ui-navegacion/presets-and-io.test.tsx` verifica `file.text` no invocado y alerta `256 KB` preservando el estado activo. |
| `AUD-F1-02` | Medio | **Cerrado** | `src/core/math/radiography.ts` incorpora `validateOpenLoopAtGain` (validando finitud de `coeff * kMultiplier * gainK` y `q(s)` en `G_and_H`, `GH_open_loop` y `q_characteristic`), manteniendo **100% de cobertura por archivo** en `src/core/math/**/*.ts` (`RNF-06`). Se incorporó `src/components/layout/ErrorBoundary.tsx` envolviendo `src/App.tsx` con recuperación segura (`onReset={resetAll}`). Tests de regresión en `tests/core/math/radiography.test.ts`, `tests/core/persistence/ctrlproj-schema.test.ts` y `tests/components/error-boundary.test.tsx`. |
| `AUD-F1-03` | Bajo | **Cerrado** | `index.html` declara `<meta name="referrer" content="no-referrer" />` y `vite.config.ts` inyecta `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob:; connect-src 'none'; object-src 'none'; base-uri 'self'; form-action 'self'" />` únicamente en `vite build` (`apply: 'build'`). Verificado en `dist/index.html` y en `vite preview` con `0` violaciones CSP (incluyendo lazy load de `HelpDrawerPanel` y descarga `blob:` de `.ctrlproj`). |
| `AUD-F1-04` | Bajo | **Cerrado** | (a) `.github/workflows/ci.yml` y `.github/workflows/deploy-pages.yml` fijan todas las Actions por commit SHA verificado contra GitHub (`checkout@3d3c42e...` `# v7.0.1`, `setup-node@8fccf15...` `# v7.2.0`, `configure-pages@45bfe01...` `# v6.0.0`, `upload-pages-artifact@184611a...` `# v5.0.1`, `deploy-pages@368f825...` `# v5.0.1`). (b) `ctrlprojSchema.ts` valida `blockDiagram.nodes[].data.expression` no vacío con `parseOpenLoopRational(..., { minOrder: 0, allowExtraParams, extraParams })`. Tests de regresión en `ctrlproj-schema.test.ts` confirman compatibilidad con `TP3-Ej8` (`K/(s+1)`, `s`, `0,1`), `extraParams` y rechazo de payloads (`alert(1)`, `<script>`, `s^9+1`, `1/0`, `s^^2`). |
| `AUD-F1-05` | Bajo | **Cerrado** | `src/main.tsx` importa solo los subsets `latin` y `latin-ext` (`400..700`) de `@fontsource/inter` (reduciendo de `32` a `8` archivos `.woff2` de Inter). `HelpDrawer.tsx` carga diferidamente `HelpDrawerPanel.tsx` + `src/data/helpContent.ts` con `React.lazy` (extrayendo `src/data/helpTopics.ts` liviano para `HelpTrigger`), y `vite.config.ts` configura `build.rolldownOptions.output.codeSplitting.groups` (`katex-vendor`, `react-vendor`). Chunks finales: `index` `149.31 kB` (`40.29 kB` gzip), `react-vendor` `217.54 kB`, `katex-vendor` `260.96 kB`, `HelpDrawerPanel` `51.99 kB` — **0 advertencias de chunk > 500 kB**. |
| `AUD-F1-06` | Bajo | **Cerrado** | `README.md` actualizado con el estado real de `nucleo-ui-navegacion` (Módulos 0 a 5 completos, Etapa 5 y versiones verificadas del stack y comandos). |
| `AUD-F1-07` | Bajo | **Cerrado** | `@media print` completado en `src/styles/tokens.css` (`print-color-adjust: exact`, `break-inside: avoid`) y `print:hidden` aplicado en `AppHeader`, sidebar `<aside>` + backdrop, `DirectInputPanel`, controles interactivos de `SystemRadiographyPanel`, barras de navegación de `StepViewContainer` y `HelpTrigger`, más cabecera imprimible (`hidden print:block`) con nombre de proyecto. Verificado en test de regresión `AUD-F1-07` en `landing-shell.test.tsx`. |
| `AUD-F1-08` | Bajo | **Cerrado** | (a) Margen derecho responsivo (`md:pr-28 lg:pr-32`) y ajuste compacto del botón flotante `Ayuda` eliminan el solapamiento sobre `Paso siguiente` en scroll intermedio (`39.97 px` de separación horizontal en `1280×720` y `23.98 px` en `768×1024`). (b) Sidebar `sticky` en escritorio (`lg:sticky lg:top-[6.5rem]`), colapsado por defecto en tablet `< 1024 px` con apertura en drawer superpuesto, cierre por backdrop/`Escape` y autocierre al elegir módulo (`useControlStore.ts` + `ModeWorkspaceShell.tsx`). (c) `Decimales UI` (`2`/`3`) visible y clicable en `768×1024` y `1280×720` en la barra secundaria del Header (`AppHeader.tsx`). (d) Hover en fracciones KaTeX reforzado en `SemanticTooltipFormula.tsx` + `tokens.css` (`pointer-events: none` en `.pstrut`/`.vlist-s`/`.strut`/`.frac-line` + fallback geométrico por `getBoundingClientRect`), verificado por test unitario y hover real en Chromium sobre numeradores y denominadores de `G(s)H(s)` y `P(s)`. |

### 8.2 Re-verificación Post-Remediación (Salida Real)

| Verificación | Comando / Entorno | Resultado | Evidencia real |
| :--- | :--- | :---: | :--- |
| Lint estático y reglas `SEC-01` | `npm.cmd run lint` | **PASS (`0`)** | 0 errores, 0 warnings; `0` llamadas a `console.*` en `src/`. |
| Typecheck estricto | `npm.cmd run typecheck` | **PASS (`0`)** | 0 errores en `tsconfig.app.json` y `tsconfig.node.json`. |
| Tests y cobertura (`RNF-06`) | `npm.cmd run test:coverage` | **PASS (`0`)** | **13/13 suites, 78/78 tests pasando** en `6.93 s`. Cobertura global: `89.84%` Stmts / `82.68%` Branch / `91.20%` Funcs / `89.66%` Lines. **8/8 archivos de `src/core/math/**/*.ts` al 100%** en líneas, ramas, funciones y sentencias. |
| Build de producción (`AUD-F1-05`) | `npm.cmd run build` | **PASS (`0`)** | Compilación en `322 ms`; **0 advertencias de chunk > 500 kB** (`index` `149.31 kB`, `react-vendor` `217.54 kB`, `katex-vendor` `260.96 kB`, `HelpDrawerPanel` `51.99 kB`; `8` fuentes `.woff2` de `@fontsource/inter`). |
| Auditoría de dependencias (`SEC-05`) | `npm.cmd audit --audit-level=moderate` | **PASS (`0`)** | `found 0 vulnerabilities`. |
| E2E visual `1280×720` y `768×1024` | Navegador real sobre `vite preview` (`http://127.0.0.1:4173/`) | **PASS** | `0` peticiones externas, `0` errores de consola/CSP, `0` `.katex-error`, `0` desbordamiento horizontal en ambos viewports, `<meta name="referrer">` y meta CSP confirmados, lazy load de `HelpDrawerPanel` y exportación `blob:` `.ctrlproj` sin violaciones CSP, `0` solapamiento `Paso siguiente` vs `Ayuda`, sidebar `sticky` expandido en `1280×720` y colapsado/overlay en `768×1024`, `Decimales UI` accesible en `768×1024` y tooltips de hover sobre numeradores/denominadores KaTeX verificados. |
| CI remoto en GitHub Actions | Rama `chore/auditoria-nucleo-ui-navegacion` (`5b9fc53` / `aae880c`) | **PASS** | Runs `#52643388424` y `#52643649442` en verde (`Lint, Typecheck, Tests, Build y Audit`: `success`; `Escaneo de secretos (SEC-05)` con Gitleaks `v8.30.1`: `success`; Actions fijadas por commit SHA verificadas). |

### 8.3 Puerta de Cierre (Etapa 5)

**Puerta cerrada (`2026-12-29`):** Aprobación explícita **`APROBADO: feature nucleo-ui-navegacion`** recibida del usuario tras verificar CI en verde y `0` hallazgos abiertos. Rama `chore/auditoria-nucleo-ui-navegacion` integrada en `main`.
