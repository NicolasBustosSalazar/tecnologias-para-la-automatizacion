import type {
  ParametricPolynomial,
  PoleOrZero,
  RealPolynomial,
  RouthCell,
  RouthRow,
  RouthSpecialCaseBanner,
} from '../types';
import {
  cleanFloat,
  derivativePolynomial,
  normalizePolynomial,
} from '../polynomial/operations';
import { findPolynomialRoots } from '../polynomial/roots';
import {
  formatLatexNumber,
  formatRealPolynomialLatex,
} from '../polynomial/latex';
import {
  constantRational,
  formatRationalInVarLatex,
  getConstantValue,
  isZeroRational,
  linearInKToRational,
  routhCrossRational,
  signNearZeroPositive,
  varRational,
  type RationalInVar,
} from './rationalInK';

const AXIS_TOL = 1e-6;

export interface TableBuildOptions {
  variable?: 's' | 'r';
  decimals?: 2 | 3;
  semanticColors?: boolean;
}

export interface NumericRouthTableOutput {
  rows: RouthRow[];
  specialCaseBanners: RouthSpecialCaseBanner[];
  signChanges: number;
  stabilityVerdict: 'stable' | 'marginally-stable' | 'unstable';
  polesOnImagAxisCount: number;
}

export interface ParametricRouthTableOutput {
  rows: RouthRow[];
  specialCaseBanners: RouthSpecialCaseBanner[];
  firstColumnRationals: RationalInVar[];
  hasStructuralSpecialCase: boolean;
}

function buildCrossFormulaLatex(
  topLeft: string,
  bottomLeft: string,
  topRight: string,
  bottomRight: string
): string {
  const wrap = (expr: string): string =>
    expr.includes(' ') || expr.startsWith('-') || expr.includes('\\frac') ? `(${expr})` : expr;
  return `\\frac{${wrap(bottomLeft)} \\cdot ${wrap(topRight)} - ${wrap(topLeft)} \\cdot ${wrap(
    bottomRight
  )}}{${wrap(bottomLeft)}}`;
}

function padRowValues(values: RationalInVar[], colCount: number): RationalInVar[] {
  const padded = [...values];
  while (padded.length < colCount) {
    padded.push(constantRational(0));
  }
  return padded;
}

function buildAuxiliaryPolynomial(prevRowValues: readonly RationalInVar[], prevPower: number): RealPolynomial {
  const coeffs = new Array<number>(prevPower + 1).fill(0);
  for (let j = 0; j < prevRowValues.length; j += 1) {
    const exp = prevPower - 2 * j;
    if (exp < 0) {
      break;
    }
    const val = getConstantValue(prevRowValues[j]!)!;
    coeffs[prevPower - exp] = cleanFloat(val);
  }
  return normalizePolynomial(coeffs);
}

function buildDerivativeRowValues(
  auxDerivPoly: RealPolynomial,
  targetPower: number,
  colCount: number
): RationalInVar[] {
  const derivDeg = auxDerivPoly.length - 1;
  const values: RationalInVar[] = [];
  for (let j = 0; j < colCount; j += 1) {
    const exp = targetPower - 2 * j;
    if (exp < 0 || exp > derivDeg) {
      values.push(constantRational(0));
    } else {
      values.push(constantRational(auxDerivPoly[derivDeg - exp]!));
    }
  }
  return values;
}

function analyzeAuxiliaryRoots(
  auxRoots: readonly PoleOrZero[],
  priorRepeatedJwDetected: boolean
): {
  hasRhp: boolean;
  hasRepeatedJw: boolean;
  imagAxisMultiplicitySum: number;
  conclusion: string;
} {
  let hasRhp = false;
  let hasRepeatedJw = false;
  let imagAxisMultiplicitySum = 0;

  for (const root of auxRoots) {
    if (root.value.re > AXIS_TOL) {
      hasRhp = true;
    } else if (Math.abs(root.value.re) <= AXIS_TOL) {
      imagAxisMultiplicitySum += root.multiplicity;
      if (root.multiplicity >= 2) {
        hasRepeatedJw = true;
      }
    }
  }

  let conclusion: string;
  if (hasRhp) {
    conclusion =
      'La ecuación auxiliar posee raíces en el semiplano derecho (Re > 0), por lo que el sistema es inestable.';
  } else if (hasRepeatedJw || priorRepeatedJwDetected) {
    conclusion =
      'Se detectaron polos repetidos sobre el eje imaginario (multiplicidad ≥ 2): el sistema es INESTABLE (la respuesta crece con el tiempo y la ausencia de cambios de signo en la primera columna no garantiza estabilidad).';
  } else {
    conclusion =
      'La ecuación auxiliar presenta raíces simples sobre el eje imaginario (multiplicidad 1): sin cambios de signo ni raíces repetidas en otra fila nula, el sistema es marginalmente estable (la ausencia de cambios de signo no garantiza estabilidad asintótica).';
  }

  return { hasRhp, hasRepeatedJw, imagAxisMultiplicitySum, conclusion };
}

/**
 * Construye la tabla de Routh-Hurwitz numérica completa s^n..s^0 (o r^n..r^0) con soporte exacto
 * para Caso Especial 1 (ε -> 0+ simbólico exacto) y Caso Especial 2 (fila completa de ceros con
 * ecuación auxiliar A(s), dA(s)/ds, raíces con multiplicidad y banner obligatorio) (RF-13, RF-14, CT-07).
 */
export function buildNumericRouthTable(
  poly: RealPolynomial,
  options: TableBuildOptions = {}
): NumericRouthTableOutput {
  const variable = options.variable ?? 's';
  const decimals = options.decimals ?? 3;
  const norm = normalizePolynomial(poly);
  const degree = norm.length - 1;
  const colCount = Math.ceil((degree + 1) / 2);
  const formatOpts = { variable: '\\varepsilon', decimals, semanticColors: false };

  const matrix: RationalInVar[][] = [];
  const rows: RouthRow[] = [];
  const specialCaseBanners: RouthSpecialCaseBanner[] = [];

  // Filas iniciales s^n y s^{n-1}
  const row0Vals: RationalInVar[] = [];
  const row1Vals: RationalInVar[] = [];
  for (let i = 0; i < norm.length; i += 1) {
    if (i % 2 === 0) {
      row0Vals.push(constantRational(norm[i]!));
    } else {
      row1Vals.push(constantRational(norm[i]!));
    }
  }
  const paddedRow0 = padRowValues(row0Vals, colCount);
  const paddedRow1 = padRowValues(row1Vals, colCount);

  let hasRepeatedJw = false;
  let hasAuxRhp = false;
  let maxImagAxisRootsFromAux = 0;

  // Empujar fila 0 (s^n)
  matrix.push(paddedRow0);
  rows.push({
    power: degree,
    cells: paddedRow0.map((v) => ({
      latex: formatRationalInVarLatex(v, formatOpts),
      numericValue: getConstantValue(v),
    })),
    numericFirstCol: getConstantValue(paddedRow0[0]!),
  });

  // Procesar fila 1 (s^{n-1}): puede ser toda ceros (ej. q(s) = s^2 + 4 o q(s) = s) o iniciar en cero
  let row1Working = paddedRow1;
  let row1ReplacedEps = false;
  let row1ReplacedAux = false;

  const row1AllZero = row1Working.every((v) => isZeroRational(v));
  if (row1AllZero) {
    const auxPoly = buildAuxiliaryPolynomial(paddedRow0, degree);
    const auxDeriv = derivativePolynomial(auxPoly);
    const auxRoots = findPolynomialRoots(auxPoly, { kind: 'pole' });
    const analysis = analyzeAuxiliaryRoots(auxRoots, hasRepeatedJw);
    hasAuxRhp = hasAuxRhp || analysis.hasRhp;
    hasRepeatedJw = hasRepeatedJw || analysis.hasRepeatedJw;
    maxImagAxisRootsFromAux = Math.max(maxImagAxisRootsFromAux, analysis.imagAxisMultiplicitySum);

    specialCaseBanners.push({
      type: 'all-zero-row',
      rowPower: degree - 1,
      auxiliaryPolyLatex: `A(${variable}) = ${formatRealPolynomialLatex(auxPoly, {
        variable,
        decimals,
      })} = 0`,
      auxiliaryDerivLatex: `\\frac{dA(${variable})}{d${variable}} = ${formatRealPolynomialLatex(
        auxDeriv,
        { variable, decimals }
      )}`,
      auxiliaryRoots: auxRoots,
      conclusion: analysis.conclusion,
    });

    row1Working = buildDerivativeRowValues(auxDeriv, degree - 1, colCount);
    row1ReplacedAux = true;
  } else if (isZeroRational(row1Working[0]!)) {
    row1Working = [varRational(), ...row1Working.slice(1)];
    row1ReplacedEps = true;
    specialCaseBanners.push({
      type: 'first-col-zero',
      rowPower: degree - 1,
      conclusion: `El primer elemento de la fila ${variable}^${degree - 1} es cero en una fila no nula: se reemplaza por ε > 0 y se evalúan los signos tomando el límite ε → 0⁺.`,
    });
  }

  matrix.push(row1Working);
  rows.push({
    power: degree - 1,
    cells: row1Working.map((v) => ({
      latex: formatRationalInVarLatex(v, formatOpts),
      numericValue: getConstantValue(v),
    })),
    numericFirstCol: getConstantValue(row1Working[0]!),
    ...(row1ReplacedEps ? { replacedWithEpsilon: true } : {}),
    ...(row1ReplacedAux ? { replacedWithAuxDerivative: true } : {}),
  });

  // Filas derivadas s^{n-2} .. s^0
  for (let rowIdx = 2; rowIdx <= degree; rowIdx += 1) {
    const power = degree - rowIdx;
    const prev2 = matrix[rowIdx - 2]!;
    const prev1 = matrix[rowIdx - 1]!;
    const topLeft = prev2[0]!;
    const bottomLeft = prev1[0]!;
    const topLeftLatex = formatRationalInVarLatex(topLeft, formatOpts);
    const bottomLeftLatex = formatRationalInVarLatex(bottomLeft, formatOpts);

    const computedValues: RationalInVar[] = [];
    const computedCells: RouthCell[] = [];

    for (let j = 0; j < colCount; j += 1) {
      const topRight = j + 1 < colCount ? prev2[j + 1]! : constantRational(0);
      const bottomRight = j + 1 < colCount ? prev1[j + 1]! : constantRational(0);
      const val = routhCrossRational(topLeft, bottomLeft, topRight, bottomRight);
      const topRightLatex = formatRationalInVarLatex(topRight, formatOpts);
      const bottomRightLatex = formatRationalInVarLatex(bottomRight, formatOpts);

      computedValues.push(val);
      computedCells.push({
        latex: formatRationalInVarLatex(val, formatOpts),
        numericValue: getConstantValue(val),
        formulaLatex: buildCrossFormulaLatex(
          topLeftLatex,
          bottomLeftLatex,
          topRightLatex,
          bottomRightLatex
        ),
        crossRefs: {
          topLeft: topLeftLatex,
          bottomLeft: bottomLeftLatex,
          topRight: topRightLatex,
          bottomRight: bottomRightLatex,
        },
      });
    }

    const allZero = computedValues.every((v) => isZeroRational(v));
    if (allZero) {
      const auxPoly = buildAuxiliaryPolynomial(prev1, power + 1);
      const auxDeriv = derivativePolynomial(auxPoly);
      const auxRoots = findPolynomialRoots(auxPoly, { kind: 'pole' });
      const analysis = analyzeAuxiliaryRoots(auxRoots, hasRepeatedJw);
      hasAuxRhp = hasAuxRhp || analysis.hasRhp;
      hasRepeatedJw = hasRepeatedJw || analysis.hasRepeatedJw;
      maxImagAxisRootsFromAux = Math.max(maxImagAxisRootsFromAux, analysis.imagAxisMultiplicitySum);

      specialCaseBanners.push({
        type: 'all-zero-row',
        rowPower: power,
        auxiliaryPolyLatex: `A(${variable}) = ${formatRealPolynomialLatex(auxPoly, {
          variable,
          decimals,
        })} = 0`,
        auxiliaryDerivLatex: `\\frac{dA(${variable})}{d${variable}} = ${formatRealPolynomialLatex(
          auxDeriv,
          { variable, decimals }
        )}`,
        auxiliaryRoots: auxRoots,
        conclusion: analysis.conclusion,
      });

      const derivVals = buildDerivativeRowValues(auxDeriv, power, colCount);
      matrix.push(derivVals);
      rows.push({
        power,
        cells: derivVals.map((v) => ({
          latex: formatRationalInVarLatex(v, formatOpts),
          numericValue: getConstantValue(v),
        })),
        numericFirstCol: getConstantValue(derivVals[0]!),
        replacedWithAuxDerivative: true,
      });
      continue;
    }

    if (isZeroRational(computedValues[0]!)) {
      const epsVals = [varRational(), ...computedValues.slice(1)];
      const epsCells: RouthCell[] = [
        {
          latex: '\\varepsilon',
          formulaLatex: computedCells[0]!.formulaLatex,
          crossRefs: computedCells[0]!.crossRefs,
        },
        ...computedCells.slice(1),
      ];
      specialCaseBanners.push({
        type: 'first-col-zero',
        rowPower: power,
        conclusion: `El primer elemento de la fila ${variable}^${power} se anula en una fila no nula: se sustituye por ε > 0 y se evalúan los signos de la primera columna en el límite ε → 0⁺.`,
      });
      matrix.push(epsVals);
      rows.push({
        power,
        cells: epsCells,
        replacedWithEpsilon: true,
      });
      continue;
    }

    matrix.push(computedValues);
    rows.push({
      power,
      cells: computedCells,
      numericFirstCol: getConstantValue(computedValues[0]!),
    });
  }

  // Contar cambios de signo en la primera columna tomando el límite exacto ε -> 0+
  let signChanges = 0;
  let prevSign: -1 | 0 | 1 = 0;
  for (let i = 0; i < matrix.length; i += 1) {
    const currentSign = signNearZeroPositive(matrix[i]![0]!);
    rows[i]!.firstColLimitSign = currentSign;
    if (prevSign !== 0 && currentSign !== prevSign) {
      signChanges += 1;
    }
    prevSign = currentSign;
  }

  const hasAllZeroRow = specialCaseBanners.some((b) => b.type === 'all-zero-row');
  let stabilityVerdict: 'stable' | 'marginally-stable' | 'unstable';
  if (signChanges > 0 || hasAuxRhp || hasRepeatedJw) {
    stabilityVerdict = 'unstable';
  } else if (hasAllZeroRow) {
    stabilityVerdict = 'marginally-stable';
  } else {
    stabilityVerdict = 'stable';
  }

  return {
    rows,
    specialCaseBanners,
    signChanges,
    stabilityVerdict,
    polesOnImagAxisCount: maxImagAxisRootsFromAux,
  };
}

function buildParametricAuxReplacement(
  prevRow: readonly RationalInVar[],
  power: number,
  colCount: number,
  variable: 's' | 'r',
  formatOpts: { variable: string; decimals: 2 | 3; semanticColors: boolean }
): { derivVals: RationalInVar[]; banner: RouthSpecialCaseBanner } {
  const derivVals: RationalInVar[] = [];
  for (let j = 0; j < colCount; j += 1) {
    const exp = power + 1 - 2 * j;
    if (exp <= 0) {
      derivVals.push(constantRational(0));
    } else {
      const factor = prevRow[j]!;
      derivVals.push({
        num: factor.num.map((c) => cleanFloat(c * exp)),
        den: factor.den,
      });
    }
  }

  const auxTerms: string[] = [];
  const derivTerms: string[] = [];
  for (let j = 0; j < colCount; j += 1) {
    const exp = power + 1 - 2 * j;
    if (exp < 0) {
      break;
    }
    const coeffLatex = formatRationalInVarLatex(prevRow[j]!, formatOpts);
    const sPow = exp === 0 ? '' : exp === 1 ? variable : `${variable}^${exp}`;
    auxTerms.push(sPow ? `(${coeffLatex})${sPow}` : coeffLatex);
    if (exp > 0) {
      const dCoeff = formatRationalInVarLatex(derivVals[j]!, formatOpts);
      const dPow = exp - 1 === 0 ? '' : exp - 1 === 1 ? variable : `${variable}^${exp - 1}`;
      derivTerms.push(dPow ? `(${dCoeff})${dPow}` : dCoeff);
    }
  }

  return {
    derivVals,
    banner: {
      type: 'all-zero-row',
      rowPower: power,
      auxiliaryPolyLatex: `A(${variable}) = ${auxTerms.join(' + ')} = 0`,
      auxiliaryDerivLatex: `\\frac{dA(${variable})}{d${variable}} = ${derivTerms.join(' + ')}`,
      conclusion: `La fila ${variable}^${power} se anula idénticamente para todo K: el polinomio posee un factor simétrico estructural y la ausencia de cambios de signo no garantiza estabilidad asintótica.`,
    },
  };
}

/**
 * Construye la tabla de Routh-Hurwitz simbólica en el parámetro K (RF-13, CT-04, CT-06)
 * manteniendo expresiones racionales exactas y fórmulas cruzadas por celda.
 */
export function buildParametricRouthTable(
  poly: ParametricPolynomial,
  options: TableBuildOptions = {}
): ParametricRouthTableOutput {
  const variable = options.variable ?? 's';
  const decimals = options.decimals ?? 3;
  const semanticColors = options.semanticColors ?? false;
  const degree = poly.length - 1;
  const colCount = Math.ceil((degree + 1) / 2);
  const formatOpts = { variable: 'K', decimals, semanticColors };

  const matrix: RationalInVar[][] = [];
  const rows: RouthRow[] = [];
  const specialCaseBanners: RouthSpecialCaseBanner[] = [];
  let hasStructuralSpecialCase = false;

  const row0Vals: RationalInVar[] = [];
  const row1Vals: RationalInVar[] = [];
  for (let i = 0; i < poly.length; i += 1) {
    const rat = linearInKToRational(poly[i]!);
    if (i % 2 === 0) {
      row0Vals.push(rat);
    } else {
      row1Vals.push(rat);
    }
  }
  const paddedRow0 = padRowValues(row0Vals, colCount);
  const paddedRow1 = padRowValues(row1Vals, colCount);

  matrix.push(paddedRow0);
  rows.push({
    power: degree,
    cells: paddedRow0.map((v) => ({
      latex: formatRationalInVarLatex(v, formatOpts),
      numericValue: getConstantValue(v),
    })),
    numericFirstCol: getConstantValue(paddedRow0[0]!),
  });

  if (paddedRow1.every((v) => isZeroRational(v))) {
    hasStructuralSpecialCase = true;
    const { derivVals, banner } = buildParametricAuxReplacement(
      paddedRow0,
      degree - 1,
      colCount,
      variable,
      formatOpts
    );
    specialCaseBanners.push(banner);
    matrix.push(derivVals);
    rows.push({
      power: degree - 1,
      cells: derivVals.map((v) => ({
        latex: formatRationalInVarLatex(v, formatOpts),
        numericValue: getConstantValue(v),
      })),
      numericFirstCol: getConstantValue(derivVals[0]!),
      replacedWithAuxDerivative: true,
    });
  } else if (isZeroRational(paddedRow1[0]!)) {
    hasStructuralSpecialCase = true;
    specialCaseBanners.push({
      type: 'first-col-zero',
      rowPower: degree - 1,
      conclusion: `El primer elemento de la fila ${variable}^${degree - 1} es idénticamente nulo para todo K (Caso Especial 1 estructural): los cambios de signo por región se evalúan mediante el límite ε → 0⁺.`,
    });
    const fallbackVals = [constantRational(1), ...paddedRow1.slice(1)];
    matrix.push(fallbackVals);
    rows.push({
      power: degree - 1,
      cells: [
        { latex: '\\varepsilon' },
        ...paddedRow1.slice(1).map((v) => ({
          latex: formatRationalInVarLatex(v, formatOpts),
          numericValue: getConstantValue(v),
        })),
      ],
      replacedWithEpsilon: true,
    });
  } else {
    matrix.push(paddedRow1);
    rows.push({
      power: degree - 1,
      cells: paddedRow1.map((v) => ({
        latex: formatRationalInVarLatex(v, formatOpts),
        numericValue: getConstantValue(v),
      })),
      numericFirstCol: getConstantValue(paddedRow1[0]!),
    });
  }

  for (let rowIdx = 2; rowIdx <= degree; rowIdx += 1) {
    const power = degree - rowIdx;
    const prev2 = matrix[rowIdx - 2]!;
    const prev1 = matrix[rowIdx - 1]!;
    const topLeft = prev2[0]!;
    const bottomLeft = prev1[0]!;
    const topLeftLatex = formatRationalInVarLatex(topLeft, formatOpts);
    const bottomLeftLatex = formatRationalInVarLatex(bottomLeft, formatOpts);

    const computedValues: RationalInVar[] = [];
    const computedCells: RouthCell[] = [];

    for (let j = 0; j < colCount; j += 1) {
      const topRight = j + 1 < colCount ? prev2[j + 1]! : constantRational(0);
      const bottomRight = j + 1 < colCount ? prev1[j + 1]! : constantRational(0);
      const val = routhCrossRational(topLeft, bottomLeft, topRight, bottomRight);
      const topRightLatex = formatRationalInVarLatex(topRight, formatOpts);
      const bottomRightLatex = formatRationalInVarLatex(bottomRight, formatOpts);

      computedValues.push(val);
      computedCells.push({
        latex: formatRationalInVarLatex(val, formatOpts),
        numericValue: getConstantValue(val),
        formulaLatex: buildCrossFormulaLatex(
          topLeftLatex,
          bottomLeftLatex,
          topRightLatex,
          bottomRightLatex
        ),
        crossRefs: {
          topLeft: topLeftLatex,
          bottomLeft: bottomLeftLatex,
          topRight: topRightLatex,
          bottomRight: bottomRightLatex,
        },
      });
    }

    const allZero = computedValues.every((v) => isZeroRational(v));
    if (allZero) {
      hasStructuralSpecialCase = true;
      const { derivVals, banner } = buildParametricAuxReplacement(
        prev1,
        power,
        colCount,
        variable,
        formatOpts
      );
      specialCaseBanners.push(banner);

      matrix.push(derivVals);
      rows.push({
        power,
        cells: derivVals.map((v) => ({
          latex: formatRationalInVarLatex(v, formatOpts),
          numericValue: getConstantValue(v),
        })),
        numericFirstCol: getConstantValue(derivVals[0]!),
        replacedWithAuxDerivative: true,
      });
      continue;
    }

    if (isZeroRational(computedValues[0]!)) {
      hasStructuralSpecialCase = true;
      specialCaseBanners.push({
        type: 'first-col-zero',
        rowPower: power,
        conclusion: `El primer elemento de la fila ${variable}^${power} es idénticamente nulo para todo K (Caso Especial 1 estructural): los cambios de signo por región se evalúan mediante el límite ε → 0⁺.`,
      });
      const fallbackVals = [constantRational(1), ...computedValues.slice(1)];
      matrix.push(fallbackVals);
      rows.push({
        power,
        cells: [
          {
            latex: '\\varepsilon',
            formulaLatex: computedCells[0]!.formulaLatex,
            crossRefs: computedCells[0]!.crossRefs,
          },
          ...computedCells.slice(1),
        ],
        replacedWithEpsilon: true,
      });
      continue;
    }

    matrix.push(computedValues);
    rows.push({
      power,
      cells: computedCells,
      numericFirstCol: getConstantValue(computedValues[0]!),
    });
  }

  return {
    rows,
    specialCaseBanners,
    firstColumnRationals: matrix.map((r) => r[0]!),
    hasStructuralSpecialCase,
  };
}

export function formatNumberPlainEs(value: number, decimals: 2 | 3 = 3): string {
  return formatLatexNumber(value, decimals).replace('{,}', ',');
}
