## Reporte de Pausa: `nucleo-ui-navegacion` / Módulo 4 (`ingreso-directo-radiografia`)

- **Fecha:** 2026-12-29
- **Requisitos cubiertos:** `RF-31` (ingreso directo de expresiones algebraicas en 4 modos: `G_and_H`, `GH_open_loop`, `P_closed_loop`, `q_characteristic`), `RF-04` (componente transversal "Radiografía del Sistema" fijo al cierre de `algebra-bloques` y colapsable en la cabecera de `estabilidad-routh`, `lugar-raices`, `respuesta-transitoria` y restantes módulos académicos, con las 4 expresiones nodales, código de colores semántico `SRS Sec. 2.2` y tooltips técnicos), `CU-03` (flujo principal, `FA-01`, `FA-02`, `FE-01`), `SUP-03` (deshabilitación informativa de módulos incompatibles según el modo de entrada y visualización únicamente de las expresiones disponibles), `RNF-01` (recálculo y actualización reactiva de `K` $< 150\text{ ms}$), `RNF-03`, `RNF-04` (escritorio `1280×800` y tablet `768×1024` sin desbordamiento horizontal), `RNF-05` / `SEC-01` (validación exclusiva mediante parser seguro sin `eval`/`Function`), `SEC-02` (`KaTeX` con `trust: false` y `strict: "warn"`), `SEC-04` (rechazo de grado $> 8$, orden $0$ y límites de parser), `ADR-001`, `ADR-002`
- **Rama:** `feature/nucleo-ui-navegacion-ingreso-directo-radiografia`
- **Qué se implementó:**
  - `src/components/math/SemanticTooltipFormula.tsx`: envoltorio seguro sobre KaTeX (`trust: false`, `strict: "warn"`, sin `dangerouslySetInnerHTML`) sincronizado 1:1 con `SEMANTIC_LATEX_COLORS` (`docs/SRS.md` Sección 2.2). Anota automáticamente los términos coloreados dentro de `.katex-html` con `data-semantic-role`, `data-semantic-label`, `title` y subrayado punteado de ayuda; despliega tooltips accesibles (`role="tooltip"`) al pasar el cursor sin recortarse dentro de contenedores con scroll horizontal, y ofrece botones `sr-only focus:not-sr-only` fuera de `.katex-html` para inspección completa por teclado (`Tab` / `Escape`) sin elementos enfocables dentro de `aria-hidden="true"`.
  - `src/features/nucleo-ui-navegacion/components/DirectInputPanel.tsx`: panel de ingreso directo en 4 modos (`(a) G(s) y H(s)`, `(b) Lazo abierto G(s)H(s)`, `(c) Lazo cerrado P(s)` y `(d) Polinomio característico q(s)`), vista previa KaTeX en vivo, selector de señal de entrada (`Escalón 1(t)` / `Impulso δ(t)`), validación estricta en vivo y al enviar mediante `parseOpenLoopRational`, `parseParametricRational`, `parseCharacteristicPolynomial` y `computeSystemRadiography` (tolerante a `.` y `,`, bloqueando sintaxis inválida, payloads `SEC-01` y grado $> 8$ sin mutar el estado previo), compatibilidad con `CtrlProjFileV1` y sincronización automática ante presets/importaciones externas.
  - `src/features/nucleo-ui-navegacion/components/SystemRadiographyPanel.tsx`: panel transversal de Radiografía del Sistema con variantes fija (`collapsible={false}`) y colapsable (`collapsible={true}`), control reactivo de ganancia `K` (slider + campo numérico tolerante a `.` y `,`) cuando el sistema posee `K` simbólica, actualización inmediata de expresiones simbólicas y evaluadas en `K` ($G(s)H(s)$, $P(s)$, $q(s)$, $1+G(s)H(s)=0$) y renderizado estricto únicamente de las tarjetas disponibles según el modo activo (4 en modo `a`, 3 en modo `b`, 2 en modo `c`, 1 sola tarjeta $q(s)$ en modo `d`).
  - `src/features/nucleo-ui-navegacion/components/ModeWorkspaceShell.tsx`: integración de `DirectInputPanel` accesible en todo el Modo Académico, ubicación de `SystemRadiographyPanel` fijo al cierre de `algebra-bloques` y colapsable en la cabecera de `estabilidad-routh`, `lugar-raices`, `respuesta-transitoria`, `residuos-til` y `modo-integrador`, deshabilitación (`disabled`) con motivos visibles de los módulos incompatibles en la barra lateral (deduplicando el aviso cuando comparten motivo único como en modo `d`) y aviso en el panel principal con botones de acceso rápido hacia los módulos habilitados cuando el módulo actual queda bloqueado.
  - `tests/features/nucleo-ui-navegacion/direct-input-radiography.test.tsx`: suite TDD completa cubriendo `TC-04-01` (4 modos, Radiografía, `SUP-03`, nombre de proyecto e ida/vuelta `.ctrlproj`), `TC-04-02` (negativos `s^^2`, `alert(1)`, `s^9+1`, `=` fuera de modo `d` y `K` inválido) y `TC-04-03`/`TC-04-03b` (reactividad ante `K` y `G(s)` $< 150\text{ ms}$, colapso/expansión, tooltips por hover/teclado sin mutar estado y `SEC-02`).
- **Archivos creados o modificados:**
  - Código fuente (4: 3 nuevos + 1 modificado): `src/components/math/SemanticTooltipFormula.tsx`, `src/features/nucleo-ui-navegacion/components/DirectInputPanel.tsx`, `src/features/nucleo-ui-navegacion/components/SystemRadiographyPanel.tsx`, `src/features/nucleo-ui-navegacion/components/ModeWorkspaceShell.tsx`
  - Tests (1 nuevo): `tests/features/nucleo-ui-navegacion/direct-input-radiography.test.tsx`
  - Documentación (4): `docs/pruebas/matriz-trazabilidad.md`, `CHANGELOG.md`, `docs/STATUS.md`, `docs/reportes/2026-12-29-nucleo-ui-navegacion-ingreso-directo-radiografia.md`
- **Supuestos aplicados:**
  - `DirectInputPanel` se mantiene accesible (y contraíble) en todos los módulos del Modo Académico y no únicamente en `algebra-bloques`, ya que los modos `(c)` y `(d)` deshabilitan `algebra-bloques` (`SUP-03`) y el usuario necesita poder editar o cambiar de modo sin quedar bloqueado.
  - En los modos `(c)` (`P_closed_loop`) y `(d)` (`q_characteristic`), al no existir función de lazo abierto $G(s)H(s)$, no se muestra la tarjeta de $1 + G(s)H(s) = 0$; en modo `(d)` la Radiografía renderiza únicamente la tarjeta de $q(s)$ (con indicación `q(s) = 0`), cumpliendo literalmente `RF-31`, `CU-03 FA-02` y `TC-04-01`.
  - Cuando el módulo activo queda deshabilitado tras aplicar modo `(b)`, `(c)` o `(d)`, no se sobreescribe silenciosamente `ui.activeModule`; en su lugar se reemplaza el cuerpo del módulo por un aviso explícito con la causa (`SUP-03`) y botones directos a los módulos habilitados, manteniendo intactos el panel de ingreso y la Radiografía.
  - Los botones de inspección por teclado de `SemanticTooltipFormula` usan `sr-only focus:not-sr-only` fuera de `.katex-html` para evitar elementos enfocables dentro de `aria-hidden="true"` sin agregar ruido visual a usuarios de mouse.
  - La grilla de 2 columnas en `SystemRadiographyPanel` y las columnas de `DirectInputPanel` se activan desde `lg:` (`>= 1024px`) para que en tablet (`768×1024`, con barra lateral abierta) las tarjetas apilen en 1 columna limpia sin scrollbars internos ni etiquetas partidas.
  - Si `projectName` proviene de un preset o fue autogenerado (`Sistema directo (...)`), se actualiza automáticamente al modo recién aplicado; si el usuario editó un nombre propio en el Header, se preserva intacto.
- **Cómo probarlo manualmente:**
  1. Ejecutar `npm.cmd run dev`, abrir `http://localhost:5173/` e ingresar a **Modo Académico / Aprendizaje**.
  2. En **Ingreso directo de expresiones**, seleccionar **(a) G(s) y H(s)**, ingresar `G(s) = 3K/(s^2+8s+2)`, `H(s) = 1/3` y `Ganancia inicial K = 20`, verificar la vista previa KaTeX y pulsar **Aplicar sistema**. Confirmar que **Radiografía del Sistema** (panel fijo al cierre de `algebra-bloques`) muestra las 4 expresiones coloreadas y pasar el cursor sobre `K`, `s^2+8s+2` y `q(s)` para ver los tooltips técnicos.
  3. Cambiar a **Lugar de las Raíces** en la barra lateral, verificar que la Radiografía aparece en la cabecera con el botón **Ocultar Radiografía / Mostrar Radiografía**, probar contraer/expandir y ajustar el deslizador o campo numérico **Ganancia K activa** (ej. de `20` a `10`) confirmando actualización inmediata ($P|_{K=10}(s) = \frac{30}{s^2+8s+12}$).
  4. Seleccionar modo **(c) Lazo cerrado P(s)**, ingresar `15(s+2)/((s+3)(s+10))` y aplicar: verificar que **Lugar de las Raíces** queda deshabilitado con aviso mencionando `G(s)H(s)` y que la Radiografía muestra solo `P(s)` y `q(s)`. Luego seleccionar modo **(d) Polinomio característico q(s)**, ingresar `s^3 + 6s^2 + 12s + K = 0` y aplicar: verificar que únicamente **Estabilidad (Routh-Hurwitz)** queda habilitado y la Radiografía muestra solo `q(s)`.
  5. Ingresar expresiones inválidas (`s^^2`, `alert(1)` y `s^9+1`) comprobando alertas descriptivas (`role="alert"`), botón **Aplicar sistema** deshabilitado y conservación intacta del sistema activo previo.
- **Evidencia de verificación:**

```text
npm.cmd run lint                 -> eslint . -> EXIT: 0
npm.cmd run typecheck            -> tsc -b --noEmit -> EXIT: 0
npm.cmd run test:coverage        -> 10 files, 62 passed (62) en 6.23s -> EXIT: 0
  - src/core/math/** (8 archivos): 100% Stmts | 100% Branch | 100% Funcs | 100% Lines (umbral perFile activo)
  - SemanticTooltipFormula.tsx: 91.39% Stmts | 93.75% Funcs
  - SystemRadiographyPanel.tsx: 90.76% Stmts | 90.38% Branch | 92.30% Funcs
  - ModeWorkspaceShell.tsx: 97.87% Stmts | 94.11% Branch | 95.65% Funcs
  - DirectInputPanel.tsx: 81.93% Stmts | Total proyecto: 89.88% Stmts
npm.cmd run build                -> tsc -b && vite build -> ✓ built in 360ms -> EXIT: 0
  - dist/assets/index-BrUX87-1.js: 597.02 kB (gzip: 177.00 kB)
npm.cmd audit --audit-level=mod  -> found 0 vulnerabilities -> EXIT: 0
Verificación navegador (localhost:5173, visited_origins: http://localhost:5173):
  - Red local: 50/50 peticiones HTTP 200 exclusivamente contra localhost:5173 (0 errores consola, 0 externas)
  - Modo (a) TP8-Ej2 (4 tarjetas + tooltip semántico sin recorte + cambio de K=20 -> K=10): PASS
  - Modos (c) y (d) (bloqueo SUP-03, Radiografía 2 tarjetas y 1 tarjeta q(s), nombre de proyecto actualizado): PASS
  - Negativos alert(1) y s^9+1 (alerta clara, botón deshabilitado, estado preservado): PASS
  - Escritorio 1280×800 y Tablet 768×1024 (1 columna limpia sin scrollbars internos ni desbordamiento): PASS
GitHub Actions CI (Run #52625328033, commit 539af7a):
  - Lint, Typecheck, Tests, Build y Audit: PASS (27s)
  - Escaneo de secretos (SEC-05, Gitleaks v8.30.1 SHA256): PASS (5s)
  - URL: https://github.com/NicolasBustosSalazar/tecnologias-para-la-automatizacion/actions/runs/52625328033
```

- **Estado de cierre:** **Aprobado (`APROBADO: ingreso-directo-radiografia`) e integrado en `main` el `2026-12-29`.**
- **No verificado:** Ninguno dentro del alcance del Módulo 4 (CI remoto y verificación visual en navegador en verde).
- **Riesgos o deuda técnica:**
  - El chunk principal de `vite build` subió a `597.02 kB` (`177.00 kB` gzip) al agrupar `katex` + `react` + catálogo + componentes de ingreso/Radiografía. Mantener la acción ya registrada en `STATUS.md` de incorporar *code splitting* antes de sumar `@xyflow/react` y los módulos de `modo-academico`.
- **Próximo paso propuesto:** Detención total hasta recibir tu revisión manual y aprobación explícita (**`APROBADO: ingreso-directo-radiografia`**) para integrar en `main` y luego habilitar el **Módulo 5 (`ayuda-contextual-leyendas`)**.
