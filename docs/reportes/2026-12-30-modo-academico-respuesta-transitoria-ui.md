# Reporte de Pausa: `modo-academico` / Módulo 11 (`respuesta-transitoria-ui`)

- **Fecha:** 2026-12-30
- **Puerta asociada:** Etapa 4 — Módulo 11 de `docs/planes/2026-12-29-plan-modo-academico.md` (`v1.0.0`, `APROBADO: plan modo-academico`)
- **Requisitos cubiertos:** `RF-21`, `RF-22`, `RF-23`, `RF-24`, `RF-03`, `RF-05`, `CU-10`, `CU-11`, `SUP-01`, `SUP-02`, `CT-09`, `CT-10`, `CT-11`, `CT-12`, `RNF-01`, `RNF-02`, `RNF-03`, `RNF-04`, `RNF-05`, `RNF-06`, `SEC-02`, `SEC-04`, `SRS Sec. 2.1/2.2/2.3`
- **Rama:** `feature/modo-academico-respuesta-transitoria-ui` (desde `main` `9440bcb`)

---

## Qué se implementó

1. **Extensiones retrocompatibles de gráficos base (`ADR-002`, `SRS Sec. 2.2`, `RF-22`, `RF-24`):**
   - `src/components/charts/SPlaneChart.tsx`: soporte de prop opcional `highlightedSegments?: readonly (readonly Complex[])[]` (retrocompatible con `highlightedSegment`) para sombrear simultáneamente ambas ramas conjugadas del tramo de polos $s_{1,2}$ en Diseño Inverso sin líneas cruzadas espurias.
   - `src/components/charts/TimeResponseChart.tsx`: escalonamiento automático anti-solapamiento y halo blanco legible (`.ctrl-chart-label-halo`) para etiquetas de marcadores temporales ($t_r, t_c, t_p, t_s$).
2. **`SystemParamsDualMethodCard.tsx` (`RF-21`, `RF-23`, `SRS Sec. 2.1/2.2/2.3`, `CT-09`):**
   - Comparación paralela entre **Método 1 (Gráfico / Pitágoras en el plano $s$)** — con `SPlaneChart` trazando los polos, los vectores celestes punteados ($\sigma, \omega_d, \omega_n$) y el arco angular $\varphi$ — y **Método 2 (Igualación a la Forma Estándar)** con verificación de concordancia `≤ 10⁻¹²`.
   - Alerta pedagógica obligatoria de **polos desplazados del origen** (`data-transient-alert="displaced-poles"`, $\omega_n^2 = c \neq K$).
   - Tarjetas de $\omega_n, \zeta, \varphi, \omega_d, y(\infty) = P(0)$ preservando notación exacta (sin `uppercase` sobre letras griegas o minúsculas temporales).
   - Evaluación explícita del rango óptimo teórico ($0{,}4 < \zeta < 0{,}8$) y umbral práctico ($\zeta = 0{,}69$ para $S_p = 5\%$), más la **tabla verificada de los 5 regímenes de $\zeta$** (fórmula real sin $j$ en $\zeta > 1$) resaltando el régimen activo.
   - Insignia y desarrollo de `"Aproximación por Polos Dominantes"` cuando `mode === 'dominant-poles-approx'`.
3. **`TransientMetricsPanel.tsx` (`RF-22`, `RF-23`, `SUP-01`, `SUP-02`, `CT-09`, `CT-10`):**
   - Tarjetas de $y(\infty) = P(0)$, $t_r$ (`tᵣ = t_c / 2 · SUP-01`), $t_c$, $t_p$ ($y_{\text{máx}}$), $S_p / S_{p\%}$, $T$, $t_{s5\%} = 3T$, $t_{s2\%} = 4T$, $t_{s1\%} = 4{,}6T$ y $t_{sx\%}$.
   - Campo configurable $t_{sx\%}$ tolerante a coma y punto decimal (`SEC-01`), validación estricta $x\% \in (0, 100)$ (`SEC-04`) y accesos rápidos (`0,5%`, `3%`, `10%`).
   - Alertas pedagógicas obligatorias de inviabilidad de banda (`ts5-not-viable`, `ts2-not-viable`, `ts1-not-viable`), más aviso teórico de bloqueo de fórmulas de 2.º orden y medición numérica en sistemas de orden $> 2$ sin dominancia o con cero cercano (`SUP-02`).
   - Gráfico animado `TimeResponseChart` con marcadores, bandas centradas en $y(\infty)$ conmutables y leyenda fija `ChartLegendBar`.
4. **`InverseDesignPanel.tsx` (`RF-24`, `CU-11`, `CT-10`, `CT-11`, `CT-12`):**
   - Interfaz con 4 pestañas accesibles: *Por sobrepico $S_p$*, *Por rango de $K$*, *Por $\zeta$ y $\omega_n$ objetivo* (prellenada desde el polinomio característico de 2.º orden activo) y *Error estacionario nulo* ($P(0) = 1$ para $K$ o $H$, con botón opcional para ensayar `CT-12` $G = 750$).
   - Sombreado de las ramas conjugadas del tramo de polos $s_{1,2}$ en `SPlaneChart` (`highlightedSegments`), desarrollo paso a paso KaTeX, botón **"Aplicar al sistema activo"** (con selector `K medio` / `K mín` / `K máx` o `H`) y rechazo controlado de entradas inválidas ($S_p = 120\%$, $K_{\min} > K_{\max}$, no numéricos) sin mutar el store.
5. **`RespuestaTransitoriaModule.tsx` e integración diferida en `ModeWorkspaceShell.tsx` (`RF-03`, `RF-05`, `RNF-04`):**
   - Carga diferida (`React.lazy`, chunk `RespuestaTransitoriaModule` de `102.80 kB`), cabecera de resumen con control rápido de $K$, 3 pasos en `StepViewContainer` sin remontaje innecesario al variar `gainK` o cambiar de ejercicio, y suite TDD `TC-MA11-01`..`TC-MA11-03`.

---

## Archivos creados o modificados

- **Creados (5 archivos):**
  - `src/features/modo-academico/respuesta-transitoria/components/SystemParamsDualMethodCard.tsx`
  - `src/features/modo-academico/respuesta-transitoria/components/TransientMetricsPanel.tsx`
  - `src/features/modo-academico/respuesta-transitoria/components/InverseDesignPanel.tsx`
  - `src/features/modo-academico/respuesta-transitoria/RespuestaTransitoriaModule.tsx`
  - `tests/features/modo-academico/respuesta-transitoria.test.tsx`
- **Modificados (6 archivos):**
  - `src/components/charts/SPlaneChart.tsx` *(extensión retrocompatible `highlightedSegments` para ramas conjugadas de `RF-24`)*
  - `src/components/charts/TimeResponseChart.tsx` *(escalonamiento anti-solapamiento y halo en etiquetas de marcadores de `RF-22`)*
  - `src/features/nucleo-ui-navegacion/components/ModeWorkspaceShell.tsx` *(integración `React.lazy` de `RespuestaTransitoriaModule`)*
  - `docs/pruebas/matriz-trazabilidad.md`
  - `CHANGELOG.md`
  - `docs/STATUS.md`
- **Reporte:**
  - `docs/reportes/2026-12-30-modo-academico-respuesta-transitoria-ui.md`

---

## Supuestos aplicados

- **Aplicación de rango de $K$ en Diseño Inverso (`RF-24`):** Cuando el diseño inverso devuelve un intervalo $K_{\min} \le K \le K_{\max}$ (`by-overshoot-range` o `by-gain-range`), el botón *"Aplicar al sistema activo"* propone por defecto el punto medio $(K_{\min} + K_{\max})/2$ (garantizando pertenencia estricta al rango de sobrepico pedido) y permite elegir también `K mín` o `K máx` en un clic.
- **Prellenado de coeficientes en *Por $\zeta$ y $\omega_n$ objetivo*:** Los campos $b_0, c_0, b_K, c_K$ se inicializan automáticamente desde el polinomio característico mónico de 2.º orden activo para acelerar la verificación, manteniéndose totalmente editables para plantear bloques con $K_1, K_2, a$ o acoplamiento tacométrico `b_prod`.
- **Extensión de `SPlaneChart` y `TimeResponseChart`:** Se extendieron de forma 100% retrocompatible los dos componentes gráficos base (Módulo 1) para sombrear ambas ramas conjugadas del tramo de polos sin cruces diagonales y evitar superposición de etiquetas de marcadores cuando $t_r, t_c, t_p, t_s$ están próximos (como en `TP8-Ej2`).

---

## Cómo probarlo manualmente

1. Ejecutar `npm.cmd run dev` (o `npm.cmd run build` + `npm.cmd run preview`) y abrir la URL local en el navegador.
2. Ingresar a **Modo Académico / Aprendizaje** y abrir el módulo **05 Respuesta Transitoria** en la barra lateral.
3. En **Ejemplos**, seleccionar **TP5 - Ej. 7** ($K = 22$) y pulsar **Ver todo desarrollado**:
   - Verificar el doble método paralelo (Pitágoras con triángulo geométrico en el plano $s$ e Igualación a la forma estándar, $\omega_n = 5{,}66\text{ rad/s}$, $\zeta = 0{,}71$, $y(\infty) = 0{,}69$), la alerta de **Polos desplazados del origen**, la tabla de regímenes con **Subamortiguado** activo y la alerta de inviabilidad de **$t_{s5\%}$** ($S_{p\%} = 4{,}32\% < 5\%$).
4. En **Ejemplos**, seleccionar **TP8 - Ej. 2** ($K = 20$):
   - Comprobar $y(\infty) = 2{,}73$, $\omega_n = 4{,}69\text{ rad/s}$, $\zeta = 0{,}85$, $t_c = 1{,}06\text{ s}$, $t_p = 1{,}28\text{ s}$, $S_{p\%} = 0{,}59\%$, $t_r = 0{,}53\text{ s}$, $t_{s5\%} = 0{,}75\text{ s}$, $t_{s2\%} = 1\text{ s}$, $t_{s1\%} = 1{,}15\text{ s}$ y la alerta de inviabilidad **$S_{p\%} < 1\%$**.
   - Ingresar `0,5` en la banda configurable $t_{sx\%}$ y pulsar **Calcular banda** verificando $t_{s(0{,}5\%)} \approx 1{,}32\text{ s}$ (o `1,325 s` con 3 decimales).
   - En **Paso 3 (Diseño Inverso)**, con $7\% \le S_p \le 9\%$, pulsar **Calcular diseño inverso** verificando $0{,}61 \le \zeta \le 0{,}65$, $36{,}33 \le K \le 41{,}23$ y el tramo ámbar sombreado en `SPlaneChart`.
   - Pulsar **Aplicar al sistema activo** y verificar la actualización inmediata de $K \approx 38{,}78$, la desaparición de la alerta de inviabilidad y el redibujado de $y(t)$.
5. En **Ingreso directo** (modo `(c) Lazo cerrado P(s)`), probar `20/((s+10)*(s^2+2s+2))` (etiqueta **Aproximación por Polos Dominantes**) y luego `4/((s+2)*(s^2+2s+2))` (bloqueo de fórmulas de 2.º orden + aviso teórico + medición numérica).
6. Redimensionar la ventana a `768×1024` y confirmar apilado en 1 columna sin desbordamiento horizontal y leyendas `ChartLegendBar` visibles.

---

## Evidencia de verificación

### 1. Verificaciones locales (`npm.cmd`, post-ajustes visuales finales)
- **`npm.cmd run lint`**: `exit 0` (`0` errores, `0` warnings).
- **`npm.cmd run typecheck`**: `exit 0` (`tsc -b --noEmit` sin errores).
- **`npm.cmd run test:coverage`**: `exit 0` — **32/32 suites, 155/155 tests PASS** (`15.29 s`):
  - Cobertura global: `93.17%` Stmts / `86.61%` Branch / `90.87%` Funcs / `93.11%` Lines.
  - Cobertura `src/core/math/**/*.ts` (`RNF-06`): **32/32 archivos al 100% Stmts / 100% Branch / 100% Funcs / 100% Lines `perFile`**.
  - Suite nueva `tests/features/modo-academico/respuesta-transitoria.test.tsx`: `3/3` PASS (`TC-MA11-01`, `TC-MA11-02`, `TC-MA11-03`).
- **`npm.cmd run build`**: `exit 0` (`410 ms`, `130 modules transformed`, chunk diferido `RespuestaTransitoriaModule` de `102.80 kB` / `25.75 kB` gzip, `0` chunks `> 500 kB`, CSP productiva activa y `d3-vendor`/`xyflow-vendor` ausentes de `dist/index.html`).
- **`npm.cmd audit --audit-level=moderate`**: `exit 0` (`found 0 vulnerabilities`).
- **Autorrevisión estática de seguridad (sensible a mayúsculas):** `0` ocurrencias de `console.`, `eval(`, `new Function`, `dangerouslySetInnerHTML`, `: any`, `as any`, `TODO`, `FIXME`, `@ts-` en los archivos nuevos y modificados.

### 2. QA visual en `vite preview` (`http://localhost:4173/`)
- **Desktop `1280×720` (`TP5-Ej7` y `TP8-Ej2` + Diseño Inverso + Aplicar K):** PASS (`0` errores consola, `0` `.katex-error`, `0` peticiones externas de red, `0` desbordamiento horizontal; doble método paralelo, alerta de polos desplazados, tabla de regímenes, alertas de inviabilidad `t_s5%` y `S_p% < 1%`, sombreado de las 2 ramas conjugadas en `SPlaneChart` y actualización instantánea de $y(t)$ al aplicar $K = 38{,}78$).
- **Tablet `768×1024`:** PASS (sidebar auto-colapsado, apilado en 1 columna, `ChartLegendBar` y alertas legibles, `0` errores consola/`.katex-error`, `0` desbordamiento horizontal).
- **Corrección visual aplicada post-QA:** Se eliminó `text-transform: uppercase` en las etiquetas de tarjetas y títulos que contenían símbolos griegos o temporales (`ωₙ`, `ζ`, `φ`, `y(∞)`, `tᵣ`, `t_c`, `tₚ`, `t_s`) para preservar estrictamente la notación de `SRS Sec. 2.1`, y se compactaron las cajas KaTeX del doble método para reducir scroll interno en 2 columnas.

### 3. Validación CI en GitHub Actions
- **Workflow `CI` — Runs `#52821371315` (`8a6d99c`) y `#52821610222` (`c70ef9c`)** sobre `feature/modo-academico-respuesta-transitoria-ui`: **`completed / success`**:
  - `Lint, Typecheck, Tests, Build y Audit`: `success`.
  - `Escaneo de secretos (SEC-05)` (Gitleaks `v8.30.1`): `success`.

---

## Cierre de puerta de aprobación

- **Decisión del usuario (`2026-12-30`):** `APROBADO: respuesta-transitoria-ui` (puerta cerrada).
- **Integración:** Merge `--ff-only` a `main`, verificación de `CI` y `Deploy GitHub Pages` en `main` y limpieza de rama `feature/modo-academico-respuesta-transitoria-ui` (local y remota).

---

## No verificado

- Despliegue en producción (GitHub Pages): solo se ejecuta tras el merge aprobado a `main`.
- Verificación visual posterior al último ajuste CSS de remoción de `uppercase` en las tarjetas de parámetros/métricas (cambio estrictamente de clases Tailwind, verificado con `lint`, `typecheck`, `test:coverage` y `build` en verde).

---

## Riesgos o deuda técnica

- En `1280×720` con la barra lateral expandida simultáneamente, algunas fórmulas largas del doble método dentro de las 2 columnas pueden requerir scroll horizontal interno en su caja KaTeX (sin afectar el ancho del documento ni causar desbordamiento global).
- La nota informativa de Vitest sobre `32` entornos `jsdom` (`15.29 s` totales) se mantiene controlada y no bloqueante.

---

## Próximo paso propuesto

1. Esperar validación de GitHub Actions CI y revisión manual del usuario en la rama `feature/modo-academico-respuesta-transitoria-ui`.
2. Tras recibir `APROBADO: respuesta-transitoria-ui`, integrar en `main` (`--ff-only`) y esperar instrucción explícita para iniciar el **Módulo 12 (`modo-integrador`, `RF-25`, `CU-12`)** en la rama `feature/modo-academico-modo-integrador`.
