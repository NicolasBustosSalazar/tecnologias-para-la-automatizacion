import { DEFAULT_TOLERANCE, MAX_POLYNOMIAL_DEGREE, MathParserError } from '../types';
import type {
  CalculationStep,
  Complex,
  InverseDesignRequest,
  InverseDesignResult,
  ParametricPolynomial,
  ParametricRationalFunction,
  RealPolynomial,
} from '../types';
import {
  addPolynomials,
  cleanFloat,
  evaluatePolynomial,
  isZeroPolynomial,
  normalizePolynomial,
  scalePolynomial,
} from '../polynomial/operations';
import {
  addParametricPolynomials,
  evaluateParametricPolynomial,
  hasSymbolicKInPolynomial,
  multiplyParametricPolynomials,
  normalizeOpenLoopRational,
  normalizeParametricPolynomial,
  rationalToParametric,
  scaleParametricPolynomial,
  simplifyParametricRational,
} from '../polynomial/parametric';
import { findPolynomialRoots } from '../polynomial/roots';
import {
  formatLatexNumber,
  formatParametricPolynomialLatex,
  formatParametricRationalLatex,
  formatRationalFunctionLatex,
} from '../polynomial/latex';
import { formatNumberPlainEs } from '../routh/tableBuilder';
import { TRANSIENT_AXIS_TOL } from './secondOrder';

export interface InverseDesignOptions {
  decimals?: 2 | 3;
  semanticColors?: boolean;
  /** Cantidad de puntos de muestreo de polos en by-gain-range / by-overshoot-range (default 25) */
  segmentSamples?: number;
  /** Valor de K auxiliar cuando G(s) contiene K simbólica al despejar H o verificar identidad */
  gainK?: number;
}

export interface OvershootZetaConversion {
  spPercent: number;
  spRatio: number;
  a: number;
  zeta: number;
}

/**
 * Convierte sobrepico porcentual S_p% ∈ (0, 100) en amortiguamiento ζ
 * mediante la fórmula oficial de cátedra (RF-24, CT-10):
 * a = π² / [ln(S_p)]²,  ζ = √(1 / (a + 1)).
 */
export function computeZetaFromOvershootPercent(spPercent: number): OvershootZetaConversion {
  if (!Number.isFinite(spPercent) || spPercent <= 0 || spPercent >= 100) {
    throw new MathParserError(
      'INVALID_PARAMETER',
      'El sobrepico porcentual S_p% debe ser un número finito estrictamente entre 0 y 100.'
    );
  }
  const spRatio = spPercent / 100;
  const lnSp = Math.log(spRatio);
  const a = (Math.PI * Math.PI) / (lnSp * lnSp);
  const zeta = Math.sqrt(1 / (a + 1));
  return { spPercent, spRatio, a, zeta };
}

function validateSegmentSamples(segmentSamples?: number): number {
  if (segmentSamples === undefined) {
    return 25;
  }
  if (!Number.isInteger(segmentSamples) || segmentSamples < 2 || segmentSamples > 200) {
    throw new MathParserError(
      'INVALID_PARAMETER',
      'La cantidad de muestras del tramo de polos debe ser un entero entre 2 y 200.'
    );
  }
  return segmentSamples;
}

function expandRootsComplex(poly: RealPolynomial): Complex[] {
  const roots = findPolynomialRoots(poly, { kind: 'pole' });
  const expanded: Complex[] = [];
  for (const r of roots) {
    for (let i = 0; i < r.multiplicity; i += 1) {
      expanded.push({ re: r.value.re, im: r.value.im });
    }
  }
  return expanded;
}

function formatComplexLatexSimple(z: Complex, decimals: 2 | 3): string {
  const reZero = Math.abs(z.re) <= TRANSIENT_AXIS_TOL;
  const imZero = Math.abs(z.im) <= TRANSIENT_AXIS_TOL;
  if (imZero) {
    return formatLatexNumber(z.re, decimals);
  }
  const absIm = Math.abs(z.im);
  const imToken = Math.abs(absIm - 1) <= 1e-6 ? 'j' : `j${formatLatexNumber(absIm, decimals)}`;
  if (reZero) {
    return z.im < 0 ? `-${imToken}` : imToken;
  }
  const sign = z.im < 0 ? ' - ' : ' + ';
  return `${formatLatexNumber(z.re, decimals)}${sign}${imToken}`;
}

function samplePoleSegment(
  poly: ParametricPolynomial,
  kMin: number,
  kMax: number,
  sampleCount: number
): {
  poleSegment: Array<{ k: number; poles: Complex[] }>;
  allStable: boolean;
  zetaRange?: { min: number; max: number };
} {
  const count = Math.abs(kMax - kMin) <= DEFAULT_TOLERANCE ? 1 : sampleCount;
  const poleSegment: Array<{ k: number; poles: Complex[] }> = [];
  let allStable = true;
  let minZeta = Number.POSITIVE_INFINITY;
  let maxZeta = Number.NEGATIVE_INFINITY;
  let hasZeta = false;

  for (let i = 0; i < count; i += 1) {
    const k = count === 1 ? kMin : kMin + ((kMax - kMin) * i) / (count - 1);
    const evaluated = evaluateParametricPolynomial(poly, k);
    if (evaluated.length < 2) {
      allStable = false;
      poleSegment.push({ k, poles: [] });
      continue;
    }
    const poles = expandRootsComplex(evaluated);
    poleSegment.push({ k, poles });

    if (poles.some((p) => p.re >= -TRANSIENT_AXIS_TOL)) {
      allStable = false;
    }

    if (evaluated.length === 3) {
      const b = evaluated[1]! / evaluated[0]!;
      const c = evaluated[2]! / evaluated[0]!;
      if (c > TRANSIENT_AXIS_TOL) {
        const zeta = b / (2 * Math.sqrt(c));
        minZeta = Math.min(minZeta, zeta);
        maxZeta = Math.max(maxZeta, zeta);
        hasZeta = true;
      }
    }
  }

  return {
    poleSegment,
    allStable,
    ...(hasZeta ? { zetaRange: { min: minZeta, max: maxZeta } } : {}),
  };
}

function solveByOvershootRange(
  request: Extract<InverseDesignRequest, { kind: 'by-overshoot-range' }>,
  options: InverseDesignOptions
): InverseDesignResult {
  const decimals = options.decimals ?? 3;
  const semanticColors = options.semanticColors ?? false;
  const segSamples = validateSegmentSamples(options.segmentSamples);

  const minConv = computeZetaFromOvershootPercent(request.minSpPercent);
  const maxConv = computeZetaFromOvershootPercent(request.maxSpPercent);

  if (request.minSpPercent > request.maxSpPercent) {
    throw new MathParserError(
      'INVALID_PARAMETER',
      'El sobrepico mínimo S_{p,mín} no puede superar al sobrepico máximo S_{p,máx}.'
    );
  }

  const normPoly = normalizeParametricPolynomial(request.characteristicPoly);
  if (normPoly.length !== 3 || !hasSymbolicKInPolynomial(normPoly)) {
    throw new MathParserError(
      'INVALID_PARAMETER',
      'El diseño inverso por rango de sobrepico requiere un polinomio característico de 2.º orden con ganancia simbólica K.'
    );
  }

  const a2 = normPoly[0]!;
  if (Math.abs(a2.kCoeff) > DEFAULT_TOLERANCE || Math.abs(a2.constant) <= DEFAULT_TOLERANCE) {
    throw new MathParserError(
      'INVALID_PARAMETER',
      'El coeficiente principal de s² debe ser una constante real no nula independiente de K.'
    );
  }

  const monic = scaleParametricPolynomial(normPoly, 1 / a2.constant);
  const bCoeff = monic[1]!;
  const cCoeff = monic[2]!;

  if (Math.abs(bCoeff.kCoeff) > DEFAULT_TOLERANCE) {
    throw new MathParserError(
      'INVALID_PARAMETER',
      'El despeje analítico directo ω_n = b/(2ζ) = √c requiere que el coeficiente b de s sea independiente de K.'
    );
  }

  const zetaMin = maxConv.zeta;
  const zetaMax = minConv.zeta;
  const qLatex = formatParametricPolynomialLatex(monic, { decimals, semanticColors });

  const step1: CalculationStep = {
    id: 'inverse-overshoot-zeta',
    index: 0,
    title: 'Cálculo del intervalo de amortiguamiento ζ desde S_p',
    summary: `A partir de ${formatNumberPlainEs(request.minSpPercent, decimals)}% ≤ S_p ≤ ${formatNumberPlainEs(request.maxSpPercent, decimals)}% se obtiene ${formatNumberPlainEs(zetaMin, decimals)} ≤ ζ ≤ ${formatNumberPlainEs(zetaMax, decimals)} (a mayor sobrepico corresponde menor ζ).`,
    latexBlocks: [
      `a = \\frac{\\pi^2}{[\\ln(S_p)]^2}, \\qquad \\zeta = \\sqrt{\\frac{1}{a + 1}}`,
      `S_{p,\\text{máx}} = ${formatLatexNumber(request.maxSpPercent, decimals)}\\% \\implies a = ${formatLatexNumber(maxConv.a, decimals)}, \\; \\zeta_{\\text{mín}} = ${formatLatexNumber(zetaMin, decimals)}`,
      `S_{p,\\text{mín}} = ${formatLatexNumber(request.minSpPercent, decimals)}\\% \\implies a = ${formatLatexNumber(minConv.a, decimals)}, \\; \\zeta_{\\text{máx}} = ${formatLatexNumber(zetaMax, decimals)}`,
    ],
    helpTopicId: 'diseno-inverso',
  };

  const b0 = bCoeff.constant;
  if (b0 <= TRANSIENT_AXIS_TOL) {
    return {
      kind: 'by-overshoot-range',
      isStable: false,
      zetaRange: { min: zetaMin, max: zetaMax },
      warnings: [
        'El coeficiente b ≤ 0 impide obtener un sistema estable subamortiguado (se requiere b = 2ζω_n > 0).',
      ],
      steps: [
        step1,
        {
          id: 'inverse-overshoot-unstable',
          index: 1,
          title: 'Verificación de estabilidad',
          summary: 'Con b ≤ 0 no existe K que estabilice el polinomio de 2.º orden con amortiguamiento positivo.',
          latexBlocks: [`q(s) = ${qLatex} = 0`],
          helpTopicId: 'diseno-inverso',
        },
      ],
    };
  }

  const wnAtZetaMax = b0 / (2 * zetaMax);
  const wnAtZetaMin = b0 / (2 * zetaMin);
  const kAtZetaMax = (wnAtZetaMax * wnAtZetaMax - cCoeff.constant) / cCoeff.kCoeff;
  const kAtZetaMin = (wnAtZetaMin * wnAtZetaMin - cCoeff.constant) / cCoeff.kCoeff;
  const kMin = Math.min(kAtZetaMax, kAtZetaMin);
  const kMax = Math.max(kAtZetaMax, kAtZetaMin);

  const sampled = samplePoleSegment(monic, kMin, kMax, segSamples);
  const warnings: string[] = [];
  if (kMin <= 0) {
    warnings.push(
      'El intervalo analítico de K incluye valores no positivos (K ≤ 0); verificá la restricción física K > 0.'
    );
  }

  const step2: CalculationStep = {
    id: 'inverse-overshoot-gain',
    index: 1,
    title: 'Despeje del rango de ganancia K igualando ω_n = b/(2ζ) = √c',
    summary: `Igualando ω_n = ${formatNumberPlainEs(b0, decimals)}/(2ζ) = √c(K) en los extremos de ζ resulta ${formatNumberPlainEs(kMin, decimals)} ≤ K ≤ ${formatNumberPlainEs(kMax, decimals)}.`,
    latexBlocks: [
      `q(s) = ${qLatex} = 0, \\qquad \\omega_n = \\frac{${formatLatexNumber(b0, decimals)}}{2\\zeta} = \\sqrt{c(K)}`,
      `\\zeta = ${formatLatexNumber(zetaMax, decimals)} \\implies \\omega_n = ${formatLatexNumber(wnAtZetaMax, decimals)} \\implies K = ${formatLatexNumber(kAtZetaMax, decimals)}`,
      `\\zeta = ${formatLatexNumber(zetaMin, decimals)} \\implies \\omega_n = ${formatLatexNumber(wnAtZetaMin, decimals)} \\implies K = ${formatLatexNumber(kAtZetaMin, decimals)}`,
      `${formatLatexNumber(kMin, decimals)} \\le K \\le ${formatLatexNumber(kMax, decimals)}`,
    ],
    helpTopicId: 'diseno-inverso',
  };

  return {
    kind: 'by-overshoot-range',
    isStable: sampled.allStable,
    zetaRange: { min: zetaMin, max: zetaMax },
    kRange: { min: kMin, max: kMax },
    poleSegment: sampled.poleSegment,
    warnings,
    steps: [step1, step2],
  };
}

function solveByGainRange(
  request: Extract<InverseDesignRequest, { kind: 'by-gain-range' }>,
  options: InverseDesignOptions
): InverseDesignResult {
  const decimals = options.decimals ?? 3;
  const semanticColors = options.semanticColors ?? false;
  const segSamples = validateSegmentSamples(options.segmentSamples);

  const kMin = cleanFloat(request.kMin, 0);
  const kMax = cleanFloat(request.kMax, 0);
  if (kMin > kMax) {
    throw new MathParserError(
      'INVALID_PARAMETER',
      'La ganancia mínima K_mín no puede superar a la ganancia máxima K_máx.'
    );
  }

  const normPoly = normalizeParametricPolynomial(request.characteristicPoly);
  const degree = normPoly.length - 1;
  if (degree < 1) {
    throw new MathParserError(
      'MIN_ORDER_NOT_MET',
      'El diseño inverso por rango de K requiere un polinomio característico de grado al menos 1.'
    );
  }
  if (degree > MAX_POLYNOMIAL_DEGREE) {
    throw new MathParserError(
      'DEGREE_EXCEEDED',
      `El polinomio característico excede el grado máximo permitido (${MAX_POLYNOMIAL_DEGREE}).`
    );
  }

  const sampled = samplePoleSegment(normPoly, kMin, kMax, segSamples);
  const warnings: string[] = [];
  if (kMin <= 0) {
    warnings.push('El rango de ganancia evaluado incluye K ≤ 0 (fuera del dominio físico habitual K > 0).');
  }
  if (!sampled.allStable) {
    warnings.push(
      'Al menos un valor de K dentro del intervalo produce polos sobre el eje imaginario o en el semiplano derecho (sistema no estable).'
    );
  }

  const qLatex = formatParametricPolynomialLatex(normPoly, { decimals, semanticColors });
  const firstEntry = sampled.poleSegment[0]!;
  const lastEntry = sampled.poleSegment[sampled.poleSegment.length - 1]!;
  const firstPolesLatex =
    firstEntry.poles.length > 0
      ? firstEntry.poles.map((p) => formatComplexLatexSimple(p, decimals)).join(',\\; ')
      : '\\text{grado reducido}';
  const lastPolesLatex =
    lastEntry.poles.length > 0
      ? lastEntry.poles.map((p) => formatComplexLatexSimple(p, decimals)).join(',\\; ')
      : '\\text{grado reducido}';

  const steps: CalculationStep[] = [
    {
      id: 'inverse-gain-range',
      index: 0,
      title: 'Tramo de polos en el plano s para rango de ganancia K',
      summary: `Se evaluaron ${sampled.poleSegment.length} puntos del tramo ${formatNumberPlainEs(kMin, decimals)} ≤ K ≤ ${formatNumberPlainEs(kMax, decimals)} sobre el polinomio característico q(s; K).`,
      latexBlocks: [
        `q(s) = ${qLatex} = 0, \\qquad ${formatLatexNumber(kMin, decimals)} \\le K \\le ${formatLatexNumber(kMax, decimals)}`,
        `K = ${formatLatexNumber(kMin, decimals)} \\implies s = ${firstPolesLatex}`,
        `K = ${formatLatexNumber(kMax, decimals)} \\implies s = ${lastPolesLatex}`,
      ],
      helpTopicId: 'diseno-inverso',
    },
  ];

  return {
    kind: 'by-gain-range',
    isStable: sampled.allStable,
    kRange: { min: kMin, max: kMax },
    ...(sampled.zetaRange ? { zetaRange: sampled.zetaRange } : {}),
    poleSegment: sampled.poleSegment,
    warnings,
    steps,
  };
}

function getUnknownCoeffs(
  unknown: 'K' | 'K1' | 'K2' | 'a',
  baseCoeffs: Record<string, number>
): { bCoeff: number; cCoeff: number } {
  const bKey = `b_${unknown}`;
  const cKey = `c_${unknown}`;
  const hasB = Object.prototype.hasOwnProperty.call(baseCoeffs, bKey);
  const hasC = Object.prototype.hasOwnProperty.call(baseCoeffs, cKey);

  if (hasB || hasC) {
    return {
      bCoeff: hasB ? cleanFloat(baseCoeffs[bKey]!) : 0,
      cCoeff: hasC ? cleanFloat(baseCoeffs[cKey]!) : 0,
    };
  }

  // Convención canónica de cátedra: K y K1 gobiernan c = ω_n²; a y K2 gobiernan b = 2ζω_n
  if (unknown === 'K' || unknown === 'K1') {
    return { bCoeff: 0, cCoeff: 1 };
  }
  return { bCoeff: 1, cCoeff: 0 };
}

function formatParamSymbolLatex(name: 'K' | 'K1' | 'K2' | 'a'): string {
  if (name === 'K1') {
    return 'K_1';
  }
  if (name === 'K2') {
    return 'K_2';
  }
  return name;
}

function solveByTargetZetaWn(
  request: Extract<InverseDesignRequest, { kind: 'by-target-zeta-wn' }>,
  options: InverseDesignOptions
): InverseDesignResult {
  const decimals = options.decimals ?? 3;
  const targetZeta = cleanFloat(request.targetZeta, 0);
  const targetWn = cleanFloat(request.targetWn, 0);

  if (targetZeta <= 0 || targetWn <= 0) {
    throw new MathParserError(
      'INVALID_PARAMETER',
      'Los objetivos ζ y ω_n deben ser estrictamente positivos.'
    );
  }

  const unknowns = request.unknowns;
  const uniqueUnknowns = new Set(unknowns);
  if (unknowns.length < 1 || unknowns.length > 2 || uniqueUnknowns.size !== unknowns.length) {
    throw new MathParserError(
      'INVALID_PARAMETER',
      'Se deben especificar 1 o 2 incógnitas distintas entre K, K1, K2 y a.'
    );
  }

  for (const val of Object.values(request.baseCoeffs)) {
    cleanFloat(val, 0);
  }

  const b0 = request.baseCoeffs['b0'] ?? 0;
  const c0 = request.baseCoeffs['c0'] ?? 0;
  const bProd = request.baseCoeffs['b_prod'] ?? 0;

  const bTarget = 2 * targetZeta * targetWn;
  const cTarget = targetWn * targetWn;
  const rhsB = bTarget - b0;
  const rhsC = cTarget - c0;

  const warnings: string[] = [];
  const solvedParams: Record<string, number> = {};
  let resultingB = bTarget;
  let resultingC = cTarget;

  if (unknowns.length === 1) {
    const u = unknowns[0]!;
    const { bCoeff, cCoeff } = getUnknownCoeffs(u, request.baseCoeffs);
    const hasB = Math.abs(bCoeff) > DEFAULT_TOLERANCE;
    const hasC = Math.abs(cCoeff) > DEFAULT_TOLERANCE;

    if (!hasB && !hasC) {
      throw new MathParserError(
        'INVALID_PARAMETER',
        `La incógnita ${u} no interviene en ninguna ecuación (b_${u} = 0 y c_${u} = 0).`
      );
    }

    let val: number;
    if (hasC && !hasB) {
      val = cleanFloat(rhsC / cCoeff);
      resultingB = b0;
      if (Math.abs(b0 - bTarget) > 1e-4) {
        warnings.push(
          `Con una sola incógnita (${u}) solo se fija ω_n² = c; el coeficiente fijo b = ${formatNumberPlainEs(b0, decimals)} produce ζ = ${formatNumberPlainEs(b0 / (2 * targetWn), decimals)} en lugar de ${formatNumberPlainEs(targetZeta, decimals)}.`
        );
      }
    } else if (hasB && !hasC) {
      val = cleanFloat(rhsB / bCoeff);
      resultingC = c0;
      if (Math.abs(c0 - cTarget) > 1e-4) {
        warnings.push(
          `Con una sola incógnita (${u}) solo se fija 2ζω_n = b; el término independiente fijo c = ${formatNumberPlainEs(c0, decimals)} difiere de ω_n² = ${formatNumberPlainEs(cTarget, decimals)}.`
        );
      }
    } else {
      const valC = cleanFloat(rhsC / cCoeff);
      const valB = cleanFloat(rhsB / bCoeff);
      val = valC;
      resultingB = b0 + bCoeff * val;
      if (Math.abs(valC - valB) > 1e-4) {
        warnings.push(
          `Sistema sobredeterminado para ${u}: c = ω_n² da ${u} = ${formatNumberPlainEs(valC, decimals)} mientras b = 2ζω_n exige ${u} = ${formatNumberPlainEs(valB, decimals)} (se reporta el valor desde ω_n²).`
        );
      }
    }
    solvedParams[u] = val;
  } else {
    const u1 = unknowns[0]!;
    const u2 = unknowns[1]!;
    const coeff1 = getUnknownCoeffs(u1, request.baseCoeffs);
    const coeff2 = getUnknownCoeffs(u2, request.baseCoeffs);

    if (Math.abs(bProd) > DEFAULT_TOLERANCE) {
      // Acoplamiento bilineal de realimentación tacométrica: c = c0 + c1*u1, b = b0 + b_prod*u1*u2
      if (Math.abs(coeff1.cCoeff) <= DEFAULT_TOLERANCE) {
        throw new MathParserError(
          'INVALID_PARAMETER',
          `Para acoplamiento bilineal b_prod se requiere c_${u1} ≠ 0.`
        );
      }
      const v1 = cleanFloat(rhsC / coeff1.cCoeff);
      if (Math.abs(v1) <= DEFAULT_TOLERANCE) {
        throw new MathParserError(
          'INVALID_PARAMETER',
          `El despeje arrojó ${u1} = 0, lo cual impide despejar ${u2} desde el término acoplado b_prod·${u1}·${u2}.`
        );
      }
      const v2 = cleanFloat(rhsB / (bProd * v1));
      solvedParams[u1] = v1;
      solvedParams[u2] = v2;
    } else {
      const det = coeff1.bCoeff * coeff2.cCoeff - coeff2.bCoeff * coeff1.cCoeff;
      if (Math.abs(det) <= DEFAULT_TOLERANCE) {
        throw new MathParserError(
          'INVALID_PARAMETER',
          'El sistema lineal 2×2 para los parámetros objetivo es singular (determinante nulo).'
        );
      }
      solvedParams[u1] = cleanFloat((rhsB * coeff2.cCoeff - coeff2.bCoeff * rhsC) / det);
      solvedParams[u2] = cleanFloat((coeff1.bCoeff * rhsC - rhsB * coeff1.cCoeff) / det);
    }
  }

  for (const [param, value] of Object.entries(solvedParams)) {
    if (value <= 0) {
      warnings.push(
        `El parámetro despejado ${param} = ${formatNumberPlainEs(value, decimals)} es ≤ 0; verificá su factibilidad física en los bloques.`
      );
    }
  }

  const isStable = resultingB > TRANSIENT_AXIS_TOL && resultingC > TRANSIENT_AXIS_TOL;
  if (!isStable) {
    warnings.push(
      'Los coeficientes resultantes no garantizan un polinomio característico de 2.º orden estable (se requiere b > 0 y c > 0).'
    );
  }

  const solvedLatex = unknowns
    .map((u) => `${formatParamSymbolLatex(u)} = ${formatLatexNumber(solvedParams[u]!, decimals)}`)
    .join(', \\qquad ');

  const steps: CalculationStep[] = [
    {
      id: 'inverse-target-poly',
      index: 0,
      title: 'Polinomio característico objetivo desde ζ y ω_n',
      summary: `Con ζ = ${formatNumberPlainEs(targetZeta, decimals)} y ω_n = ${formatNumberPlainEs(targetWn, decimals)} rad/s se exige b = 2ζω_n = ${formatNumberPlainEs(bTarget, decimals)} y c = ω_n² = ${formatNumberPlainEs(cTarget, decimals)}.`,
      latexBlocks: [
        `q_{\\text{obj}}(s) = s^2 + 2\\zeta\\omega_n s + \\omega_n^2 = s^2 + ${formatLatexNumber(bTarget, decimals)}s + ${formatLatexNumber(cTarget, decimals)}`,
      ],
      helpTopicId: 'diseno-inverso',
    },
    {
      id: 'inverse-target-solve',
      index: 1,
      title: 'Despeje de parámetros de bloques',
      summary: `Igualando coeficientes del polinomio característico del lazo cerrado con q_obj(s) se obtienen los valores exactos de los parámetros solicitados.`,
      latexBlocks: [solvedLatex],
      helpTopicId: 'diseno-inverso',
    },
  ];

  return {
    kind: 'by-target-zeta-wn',
    isStable,
    solvedParams,
    warnings,
    steps,
  };
}

function checkDenominatorStability(den: RealPolynomial): { isStable: boolean; isStatic: boolean } {
  const norm = normalizePolynomial(den);
  if (isZeroPolynomial(norm)) {
    return { isStable: false, isStatic: false };
  }
  const degree = norm.length - 1;
  if (degree === 0) {
    return { isStable: true, isStatic: true };
  }
  if (degree > MAX_POLYNOMIAL_DEGREE) {
    throw new MathParserError(
      'DEGREE_EXCEEDED',
      `El denominador en lazo cerrado excede el grado máximo permitido (${MAX_POLYNOMIAL_DEGREE}).`
    );
  }
  const poles = findPolynomialRoots(norm, { kind: 'pole' });
  const allLhp = poles.every((p) => p.value.re < -TRANSIENT_AXIS_TOL);
  return { isStable: allLhp, isStatic: false };
}

function solveZeroSteadyErrorForH(
  request: Extract<InverseDesignRequest, { kind: 'by-zero-steady-error' }>,
  options: InverseDesignOptions
): InverseDesignResult {
  const decimals = options.decimals ?? 3;
  const semanticColors = options.semanticColors ?? false;

  if (!request.G) {
    throw new MathParserError(
      'INVALID_PARAMETER',
      'Para despejar H con error estacionario nulo (P(0) = 1) se requiere la función de transferencia directa G(s).'
    );
  }

  const normG = normalizeOpenLoopRational(request.G);
  const gainK = cleanFloat(options.gainK ?? 1, 0);
  const evalNumG = normG.hasSymbolicK
    ? scalePolynomial(normG.num, normG.kMultiplier * gainK)
    : normG.num;
  const evalDenG = normG.den;

  const numG0 = evaluatePolynomial(evalNumG, 0);
  const denG0 = evaluatePolynomial(evalDenG, 0);
  const gLatex = formatRationalFunctionLatex(normG, { decimals, semanticColors });

  let hSolved: number;
  let derivationLatex: string;

  if (Math.abs(denG0) <= DEFAULT_TOLERANCE) {
    if (Math.abs(numG0) <= DEFAULT_TOLERANCE) {
      return {
        kind: 'by-zero-steady-error',
        isStable: false,
        warnings: ['G(s) presenta indeterminación 0/0 en s = 0; simplificá factores comunes antes de imponer P(0) = 1.'],
        steps: [
          {
            id: 'inverse-zse-h-invalid',
            index: 0,
            title: 'Evaluación en s = 0 no concluyente',
            summary: 'No es posible despejar H mientras G(s) tenga factor común s en numerador y denominador.',
            latexBlocks: [`G(s) = ${gLatex}`],
            helpTopicId: 'diseno-inverso',
          },
        ],
      };
    }
    hSolved = 1;
    derivationLatex = `\\lim_{s \\to 0} \\frac{G(s)}{1 + G(s)H} = \\frac{1}{H} = 1 \\implies H = 1`;
  } else {
    const g0 = numG0 / denG0;
    if (Math.abs(g0) <= DEFAULT_TOLERANCE) {
      return {
        kind: 'by-zero-steady-error',
        isStable: false,
        warnings: ['G(0) = 0 impide satisfacer P(0) = 1 mediante realimentación estática H.'],
        steps: [
          {
            id: 'inverse-zse-h-zero-dc',
            index: 0,
            title: 'Ganancia estática nula G(0) = 0',
            summary: 'Como G(0) = 0, el valor final ante escalón es siempre 0 para cualquier H finita.',
            latexBlocks: [`G(s) = ${gLatex}, \\qquad G(0) = 0`],
            helpTopicId: 'diseno-inverso',
          },
        ],
      };
    }
    hSolved = cleanFloat((g0 - 1) / g0);
    const g0Str = formatLatexNumber(g0, decimals);
    derivationLatex = `P(0) = \\frac{G(0)}{1 + G(0)H} = 1 \\implies H = \\frac{G(0) - 1}{G(0)} = \\frac{${g0Str} - 1}{${g0Str}} = ${formatLatexNumber(hSolved, decimals)}`;
  }

  const denCL = addPolynomials(evalDenG, scalePolynomial(evalNumG, hSolved));
  const stability = checkDenominatorStability(denCL);

  if (!stability.isStable) {
    return {
      kind: 'by-zero-steady-error',
      isStable: false,
      warnings: [
        `El valor H = ${formatNumberPlainEs(hSolved, decimals)} obtenido al imponer P(0) = 1 vuelve al lazo cerrado inestable o marginalmente estable; el Teorema del Valor Final no es aplicable.`,
      ],
      steps: [
        {
          id: 'inverse-zse-h-unstable',
          index: 0,
          title: 'Imposición de P(0) = 1 bloqueada por inestabilidad',
          summary:
            'Aunque algebraicamente P(0) = 1 despeja H, el lazo cerrado resultante no tiene todos sus polos en el semiplano izquierdo.',
          latexBlocks: [`G(s) = ${gLatex}`, derivationLatex],
          helpTopicId: 'diseno-inverso',
        },
      ],
    };
  }

  const steps: CalculationStep[] = [
    {
      id: 'inverse-zse-h',
      index: 0,
      title: 'Diseño de realimentación H para error estacionario nulo (P(0) = 1)',
      summary: stability.isStatic
        ? `Sistema estático (orden 0): imponiendo P(0) = 1 se obtiene H = ${formatNumberPlainEs(hSolved, decimals)}.`
        : `Lazo cerrado verificado estable: imponiendo P(0) = 1 se obtiene H = ${formatNumberPlainEs(hSolved, decimals)}.`,
      latexBlocks: [`G(s) = ${gLatex}`, derivationLatex],
      helpTopicId: 'diseno-inverso',
    },
  ];

  return {
    kind: 'by-zero-steady-error',
    isStable: true,
    solvedParams: { H: hSolved },
    warnings: [],
    steps,
  };
}

function solveZeroSteadyErrorForK(
  request: Extract<InverseDesignRequest, { kind: 'by-zero-steady-error' }>,
  options: InverseDesignOptions
): InverseDesignResult {
  const decimals = options.decimals ?? 3;
  const semanticColors = options.semanticColors ?? false;

  let closedLoopP: ParametricRationalFunction;
  if (request.P) {
    closedLoopP = simplifyParametricRational(request.P.num, request.P.den);
  } else if (request.G && request.H) {
    const gParam = rationalToParametric(request.G);
    const hParam = rationalToParametric(request.H);
    const numP = multiplyParametricPolynomials(gParam.num, hParam.den);
    const denP = addParametricPolynomials(
      multiplyParametricPolynomials(gParam.den, hParam.den),
      multiplyParametricPolynomials(gParam.num, hParam.num)
    );
    closedLoopP = simplifyParametricRational(numP, denP);
  } else {
    throw new MathParserError(
      'INVALID_PARAMETER',
      'Para despejar K con error estacionario nulo se requiere P(s) paramétrica o el par G(s) y H(s).'
    );
  }

  const pLatex = formatParametricRationalLatex(closedLoopP, { decimals, semanticColors });
  const n0 = closedLoopP.num[closedLoopP.num.length - 1]!;
  const d0 = closedLoopP.den[closedLoopP.den.length - 1]!;
  const coeffK = cleanFloat(n0.kCoeff - d0.kCoeff);
  const rhs = cleanFloat(d0.constant - n0.constant);

  if (Math.abs(coeffK) <= DEFAULT_TOLERANCE) {
    if (Math.abs(rhs) <= DEFAULT_TOLERANCE) {
      const testK = cleanFloat(options.gainK ?? 1, 0);
      const denAtTestK = evaluateParametricPolynomial(closedLoopP.den, testK);
      const stability = checkDenominatorStability(denAtTestK);
      return {
        kind: 'by-zero-steady-error',
        isStable: stability.isStable,
        warnings: [
          stability.isStable
            ? 'P(0) = 1 se cumple idénticamente para cualquier K que mantenga el lazo cerrado estable (sistema con integrador y realimentación unitaria).'
            : 'P(0) = 1 es una identidad algebraica, pero el sistema evaluado en la ganancia actual no es estable.',
        ],
        steps: [
          {
            id: 'inverse-zse-k-identity',
            index: 0,
            title: 'Identidad de error estacionario nulo P(0) = 1',
            summary:
              'La igualdad N_P(0; K) = D_P(0; K) se satisface para toda K que preserve estabilidad y denominador no nulo en s = 0.',
            latexBlocks: [`P(s) = ${pLatex}`, 'P(0) = 1\\;\\forall K \\text{ estable con } D_P(0; K) \\neq 0'],
            helpTopicId: 'diseno-inverso',
          },
        ],
      };
    }

    return {
      kind: 'by-zero-steady-error',
      isStable: false,
      warnings: [
        'No existe ningún valor finito de K que satisfaga P(0) = 1 (en un sistema tipo 0 con realimentación unitaria el error estacionario ante escalón solo tiende a cero cuando K → ∞).',
      ],
      steps: [
        {
          id: 'inverse-zse-k-impossible',
          index: 0,
          title: 'Sin solución finita para K en P(0) = 1',
          summary:
            'El término dependiente de K se cancela en N_P(0; K) = D_P(0; K), dejando una contradicción algebraica sin solución finita.',
          latexBlocks: [`P(s) = ${pLatex}`, `0 \\cdot K = ${formatLatexNumber(rhs, decimals)} \\implies \\nexists K \\in \\mathbb{R}`],
          helpTopicId: 'diseno-inverso',
        },
      ],
    };
  }

  const kSolved = cleanFloat(rhs / coeffK);
  const denAtK = evaluateParametricPolynomial(closedLoopP.den, kSolved);
  const dcDen = evaluatePolynomial(denAtK, 0);
  const stability =
    Math.abs(dcDen) > DEFAULT_TOLERANCE
      ? checkDenominatorStability(denAtK)
      : { isStable: false, isStatic: false };

  const eqLatex = `P(0) = 1 \\implies ${formatLatexNumber(coeffK, decimals)}K = ${formatLatexNumber(rhs, decimals)} \\implies K = ${formatLatexNumber(kSolved, decimals)}`;

  if (!stability.isStable) {
    return {
      kind: 'by-zero-steady-error',
      isStable: false,
      warnings: [
        `El valor K = ${formatNumberPlainEs(kSolved, decimals)} despejado desde P(0) = 1 produce un lazo cerrado inestable o con polo en el origen; el Teorema del Valor Final no es aplicable.`,
      ],
      steps: [
        {
          id: 'inverse-zse-k-unstable',
          index: 0,
          title: 'Imposición de P(0) = 1 bloqueada por inestabilidad',
          summary:
            'La condición de error nulo ante escalón exige estabilidad asintótica previa; el valor de K obtenido no estabiliza el sistema.',
          latexBlocks: [`P(s) = ${pLatex}`, eqLatex],
          helpTopicId: 'diseno-inverso',
        },
      ],
    };
  }

  const warnings: string[] = [];
  if (kSolved <= 0) {
    warnings.push(
      `La ganancia despejada K = ${formatNumberPlainEs(kSolved, decimals)} es ≤ 0 (fuera del dominio físico habitual K > 0).`
    );
  }

  return {
    kind: 'by-zero-steady-error',
    isStable: true,
    solvedParams: { K: kSolved },
    warnings,
    steps: [
      {
        id: 'inverse-zse-k',
        index: 0,
        title: 'Diseño de ganancia K para error estacionario nulo (P(0) = 1)',
        summary: `Imponiendo y(∞) = P(0) = 1 sobre el sistema estable se obtiene K = ${formatNumberPlainEs(kSolved, decimals)}.`,
        latexBlocks: [`P(s) = ${pLatex}`, eqLatex],
        helpTopicId: 'diseno-inverso',
      },
    ],
  };
}

/**
 * Resuelve las 4 modalidades de Diseño Inverso exigidas por RF-24 y CU-11:
 * 1. `by-overshoot-range`: min% <= S_p <= max% -> intervalo de ζ y K (CT-10)
 * 2. `by-gain-range`: K_min <= K <= K_max -> tramo de polos s_{1,2} en el plano s
 * 3. `by-target-zeta-wn`: ζ y ω_n objetivo -> despeje de parámetros (K, K1, K2, a)
 * 4. `by-zero-steady-error`: P(0) = 1 en sistemas estables -> despeje de K o H (CT-11, CT-12)
 */
export function solveInverseDesign(
  request: InverseDesignRequest,
  options: InverseDesignOptions = {}
): InverseDesignResult {
  switch (request.kind) {
    case 'by-overshoot-range':
      return solveByOvershootRange(request, options);
    case 'by-gain-range':
      return solveByGainRange(request, options);
    case 'by-target-zeta-wn':
      return solveByTargetZetaWn(request, options);
    case 'by-zero-steady-error':
      return request.solveFor === 'H'
        ? solveZeroSteadyErrorForH(request, options)
        : solveZeroSteadyErrorForK(request, options);
  }
}
