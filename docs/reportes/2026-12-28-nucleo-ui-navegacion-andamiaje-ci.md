## Reporte de Pausa: `nucleo-ui-navegacion` / Módulo 0 (`andamiaje-ci`)

- **Fecha:** 2026-12-28
- **Requisitos cubiertos:** `ADR-001`, `ADR-002`, `RNF-03` (base visual + *Inter* local + tokens `SRS Sec. 2.2`), `RNF-05` / `SEC-01` (ESLint `no-eval`, `no-implied-eval`, `no-new-func`), `SEC-02` (`KatexFormula` con `trust: false` + `escapeLatexText`), `RNF-06` / `SEC-05` (Vitest + coverage + `npm audit` + CI GitHub Actions)
- **Rama:** `feature/nucleo-ui-navegacion-andamiaje-ci`
- **Qué se implementó:**
  - Andamiaje completo Vite `8.4.6` + React `19.3.1` + TypeScript `6.0.3` (`strict`, `noUncheckedIndexedAccess`) + Tailwind CSS `4.3.5` (`@tailwindcss/vite`) + `@fontsource/inter` `6.0.1` + KaTeX `0.19.4` + Zustand `5.1.1`, con todas las versiones fijadas exactamente en `package.json` y lockfile `package-lock.json`.
  - Tokens de diseño Material Design 3 y código de colores semántico oficial de cátedra (`docs/SRS.md` Sección 2.2) en `src/styles/tokens.css`, cargando tipografía *Inter* y CSS de KaTeX 100% desde el bundle local (cero CDN externos en runtime).
  - Componente seguro `KatexFormula` (`trust: false`, `strict: "warn"`, renderizado vía `katex.render` sin `dangerouslySetInnerHTML`) y función `escapeLatexText` para sanitizar texto libre del usuario (`SEC-02`).
  - Configuración de ESLint `10.17.0` (`no-eval`, `no-implied-eval`, `no-new-func`, `no-explicit-any`), Vitest `5.1.2` + `@vitest/coverage-v8` y suite TDD `tests/smoke/katex-security.test.tsx` (`TC-00-01`..`TC-00-03`).
  - Pipeline de CI en `.github/workflows/ci.yml` (`actions/checkout@v7`, `actions/setup-node@v7`, Node `24`, `lint`, `typecheck`, `test:coverage`, `build`, `npm audit --audit-level=moderate` y escaneo de historial completo con `gitleaks v8.30.1` verificado por SHA256).
  - Repositorio público creado en `https://github.com/NicolasBustosSalazar/tecnologias-para-la-automatizacion` con `origin` configurado y rama pusheada.
- **Archivos creados o modificados:**
  - Configuración/CI: `package.json`, `package-lock.json`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`, `vite.config.ts`, `eslint.config.js`, `index.html`, `.github/workflows/ci.yml`
  - Código fuente y tests: `src/main.tsx`, `src/App.tsx`, `src/styles/tokens.css`, `src/components/math/KatexFormula.tsx`, `tests/setup.ts`, `tests/smoke/katex-security.test.tsx`
  - Documentación actualizada: `docs/planes/2026-12-28-plan-nucleo-ui-navegacion.md` (`v1.0.0`), `docs/planes/README.md`, `docs/pruebas/matriz-trazabilidad.md`, `docs/STATUS.md`, `CHANGELOG.md`, `.agents/rules/proyecto.md`, `docs/reportes/2026-12-28-nucleo-ui-navegacion-andamiaje-ci.md`
- **Supuestos aplicados:**
  - Se fijó `typescript@6.0.3` (máxima versión compatible con `peerDependencies` `>=4.8.4 <6.1.0` de `typescript-eslint@8.77.0`, ya que `typescript@7.1.2` habría producido conflicto `ERESOLVE`).
  - Se utilizó `loadEnv` nativo de Vite en `vite.config.ts` para leer `VITE_BASE_PATH` sin agregar `@types/node` fuera del plan aprobado.
  - Se utilizó `katex.render` con `useRef` en lugar de `dangerouslySetInnerHTML` para cumplir de forma estricta `.agents/rules/proyecto.md` Sección 5.
  - En CI (`.github/workflows/ci.yml`) se configuró Node `24` (compatible con `engines` de `vitest@5.1.2` y `@vitejs/plugin-react@6.4.0`).
- **Cómo probarlo manualmente:**
  1. Ejecutar `npm.cmd run dev` y abrir la URL local reportada por Vite (por defecto `http://localhost:5173`).
  2. Verificar que se muestra el título oficial **Tecnologías para la Automatización (ex Teoría de Control)** con tipografía *Inter* y la fórmula coloreada $P(s) = Y(s)/R(s) = G(s)/(1+G(s)H(s))$ renderizada con KaTeX.
  3. Abrir DevTools -> pestaña Network, recargar la página y comprobar cero peticiones a dominios externos (sin Google Fonts ni CDN).
  4. Ejecutar localmente `npm.cmd run lint`, `npm.cmd run typecheck`, `npm.cmd run test:coverage` y `npm.cmd run build` confirmando código de salida `0`.
- **Evidencia de verificación:**

```text
=== LINT ===
> eslint .
EXIT: 0

=== LINT NEGATIVE (no-eval / no-new-func) ===
src/probe.ts
  1:1   error  `eval` can be harmful             no-eval
  1:12  error  The Function constructor is eval  no-new-func
✖ 2 problems (2 errors, 0 warnings)
NEGATIVE EXIT (expected 1): 1

=== TYPECHECK ===
> tsc -b --noEmit
EXIT: 0

=== TEST:COVERAGE ===
RUN v5.1.2
 ✓ tests/smoke/katex-security.test.tsx (5 tests) 106ms
 Test Files  1 passed (1)
      Tests  5 passed (5)
All files: 93.33% Stmts | 71.42% Branch | 100% Funcs | 92.85% Lines
EXIT: 0

=== BUILD ===
> tsc -b && vite build
✓ 23 modules transformed.
dist/index.html 0.51 kB | dist/assets/index-*.css 55.42 kB | dist/assets/index-*.js 481.20 kB
✓ built in 310ms
EXIT: 0

=== AUDIT ===
found 0 vulnerabilities
EXIT: 0

=== DIST CDN CHECK ===
External CDN hits: 0
Bundled Inter fonts: 32

=== DEV SERVER & BROWSER CHECK (http://localhost:5173) ===
VITE v8.4.6 ready in 372 ms | 22/22 peticiones locales 200 OK | 0 errores consola | 0 dominios externos | Inter + KaTeX verificados

=== GITHUB ACTIONS CI (Run #52305347260, commit 1949da5) ===
✓ Escaneo de secretos (SEC-05) in 5s (Gitleaks v8.30.1 SHA256 verificado, historial completo)
✓ Lint, Typecheck, Tests, Build y Audit in 22s (0 warnings, 0 errors)
URL: https://github.com/NicolasBustosSalazar/tecnologias-para-la-automatizacion/actions/runs/52305347260
```

- **No verificado:**
  - Revisión manual directa del usuario en su propio navegador y confirmación final de la puerta de aprobación del Módulo 0.
- **Riesgos o deuda técnica:**
  - Ningún riesgo crítico. Observación menor: `@fontsource/inter` empaqueta 32 archivos `.woff2` (incluyendo subsets cirílico/griego/vietnamita); si se busca reducir tamaño de `dist/assets/` en una etapa posterior, se puede restringir la importación a `@fontsource/inter/latin-400.css`..`latin-700.css`.
  - El umbral estricto del 100% de cobertura sobre `src/core/math/**` (`RNF-06`) se activará en `vite.config.ts` al crearse `src/core/math/` en el Módulo 2 (`nucleo-matematico-base`).
- **Próximo paso propuesto:** Tras tu verificación manual y aprobación explícita (**`APROBADO: andamiaje-ci`**), definir si integramos a `main` y comenzar exclusivamente con el **Módulo 1 (`landing-shell` — Landing Page, Header persistente y `StepViewContainer`)** en la rama `feature/nucleo-ui-navegacion-landing-shell`.
