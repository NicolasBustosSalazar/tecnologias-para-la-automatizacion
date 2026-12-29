## Reporte de Pausa: `nucleo-ui-navegacion` / Módulo 5 (`ayuda-contextual-leyendas`)

- **Fecha:** 2026-12-29
- **Requisitos cubiertos:** `RF-05` (botón flotante esquina inferior derecha, panel lateral de 4 pestañas de contenido cerrado sin alterar el cálculo en curso, definición corregida de respuesta transitoria y estacionaria según `SRS Sec. 7`, íconos `?` contextuales y barra de leyenda fija con símbolos de `SRS Sec. 2.2`), `CU-04` (consulta de ayuda contextual sin pérdida ni mutación de datos), `RNF-03` (estética Material Design 3, *Inter* + *KaTeX*, alto contraste y leyendas siempre visibles), `RNF-04` (responsividad escritorio `1280×800` y tablet `768×1024` sin bloqueo irrecuperable de controles ni desbordamiento horizontal), `SEC-02` (`KaTeX` con `trust: false` y `strict: "warn"`), `ADR-002` (iconografía y símbolos 100% SVG propios en React sin librerías externas)
- **Rama:** `feature/nucleo-ui-navegacion-ayuda-contextual-leyendas`
- **Qué se implementó:**
  - `src/data/helpContent.ts`: base cerrada y tipada del contenido pedagógico de las 4 pestañas de `RF-05`:
    1. *Guía de pantalla actual* (`SCREEN_GUIDES`): guías contextuales para `landing`, los 6 módulos académicos (`algebra-bloques`, `residuos-til`, `estabilidad-routh`, `lugar-raices`, `respuesta-transitoria`, `modo-integrador`) y los 2 módulos de simulación (`estrategias-control`, `escenarios-fisicos`).
    2. *Formulario oficial de cátedra* (`RESPONSE_DEFINITIONS`, `LAPLACE_TABLE_ENTRIES`, `FORMULA_SECTIONS`, `DAMPING_REGIME_ROWS`): definición corregida de `SRS Sec. 7` (transitoria tiende a cero cuando $t \to \infty$, estacionaria permanece), tabla de Laplace con las 11 entradas verificadas (1 a 11) + nota explícita `VACÍO-04` para las entradas 12 y 13 pendientes, Routh-Hurwitz (condiciones necesarias, operaciones cruzadas, Casos 1 y 2 con `Ej. 8c`, desplazamiento de eje), 7 Reglas del LGR (con $\sigma_a$ en coordenadas reales), Respuesta Transitoria referida a $y(\infty) = P(0)$, tabla de 5 regímenes de $\zeta$, Polos Dominantes (`SUP-02`), Diseño Inverso y leyes P/PI/PD/PID/ON-OFF.
    3. *Mapa conceptual de conexiones* (`CONCEPTUAL_MAP_NODES`): flujo de 7 etapas conectadas indicando qué expresiones produce cada módulo y hacia cuáles fluyen sin modificar el sistema activo.
    4. *Errores frecuentes y alertas* (`COMMON_ERRORS_AND_ALERTS`): las 4 alertas pedagógicas obligatorias de `SRS Sec. 2.3`, las 3 correcciones al material de cátedra (`SRS Sec. 7`) y errores habituales de resolución (`y(∞) ≠ 1`, fase $\varphi$ excluyendo $s_1, s_2$, `SUP-03`).
    Incluye además el diccionario `HELP_TOPICS` (compatible con `CalculationStep.helpTopicId`) y el bus tipado en memoria `subscribeHelpOpenRequest` / `dispatchHelpOpenRequest`.
  - `src/features/nucleo-ui-navegacion/components/HelpDrawer.tsx`: botón flotante persistente en esquina inferior derecha (`fixed right-5 bottom-5`) + panel lateral con las 4 pestañas (`role="tablist"` con navegación por teclado `ArrowLeft`/`ArrowRight`), cierre por botón, backdrop y tecla `Escape`, filtros rápidos en el formulario, nodos expandibles en el mapa conceptual y lectura exclusivamente pasiva del modo/módulo activo sin mutar `activeSystem`, `simulation` ni `localStorage`.
  - `src/components/help/HelpTrigger.tsx`: ícono `?` SVG propio reutilizable que despliega un popover rápido con referencia normativa, fórmula `KatexFormula` (`trust: false`) y enlace directo al tema en `HelpDrawer`; ante un `topicId` inexistente presenta un fallback seguro sin lanzar excepciones (`TC-05-04`).
  - `src/components/charts/ChartLegendBar.tsx`: barra de leyenda fija reutilizable para `variant="s-plane"`, `variant="time-response"` y `variant="both"` (con soporte de subconjuntos `sPlaneItems`/`timeItems` y nota opcional), con todos los símbolos SVG oficiales de `SRS Sec. 2.2` ($\triangle$ rojo, $\triangle$ + $\pm j\omega$ púrpura, $\circ$ naranja, $\times$ negro/pizarra, celeste punteado, rojo punteado, $y(t)$, $r(t)=1(t)$, $y(\infty)=P(0)$, bandas $\pm 5\%/\pm 2\%/\pm 1\%$ y marcadores de métricas) sin marcar `data-export-chart` para no interferir con la exportación SVG (`RF-02`).
  - Integración en `src/App.tsx` (botón flotante y drawer disponibles globalmente en Landing, Modo Académico y Modo Simulación) y en `src/features/nucleo-ui-navegacion/components/ModeWorkspaceShell.tsx` (disparadores `?` junto a la cabecera y pasos de previsualización de cada módulo, y barra `ChartLegendBar` en las vistas previas con referencias de plano $s$ y/o respuesta temporal).
  - Suites TDD `tests/features/nucleo-ui-navegacion/help-drawer.test.tsx` (`TC-05-01`, `TC-05-01b`, `TC-05-02`, `TC-05-04`) y `tests/components/chart-legend-bar.test.tsx` (`TC-05-03a`, `TC-05-03b`, `TC-05-03c`).
- **Archivos creados o modificados:**
  - Código fuente (6: 4 nuevos + 2 modificados): `src/data/helpContent.ts`, `src/components/charts/ChartLegendBar.tsx`, `src/components/help/HelpTrigger.tsx`, `src/features/nucleo-ui-navegacion/components/HelpDrawer.tsx`, `src/App.tsx`, `src/features/nucleo-ui-navegacion/components/ModeWorkspaceShell.tsx`
  - Tests (2 nuevos): `tests/features/nucleo-ui-navegacion/help-drawer.test.tsx`, `tests/components/chart-legend-bar.test.tsx`
  - Documentación (4): `docs/pruebas/matriz-trazabilidad.md`, `CHANGELOG.md`, `docs/STATUS.md`, `docs/reportes/2026-12-29-nucleo-ui-navegacion-ayuda-contextual-leyendas.md`
- **Supuestos aplicados:**
  - El botón flotante de ayuda (`HelpDrawer`) se montó en `src/App.tsx` de forma global para que también esté disponible desde la Landing Page y el Modo Simulación (no solo en Modo Académico), adaptando automáticamente la pestaña *Guía de pantalla actual*.
  - La sincronización de apertura directa desde `HelpTrigger` hacia una pestaña/tema específico de `HelpDrawer` se resolvió mediante un bus tipado ligero en `src/data/helpContent.ts` combinado con `useControlStore.getState().setHelpDrawerOpen(true)`, evitando ampliar `UIState` en `useControlStore.ts` o persistir estado efímero de ayuda en `localStorage`.
  - Las entradas 1 a 11 de `LAPLACE_TABLE_ENTRIES` corresponden a los 11 pares fundamentales verificados matemáticamente contra el SRS (`RF-08`..`RF-11`, `CT-02`, `CT-03`, `CT-11`, `CT-14`), dejando explícitamente documentadas bajo `VACÍO-04` las entradas 12 y 13 pendientes de la tabla completa de cátedra.
  - En el Mapa conceptual de conexiones, los nodos se expanden en estado local del drawer para inspeccionar relaciones sin cambiar el módulo ni alterar `activeSystem` (`RF-05`).
- **Cómo probarlo manualmente:**
  1. Ejecutar `npm.cmd run dev`, abrir `http://127.0.0.1:5173/` y verificar que el botón flotante **Ayuda** aparece en la esquina inferior derecha desde la Landing Page.
  2. Ingresar a **Modo Académico / Aprendizaje** (con `TP8-Ej2` y `K = 20` cargados por defecto). Pulsar el botón flotante **Ayuda**, recorrer las 4 pestañas (**Guía actual**, **Formulario**, **Mapa**, **Alertas**), verificar en **Formulario** la definición corregida de respuesta transitoria/estacionaria (`SRS Sec. 7`) y la tabla de Laplace 1–11 con nota `VACÍO-04`, y cerrar el panel comprobando que `TP8-Ej2` y la Radiografía permanecen intactos.
  3. Pulsar un ícono `?` junto al encabezado o paso del módulo, revisar el popover rápido y pulsar **Ver en panel de ayuda** para confirmar que abre directamente en la pestaña correspondiente sin alterar el sistema activo.
  4. Seleccionar **Lugar de las Raíces** en la barra lateral y comprobar la barra fija de leyenda (`ChartLegendBar`) con todos los símbolos SVG de la Sección 2.2 del SRS.
  5. Redimensionar la ventana a viewport tablet (`768×1024`), abrir el panel de ayuda y comprobar que no existe desbordamiento horizontal y que tanto el botón `×`, la tecla `Escape` como el clic en el fondo oscuro cierran el panel limpiamente dejando utilizables los controles subyacentes.
- **Evidencia de verificación:**

```text
npm.cmd run lint                 -> eslint . -> EXIT: 0
npm.cmd run typecheck            -> tsc -b --noEmit -> EXIT: 0
npm.cmd run test:coverage        -> 12 files, 69 passed (69) en 6.63s -> EXIT: 0
  - src/core/math/** (8 archivos): 100% Stmts | 100% Branch | 100% Funcs | 100% Lines (umbral perFile activo)
  - src/App.tsx: 100% Stmts | 100% Branch | 100% Funcs | 100% Lines
  - src/components/charts/ChartLegendBar.tsx: 100% Stmts | 100% Branch | 100% Funcs | 100% Lines
  - src/data/helpContent.ts: 100% Stmts | 100% Branch | 100% Funcs | 100% Lines
  - src/components/help/HelpTrigger.tsx: 87.50% Stmts | 82.85% Branch | 88.88% Funcs
  - src/features/nucleo-ui-navegacion/components/HelpDrawer.tsx: 85.71% Stmts | 76.04% Branch | 86.48% Funcs
  - src/features/nucleo-ui-navegacion/components/ModeWorkspaceShell.tsx: 97.87% Stmts | 94.33% Branch | 95.65% Funcs
  - Total proyecto: 89.88% Stmts | 83.13% Branch | 91.25% Funcs
npm.cmd run build                -> tsc -b && vite build -> ✓ built in 358ms -> EXIT: 0
  - dist/assets/index-ZEs7wptk.js: 672.81 kB (gzip: 195.93 kB)
  - dist/assets/index-C6a_bL27.css: 80.10 kB (gzip: 16.88 kB)
npm.cmd audit --audit-level=mod  -> found 0 vulnerabilities -> EXIT: 0
Verificación navegador (host-verified origin http://127.0.0.1:5173):
  - Red local: 50/50 peticiones servidas desde http://127.0.0.1:5173 (0 errores de consola, 0 peticiones externas)
  - Escritorio 1280×800: botón flotante Ayuda en Landing y Workspace, popover '?' y enlace al drawer, 4 pestañas (0 .katex-error en 44 fórmulas), preservación intacta de TP8-Ej2 (K=20) y ChartLegendBar completo en Lugar de las Raíces sin desbordamiento horizontal -> PASS
  - Tablet 768×1024: apertura y cierre del HelpDrawer por botón '×' y backdrop sin bloqueo irrecuperable de controles ni desbordamiento horizontal -> PASS
GitHub Actions CI (Run #52636932924 commit 4427e52 / Run #52637093318 commit 487047a):
  - Lint, Typecheck, Tests, Build y Audit: PASS (28s)
  - Escaneo de secretos (SEC-05, Gitleaks v8.30.1 SHA256): PASS (5s)
  - URLs: https://github.com/NicolasBustosSalazar/tecnologias-para-la-automatizacion/actions/runs/52636932924
          https://github.com/NicolasBustosSalazar/tecnologias-para-la-automatizacion/actions/runs/52637093318
```

- **Estado de cierre:** **Aprobado (`APROBADO: ayuda-contextual-leyendas`) e integrado en `main` el `2026-12-29`.**
- **No verificado:**
  - Entradas 12 y 13 de la tabla completa de Laplace (`VACÍO-04`), explícitamente fuera de alcance del Módulo 5 hasta recibir el anexo de cátedra.
- **Riesgos o deuda técnica:**
  - El chunk principal de `vite build` subió a `672.81 kB` (`195.93 kB` gzip) al incorporar `helpContent.ts` y los componentes de ayuda junto a `katex` y `react`. Se mantiene registrada en `docs/STATUS.md` la acción de aplicar *code splitting* (`React.lazy` / `build.rolldownOptions.output.codeSplitting`) antes de sumar `@xyflow/react` en `modo-academico`.
- **Próximo paso propuesto:** Esperar indicación explícita del usuario para iniciar **Etapa 5 (`/auditar-feature`)** sobre `nucleo-ui-navegacion`.
