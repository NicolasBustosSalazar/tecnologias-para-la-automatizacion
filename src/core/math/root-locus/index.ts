import type {
  CalculationStep,
  Complex,
  PoleOrZero,
  RationalFunction,
  RootLocusLayerState,
  RootLocusResult,
  TestPointEvaluation,
} from '../types';
import {
  formatLatexNumber,
  formatParametricPolynomialLatex,
  formatRationalFunctionLatex,
  formatRealPolynomialLatex,
  SEMANTIC_LATEX_COLORS,
} from '../polynomial/latex';
import { formatNumberPlainEs } from '../routh/tableBuilder';
import {
  ROOT_LOCUS_AXIS_TOL,
  computeAsymptotes,
  computeBreakawayPoints,
  computeRealAxisSegments,
  validateOpenLoopForRootLocus,
} from './rules1to4';
import { computeRule5JwCrossings } from './rule5JwCrossings';
import {
  evaluateRootLocusTestPoint,
  suggestValidTestPoint,
  type EvaluateTestPointOptions,
} from './rules6to7TestPoint';
import { buildKIntervalsTable, traceRootLocusBranches } from './branches';

export interface RootLocusOptions {
  decimals?: 2 | 3;
  semanticColors?: boolean;
  /** Punto de prueba s_1 explícito (Regla 6 — prueba libre) */
  testPoint?: Complex;
  /** Modalidad del punto de prueba ('free-test' por defecto si se provee testPoint) */
  testPointMode?: 'free-test' | 'suggested';
  /** Si true y no se pasa testPoint, sugiere automáticamente un punto válido s_1 (default true) */
  autoSuggestTestPoint?: boolean;
  /** Tolerancia angular en grados para la condición de ángulo (default 0.1°) */
  angleToleranceDeg?: number;
  /** Ganancia máxima K_max para el trazado de ramas */
  kMax?: number;
  /** Cantidad orientativa de muestras de K para el barrido de ramas */
  sampleCount?: number;
}

function formatComplexLatex(z: Complex, decimals: 2 | 3): string {
  const reZero = Math.abs(z.re) <= ROOT_LOCUS_AXIS_TOL;
  const imZero = Math.abs(z.im) <= ROOT_LOCUS_AXIS_TOL;
  if (imZero) {
    return formatLatexNumber(z.re, decimals);
  }
  const absIm = Math.abs(z.im);
  const imCoeff = Math.abs(absIm - 1) <= 1e-6 ? 'j' : `j${formatLatexNumber(absIm, decimals)}`;
  if (reZero) {
    return z.im < 0 ? `-${imCoeff}` : imCoeff;
  }
  const sign = z.im < 0 ? ' - ' : ' + ';
  return `${formatLatexNumber(z.re, decimals)}${sign}${imCoeff}`;
}

function formatSingularitiesLatex(
  symbol: 'p' | 'z',
  items: readonly PoleOrZero[],
  decimals: 2 | 3
): string {
  if (items.length === 0) {
    return `\\text{Sin ceros finitos } (m = 0)`;
  }
  const entries = items.map((item, idx) => {
    const multNote = item.multiplicity > 1 ? `\\;(\\text{mult. }${item.multiplicity})` : '';
    return `${symbol}_{${idx + 1}} = ${formatComplexLatex(item.value, decimals)}${multNote}`;
  });
  return entries.join(',\\quad ');
}

function formatRealSegmentLatex(from: number, to: number, decimals: 2 | 3): string {
  const left = Number.isFinite(from) ? formatLatexNumber(from, decimals) : '-\\infty';
  const right = formatLatexNumber(to, decimals);
  return `(${left},\\; ${right})`;
}

/**
 * Evalúa un punto de prueba complejo s_1 sobre el Lugar Geométrico de las Raíces
 * aplicando la condición de ángulo (Regla 6), módulo (Regla 6) y producto de distancias (Regla 7)
 * (RF-18, RF-19, CT-08, CU-09 FE-01).
 */
export function evaluateTestPoint(
  openLoopGH: RationalFunction,
  s1: Complex,
  mode: 'free-test' | 'suggested' = 'free-test',
  options: EvaluateTestPointOptions = {}
): TestPointEvaluation {
  return evaluateRootLocusTestPoint(openLoopGH, s1, mode, options);
}

/**
 * Orquestador principal del motor puro del Lugar Geométrico de las Raíces (RF-16..RF-20,
 * CT-08, CT-10, RNF-01, RNF-02): ejecuta las 7 Reglas de Cátedra con estado gráfico reversible
 * `CalculationStep<RootLocusLayerState>[]`, puente con Routh Caso 2 y barrido continuo de ramas.
 */
export function computeRootLocus(
  openLoopGH: RationalFunction,
  options: RootLocusOptions = {}
): RootLocusResult {
  const decimals = options.decimals ?? 3;
  const semanticColors = options.semanticColors ?? false;
  const autoSuggestTestPoint = options.autoSuggestTestPoint ?? true;

  const normalized = validateOpenLoopForRootLocus(openLoopGH);
  const { n, m, openLoopPoles, openLoopZeros, characteristicPoly } = normalized;

  // Regla 1, 2, 3, 4
  const branchCount = n;
  const realAxisSegments = computeRealAxisSegments(openLoopPoles, openLoopZeros);
  const asymptotes = computeAsymptotes(openLoopPoles, openLoopZeros);
  const breakaway = computeBreakawayPoints(normalized);

  // Regla 5 (puente con Routh Caso 2 + sustitución directa s = jω)
  const rule5 = computeRule5JwCrossings(normalized, { decimals, semanticColors });

  // Barrido continuo de ramas y tabla por tramos de K (RF-20)
  const traced = traceRootLocusBranches(
    normalized,
    breakaway.breakawayPoints,
    rule5.jwCrossings.points,
    {
      kMax: options.kMax,
      sampleCount: options.sampleCount,
    }
  );
  const kIntervalsTable = buildKIntervalsTable(
    normalized,
    breakaway.breakawayPoints,
    rule5.jwCrossings.points,
    decimals
  );

  // Reglas 6 y 7: punto de prueba s_1 (libre o sugerido)
  let testPointEvaluation: TestPointEvaluation | undefined;
  if (options.testPoint) {
    testPointEvaluation = evaluateRootLocusTestPoint(
      normalized.openLoopGH,
      options.testPoint,
      options.testPointMode ?? 'free-test',
      { angleToleranceDeg: options.angleToleranceDeg }
    );
  } else if (autoSuggestTestPoint) {
    const suggested = suggestValidTestPoint(normalized, traced.branches);
    testPointEvaluation = evaluateRootLocusTestPoint(
      normalized.openLoopGH,
      suggested,
      'suggested',
      { angleToleranceDeg: options.angleToleranceDeg }
    );
  }

  // Construcción de los 7 pasos pedagógicos con capas reversibles
  const ghLatex = formatRationalFunctionLatex(normalized.openLoopGH, {
    decimals,
    semanticColors,
  });
  const qLatex = formatParametricPolynomialLatex(characteristicPoly, {
    decimals,
    semanticColors,
  });

  const step1: CalculationStep<RootLocusLayerState> = {
    id: 'lgr-rule-1',
    index: 0,
    title: 'Regla 1: Polos, ceros de lazo abierto y número de ramas',
    summary: `El sistema posee n = ${n} polos y m = ${m} ceros finitos en lazo abierto. Existen ${branchCount} ramas que parten de los polos en K = 0 y terminan en ${m} ceros finitos y ${n - m} ceros en el infinito.`,
    latexBlocks: [
      `G(s)H(s) = ${ghLatex}`,
      formatSingularitiesLatex('p', openLoopPoles, decimals),
      formatSingularitiesLatex('z', openLoopZeros, decimals),
    ],
    helpTopicId: 'lgr-7-reglas',
    visualLayerState: { visibleRules: [1] },
  };

  const belongingSegments = realAxisSegments.filter((seg) => seg.belongs);
  const step2Latex =
    belongingSegments.length > 0
      ? belongingSegments
          .map((seg) => formatRealSegmentLatex(seg.from, seg.to, decimals))
          .join('\\; \\cup \\; ')
      : '\\text{Ningún tramo del eje real pertenece al LGR}';

  const step2: CalculationStep<RootLocusLayerState> = {
    id: 'lgr-rule-2',
    index: 1,
    title: 'Regla 2: Segmentos sobre el eje real',
    summary:
      belongingSegments.length > 0
        ? `Un punto del eje real pertenece al LGR si tiene un número impar de polos y ceros reales a su derecha. Se identificaron ${belongingSegments.length} tramo(s) activos.`
        : 'Ningún intervalo del eje real tiene una cantidad impar de singularidades reales a su derecha.',
    latexBlocks: [`\\text{Eje real} \\cap \\text{LGR} = ${step2Latex}`],
    helpTopicId: 'lgr-7-reglas',
    visualLayerState: { visibleRules: [1, 2] },
  };

  const sigmaAToken = semanticColors
    ? `\\textcolor{${SEMANTIC_LATEX_COLORS.geometric}}{\\sigma_a}`
    : '\\sigma_a';

  const step3LatexBlocks =
    asymptotes.count > 0
      ? [
          `${sigmaAToken} = \\frac{\\sum \\operatorname{Re}(p_i) - \\sum \\operatorname{Re}(z_j)}{n - m} = ${formatLatexNumber(
            asymptotes.centroid,
            decimals
          )}`,
          `\\theta_k = \\frac{\\pm 180^\\circ(2k+1)}{${asymptotes.count}} \\;\\Rightarrow\\; ${asymptotes.anglesDeg
            .map((a) => `${formatLatexNumber(a, decimals)}^\\circ`)
            .join(',\\; ')}`,
        ]
      : ['n - m = 0 \\;\\Rightarrow\\; \\text{Sin asíntotas hacia el infinito}'];

  const step3: CalculationStep<RootLocusLayerState> = {
    id: 'lgr-rule-3',
    index: 2,
    title: 'Regla 3: Asíntotas, centroide y ángulos directores',
    summary:
      asymptotes.count > 0
        ? `Hay n - m = ${asymptotes.count} asíntota(s) con centroide en σ_a = ${formatNumberPlainEs(
            asymptotes.centroid,
            decimals
          )} (calculado en coordenadas reales del plano s; equivale a -(∑a_i - ∑b_j)/(n - m) al factorizar como (s + a_i)).`
        : 'Como n = m, todas las ramas terminan en ceros finitos y no existen asíntotas al infinito.',
    latexBlocks: step3LatexBlocks,
    helpTopicId: 'lgr-centroide',
    visualLayerState: { visibleRules: [1, 2, 3] },
  };

  const validBreakaways = breakaway.breakawayPoints.filter((bp) => bp.valid);
  const denLatex = formatRealPolynomialLatex(normalized.openLoopGH.den, { decimals });
  const numLatex = formatRealPolynomialLatex(normalized.openLoopGH.num, { decimals });
  const derivLatex = formatRealPolynomialLatex(breakaway.derivativeNumPoly, { decimals });
  const kMultPrefix =
    Math.abs(normalized.openLoopGH.kMultiplier - 1) <= 1e-9
      ? ''
      : `${formatLatexNumber(normalized.openLoopGH.kMultiplier, decimals)}\\,`;

  const step4LatexBlocks: string[] = [
    `K(s) = -\\frac{${denLatex}}{${kMultPrefix}${numLatex}}, \\qquad \\frac{dK}{ds} = 0 \\;\\Rightarrow\\; ${derivLatex} = 0`,
  ];
  if (validBreakaways.length > 0) {
    step4LatexBlocks.push(
      validBreakaways
        .map(
          (bp) =>
            `s = ${formatLatexNumber(bp.s, decimals)} \\;\\Rightarrow\\; K = ${formatLatexNumber(
              bp.k,
              decimals
            )} > 0`
        )
        .join(',\\quad ')
    );
  } else {
    step4LatexBlocks.push('\\text{Sin puntos reales de ruptura con } K > 0');
  }

  const step4: CalculationStep<RootLocusLayerState> = {
    id: 'lgr-rule-4',
    index: 3,
    title: 'Regla 4: Puntos de ruptura o dispersión (dK/ds = 0)',
    summary:
      validBreakaways.length > 0
        ? `Despejando K(s) desde 1 + G(s)H(s) = 0 y resolviendo dK/ds = 0, se validaron ${validBreakaways.length} punto(s) real(es) con K > 0.`
        : 'No existen raíces reales de dK/ds = 0 que produzcan una ganancia positiva K > 0.',
    latexBlocks: step4LatexBlocks,
    helpTopicId: 'lgr-ruptura',
    visualLayerState: { visibleRules: [1, 2, 3, 4] },
  };

  const step5LatexBlocks: string[] = [`q(s) = ${qLatex} = 0`];
  if (rule5.jwCrossings.applicable) {
    for (const aux of rule5.auxiliaryPolyLatexList) {
      step5LatexBlocks.push(aux);
    }
    step5LatexBlocks.push(
      rule5.jwCrossings.points
        .map(
          (pt) =>
            `K_{\\text{crit}} = ${formatLatexNumber(pt.kCrit, decimals)}, \\; s = \\pm j${formatLatexNumber(
              pt.omega,
              decimals
            )}`
        )
        .join(';\\quad ')
    );
  } else {
    step5LatexBlocks.push(
      `\\text{Sin cruces con el eje } j\\omega \\text{ para } K > 0`
    );
  }

  const step5: CalculationStep<RootLocusLayerState> = {
    id: 'lgr-rule-5',
    index: 4,
    title: 'Regla 5: Cruce con el eje imaginario jω (puente con Routh)',
    summary: rule5.jwCrossings.applicable
      ? `Se encontraron ${rule5.jwCrossings.points.length} cruce(s) con el eje imaginario verificados mediante Routh Caso 2 y sustitución directa s = jω.`
      : rule5.jwCrossings.reason!,
    latexBlocks: step5LatexBlocks,
    helpTopicId: 'lgr-regla-5',
    visualLayerState: { visibleRules: [1, 2, 3, 4, 5] },
  };

  const step6LatexBlocks: string[] = [];
  let step6Summary: string;
  if (!testPointEvaluation) {
    step6Summary =
      'Seleccioná un punto de prueba s_1 en el plano s o usá "Sugerir punto válido" para verificar la condición de ángulo y despejar K por módulo.';
    step6LatexBlocks.push('\\sum \\varphi_z - \\sum \\varphi_p = \\pm 180^\\circ(2k+1)');
  } else {
    const s1Latex = formatComplexLatex(testPointEvaluation.s1, decimals);
    const angleLatex = formatLatexNumber(testPointEvaluation.angleSumDeg, decimals);
    step6LatexBlocks.push(
      `s_1 = ${s1Latex}, \\qquad \\sum \\varphi_z - \\sum \\varphi_p = ${angleLatex}^\\circ`
    );
    if (testPointEvaluation.belongsToLocus) {
      const kModLatex = formatLatexNumber(testPointEvaluation.kByMagnitude!, decimals);
      step6LatexBlocks.push(`|G(s_1)H(s_1)| = 1 \\;\\Rightarrow\\; K = ${kModLatex}`);
      step6Summary = `El punto s_1 cumple la condición de ángulo (${formatNumberPlainEs(
        testPointEvaluation.angleSumDeg,
        decimals
      )}°) y pertenece al LGR. Por condición de módulo resulta K = ${formatNumberPlainEs(
        testPointEvaluation.kByMagnitude!,
        decimals
      )}.`;
    } else {
      step6LatexBlocks.push(
        `\\text{No cumple } \\pm 180^\\circ(2k+1) \\;\\Rightarrow\\; s_1 \\notin \\text{LGR (cálculo de } K \\text{ bloqueado)}`
      );
      step6Summary = `El punto s_1 arroja suma angular ${formatNumberPlainEs(
        testPointEvaluation.angleSumDeg,
        decimals
      )}° ≠ ±180°(2k+1): no pertenece al LGR y el cálculo de K queda bloqueado.`;
    }
  }

  const step6: CalculationStep<RootLocusLayerState> = {
    id: 'lgr-rule-6',
    index: 5,
    title: 'Regla 6: Punto de prueba s₁, condición de ángulo y módulo',
    summary: step6Summary,
    latexBlocks: step6LatexBlocks,
    helpTopicId: 'lgr-regla-6-7',
    visualLayerState: {
      visibleRules: [1, 2, 3, 4, 5, 6],
      ...(testPointEvaluation ? { highlightTestPoint: testPointEvaluation.s1 } : {}),
    },
  };

  const step7LatexBlocks: string[] = [];
  let step7Summary: string;
  if (testPointEvaluation?.belongsToLocus) {
    const kDistLatex = formatLatexNumber(testPointEvaluation.kByDistances!, decimals);
    const formatDistTerm = (length: number, multiplicity: number): string => {
      const base = formatLatexNumber(length, decimals);
      return multiplicity > 1 ? `${base}^{${multiplicity}}` : base;
    };
    const poleLens = testPointEvaluation.vectors
      .filter((v) => !v.isZero)
      .map((v) => formatDistTerm(v.length, v.multiplicity!));
    const zeroLens = testPointEvaluation.vectors
      .filter((v) => v.isZero)
      .map((v) => formatDistTerm(v.length, v.multiplicity!));
    const numDistLatex = poleLens.join(' \\cdot ');
    const denDistLatex = zeroLens.length > 0 ? zeroLens.join(' \\cdot ') : '1';
    const hasNonUnitMonic = Math.abs(normalized.monicGainFactor - 1) > 1e-9;
    if (hasNonUnitMonic) {
      const monicLatex = formatLatexNumber(normalized.monicGainFactor, decimals);
      step7LatexBlocks.push(
        `K = \\frac{\\prod d_{\\text{polos}}}{k_{\\text{mónico}} \\cdot \\prod d_{\\text{ceros}}} \\implies K_{\\text{distancias}} = ${kDistLatex} \\quad \\left(d_p: ${numDistLatex};\\; d_z: ${denDistLatex};\\; k_{\\text{mónico}} = ${monicLatex}\\right)`
      );
    } else {
      step7LatexBlocks.push(
        `K = \\frac{\\prod d_{\\text{polos}}}{\\prod d_{\\text{ceros}}} \\implies K_{\\text{distancias}} = ${kDistLatex} \\quad \\left(d_p: ${numDistLatex};\\; d_z: ${denDistLatex}\\right)`
      );
    }
    step7Summary = `La verificación geométrica por producto de distancias corrobora K = ${formatNumberPlainEs(
      testPointEvaluation.kByDistances!,
      decimals
    )}, coincidente con la condición de módulo de la Regla 6.`;
  } else {
    step7LatexBlocks.push('K = \\frac{\\prod d_{\\text{polos}}}{\\prod d_{\\text{ceros}}}');
    step7Summary =
      'La verificación por producto de distancias se habilita únicamente cuando s_1 pertenece al LGR (Regla 6 aprobada).';
  }

  const step7: CalculationStep<RootLocusLayerState> = {
    id: 'lgr-rule-7',
    index: 6,
    title: 'Regla 7: Verificación geométrica por distancias y trazado final',
    summary: step7Summary,
    latexBlocks: step7LatexBlocks,
    helpTopicId: 'lgr-regla-6-7',
    visualLayerState: {
      visibleRules: [1, 2, 3, 4, 5, 6, 7],
      ...(testPointEvaluation ? { highlightTestPoint: testPointEvaluation.s1 } : {}),
    },
  };

  return {
    openLoopPoles,
    openLoopZeros,
    branchCount,
    realAxisSegments,
    asymptotes,
    breakawayPoints: breakaway.breakawayPoints,
    jwCrossings: rule5.jwCrossings,
    ...(testPointEvaluation ? { testPointEvaluation } : {}),
    branches: traced.branches,
    kIntervalsTable,
    steps: [step1, step2, step3, step4, step5, step6, step7],
  };
}

export * from './rules1to4';
export * from './rule5JwCrossings';
export * from './rules6to7TestPoint';
export * from './branches';
