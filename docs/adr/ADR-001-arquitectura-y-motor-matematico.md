# ADR-001: Arquitectura 100% Frontend y Motor Matemático en TypeScript

- **Estado:** Aceptado (`APROBADO: diseño` — 2026-12-27; inmutable conforme a `/nuevo-adr`)
- **Fecha:** 2026-12-27
- **Requisitos relacionados:** `PEND-01`, `RF-02`, `RF-06`–`RF-31`, `RNF-01`, `RNF-02`, `RNF-05`, `RNF-06`, Sección 1.4 de `docs/SRS.md`

---

## 1. Contexto

La plataforma **Tecnologías para la Automatización (ex Teoría de Control)** requiere ejecutar cálculos simbólicos acotados (álgebra de bloques, expansión en $r = s + \sigma$, tabla de Routh paramétrica en $K$, derivada $dK/ds$, residuos analíticos para polos múltiples) y cálculos numéricos (raíces de polinomios hasta grado $n \le 8$, barrido del Lugar Geométrico de las Raíces, simulación temporal de lazos LTI y del escenario térmico ON/OFF vs. PID).

El sistema debe responder en menos de $150\text{ ms}$ al mover controles deslizantes (`RNF-01`), mantener precisión `IEEE-754` (`float64`) con tolerancia relativa $\le 10^{-6}$ (`RNF-02`), operar sin costos recurrentes ni backend productivo (`docs/SRS.md` Sección 1.4) y contar con cobertura unitaria del 100% en el motor matemático (`RNF-06`).

---

## 2. Alternativas consideradas

### Opción A: SPA 100% Frontend (React + TypeScript + Vite) con motor matemático puro en TypeScript (Recomendada)
- **Pros:** Latencia de cálculo local $< 5\text{ ms}$ compatible con `RNF-01`; cero infraestructura backend y despliegue estático gratuito (Sección 1.4); un solo lenguaje, toolchain y pipeline de CI; tests TDD directos contra `CT-01`..`CT-13`.
- **Contras:** Exige implementar y verificar rigurosamente en TypeScript el parser seguro, aritmética polinómica, algoritmo de raíces (Aberth-Ehrlich + detección de multiplicidades vía $\gcd$) y manipulaciones simbólicas acotadas en $K$.

### Opción B: Frontend React + Backend FastAPI / SymPy (Python)
- **Pros:** SymPy provee cálculo simbólico maduro fuera de la caja.
- **Contras:** Latencia de red en sliders incompatibles con `RNF-01`; duplicación de stack, contratos HTTP y CI; *cold starts* y costos recurrentes de hosting productivo prohibidos por `docs/SRS.md` Sección 1.4.

### Opción C: Frontend React + Pyodide / WebAssembly (SymPy en navegador)
- **Pros:** Ejecución local sin backend aprovechando librerías de Python.
- **Contras:** Peso de descarga inicial elevado ($\sim 25\text{--}50\text{ MB}$), tiempo de inicialización alto en navegador y complejidad de empaquetado innecesaria para polinomios acotados a grado $n \le 8$.

---

## 3. Decisión

Se adopta la **Opción A**: arquitectura **100% Frontend (SPA estática) en React + TypeScript + Vite**, con un **motor matemático puro y desacoplado de la interfaz** ubicado en `src/core/math/`.

### 3.1 Estructura del Motor Matemático (`src/core/math/`)

El motor opera sin dependencias de DOM ni de React, exponiendo funciones puras y deterministas:

1. **`parser/`:** Analizador léxico y sintáctico propio (descenso recursivo / *shunting-yard*) que convierte texto ingresado por el usuario (`RF-06`, `RF-08`, `RF-31`) en un AST validado y luego en polinomios o funciones racionales, prohibiendo `eval` y `Function` (`RNF-05`).
2. **`polynomial/`:** Aritmética polinómica exacta en `float64` (suma, resta, multiplicación, división euclidiana, derivada, sustitución binomial $s = r - \sigma$, evaluación de Horner) y cálculo de raíces mediante matriz compañera / algoritmo de Aberth-Ehrlich (convergencia cúbica para grado $n \le 8$).
3. **`blocks/`:** Reducción topológica paso a paso de grafos de bloques (`RF-06`, `RF-07`), superposición de perturbaciones $N(s)$ y transformación de EDO a $P(s)$ (`RF-08`).
4. **`residues/`:** Factorización con completado de cuadrados, residuos gráficos (simples y complejos con exclusión de $s_1, s_2$ en fase), residuos analíticos $A_{ir}$ para polos múltiples (`RF-10`) y antitransformada TIL (`RF-11`).
5. **`routh/`:** Verificación de condiciones necesarias (`RF-12`), tabla de Routh simbólica lineal en $K$ (`RF-13`), casos especiales $\varepsilon$ y fila completa de ceros con $A(s)$ (`RF-14`) y desplazamiento de eje (`RF-15`).
6. **`root-locus/`:** Motor de las 7 reglas de cátedra (`RF-16`–`RF-20`) con barrido adaptativo de $K$ y validación de puntos de prueba $s_1$.
7. **`transient/`:** Parámetros de 2.º orden (Pitágoras e igualación), métricas referidas a $y(\infty)$, política de polos dominantes y medición numérica para $n > 2$ (`RF-21`–`RF-23`), y diseño inverso (`RF-24`).
8. **`simulation/`:** Integrador numérico de paso fijo RK4 (Runge-Kutta de orden 4) para plantas LTI, controladores ON/OFF, P, PI, PD, PID con anti-windup y modelo de consumo energético (`RF-26`–`RF-29`).

### 3.2 Gestión de Estado y Persistencia

- Estado global reactivo centralizado en el navegador (`Zustand`) sincronizado con `localStorage` para persistencia local y serialización `.ctrlproj` (`RF-02`).

---

## 4. Consecuencias

- **Positivas:** Latencia de cálculo típica $< 5\text{ ms}$; despliegue estático gratuito; CI único rápido (`lint`, `typecheck`, `vitest`, `build`); pruebas TDD directas contra `CT-01`..`CT-13`.
- **Negativas:** Mayor esfuerzo inicial en la implementación del núcleo matemático (`src/core/math/polynomial/` y `src/core/math/parser/`) respecto de delegar a una librería simbólica externa.
- **Deuda asumida y mitigación:** El cálculo de raíces múltiples o polinomios mal condicionados en `float64` puede perder precisión cerca de multiplicidad $m \ge 2$. Se mitiga implementando detección de raíces repetidas vía $\gcd(q(s), q'(s))$ antes de correr Aberth-Ehrlich y verificando tolerancia $\le 10^{-6}$ (`RNF-02`) en la suite de tests.

---

## 5. Fuentes consultadas

- **Estado actual: No verificado.** Las versiones exactas, licencias y documentación oficial de `react`, `vite`, `typescript`, `zustand` y `vitest` se contrastarán y fijarán en `package.json` al iniciar el Módulo 0 (andamiaje), tras aprobar Requisitos, Diseño y Plan.
- Referencia de dominio: `docs/SRS.md` (`v1.0.0`, aprobado el 2026-12-27) y casos testigo `CT-01`..`CT-14`.
