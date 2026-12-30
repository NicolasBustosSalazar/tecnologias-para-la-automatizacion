# Reporte de Pausa: `modo-academico` / Módulo 9 (`lugar-raices-ui`)

- **Fecha:** 2026-12-30
- **Requisitos cubiertos:** `RF-16`, `RF-17`, `RF-18`, `RF-19`, `RF-20`, `RF-03`, `RF-05`, `CU-09` (`FA-01`, `FE-01`), `CT-08`, `CT-10`, `RNF-01`, `RNF-03`, `RNF-04`, `RNF-06`, `SEC-01`, `SEC-02`, `SEC-04`, `ADR-001`, `ADR-002`
- **Rama:** `feature/modo-academico-lugar-raices-ui`

## Qué se implementó
1. **Extensión retrocompatible de `SPlaneChart.tsx` (`RF-16`, `RF-17`):**
   - Soporte opcional de `breakawayPoints` (diamantes ámbar `data-splane-element="breakaway-point"`), `jwCrossings` (diamantes púrpura `data-splane-element="jw-crossing"`), marcador de centroide $\sigma_a$ (`data-splane-element="asymptote-centroid"`) y atributo `data-splane-element="stability-regions"` sobre las regiones SPI/SPD.
2. **Lienzo interactivo sticky `RootLocusInteractiveCanvas.tsx` (`RF-16`..`RF-20`, `CU-09` FA-01):**
   - Gobierna declarativamente cada capa SVG mediante `visibleRules` (Regla 1 polos/ceros, Regla 2 segmentos eje real, Regla 3 asíntotas y $\sigma_a$, Regla 4 puntos de ruptura, Regla 5 regiones SPI/SPD y cruces $j\omega$, Regla 6 punto de prueba $s_1$, arcos angulares y vectores, Regla 7 ramas completas, vectores de distancia y polos de lazo cerrado en $K$ activo).
   - Al retroceder de una regla posterior a una anterior (ej. Regla 6 a Regla 4) las capas posteriores se remueven limpiamente del DOM SVG.
   - Habilita clic directo sobre el plano $s$ en Reglas 6–7 (`onPlaneClick`) y mantiene un encuadre estable entre pasos.
3. **Controles de Reglas 6 y 7 `TestPointControls.tsx` (`RF-18`, `RF-19`, `CT-08`, `CU-09` FE-01):**
   - Modalidad *prueba libre* con entradas $(\sigma, j\omega)$ tolerantes a coma y punto decimal (`SEC-01`, cota $|\cdot| \le 1000$) y modalidad *"Sugerir punto válido sobre el L.R."*.
   - Muestra el desglose angular $\sum\varphi_z - \sum\varphi_p$, habilita $K$ por módulo y verificación geométrica por distancias únicamente si $s_1 \in \text{LGR}$, y bloquea estrictamente el cálculo de $K$ (en Regla 6 y Regla 7) cuando $s_1 \notin \text{LGR}$.
4. **Panel de tramos y deslizador sincronizado `GainSliderSyncPanel.tsx` (`RF-20`, `RNF-01`, `CT-10`):**
   - Tabla de clasificación dinámica por tramos de $K$ incluyendo siempre la fila inicial con nota teórica para $K = 0$ y resaltado del tramo activo.
   - Deslizador interactivo de $K$, entrada numérica exacta y botones de salto rápido ($K = 0$, $K_{pr}$, $K_{\text{crit}}$, $K(s_1)$) sincronizados con `useControlStore.setGainK`.
   - Gráfica `TimeResponseChart` acoplada en tiempo real ($< 150\text{ ms}$) con manejo seguro de $K = 0$, alerta de TVF no aplicable en regímenes inestables/marginales y soporte de modo `GH_open_loop` asumiendo $H(s) = 1$ con aviso explícito.
5. **Orquestación UI `LugarRaicesModule.tsx` e integración diferida en `ModeWorkspaceShell.tsx` (`RF-16`, `RNF-04`):**
   - Layout responsivo de 2 columnas mediante `@container (width >= 46rem)` (`736 px` útiles: 2 columnas lado a lado en `1280×720` con sidebar abierto o plegado, apilado en 1 columna en tablet `768×1024`) con `StepViewContainer` a la izquierda y plano $s$ sticky a la derecha.
   - Memoización estructural de $G(s)H(s)$ por `openLoopKey` para evitar recomputar el LGR completo durante el arrastre del deslizador $K$ (`RNF-01`).
   - Carga diferida `React.lazy` (`LugarRaicesModule` de `56.24 kB`, sin precargar `d3-vendor` en Landing) manteniendo intactos los bloqueos `SUP-03`.
6. **Suite de integración `tests/features/modo-academico/lugar-raices.test.tsx` (`TC-MA09-01`..`TC-MA09-03`):**
   - Verifica reversibilidad Regla 1→6→4 y "Ver todo desarrollado" en `TP7-Ej1b` más cruce $j\omega$ en 3.er orden (`TC-MA09-01`), validación/sugerencia/bloqueo de $s_1$ y clic en el plano (`TC-MA09-02`), y sincronización del deslizador $K$ en `TP8-Ej2` en `< 150 ms` con exportación SVG (`TC-MA09-03`).

## Archivos creados o modificados
- **Creados (5 archivos):**
  - `src/features/modo-academico/lugar-raices/components/RootLocusInteractiveCanvas.tsx`
  - `src/features/modo-academico/lugar-raices/components/TestPointControls.tsx`
  - `src/features/modo-academico/lugar-raices/components/GainSliderSyncPanel.tsx`
  - `src/features/modo-academico/lugar-raices/LugarRaicesModule.tsx`
  - `tests/features/modo-academico/lugar-raices.test.tsx`
- **Modificados (6 archivos):**
  - `src/components/charts/SPlaneChart.tsx` *(extensión retrocompatible de marcadores de ruptura, centroide y cruces $j\omega$)*
  - `src/features/nucleo-ui-navegacion/components/ModeWorkspaceShell.tsx` *(carga `React.lazy` de `LugarRaicesModule` y ancho `max-w-6xl` para vista de 2 columnas)*
  - `tests/features/nucleo-ui-navegacion/landing-shell.test.tsx` *(`findByRole` para carga diferida `React.lazy` en `TC-01-03`, mismo patrón que `AUD-F1-07` en Módulo 3)*
  - `docs/pruebas/matriz-trazabilidad.md`
  - `CHANGELOG.md`
  - `docs/STATUS.md`
- **Reporte creado:**
  - `docs/reportes/2026-12-30-modo-academico-lugar-raices-ui.md`

## Supuestos aplicados
- El breakpoint de 2 columnas se implementó mediante CSS Container Queries (`@container` + `@[46rem]:`, `736 px` de ancho útil del contenedor del módulo) en lugar de `@media (min-width: 1280px)` puro, evitando que en escritorios Windows de `1280×720` la barra de scroll vertical (`~15–17 px`, dejando `~1264 px` de viewport) fuerce el colapso a 1 columna, y preservando el apilado en 1 columna en tablet `768×1024` (`~616 px` útiles).
- Cuando el usuario mueve el deslizador de $K$ estando en Reglas 1–6, se superponen temporalmente las ramas y polos de lazo cerrado para dar respuesta inmediata (`RF-20`); al volver a navegar entre pasos (`onStepChange`), dicha superposición se desactiva para preservar la reversibilidad estricta de `visibleRules` (`CU-09` FA-01).
- En modo de ingreso `(b) G(s)H(s)` sin separar $G(s)$ y $H(s)$, la gráfica temporal $y(t)$ del panel inferior asume realimentación unitaria $H(s) = 1$ con nota pedagógica explícita.

## Cómo probarlo manualmente
1. Ejecutar `npm.cmd run dev` (o `npm.cmd run build` seguido de `npx.cmd vite preview --port 4173`) y abrir la aplicación en el navegador.
2. Ingresar a **Modo Académico / Aprendizaje** → **04 Lugar de las Raíces** y seleccionar el ejemplo **`TP7-Ej1b`** ($G(s) = \frac{K}{s(s+4)}, H = 1$).
3. En escritorio (`1280×720`), confirmar el layout de 2 columnas (desarrollo paso a paso a la izquierda, plano $s$ sticky a la derecha). Avanzar de **Regla 1 a Regla 6** observando la aparición progresiva de capas y luego retroceder de **Regla 6 a Regla 4** confirmando la remoción limpia de las capas de Reglas 5 y 6.
4. En **Regla 6**, ingresar `Re(s₁) = -1`, `Im(s₁) = 1` y pulsar **"Evaluar punto s₁"**: verificar la suma angular $\neq \pm 180^\circ(2k+1)$ y el bloqueo estricto de $K$ (en Regla 6 y Regla 7). Luego pulsar **"Sugerir punto válido sobre el L.R."**: verificar $s_1 = -2 + j$, $-180^\circ$, $K = 5$ y los vectores celestes en Regla 7. Probar también hacer clic directamente sobre el plano $s$.
5. Cambiar al ejemplo **`TP8-Ej2`** ($G(s) = \frac{3K}{s^2+8s+2}, H = \frac{1}{3}$), revisar la tabla por tramos de $K$ (con nota teórica $K = 0$ y ruptura $K = 14$) y arrastrar el deslizador de $K$ de `10` a `20` verificando el desplazamiento fluido de los polos sobre las ramas ($-4 \pm j2{,}45$) y la actualización en vivo de $y(t)$ ($y(\infty) = 2{,}73$).
6. Redimensionar la ventana a **`768×1024`** y verificar el apilado en 1 columna sin desborde horizontal ni errores visuales.

## Evidencia de verificación
- **Lint (`npm.cmd run lint`):** exit `0` (`0` errores, `0` advertencias).
- **Typecheck (`npm.cmd run typecheck`):** exit `0`.
- **Tests y cobertura (`npm.cmd run test:coverage`):** exit `0` — **29/29 archivos de test, 142/142 tests en verde** (`14.34 s`):
  - Cobertura global: `93.45%` Stmts / `86.47%` Branch / `92.04%` Funcs / `93.35%` Lines.
  - Cobertura motor matemático (`src/core/math/**/*.ts`): **28/28 archivos en `100 | 100 | 100 | 100` `perFile`** (`RNF-06`).
  - Cobertura Módulo 9 (`src/features/modo-academico/lugar-raices/`): `LugarRaicesModule.tsx` (`86.66%` Stmts / `93.33%` Funcs), `RootLocusInteractiveCanvas.tsx` (`99.20%` Stmts / `100%` Funcs), `TestPointControls.tsx` (`88.73%` Stmts / `81.25%` Funcs), `GainSliderSyncPanel.tsx` (`78.12%` Stmts / `85.29%` Funcs).
  - Latencia deslizador `K` (`TC-MA09-03` en `TP8-Ej2` de `10` a `20`): `< 150 ms` verificada (`RNF-01`).
- **Build de producción (`npm.cmd run build`):** exit `0` (`404 ms`), `0` chunks `> 500 kB`:
  - `LugarRaicesModule-CjGG1J_H.js`: `56.24 kB` (`16.81 kB` gzip).
  - `d3-vendor-Dn7GPQ_2.js`: `63.99 kB` (`21.45 kB` gzip, aislado y sin precarga en Landing).
- **Auditoría de dependencias (`npm.cmd audit --audit-level=moderate`):** exit `0` (`found 0 vulnerabilities`).
- **Autorrevisión de diff e higiene estática:** `0` usos de `console.*`, `eval`, `new Function`, `dangerouslySetInnerHTML`, `TODO`/`FIXME` ni `eslint-disable`; KaTeX siempre con `trust: false` y `0` `.katex-error`.
- **QA visual E2E en `vite preview` (`http://127.0.0.1:4173/`):**
  - Landing: `d3-vendor` no cargado (`hasD3: false`), `0` errores de consola/página.
  - `1280×720` (sidebar abierto: contenedor `848,8 px`, 2 columnas lado a lado `422,69 px` + `406,11 px`, botón `Ayuda` en `1155,97 px` sin solapamiento; sidebar plegado: contenedor `1104,8 px`, 2 columnas `553,24 px` + `531,56 px`; `1920×1080`: `1152 px`, 2 columnas `577,31 px` + `554,69 px`): **PASS**.
  - Reversibilidad `TP7-Ej1b` Regla 1→6→4 (`pole=2, real-axis-segment=1, asymptote=2, breakaway-point=1` y `stability-regions=0, test-point=0, angle-arc=0, vector=0, loci-branch=0`), bloqueo en `s₁ = -1+j` (`-153,43°`), sugerencia `s₁ = -2+j` (`-180°`, `K = 5`), "Ver todo desarrollado" (`loci-branch=2, vector=2, closed-loop-pole=2, .katex-error=0`) y slider `TP8-Ej2` `K=10→20` (`s₁,₂ = -4 ± j2,45`, `y(∞) = 2,73`): **PASS**.
  - `768×1024` (tablet: `html.width = 752,8 px <= 768 px`, contenedor `616,8 px`, apilado en 1 columna, `0` `.katex-error`, `0` errores de consola): **PASS**.

## No verificado
- La medición pura dentro del hilo principal del navegador mediante `page.evaluate` + doble `requestAnimationFrame` no pudo ejecutarse desde el subagente de navegador por restricción de sandbox de su worker; la cota `RNF-01 < 150 ms` quedó verificada mediante prueba automatizada determinista en `TC-MA09-03` (`performance.now()`) y validada funcionalmente en el navegador real en `vite preview`.
- Despliegue en producción GitHub Pages (pendiente de aprobación explícita `APROBADO: lugar-raices-ui` y merge a `main`).

## Riesgos o deuda técnica
- Ningún riesgo bloqueante en el Módulo 9.
- Deuda técnica heredada no bloqueante del proyecto: `VACÍO-04` (entradas 12–13 de la tabla completa de Laplace pendientes de anexo de cátedra) y pluralización menor `"1 cambios"` en `src/core/math/routh/index.ts:313`.

## Próximo paso propuesto
- Revisión manual del usuario y emisión de **`APROBADO: lugar-raices-ui`** para integrar `feature/modo-academico-lugar-raices-ui` en `main`.
- Luego, iniciar el **Módulo 10 (`respuesta-transitoria-motor`, `RF-21`..`RF-24`)** en la rama `feature/modo-academico-respuesta-transitoria-motor`.
