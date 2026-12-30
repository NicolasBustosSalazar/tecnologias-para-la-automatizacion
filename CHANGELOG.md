# Changelog

Todos los cambios notables de este proyecto se documentan en este archivo.

El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y este proyecto adhiere a [Semantic Versioning](https://semver.org/lang/es/).

## [Unreleased]

### Added
- Feature `modo-academico` — Plan aprobado `docs/planes/2026-12-29-plan-modo-academico.md` (`v1.0.0`, `RF-06`..`RF-25`, 12 entregas modulares).
- Feature `modo-academico` — Módulo 1 (`raices-y-graficos-base`, rama `feature/modo-academico-raices-y-graficos-base`):
  - Dependencias autorizadas fijadas en `package.json`: `d3-scale@4.0.3` (ISC) y `@types/d3-scale@4.0.9` (MIT), con chunk `d3-vendor` configurado en `vite.config.ts` (`ADR-002`, `AUD-F1-05`).
  - Extensión de contratos de dominio de `modo-academico` en `src/core/math/types.ts` conforme a `docs/diseno/modelo-de-datos-y-contratos-internos.md` (`v1.0.0`, Secciones 4.1–4.5).
  - Solver polinómico puro en `src/core/math/polynomial/roots.ts` (`ADR-001`, `RNF-02`, `RNF-06`, 100% cobertura `perFile`): aritmética compleja y ángulo en $[0^\circ, 360^\circ)$, $\gcd$ mónico con tolerancia relativa calibrada (`1e-11`), descomposición libre de cuadrados (Yun) para detección exacta de multiplicidades (`CT-11` $(s+3)^2$, `CT-07` `8c` polos dobles en $\pm j$), fórmulas cerradas para grados 1–2, algoritmo de Aberth-Ehrlich para grados 3–8 y factorización con completado de cuadrados $[(s+\sigma)^2+\omega^2]$ y pares $(-\sigma;\pm j\omega)$ (`RF-09`).
  - Transformaciones y evaluación compleja en `src/core/math/polynomial/transform.ts` (`RF-10`, `RF-15`, `RF-18`, `RF-19`, `CT-05`, 100% cobertura `perFile`): sustitución binomial exacta $s = r - \sigma$, evaluación de funciones racionales y de lazo abierto en plano complejo, y geometría vectorial en $[0^\circ, 360^\circ)$.
  - Componentes gráficos SVG reutilizables `SPlaneChart` (`src/components/charts/SPlaneChart.tsx`) y `TimeResponseChart` (`src/components/charts/TimeResponseChart.tsx`) basados en `d3-scale`, con símbolos oficiales `SRS Sec. 2.2`, `ChartLegendBar` integrado (`RF-05`), `data-export-chart="true"` (`RF-02`), IDs `<clipPath>` únicos vía `useId()`, interacción clic en plano $s$ y animación con `requestAnimationFrame` + controles reproducir/pausar/reiniciar (`RF-11`).
  - Suites TDD `TC-MA01-01`..`TC-MA01-04` (`tests/core/math/roots.test.ts`, `tests/components/s-plane-chart.test.tsx`, `tests/components/time-response-chart.test.tsx`).

## [0.1.0] - 2026-12-29

### Added
- Documentación operativa de release `v0.1.0` en `docs/operacion/`: [manual-de-usuario.md](docs/operacion/manual-de-usuario.md), [runbook-despliegue-y-rollback.md](docs/operacion/runbook-despliegue-y-rollback.md) y actualización de [docs/operacion/README.md](docs/operacion/README.md).
- Módulo 5 (`ayuda-contextual-leyendas`, rama `feature/nucleo-ui-navegacion-ayuda-contextual-leyendas`):
  - Base cerrada de ayuda pedagógica (`src/data/helpContent.ts`, `RF-05`, `CU-04`, `SRS Sec. 2.1/2.2/2.3/6.1/7`): guías contextuales para Landing y los 8 módulos (6 académicos + 2 de simulación), Formulario oficial de cátedra (definición corregida de respuesta transitoria que tiende a cero y estacionaria que permanece según `SRS Sec. 7`, tabla de Transformadas de Laplace entradas 1 a 11 con nota explícita `VACÍO-04` para 12–13, Routh-Hurwitz, 7 Reglas del LGR, Respuesta Transitoria y tabla de regímenes de $\zeta$, Diseño Inverso y Estrategias de Control), Mapa conceptual de 7 nodos conectados, 4 alertas pedagógicas obligatorias (`SRS Sec. 2.3`), 3 correcciones al material de cátedra (`SRS Sec. 7`) y diccionario `HELP_TOPICS` compatible con `CalculationStep.helpTopicId`.
  - Panel lateral y botón flotante `HelpDrawer` (`src/features/nucleo-ui-navegacion/components/HelpDrawer.tsx`, `RF-05`, `RNF-03`, `RNF-04`, `SEC-02`): botón fijo en esquina inferior derecha con drawer de 4 pestañas accesibles por teclado (`ArrowLeft`/`ArrowRight`/`Escape`), cierre por botón y backdrop (sin bloquear controles en tablet `768 px`) e inmutabilidad estricta del estado matemático activo.
  - Disparador contextual `HelpTrigger` (`src/components/help/HelpTrigger.tsx`, `RF-05`, `ADR-002`): ícono `?` SVG propio con popover KaTeX (`trust: false`), enlace directo al tema en `HelpDrawer` y fallback seguro ante `topicId` inexistente.
  - Barra de leyenda fija `ChartLegendBar` (`src/components/charts/ChartLegendBar.tsx`, `RF-05`, `SRS Sec. 2.2`, `ADR-002`): símbolos SVG propios normalizados para plano $s$ ($\triangle$ rojo, $\triangle$ + $\pm j\omega$ púrpura, $\circ$ naranja, $\times$ negro/pizarra, vectores celestes punteados, asíntotas rojas punteadas) y respuesta temporal ($y(t)$, $r(t)=1(t)$, $y(\infty)=P(0)$, bandas $\pm 5\%/\pm 2\%/\pm 1\%$, métricas), sin interferir con `findActiveChartSvg()`.
  - Integración en `src/App.tsx` y `src/features/nucleo-ui-navegacion/components/ModeWorkspaceShell.tsx`, más suites TDD `TC-05-01`..`TC-05-04` (`tests/features/nucleo-ui-navegacion/help-drawer.test.tsx` y `tests/components/chart-legend-bar.test.tsx`).
- Workflow de despliegue estático en GitHub Pages (`.github/workflows/deploy-pages.yml`, rama `chore/github-pages-deploy`): compila la SPA con Vite usando `VITE_BASE_PATH` resuelto por `actions/configure-pages@v6` (`v6.0.0`) y publica `dist/` mediante `actions/upload-pages-artifact@v5` (`v5.0.1`) y `actions/deploy-pages@v5` (`v5.0.1`).
- Módulo 4 (`ingreso-directo-radiografia`, rama `feature/nucleo-ui-navegacion-ingreso-directo-radiografia`):
  - Componente `SemanticTooltipFormula` (`src/components/math/SemanticTooltipFormula.tsx`, `RF-04`, `SRS Sec. 2.2`, `ADR-002`, `SEC-02`): renderizado KaTeX con `trust: false` y `strict: "warn"`, anotación automática de términos coloreados semánticamente, tooltips técnicos interactivos por hover y controles accesibles por teclado fuera de `.katex-html` (sin focusables dentro de `aria-hidden`).
  - Panel de ingreso directo de expresiones algebraicas `DirectInputPanel` (`src/features/nucleo-ui-navegacion/components/DirectInputPanel.tsx`, `RF-31`, `CU-03`, `SUP-03`, `RNF-05`, `SEC-01`, `SEC-04`): 4 modos (`G_and_H`, `GH_open_loop`, `P_closed_loop`, `q_characteristic`), vista previa KaTeX en vivo, validación mediante parser seguro preservando el sistema previo ante errores, selector de señal de entrada (`Escalón 1(t)` / `Impulso δ(t)`) y actualización automática del nombre de proyecto cuando no fue personalizado.
  - Panel transversal `SystemRadiographyPanel` (`src/features/nucleo-ui-navegacion/components/SystemRadiographyPanel.tsx`, `RF-04`, `SUP-03`, `RNF-01`, `RNF-04`): modo fijo (`collapsible={false}`) al cierre de `algebra-bloques` y colapsable (`collapsible={true}`) en la cabecera de los demás módulos; control reactivo de ganancia `K` (slider + campo numérico) con expresiones simbólicas y evaluadas en tiempo real; muestra únicamente las expresiones disponibles en modos `b`, `c` y `d`.
  - Integración en `ModeWorkspaceShell` (`src/features/nucleo-ui-navegacion/components/ModeWorkspaceShell.tsx`): deshabilitación informativa en barra lateral y aviso en área principal con accesos rápidos a módulos habilitados según `radiography.availableModules` (`SUP-03`), y suite TDD `TC-04-01`..`TC-04-03` (`tests/features/nucleo-ui-navegacion/direct-input-radiography.test.tsx`).
- Módulo 3 (`estado-catalogo-persistencia`, rama `feature/nucleo-ui-navegacion-estado-catalogo-persistencia`):
  - Catálogo oficial precargado de los 12 ejercicios obligatorios (`RF-02`, `src/data/presetsCatalog.ts`: `TP3-Ej5`, `TP3-Ej8` con diagrama inicial `H1=s, H2=0,1`, `TP3-Ej9`, `TP4-Ej5`, `TP5-Ej7`, `TP6-Ej2a`, `TP6-Ej4`, `TP6-Ej6`, `TP6-Ej8a`, `TP6-Ej8c`, `TP7-Ej1b`, `TP8-Ej2`), más defaults de simulación (`SUP-04`, `SUP-05`, `SUP-06`).
  - Serializador y validador estricto por lista blanca `CtrlProjFileV1` (`src/core/persistence/ctrlprojSchema.ts`, `SEC-03`, `SEC-04`: `schemaVersion: "1.0.0"`, límite 256 KB, rechazo de `__proto__`/`constructor`/`prototype`, números no finitos, grado > 8, nodos > 50, aristas > 100 y pasos RK4 > 50 000) y persistencia defensiva en `localStorage` con recuperación automática ante corrupción (`src/core/persistence/storage.ts`).
  - Exportación de gráficos SVG con estilos semánticos embebidos (`SRS Sec. 2.2`), rasterización PNG en `<canvas>` temporal e impresión PDF (`src/core/export/chartExport.ts`, `RF-02`, `ADR-002`).
  - Ampliación del store único `src/store/useControlStore.ts` (unificando `AppMode` y `AcademicModuleId` desde `src/core/math/types.ts`, añadiendo `activeSystem` con recálculo de `radiography`, `simulation`, `loadPreset`, `exportProjectJson`, `importProjectJson` y persistencia automática) e integración de `PresetMenu` y `ProjectIOControls` en `AppHeader` (`TC-03-01`..`TC-03-05`).
- Módulo 2 (`nucleo-matematico-base`, rama `feature/nucleo-ui-navegacion-nucleo-matematico-base`):
  - Tipos matemáticos fundamentales y errores tipados (`src/core/math/types.ts`, `ADR-001`, `modelo-de-datos-y-contratos-internos.md` `v1.0.0`).
  - Aritmética polinómica real en `float64` (`src/core/math/polynomial/operations.ts`: normalización, suma, resta, producto, potencia, división euclidiana, derivada, Horner real/complejo, `RNF-02`), aritmética paramétrica lineal en `K` (`src/core/math/polynomial/parametric.ts`: `ParametricPolynomial`, `ParametricRationalFunction`, `evaluateParametricRational`, normalización de `RationalFunction` de lazo abierto, `AUD-02`) y formateo LaTeX canónico con paleta semántica `SRS Sec. 2.2` y coma decimal española (`src/core/math/polynomial/latex.ts`).
  - Parser algebraico seguro sin evaluación dinámica (`src/core/math/parser/{tokenizer,parser,toRational}.ts`, `RF-31`, `RNF-05`, `SEC-01`, `SEC-04`): lista blanca léxica cerrada por contexto (`=` exclusivo en `q_characteristic`; `a`, `K1`, `K2` exclusivos con `allowExtraParams`), cotas duras (`length <= 256`, profundidad `<= 16`, grado `<= 8`), multiplicación implícita y constantes de grado 0 (`H = 1`, `H = 1/3`, `0,1`).
  - Cálculo puro y determinista de Radiografía del Sistema y mapa `availableModules` (`src/core/math/radiography.ts`, `RF-04`, `SUP-03`) para los 4 modos (`G_and_H`, `GH_open_loop`, `P_closed_loop`, `q_characteristic`).
  - Activación del umbral estricto de cobertura del 100% por archivo en `src/core/math/**/*.ts` (`vite.config.ts`, `RNF-06`) y suites TDD `TC-02-01`..`TC-02-06` (`tests/core/math/{polynomial,parser,radiography}.test.ts`).
- Módulo 1 (`landing-shell`, rama `feature/nucleo-ui-navegacion-landing-shell`):
  - Landing Page institucional (`RF-01`, `RNF-03`, `RNF-04`) con título oficial, fórmula KaTeX, leyenda semántica y tarjetas de acceso a Modo Académico / Aprendizaje y Modo Aplicación / Simulación (`src/features/nucleo-ui-navegacion/components/LandingPage.tsx`).
  - Header persistente con selector segmentado de modo sin recarga y control de decimales UI (`src/features/nucleo-ui-navegacion/components/AppHeader.tsx`, `CU-01`), contenedor de módulos colapsable (`ModeWorkspaceShell.tsx`) y store único `src/store/useControlStore.ts`.
  - Componente transversal `StepViewContainer` (`RF-03`, `CU-04`) con vista paso a paso, saltos directos y alternancia reversible "Ver todo desarrollado".
  - Íconos SVG propios en React (`src/components/icons/AppIcons.tsx`, `ADR-002`) y suites de prueba `TC-01-01`..`TC-01-05`.
- Andamiaje base del Módulo 0 (`andamiaje-ci`, rama `feature/nucleo-ui-navegacion-andamiaje-ci`): proyecto Vite `8.4.6` + React `19.3.1` + TypeScript `6.0.3` (`strict`) + Tailwind CSS `4.3.5` + `@fontsource/inter` `6.0.1` (tipografía local sin CDN externo) + Zustand `5.1.1` + KaTeX `0.19.4` (`ADR-001`, `ADR-002`, `RNF-03`).
- Tokens de diseño Material Design 3 y código de colores semántico oficial de cátedra (`src/styles/tokens.css`, `docs/SRS.md` Sección 2.2).
- Envoltorio seguro `KatexFormula` (`trust: false`, `strict: "warn"`) y `escapeLatexText` (`src/components/math/KatexFormula.tsx`, `SEC-02`) con suite de verificación (`tests/smoke/katex-security.test.tsx`).
- Configuración de ESLint `10.17.0` (`no-eval`, `no-implied-eval`, `no-new-func`, `SEC-01`), Vitest `5.1.2` + `@vitest/coverage-v8` (`RNF-06`) y pipeline de CI en GitHub Actions (`.github/workflows/ci.yml`: lint, typecheck, test:coverage, build, `npm audit`, Gitleaks, `SEC-05`).
- Plan aprobado `docs/planes/2026-12-28-plan-nucleo-ui-navegacion.md` (`v1.0.0`) y reporte de pausa `docs/reportes/2026-12-28-nucleo-ui-navegacion-andamiaje-ci.md`.
- Estructura estándar de documentación `docs/` (`STATUS.md`, `SRS.md`, `casos-de-uso/`, `adr/`, `diseno/`, `planes/`, `pruebas/`, `reportes/`, `operacion/`, `templates/`).
- Plantillas del ciclo de vida en `docs/templates/` (SRS IEEE 830, caso de uso, plan de implementación, DoD por módulo, ADR y reporte de pausa).
- Reglas específicas del proyecto en `.agents/rules/proyecto.md`.
- Archivos base de repositorio: `.gitignore`, `.env.example`, `README.md` y `CHANGELOG.md`.
- Matriz de trazabilidad inicial en `docs/pruebas/matriz-trazabilidad.md` (RF-01..RF-31, RNF-01..RNF-06 y CT-01..CT-14).
- Reporte de auditoría inicial de adopción en `docs/reportes/2026-12-27-auditoria-adopcion.md`.

### Changed
- Remediación integral de auditoría Etapa 5 sobre `nucleo-ui-navegacion` (rama `chore/auditoria-nucleo-ui-navegacion`, `AUD-F1-03`..`AUD-F1-08`):
  - *Code splitting* en `vite.config.ts` (`build.rolldownOptions.output.codeSplitting` para `katex-vendor` y `react-vendor`) y carga diferida con `React.lazy` para `HelpDrawerPanel` + `src/data/helpContent.ts` (extrayendo índice liviano `src/data/helpTopics.ts`), eliminando la advertencia de chunk `> 500 kB`, y acotación de `@fontsource/inter` en `src/main.tsx` a los subsets `latin` y `latin-ext` (`400..700`) (`AUD-F1-05`).
  - Fijación por commit SHA verificado de todas las GitHub Actions en `.github/workflows/ci.yml` y `.github/workflows/deploy-pages.yml` (`AUD-F1-04`).
  - Actualización de `README.md` al estado real de `nucleo-ui-navegacion` (Módulos 0 a 5 completos y Etapa 5, `AUD-F1-06`).
  - Soporte completo `@media print` y `print:hidden` en `AppHeader`, sidebar, `DirectInputPanel`, controles interactivos de `SystemRadiographyPanel`, `StepViewContainer` y `HelpTrigger` (`AUD-F1-07`, `RF-02`).
- Promoción de `docs/SRS.md` y `docs/casos-de-uso/casos-de-uso-v1.md` a `v1.0.0` tras aprobación formal de Etapa 1 (`APROBADO: requisitos`).
- Confirmación de convenciones en `.agents/rules/proyecto.md` (inglés técnico en código, español en UI/docs/slugs, GitHub + GitHub Actions, uso de `npm.cmd` en Windows/PowerShell).
- Actualización de `docs/diseno/modelo-de-datos-y-contratos-internos.md` y `docs/diseno/seguridad-y-amenazas.md` a `v0.2.0-draft`, cerrando `AUD-02`..`AUD-05`.
- Aprobación formal de Etapa 2 (`APROBADO: diseño`): `ADR-001` y `ADR-002` promovidos a `Aceptado` (Opción A elegida en ambos; `PEND-01` cerrado) y documentos de `docs/diseno/` promovidos a `v1.0.0`.
- Inicialización del repositorio Git en rama `main` (`AUD-01`), archivo de la Visión en `docs/referencia/vision-y-funcionamiento-completo.md` y retiro de 6 duplicados de la raíz (`AUD-08`).

### Fixed
- Remediación de seguridad, resiliencia y UX de auditoría Etapa 5 (`AUD-F1-01`, `AUD-F1-02`, `AUD-F1-03`, `AUD-F1-04`, `AUD-F1-08`):
  - Validación previa de `file.size > MAX_CTRLPROJ_BYTES` (`256 KB`) antes de `file.text()` en `ProjectIOControls.tsx` (`AUD-F1-01`, `SEC-04`, `RF-02`).
  - Validación de finitud al evaluar `openLoopGH` y `q(s)` en `gainK` extremo dentro de `computeSystemRadiography` (`src/core/math/radiography.ts`, manteniendo 100% de cobertura por archivo `RNF-06`) y `ErrorBoundary` global en `src/App.tsx` con recuperación segura (`src/components/layout/ErrorBoundary.tsx`, `AUD-F1-02`, `SEC-03`, `RF-04`).
  - Endurecimiento OWASP A05/A08: `<meta name="referrer" content="no-referrer" />` en `index.html`, inyección de meta `Content-Security-Policy` exclusiva en `vite build` (`AUD-F1-03`) y validación con `parseOpenLoopRational` de `blockDiagram.nodes[].data.expression` no vacío en `ctrlprojSchema.ts` compatible con `TP3-Ej8` (`AUD-F1-04`).
  - Mejoras UX/responsividad (`AUD-F1-08`, `RNF-04`): eliminación de solapamiento entre el botón flotante `Ayuda` y `Paso siguiente` en `1280×720` y `768×1024`, sidebar `sticky` en escritorio y colapsado por defecto con drawer superpuesto en tablet `< 1024 px`, acceso permanente a `Decimales UI` en tablet y mejora de detección de hover sobre términos coloreados dentro de fracciones KaTeX (`SemanticTooltipFormula.tsx` + `tokens.css`).
- Restauración de 5 encabezados perdidos (`RF-11`, `RF-13`, `RF-18`, `RF-20`, `RF-27`) al consolidar `docs/SRS.md` (`v0.5.1-draft`).
- Restauración de 4 encabezados perdidos (`CU-07`, `CU-09`, `CU-13` y sección de matriz de trazabilidad) al consolidar `docs/casos-de-uso/casos-de-uso-v1.md` (`v0.1.1-draft`).
- Normalización de rutas y secciones obligatorias en `docs/adr/ADR-001-arquitectura-y-motor-matematico.md` y `docs/adr/ADR-002-graficos-animados-editor-bloques-ui.md`.

[Unreleased]: https://github.com/NicolasBustosSalazar/tecnologias-para-la-automatizacion/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/NicolasBustosSalazar/tecnologias-para-la-automatizacion/releases/tag/v0.1.0
