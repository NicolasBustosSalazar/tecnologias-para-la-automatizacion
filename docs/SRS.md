# Especificación de Requerimientos de Software (SRS)

**Proyecto:** Plataforma Web Interactiva — Tecnologías para la Automatización (ex Teoría de Control)\
**Versión:** 1.0.0\
**Fecha:** 2026-12-27\
**Estado:** Aprobado (`APROBADO: requisitos` — Etapa 1 cerrada; pendiente `APROBADO: diseño` y `APROBADO: plan`)\
**Precedencia documental:** Conforme a las Reglas Globales de Ingeniería de Software y `.agents/rules/proyecto.md`, este documento (`docs/SRS.md`) prevalece sobre `docs/referencia/vision-y-funcionamiento-completo.md`, el cual queda únicamente como referencia contextual. Ninguna implementación puede iniciar sin aprobación explícita de Diseño y Plan.

## Historial de revisiones

| Versión | Fecha | Autor | Descripción del cambio |
| :--- | :--- | :--- | :--- |
| 0.1.0-draft | 2026-12-27 | Equipo de proyecto | Borrador inicial consolidado a partir de la Visión Final y el material de cátedra. |
| 0.2.0-draft | 2026-12-27 | Equipo de proyecto | Corrección integral post-auditoría: restauración de 12 encabezados, corrección de CT-06 y CT-07, formalización de fase/signos en residuos y centroide en coordenadas, valores exactos para RNF-02, métricas respecto de $y(\infty)$, ingreso directo de expresiones, polos múltiples en MVP (TP4), ecuaciones de P/PI/PD/PID y plantas de simulación, cálculo de $N(s)$, catálogo precargado, exportación, ayuda y sección Fuera de alcance. |
| 0.3.0-draft | 2026-12-27 | Equipo de proyecto | Restauración de encabezados (RF-06, 11, 13, 18, 20, 27 y sección 2.2); corrección de valores en CT-10 y RF-22; unificación de $t_r$ y $t_{s1\%}$; modelo de consumo y sintonía en RF-28; unidades de $u(t)$ y planta térmica de RF-26/RF-29; precisiones en RF-23, RF-26 y RF-31; registro de vacíos y supuestos. |
| 0.4.0-draft | 2026-12-27 | Equipo de proyecto | Contraste con las clases de Función de Transferencia Aplicada (5.ª, TP4) y Transformada de Laplace; cartel obligatorio para filas completas de ceros; exclusión de las Clases 1 a 3 como fuente; casos `CT-12` a `CT-14`; Inverter con PID; registro de errores del material de cátedra (Sección 7). |
| 0.5.0-draft | 2026-12-27 | Equipo de proyecto | Cierre de `VACÍO-03` tras contraste verificado con las Clases 4 y 6 a 9; acotación de `SUP-07` solo a la cinta transportadora (parámetro $a=5$ de soldadura verificado en 7.ª Clase Ej. 10); explicitación de la ley PID con signo positivo en la derivada sobre la medición en `RF-28`. |
| 0.5.1-draft | 2026-12-27 | Auditoría (`/adoptar-proyecto`) | Migración sin alterar criterios a la ruta canónica `docs/SRS.md`; restauración de 5 encabezados perdidos en el borrador raíz (`RF-11`, `RF-13`, `RF-18`, `RF-20`, `RF-27`); incorporación de Sección 8 con estado de auditoría (`Confirmado` / `Inferido`), prioridades tentativas (`Inferido`) y enlace a la matriz de trazabilidad (`docs/pruebas/matriz-trazabilidad.md`). |
| 1.0.0 | 2026-12-27 | Equipo de proyecto | Aprobación formal de Etapa 1 (`APROBADO: requisitos`): confirmación explícita de `SUP-01`..`SUP-07`, títulos restaurados (`RF-11`, `RF-13`, `RF-18`, `RF-20`, `RF-27`) y prioridades `P0`/`P1` de la Sección 8. |

---

## 1. Introducción y Alcance

### 1.1 Propósito

Definir de forma verificable los requisitos funcionales (RF), requisitos no funcionales (RNF), convenciones de dominio, modelos matemáticos y criterios de aceptación para una plataforma web educativa y de simulación que cubre los contenidos teórico-prácticos de la asignatura **Tecnologías para la Automatización (ex Teoría de Control)**.

Debido a la transición curricular entre planes de estudio, la plataforma adopta como denominación oficial **Tecnologías para la Automatización** y mantiene **(ex Teoría de Control)** como referencia explícita en la portada, el encabezado y la documentación.

### 1.2 Taxonomía del Sistema

El sistema se organiza bajo la jerarquía obligatoria `Feature > Módulo > Funcionalidad`:

1. **Feature `nucleo-ui-navegacion`:**
   * Módulo `shell-navegacion`: Landing Page, Header persistente con cambio de modo, estado compartido, ingreso directo de expresiones, exportación/importación y ayuda contextual.
   * Módulo `radiografia-sistema`: Panel transversal con las cuatro expresiones nodales del sistema activo.
2. **Feature `modo-academico`:**
   * Módulo `algebra-bloques`: Editor visual de diagramas de bloques, reducción canónica paso a paso, cálculo con perturbaciones $N(s)$ y entrada alternativa por EDO.
   * Módulo `residuos-til`: Factorización, completado de cuadrados, cálculo de residuos (gráfico para simples/complejos y analítico para polos múltiples), TIL y respuesta temporal $y(t)$.
   * Módulo `estabilidad-routh`: Clasificación de polos, condiciones necesarias, tabla de Routh, intervalos de $K$, mínima inestabilidad, casos especiales y desplazamiento de eje.
   * Módulo `lugar-raices`: Trazado interactivo y reversible de las 7 reglas de la cátedra (grado 2 y grado $n \ge 3$).
   * Módulo `respuesta-transitoria`: Parámetros del sistema, métricas temporales referidas a $y(\infty)$, política para grado $> 2$ y diseño inverso.
   * Módulo `modo-integrador`: Flujo continuo estilo TP8 encadenando los módulos anteriores sobre un mismo ejercicio.
3. **Feature `modo-simulacion-control`:**
   * Módulo `estrategias-control`: Calculadoras y simuladores de control ON/OFF, P, PI, PD y PID con leyes matemáticas explícitas.
   * Módulo `escenarios-fisicos`: Plantas animadas acopladas al plano $s$ y a $y(t)$ (caso insignia: Aire Acondicionado Convencional vs. Inverter).

### 1.3 Alcance MVP vs. Fase 2

* **Incluido en MVP:** Todos los módulos listados en 1.2 con resolución guiada paso a paso, botón "Ver todo desarrollado", polos reales múltiples por método analítico (TP4 Ej. 5) e ingreso directo de expresiones algebraicas.
* **Diferido a Fase 2 (fuera del MVP, arquitectura preparada):**
  * Modo Práctica / Autoevaluación con ocultamiento de resultados y validación de respuestas ingresadas por el alumno.
  * Entrada rampa ($1/s^2$) en `residuos-til`, incluida su representación con doble cruz en el origen. El TP4 Ej. 5b la utiliza; el caso de prueba es `CT-14`.

### 1.4 Fuera de Alcance (MVP)

* Autenticación, cuentas de usuario, roles o persistencia en base de datos remota/nube (solo persistencia local en navegador vía `localStorage` y exportación/importación en archivo JSON).
* Optimización para pantallas móviles estrechas ($< 768\text{ px}$); soporte limitado a escritorio y tablet en navegadores modernos (Chrome, Edge, Firefox, Safari en versiones actuales).
* Polinomios de grado $n > 8$ o coeficientes simbólicos complejos.
* Sistemas con retardo puro $e^{-\tau s}$, sistemas no lineales generales (salvo el control ON/OFF con banda muerta) y sistemas MIMO (múltiples entradas / múltiples salidas).
* Infraestructura de despliegue productivo o servicios pagos con costo recurrente.

---

## 2. Convenciones de Dominio y Reglas de Cátedra (Obligatorias)

Todo cálculo, texto de interfaz y gráfico debe respetar estrictamente estas reglas. Queda prohibido sustituirlas por convenciones genéricas de bibliografía externa. Única excepción: cuando el material de cátedra contiene un error matemático verificado, prevalece el resultado correcto y la diferencia se registra en la Sección 7.

### 2.1 Notación Matemática y Métricas Temporales

* Función de transferencia de lazo cerrado: $P(s) = \frac{Y(s)}{R(s)} = \frac{G(s)}{1 + G(s)H(s)}$.
* Entrada escalón unitario: $1(t)$ (equivalente a $1$ para $t \ge 0$).
* Polos complejos conjugados: expresados mediante completado de cuadrados $[(s+\sigma)^2 + \omega^2]$ y pares ordenados $(-\sigma; \pm j\omega)$.
* Valor final de régimen estacionario ante escalón unitario: $y(\infty) = P(0) = \lim_{s \to 0} s \cdot Y(s)$ (cuando el sistema es estable). Todas las métricas temporales se definen respecto de $y(\infty)$ y no asumiendo $y(\infty) = 1$:
  * $t_r$: **Tiempo de Retardo**, definido por convención de cátedra como $t_r = t_c / 2$. No se mide como el cruce real por $0{,}5 \cdot y(\infty)$, que en general ocurre en otro instante (ver `SUP-01`).
  * $t_c$: **Tiempo de Crecimiento** (instante del primer cruce por $y(\infty)$; en 2.º orden subamortiguado $t_c = \frac{\pi - \varphi}{\omega_d}$).
  * $t_p$: Tiempo Pico ($\frac{\pi}{\omega_d}$).
  * $S_p$ / $S_{p\%}$: Sobrepico máximo relativo a $y(\infty)$: $S_p = \frac{y_{\max} - y(\infty)}{y(\infty)} = e^{-\frac{\zeta\pi}{\sqrt{1-\zeta^2}}}$, $S_{p\%} = S_p \cdot 100\%$.
  * $T$: Constante de tiempo ($\frac{1}{\zeta\omega_n}$).
  * Bandas de establecimiento centradas en $y(\infty) \cdot (1 \pm x\%)$. Para las bandas fijas se usan los factores de cátedra $t_{s5\%} = 3T$, $t_{s2\%} = 4T$ y $t_{s1\%} = 4{,}6T$. La fórmula logarítmica $t_{sx\%} = \frac{\ln(x\%)}{-\zeta\omega_n}$ (con $x\%$ en decimal) se usa solo en el campo configurable.

### 2.2 Código de Colores Semántico

Alineado con las diapositivas de clase y sincronizado entre ecuaciones y gráficos:

| Elemento | Símbolo / Color | Aplicación |
| :--- | :--- | :--- |
| Polos reales y de lazo abierto/cerrado | Triángulo rojo ($\triangle$) | Denominador de $P(s)$, ecuación característica y plano $s$. |
| Polos complejos conjugados | Triángulo rojo ($\triangle$) + etiqueta púrpura para $\pm j\omega$ | Completado de cuadrados y pares ordenados en plano $s$. |
| Ceros del sistema | Círculo naranja / marrón-naranja ($\circ$) | Numerador de $G(s)$ o $Y(s)$ y plano $s$. |
| Polo(s) de entrada en el origen | Cruz negra / gris pizarra ($\times$) | Término $1/s$ en $Y(s)$ y marca fija en $(0,0)$. |
| Vectores de distancia y líneas auxiliares | Celeste punteado | Residuos gráficos, Reglas 6 y 7, proyecciones. |
| Asíntotas del LGR | Rojo punteado (o gris oscuro en contraste) | Rectas desde $\sigma_a$ con ángulos $\pm 180^\circ(2k+1)/(n-m)$. |
| Ganancia del sistema ($K, K_1, K_2$) | Azul eléctrico / Índigo | Bloques, numeradores, controles deslizantes. |
| Polinomio y Ecuación Característica | Naranja ámbar | Radiografía del Sistema, cabecera de Routh, LGR. |
| Parámetros geométricos ($\omega_n, \zeta, \varphi, \sigma_a$) | Cian / Azul petróleo | Hipotenusa radial, arcos angulares, tarjetas métricas. |
| Parámetros temporales y bandas ($t_r, t_c, t_p, S_p, t_s$) | Verde azulado / Teal | Marcadores sobre $y(t)$ y bandas $\pm 5\%, \pm 2\%, \pm 1\%$. |

### 2.3 Alertas Pedagógicas Obligatorias

1. **Polos desplazados del origen:** Cuando ningún polo de lazo abierto está en el origen, con polos en $-a_1$ y $-a_2$, $c = K + a_1 a_2 \implies \omega_n^2 = c \neq K$ y $\omega_n \neq \sqrt{K}$. El sistema debe mostrar una alerta visible.
2. **Inviabilidad de banda de establecimiento:** Cuando $S_p$ es menor que la banda evaluada (ej. $\zeta > 0{,}69$ implica $S_p < 5\%$, por lo que $t_{s5\%}$ no es viable), el sistema debe notificarlo y recomendar la banda del $2\%$.
3. **Rango analítico vs. conceptual en Routh:** Distinguir siempre el intervalo algebraico obtenido de la tabla de la restricción física/conceptual ($K > 0$), sin afirmar estabilidad cuando el sistema es inestable para todo $K$.
4. **Fila completa de ceros en Routh:** Mostrar un cartel explícito de caso especial (`RF-14`).

---

## 3. Requerimientos Funcionales (RF)

### 3.1 Feature `nucleo-ui-navegacion`

#### `RF-01` Landing Page y Selección de Modo

* **Módulo:** `shell-navegacion`
* **Descripción:** Presentar una pantalla de inicio con el título oficial de la asignatura y dos tarjetas interactivas principales: "Modo Académico / Aprendizaje" y "Modo Aplicación / Simulación".
* **Criterios de aceptación:**
  * Al hacer clic en cualquiera de las dos tarjetas, la aplicación navega al modo correspondiente sin recargar la página.
  * El encabezado persistente (Header) muestra un selector segmentado que permite conmutar entre ambos modos conservando el sistema matemático activo.

#### `RF-02` Estado Global Compartido, Catálogo Precargado y Exportación

* **Módulo:** `shell-navegacion`
* **Descripción:** Mantener un estado centralizado del sistema activo ($G(s), H(s), K, P(s)$, ecuación característica, polos, ceros y entrada) compartido entre módulos, persistido localmente en `localStorage`, con exportación/importación en JSON (`.ctrlproj`), descarga de gráficos (SVG/PNG) y resumen imprimible (PDF vía navegador).
* **Catálogo precargado obligatorio (menú del Header):**
   1. `TP3-Ej5`: $P(s) = \frac{15(s+2)}{(s+3)(s+10)}$ (residuos polos reales simples).
   2. `TP3-Ej8`: $G = \frac{K}{s+1}$, $H_1 = s$, $H_2 = 0{,}1$ (álgebra de bloques anidados).
   3. `TP3-Ej9`: $P(s) = \frac{10(s+2)}{(s+4)(s^2+2s+5)}$ (residuos polo complejo).
   4. `TP4-Ej5`: $P(s) = \frac{K}{(s+3)^2}$ (brazo robot, polo múltiple $K=9$).
   5. `TP5-Ej7`: $G(s) = \frac{K}{s^2+8s+10}, H=1$ (vehículo explorador, $K=22$).
   6. `TP6-Ej2a`: $s^3+6s^2+12s+K=0$ (Routh rango de $K$).
   7. `TP6-Ej4`: $5s^3+4s^2+5s+1=0$ (Routh desplazamiento de eje en $-1$).
   8. `TP6-Ej6`: $3s^4+s^3+5s^2+12s+1+15K=0$ (Routh mínima inestabilidad).
   9. `TP6-Ej8a` y `TP6-Ej8c`: Casos especiales de Routh ($\varepsilon$ y fila de ceros).
  10. `TP7-Ej1b`: $G(s) = \frac{K}{s(s+4)}, H=1$ (LGR 2.º orden con polo en el origen).
  11. `TP8-Ej2`: $G(s) = \frac{3K}{s^2+8s+2}, H=\frac{1}{3}$ (ejercicio integrador completo).
* **Criterios de aceptación:**
  * Al seleccionar un ejemplo del catálogo, se cargan sus parámetros exactos y se actualiza el estado global.
  * Un archivo `.ctrlproj` exportado puede reimportarse restaurando el mismo sistema y parámetros.

#### `RF-03` Control de Visualización Paso a Paso vs. Vista Completa

* **Módulo:** `shell-navegacion`
* **Descripción:** En el Modo Académico, cada módulo de resolución muestra un paso activo a la vez por defecto, con un botón superior "Ver todo desarrollado" que despliega todos los pasos simultáneamente.
* **Criterios de aceptación:**
  * Por defecto solo se renderiza expandido el paso actual; el usuario puede avanzar, retroceder o saltar a cualquier paso anterior sin perder los datos ingresados.
  * Al activar "Ver todo desarrollado", se muestran todas las tarjetas en orden y se puede volver al modo paso a paso sin pérdida de estado.

#### `RF-04` Componente Transversal "Radiografía del Sistema"

* **Módulo:** `radiografia-sistema`
* **Descripción:** Mostrar en un panel fijo (al cierre de `algebra-bloques` y colapsable en la cabecera de `estabilidad-routh`, `lugar-raices` y `respuesta-transitoria`) las cuatro expresiones del sistema activo con código de colores semántico: F.T. de Lazo Abierto $G(s)H(s)$, F.T. de Lazo Cerrado $P(s)$, Polinomio Característico $q(s)$ y Ecuación Característica $1 + G(s)H(s) = 0$.
* **Criterios de aceptación:**
  * Las cuatro expresiones se actualizan reactivamente ante cualquier cambio en $G(s)$, $H(s)$ o $K$.
  * Pasar el cursor sobre cada término coloreado muestra su nombre técnico mediante tooltip.

#### `RF-05` Sistema de Ayuda Contextual, Leyendas Fijas y Manual

* **Módulo:** `shell-navegacion`
* **Descripción:** Proveer un botón flotante en la esquina inferior derecha que abre un panel lateral con 4 pestañas de contenido cerrado: (1) *Guía de pantalla actual*, (2) *Formulario oficial de cátedra* (tablas de Laplace, Routh, 7 Reglas del LGR y Respuesta Transitoria), (3) *Mapa conceptual de conexiones entre módulos*, y (4) *Errores frecuentes y alertas*. Incluir íconos `?` junto a cada regla/parámetro y una barra de leyenda fija al pie de cada gráfico.
* **Criterios de aceptación:**
  * Abrir y cerrar el panel de ayuda no altera el estado del cálculo en curso.
  * La ayuda define la respuesta transitoria como la parte que tiende a cero cuando $t \to \infty$, y la estacionaria como la parte que permanece (ver Sección 7).
  * Todos los gráficos del plano $s$ y del plano temporal muestran su barra de leyenda visible con los símbolos de la Sección 2.2.

#### `RF-31` Ingreso Directo de Expresiones Algebraicas

* **Módulo:** `shell-navegacion`
* **Descripción:** Permitir ingresar un sistema directamente por teclado (sin pasar por el editor visual de bloques) seleccionando uno de cuatro modos de entrada: (a) par $G(s)$ y $H(s)$, (b) lazo abierto $G(s)H(s)$, (c) lazo cerrado $P(s)$, o (d) polinomio característico $q(s)$ para análisis directo en Routh.
* **Criterios de aceptación:**
  * Valida sintaxis mediante parser seguro (`RNF-05`), rechaza grado $n > 8$ o expresiones mal formadas con mensaje claro y actualiza el estado global (`RF-02`) y la Radiografía (`RF-04`).
  * Los módulos que requieren datos no ingresados se deshabilitan con un mensaje: con el modo (c) no hay Lugar de las Raíces; con el modo (d) solo se habilita Routh (`SUP-03`). En esos modos la Radiografía muestra únicamente las expresiones disponibles.

---

### 3.2 Feature `modo-academico`

#### `RF-06` Constructor Visual de Diagramas de Bloques

* **Módulo:** `algebra-bloques`
* **Descripción:** Permitir construir diagramas arrastrando y conectando bloques $G_i(s)$, $H_i(s)$, ganancia variable $K$ (incluyendo factores como $2K$, $3K$, $aK$), puntos de suma ($+/-$) y perturbaciones externas $N(s)$.
* **Cálculo de perturbaciones $N(s)$ (superposición lineal):**
  * Con $N(s) = 0$: $P_R(s) = \frac{Y(s)}{R(s)} = \frac{G(s)}{1 + G(s)H(s)}$.
  * Con $R(s) = 0$ y $N(s)$ inyectada en el punto de suma de salida (como en TP6 Ej. 10): $P_N(s) = \frac{Y(s)}{N(s)} = \frac{1}{1 + G(s)H(s)}$ (y en general $\frac{G_{\text{post}}(s)}{1 + G(s)H(s)}$ si se inyecta entre bloques).
  * Salida total: $Y(s) = P_R(s)R(s) + P_N(s)N(s)$.
* **Criterios de aceptación:**
  * Permite editar la expresión racional de cada bloque con vista previa en LaTeX.
  * Valida topología antes de reducir: detecta y reporta bloques desconectados, lazos sin cierre o denominadores nulos.

#### `RF-07` Reducción Canónica Paso a Paso

* **Módulo:** `algebra-bloques`
* **Descripción:** Reducir lazos en serie, paralelo y realimentación (simple o anidada) mediante la forma canónica $P(s) = \frac{G(s)}{1 + G(s)H(s)}$ mostrando cada diagrama y expresión intermedia.
* **Criterios de aceptación:**
  * Reproduce exactamente `CT-01` ($G = \frac{K}{s+1}$, $H_1 = s$, $H_2 = 0{,}1 \implies P(s) = \frac{K}{(1+K)s + 1 + 0{,}1K}$).
  * Genera y envía automáticamente el resultado a la Radiografía del Sistema (`RF-04`).

#### `RF-08` Entrada Alternativa por Ecuación Diferencial (EDO)

* **Módulo:** `algebra-bloques`
* **Descripción:** Permitir ingresar una EDO lineal con coeficientes constantes (condiciones iniciales nulas), aplicar la Transformada de Laplace término a término y despejar $P(s) = Y(s)/R(s)$.
* **Criterios de aceptación:**
  * Muestra la sustitución paso a paso de derivadas ($d^n/dt^n \to s^n$), el factor común de $Y(s)$ y $R(s)$ y la fracción racional resultante.
  * Ante $\ddot{y} + 2\dot{y} + 5y = 5r$ obtiene $P(s) = \frac{5}{s^2+2s+5}$.

#### `RF-09` Factorización, Completado de Cuadrados y Selector de Entrada

* **Módulo:** `residuos-til`
* **Descripción:** Dado $P(s)$ y una entrada seleccionable ($1/s$ escalón por defecto, $1$ impulso; rampa $1/s^2$ diferida a Fase 2 en vista gráfica), formar $Y(s) = P(s)R(s)$, factorizar el denominador e identificar polos reales simples, polos reales múltiples $(s+p_i)^r$ y polos complejos expresados como $[(s+\sigma)^2 + \omega^2]$.
* **Criterios de aceptación:**
  * Ante $s^2 + 2s + 5$, muestra el completado de cuadrados $[(s+1)^2 + 2^2]$ y los pares ordenados $(-1; j2)$ y $(-1; -j2)$.
  * Ante $(s+3)^2$, identifica polo real múltiple en $s = -3$ con multiplicidad $r = 2$.

#### `RF-10` Cálculo Geométrico de Residuos (y Analítico para Polos Múltiples)

* **Módulo:** `residuos-til`
* **Descripción:**
  * **Polos reales simples (método gráfico):** trazar vectores punteados celestes en el plano $s$ y calcular $|R_i| = \frac{K \prod |p_i - z_j|}{\prod_{k \neq i} |p_i - p_k|}$, con signo $(-1)^r$ donde $r$ es la cantidad total de polos y ceros reales estrictamente a la derecha de $p_i$, contados con su multiplicidad (regla válida para $K > 0$).
  * **Polos complejos conjugados $s_{1,2} = -\sigma \pm j\omega_d$ (método gráfico):** calcular $R_{PC} = \frac{2K \prod |s_1 - z_j|}{\prod_{k \neq 1} |s_1 - p_k|}$ (incluyendo la distancia $2\omega_d$ al conjugado $s_2$ en el denominador, con $R_{PC} > 0$) y el ángulo de fase $\varphi = \sum \varphi_z - \sum_{k \neq 1,2} \varphi_{p_k}$, midiendo todos los ángulos en sentido antihorario desde el semieje real positivo $[0^\circ, 360^\circ)$ y **excluyendo $s_1$ y $s_2$** de la suma de ángulos.
  * **Polos reales múltiples de orden $r \ge 2$ (método analítico de cátedra, TP4 Ej. 5):** calcular $A_{ir} = \frac{1}{(r-i)!} \left[\frac{d^{r-i}}{ds^{r-i}}(s+p_k)^r Y(s)\right]_{s=-p_k}$ para $i = 1, \dots, r$.
* **Criterios de aceptación:**
  * Cumple `CT-02` ($R_0=1, R_{-3}=5/7, R_{-10}=-12/7$), `CT-03` ($R_0=1, R_{-4}=\frac{5}{13}, R_{PC}=\frac{5}{\sqrt{13}}, \varphi=-86{,}820170^\circ$) y `CT-11` ($P(s)=\frac{9}{(s+3)^2}$ con escalón: $R_1=1, A_{12}=-1, A_{22}=-3$) dentro de `RNF-02`.
  * Si el numerador y el denominador de $Y(s)$ tienen igual grado, la expansión incluye el término constante $b$ (cociente de los coeficientes principales).

#### `RF-11` Transformada Inversa de Laplace (TIL), Teorema del Valor Final y Gráfica Animada $y(t)$

* **Módulo:** `residuos-til`
* **Descripción:** Construir $y(t)$ aplicando la tabla de Transformadas Inversas de Laplace de cátedra (usando la forma canónica $+R_{PC} e^{-\sigma t}\sin(\omega_d t + \varphi)$ para polos complejos y $\frac{t^{i-1}}{(i-1)!}e^{-p_k t}$ para polos múltiples), verificar el Teorema del Valor Final y animar el trazado de $y(t)$ junto a $r(t)$ y $y(\infty)$.
* **Criterios de aceptación:**
  * Emite alerta si existen polos en el eje imaginario (salvo el $1/s$ del escalón) o en el semiplano derecho indicando que el Teorema del Valor Final no es aplicable.
  * El gráfico $y(t)$ se dibuja animadamente con controles de reproducir/pausar.

#### `RF-12` Clasificación de Estabilidad y Condiciones Necesarias

* **Módulo:** `estabilidad-routh`
* **Descripción:** Evaluar las 3 condiciones necesarias de $q(s)$ (coeficientes reales, mismo signo, polinomio completo y expandido) y mostrar la ubicación de polos en las regiones del plano $s$ (estable, marginalmente estable, inestable).
* **Criterios de aceptación:**
  * Detecta automáticamente coeficientes negativos (inestable) o términos faltantes (en el mejor de los casos, marginalmente estable) antes de armar la tabla.

#### `RF-13` Tabla de Routh-Hurwitz, Intervalos de $K$ y Mínima Inestabilidad

* **Módulo:** `estabilidad-routh`
* **Descripción:** Construir paso a paso la tabla de Routh ($s^n \dots s^0$) mostrando las operaciones cruzadas ($b_1, b_2, c_1, \dots$), contar cambios de signo en la primera columna y despejar intervalos de $K$ para estabilidad, ganancia crítica $K_{\text{crit}}$ y **mínima inestabilidad** (con gráfico de semirrectas superpuestas).
* **Criterios de aceptación:**
  * Cumple `CT-04` ($0 < K < 72$) y `CT-06` (inestable para todo $K$; mínima inestabilidad analítica $K < -\frac{373}{15} \approx -24{,}866667$ con 1 cambio de signo; en dominio físico $K > 0$ mínimo 2 polos en SPD).

#### `RF-14` Casos Especiales de Routh

* **Módulo:** `estabilidad-routh`
* **Descripción:** Detectar y resolver automáticamente:
  * *Caso 1:* Cero en el primer elemento de una fila no nula $\to$ reemplazo por $\varepsilon > 0$ y evaluación de signos en $\varepsilon \to 0^+$.
  * *Caso 2:* Fila completa de ceros $\to$ ecuación auxiliar $A(s) = 0$ desde la fila anterior, derivación $dA(s)/ds$ y continuación de la tabla. Si no hay cambios de signo en la primera columna, analizar las raíces de $A(s)$: raíces simples en $j\omega \implies$ **marginalmente estable**; raíces repetidas en $j\omega$ $\implies$ **inestable**.
  * *Cartel obligatorio del Caso 2:* cada vez que una fila completa se anula se muestra un cartel destacado, "Caso especial: fila completa de ceros", con la potencia de $s$ de la fila, $A(s)$, $dA(s)/ds$, las raíces de $A(s)$ con su multiplicidad y la conclusión de estabilidad. No depende de tooltips ni de abrir la ayuda.
* **Criterios de aceptación:**
  * Cumple `CT-07`: para `8a` reporta inestable (2 cambios de signo); para `8c` ($s^6+s^5+3s^4+2s^3+3s^2+s+1=0$) ejecuta las dos ecuaciones auxiliares y reporta **inestable** por polos dobles en $\pm j$.
  * En `8c` el cartel aparece en las dos filas nulas, tanto en la vista paso a paso como en "Ver todo desarrollado", y explica que la ausencia de cambios de signo no garantiza estabilidad.

#### `RF-15` Desplazamiento de Eje

* **Módulo:** `estabilidad-routh`
* **Descripción:** Permitir ingresar un desplazamiento $-\sigma$ (ej. $-1$), sustituir $s = r - \sigma$ en $q(s)$, expandir el polinomio en $r$, armar la nueva tabla de Routh e informar cuántos polos se ubican en $(-\sigma, 0)$ y en $(-\infty, -\sigma)$ con visualización animada del eje desplazado en el plano $s$.
* **Criterios de aceptación:**
  * Cumple `CT-05` ($5r^3 - 11r^2 + 12r - 5 = 0$, 3 polos en $(-1, 0)$).

#### `RF-16` Motor Paso a Paso Reversible del LGR (Reglas 1 a 4)

* **Módulo:** `lugar-raices`
* **Descripción:** Con diseño de dos columnas (desarrollo a la izquierda, gráfico animado fijo a la derecha), ejecutar de forma reversible:
  * Regla 1: Polos y ceros de lazo abierto, cantidad de ramas ($n$).
  * Regla 2: Puntos de prueba sobre el eje real (conteo impar a la derecha pertenece al LGR).
  * Regla 3: Cantidad de asíntotas ($n-m$), centroide calculado con coordenadas reales del plano $s$:

    $$
    \sigma_a = \frac{\sum_{i=1}^{n} \text{Re}(p_i) - \sum_{j=1}^{m} \text{Re}(z_j)}{n - m}
    $$

    (aclarando en la vista pedagógica su equivalencia cuando se factoriza como $(s+a_i)$ con $p_i = -a_i$) y ángulos $\frac{\pm 180^\circ(2k+1)}{n-m}$.

  * Regla 4: Despeje de $K(s)$ desde $1+G(s)H(s)=0$, derivación $dK/ds = 0$, cálculo de $s$ y validación $K > 0$.
* **Criterios de aceptación:**
  * En `CT-08` ($p_1 = 0, p_2 = -4$) obtiene $\sigma_a = -2$, ruptura en $s = -2$ con $K = 4$.
  * Al retroceder de una regla posterior a una anterior (ej. de Regla 6 a Regla 4), el gráfico remueve limpiamente las capas posteriores.

#### `RF-17` Regla 5 del LGR (Cruce con Eje Imaginario y Puente con Routh)

* **Módulo:** `lugar-raices`
* **Descripción:** Calcular cruces con el eje $j\omega$ y $K_{\text{crit}}$ usando la tabla de Routh (Caso 2) y el método alternativo $s = j\omega$ para sistemas de orden $n \ge 3$. Para sistemas de 2.º orden sin cruce, indicar explícitamente que la regla no corresponde.
* **Criterios de aceptación:**
  * Para $s^3 + 3s^2 + 2s + K = 0$, obtiene $K_{\text{crit}} = 6$ y cruces en $s = \pm j\sqrt{2}$.

#### `RF-18` Regla 6 del LGR (Punto de Prueba Complejo $s_1$, Condición de Ángulo y Módulo)

* **Módulo:** `lugar-raices`
* **Descripción:** Proveer dos modalidades para seleccionar $s_1$:
  1. *Prueba libre* (ingreso manual o clic en el plano $s$): verifica $\sum \varphi_z - \sum \varphi_p = \pm 180^\circ(2k+1)$. Si no pertenece al LGR, muestra el cálculo angular, informa que no pertenece y bloquea el cálculo de $K$.
  2. *Sugerir punto válido sobre el L.R.*: en grado 2 propone un punto limpio sobre la vertical $\sigma_a$; en grado $n \ge 3$ ubica un punto exacto sobre la rama compleja.
  * Para puntos válidos, calcula $K$ por condición de módulo $\|G(s_1)H(s_1)\| = 1$.
* **Criterios de aceptación:**
  * En `CT-08` con $s_1 = -2 + j$, verifica ángulo $-180^\circ$ y calcula $K = 5$.

#### `RF-19` Regla 7, Verificación por Distancias

* **Módulo:** `lugar-raices`
* **Descripción:** Animar los segmentos celestes desde los polos y ceros de lazo abierto hasta $s_1$ y corroborar $K = \frac{\prod d_{\text{polos}}}{\prod d_{\text{ceros}}}$.
* **Criterios de aceptación:**
  * El valor de $K$ coincide con el calculado por módulo en `RF-18` dentro de `RNF-02`.

#### `RF-20` Clasificación por Tramos de $K$ y Deslizador Sincronizado con $y(t)$

* **Módulo:** `lugar-raices`
* **Descripción:** Generar la tabla de clasificación por tramos de $K$ ($K < K_{pr}$, $K = K_{pr}$, $K > K_{pr}$ y nota teórica para $K = 0$) y proveer un deslizador interactivo de $K$ que desplaza los polos sobre las ramas mientras actualiza en tiempo real la gráfica temporal $y(t)$ con $r(t)$ y $y(\infty)$.
* **Criterios de aceptación:**
  * Al variar $K$ con el deslizador, los polos en el plano $s$ y la curva $y(t)$ se actualizan en menos de $150\text{ ms}$ (`RNF-01`).

#### `RF-21` Parámetros del Sistema (Doble Método) y Tabla de Regímenes

* **Módulo:** `respuesta-transitoria`
* **Descripción:** Para un valor de $K$ dado, calcular $\omega_n, \zeta, \varphi, \omega_d$ y $y(\infty) = P(0)$ en paralelo por método gráfico (Pitágoras) y por igualación a la forma estándar de 2.º orden, disparando la alerta de polos desplazados cuando ningún polo de lazo abierto está en el origen. Clasificar el régimen según la tabla verificada de $\zeta$ ($\zeta > 1$ con fórmula real sin $j$, $\zeta = 1$, $0 < \zeta < 1$, $\zeta = 0$, $\zeta < 0$) y evaluar respecto al rango óptimo teórico ($0{,}4 < \zeta < 0{,}8$) y el umbral práctico ($\zeta = 0{,}69$ para $S_p = 5\%$).
* **Criterios de aceptación:**
  * Cumple `CT-09` ($s_{1,2}=-4 \pm j4$, $\omega_n = 5{,}656854\text{ rad/s}$, $\zeta = 0{,}707107$, $y(\infty)=0{,}6875$, alerta de inviabilidad de $t_{s5\%}$).

#### `RF-22` Parámetros de la Respuesta Transitoria y Bandas

* **Módulo:** `respuesta-transitoria`
* **Descripción:** Calcular $t_r, t_c, t_p, S_p, S_{p\%}, T, t_{s5\%}, t_{s2\%}, t_{s1\%}$ y un campo configurable $t_{sx\%}$ usando las fórmulas de la Sección 2.1 referidas a $y(\infty)$, proyectando marcadores y bandas sobre la curva animada $y(t)$.
* **Criterios de aceptación:**
  * Para TP8 Ej. 2 con $K=20$ ($y(\infty)=2{,}727273$), obtiene $\omega_n = \sqrt{22} \approx 4{,}690416$, $\zeta = 0{,}852803$, $t_c = 1{,}058231\text{ s}$, $t_p = 1{,}282550\text{ s}$, $S_{p\%} = 0{,}591538\%$, $t_r = 0{,}529115\text{ s}$, $t_{s5\%} = 0{,}75\text{ s}$, $t_{s2\%} = 1{,}0\text{ s}$, $t_{s1\%} = 1{,}15\text{ s}$ y emite la alerta de que $S_{p\%} < 1\%$.

#### `RF-23` Política para Orden Mayor que 2

* **Módulo:** `respuesta-transitoria`
* **Descripción:** Evaluar automáticamente el Criterio de Polos Dominantes ($|\text{Re}(p_{\text{lejano}})| / |\text{Re}(p_{\text{dominante}})| \ge 5$).
  * Si hay dominancia y sin ceros cercanos: reducir a 2.º orden equivalente y etiquetar los resultados como "Aproximación por Polos Dominantes".
  * Un cero se considera cercano si $|\text{Re}(z)| < 5 \cdot |\text{Re}(p_{\text{dominante}})|$ (`SUP-02`).
  * Si no hay dominancia: bloquear las fórmulas cerradas de 2.º orden, mostrar aviso teórico y calcular $t_c, t_p, S_p, t_s$ numéricamente sobre la curva simulada $y(t)$ respecto de $y(\infty)$, y $t_r = t_c/2$.
* **Criterios de aceptación:**
  * Ante un sistema de orden 3 con polos en $-1 \pm j$ y $-10$ (cociente $10 \ge 5$), habilita la aproximación; ante polos en $-1 \pm j$ y $-2$ (cociente $2 < 5$), cambia automáticamente a medición numérica.

#### `RF-24` Diseño Inverso

* **Módulo:** `respuesta-transitoria`
* **Descripción:**
  * Dado $\min\% \le S_p \le \max\%$, calcular $\zeta$ mediante $a = \frac{\pi^2}{[\ln(S_p)]^2}$ y $\zeta = \sqrt{\frac{1}{a+1}}$, y luego despejar el rango de $K$ igualando $\omega_n = \frac{b}{2\zeta} = \sqrt{c}$.
  * Dado $K_{\min} \le K \le K_{\max}$, calcular y sombrear en el plano $s$ el tramo de polos $s_{1,2}$.
  * Permitir despejar parámetros de bloques ($K, K_1, K_2, a$) a partir de $\zeta$ y $\omega_n$ objetivos.
  * Despejar $K$ o $H$ para error estacionario nulo ante escalón imponiendo $P(0) = 1$, en sistemas estables (TP4 Ej. 3b y 5a).
* **Criterios de aceptación:**
  * Cumple `CT-10` ($7\% \le S_p \le 9\% \implies 0{,}608335 \le \zeta \le 0{,}646082$ y $36{,}330483 \le K \le 41{,}234937$).
  * Cumple `CT-12` ($H = \frac{749}{750}$ V/mm) y obtiene $K = 9$ para $P(s) = \frac{K}{(s+3)^2}$.

#### `RF-25` Modo Integrador (Flujo Estilo TP8)

* **Módulo:** `modo-integrador`
* **Descripción:** Proveer una vista unificada que encadene sobre un único ejercicio: Bloques $\to$ Radiografía $\to$ Routh (incluyendo desplazamiento de eje) $\to$ LGR (7 Reglas) $\to$ Parámetros Transitorios y Diseño Inverso $\to$ Curva $y(t)$, con exportación del resumen.
* **Criterios de aceptación:**
  * Permite resolver íntegramente `TP8-Ej2` sin cambiar de pantalla y exportar el desarrollo en PDF imprimible o `.ctrlproj`.

---

### 3.3 Feature `modo-simulacion-control`

#### `RF-26` Calculadoras y Simuladores de Estrategias Industriales

* **Módulo:** `estrategias-control`
* **Descripción:** Implementar controles interactivos y gráficos característicos con leyes matemáticas explícitas sobre una planta de prueba estándar de 1.er orden ($G_p(s) = \frac{0{,}8}{20s + 1}$ en $^\circ\text{C}/\%$, $T = T_{\text{amb}} + \Delta T$ con $T_{\text{amb}} = 20\,^\circ\text{C}$, rango resultante $20\text{--}100\,^\circ\text{C}$, actuador $u$ en porcentaje saturado en $[0\%, 100\%]$; ver `SUP-04`):
  * **ON/OFF:** Rango, Span, Banda Diferencial ($\pm\%$), conmutación con histéresis $u(t) \in \{0\%, 100\%\}$.
  * **Proporcional (P):** $P\% = \frac{100}{K_p}$, $u(t) = K_p e(t) + u_0$, $C(s) = K_p$, curva de válvula y visualización de *offset*.
  * **PI:** $C(s) = K_p\left(1 + \frac{1}{T_i s}\right)$ con selector en min/rep o rep/min.
  * **PD:** $C(s) = K_p(1 + T_d s)$ (en simulación temporal con filtro derivativo $\frac{T_d s}{0{,}1 T_d s + 1}$), gráfico dual ante rampa mostrando anticipo $t_d$.
  * **PID:** $C(s) = K_p\left(1 + \frac{1}{T_i s} + T_d s\right)$ con descomposición visual de aportes P, I y D.
* **Criterios de aceptación:**
  * Refleja los ejemplos de *Estrategias de Control* ($K_p = 2 \iff P = 50\%$; $0{,}5\text{ rep/min} \iff 2\text{ min/rep}$).
  * ON/OFF: $u$ solo toma $0\%$ o $100\%$ y conmuta en los límites de la banda diferencial.
  * PD: ante un error en rampa y sin filtro, la salida se adelanta un tiempo $T_d$ respecto de la acción proporcional sola.
  * PID: antes de la saturación, la suma de los aportes P, I y D es igual a $u(t)$.

#### `RF-27` Vinculación de Estrategias Lineales al Mini Plano $s$

* **Módulo:** `estrategias-control`
* **Descripción:** Mostrar cómo cada controlador lineal (P, PI, PD, PID) modifica $C(s)G_p(s)$ y desplaza los polos y ramas en un mini plano $s$, aclarando explícitamente que ON/OFF es no lineal y carece de $P(s)$ lineal.
* **Criterios de aceptación:**
  * Al alternar entre P, PI, PD y PID o mover $K_p, T_i, T_d$, se actualizan $C(s)$ y el mini plano $s$ en $< 150\text{ ms}$.

#### `RF-28` Escenario Insignia #1 — Aire Acondicionado Convencional vs. Inverter

* **Módulo:** `escenarios-fisicos`
* **Descripción:** Simulador comparativo lado a lado basado en el planteo de TP4 Ej. 6b y *Estrategias de Control* sobre un modelo térmico parametrizable de 1.er orden, $\tau \frac{dT}{dt} + (T - T_{\text{amb}}) = -K_q \cdot u(t)$, con $u$ normalizado entre $0$ y $1$ (la interfaz lo muestra como porcentaje). Valores por defecto (`SUP-05`): $T_{\text{amb}} = 34\,^\circ\text{C}$, $\tau = 120\text{ s}$, $K_q = 18\,^\circ\text{C}$, SP $= 24\,^\circ\text{C}$.
  * *Convencional (ON/OFF):* banda diferencial configurable (por defecto $\pm 2\,^\circ\text{C}$: corta a $22\,^\circ\text{C}$, arranca a $26\,^\circ\text{C}$), compresor $u(t) \in \{0, 1\}$.
  * *Inverter (PID):* modulación continua $u(t) \in [0, 1]$, con error de refrigeración $e = T - SP$, $K_p = 0{,}25\,^\circ\text{C}^{-1}$, $T_i = 120\text{ s}$, $T_d = 10\text{ s}$ (derivada sobre la medición filtrada $T_f$ con constante de filtro $\tau_f = 1\text{ s}$) y anti-windup por integración condicional (`SUP-06`). Ley de control antes de saturación:

    $$
    u_{\text{sin sat}} = K_p\left(e + \frac{1}{T_i}\int e\,dt + T_d \frac{dT_f}{dt}\right)
    $$

    (la derivada sobre la medición lleva signo positivo porque $e = T - SP$: a mayor tasa de aumento de temperatura, mayor acción de enfriamiento). El PID sigue el criterio de TP4 Ej. 6 para el refrigerador inverter.

  * *Modelo de consumo:* potencia eléctrica relativa $\frac{P_{el}}{P_{nom}} = 0{,}4u + 0{,}6u^2$, integrada en el tiempo. Representa la mayor eficiencia a carga parcial (`SUP-06`). Con consumo proporcional a $u$, ambos equipos gastan prácticamente lo mismo.
* **Criterios de aceptación:**
  * El convencional oscila de forma permanente entre $22$ y $26\,^\circ\text{C}$ con ciclos $0\%/100\%$.
  * El Inverter se estabiliza en $24 \pm 0{,}1\,^\circ\text{C}$.
  * En régimen, sobre la misma ventana de tiempo, el consumo acumulado del Inverter es al menos un $20\%$ menor que el del convencional.

#### `RF-29` Catálogo de Escenarios Físicos e Industriales

* **Módulo:** `escenarios-fisicos`
* **Descripción:** Incluir simulaciones animadas en vista de 3 paneles (configuración, animación física, espejo matemático con mini plano $s$ y $y(t)$) con modelos matemáticos explícitos:
  1. **Brazo robótico (TP7 Ej. 4):** $G(s) = \frac{K}{s(s+6)}, H=1$ (amortiguamiento crítico en $K=9$).
  2. **Estación de soldadura automotriz (TP6 Ej. 10):** $G(s) = \frac{a}{s+4}\cdot\frac{K}{s^2+s+5}, H=1$, $a=5$ ($K_{\text{crit}} = 5$) con perturbación $N(s)$ en salida.
  3. **Vehículo explorador (TP5 Ej. 7):** $G(s) = \frac{K}{s^2+8s+10}, H=1$.
  4. **Intercambiador de calor (0–100 °C):** la planta térmica definida en `RF-26`, con válvula saturada $[0\%, 100\%]$ y selector ON/OFF, P, PI, PD, PID.
  5. **Cadena de transporte / cinta regulada:** $G_p(s) = \frac{2}{(0{,}5s+1)(2s+1)}$ con perturbación de carga tipo escalón (`SUP-07`).
  6. **Comparador de analogías físicas:** visualización de los 4 regímenes de amortiguamiento (ascensor, caza, columpio, climatizador).
* **Criterios de aceptación:**
  * Cada escenario responde en tiempo real al ajuste de $K$, SP y perturbaciones $N(s)$.

#### `RF-30` Transferencia "Abrir en Modo Académico"

* **Módulo:** `escenarios-fisicos`
* **Descripción:** Permitir transferir cualquier planta lineal del Modo Simulación al Modo Académico en un clic, cargando su $G(s)$, $H(s)$ y $K$ actual en el estado global (`RF-02`).
* **Criterios de aceptación:**
  * Al transferir la estación de soldadura (orden 3), el Modo Académico habilita Routh y LGR exactos y aplica automáticamente `RF-23` en Respuesta Transitoria.

---

## 4. Requerimientos No Funcionales (RNF)

* **`RNF-01` Rendimiento Interactivo:** El recálculo matemático y re-renderizado de gráficos animados ante cambios de sliders ($K, \zeta$, SP) debe completarse en $< 150\text{ ms}$ para sistemas de hasta orden 6.
* **`RNF-02` Precisión Numérica y Verificación:** El motor calcula internamente en doble precisión `IEEE-754` (`float64`, $\pi$ exacto) con tolerancia relativa $\le 10^{-6}$ frente a los valores analíticos exactos de la Sección 5. Los tests calculan el valor esperado desde la expresión analítica; los decimales escritos en este documento están redondeados a 6 cifras y se comparan con tolerancia absoluta $\le 10^{-6}$. El redondeo a 2 o 3 decimales se aplica únicamente en la capa de presentación (UI).
* **`RNF-03` Diseño e Identidad Visual (UI/UX):** Estética sobria estilo Material Design 3 / Google Workspace para entorno universitario, tipografía *Inter* + *KaTeX* para fórmulas, alto contraste y leyendas siempre visibles.
* **`RNF-04` Responsividad:** Soporte completo en escritorio ($\ge 1280 \times 720$) y tablets ($\ge 768\text{ px}$) con paneles colapsables.
* **`RNF-05` Seguridad y Validación:** El parser de expresiones matemáticas debe usar un analizador sintáctico seguro (prohibido el uso de `eval` o `Function` sobre texto ingresado por el usuario). Sin secretos ni credenciales en el código fuente.
* **`RNF-06` Calidad y Pruebas:** Cobertura de tests unitarios automatizados sobre el 100% de las funciones del motor matemático ejecutados en CI.

---

## 5. Batería de Casos Testigo de Cátedra (Base para TDD)

Valores exactos (`float64`) verificados y trazados contra los PDFs de cátedra (Clases 4 a 9) para tests automatizados (`RNF-02`):

| ID | Fuente | Entrada | Resultado Exacto Esperado |
| :--- | :--- | :--- | :--- |
| `CT-01` | 4ta Clase Ej. 8 | $G=\frac{K}{s+1}$, $H_1=s$, $H_2=0{,}1$ | $P(s)=\frac{K}{(1+K)s+1+0{,}1K}$ |
| `CT-02` | 4ta Clase Ej. 5 | $P(s)=\frac{15(s+2)}{(s+3)(s+10)}$, escalón | $R_0=1,\; R_{-3}=\frac{5}{7},\; R_{-10}=-\frac{12}{7}$ |
| `CT-03` | 4ta Clase Ej. 9 | $P(s)=\frac{10(s+2)}{(s+4)(s^2+2s+5)}$, escalón | $R_0=1,\; R_{-4}=\frac{5}{13},\; R_{PC}=\frac{5}{\sqrt{13}},\; \varphi=-86{,}820170^\circ$ |
| `CT-04` | 7ta Clase Ej. 2a | $s^3+6s^2+12s+K=0$ | Estable para $0 < K < 72$ |
| `CT-05` | 7ta Clase Ej. 4 | $5s^3+4s^2+5s+1=0$, eje en $-1$ | $5r^3-11r^2+12r-5=0$, 3 polos en $(-1,0)$ |
| `CT-06` | 7ta Clase Ej. 6 | $3s^4+s^3+5s^2+12s+1+15K=0$ | Inestable $\forall K$; mín. inestab. analítica $K < -24{,}866667$ (1 cambio); para $K>0$ mínimo 2 polos en SPD |
| `CT-07` | 7ta Clase Ej. 8a/c | 8a: $s^4+s^3+3s^2+3s+10=0$; 8c: $s^6+s^5+3s^4+2s^3+3s^2+s+1=0$ | 8a: Inestable (2 cambios). 8c: **Inestable** por polos dobles en $\pm j$, con cartel de caso especial (ver Sección 7) |
| `CT-08` | 8va Clase Ej. 1b | $G(s)=\frac{K}{s(s+4)}, H=1$ | $\sigma_a=-2$, ruptura $s=-2, K=4$; $s_1=-2+j \implies K=5$ |
| `CT-09` | 6ta Clase Ej. 7 | $G(s)=\frac{K}{s^2+8s+10}, H=1, K=22$ | $s_{1,2}=-4\pm j4$, $\omega_n=5{,}656854$, $\zeta=0{,}707107$, $y(\infty)=0{,}6875$, $S_{p\%}=4{,}321392\%$, $t_{s5\%}$ no viable |
| `CT-10` | 9na Clase TP8 Ej. 2 | $G=\frac{3K}{s^2+8s+2}, H=\frac{1}{3}$ | Ruptura $s=-4, K=14$; $K=20 \implies y(\infty)=2{,}727273, t_c=1{,}058231\text{ s}, S_{p\%}=0{,}591538\%$; $7\%\le S_p\le 9\% \implies 36{,}330483\le K\le 41{,}234937$ |
| `CT-11` | 5ta Clase TP4 Ej. 5a | $P(s)=\frac{9}{(s+3)^2}$, escalón | $R_1=1,\; A_{12}=-1,\; A_{22}=-3 \implies y(t)=1 - e^{-3t} - 3te^{-3t}$ |
| `CT-12` | 5ta Clase TP4 Ej. 3 | $G_1=30$ mA/V, $G_2=25$ mm/mA, $H=0{,}05$ V/mm | $P = \frac{750}{38{,}5}$ mm/V; para error nulo, $H=\frac{749}{750}$ V/mm |
| `CT-13` | 5ta Clase TP4 Ej. 4 | $G=600$, $H=0{,}003$ | $P = \frac{600}{2{,}8}$ (rev/min)/V (resultado calculado, no figura en la diapositiva) |
| `CT-14` (Fase 2) | 5ta Clase TP4 Ej. 5b | $P(s)=\frac{9}{(s+3)^2}$, rampa | $y(t)=t-\frac{2}{3}+\frac{2}{3}e^{-3t}+te^{-3t}$ (ver Sección 7) |

---

## 6. Vacíos, Supuestos y Pendientes

### 6.1 Fuentes y vacíos

* **Clases 1 a 3:** quedan excluidas como fuente por decisión del equipo, ya que contienen poca información aplicable. No son un pendiente y no bloquean ningún módulo.
* **Clases 4 a 9 (TP3 a TP8) y Transformada de Laplace:** recibidas y verificadas contra todos los casos testigo (`CT-01` a `CT-14`), el catálogo precargado (`RF-02`), el brazo robótico (`TP7-Ej4`) y la estación de soldadura (`TP6-Ej10`, $a=5$). El TP4 no trae parámetros numéricos para el aire acondicionado.
* **`[VACÍO-04]` Tabla completa de Laplace:** el TP4 cita la entrada 13 y la tabla resumida recibida llega a la 11. Se necesita para el formulario de `RF-05`; no bloquea el motor de cálculo.

### 6.2 Supuestos confirmados (`APROBADO: requisitos`)

| ID | Supuesto | Afecta | Estado |
| :--- | :--- | :--- | :--- |
| `SUP-01` | $t_r = t_c/2$ se toma como convención de cátedra, también en la medición numérica | 2.1, RF-23 | `Confirmado` |
| `SUP-02` | Umbral de cero cercano: 5 veces la parte real del polo dominante | RF-23 | `Confirmado` |
| `SUP-03` | Módulos deshabilitados según el modo de ingreso directo | RF-31 | `Confirmado` |
| `SUP-04` | Planta térmica de prueba con ganancia $0{,}8$ y ambiente a $20\,^\circ\text{C}$ (la ganancia $1{,}5$ anterior salía del rango de $100\,^\circ\text{C}$) | RF-26, RF-29 | `Confirmado` |
| `SUP-05` | Parámetros térmicos del aire acondicionado ($34\,^\circ\text{C}$, $120\text{ s}$, $18\,^\circ\text{C}$): no figuran en el TP4, son una decisión de diseño | RF-28 | `Confirmado` |
| `SUP-06` | Sintonía PID y modelo de consumo con fines didácticos, no provienen de la cátedra | RF-28 | `Confirmado` |
| `SUP-07` | Planta de la cinta transportadora ($G_p(s) = \frac{2}{(0{,}5s+1)(2s+1)}$) definida con fines didácticos, sin fuente de cátedra | RF-29 | `Confirmado` |

### 6.3 Pendientes de diseño (Etapa 2)

* **`[PEND-01]` Arquitectura y stack (`ADR-001`):** `ADR-001` propone arquitectura 100% frontend (React + TypeScript + Vite) con motor matemático en `src/core/math/`. Queda pendiente de aprobación explícita en Etapa 2 (`APROBADO: diseño`).

---

## 7. Errores Detectados en el Material de Cátedra

La plataforma aplica el resultado correcto. Conviene comunicar estos puntos al docente.

| Material | Dice | Correcto |
| :--- | :--- | :--- |
| Routh, Ej. 8c | El sistema es estable | No hay polos en el semiplano derecho, pero $(s^2+1)^2(s^2+s+1)$ tiene polos dobles en $\pm j$: la respuesta crece con el tiempo y es inestable. |
| 5.ª Clase, diapositiva 20 (rampa) | Se elimina el término $A_{12}/s$ | $A_{12} = -\frac{2}{3}$ debe conservarse. Sin él resulta $y(0)=\frac{2}{3}$ en lugar de $0$. |
| Transformada de Laplace, diapositiva 8 | Las definiciones de respuesta estacionaria y transitoria | Están intercambiadas: la transitoria tiende a cero y la estacionaria permanece. |

---

## 8. Prioridades Aprobadas y Trazabilidad (`APROBADO: requisitos`)

* **Estado de todos los requisitos (`RF-01`..`RF-31`, `RNF-01`..`RNF-06`), títulos restaurados (`RF-11`, `RF-13`, `RF-18`, `RF-20`, `RF-27`) y supuestos (`SUP-01`..`SUP-07`):** `Confirmado` mediante aprobación explícita de Etapa 1 (`2026-12-27`).
* **Prioridades aprobadas:**
  * **Alta (`P0` — núcleo MVP):** `RF-01`, `RF-02`, `RF-03`, `RF-04`, `RF-06`, `RF-07`, `RF-09`, `RF-10`, `RF-11`, `RF-12`, `RF-13`, `RF-14`, `RF-15`, `RF-16`, `RF-17`, `RF-18`, `RF-19`, `RF-20`, `RF-21`, `RF-22`, `RF-23`, `RF-24`, `RF-26`, `RF-27`, `RF-28`, `RF-31`, `RNF-01`, `RNF-02`, `RNF-05`, `RNF-06`.
  * **Media (`P1` — integración, ayuda y escenarios adicionales MVP):** `RF-05`, `RF-08`, `RF-25`, `RF-29`, `RF-30`, `RNF-03`, `RNF-04`.
* **Matriz de trazabilidad y estado de cobertura:** Ver `docs/pruebas/matriz-trazabilidad.md`.
* **Modelo de datos y seguridad:** Ver `docs/diseno/modelo-de-datos-y-contratos-internos.md` y `docs/diseno/seguridad-y-amenazas.md`.
