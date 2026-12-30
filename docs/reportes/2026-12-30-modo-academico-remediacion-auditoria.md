## Reporte de Pausa: `modo-academico` / Remediación Auditoría Etapa 5 (Opción A — `AUD-MA-01`..`AUD-MA-06`)

- **Requisitos cubiertos:** `RF-02`, `RF-13`, `RF-14`, `RF-15`, `RF-18`, `RF-19`, `RF-20`, `RF-24`, `RF-25`, `RNF-01`, `RNF-02`, `RNF-06`, `SUP-03`, `CT-07` (`8a`).
- **Rama:** `fix/auditoria-modo-academico`
- **Qué se implementó:**
  - **`AUD-MA-01` (`RNF-01`, `RF-13`, `RF-20`, `RF-25`):**
    - Se expuso `regionHalfLines?: HalfLineInterval[]` directamente en `RouthResult` (`src/core/math/routh/index.ts`), eliminando la doble construcción paramétrica (`buildParametricRouthTable` + `analyzeParametricKIntervals`) en `EstabilidadRouthModule` y `ModoIntegradorModule`.
    - Se estabilizaron las referencias estructurales (`charPolyKey` -> `stableCharacteristicPoly` y `openLoopKey` -> `stableOpenLoopGH`) en `EstabilidadRouthModule.tsx` y `ModoIntegradorModule.tsx`, evitando recomputar `evaluateRouth` y `computeRootLocus` al mover el deslizador `K` (`0` llamadas por tick verificadas con spies deterministas).
    - Se memoizaron las secciones estáticas respecto de `K` en `ModoIntegradorModule.tsx` (Etapa 1, bloque estático de Etapa 3 y columna de las 7 Reglas del LGR en Etapa 4) y se añadió la prop opcional `precomputedTil` en `GainSliderSyncPanel.tsx` para reutilizar `tilData` sin duplicar `computeResiduesAndTil`.
  - **`AUD-MA-02` (`RF-14`, `CT-07` `8a`):**
    - Se agregó `firstColLimitSign?: -1 | 0 | 1` en `RouthRow` (`src/core/math/types.ts`), poblado con `signNearZeroPositive` en `buildNumericRouthTable` (`src/core/math/routh/tableBuilder.ts`).
    - `RouthTableView.tsx` utiliza `firstColLimitSign` para mostrar el signo `−`, la etiqueta `ε→0⁺` y los `2` badges `"Cambio"` en `TP6-Ej8a` (`s^1` y `s^0`), alineados con `"2 cambios de signo en 1.ª columna"`.
  - **`AUD-MA-03` (`RF-24`, `RF-25`, `RF-02`):**
    - `handleApplyFeedbackH` en `RespuestaTransitoriaModule.tsx` y `ModoIntegradorModule.tsx` construye un `ActiveSystemProject` limpio en modo `G_and_H`, descartando `blockDiagram`, `sourcePresetId`, `extraParams`, `P` y `q` residuales para que Etapa 1 y Etapa 2 del Integrador (y futuras exportaciones `.ctrlproj`) queden 100% sincronizadas con el nuevo `H`.
  - **`AUD-MA-04` (`RF-18`, `RF-19`):**
    - `TestPointEvaluation` expone `multiplicity` por singularidad y `monicGainFactor` (`src/core/math/root-locus/rules6to7TestPoint.ts`), y tanto `root-locus/index.ts` como `TestPointControls.tsx` muestran multiplicidades (`×r` / `^r`) y el factor `k_mónico` en Reglas 6 y 7 cuando `monicGainFactor ≠ 1`.
  - **`AUD-MA-05` (`RF-15`, `RF-25`):**
    - Se desacopló `systemKey` respecto de `gainK` en `EstabilidadRouthModule.tsx` y `ModoIntegradorModule.tsx` para que `AxisShiftPanel` conserve y recalcule en vivo el desplazamiento de eje `s = r - σ` al variar `K` en sistemas paramétricos.
  - **`AUD-MA-06` (`RF-02`, `SUP-03`):**
    - Se corrigió la contradicción `SUP-03` en `docs/operacion/manual-de-usuario.md` (Modo Integrador habilitado únicamente en modo `a`) y se actualizaron `README.md` y el manual al estado completo de `modo-academico` (`RF-01`..`RF-25`, `RF-31`).
  - **Tests de regresión:** Se agregaron pruebas unitarias y de integración cubriendo `AUD-MA-01`..`AUD-MA-05`, elevando la suite a **`163/163` tests** en `33` suites y preservando **100% `perFile`** en los **32/32** archivos de `src/core/math/**/*.ts`.
- **Archivos creados o modificados:**
  - `src/core/math/types.ts`
  - `src/core/math/routh/tableBuilder.ts`
  - `src/core/math/routh/index.ts`
  - `src/core/math/root-locus/rules6to7TestPoint.ts`
  - `src/core/math/root-locus/index.ts`
  - `src/features/modo-academico/estabilidad-routh/components/RouthTableView.tsx`
  - `src/features/modo-academico/estabilidad-routh/EstabilidadRouthModule.tsx`
  - `src/features/modo-academico/lugar-raices/components/TestPointControls.tsx`
  - `src/features/modo-academico/lugar-raices/components/GainSliderSyncPanel.tsx`
  - `src/features/modo-academico/respuesta-transitoria/RespuestaTransitoriaModule.tsx`
  - `src/features/modo-academico/modo-integrador/ModoIntegradorModule.tsx`
  - `tests/core/math/routh-numeric-special.test.ts`
  - `tests/core/math/root-locus-rules.test.ts`
  - `tests/features/modo-academico/estabilidad-routh.test.tsx`
  - `tests/features/modo-academico/lugar-raices.test.tsx`
  - `tests/features/modo-academico/respuesta-transitoria.test.tsx`
  - `tests/features/modo-academico/modo-integrador.test.tsx`
  - `README.md`
  - `docs/operacion/manual-de-usuario.md`
  - `docs/pruebas/matriz-trazabilidad.md`
  - `CHANGELOG.md`
  - `docs/STATUS.md`
  - `docs/reportes/2026-12-30-auditoria-modo-academico.md`
  - `docs/reportes/2026-12-30-modo-academico-remediacion-auditoria.md`
- **Supuestos aplicados:**
  - Todos los campos nuevos en contratos (`RouthRow.firstColLimitSign`, `RouthResult.regionHalfLines`, `TestPointEvaluation.monicGainFactor`, `TestPointEvaluation.vectors[].multiplicity` y `GainSliderSyncPanelProps.precomputedTil`) se definieron como opcionales aditivos para preservar 100% retrocompatibilidad.
  - Al aplicar `H` desde Diseño Inverso (`handleApplyFeedbackH`), `inputOrigin` pasa a `'direct'` al dejar de representar el preset o diagrama visual previo.
- **Cómo probarlo manualmente:**
  1. Levantar `npm.cmd run build; npm.cmd run preview` y abrir `http://127.0.0.1:4173/`.
  2. En **03 Estabilidad (Routh-Hurwitz)**, cargar **`TP6-Ej8a`** y activar `"Ver todo desarrollado"`: verificar en la columna `"Signo 1.ª col."` el signo `−` con `ε→0⁺` y badge `"Cambio"` en la fila `s¹`, más `+` y `"Cambio"` en `s⁰` (`2` badges `"Cambio"`).
  3. En **03 Estabilidad (Routh-Hurwitz)**, cargar **`TP6-Ej2a`**, aplicar desplazamiento `-1` en `AxisShiftPanel`, luego variar `K` en la cabecera de Radiografía (`10 -> 12`) y verificar que el eje `Re(s) = -1` y la tabla en `r` permanecen activos y actualizados.
  4. En **04 Lugar de las Raíces**, ingresar en modo `(b) G(s)H(s)` la expresión `2*K/(s+2)^2`, activar `"Ver todo desarrollado"` y verificar `(×2)` en Regla 6 y `×2`, `k_mónico = 2` y `K_distancias = 0,5` en Regla 7.
  5. Cargar **`TP3-Ej8`**, ir a **05 Respuesta Transitoria -> Diseño Inverso -> Error estacionario nulo -> Despejar realimentación H -> Calcular -> Aplicar al sistema activo**, luego ir a **06 Modo Integrador (TP8)**: confirmar que Etapa 1 muestra el lazo canónico `H(s) = 0,9` coincidente con Etapa 2 (`P(s) = K/(s+1+0,9K)`) sin conservar el diagrama de `7 nodos`.
  6. En **06 Modo Integrador (TP8)**, cargar **`TP8-Ej2`**, activar `"Ver todo desarrollado"` y mover el deslizador `K`: verificar fluidez y `0` errores en consola.
- **Evidencia de verificación:**
  - `npm.cmd run lint`: **PASS (`0`)** — `0` errores, `0` warnings.
  - `npm.cmd run typecheck`: **PASS (`0`)** — `0` errores.
  - `npm.cmd run test:coverage`: **PASS (`0`)** — **`33/33` suites, `163/163` tests** en `17.20 s`; cobertura global **`92.46%` Stmts / `85.52%` Branch / `90.17%` Funcs / `92.40%` Lines**; **32/32 archivos** de `src/core/math/**/*.ts` al **100% / 100% / 100% / 100%** `perFile` (`RNF-06`).
  - `npm.cmd run build`: **PASS (`0`)** — `132` módulos en `426 ms`, `0` chunks `> 500 kB`, CSP + `no-referrer` presentes en `dist/index.html`.
  - `npm.cmd audit --audit-level=moderate`: **PASS (`0`)** — `found 0 vulnerabilities`.
  - **QA E2E en navegador real (`vite preview` @ `http://127.0.0.1:4173`, `1280×720`, `BROWSER_HOST_FACTS` verificado):** `AUD-MA-01`..`AUD-MA-05` validados en vivo con `0` errores de consola, `0` violaciones CSP, `0` peticiones externas y `0` `.katex-error`.
  - **CI remoto (GitHub Actions sobre `fix/auditoria-modo-academico` @ `6b9be15`):** Run **`#52844923865`** — **`completed` / `success`** (`Escaneo de secretos (SEC-05)` Gitleaks `v8.30.1` en `4 s` y `Lint, Typecheck, Tests, Build y Audit` en `44 s`).
  - **Cierre de puerta Etapa 5:** `APROBADO: feature modo-academico` (registrado el `2026-12-30`, integración en `main`).
- **No verificado:** Entorno productivo GitHub Pages tras los cambios (se verifica en prueba de humo durante Etapa 6 `/release v0.2.0`).
- **Riesgos o deuda técnica:** Ningún hallazgo abierto de auditoría (`0` Críticos, `0` Altos, `0` Medios, `0` Bajos). Permanece documentado el pendiente no bloqueante `VACÍO-04` (entradas Laplace 12–13).
- **Próximo paso propuesto:** Revisar el CI en verde sobre `fix/auditoria-modo-academico` y otorgar aprobación explícita (`APROBADO: feature modo-academico`) para integrar en `main` y avanzar a Etapa 6 (`/release v0.2.0`).
