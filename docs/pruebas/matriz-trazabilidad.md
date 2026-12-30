# Matriz de Trazabilidad de Pruebas (`RF / RNF -> Caso -> Test Automatizado`)

- **Proyecto:** Plataforma Web Interactiva — Tecnologías para la Automatización (ex Teoría de Control)
- **Versión del SRS:** `docs/SRS.md` (`v1.0.0` — Aprobado)
- **Fecha de actualización:** 2026-12-29
- **Plan activo (aprobado):** `docs/planes/2026-12-28-plan-nucleo-ui-navegacion.md` (`v1.0.0`; `RF-01`..`RF-05`, `RF-31`, `RNF-01`..`RNF-06`, `SEC-01`..`SEC-05`)
- **Estado de cobertura actual:** **6/31 RF completos (`RF-01`, `RF-02`, `RF-03`, `RF-04`, `RF-05`, `RF-31`)**; **Feature `nucleo-ui-navegacion` (Módulos 0 a 5 + remediación Etapa 5 `AUD-F1-01`..`AUD-F1-08`) aprobada e integrada en `main` con 78/78 tests pasando en 13 suites** (`TC-00-01`..`TC-00-04`, `TC-01-01`..`TC-01-05`, `TC-02-01`..`TC-02-06`, `TC-03-01`..`TC-03-05`, `TC-04-01`..`TC-04-03`, `TC-05-01`..`TC-05-04` + regresiones `AUD-F1-01`, `AUD-F1-02`, `AUD-F1-04`, `AUD-F1-07`, `AUD-F1-08`; **100%** de cobertura por archivo en `src/core/math/**`).

---

## 1. Matriz de Requisitos Funcionales (`RF-01` a `RF-31`)

| ID | Feature / Módulo | Caso de Uso | Caso(s) Testigo / Prueba base | Tipo previsto | Test automatizado | Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `RF-01` | `nucleo-ui-navegacion` / `shell-navegacion` (Mód. 1) | `CU-01` | `TC-01-01`, `TC-01-02`, `TC-01-03` (Landing Page, navegación sin recarga, Header segmentado) | Integración | `tests/features/nucleo-ui-navegacion/landing-shell.test.tsx` | **Pasa** |
| `RF-02` | `nucleo-ui-navegacion` / `shell-navegacion` (Mód. 3 + Etapa 5) | `CU-02`, `CU-03`, `CU-12`, `CU-15` | `TC-03-01`..`TC-03-05` + regresiones `AUD-F1-01` (`file.size <= 256 KB` previo a `file.text()`), `AUD-F1-04` (`blockDiagram.nodes[].data.expression`), `AUD-F1-07` (`print:hidden`) | Unitario + Integración | `tests/core/persistence/ctrlproj-schema.test.ts`, `tests/core/export/chart-export.test.ts`, `tests/features/nucleo-ui-navegacion/presets-and-io.test.tsx`, `tests/features/nucleo-ui-navegacion/landing-shell.test.tsx` | **Pasa** |
| `RF-03` | `nucleo-ui-navegacion` / `shell-navegacion` (Mód. 1) | `CU-04` | `TC-01-04`, `TC-01-05` (paso a paso vs. "Ver todo desarrollado" y límites) | Unitario + Integración | `tests/components/step-view-container.test.tsx` | **Pasa** |
| `RF-04` | `nucleo-ui-navegacion` / `radiografia-sistema` (Mód. 2, 4 + Etapa 5) | `CU-02`, `CU-03`, `CU-05`, `CU-06` | `TC-02-06` + `TC-04-03` + regresiones `AUD-F1-02` (finitud `openLoopGH`/`q(s)` + `ErrorBoundary`) y `AUD-F1-08` (hover en fracciones KaTeX) | Unitario + Integración | `tests/core/math/radiography.test.ts`, `tests/components/error-boundary.test.tsx`, `tests/features/nucleo-ui-navegacion/direct-input-radiography.test.tsx` | **Pasa** |
| `RF-05` | `nucleo-ui-navegacion` / `shell-navegacion` (Mód. 5) | `CU-04` | `TC-05-01` (botón flotante, 4 pestañas cerradas, navegación teclado/Escape sin mutar estado), `TC-05-02` (definición corregida Sec. 7, Laplace 1–11 y nota `VACÍO-04`), `TC-05-03` (`ChartLegendBar` plano $s$ y temporal con SVG `SRS Sec. 2.2`), `TC-05-04` (`HelpTrigger` fallback negativo y enlace positivo) | Unitario + Integración | `tests/features/nucleo-ui-navegacion/help-drawer.test.tsx`, `tests/components/chart-legend-bar.test.tsx` | **Pasa** |
| `RF-06` | `modo-academico` / `algebra-bloques` | `CU-05` | Edición bloques $G_i, H_i, aK$, superposición $N(s)$, validación topológica negativa (desconectados, lazos abiertos, den=0) | Unitario + Integración | *(Sin test)* | Sin test |
| `RF-07` | `modo-academico` / `algebra-bloques` | `CU-05` | `CT-01` ($G=K/(s+1), H_1=s, H_2=0{,}1$), `CT-12`, `CT-13`, reducción serie/paralelo/anidada paso a paso | Unitario | *(Sin test)* | Sin test |
| `RF-08` | `modo-academico` / `algebra-bloques` | `CU-06` | EDO $\ddot{y}+2\dot{y}+5y=5r \implies 5/(s^2+2s+5)$, rechazo EDO no lineal o grado $>8$ | Unitario | *(Sin test)* | Sin test |
| `RF-09` | `modo-academico` / `residuos-til` | `CU-07` | Factorización, completado de cuadrados $s^2+2s+5 \to [(s+1)^2+2^2]$, polo múltiple $(s+3)^2$, selector escalón/impulso | Unitario | *(Sin test)* | Sin test |
| `RF-10` | `modo-academico` / `residuos-til` | `CU-07` | `CT-02` (reales simples), `CT-03` (complejos con exclusión $s_1,s_2$), `CT-11` (polos múltiples $A_{ir}$), grado igual (constante $b$) | Unitario | *(Sin test)* | Sin test |
| `RF-11` | `modo-academico` / `residuos-til` | `CU-07` | Construcción $y(t)$ (TIL), alerta TVF no aplicable (polos en SPD o $j\omega$), animación con reproducir/pausar | Unitario + Integración | *(Sin test)* | Sin test |
| `RF-12` | `modo-academico` / `estabilidad-routh` | `CU-08` | 3 condiciones necesarias: reales, mismo signo, polinomio completo (casos positivos y negativos) | Unitario | *(Sin test)* | Sin test |
| `RF-13` | `modo-academico` / `estabilidad-routh` | `CU-08` | `CT-04` ($0<K<72$), `CT-06` (inestable $\forall K$, mín. inestab. $K<-373/15$ vs. físico $K>0$) | Unitario | *(Sin test)* | Sin test |
| `RF-14` | `modo-academico` / `estabilidad-routh` | `CU-08` | `CT-07` (`8a` caso $\varepsilon$, `8c` doble fila nula con polos dobles en $\pm j$ -> inestable) + renderizado cartel obligatorio Caso 2 | Unitario + Integración | *(Sin test)* | Sin test |
| `RF-15` | `modo-academico` / `estabilidad-routh` | `CU-08` | `CT-05` ($5r^3-11r^2+12r-5=0$, 3 polos en $(-1,0)$) + eje desplazado | Unitario + Integración | *(Sin test)* | Sin test |
| `RF-16` | `modo-academico` / `lugar-raices` | `CU-09` | `CT-08` (Reglas 1–4: $\sigma_a=-2$, ruptura $s=-2, K=4$) + reversibilidad limpia de capas (Regla 6 -> Regla 4) | Unitario + Integración | *(Sin test)* | Sin test |
| `RF-17` | `modo-academico` / `lugar-raices` | `CU-09` | $s^3+3s^2+2s+K=0 \implies K_{\text{crit}}=6, s=\pm j\sqrt{2}$; aviso "no corresponde" en 2.º orden sin cruce | Unitario | *(Sin test)* | Sin test |
| `RF-18` | `modo-academico` / `lugar-raices` | `CU-09` | `CT-08` con $s_1=-2+j \implies -180^\circ, K=5$; rechazo de $s_1$ fuera del LGR; sugerencia válida en $n=2$ y $n \ge 3$ | Unitario + Integración | *(Sin test)* | Sin test |
| `RF-19` | `modo-academico` / `lugar-raices` | `CU-09` | Verificación por distancias $K=\prod d_p/\prod d_z$ coincidente con `RF-18` ($\le 10^{-6}$) | Unitario | *(Sin test)* | Sin test |
| `RF-20` | `modo-academico` / `lugar-raices` | `CU-09` | Tabla por tramos de $K$ (nota $K=0$), slider $K$ sincronizado con polos y $y(t)$ ($< 150\text{ ms}$) | Integración | *(Sin test)* | Sin test |
| `RF-21` | `modo-academico` / `respuesta-transitoria` | `CU-10` | `CT-09` ($\omega_n=5{,}656854, \zeta=0{,}707107, y(\infty)=0{,}6875$), doble método, alerta polos desplazados y tabla de $\zeta$ | Unitario | *(Sin test)* | Sin test |
| `RF-22` | `modo-academico` / `respuesta-transitoria` | `CU-10` | `CT-10` ($K=20 \implies y(\infty)=2{,}727273, t_c=1{,}058231, t_p=1{,}282550, S_{p\%}=0{,}591538\%, t_r=0{,}529115, t_s$ y alerta $S_{p\%}<1\%$) | Unitario | *(Sin test)* | Sin test |
| `RF-23` | `modo-academico` / `respuesta-transitoria` | `CU-10`, `CU-15` | Orden 3 dominante ($-1\pm j, -10 \to$ cociente $10\ge 5$), no dominante ($-1\pm j, -2 \to$ numérico) y cero cercano (`SUP-02`) | Unitario | *(Sin test)* | Sin test |
| `RF-24` | `modo-academico` / `respuesta-transitoria` | `CU-11` | `CT-10` ($7\%\le S_p\le 9\% \implies 36{,}330483\le K\le 41{,}234937$), `CT-12` ($H=749/750$), `CT-11` ($K=9$) | Unitario | *(Sin test)* | Sin test |
| `RF-25` | `modo-academico` / `modo-integrador` | `CU-12` | Flujo completo encadenado de `TP8-Ej2` y exportación PDF / `.ctrlproj` | Integración / E2E | *(Sin test)* | Sin test |
| `RF-26` | `modo-simulacion-control` / `estrategias-control` | `CU-13` | $K_p=2 \iff P=50\%$, $0{,}5\text{ rep/min} \iff 2\text{ min/rep}$, ON/OFF $\{0,100\}$, anticipo PD $T_d$, suma P+I+D $= u$ | Unitario | *(Sin test)* | Sin test |
| `RF-27` | `modo-simulacion-control` / `estrategias-control` | `CU-13` | Actualización de $C(s)G_p(s)$ y mini plano $s$ ($<150\text{ ms}$); aviso no lineal en ON/OFF | Integración | *(Sin test)* | Sin test |
| `RF-28` | `modo-simulacion-control` / `escenarios-fisicos` | `CU-14` | AC Convencional oscila $22\text{--}26\,^\circ\text{C}$; Inverter estabiliza $24\pm 0{,}1\,^\circ\text{C}$; ahorro en régimen $\ge 20\%$ | Unitario + Integración | *(Sin test)* | Sin test |
| `RF-29` | `modo-simulacion-control` / `escenarios-fisicos` | `CU-15` | 6 escenarios (brazo $K=9$, soldadura $K_{\text{crit}}=5$ con $N(s)$, explorador, intercambiador, cinta, analogías) | Unitario + Integración | *(Sin test)* | Sin test |
| `RF-30` | `modo-simulacion-control` / `escenarios-fisicos` | `CU-15` | Transferencia "Abrir en Modo Académico" de soldadura (orden 3) aplicando `RF-23` | Integración / E2E | *(Sin test)* | Sin test |
| `RF-31` | `nucleo-ui-navegacion` / `shell-navegacion` (Mód. 2 y 4) | `CU-03` | `TC-02-02`..`TC-02-05` (parser seguro `SEC-01`, límites `SEC-04`), `TC-04-01` (4 modos `a`/`b`/`c`/`d`, vista previa KaTeX, bloqueo de módulos `SUP-03`, ida/vuelta `.ctrlproj`), `TC-04-02` (rechazo `s^^2`, `alert(1)`, `s^9+1`, `=` fuera de modo `d`, `K` inválido) | Unitario + Integración | `tests/core/math/parser.test.ts`, `tests/features/nucleo-ui-navegacion/direct-input-radiography.test.tsx` | **Pasa** |

---

## 2. Matriz de Requisitos No Funcionales y Seguridad (`RNF-01`..`RNF-06`, `SEC-01`..`SEC-05`)

| ID | Criterio medible | Verificación prevista | Test automatizado | Estado |
| :--- | :--- | :--- | :--- | :--- |
| `RNF-01` | Recálculo y renderizado en sliders $< 150\text{ ms}$ hasta orden 6 | `TC-02-06` (benchmark puro orden 6 $< 5\text{ ms}$ pasa) + `TC-04-03` (recálculo reactivo UI ante cambio de `K` $< 150\text{ ms}$ pasa) + benchmarks en features futuras | `tests/core/math/radiography.test.ts`, `tests/features/nucleo-ui-navegacion/direct-input-radiography.test.tsx` (**Pasan**) | Parcial (Mód. 2 y 4 pasan) |
| `RNF-02` | Precisión `float64`, tolerancia relativa $\le 10^{-6}$ frente a `CT-01`..`CT-13` | `TC-02-01` (base polinómica/paramétrica `CT-01`/`CT-10` con error relativo $\le 10^{-12}$ pasa) + suites CT en `modo-academico` | `tests/core/math/polynomial.test.ts` (**Pasa**) | Parcial (Mód. 2 pasa) |
| `RNF-03` | Estética Material Design 3, *Inter* + *KaTeX*, alto contraste, leyendas visibles | `TC-00-01`, `TC-01-01`, `TC-04-03`, `TC-05-03` (`ChartLegendBar` SVG `SRS Sec. 2.2`) pasan + verificación visual completa de `nucleo-ui-navegacion` | `tests/smoke/katex-security.test.tsx`, `tests/features/nucleo-ui-navegacion/landing-shell.test.tsx`, `tests/features/nucleo-ui-navegacion/direct-input-radiography.test.tsx`, `tests/components/chart-legend-bar.test.tsx` (**Pasan**) | **Pasa** (`nucleo-ui-navegacion`) |
| `RNF-04` | Responsividad $\ge 1280\times 720$ y $\ge 768\text{ px}$ | Regresión `AUD-F1-08` (sidebar colapsado en tablet `< 1024 px` y `Decimales UI` accesible) + verificación visual E2E en `1280×720` y `768×1024` sin desbordamiento ni solapamientos | `tests/features/nucleo-ui-navegacion/landing-shell.test.tsx` + E2E `vite preview` (**Pasan**) | **Pasa** (`nucleo-ui-navegacion`) |
| `RNF-05` / `SEC-01` | Parser seguro sin `eval`/`Function`; rechazo payloads y gramática contextual cerrada | `TC-00-03` (ESLint `no-eval`/`no-implied-eval`/`no-new-func`) + `TC-02-03`, `TC-02-05` (motor) + `TC-04-02` (integración UI rechazo `alert(1)`, `s^^2`, `=` fuera de modo `d`) | `tests/smoke/katex-security.test.tsx`, `tests/core/math/parser.test.ts`, `tests/features/nucleo-ui-navegacion/direct-input-radiography.test.tsx` (**Pasan**) | **Pasa** |
| `SEC-02` | `KaTeX` con `trust: false` y `escapeLatexText` para texto de usuario | `TC-00-02` (`TC-00-02a`, `TC-00-02b`) + `TC-04-03b` (`SemanticTooltipFormula` bloquea `\href{javascript:...}` con `trust: false`) | `tests/smoke/katex-security.test.tsx`, `tests/features/nucleo-ui-navegacion/direct-input-radiography.test.tsx` | **Pasa** |
| `SEC-03` | Validación estricta `.ctrlproj` y `localStorage` ($\le 256\text{ KB}$, sin `NaN`/`Infinity`/`__proto__`) | `TC-03-03`, `TC-03-04` (esquema lista blanca, rechazo `__proto__`/`constructor`/`prototype`, `NaN`/`Infinity`, recuperación de corrupción) | `tests/core/persistence/ctrlproj-schema.test.ts` | **Pasa** |
| `SEC-04` | Límites duros: longitud $\le 256$, paréntesis $\le 16$, grado $\le 8$, `blockDiagram` $\le 50$ nodos / $100$ aristas, RK4 $\le 50\,000$ pasos | `TC-02-04` (parser) + `TC-03-03` (`.ctrlproj` $\le 256\text{ KB}$, nodos $\le 50$, aristas $\le 100$, cota RK4 $\le 50\,000$); resta runtime integrador RK4 en simulación | `tests/core/math/parser.test.ts` (**Pasa**), `tests/core/persistence/ctrlproj-schema.test.ts` (**Pasa**) | Parcial (parser y `.ctrlproj` pasan) |
| `RNF-06` / `SEC-05` | Cobertura unitaria 100% en `src/core/math/`; `npm audit` + escaneo secretos en CI | `TC-00-04` + umbral estricto 100% `perFile` en `src/core/math/**/*.ts` en verde (8/8 archivos al 100% líneas/ramas/funciones/sentencias) + `npm audit` 0 vuln | `.github/workflows/ci.yml`, `tests/core/math/*.test.ts` (**Pasan**) | **Pasa** (`RNF-06` y `SEC-05`) |

---

## 3. Casos Testigo Diferidos a Fase 2

| ID | Referencia | Estado |
| :--- | :--- | :--- |
| `CT-14` | 5.ª Clase TP4 Ej. 5b ($P(s)=9/(s+3)^2$, entrada rampa $1/s^2$) | Diferido a Fase 2 (`docs/SRS.md` Sección 1.3) |

---

## 4. Resumen de Cobertura (Estado al `2026-12-29`, Feature `nucleo-ui-navegacion` aprobada e integrada en `main`)

- **Implementados y pasando:** **6/31 RF completos (`RF-01`, `RF-02`, `RF-03`, `RF-04`, `RF-05`, `RF-31` — 100% de la feature `nucleo-ui-navegacion`)**, **4/5 controles `SEC` completos (`SEC-01`, `SEC-02`, `SEC-03`, `SEC-05`)**, `RNF-03`, `RNF-04` (para `nucleo-ui-navegacion`), `RNF-06` activo al 100% por archivo en `src/core/math/**`, y avance parcial en `RNF-01`, `RNF-02`, `SEC-04` (`78/78` tests pasando en `13` suites).
- **Planificados en `docs/planes/2026-12-28-plan-nucleo-ui-navegacion.md` (`v1.0.0`):** **0 RF pendientes** (`APROBADO: feature nucleo-ui-navegacion` integrado en `main`).
- **Pendientes de planificar (features futuras):** **25/31 RF** (`RF-06`..`RF-30`).
