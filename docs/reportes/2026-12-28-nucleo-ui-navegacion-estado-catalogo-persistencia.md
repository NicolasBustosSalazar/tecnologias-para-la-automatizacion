## Reporte de Pausa: `nucleo-ui-navegacion` / Módulo 3 (`estado-catalogo-persistencia`)

- **Fecha:** 2026-12-28
- **Requisitos cubiertos:** `RF-02` (estado global compartido, catálogo precargado de 12 ejercicios verificados, `localStorage`, exportación/importación `.ctrlproj`, exportación SVG/PNG y resumen imprimible PDF), `CU-02`, `SEC-03` (validación estricta por lista blanca `CtrlProjFileV1`, rechazo de `__proto__`/`constructor`/`prototype`, `NaN`/`Infinity` y recuperación ante `localStorage` corrupto), `SEC-04` (cotas duras: archivo $\le 256\text{ KB}$, grado $\le 8$, `blockDiagram.nodes <= 50`, `edges <= 100`, pasos RK4 $\le 50\,000$), `RNF-03`, `RNF-04` (escritorio y tablet $768\times 1024$ sin desbordamiento horizontal), `ADR-001`, `ADR-002`, `AUD-04`
- **Rama:** `feature/nucleo-ui-navegacion-estado-catalogo-persistencia`
- **Qué se implementó:**
  - `src/data/presetsCatalog.ts`: catálogo oficial de los 12 ejercicios obligatorios (`TP3-Ej5`, `TP3-Ej8` con `BlockDiagramState` inicial de $G=K/(s+1), H_1=s, H_2=0{,}1$, `TP3-Ej9`, `TP4-Ej5`, `TP5-Ej7`, `TP6-Ej2a`, `TP6-Ej4`, `TP6-Ej6`, `TP6-Ej8a`, `TP6-Ej8c`, `TP7-Ej1b`, `TP8-Ej2`) verificados contra `CT-01`..`CT-11`, más defaults de simulación (`SUP-04`, `SUP-05`, `SUP-06`).
  - `src/core/persistence/ctrlprojSchema.ts`: tipos completos de `CtrlProjFileV1`, `BlockDiagramState`, `SimulationState`, `ActiveSystemState`, serializador `serializeCtrlProj` y validadores `parseCtrlProjJson` / `validateCtrlProjObject` con lista blanca estricta, reconstrucción limpia sin referencias al objeto externo y validación cruzada vía `computeSystemRadiography`.
  - `src/core/persistence/storage.ts`: persistencia defensiva en `localStorage` (`tpa-control-workbench-v1`) con limpieza y recuperación segura ante datos corruptos o alterados (`SEC-03`).
  - `src/core/export/chartExport.ts`: localización de gráficos exportables (`svg[data-export-chart="true"]`, excluyendo íconos UI `aria-hidden="true"`), serialización SVG con `xmlns` y paleta semántica `SRS Sec. 2.2` embebida, rasterización PNG en `<canvas>` temporal e impresión PDF defensiva.
  - `src/store/useControlStore.ts`: ampliación del store único unificando `AppMode` y `AcademicModuleId` desde `src/core/math/types.ts`, añadiendo `activeSystem` (recalculando `radiography` en cada cambio/hidratación), `simulation`, `loadPreset`, `setProjectName`, `setGainK`, `setInputSignal`, `setActiveSystem`, `setSimulationState`, `exportProjectJson`, `importProjectJson` (preservando estado intacto ante errores), `hydrateFromStorage` y sincronización automática con `localStorage`.
  - `src/features/nucleo-ui-navegacion/components/PresetMenu.tsx`: menú desplegable accesible de los 12 ejercicios con categoría y resumen de fórmula (ícono SVG propio).
  - `src/features/nucleo-ui-navegacion/components/ProjectIOControls.tsx`: edición inline de `projectName`, badge del preset activo, menú de exportación/importación `.ctrlproj` y gráficos SVG/PNG/PDF, y notificaciones accesibles (`role="status"` / `role="alert"`).
  - `src/features/nucleo-ui-navegacion/components/AppHeader.tsx`: integración en barra secundaria estilo Material Design 3 sin desbordamiento en escritorio ni tablet (`768×1024`).
  - Suites TDD `TC-03-01`..`TC-03-05`: `tests/core/persistence/ctrlproj-schema.test.ts`, `tests/core/export/chart-export.test.ts`, `tests/features/nucleo-ui-navegacion/presets-and-io.test.tsx`.
- **Archivos creados o modificados:**
  - Código fuente (8: 6 nuevos + 2 modificados): `src/core/persistence/ctrlprojSchema.ts`, `src/core/persistence/storage.ts`, `src/data/presetsCatalog.ts`, `src/core/export/chartExport.ts`, `src/store/useControlStore.ts`, `src/features/nucleo-ui-navegacion/components/PresetMenu.tsx`, `src/features/nucleo-ui-navegacion/components/ProjectIOControls.tsx`, `src/features/nucleo-ui-navegacion/components/AppHeader.tsx`
  - Tests (3 nuevos): `tests/core/persistence/ctrlproj-schema.test.ts`, `tests/core/export/chart-export.test.ts`, `tests/features/nucleo-ui-navegacion/presets-and-io.test.tsx`
  - Documentación (4): `docs/pruebas/matriz-trazabilidad.md`, `CHANGELOG.md`, `docs/STATUS.md`, `docs/reportes/2026-12-28-nucleo-ui-navegacion-estado-catalogo-persistencia.md`
- **Supuestos aplicados:**
  - Al arrancar sin estado previo en `localStorage`, el store carga por defecto `TP8-Ej2` (ejercicio integrador completo con los 6 módulos habilitados) para que `activeSystem.radiography` esté siempre poblado y listo desde el inicio.
  - Durante la edición del campo `Nombre del proyecto`, se permite transitoriamente cadena vacía al tipear/borrar y, al perder foco (`onBlur`) o exportar, se normaliza al fallback `"Proyecto sin título"`, evitando bloquear el borrado en el input controlado.
  - La selección de gráfico exportable exige `svg[data-export-chart="true"]` para no capturar por error íconos decorativos de interfaz (`aria-hidden="true"`).
  - En la barra secundaria del Header (`AppHeader`), `ProjectIOControls` y `PresetMenu` se ubican debajo de la barra principal de identidad y conmutación de modo para garantizar legibilidad y cero scroll horizontal en tablet (`768×1024`).
- **Cómo probarlo manualmente:**
  1. Abrir `http://localhost:5173/`, entrar a "Modo Académico / Aprendizaje", abrir **Ejemplos (12)** y seleccionar **TP8 - Ej. 2**, editar el título del proyecto en el Header, cambiar a **Modo Simulación** y recargar la página (F5) comprobando que persisten el modo, el título y el preset.
  2. Abrir **Proyecto** -> **Exportar proyecto (.ctrlproj)**, cargar **TP6 - Ej. 4** desde **Ejemplos**, luego **Proyecto** -> **Importar proyecto (.ctrlproj)** con el archivo exportado y confirmar restauración exacta.
  3. Intentar importar un JSON corrupto o malicioso comprobando mensaje de error claro (`role="alert"`) sin alterar el proyecto activo.
- **Evidencia de verificación:**

```text
npm.cmd run lint                 -> eslint . -> EXIT: 0
npm.cmd run typecheck            -> tsc -b --noEmit -> EXIT: 0
npm.cmd run test:coverage        -> 9 files, 58 passed (58) en 3.79s -> EXIT: 0
  - src/core/math/** (8 archivos): 100% Stmts | 100% Branch | 100% Funcs | 100% Lines (umbral perFile activo)
  - AppHeader.tsx: 100% Stmts/Branch/Funcs/Lines | Total proyecto: 90.59% Stmts
npm.cmd run build                -> tsc -b && vite build -> ✓ built in 385ms -> EXIT: 0
npm.cmd audit --audit-level=mod  -> found 0 vulnerabilities -> EXIT: 0
Verificación navegador (localhost:5173, visited_origins: http://localhost:5173):
  - Catálogo 12 ejemplos (TP3-Ej5..TP8-Ej2), edición de título, cambio de modo y persistencia F5 en localStorage: PASS
  - Aviso controlado al exportar SVG sin gráfico activo y cierre de notificación: PASS
  - Escritorio 1280×800 y Tablet 768×1024: 0 errores de consola | 0 peticiones fallidas | 0 desbordamiento horizontal
GitHub Actions CI (Run #52326014310, commit 154daf5):
  - Lint, Typecheck, Tests, Build y Audit: PASS (19s)
  - Escaneo de secretos (SEC-05, Gitleaks v8.30.1 SHA256): PASS (4s)
  - URL: https://github.com/NicolasBustosSalazar/tecnologias-para-la-automatizacion/actions/runs/52326014310
```

- **Estado de cierre:** **Aprobado (`APROBADO: estado-catalogo-persistencia`) e integrado en `main` el `2026-12-28`.**
- **No verificado:**
  - Exportación PNG con rasterización completa sobre un gráfico interactivo real (se verificó la serialización SVG y el manejo defensivo sin contexto 2D en jsdom; la descarga PNG sobre gráficos reales `SPlaneChart`/`TimeResponseChart` se ejercitará al incorporarlos en `modo-academico`).
- **Riesgos o deuda técnica:**
  - El chunk principal de `vite build` subió a `553.97 kB` (`166.08 kB` gzip) al incorporar `presetsCatalog` y el validador `.ctrlproj` junto con `katex` + `react`. Planificar *code splitting* (`manualChunks` / `import()`) antes de agregar `@xyflow/react` y las vistas de `modo-academico`.
- **Próximo paso propuesto:** Detención total hasta recibir tu revisión, verificación de CI (si decidís publicar la rama) y aprobación explícita (**`APROBADO: estado-catalogo-persistencia`**) para integrar en `main` y luego habilitar el **Módulo 4 (`ingreso-directo-radiografia`)**.
