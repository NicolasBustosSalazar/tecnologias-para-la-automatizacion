import { MAX_POLYNOMIAL_DEGREE, MathParserError } from '../types';
import type {
  AxisShiftResult,
  CalculationStep,
  ParametricPolynomial,
  RealPolynomial,
  RouthResult,
} from '../types';
import { cleanFloat, normalizePolynomial } from '../polynomial/operations';
import {
  hasSymbolicKInPolynomial,
  normalizeParametricPolynomial,
  realToParametric,
} from '../polynomial/parametric';
import { shiftPolynomialAxis } from '../polynomial/transform';
import {
  formatLatexNumber,
  formatParametricPolynomialLatex,
  formatRealPolynomialLatex,
} from '../polynomial/latex';
import { evaluateNecessaryConditions } from './necessaryConditions';
import {
  buildNumericRouthTable,
  buildParametricRouthTable,
  formatNumberPlainEs,
} from './tableBuilder';
import { analyzeParametricKIntervals } from './kIntervals';

export interface RouthOptions {
  decimals?: 2 | 3;
  semanticColors?: boolean;
  variable?: 's' | 'r';
  /** Desplazamiento de eje opcional σ > 0 (sustitución s = r - σ) sobre polinomio numérico (RF-15) */
  axisShiftSigma?: number;
}

function isRealPolynomialInput(
  poly: RealPolynomial | ParametricPolynomial
): poly is RealPolynomial {
  return poly.length === 0 || typeof poly[0] === 'number';
}

function validateAndNormalizeInput(poly: RealPolynomial | ParametricPolynomial): {
  parametric: ParametricPolynomial;
  numeric?: RealPolynomial;
} {
  if (isRealPolynomialInput(poly)) {
    const norm = normalizePolynomial(poly);
    const degree = norm.length - 1;
    if (degree < 1) {
      throw new MathParserError(
        'MIN_ORDER_NOT_MET',
        'El criterio de Routh-Hurwitz requiere un polinomio característico de grado al menos 1.'
      );
    }
    if (degree > MAX_POLYNOMIAL_DEGREE) {
      throw new MathParserError(
        'DEGREE_EXCEEDED',
        `El polinomio característico excede el grado máximo permitido (${MAX_POLYNOMIAL_DEGREE}).`
      );
    }
    return { parametric: realToParametric(norm), numeric: norm };
  }

  const normParam = normalizeParametricPolynomial(poly);
  const degree = normParam.length - 1;
  if (degree < 1) {
    throw new MathParserError(
      'MIN_ORDER_NOT_MET',
      'El criterio de Routh-Hurwitz requiere un polinomio característico de grado al menos 1.'
    );
  }
  if (degree > MAX_POLYNOMIAL_DEGREE) {
    throw new MathParserError(
      'DEGREE_EXCEEDED',
      `El polinomio característico excede el grado máximo permitido (${MAX_POLYNOMIAL_DEGREE}).`
    );
  }

  if (!hasSymbolicKInPolynomial(normParam)) {
    const numeric = normalizePolynomial(normParam.map((c) => c.constant));
    return { parametric: normParam, numeric };
  }

  return { parametric: normParam };
}

/**
 * Ejecuta el desplazamiento de eje s = r - σ sobre un polinomio característico numérico q(s),
 * construye la tabla de Routh en r e informa cuántos polos se ubican en (-σ, 0) y (-∞, -σ)
 * (RF-15, CT-05, CU-08).
 */
export function evaluateAxisShift(
  poly: RealPolynomial,
  sigma: number,
  options: Omit<RouthOptions, 'axisShiftSigma' | 'variable'> = {}
): AxisShiftResult {
  const decimals = options.decimals ?? 3;
  const semanticColors = options.semanticColors ?? false;
  const cleanSigma = cleanFloat(sigma, 0);

  if (cleanSigma <= 0) {
    throw new MathParserError(
      'INVALID_PARAMETER',
      'El desplazamiento de eje σ debe ser estrictamente positivo (recta vertical en Re(s) = -σ).'
    );
  }

  const { numeric } = validateAndNormalizeInput(poly);
  const originalPoly = numeric!;
  const degree = originalPoly.length - 1;

  const originalTable = buildNumericRouthTable(originalPoly, {
    variable: 's',
    decimals,
    semanticColors,
  });

  const shiftedPoly = shiftPolynomialAxis(originalPoly, cleanSigma);
  const shiftedPolyLatex = formatRealPolynomialLatex(shiftedPoly, {
    variable: 'r',
    decimals,
    semanticColors,
  });

  const shiftedInternal = buildNumericRouthTable(shiftedPoly, {
    variable: 'r',
    decimals,
    semanticColors,
  });
  const shiftedTable = evaluateRouth(shiftedPoly, {
    variable: 'r',
    decimals,
    semanticColors,
  });

  const polesRightOfMinusSigma = shiftedInternal.signChanges;
  const polesBetweenMinusSigmaAndZero = Math.max(
    0,
    polesRightOfMinusSigma - originalTable.signChanges - originalTable.polesOnImagAxisCount
  );
  const polesLeftOfMinusSigma = Math.max(
    0,
    degree - polesRightOfMinusSigma - shiftedInternal.polesOnImagAxisCount
  );

  return {
    sigma: cleanSigma,
    shiftedPoly,
    shiftedPolyLatex,
    shiftedTable,
    polesBetweenMinusSigmaAndZero,
    polesLeftOfMinusSigma,
  };
}

/**
 * Orquestador principal del motor de estabilidad de Routh-Hurwitz (RF-12, RF-13, RF-14, RF-15,
 * CT-04, CT-05, CT-06, CT-07, SEC-04):
 * - Evalúa condiciones necesarias,
 * - Arma la tabla numérica (con Casos Especiales 1 y 2) o paramétrica en K,
 * - Despeja intervalos de K y mínima inestabilidad (analítico vs. físico K > 0),
 * - Opcionalmente ejecuta desplazamiento de eje s = r - σ,
 * - Devuelve `RouthResult` con `CalculationStep[]` enlazados a `HELP_TOPICS`.
 */
export function evaluateRouth(
  poly: RealPolynomial | ParametricPolynomial,
  options: RouthOptions = {}
): RouthResult {
  const decimals = options.decimals ?? 3;
  const semanticColors = options.semanticColors ?? false;
  const variable = options.variable ?? 's';

  const { parametric, numeric } = validateAndNormalizeInput(poly);
  const necessary = evaluateNecessaryConditions(parametric);

  const qLatex = numeric
    ? formatRealPolynomialLatex(numeric, { variable, decimals, semanticColors })
    : formatParametricPolynomialLatex(parametric, { variable, decimals, semanticColors });

  const necessaryStep: CalculationStep = {
    id: 'routh-step-necessary',
    index: 0,
    title: 'Verificación de condiciones necesarias',
    summary: necessary.summary,
    latexBlocks: [`q(${variable}) = ${qLatex} = 0`],
    helpTopicId: 'routh-hurwitz',
  };

  if (numeric) {
    const tableOut = buildNumericRouthTable(numeric, { variable, decimals, semanticColors });
    const hasAllZero = tableOut.specialCaseBanners.some((b) => b.type === 'all-zero-row');
    const hasFirstColZero = tableOut.specialCaseBanners.some((b) => b.type === 'first-col-zero');

    const alertIds: string[] = [];
    if (hasAllZero) {
      alertIds.push('routh-all-zero-row');
    }
    if (hasFirstColZero) {
      alertIds.push('routh-first-col-zero');
    }

    const tableLatexBlocks: string[] = [
      ...tableOut.specialCaseBanners
        .filter((b) => b.auxiliaryPolyLatex && b.auxiliaryDerivLatex)
        .flatMap((b) => [b.auxiliaryPolyLatex!, b.auxiliaryDerivLatex!]),
    ];

    const tableStep: CalculationStep = {
      id: 'routh-step-table',
      index: 1,
      title: 'Construcción de la tabla de Routh-Hurwitz',
      summary: hasAllZero
        ? 'Se detectó Caso Especial 2 (fila completa de ceros): se construyó la ecuación auxiliar A(s), se derivó dA(s)/ds y se analizaron sus raíces con multiplicidad.'
        : hasFirstColZero
          ? 'Se detectó Caso Especial 1 (cero inicial): se sustituyó por ε > 0 y se evaluó el límite ε → 0⁺.'
          : `Se construyó la tabla completa desde ${variable}^${numeric.length - 1} hasta ${variable}^0 sin casos especiales.`,
      latexBlocks: tableLatexBlocks.length > 0 ? tableLatexBlocks : [`q(${variable}) = ${qLatex} = 0`],
      helpTopicId: hasAllZero
        ? 'routh-caso-2'
        : hasFirstColZero
          ? 'routh-caso-1'
          : 'routh-hurwitz',
      ...(alertIds.length > 0 ? { alertIds } : {}),
    };

    const verdictSummary =
      tableOut.stabilityVerdict === 'stable'
        ? 'El sistema es ESTABLE: 0 cambios de signo en la primera columna y sin polos sobre el eje imaginario.'
        : tableOut.stabilityVerdict === 'marginally-stable'
          ? 'El sistema es MARGINALMENTE ESTABLE: 0 cambios de signo en la primera columna con polos simples sobre el eje imaginario.'
          : tableOut.signChanges > 0
            ? `El sistema es INESTABLE: se registraron ${tableOut.signChanges} cambios de signo en la primera columna (${tableOut.signChanges} polos en el semiplano derecho).`
            : 'El sistema es INESTABLE: aunque hay 0 cambios de signo en la primera columna, existen polos repetidos sobre el eje imaginario (multiplicidad ≥ 2).';

    const verdictStep: CalculationStep = {
      id: 'routh-step-verdict',
      index: 2,
      title: 'Conclusión de estabilidad absoluta',
      summary: verdictSummary,
      latexBlocks: [`\\text{Cambios de signo en primera columna} = ${tableOut.signChanges}`],
      helpTopicId: hasAllZero ? 'routh-caso-2' : 'routh-hurwitz',
    };

    const steps: CalculationStep[] = [necessaryStep, tableStep, verdictStep];
    let axisShift: AxisShiftResult | undefined;

    if (options.axisShiftSigma !== undefined) {
      axisShift = evaluateAxisShift(numeric, options.axisShiftSigma, { decimals, semanticColors });
      const sigmaStr = formatLatexNumber(axisShift.sigma, decimals);
      const sigmaPlain = formatNumberPlainEs(axisShift.sigma, decimals);
      steps.push({
        id: 'routh-step-axis-shift',
        index: 3,
        title: `Desplazamiento de eje en Re(s) = -${sigmaPlain}`,
        summary: `Tras sustituir s = r - ${sigmaPlain}, se obtienen ${axisShift.polesBetweenMinusSigmaAndZero} polos en (-${sigmaPlain}, 0) y ${axisShift.polesLeftOfMinusSigma} polos en (-∞, -${sigmaPlain}).`,
        latexBlocks: [
          `s = r - ${sigmaStr}`,
          `q(r) = ${axisShift.shiftedPolyLatex} = 0`,
        ],
        helpTopicId: 'routh-desplazamiento',
      });
    }

    return {
      necessaryConditions: {
        allReal: necessary.allReal,
        sameSign: necessary.sameSign,
        complete: necessary.complete,
        summary: necessary.summary,
      },
      rows: tableOut.rows,
      specialCaseBanners: tableOut.specialCaseBanners,
      signChanges: tableOut.signChanges,
      stabilityVerdict: tableOut.stabilityVerdict,
      ...(axisShift ? { axisShift } : {}),
      steps,
    };
  }

  // Rama paramétrica en K
  if (options.axisShiftSigma !== undefined) {
    throw new MathParserError(
      'INVALID_PARAMETER',
      'El desplazamiento de eje requiere un polinomio numérico con K fijado.'
    );
  }

  const paramTable = buildParametricRouthTable(parametric, { variable, decimals, semanticColors });
  const kAnalysis = analyzeParametricKIntervals(
    parametric,
    paramTable.firstColumnRationals,
    paramTable.hasStructuralSpecialCase,
    { decimals }
  );

  const paramAlertIds = paramTable.specialCaseBanners.map((b) =>
    b.type === 'all-zero-row' ? 'routh-all-zero-row' : 'routh-first-col-zero'
  );

  const tableStep: CalculationStep = {
    id: 'routh-step-table',
    index: 1,
    title: 'Construcción de la tabla de Routh paramétrica en K',
    summary:
      'Se expresan las operaciones cruzadas de cada fila en función de K para analizar los signos de la primera columna.',
    latexBlocks: [`q(${variable}) = ${qLatex} = 0`],
    helpTopicId: 'routh-hurwitz',
    ...(paramAlertIds.length > 0 ? { alertIds: paramAlertIds } : {}),
  };

  const verdictLatexBlocks = kAnalysis.regionHalfLines.map(
    (h) => `${h.conditionLatex} \\;\\Rightarrow\\; ${h.signChangesInRegion}\\text{ cambios}`
  );
  const verdictStep: CalculationStep = {
    id: 'routh-step-verdict',
    index: 2,
    title: kAnalysis.minInstabilityRange
      ? 'Mínima inestabilidad y rango físico (K > 0)'
      : 'Intervalo de estabilidad en K (analítico vs. físico)',
    summary: kAnalysis.minInstabilityRange
      ? `Inestable para todo K. Mínima inestabilidad analítica: ${kAnalysis.minInstabilityRange.analytical}. En dominio físico (K > 0): mínimo ${kAnalysis.minInstabilityRange.physicalMinRhpPoles} polos en SPD.`
      : `Rango analítico estable: ${kAnalysis.kStabilityRange.analytical}. Rango físico (K > 0): ${kAnalysis.kStabilityRange.physicalPositiveK}.`,
    latexBlocks: verdictLatexBlocks,
    helpTopicId: 'rango-routh',
  };

  return {
    necessaryConditions: {
      allReal: necessary.allReal,
      sameSign: necessary.sameSign,
      complete: necessary.complete,
      summary: necessary.summary,
    },
    rows: paramTable.rows,
    specialCaseBanners: paramTable.specialCaseBanners,
    stabilityVerdict: 'parametric',
    kStabilityRange: kAnalysis.kStabilityRange,
    regionHalfLines: kAnalysis.regionHalfLines,
    ...(kAnalysis.minInstabilityRange ? { minInstabilityRange: kAnalysis.minInstabilityRange } : {}),
    steps: [necessaryStep, tableStep, verdictStep],
  };
}

export * from './rationalInK';
export * from './necessaryConditions';
export * from './tableBuilder';
export * from './kIntervals';
