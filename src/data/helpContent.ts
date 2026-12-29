import type { AcademicModuleId, SimulationModuleId } from '../store/useControlStore';

export type HelpTabId = 'guide' | 'formula' | 'map' | 'alerts';

export type ScreenGuideId = 'landing' | AcademicModuleId | SimulationModuleId;

export interface HelpTabDefinition {
  id: HelpTabId;
  label: string;
  shortLabel: string;
  description: string;
}

export interface ScreenGuide {
  id: ScreenGuideId;
  title: string;
  badge: string;
  relatedRf: string;
  overview: string;
  steps: readonly string[];
  keyConcepts: readonly { label: string; topicId: string }[];
}

export interface LaplaceTableEntry {
  index: number;
  name: string;
  timeLatex: string;
  laplaceLatex: string;
  notes?: string;
}

export interface FormulaItem {
  topicId: string;
  title: string;
  latex?: string;
  description: string;
  note?: string;
}

export interface FormulaSection {
  id: string;
  shortLabel: string;
  title: string;
  rfRef: string;
  items: readonly FormulaItem[];
}

export interface DampingRegimeRow {
  condition: string;
  poles: string;
  regime: string;
  formulaLatex: string;
  observation: string;
}

export interface ConceptualMapNode {
  id: string;
  order: string;
  title: string;
  subtitle: string;
  rfRef: string;
  transfersOut: string;
  connectsTo: readonly string[];
  summary: string;
  latex?: string;
}

export interface CommonErrorItem {
  id: string;
  topicId: string;
  category: 'alerta-obligatoria' | 'errata-catedra' | 'error-frecuente';
  categoryLabel: string;
  title: string;
  wrongIdea: string;
  correctRule: string;
  latex?: string;
  sourceRef: string;
}

export interface HelpTopic {
  id: string;
  title: string;
  summary: string;
  latex?: string;
  sourceRef: string;
  drawerTab: HelpTabId;
  sectionId?: string;
}

export interface HelpOpenRequest {
  tab?: HelpTabId;
  topicId?: string;
}

type HelpOpenListener = (request: HelpOpenRequest) => void;

const helpOpenListeners = new Set<HelpOpenListener>();

/**
 * Suscribe el panel de ayuda (HelpDrawer) a solicitudes de apertura directa
 * emitidas desde disparadores contextuales '?' (HelpTrigger) sin alterar el estado matemático.
 */
export function subscribeHelpOpenRequest(listener: HelpOpenListener): () => void {
  helpOpenListeners.add(listener);
  return () => {
    helpOpenListeners.delete(listener);
  };
}

export function dispatchHelpOpenRequest(request: HelpOpenRequest): void {
  for (const listener of helpOpenListeners) {
    listener(request);
  }
}

/**
 * Las 4 pestañas de contenido cerrado exigidas por RF-05 y CU-04.
 */
export const HELP_TABS: readonly HelpTabDefinition[] = [
  {
    id: 'guide',
    label: 'Guía de pantalla actual',
    shortLabel: 'Guía actual',
    description: 'Orientación paso a paso para el módulo o vista donde te encontrás.',
  },
  {
    id: 'formula',
    label: 'Formulario oficial',
    shortLabel: 'Formulario',
    description:
      'Convenciones de cátedra, tabla de Laplace, Routh-Hurwitz, 7 Reglas del LGR y Respuesta Transitoria.',
  },
  {
    id: 'map',
    label: 'Mapa de conexiones',
    shortLabel: 'Mapa',
    description: 'Recorrido conceptual de cómo cada módulo alimenta al siguiente en la materia.',
  },
  {
    id: 'alerts',
    label: 'Errores y alertas',
    shortLabel: 'Alertas',
    description:
      'Alertas pedagógicas obligatorias (SRS Sec. 2.3), correcciones del material (Sec. 7) y errores frecuentes.',
  },
] as const;

/**
 * Definición corregida de respuesta transitoria y estacionaria (RF-05, SRS Sec. 7).
 */
export const RESPONSE_DEFINITIONS = {
  transient: {
    topicId: 'respuesta-transitoria-estacionaria',
    title: 'Respuesta transitoria',
    definition:
      'Es la parte de la respuesta temporal y(t) que tiende a cero cuando t → ∞ en un sistema estable. Depende de los polos del sistema y gobierna las oscilaciones, el sobrepico y el tiempo de establecimiento.',
    latex: String.raw`\lim_{t \to \infty} y_{\text{tr}}(t) = 0`,
  },
  steadyState: {
    topicId: 'respuesta-transitoria-estacionaria',
    title: 'Respuesta estacionaria (régimen permanente)',
    definition:
      'Es la parte de la respuesta temporal y(t) que permanece cuando t → ∞. Ante entrada escalón unitario 1(t) en un sistema estable, converge al valor final y(∞) = P(0) = lim_{s→0} s·Y(s).',
    latex: String.raw`y(\infty) = \lim_{t \to \infty} y(t) = P(0) = \lim_{s \to 0} s \cdot Y(s)`,
  },
  errataNote:
    'Corrección verificada (SRS Sección 7 — Transformada de Laplace, diapositiva 8): en la diapositiva de cátedra ambas definiciones figuran intercambiadas. La plataforma aplica la definición matemática correcta: la respuesta transitoria tiende a cero cuando t → ∞ y la estacionaria permanece.',
} as const;

/**
 * Tabla resumida de Transformadas de Laplace verificada (entradas 1 a 11).
 * Entradas 12 y 13 quedan documentadas explícitamente bajo VACÍO-04 hasta recibir el anexo completo.
 */
export const LAPLACE_TABLE_ENTRIES: readonly LaplaceTableEntry[] = [
  {
    index: 1,
    name: 'Impulso unitario',
    timeLatex: String.raw`\delta(t)`,
    laplaceLatex: String.raw`1`,
    notes: 'Entrada impulso (RF-09)',
  },
  {
    index: 2,
    name: 'Escalón unitario',
    timeLatex: String.raw`1(t)`,
    laplaceLatex: String.raw`\frac{1}{s}`,
    notes: 'Entrada por defecto en Routh, LGR y Transitoria',
  },
  {
    index: 3,
    name: 'Rampa unitaria',
    timeLatex: String.raw`t \cdot 1(t)`,
    laplaceLatex: String.raw`\frac{1}{s^2}`,
    notes: 'Vista gráfica diferida a Fase 2 (CT-14)',
  },
  {
    index: 4,
    name: 'Potencia normalizada',
    timeLatex: String.raw`\frac{t^{n-1}}{(n-1)!}\,1(t)`,
    laplaceLatex: String.raw`\frac{1}{s^n}`,
    notes: 'Polo múltiple en el origen (n ≥ 1)',
  },
  {
    index: 5,
    name: 'Exponencial real simple',
    timeLatex: String.raw`e^{-at}`,
    laplaceLatex: String.raw`\frac{1}{s + a}`,
    notes: 'Polo real simple en s = -a (CT-02)',
  },
  {
    index: 6,
    name: 'Exponencial por rampa',
    timeLatex: String.raw`t\,e^{-at}`,
    laplaceLatex: String.raw`\frac{1}{(s + a)^2}`,
    notes: 'Polo real doble en s = -a (CT-11)',
  },
  {
    index: 7,
    name: 'Polo real múltiple (orden r)',
    timeLatex: String.raw`\frac{t^{r-1}}{(r-1)!}\,e^{-at}`,
    laplaceLatex: String.raw`\frac{1}{(s + a)^r}`,
    notes: 'Método analítico A_{ir} (RF-10, TP4 Ej. 5)',
  },
  {
    index: 8,
    name: 'Seno',
    timeLatex: String.raw`\sin(\omega t)`,
    laplaceLatex: String.raw`\frac{\omega}{s^2 + \omega^2}`,
    notes: 'Polos imaginarios puros en ±jω',
  },
  {
    index: 9,
    name: 'Coseno',
    timeLatex: String.raw`\cos(\omega t)`,
    laplaceLatex: String.raw`\frac{s}{s^2 + \omega^2}`,
    notes: 'Polos imaginarios puros en ±jω',
  },
  {
    index: 10,
    name: 'Seno amortiguado',
    timeLatex: String.raw`e^{-\sigma t}\sin(\omega t)`,
    laplaceLatex: String.raw`\frac{\omega}{(s+\sigma)^2 + \omega^2}`,
    notes: 'Completado de cuadrados (RF-09)',
  },
  {
    index: 11,
    name: 'Coseno amortiguado',
    timeLatex: String.raw`e^{-\sigma t}\cos(\omega t)`,
    laplaceLatex: String.raw`\frac{s+\sigma}{(s+\sigma)^2 + \omega^2}`,
    notes: 'Con fase: +R_{PC} e^{-σt} sin(ω_d t + φ) (RF-11)',
  },
] as const;

export const LAPLACE_VACIO_04_NOTE =
  'Nota pendiente (VACÍO-04 — docs/SRS.md Sección 6.1): las entradas 12 y 13 de la tabla completa de Laplace citadas en el TP4 no figuran en la tabla resumida recibida y se incorporarán al contar con el anexo oficial de cátedra. Las entradas 1 a 11 mostradas corresponden a los pares verificados utilizados en el SRS.';

/**
 * Tabla oficial de regímenes de amortiguamiento según ζ (RF-21, SRS Sec. 2.1).
 */
export const DAMPING_REGIME_ROWS: readonly DampingRegimeRow[] = [
  {
    condition: 'ζ > 1',
    poles: 'Reales negativos y distintos',
    regime: 'Sobreamortiguado',
    formulaLatex: String.raw`s_{1,2} = -\zeta\omega_n \pm \omega_n\sqrt{\zeta^2 - 1}`,
    observation: 'Respuesta lenta y monótona sin oscilaciones (fórmula real sin j).',
  },
  {
    condition: 'ζ = 1',
    poles: 'Reales negativos iguales (doble)',
    regime: 'Críticamente amortiguado',
    formulaLatex: String.raw`s_{1,2} = -\omega_n`,
    observation: 'Respuesta más rápida sin sobrepico; coincide con el punto de ruptura en 2.º orden.',
  },
  {
    condition: '0 < ζ < 1',
    poles: 'Complejos conjugados en SPI',
    regime: 'Subamortiguado',
    formulaLatex: String.raw`s_{1,2} = -\zeta\omega_n \pm j\omega_n\sqrt{1 - \zeta^2}`,
    observation: 'Rango óptimo teórico 0,4 < ζ < 0,8; umbral práctico ζ = 0,69 (S_p = 5%).',
  },
  {
    condition: 'ζ = 0',
    poles: 'Imaginarios puros conjugados',
    regime: 'Oscilatorio permanente',
    formulaLatex: String.raw`s_{1,2} = \pm j\omega_n`,
    observation: 'Marginalmente estable; oscilación sostenida de amplitud constante.',
  },
  {
    condition: 'ζ < 0',
    poles: 'Complejos conjugados en SPD',
    regime: 'Inestable (amort. negativo)',
    formulaLatex: String.raw`s_{1,2} = -\zeta\omega_n \pm j\omega_n\sqrt{1 - \zeta^2}\;(\zeta\omega_n < 0)`,
    observation: 'Amplitud divergente en el tiempo; salida fuera de control.',
  },
] as const;

/**
 * Secciones cerradas del Formulario Oficial de Cátedra (Pestaña 2 de RF-05).
 */
export const FORMULA_SECTIONS: readonly FormulaSection[] = [
  {
    id: 'laplace-residuos',
    shortLabel: 'Laplace y Residuos',
    title: 'Propiedades de Laplace, Residuos y TIL',
    rfRef: 'RF-08 · RF-09 · RF-10 · RF-11',
    items: [
      {
        topicId: 'lazo-cerrado',
        title: 'Función de transferencia de lazo cerrado (forma canónica)',
        latex: String.raw`P(s) = \frac{Y(s)}{R(s)} = \frac{\textcolor{#2563eb}{G(s)}}{1 + \textcolor{#2563eb}{G(s)}H(s)}`,
        description:
          'Notación obligatoria de cátedra. Con perturbación externa N(s) se aplica superposición lineal: Y(s) = P_R(s)R(s) + P_N(s)N(s).',
      },
      {
        topicId: 'residuos-til',
        title: 'Transformada de derivadas (EDO con condiciones iniciales nulas)',
        latex: String.raw`\mathcal{L}\left\{\frac{d^n y(t)}{dt^n}\right\} = s^n Y(s)`,
        description: 'Permite pasar directamente de una EDO lineal de coeficientes constantes a P(s) = Y(s)/R(s).',
      },
      {
        topicId: 'residuos-simples',
        title: 'Residuo gráfico para polos reales simples',
        latex: String.raw`|R_i| = \frac{\textcolor{#2563eb}{K} \prod |p_i - z_j|}{\prod_{k \neq i} |p_i - p_k|}, \qquad \operatorname{signo}(R_i) = (-1)^r`,
        description:
          'Para K > 0, r es la cantidad total de polos y ceros reales estrictamente a la derecha de p_i (contados con multiplicidad).',
      },
      {
        topicId: 'residuos-complejos',
        title: 'Residuo gráfico y fase para polos complejos conjugados',
        latex: String.raw`R_{PC} = \frac{2\textcolor{#2563eb}{K}\prod |s_1 - z_j|}{\prod_{k \neq 1} |s_1 - p_k|}, \quad \varphi = \sum \varphi_z - \sum_{k \neq 1,2} \varphi_{p_k}`,
        description:
          'El denominador incluye la distancia 2ω_d al conjugado s_2; en la suma angular φ se excluyen s_1 y s_2, midiendo ángulos en [0°, 360°) antihorario.',
        note: 'Forma temporal canónica: +R_{PC} e^{-σt} sin(ω_d t + φ).',
      },
      {
        topicId: 'residuos-multiples',
        title: 'Método analítico para polos reales múltiples de orden r ≥ 2',
        latex: String.raw`A_{ir} = \frac{1}{(r-i)!}\left[\frac{d^{r-i}}{ds^{r-i}}(s+p_k)^r Y(s)\right]_{s=-p_k}, \quad i = 1,\dots,r`,
        description:
          'Aporta en el dominio temporal los términos A_{ir} · t^{i-1}/(i-1)! · e^{-p_k t} (TP4 Ej. 5).',
      },
    ],
  },
  {
    id: 'routh-hurwitz',
    shortLabel: 'Routh-Hurwitz',
    title: 'Estabilidad y Criterio de Routh-Hurwitz',
    rfRef: 'RF-12 · RF-13 · RF-14 · RF-15',
    items: [
      {
        topicId: 'routh-hurwitz',
        title: 'Condiciones necesarias y operaciones cruzadas de la tabla',
        latex: String.raw`b_1 = \frac{a_{n-1}a_{n-2} - a_n a_{n-3}}{a_{n-1}}, \qquad b_2 = \frac{a_{n-1}a_{n-4} - a_n a_{n-5}}{a_{n-1}}`,
        description:
          'Antes de construir la tabla se verifican las 3 condiciones necesarias de q(s): coeficientes reales, mismo signo y polinomio completo. Cada cambio de signo en la 1.ª columna equivale a un polo en el semiplano derecho (SPD).',
      },
      {
        topicId: 'routh-caso-1',
        title: 'Caso Especial 1: cero en la 1.ª columna (fila no nula)',
        latex: String.raw`0 \;\longrightarrow\; \varepsilon > 0, \qquad \lim_{\varepsilon \to 0^+} \operatorname{signo}(\cdot)`,
        description:
          'Se reemplaza el cero inicial por un infinitésimo positivo ε > 0, se completa la tabla y se evalúan los signos en el límite ε → 0⁺.',
      },
      {
        topicId: 'routh-caso-2',
        title: 'Caso Especial 2: fila completa de ceros (cartel obligatorio)',
        latex: String.raw`A(s) = 0 \;\Longrightarrow\; \frac{dA(s)}{ds} \text{ reemplaza la fila nula}`,
        description:
          'El polinomio auxiliar A(s) proviene de la fila inmediatamente superior. Sin cambios de signo: raíces simples en jω ⇒ marginalmente estable; raíces repetidas en jω ⇒ inestable (Ej. 8c, SRS Sec. 7).',
      },
      {
        topicId: 'routh-desplazamiento',
        title: 'Estabilidad relativa por desplazamiento de eje',
        latex: String.raw`s = r - \sigma \;\Longrightarrow\; q(r - \sigma) = 0`,
        description:
          'Los cambios de signo en la tabla en r indican cuántos polos quedan en la franja (-σ, 0); los restantes se ubican en (-∞, -σ).',
      },
    ],
  },
  {
    id: 'lgr-7-reglas',
    shortLabel: '7 Reglas LGR',
    title: 'Las 7 Reglas del Lugar Geométrico de las Raíces',
    rfRef: 'RF-16 · RF-17 · RF-18 · RF-19 · RF-20',
    items: [
      {
        topicId: 'lgr-7-reglas',
        title: 'Regla 1 (Ramas) y Regla 2 (Eje real)',
        latex: String.raw`N_{\text{ramas}} = n \text{ (polos de } G(s)H(s)\text{)}, \qquad N_{\text{der}} \text{ impar} \implies \in \text{LGR}`,
        description:
          'Las n ramas nacen en los polos de lazo abierto (K = 0) y terminan en m ceros finitos y n − m infinitos (K → ∞). Un punto del eje real pertenece al LGR si tiene un número impar de polos + ceros reales a su derecha.',
      },
      {
        topicId: 'lgr-centroide',
        title: 'Regla 3: Asíntotas, centroide σ_a y ángulos directores',
        latex: String.raw`\textcolor{#0e7490}{\sigma_a} = \frac{\sum_{i=1}^{n} \operatorname{Re}(p_i) - \sum_{j=1}^{m} \operatorname{Re}(z_j)}{n - m}, \qquad \theta_k = \frac{\pm 180^\circ(2k+1)}{n - m}`,
        description:
          'Existen n − m asíntotas rectilíneas convergentes en σ_a (expresado en coordenadas reales del plano s; equivale a −(∑a_i − ∑b_j)/(n − m) cuando se factoriza como (s + a_i)).',
      },
      {
        topicId: 'lgr-ruptura',
        title: 'Regla 4: Punto de ruptura o dispersión',
        latex: String.raw`1 + G(s)H(s) = 0 \;\Rightarrow\; K(s), \qquad \frac{dK}{ds} = 0 \text{ con } K(s_r) > 0`,
        description:
          'Se despeja K(s), se deriva e iguala a cero y se validan únicamente las raíces reales que arrojan K > 0.',
      },
      {
        topicId: 'lgr-regla-5',
        title: 'Regla 5: Cruce con el eje imaginario jω (puente con Routh)',
        latex: String.raw`s = j\omega \;\lor\; \text{Routh Caso 2 } \Rightarrow K_{\text{crit}}, \; \omega_{\text{crit}}`,
        description:
          'Aplica en sistemas de orden n ≥ 3 mediante la fila nula de Routh y A(s) o sustituyendo s = jω. En 2.º orden sin cruce se indica que la regla no corresponde.',
      },
      {
        topicId: 'lgr-regla-6-7',
        title: 'Reglas 6 y 7: Condición de ángulo, módulo y distancias',
        latex: String.raw`\sum \varphi_z - \sum \varphi_p = \pm 180^\circ(2k+1), \qquad \textcolor{#2563eb}{K} = \frac{\prod d_{\text{polos}}}{\prod d_{\text{ceros}}}`,
        description:
          'Solo si s_1 cumple la condición de ángulo pertenece al LGR y se calcula K por condición de módulo |G(s_1)H(s_1)| = 1, verificándolo geométricamente con el cociente de distancias (Regla 7).',
      },
    ],
  },
  {
    id: 'respuesta-transitoria',
    shortLabel: 'Transitoria y Diseño',
    title: 'Parámetros, Respuesta Transitoria y Diseño Inverso',
    rfRef: 'RF-21 · RF-22 · RF-23 · RF-24',
    items: [
      {
        topicId: 'tiempos-transitorios',
        title: 'Forma estándar de 2.º orden y parámetros geométricos',
        latex: String.raw`s^2 + 2\zeta\omega_n s + \omega_n^2 = 0, \qquad \omega_d = \omega_n\sqrt{1-\zeta^2}, \qquad \varphi = \arccos(\zeta)`,
        description:
          'Se calculan en paralelo por Pitágoras en el plano s y por igualación con q(s). Atención: si ningún polo de lazo abierto está en el origen, ω_n² = c ≠ K.',
      },
      {
        topicId: 'metricas-escalon',
        title: 'Métricas temporales referidas a y(∞) = P(0)',
        latex: String.raw`t_r = \frac{t_c}{2}, \quad t_c = \frac{\pi - \varphi}{\omega_d}, \quad t_p = \frac{\pi}{\omega_d}, \quad S_p = e^{-\frac{\zeta\pi}{\sqrt{1-\zeta^2}}}`,
        description:
          'Todas las métricas se evalúan respecto de y(∞) = P(0) y no asumiendo y(∞) = 1. Por convención de cátedra t_r = t_c/2 (SUP-01).',
      },
      {
        topicId: 'bandas-establecimiento',
        title: 'Constante de tiempo T y bandas de establecimiento',
        latex: String.raw`T = \frac{1}{\zeta\omega_n}, \quad t_{s5\%} = 3T, \quad t_{s2\%} = 4T, \quad t_{s1\%} = 4{,}6T, \quad t_{sx\%} = \frac{\ln(x\%)}{-\zeta\omega_n}`,
        description:
          'Las bandas fijas usan los factores oficiales 3T, 4T y 4,6T; la expresión logarítmica (con x% en decimal) aplica al campo configurable.',
      },
      {
        topicId: 'polos-dominantes',
        title: 'Política para orden n > 2 (Polos Dominantes)',
        latex: String.raw`\frac{|\operatorname{Re}(p_{\text{lejano}})|}{|\operatorname{Re}(p_{\text{dominante}})|} \ge 5 \quad \text{y} \quad |\operatorname{Re}(z)| \ge 5\,|\operatorname{Re}(p_{\text{dominante}})|`,
        description:
          'Si hay dominancia sin ceros cercanos (SUP-02) se aproxima a 2.º orden equivalente; de lo contrario se bloquean las fórmulas cerradas y se miden métricas numéricamente sobre y(t).',
      },
      {
        topicId: 'diseno-inverso',
        title: 'Diseño inverso por sobrepico S_p y error estacionario nulo',
        latex: String.raw`a = \frac{\pi^2}{[\ln(S_p)]^2}, \qquad \zeta = \sqrt{\frac{1}{a + 1}}, \qquad P(0) = 1 \text{ (error nulo)}`,
        description:
          'Dado un rango de S_p se obtiene el intervalo de ζ y se despeja K igualando ω_n = b/(2ζ) = √c. Para error estacionario nulo ante escalón en sistema estable se impone P(0) = 1.',
      },
    ],
  },
  {
    id: 'estrategias-control',
    shortLabel: 'Controladores',
    title: 'Estrategias de Control Industrial',
    rfRef: 'RF-26 · RF-27 · RF-28',
    items: [
      {
        topicId: 'estrategias-control',
        title: 'Leyes lineales P, PI, PD y PID (y aviso no lineal ON/OFF)',
        latex: String.raw`P\% = \frac{100}{K_p}, \qquad C_{\text{PID}}(s) = \textcolor{#2563eb}{K_p}\left(1 + \frac{1}{T_i s} + T_d s\right)`,
        description:
          'Los controladores P, PI, PD y PID modifican C(s)G_p(s) y desplazan los polos en el plano s. El control ON/OFF con banda diferencial es no lineal y carece de P(s) lineal.',
      },
    ],
  },
] as const;

/**
 * Mapa conceptual de conexiones entre módulos (Pestaña 3 de RF-05).
 */
export const CONCEPTUAL_MAP_NODES: readonly ConceptualMapNode[] = [
  {
    id: 'map-bloques',
    order: '01',
    title: 'Álgebra de Bloques, EDO e Ingreso Directo',
    subtitle: 'Modelado del sistema físico y reducción canónica',
    rfRef: 'RF-06 · RF-07 · RF-08 · RF-31',
    transfersOut: 'G(s), H(s), K, P(s) y q(s)',
    connectsTo: ['Radiografía del Sistema'],
    summary:
      'Transforma diagramas con realimentación, perturbaciones N(s), ecuaciones diferenciales o expresiones directas en funciones racionales normalizadas.',
    latex: String.raw`P(s) = \frac{G(s)}{1 + G(s)H(s)}`,
  },
  {
    id: 'map-radiografia',
    order: '02',
    title: 'Radiografía del Sistema',
    subtitle: 'Núcleo transversal de 4 expresiones sincronizadas',
    rfRef: 'RF-04 · SUP-03',
    transfersOut: 'G(s)H(s), P(s), q(s) y 1 + G(s)H(s) = 0',
    connectsTo: ['Residuos y TIL', 'Estabilidad Routh-Hurwitz', 'Lugar Geométrico de las Raíces'],
    summary:
      'Expone con colores semánticos las 4 expresiones nodales y determina automáticamente qué módulos son compatibles según el modo de entrada.',
  },
  {
    id: 'map-residuos',
    order: '03',
    title: 'Residuos Gráficos y TIL',
    subtitle: 'De la ubicación de polos/ceros a la forma analítica y(t)',
    rfRef: 'RF-09 · RF-10 · RF-11',
    transfersOut: 'y(t) analítica, residuos R_i / R_{PC} / A_{ir} y y(∞)',
    connectsTo: ['Respuesta Transitoria'],
    summary:
      'A partir de Y(s) = P(s)R(s), factoriza y completa cuadrados para calcular residuos gráficos o analíticos (polos múltiples) y verificar el Teorema del Valor Final.',
  },
  {
    id: 'map-routh',
    order: '04',
    title: 'Estabilidad (Criterio de Routh-Hurwitz)',
    subtitle: 'Estabilidad absoluta, rangos de K y estabilidad relativa',
    rfRef: 'RF-12 · RF-13 · RF-14 · RF-15',
    transfersOut: 'Rango estable de K, K_crit, polos en SPD y eje desplazado',
    connectsTo: ['Regla 5 del LGR', 'Respuesta Transitoria'],
    summary:
      'Determina si existen raíces en el semiplano derecho sin resolver el polinomio, identifica casos especiales (ε y fila nula A(s)) y provee K_crit y ω_crit a la Regla 5 del LGR.',
  },
  {
    id: 'map-lgr',
    order: '05',
    title: 'Lugar Geométrico de las Raíces (7 Reglas)',
    subtitle: 'Trayectoria de los polos de lazo cerrado al variar K',
    rfRef: 'RF-16 · RF-17 · RF-18 · RF-19 · RF-20',
    transfersOut: 'Ramas s(K), punto de ruptura K_pr y punto de operación K',
    connectsTo: ['Respuesta Transitoria y Diseño Inverso'],
    summary:
      'Traza paso a paso y de manera reversible las 7 reglas oficiales desde G(s)H(s) y sincroniza la ganancia K con los polos en el plano s y la curva temporal y(t).',
  },
  {
    id: 'map-transitoria',
    order: '06',
    title: 'Respuesta Transitoria y Diseño Inverso',
    subtitle: 'Métricas dinámicas sobre y(∞) y sintonía de K o H',
    rfRef: 'RF-21 · RF-22 · RF-23 · RF-24',
    transfersOut: 'ω_n, ζ, t_r, t_c, t_p, S_p, t_s y rangos de diseño',
    connectsTo: ['Modo Integrador (TP8)', 'Simulación e Industrial'],
    summary:
      'Evalúa regímenes de amortiguamiento, política de polos dominantes para orden > 2 y resuelve problemas inversos de examen desde cotas de sobrepico o error estacionario nulo.',
  },
  {
    id: 'map-integrador-sim',
    order: '07',
    title: 'Modo Integrador (TP8) y Simulación Física',
    subtitle: 'Cierre teórico-práctico entre cálculo analítico y plantas reales',
    rfRef: 'RF-25 · RF-26 · RF-27 · RF-28 · RF-29 · RF-30',
    transfersOut: 'Plantas lineales transferibles al Modo Académico y reportes PDF/.ctrlproj',
    connectsTo: ['Álgebra de Bloques, EDO e Ingreso Directo'],
    summary:
      'Encadena un ejercicio completo en una sola vista (TP8) y vincula controladores industriales (ON/OFF, P, PI, PD, PID) y escenarios físicos (AC Convencional vs. Inverter, brazo, soldadura) con el plano s.',
  },
] as const;

/**
 * Errores frecuentes, alertas pedagógicas obligatorias (SRS Sec. 2.3)
 * y erratas verificadas del material de cátedra (SRS Sec. 7) — Pestaña 4 de RF-05.
 */
export const COMMON_ERRORS_AND_ALERTS: readonly CommonErrorItem[] = [
  {
    id: 'alert-polos-desplazados',
    topicId: 'polos-desplazados',
    category: 'alerta-obligatoria',
    categoryLabel: 'Alerta obligatoria · SRS 2.3',
    title: 'Polos desplazados del origen (ω_n² ≠ K)',
    wrongIdea: 'Igualar automáticamente ω_n = √K cuando ninguno de los polos de lazo abierto está en s = 0.',
    correctRule:
      'Con polos de lazo abierto en −a_1 y −a_2, el término independiente de q(s) es c = K + a_1·a_2; por lo tanto ω_n² = c ≠ K y ω_n = √c ≠ √K.',
    latex: String.raw`c = K + a_1 a_2 \implies \omega_n = \sqrt{c} \neq \sqrt{K}`,
    sourceRef: 'SRS Sec. 2.3 (#1) · RF-21',
  },
  {
    id: 'alert-banda-inviable',
    topicId: 'banda-inviable',
    category: 'alerta-obligatoria',
    categoryLabel: 'Alerta obligatoria · SRS 2.3',
    title: 'Inviabilidad de banda de establecimiento',
    wrongIdea: 'Usar t_{s5%} = 3T sin comprobar si el sobrepico S_p supera realmente el 5%.',
    correctRule:
      'Cuando ζ > 0,69 el sobrepico resulta S_p < 5%, por lo que t_{s5%} no es viable físicamente y debe recomendarse la banda del 2% (o 1% si S_p < 2%).',
    latex: String.raw`\zeta > 0{,}69 \implies S_{p\%} < 5\% \implies t_{s5\%} \text{ no viable}`,
    sourceRef: 'SRS Sec. 2.3 (#2) · RF-21 · RF-22',
  },
  {
    id: 'alert-rango-routh',
    topicId: 'rango-routh',
    category: 'alerta-obligatoria',
    categoryLabel: 'Alerta obligatoria · SRS 2.3',
    title: 'Rango analítico vs. conceptual en Routh (K > 0)',
    wrongIdea: 'Confundir el intervalo algebraico que sale de las inecuaciones de Routh con la estabilidad física real.',
    correctRule:
      'Siempre se distingue el rango analítico obtenido de la tabla de la restricción física K > 0. Si el sistema es inestable para todo K (ej. CT-06), se informa explícitamente junto con el rango de mínima inestabilidad.',
    sourceRef: 'SRS Sec. 2.3 (#3) · RF-13 · CT-06',
  },
  {
    id: 'alert-fila-ceros',
    topicId: 'routh-caso-2',
    category: 'alerta-obligatoria',
    categoryLabel: 'Alerta obligatoria · SRS 2.3 y Sec. 7',
    title: 'Fila completa de ceros en Routh (Caso Especial 2)',
    wrongIdea: 'Concluir que el sistema es estable solo porque no hay cambios de signo en la 1.ª columna tras derivar A(s).',
    correctRule:
      'Deben analizarse las raíces del polinomio auxiliar A(s): raíces simples en ±jω indican marginalmente estable, pero raíces repetidas en ±jω implican sistema INESTABLE (como en Ej. 8c, donde (s²+1)² tiene polos dobles en ±j).',
    latex: String.raw`(s^2+1)^2(s^2+s+1) = 0 \implies \text{polos dobles en } \pm j \implies \text{Inestable}`,
    sourceRef: 'SRS Sec. 2.3 (#4) · RF-14 · SRS Sec. 7 (Ej. 8c)',
  },
  {
    id: 'errata-laplace-diap8',
    topicId: 'respuesta-transitoria-estacionaria',
    category: 'errata-catedra',
    categoryLabel: 'Corrección material · SRS 7',
    title: 'Definiciones intercambiadas: transitoria vs. estacionaria',
    wrongIdea: 'Definir la transitoria como la parte que permanece y la estacionaria como la que tiende a cero (errata en diapositiva 8 de Transformada de Laplace).',
    correctRule:
      'La respuesta transitoria es la parte que tiende a cero cuando t → ∞; la respuesta estacionaria es la parte que permanece en régimen permanente.',
    sourceRef: 'SRS Sec. 7 · RF-05',
  },
  {
    id: 'errata-rampa-diap20',
    topicId: 'residuos-multiples',
    category: 'errata-catedra',
    categoryLabel: 'Corrección material · SRS 7',
    title: 'Término A_{12}/s en entrada rampa (5.ª Clase, diap. 20)',
    wrongIdea: 'Eliminar el término A_{12}/s en la descomposición de P(s) = 9/(s+3)² ante entrada rampa 1/s².',
    correctRule:
      'Debe conservarse A_{12} = −2/3; sin él resulta y(0) = 2/3 en lugar de 0. La solución verificada (CT-14, Fase 2) es y(t) = t − 2/3 + (2/3)e^{-3t} + t e^{-3t}.',
    sourceRef: 'SRS Sec. 7 · CT-14 (Fase 2)',
  },
  {
    id: 'error-yinf-uno',
    topicId: 'metricas-escalon',
    category: 'error-frecuente',
    categoryLabel: 'Error frecuente',
    title: 'Asumir y(∞) = 1 en métricas temporales',
    wrongIdea: 'Calcular el sobrepico S_p o las bandas de establecimiento alrededor de 1 sin verificar la ganancia de lazo cerrado en DC.',
    correctRule:
      'Todas las métricas temporales y bandas (±5%, ±2%, ±1%) se refieren siempre a y(∞) = P(0) = lim_{s→0} s·Y(s). Además, en la cátedra t_r = t_c/2 (SUP-01).',
    latex: String.raw`S_p = \frac{y_{\max} - y(\infty)}{y(\infty)}, \qquad y(\infty) = P(0)`,
    sourceRef: 'SRS Sec. 2.1 · RF-22 · SUP-01',
  },
  {
    id: 'error-fase-complejos',
    topicId: 'residuos-complejos',
    category: 'error-frecuente',
    categoryLabel: 'Error frecuente',
    title: 'Incluir s_1 o s_2 en el ángulo φ de residuos complejos',
    wrongIdea: 'Restar el ángulo desde el conjugado s_2 (90°) dentro de φ, u olvidar la distancia 2ω_d en el denominador de R_{PC}.',
    correctRule:
      'En R_{PC} sí va el factor 2 arriba y la distancia 2ω_d a s_2 abajo; en cambio, en la fase φ = ∑φ_z − ∑_{k≠1,2} φ_{p_k} se excluyen ambos polos conjugados s_1 y s_2.',
    sourceRef: 'RF-10 · CT-03',
  },
  {
    id: 'error-ingreso-directo-sup03',
    topicId: 'ingreso-directo',
    category: 'error-frecuente',
    categoryLabel: 'Error frecuente',
    title: 'Intentar trazar LGR sin G(s)H(s) en modo (c) o (d)',
    wrongIdea: 'Esperar que el Lugar de las Raíces o Residuos funcionen cuando solo se ingresó P(s) o q(s).',
    correctRule:
      'Según SUP-03: con modo (c) solo P(s) no existe G(s)H(s) y se deshabilita LGR; con modo (d) solo q(s) se habilita únicamente Routh-Hurwitz.',
    sourceRef: 'RF-31 · SUP-03',
  },
] as const;

/**
 * Guías contextuales para cada pantalla de la aplicación (Pestaña 1 de RF-05).
 */
export const SCREEN_GUIDES: Readonly<Record<ScreenGuideId, ScreenGuide>> = {
  landing: {
    id: 'landing',
    title: 'Pantalla de inicio y selección de modo',
    badge: 'Inicio · RF-01',
    relatedRf: 'RF-01 · RF-02 · RF-05',
    overview:
      'Desde la portada elegís si trabajar con resolución analítica paso a paso (Modo Académico) o con experimentación dinámica sobre plantas físicas (Modo Simulación). Ambos entornos comparten el mismo estado matemático.',
    steps: [
      'Elegí "Modo Académico / Aprendizaje" para resolver ejercicios de Trabajos Prácticos (TP3 a TP8) paso a paso.',
      'Elegí "Modo Aplicación / Simulación" para explorar controladores ON/OFF, P, PI, PD, PID y el comparador de Aire Acondicionado Convencional vs. Inverter.',
      'Una vez adentro, podés alternar entre ambos modos desde el selector superior sin perder el sistema activo.',
    ],
    keyConcepts: [
      { label: 'Forma canónica P(s)', topicId: 'lazo-cerrado' },
      { label: 'Código de colores semántico', topicId: 'convencion-colores' },
    ],
  },
  'algebra-bloques': {
    id: 'algebra-bloques',
    title: 'Álgebra de Bloques, Perturbaciones y EDO',
    badge: 'Módulo 01 · Académico',
    relatedRf: 'RF-04 · RF-06 · RF-07 · RF-08 · RF-31',
    overview:
      'Permite definir el sistema mediante el catálogo precargado, ingreso directo algebraico (4 modos), reducción canónica de bloques o ecuación diferencial, mostrando la Radiografía del Sistema fija al cierre.',
    steps: [
      'Cargá un ejemplo oficial desde "Ejemplos" en el encabezado (ej. TP8-Ej2 o TP3-Ej8) o usá "Ingreso directo de expresiones".',
      'Comprobá en la Radiografía del Sistema las 4 expresiones nodales coloreadas y pasá el cursor sobre cada término para ver su rol técnico.',
      'Ajustá la ganancia K activa desde la Radiografía para observar la evaluación instantánea de P(s) y q(s).',
    ],
    keyConcepts: [
      { label: 'Radiografía del Sistema', topicId: 'radiografia-sistema' },
      { label: 'Modos de ingreso directo (SUP-03)', topicId: 'ingreso-directo' },
      { label: 'Lazo cerrado P(s)', topicId: 'lazo-cerrado' },
    ],
  },
  'residuos-til': {
    id: 'residuos-til',
    title: 'Residuos Gráficos y Transformada Inversa (TIL)',
    badge: 'Módulo 02 · Académico',
    relatedRf: 'RF-09 · RF-10 · RF-11',
    overview:
      'Determina la respuesta temporal y(t) a partir de Y(s) = P(s)R(s) aplicando factorización, completado de cuadrados, residuos geométricos para polos simples/complejos y método analítico A_{ir} para polos múltiples.',
    steps: [
      'Verificá que el sistema activo provea P(s) (modos a o c; el modo solo q(s) no habilita este módulo).',
      'Elegí la señal de entrada (Escalón 1/s por defecto o Impulso δ(t)) y revisá el completado de cuadrados para polos complejos.',
      'Contrastá los residuos y la verificación del Teorema del Valor Final antes de analizar la curva y(t).',
    ],
    keyConcepts: [
      { label: 'Transitoria vs. Estacionaria (Sec. 7)', topicId: 'respuesta-transitoria-estacionaria' },
      { label: 'Residuos complejos y fase φ', topicId: 'residuos-complejos' },
      { label: 'Polos reales múltiples A_{ir}', topicId: 'residuos-multiples' },
    ],
  },
  'estabilidad-routh': {
    id: 'estabilidad-routh',
    title: 'Estabilidad Absoluta y Relativa (Routh-Hurwitz)',
    badge: 'Módulo 03 · Académico',
    relatedRf: 'RF-12 · RF-13 · RF-14 · RF-15',
    overview:
      'Evalúa las 3 condiciones necesarias de q(s), arma la tabla de Routh-Hurwitz con operaciones cruzadas, maneja los Casos Especiales 1 (ε) y 2 (fila de ceros con cartel obligatorio) y permite desplazar el eje s = r − σ.',
    steps: [
      'Confirmá q(s) en la Radiografía colapsable superior (o ingresalo directamente en modo d).',
      'Revisá primero las 3 condiciones necesarias y luego los cambios de signo en la 1.ª columna.',
      'Diferenciá siempre el intervalo analítico de K de la restricción física K > 0 y observá el cartel obligatorio ante cualquier fila nula.',
    ],
    keyConcepts: [
      { label: 'Tabla de Routh y condiciones', topicId: 'routh-hurwitz' },
      { label: 'Caso Especial 2: fila de ceros', topicId: 'routh-caso-2' },
      { label: 'Rango analítico vs. físico', topicId: 'rango-routh' },
      { label: 'Desplazamiento de eje s = r − σ', topicId: 'routh-desplazamiento' },
    ],
  },
  'lugar-raices': {
    id: 'lugar-raices',
    title: 'Lugar Geométrico de las Raíces (7 Reglas)',
    badge: 'Módulo 04 · Académico',
    relatedRf: 'RF-16 · RF-17 · RF-18 · RF-19 · RF-20',
    overview:
      'Traza de manera progresiva y reversible las 7 reglas de cátedra a partir de G(s)H(s), conectando la Regla 5 con el Caso 2 de Routh y sincronizando el deslizador de ganancia K con el plano s y y(t).',
    steps: [
      'Asegurate de tener G(s)H(s) definida (modos a o b; el modo solo P(s) deshabilita LGR).',
      'Recorré las Reglas 1 a 7 con "Paso siguiente / Paso anterior" o activá "Ver todo desarrollado".',
      'Contrastá el centroide σ_a, el punto de ruptura con K > 0 y el punto de prueba s_1 (Reglas 6 y 7).',
    ],
    keyConcepts: [
      { label: 'Reglas 1 y 2 del LGR', topicId: 'lgr-7-reglas' },
      { label: 'Centroide σ_a y asíntotas', topicId: 'lgr-centroide' },
      { label: 'Regla 5 y puente con Routh', topicId: 'lgr-regla-5' },
    ],
  },
  'respuesta-transitoria': {
    id: 'respuesta-transitoria',
    title: 'Respuesta Transitoria y Diseño Inverso',
    badge: 'Módulo 05 · Académico',
    relatedRf: 'RF-21 · RF-22 · RF-23 · RF-24',
    overview:
      'Calcula ω_n, ζ, φ, ω_d y las métricas temporales referidas a y(∞) = P(0), aplica el Criterio de Polos Dominantes en orden n > 2 y resuelve problemas de diseño inverso por sobrepico o error estacionario nulo.',
    steps: [
      'Verificá el valor de ganancia K activo en la Radiografía y confirmá el régimen de amortiguamiento según ζ.',
      'Prestá atención a las alertas de polos desplazados del origen (ω_n² ≠ K) y de inviabilidad de banda (ζ > 0,69).',
      'En sistemas de orden > 2, revisá si se cumple dominancia (cociente ≥ 5 sin ceros cercanos) o si corresponde medición numérica.',
    ],
    keyConcepts: [
      { label: 'Polos desplazados del origen', topicId: 'polos-desplazados' },
      { label: 'Métricas referidas a y(∞)', topicId: 'metricas-escalon' },
      { label: 'Inviabilidad de banda t_{s5%}', topicId: 'banda-inviable' },
      { label: 'Diseño inverso', topicId: 'diseno-inverso' },
    ],
  },
  'modo-integrador': {
    id: 'modo-integrador',
    title: 'Modo Integrador (Flujo Estilo TP8)',
    badge: 'Módulo 06 · Académico',
    relatedRf: 'RF-25 · RF-02',
    overview:
      'Reúne en una vista continua el análisis completo de un sistema (ej. TP8-Ej2): Bloques, Radiografía, Routh, LGR, Respuesta Transitoria y Diseño Inverso, listo para exportar en .ctrlproj o imprimir en PDF.',
    steps: [
      'Cargá TP8-Ej2 desde "Ejemplos" o ingresá un par G(s) y H(s) completo en el panel de ingreso directo.',
      'Alterná entre vista paso a paso y "Ver todo desarrollado" según necesites estudiar o revisar el desarrollo completo.',
      'Guardá tu sesión en .ctrlproj o imprimí el resumen desde el menú "Proyecto" del encabezado.',
    ],
    keyConcepts: [
      { label: 'Mapa conceptual completo', topicId: 'modo-integrador' },
      { label: 'Radiografía del Sistema', topicId: 'radiografia-sistema' },
    ],
  },
  'estrategias-control': {
    id: 'estrategias-control',
    title: 'Estrategias de Control Industrial',
    badge: 'Módulo 01 · Simulación',
    relatedRf: 'RF-26 · RF-27',
    overview:
      'Permite experimentar con controladores ON/OFF, P, PI, PD y PID sobre una planta térmica estándar de 1.er orden y observar cómo cada acción lineal desplaza polos y ceros en el mini plano s.',
    steps: [
      'Seleccioná una estrategia (ON/OFF, P, PI, PD o PID) y ajustá K_p, P%, T_i o T_d.',
      'Observá el efecto del offset en control P, su eliminación con acción integral PI y el anticipo T_d en PD.',
      'Recordá que el control ON/OFF con banda diferencial es no lineal y no tiene función de transferencia lineal P(s).',
    ],
    keyConcepts: [
      { label: 'Leyes P, PI, PD, PID y ON/OFF', topicId: 'estrategias-control' },
      { label: 'Código de colores y leyendas', topicId: 'convencion-colores' },
    ],
  },
  'escenarios-fisicos': {
    id: 'escenarios-fisicos',
    title: 'Escenarios Físicos e Industriales',
    badge: 'Módulo 02 · Simulación',
    relatedRf: 'RF-28 · RF-29 · RF-30',
    overview:
      'Simula procesos físicos animados acoplados al plano s y a y(t), comenzando por el caso insignia de Aire Acondicionado Convencional (ON/OFF) vs. Inverter (PID) y permitiendo transferir plantas lineales al Modo Académico.',
    steps: [
      'Compará en tiempo real la oscilación y consumo del compresor Convencional frente a la modulación continua del Inverter.',
      'Explorá brazo robótico (TP7-Ej4), estación de soldadura (TP6-Ej10), vehículo explorador (TP5-Ej7), intercambiador y cinta.',
      'Usá "Abrir en Modo Académico" en cualquier planta lineal para estudiarla formalmente en Routh, LGR y Transitoria.',
    ],
    keyConcepts: [
      { label: 'Estrategias industriales', topicId: 'estrategias-control' },
      { label: 'Polos dominantes (orden > 2)', topicId: 'polos-dominantes' },
    ],
  },
};

/**
 * Índice cerrado de temas contextuales consumidos por HelpTrigger ('?') y CalculationStep.helpTopicId.
 */
export const HELP_TOPICS: Readonly<Record<string, HelpTopic>> = {
  'lazo-cerrado': {
    id: 'lazo-cerrado',
    title: 'Función de transferencia de lazo cerrado P(s)',
    summary:
      'En la cátedra el lazo cerrado se denota siempre P(s) = Y(s)/R(s) = G(s)/(1 + G(s)H(s)). Sus polos coinciden con las raíces del polinomio característico q(s).',
    latex: String.raw`P(s) = \frac{Y(s)}{R(s)} = \frac{\textcolor{#2563eb}{G(s)}}{1 + \textcolor{#2563eb}{G(s)}H(s)}`,
    sourceRef: 'SRS Sec. 2.1 · RF-07',
    drawerTab: 'formula',
    sectionId: 'laplace-residuos',
  },
  'radiografia-sistema': {
    id: 'radiografia-sistema',
    title: 'Radiografía del Sistema',
    summary:
      'Reúne de forma sincronizada las 4 expresiones nodales del sistema activo: G(s)H(s), P(s), q(s) y 1 + G(s)H(s) = 0, coloreadas según la Sección 2.2 del SRS.',
    sourceRef: 'RF-04 · SRS Sec. 2.2',
    drawerTab: 'map',
  },
  'ingreso-directo': {
    id: 'ingreso-directo',
    title: 'Ingreso directo de expresiones (4 modos y SUP-03)',
    summary:
      'Permite ingresar (a) G(s) y H(s), (b) G(s)H(s), (c) solo P(s) o (d) solo q(s) validando sintaxis segura (grado ≤ 8). En modo (c) se deshabilita LGR y en modo (d) solo queda habilitado Routh.',
    sourceRef: 'RF-31 · SUP-03 · RNF-05',
    drawerTab: 'alerts',
  },
  'respuesta-transitoria-estacionaria': {
    id: 'respuesta-transitoria-estacionaria',
    title: 'Respuesta transitoria vs. estacionaria',
    summary:
      'La respuesta transitoria tiende a cero cuando t → ∞; la estacionaria permanece en régimen permanente (y(∞) = P(0) ante escalón en sistemas estables). Corrige el intercambio de la diapositiva 8 de Laplace.',
    latex: String.raw`\lim_{t \to \infty} y_{\text{tr}}(t) = 0, \qquad y(\infty) = P(0)`,
    sourceRef: 'RF-05 · SRS Sec. 7',
    drawerTab: 'formula',
    sectionId: 'definiciones',
  },
  'residuos-til': {
    id: 'residuos-til',
    title: 'Residuos gráficos, polos múltiples y TIL',
    summary:
      'A partir de Y(s) = P(s)R(s), factoriza polos reales simples, complejos conjugados [(s+σ)² + ω²] y polos múltiples (s+p)^r para construir y(t) y verificar el Teorema del Valor Final.',
    latex: String.raw`Y(s) = P(s)R(s) \;\xrightarrow{\;\mathcal{L}^{-1}\;}\; y(t)`,
    sourceRef: 'RF-09 · RF-10 · RF-11',
    drawerTab: 'formula',
    sectionId: 'laplace-residuos',
  },
  'residuos-simples': {
    id: 'residuos-simples',
    title: 'Residuo gráfico para polos reales simples',
    summary:
      'Magnitud dada por el producto de distancias desde ceros dividido por distancias desde los demás polos (por K), con signo (−1)^r según r polos y ceros reales estrictamente a la derecha.',
    latex: String.raw`|R_i| = \frac{K \prod |p_i - z_j|}{\prod_{k \neq i} |p_i - p_k|}`,
    sourceRef: 'RF-10 · CT-02',
    drawerTab: 'formula',
    sectionId: 'laplace-residuos',
  },
  'residuos-complejos': {
    id: 'residuos-complejos',
    title: 'Residuos y fase para polos complejos conjugados',
    summary:
      'R_{PC} lleva factor 2 en el numerador y la distancia 2ω_d a s_2 en el denominador. La fase φ = ∑φ_z − ∑_{k≠1,2} φ_{p_k} excluye explícitamente a s_1 y s_2.',
    latex: String.raw`R_{PC} = \frac{2K\prod |s_1 - z_j|}{\prod_{k \neq 1} |s_1 - p_k|}, \quad \varphi = \sum\varphi_z - \sum_{k \neq 1,2}\varphi_{p_k}`,
    sourceRef: 'RF-10 · RF-11 · CT-03',
    drawerTab: 'formula',
    sectionId: 'laplace-residuos',
  },
  'residuos-multiples': {
    id: 'residuos-multiples',
    title: 'Polos reales múltiples (método analítico TP4)',
    summary:
      'Para un polo de multiplicidad r ≥ 2 se derivan los coeficientes A_{ir} mediante la fórmula de derivación de orden r − i y se antitransforman con t^{i-1}/(i-1)! · e^{-p_k t}.',
    latex: String.raw`A_{ir} = \frac{1}{(r-i)!}\left[\frac{d^{r-i}}{ds^{r-i}}(s+p_k)^r Y(s)\right]_{s=-p_k}`,
    sourceRef: 'RF-10 · CT-11',
    drawerTab: 'formula',
    sectionId: 'laplace-residuos',
  },
  'routh-hurwitz': {
    id: 'routh-hurwitz',
    title: 'Criterio de Estabilidad de Routh-Hurwitz',
    summary:
      'Evalúa condiciones necesarias de q(s) y construye la tabla desde s^n hasta s^0. La cantidad de cambios de signo en la 1.ª columna indica cuántos polos se ubican en el semiplano derecho.',
    latex: String.raw`\textcolor{#b45309}{q(s) = a_n s^n + a_{n-1}s^{n-1} + \dots + a_0 = 0}`,
    sourceRef: 'RF-12 · RF-13',
    drawerTab: 'formula',
    sectionId: 'routh-hurwitz',
  },
  'routh-caso-1': {
    id: 'routh-caso-1',
    title: 'Caso Especial 1 de Routh (cero inicial ε)',
    summary:
      'Si el primer elemento de una fila no nula es cero, se sustituye por ε > 0 y se evalúan los signos de la primera columna tomando el límite ε → 0⁺.',
    sourceRef: 'RF-14 · CT-07 (8a)',
    drawerTab: 'formula',
    sectionId: 'routh-hurwitz',
  },
  'routh-caso-2': {
    id: 'routh-caso-2',
    title: 'Caso Especial 2 de Routh (fila completa de ceros)',
    summary:
      'Se construye el polinomio auxiliar A(s) con la fila anterior y se deriva dA(s)/ds. Sin cambios de signo, raíces simples en ±jω dan marginalmente estable y raíces repetidas en ±jω son inestables (Ej. 8c).',
    latex: String.raw`A(s) = 0 \;\Longrightarrow\; \frac{dA(s)}{ds}`,
    sourceRef: 'RF-14 · SRS Sec. 2.3 · Sec. 7',
    drawerTab: 'alerts',
  },
  'rango-routh': {
    id: 'rango-routh',
    title: 'Rango analítico vs. conceptual (K > 0)',
    summary:
      'Distinguí siempre las cotas algebraicas obtenidas de la tabla frente a la condición física K > 0. Si ninguna K estabiliza el sistema, se informa la zona de mínima inestabilidad.',
    sourceRef: 'SRS Sec. 2.3 · RF-13 · CT-06',
    drawerTab: 'alerts',
  },
  'routh-desplazamiento': {
    id: 'routh-desplazamiento',
    title: 'Desplazamiento de eje (estabilidad relativa)',
    summary:
      'Al sustituir s = r − σ en q(s), los cambios de signo de la nueva tabla en r cuentan los polos ubicados entre −σ y 0; el resto queda a la izquierda de −σ.',
    latex: String.raw`s = r - \sigma`,
    sourceRef: 'RF-15 · CT-05',
    drawerTab: 'formula',
    sectionId: 'routh-hurwitz',
  },
  'lgr-7-reglas': {
    id: 'lgr-7-reglas',
    title: 'Las 7 Reglas del Lugar Geométrico de las Raíces',
    summary:
      'Describen el recorrido de los polos de lazo cerrado al variar K desde 0 a ∞: ramas, eje real, asíntotas/centroide, punto de ruptura, cruce jω, condición de ángulo/módulo y verificación por distancias.',
    latex: String.raw`\textcolor{#0e7490}{\sigma_a} = \frac{\sum \operatorname{Re}(p_i) - \sum \operatorname{Re}(z_j)}{n - m}`,
    sourceRef: 'RF-16 · RF-17 · RF-18 · RF-19 · RF-20',
    drawerTab: 'formula',
    sectionId: 'lgr-7-reglas',
  },
  'lgr-centroide': {
    id: 'lgr-centroide',
    title: 'Centroide σ_a y asíntotas del LGR (Regla 3)',
    summary:
      'Se calcula con coordenadas reales del plano s: (∑Re(p_i) − ∑Re(z_j))/(n − m). Los ángulos de las n − m asíntotas son ±180°(2k+1)/(n − m).',
    latex: String.raw`\sigma_a = \frac{\sum \operatorname{Re}(p_i) - \sum \operatorname{Re}(z_j)}{n - m}`,
    sourceRef: 'RF-16 · CT-08',
    drawerTab: 'formula',
    sectionId: 'lgr-7-reglas',
  },
  'lgr-ruptura': {
    id: 'lgr-ruptura',
    title: 'Punto de ruptura (Regla 4)',
    summary:
      'Se despeja K(s) desde 1 + G(s)H(s) = 0, se resuelve dK/ds = 0 y se aceptan únicamente raíces reales con K > 0.',
    latex: String.raw`\frac{dK}{ds} = 0, \qquad K(s_r) > 0`,
    sourceRef: 'RF-16 · CT-08',
    drawerTab: 'formula',
    sectionId: 'lgr-7-reglas',
  },
  'lgr-regla-5': {
    id: 'lgr-regla-5',
    title: 'Regla 5 del LGR: cruce con jω y puente con Routh',
    summary:
      'Para grado n ≥ 3 determina K_crit y los cruces ±jω_crit usando la tabla de Routh (Caso 2) y sustitución s = jω. En 2.º orden sin cruce se informa que no corresponde.',
    sourceRef: 'RF-17 · RF-14',
    drawerTab: 'formula',
    sectionId: 'lgr-7-reglas',
  },
  'lgr-regla-6-7': {
    id: 'lgr-regla-6-7',
    title: 'Reglas 6 y 7: punto de prueba s_1 y distancias',
    summary:
      'Un punto s_1 pertenece al LGR solo si ∑φ_z − ∑φ_p = ±180°(2k+1); entonces K se calcula por condición de módulo y se corrobora como ∏d_polos / ∏d_ceros.',
    sourceRef: 'RF-18 · RF-19 · CT-08',
    drawerTab: 'formula',
    sectionId: 'lgr-7-reglas',
  },
  'polos-desplazados': {
    id: 'polos-desplazados',
    title: 'Alerta: polos desplazados del origen',
    summary:
      'Cuando ningún polo de lazo abierto está en el origen, c = K + a_1 a_2 y por lo tanto ω_n² = c ≠ K (ω_n ≠ √K).',
    latex: String.raw`\omega_n^2 = c = K + a_1 a_2 \neq K`,
    sourceRef: 'SRS Sec. 2.3 · RF-21',
    drawerTab: 'alerts',
  },
  'tiempos-transitorios': {
    id: 'tiempos-transitorios',
    title: 'Parámetros dinámicos y respuesta transitoria',
    summary:
      'Determina ω_n, ζ, φ, ω_d y las métricas t_r, t_c, t_p, S_p y t_s referidas siempre al valor final real y(∞) = P(0), junto con el rango óptimo 0,4 < ζ < 0,8.',
    latex: String.raw`t_r = \frac{t_c}{2}, \qquad S_p = e^{-\frac{\zeta\pi}{\sqrt{1-\zeta^2}}}`,
    sourceRef: 'RF-21 · RF-22 · SRS Sec. 2.1',
    drawerTab: 'formula',
    sectionId: 'respuesta-transitoria',
  },
  'metricas-escalon': {
    id: 'metricas-escalon',
    title: 'Métricas temporales referidas a y(∞) = P(0)',
    summary:
      'Nunca se asume y(∞) = 1: t_c es el primer cruce por y(∞), t_r = t_c/2 (convención de cátedra SUP-01) y las bandas se centran en y(∞)·(1 ± x%).',
    latex: String.raw`y(\infty) = P(0), \qquad t_r = \frac{t_c}{2}`,
    sourceRef: 'SRS Sec. 2.1 · RF-22 · SUP-01',
    drawerTab: 'formula',
    sectionId: 'respuesta-transitoria',
  },
  'bandas-establecimiento': {
    id: 'bandas-establecimiento',
    title: 'Bandas de establecimiento (3T, 4T, 4,6T)',
    summary:
      'Con T = 1/(ζω_n), las bandas oficiales son t_{s5%}=3T, t_{s2%}=4T y t_{s1%}=4,6T. El campo configurable usa la fórmula logarítmica ln(x%)/(−ζω_n).',
    latex: String.raw`t_{s5\%}=3T, \quad t_{s2\%}=4T, \quad t_{s1\%}=4{,}6T`,
    sourceRef: 'SRS Sec. 2.1 · RF-22',
    drawerTab: 'formula',
    sectionId: 'respuesta-transitoria',
  },
  'banda-inviable': {
    id: 'banda-inviable',
    title: 'Alerta: inviabilidad de banda de establecimiento',
    summary:
      'Si S_p es menor que la banda evaluada (ej. ζ > 0,69 ⇒ S_p < 5%), la banda del 5% no es viable y se recomienda evaluar la banda del 2%.',
    sourceRef: 'SRS Sec. 2.3 · RF-21 · RF-22',
    drawerTab: 'alerts',
  },
  'polos-dominantes': {
    id: 'polos-dominantes',
    title: 'Criterio de Polos Dominantes (orden n > 2)',
    summary:
      'Se habilita la aproximación a 2.º orden solo si |Re(p_lejano)| / |Re(p_dominante)| ≥ 5 y no hay ceros cercanos (SUP-02). Sin dominancia se miden métricas numéricamente sobre y(t).',
    sourceRef: 'RF-23 · SUP-02',
    drawerTab: 'formula',
    sectionId: 'respuesta-transitoria',
  },
  'diseno-inverso': {
    id: 'diseno-inverso',
    title: 'Diseño inverso de ganancia K o realimentación H',
    summary:
      'Despeja rangos de ζ y K desde cotas de sobrepico S_p, mapea tramos de polos en el plano s o impone P(0) = 1 para error estacionario nulo.',
    latex: String.raw`a = \frac{\pi^2}{[\ln(S_p)]^2}, \qquad \zeta = \sqrt{\frac{1}{a+1}}`,
    sourceRef: 'RF-24 · CT-10 · CT-12',
    drawerTab: 'formula',
    sectionId: 'respuesta-transitoria',
  },
  'modo-integrador': {
    id: 'modo-integrador',
    title: 'Modo Integrador (flujo continuo TP8)',
    summary:
      'Conecta en una sola pantalla Bloques, Radiografía, Routh, las 7 Reglas del LGR, Respuesta Transitoria y Diseño Inverso sobre un mismo ejercicio.',
    sourceRef: 'RF-25 · CT-10',
    drawerTab: 'map',
  },
  'estrategias-control': {
    id: 'estrategias-control',
    title: 'Estrategias de control ON/OFF, P, PI, PD y PID',
    summary:
      'Relaciona P% = 100/K_p, tiempo integral T_i y anticipo derivativo T_d sobre la planta térmica estándar, mostrando su efecto lineal en el mini plano s (excepto ON/OFF no lineal).',
    latex: String.raw`C(s) = \textcolor{#2563eb}{K_p}\left(1 + \frac{1}{T_i s} + T_d s\right)`,
    sourceRef: 'RF-26 · RF-27',
    drawerTab: 'formula',
    sectionId: 'estrategias-control',
  },
  'escenarios-fisicos': {
    id: 'escenarios-fisicos',
    title: 'Escenarios físicos e industriales y transferencia',
    summary:
      'Simula plantas físicas animadas (AC Convencional vs. Inverter, brazo robótico, soldadura, explorador, intercambiador, cinta) y permite abrir cualquier planta lineal en el Modo Académico.',
    sourceRef: 'RF-28 · RF-29 · RF-30',
    drawerTab: 'map',
  },
  'convencion-colores': {
    id: 'convencion-colores',
    title: 'Código de colores y símbolos semánticos',
    summary:
      'Triángulo rojo (△) para polos, etiqueta púrpura para ±jω, círculo naranja (○) para ceros, cruz negra (×) para 1/s en origen, celeste punteado para vectores y rojo punteado para asíntotas.',
    sourceRef: 'SRS Sec. 2.2 · RF-05',
    drawerTab: 'formula',
    sectionId: 'convenciones-visuales',
  },
};

export function getHelpTopic(topicId: string): HelpTopic | undefined {
  if (!topicId || !Object.prototype.hasOwnProperty.call(HELP_TOPICS, topicId)) {
    return undefined;
  }
  return HELP_TOPICS[topicId];
}
