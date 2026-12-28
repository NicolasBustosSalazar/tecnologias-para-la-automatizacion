## Reporte de Pausa: `nucleo-ui-navegacion` / Módulo 1 (`landing-shell`)

- **Fecha:** 2026-12-28
- **Requisitos cubiertos:** `RF-01` (Landing Page y Header persistente con selector segmentado), `RF-03` (`StepViewContainer` paso a paso vs. "Ver todo desarrollado"), `RNF-03` (estética Material Design 3, *Inter* + *KaTeX*, alto contraste), `RNF-04` (responsividad escritorio y tablet $\ge 768\text{ px}$), `CU-01`, `CU-04` (parcial), `ADR-001`, `ADR-002` (SVG propios sin librerías de íconos)
- **Rama:** `feature/nucleo-ui-navegacion-landing-shell`
- **Qué se implementó:**
  - `src/store/useControlStore.ts`: único store Zustand del proyecto (`modelo-de-datos-y-contratos-internos.md` Sección 2) inicializado con `UIState` (`mode`, `activeModule`, `activeSimulationModule`, `showAllSteps`, `helpDrawerOpen`, `displayDecimals`, `sidebarCollapsed`) y listo para ampliarse en Módulo 3.
  - `src/components/icons/AppIcons.tsx`: iconografía 100% SVG propios en React (`ADR-002`), incluyendo el ícono de plano $s$ con polo triángulo rojo y cero círculo naranja (`SRS Sec. 2.2`) y curva de respuesta amortiguada.
  - `src/features/nucleo-ui-navegacion/components/LandingPage.tsx`: pantalla de inicio institucional con título oficial **"Tecnologías para la Automatización (ex Teoría de Control)"**, fórmula KaTeX de lazo cerrado, leyenda semántica y dos tarjetas interactivas ("Modo Académico / Aprendizaje" y "Modo Aplicación / Simulación").
  - `src/features/nucleo-ui-navegacion/components/AppHeader.tsx`: barra superior persistente con colapso de panel lateral, botón de regreso a Landing, selector segmentado de modo sin recarga y selector de decimales UI (`2` / `3`).
  - `src/features/nucleo-ui-navegacion/components/ModeWorkspaceShell.tsx`: navegación lateral colapsable de los 6 módulos académicos y 2 módulos de simulación de `SRS Sec. 1.2` con integración de `StepViewContainer` en Modo Académico.
  - `src/components/layout/StepViewContainer.tsx`: componente reutilizable paso a paso con barra de saltos directos, botones anterior/siguiente acotados en extremos, estado defensivo ante listas vacías o índices fuera de rango y alternancia reversible "Ver todo desarrollado".
  - `src/App.tsx`: enrutado SPA limpio por `ui.mode`.
  - Suites TDD `tests/features/nucleo-ui-navegacion/landing-shell.test.tsx` (`TC-01-01`..`TC-01-03`) y `tests/components/step-view-container.test.tsx` (`TC-01-04`..`TC-01-05`).
- **Archivos creados o modificados:**
  - Código fuente (7): `src/store/useControlStore.ts`, `src/components/icons/AppIcons.tsx`, `src/components/layout/StepViewContainer.tsx`, `src/features/nucleo-ui-navegacion/components/LandingPage.tsx`, `src/features/nucleo-ui-navegacion/components/AppHeader.tsx`, `src/features/nucleo-ui-navegacion/components/ModeWorkspaceShell.tsx`, `src/App.tsx`
  - Tests (2): `tests/features/nucleo-ui-navegacion/landing-shell.test.tsx`, `tests/components/step-view-container.test.tsx`
  - Documentación (4): `docs/pruebas/matriz-trazabilidad.md`, `CHANGELOG.md`, `docs/STATUS.md`, `docs/reportes/2026-12-28-nucleo-ui-navegacion-landing-shell.md`
- **Supuestos aplicados:**
  - Se agregó `activeSimulationModule` y `sidebarCollapsed` al slice `UIState` de `useControlStore` para preservar también el módulo activo en Modo Simulación y el estado colapsable de la barra lateral en tablets (`RNF-04`).
  - Se usó `<div>` (en lugar de `<header>` interno) dentro de las tarjetas de `StepViewContainer` y `<section>` en `ModeWorkspaceShell` para conservar estrictamente un único landmark `role="banner"` (`AppHeader`) en la página.
- **Cómo probarlo manualmente:**
  1. Abrir `http://localhost:5173/` (servidor Vite activo; o correr `npm.cmd run dev`).
  2. Verificar la Landing Page en escritorio ($\ge 1280\times 720$) y tablet ($768\times 1024$): título oficial exacto, fórmula KaTeX, dos tarjetas y ausencia de scroll horizontal.
  3. Hacer clic en "Modo Académico / Aprendizaje", seleccionar "04 Lugar de las Raíces", pulsar "Ver todo desarrollado", cambiar a "Modo Simulación" desde el Header y volver a "Modo Académico" verificando que se conserva "Lugar de las Raíces" y "Vista completa".
  4. Probar el botón de colapsar la barra lateral en el Header y volver a la Landing haciendo clic en la marca institucional.
- **Evidencia de verificación:**

```text
npm.cmd run lint                 -> eslint . -> EXIT: 0
npm.cmd run typecheck            -> tsc -b --noEmit -> EXIT: 0
npm.cmd run test:coverage        -> 3 files, 10 passed (10) en 2.22s | 92.18% Stmts (100% en App, AppIcons, StepViewContainer, AppHeader, LandingPage) -> EXIT: 0
npm.cmd run build                -> tsc -b && vite build -> ✓ built in 327ms -> EXIT: 0
npm.cmd audit --audit-level=mod  -> found 0 vulnerabilities -> EXIT: 0
Verificación navegador (localhost:5173):
  - Landing Page + Modo Académico + Modo Simulación + Tablet 768×1024
  - 0 errores de consola | 50/50 peticiones locales (0 CDN externos) | 0 desbordamiento horizontal
GitHub Actions CI (Run #52314557495, commit e52acab):
  - Lint, Typecheck, Tests, Build y Audit: PASS (23s)
  - Escaneo de secretos (SEC-05, Gitleaks v8.30.1 SHA256): PASS (6s)
  - URL: https://github.com/NicolasBustosSalazar/tecnologias-para-la-automatizacion/actions/runs/52314557495
```

- **Estado de cierre:** **Aprobado (`APROBADO: landing-shell`) e integrado en `main` el `2026-12-28`.**
- **No verificado:**
  - Ninguno pendiente del alcance del Módulo 1.
- **Riesgos o deuda técnica:**
  - `vite build` emitió un aviso informativo porque el chunk principal superó por `6.9 kB` el umbral por defecto de `500 kB` (`506.93 kB`, `152.19 kB` gzip) debido a `katex` + `react` empaquetados juntos. Se recomienda configurar *code splitting* (`manualChunks` / `import()` por módulo) en un módulo posterior sin salir del alcance del Módulo 1.
- **Próximo paso propuesto:** Tras tu revisión manual, CI en verde y aprobación explícita (**`APROBADO: landing-shell`**), integrar a `main` y, cuando lo indiques, iniciar el **Módulo 2 (`nucleo-matematico-base` — tipos, polinomios, parser seguro y cálculo puro de Radiografía con 100% cobertura en `src/core/math/`)**.
