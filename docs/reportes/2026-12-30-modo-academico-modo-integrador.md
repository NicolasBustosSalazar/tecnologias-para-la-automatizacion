# Reporte de Pausa: `modo-academico` / Módulo 12 (`modo-integrador`)

- **Fecha:** 2026-12-30
- **Puerta asociada:** Etapa 4 — Módulo 12 de `docs/planes/2026-12-29-plan-modo-academico.md` (`v1.0.0`, `APROBADO: plan modo-academico`)
- **Requisitos cubiertos:** `RF-25`, `RF-02`, `RF-03`, `RF-04`, `RF-05`, `RF-31`, `CU-12`, `CT-10`, `SUP-03`, `RNF-01`, `RNF-02`, `RNF-03`, `RNF-04`, `RNF-05`, `RNF-06`, `SEC-02`, `SEC-03`, `SEC-04`, `SRS Sec. 2.1/2.2/2.3`
- **Rama:** `feature/modo-academico-modo-integrador` (desde `main` `3520012`)

---

## Qué se implementó

1. **`IntegratorSummaryPrintHeader.tsx` (`RF-25`, `RF-02`, `CU-12`):**
   - Cabecera institucional fija (`Tecnologías para la Automatización (ex Teoría de Control)`), nombre del proyecto, insignia de preset (`TP8-Ej2`), orden $n$, ganancia activa $K$ y entrada $1(t)/\delta(t)$.
   - Barra de acciones rápidas (`print:hidden`) con exportación directa **Exportar proyecto (`.ctrlproj`)**, **Imprimir resumen PDF** (`window.print()`), conmutación paso a paso / vista completa y disparador de ayuda contextual (`HelpTrigger topicId="modo-integrador"`).
   - Tabla resumen consolidada de las 6 etapas del flujo TP8 (Bloques $G/H$, Radiografía $P/q$, Routh analítico vs. físico, LGR $\sigma_a$/ruptura/cruce $j\omega$, Parámetros Dinámicos $\omega_n/\zeta$/régimen y Respuesta Temporal $y(\infty), t_r, t_c, t_p, S_{p\%}, t_{s5\%}/t_{s2\%}/t_{s1\%}$) optimizada tanto en pantalla como en `@media print`.
2. **`ModoIntegradorModule.tsx` (`RF-25`, `RF-03`, `CU-12`, `CT-10`, DRY estricto):**
   - Encadena en una sola pantalla y sin duplicar lógica matemática (componiendo motores de `src/core/math/` y componentes probados de los Módulos 1–11) las **6 etapas del flujo estilo TP8** sincronizadas con `StepViewContainer` y `useControlStore`:
     1. **Bloques y Reducción Canónica (`RF-06`, `RF-07`):** esquema SVG liviano e imprimible (sin arrastrar `@xyflow/react`) del lazo realimentado + pasos canónicos de `reduceBlockDiagram` (incluyendo superposición $N(s)$ si existe) + acceso rápido opcional al editor nodal.
     2. **Radiografía del Sistema (`RF-04`):** integra `<SystemRadiographyPanel collapsible={false} />` con las 4 expresiones nodales, tooltips técnicos y control reactivo de ganancia $K$.
     3. **Estabilidad Routh-Hurwitz y Desplazamiento de Eje (`RF-12`..`RF-15`):** checklist de las 3 condiciones necesarias, carteles obligatorios `RouthSpecialCaseBannerCard`, `RouthTableView`, `KHalfLinesChart` (analítico vs. físico $K > 0$) y `AxisShiftPanel` ($s = r - \sigma$).
     4. **Lugar Geométrico de las Raíces — 7 Reglas (`RF-16`..`RF-20`):** layout responsivo de 2 columnas (`@[40rem]`, apilado en 1 columna en tablet `768×1024`), selector de capas reversibles `R1..R7` / `7 reglas`, `RootLocusInteractiveCanvas` sticky, `TestPointControls` (Reglas 6 y 7) y `GainSliderSyncPanel` sincronizado con `setGainK`.
     5. **Parámetros Dinámicos y Diseño Inverso (`RF-21`, `RF-23`, `RF-24`):** `SystemParamsDualMethodCard` (o diagnóstico de orden $> 2$ / 1.er orden conforme a `RF-23`) + `InverseDesignPanel` (las 4 modalidades con aplicación directa al sistema activo y salto opcional a Etapa 6).
     6. **Métricas Temporales, TIL y Curva Animada $y(t)$ (`RF-11`, `RF-22`, `RF-25`):** `TransientMetricsPanel` con alertas de inviabilidad de banda, campo configurable $t_{sx\%}$ y `TimeResponseChart` animado + tarjeta analítica de Transformada Inversa de Laplace y Teorema del Valor Final (`computeResiduesAndTil`) + barra final de exportación PDF/`.ctrlproj`.
   - Memoización por clave estructural `structuralKey` para que mover el deslizador de $K$ no recompute bloques, Routh paramétrico ni ramas del LGR (`RNF-01`), manteniendo el paso activo sin reinicios.
3. **Integración en `ModeWorkspaceShell.tsx` y ajustes `@media print` en `tokens.css` (`RF-25`, `SUP-03`, `RNF-03`, `RNF-04`):**
   - Integración diferida (`React.lazy`, chunk `ModoIntegradorModule` de `40.35 kB` / `11.38 kB` gzip) en `ModeWorkspaceShell.tsx`, eliminando el placeholder `buildPreviewSteps` y propiedades muertas de `AcademicModuleMeta`.
   - Evita duplicación de `SystemRadiographyPanel` (que vive en Etapa 2) y de la cabecera genérica `print:block` cuando `modo-integrador` está activo y habilitado, preservando íntegramente el bloqueo `SUP-03` en modos `b` ($G(s)H(s)$), `c` ($P(s)$) y `d` ($q(s)$).
   - Reglas `@media print` acotadas a `.integrator-print-flow` en `src/styles/tokens.css` para permitir saltos de página limpios entre etapas largas sin partir tablas ni gráficos SVG.
   - Ajuste visual menor post-QA en `TestPointControls.tsx` removiendo `uppercase` sobre `s₁ = ...` para preservar la notación de `SRS Sec. 2.1`.
4. **Suite TDD `TC-MA12-01`..`TC-MA12-03` (`tests/features/modo-academico/modo-integrador.test.tsx`):**
   - Cubre recorrido completo de las 6 etapas de `TP8-Ej2` (paso a paso + "Ver todo desarrollado", desplazamiento `-1`, ruptura $s=-4, K=14$, transitoria $K=20$, diseño inverso $7\%..9\% \implies 36{,}33..41{,}23$ aplicado al store), exportación `.ctrlproj` reimportable + `window.print()`, y bloqueo `SUP-03` en modos `b`, `c` y `d`.

---

## Archivos creados o modificados

- **Creados (3 archivos de código/test):**
  - `src/features/modo-academico/modo-integrador/components/IntegratorSummaryPrintHeader.tsx`
  - `src/features/modo-academico/modo-integrador/ModoIntegradorModule.tsx`
  - `tests/features/modo-academico/modo-integrador.test.tsx`
- **Modificados (6 archivos):**
  - `src/features/nucleo-ui-navegacion/components/ModeWorkspaceShell.tsx` *(integración `React.lazy`, remoción de `buildPreviewSteps` y campos muertos, supresión de duplicados en integrador)*
  - `src/styles/tokens.css` *(reglas `@media print` para `.integrator-print-flow`)*
  - `src/features/modo-academico/lugar-raices/components/TestPointControls.tsx` *(ajuste post-QA: remoción de `uppercase` sobre `s₁` en Regla 7 conforme a `SRS Sec. 2.1`)*
  - `docs/pruebas/matriz-trazabilidad.md`
  - `CHANGELOG.md`
  - `docs/STATUS.md`
- **Reporte:**
  - `docs/reportes/2026-12-30-modo-academico-modo-integrador.md`

---

## Supuestos aplicados

- **Aislamiento de `@xyflow/react` en el Modo Integrador (`AUD-MA5-05`, `RNF-01`):** Para la Etapa 1 del integrador se renderiza un esquema SVG canónico liviano e imprimible junto con los pasos exactos de `reduceBlockDiagram` (manteniendo un acceso directo opcional al editor visual en `algebra-bloques`). Esto mantiene `xyflow-vendor` 100% aislado de `ModoIntegradorModule`, reduce el chunk lazy a `40.35 kB` y garantiza una impresión PDF nítida.
- **Ubicación única de `SystemRadiographyPanel` en `modo-integrador`:** Cuando `modo-integrador` está activo y habilitado, la Radiografía se renderiza como Etapa 2 del flujo continuo (`RF-25`) en lugar de duplicarla también en la cabecera del shell, evitando controles duplicados e IDs repetidos en el DOM. En modos bloqueados (`SUP-03`), el shell mantiene visible la Radiografía parcial de cabecera junto con el cartel de módulo no disponible.
- **Impresión PDF sin mutar `showAllSteps`:** El botón *"Imprimir resumen PDF"* dispara directamente `window.print()` con la cabecera institucional y la tabla ejecutiva de las 6 etapas siempre presentes en el DOM, sugiriendo activar *"Ver todo desarrollado"* si se desea imprimir además el desarrollo completo expandido de las 6 etapas.

---

## Cómo probarlo manualmente

1. Ejecutar `npm.cmd run dev` (o `npm.cmd run build` + `npm.cmd run preview`) y abrir la URL local en el navegador.
2. Ingresar a **Modo Académico / Aprendizaje**, abrir **06 Modo Integrador (TP8)** en la barra lateral y confirmar **TP8 - Ej. 2** seleccionado en **Ejemplos**.
3. Verificar en la cabecera **Resumen ejecutivo del Modo Integrador** el título oficial, `K = 20`, ruptura `s = -4 (K = 14)`, `ωₙ = 4,69 rad/s`, `ζ = 0,85`, `y(∞) = 2,73`, `t_c = 1,06 s` y `S_p% = 0,59%`.
4. Recorrer paso a paso las 6 etapas (`Paso 1 de 6` a `Paso 6 de 6`) y luego pulsar **Ver todo desarrollado**:
   - Etapa 1: esquema SVG canónico + reducción paso a paso.
   - Etapa 2: Radiografía con las 4 tarjetas nodales.
   - Etapa 3: tabla de Routh paramétrica, semirrectas (`K > -2` analítico vs. `K > 0` físico) y aplicar desplazamiento `-1` verificando tabla en `r` y plano $s$.
   - Etapa 4: 7 Reglas del LGR en 2 columnas (`1280×720`) con ruptura `s = -4, K = 14` y deslizador sincronizado de `K`.
   - Etapa 5: doble método paralelo con alerta de polos desplazados + Diseño Inverso con `7% ≤ S_p ≤ 9%` (`36,33 ≤ K ≤ 41,23`) y pulsar **Aplicar al sistema activo**.
   - Etapa 6: verificar actualización inmediata de `y(t)` y desaparición de la alerta `S_p% < 1%`, expresión analítica TIL y leyendas `ChartLegendBar`.
5. Pulsar **Exportar proyecto (`.ctrlproj`)**, cambiar a otro ejemplo (ej. `TP6-Ej4`) y reimportar el archivo desde el menú **Proyecto** confirmando la restauración de `TP8-Ej2` en `modo-integrador`. Pulsar **Imprimir resumen PDF** y verificar la vista previa limpia sin cabecera/sidebar/botones interactivos.
6. En **Ingreso directo**, probar modo `(c) Lazo cerrado P(s)` o `(d) Polinomio característico q(s)` y verificar el bloqueo `SUP-03` con botones directos a los módulos habilitados. Redimensionar a `768×1024` y confirmar apilado limpio en 1 columna sin desborde horizontal.

---

## Evidencia de verificación

### 1. Verificaciones locales (`npm.cmd`, post-ajustes visuales finales)
- **`npm.cmd run lint`**: `exit 0` (`0` errores, `0` warnings).
- **`npm.cmd run typecheck`**: `exit 0` (`tsc -b --noEmit` sin errores).
- **`npm.cmd run test:coverage`**: `exit 0` — **33/33 suites, 158/158 tests PASS** (`16.22 s`):
  - Cobertura global: `92.23%` Stmts / `85.13%` Branch / `89.89%` Funcs / `92.16%` Lines.
  - Cobertura `src/core/math/**/*.ts` (`RNF-06`): **32/32 archivos al 100% Stmts / 100% Branch / 100% Funcs / 100% Lines `perFile`**.
  - Suite nueva `tests/features/modo-academico/modo-integrador.test.tsx`: `3/3` PASS (`TC-MA12-01`, `TC-MA12-02`, `TC-MA12-03`).
- **`npm.cmd run build`**: `exit 0` (`408 ms`, `132 modules transformed`, chunk diferido `ModoIntegradorModule` de `40.35 kB` / `11.38 kB` gzip, `0` chunks `> 500 kB`, CSP productiva activa y `d3-vendor`/`xyflow-vendor` ausentes de `dist/index.html`).
- **`npm.cmd audit --audit-level=moderate`**: `exit 0` (`found 0 vulnerabilities`).
- **Autorrevisión estática de seguridad (sensible a mayúsculas):** `0` ocurrencias de `console.`, `eval(`, `new Function`, `dangerouslySetInnerHTML`, `: any`, `as any`, `TODO`, `FIXME`, `@ts-` en los archivos nuevos y modificados (`ZERO_STATIC_HITS`).

### 2. QA visual E2E en `vite preview` (`http://localhost:4173/`)
- **Desktop `1280×720` (`TP8-Ej2` completo en "Ver todo desarrollado" + desplazamiento `-1` + Diseño Inverso `7%..9%` + Aplicar `K ≈ 38,78` + `SUP-03` modo `d`):** PASS (`0` errores de consola/CSP, `0` `.katex-error`, `0` peticiones externas, `0` IDs duplicados sobre 21 IDs activos, `0` desbordamiento horizontal con `1264.8 px <= 1280 px`).
- **Tablet `768×1024`:** PASS (sidebar auto-colapsado, apilado limpio en 1 columna, `ChartLegendBar` visible, `0` `.katex-error`, `0` desbordamiento horizontal con `752.8 px <= 768 px`, `0` errores consola/red).
- **Correcciones visuales aplicadas post-QA:** Se ajustó el umbral `@container` de la Etapa 4 de `@[46rem]` a `@[40rem]` (garantizando 2 columnas estables en `1280×720` incluso con el sidebar abierto, conservando 1 columna en tablet `768×1024`) y se removió `uppercase` sobre `s₁ = ...` en `TestPointControls.tsx` (`SRS Sec. 2.1`).

### 3. Validación CI en GitHub Actions
- **Workflow `CI` — Runs `#52834304985` (`c7f419c`) y `#52834608756` (`cb40afd`)** sobre `feature/modo-academico-modo-integrador`: **`completed / success`**:
  - `Escaneo de secretos (SEC-05)` (Gitleaks `v8.30.1`): `success`.
  - `Lint, Typecheck, Tests, Build y Audit`: `success`.

---

## Cierre de puerta de aprobación

- **Decisión del usuario (`2026-12-30`):** `APROBADO: modo-integrador` (puerta cerrada).
- **Integración:** Merge `--ff-only` a `main`, verificación de `CI` y `Deploy GitHub Pages` en `main` y limpieza de rama `feature/modo-academico-modo-integrador` (local y remota).

---

## No verificado

- Despliegue en producción (GitHub Pages): solo se ejecuta tras el merge aprobado a `main`.
- Verificación visual en navegador posterior al último ajuste CSS (`@[46rem]` → `@[40rem]` y remoción de `uppercase` en `TestPointControls.tsx`): cambios estrictamente de clases Tailwind validados con `lint`, `typecheck`, `test:coverage`, `build` y CI `#52834304985` en verde.
- Impresión física a PDF mediante el diálogo nativo del sistema operativo (en tests automatizados se verifica la invocación de `window.print()`, la cabecera `[data-integrator-print-header="true"]` y las clases `print:hidden`/`@media print`).

---

## Riesgos o deuda técnica

- En `TimeResponseChart`, la etiqueta `y(∞) = ...` puede rozar visualmente una de las líneas punteadas horizontales de banda de establecimiento cuando la banda es muy estrecha (detalle cosmético preexistente del componente base de Módulo 1, evaluable en Etapa 5 `/auditar-feature`).
- La nota informativa de Vitest sobre `33` entornos `jsdom` (`16.22 s` totales) se mantiene controlada y no bloqueante.

---

## Próximo paso propuesto

1. Revisión manual del usuario y validación de CI sobre la rama `feature/modo-academico-modo-integrador`.
2. Al recibir aprobación explícita **`APROBADO: modo-integrador`**, integrar en `main` (`--ff-only`) y proceder con la **Etapa 5 (`/auditar-feature` integral de `modo-academico`, `RF-06`..`RF-25`)** una vez que el usuario lo instruya.
