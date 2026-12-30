import type {
  Complex,
  NumericRationalFunction,
  PoleOrZero,
  RealPolynomial,
  ResidueTerm,
} from '../types';
import {
  cleanFloat,
  computeIntegerScalarGcd,
  derivativePolynomial,
  dividePolynomials,
  isZeroPolynomial,
  multiplyPolynomials,
  normalizePolynomial,
  powerPolynomial,
  scalePolynomial,
  subtractPolynomials,
} from '../polynomial/operations';
import {
  complex,
  complexAbs,
  complexAdd,
  complexArgDeg,
  complexDiv,
  complexMul,
  complexSub,
} from '../polynomial/roots';
import { formatLatexNumber, formatNumericRationalLatex } from '../polynomial/latex';
import { MAX_RESIDUES_Y_DEGREE } from './factorization';
import type { ResiduesOptions } from './factorization';
import { formatResidueTimeTermLatex, normalizePhaseDeg } from './graphical';

const INTERNAL_DERIV_MAX_DEGREE = MAX_RESIDUES_Y_DEGREE * 4;

export interface MultiplePoleCoefficientEntry {
  /** Orden i del término (s - p)^i en la expansión en fracciones simples (i = 1..r) */
  i: number;
  /** Multiplicidad total r del polo */
  r: number;
  /** Orden de derivación d = r - i */
  derivativeOrder: number;
  /** Etiqueta de cátedra A_{ir} (o C_{ir} para complejos múltiples) */
  label: string;
  /** Valor numérico del coeficiente (o R_{PC,i} en complejos) */
  value: number;
  /** Expresión LaTeX del cálculo analítico */
  formulaLatex: string;
  /** Término normalizado listo para TIL */
  term: ResidueTerm;
}

export interface MultipleRealResidueDetail {
  pole: Complex;
  totalMultiplicity: number;
  reducedRational: NumericRationalFunction;
  entries: MultiplePoleCoefficientEntry[];
}

export interface MultipleComplexResidueDetail {
  pole: Complex;
  totalMultiplicity: number;
  entries: MultiplePoleCoefficientEntry[];
}

/**
 * Calcula la derivada racional exacta (U'V - UV') / V^2 de una función racional numérica
 * simplificando el máximo común divisor entero escalar (RF-10, polos múltiples).
 */
export function differentiateRational(fn: NumericRationalFunction): NumericRationalFunction {
  const u = normalizePolynomial(fn.num);
  const v = normalizePolynomial(fn.den);
  const du = derivativePolynomial(u);
  const dv = derivativePolynomial(v);

  const num = subtractPolynomials(
    multiplyPolynomials(du, v, INTERNAL_DERIV_MAX_DEGREE),
    multiplyPolynomials(u, dv, INTERNAL_DERIV_MAX_DEGREE)
  );
  if (isZeroPolynomial(num)) {
    return { num: [0], den: [1] };
  }

  const den = multiplyPolynomials(v, v, INTERNAL_DERIV_MAX_DEGREE);
  const scalarGcd = computeIntegerScalarGcd([...num, ...den]);
  if (scalarGcd > 1) {
    return {
      num: scalePolynomial(num, 1 / scalarGcd),
      den: scalePolynomial(den, 1 / scalarGcd),
    };
  }
  return { num, den };
}

/**
 * Coeficientes exactos de la expansión de Taylor P(s0 + h) = sum_{k=0}^{count-1} c_k h^k
 * mediante división sintética repetida (Horner), sin explosión de grado ni pérdida de precisión.
 */
function taylorCoeffsReal(poly: RealPolynomial, s0: number, count: number): number[] {
  const coeffs = [...poly];
  const n = coeffs.length;
  const out: number[] = [];

  for (let k = 0; k < count; k += 1) {
    if (k >= n) {
      out.push(0);
      continue;
    }
    for (let j = 1; j < n - k; j += 1) {
      coeffs[j] = coeffs[j]! + coeffs[j - 1]! * s0;
    }
    out.push(coeffs[n - 1 - k]!);
  }
  return out;
}

function taylorCoeffsComplex(poly: RealPolynomial, s0: Complex, count: number): Complex[] {
  const coeffs = poly.map((c) => complex(c, 0));
  const n = coeffs.length;
  const out: Complex[] = [];

  for (let k = 0; k < count; k += 1) {
    if (k >= n) {
      out.push(complex(0, 0));
      continue;
    }
    for (let j = 1; j < n - k; j += 1) {
      coeffs[j] = complexAdd(coeffs[j]!, complexMul(coeffs[j - 1]!, s0));
    }
    out.push(coeffs[n - 1 - k]!);
  }
  return out;
}

/**
 * Calcula los coeficientes analíticos A_{ir} de un polo real múltiple de orden r >= 2
 * según el método oficial de cátedra (TP4 Ej. 5, RF-10, CT-11):
 * A_{ir} = (1 / (r - i)!) · [d^{r-i}/ds^{r-i} ((s + p_k)^r Y(s))]_{s = -p_k}, i = 1..r.
 */
export function computeRealMultipleResidues(
  Y: NumericRationalFunction,
  pole: PoleOrZero,
  options: ResiduesOptions = {}
): MultipleRealResidueDetail {
  const decimals = options.decimals ?? 3;
  const semanticColors = options.semanticColors ?? false;
  const r = pole.multiplicity;
  const p = pole.value.re;
  const poleCoord: Complex = { re: p, im: 0 };

  const factorPoly = powerPolynomial([1, -p], r, MAX_RESIDUES_Y_DEGREE);
  const reducedDen = dividePolynomials(Y.den, factorPoly).quotient;
  const reducedRational: NumericRationalFunction = {
    num: Y.num,
    den: reducedDen,
  };

  const uSeries = taylorCoeffsReal(Y.num, p, r);
  const vSeries = taylorCoeffsReal(reducedDen, p, r);

  // Inversión exacta de series: F(p + h) = U(p + h) / V(p + h) => c_k = F^{(k)}(p) / k!
  const taylorC: number[] = [];
  for (let k = 0; k < r; k += 1) {
    let acc = uSeries[k]!;
    for (let j = 1; j <= k; j += 1) {
      acc -= vSeries[j]! * taylorC[k - j]!;
    }
    taylorC.push(cleanFloat(acc / vSeries[0]!));
  }

  const phiLatex = formatNumericRationalLatex(reducedRational, { decimals, semanticColors });
  const pLatex = formatLatexNumber(p, decimals);
  const firstDerivLatex = formatNumericRationalLatex(differentiateRational(reducedRational), {
    decimals,
    semanticColors,
  });

  const entries: MultiplePoleCoefficientEntry[] = [];
  for (let i = 1; i <= r; i += 1) {
    const derivativeOrder = r - i;
    const value = taylorC[derivativeOrder]!;
    const label = `A_{${i}${r}}`;
    const valLatex = formatLatexNumber(value, decimals);

    let formulaLatex: string;
    if (derivativeOrder === 0) {
      formulaLatex = `${label} = \\left[${phiLatex}\\right]_{s=${pLatex}} = ${valLatex}`;
    } else if (derivativeOrder === 1) {
      formulaLatex = `${label} = \\left[\\frac{d}{ds}\\left(${phiLatex}\\right)\\right]_{s=${pLatex}} = \\left[${firstDerivLatex}\\right]_{s=${pLatex}} = ${valLatex}`;
    } else {
      formulaLatex = `${label} = \\frac{1}{${derivativeOrder}!}\\left[\\frac{d^${derivativeOrder}}{ds^${derivativeOrder}}\\left(${phiLatex}\\right)\\right]_{s=${pLatex}} = ${valLatex}`;
    }

    const formatted = formatResidueTimeTermLatex(
      {
        kind: 'real-multiple',
        pole: poleCoord,
        multiplicity: i,
        magnitude: value,
      },
      decimals
    );

    entries.push({
      i,
      r,
      derivativeOrder,
      label,
      value,
      formulaLatex,
      term: {
        kind: 'real-multiple',
        pole: poleCoord,
        multiplicity: i,
        magnitude: value,
        timeDomainLatex: formatted.full,
      },
    });
  }

  return {
    pole: poleCoord,
    totalMultiplicity: r,
    reducedRational,
    entries,
  };
}

/**
 * Calcula los coeficientes analíticos exactos para un par de polos complejos conjugados repetidos
 * de multiplicidad r >= 2 (ej. polos dobles en ±j), produciendo términos en forma canónica
 * R_{PC,i} · (t^{i-1}/(i-1)!) · e^{-σt} sin(ω_d t + φ_i).
 */
export function computeComplexMultipleResidues(
  Y: NumericRationalFunction,
  upperPole: PoleOrZero,
  options: ResiduesOptions = {}
): MultipleComplexResidueDetail {
  const decimals = options.decimals ?? 3;
  const r = upperPole.multiplicity;
  const s1: Complex = { re: upperPole.value.re, im: upperPole.value.im };
  const sigma = -s1.re;
  const omega = s1.im;

  const quadratic: RealPolynomial = [1, 2 * sigma, sigma * sigma + omega * omega];
  const quadraticPow = powerPolynomial(quadratic, r, MAX_RESIDUES_Y_DEGREE);
  const residualRealDen = dividePolynomials(Y.den, quadraticPow).quotient;

  const uSeries = taylorCoeffsComplex(Y.num, s1, r);
  const vSeries = taylorCoeffsComplex(residualRealDen, s1, r);

  // Multiplicar vSeries r veces por (j·2ω + h) truncado a orden r para obtener (s - s_2)^r · W(s)
  const twoJOmega = complex(0, 2 * omega);
  for (let step = 0; step < r; step += 1) {
    for (let k = r - 1; k >= 0; k -= 1) {
      const shiftedPrev = k > 0 ? vSeries[k - 1]! : complex(0, 0);
      vSeries[k] = complexAdd(complexMul(vSeries[k]!, twoJOmega), shiftedPrev);
    }
  }

  const taylorC: Complex[] = [];
  for (let k = 0; k < r; k += 1) {
    let acc = uSeries[k]!;
    for (let j = 1; j <= k; j += 1) {
      acc = complexSub(acc, complexMul(vSeries[j]!, taylorC[k - j]!));
    }
    taylorC.push(complexDiv(acc, vSeries[0]!));
  }

  const entries: MultiplePoleCoefficientEntry[] = [];
  for (let i = 1; i <= r; i += 1) {
    const derivativeOrder = r - i;
    const cVal = taylorC[derivativeOrder]!;
    const rpc = cleanFloat(2 * complexAbs(cVal));
    const phaseDeg = rpc === 0 ? 0 : normalizePhaseDeg(complexArgDeg(cVal) + 90);
    const label = `R_{PC,${i}}`;

    const formatted = formatResidueTimeTermLatex(
      {
        kind: 'complex-conjugate',
        pole: s1,
        multiplicity: i,
        magnitude: rpc,
        phaseDeg,
      },
      decimals
    );

    entries.push({
      i,
      r,
      derivativeOrder,
      label,
      value: rpc,
      formulaLatex: `${label} = ${formatLatexNumber(rpc, decimals)},\\quad \\varphi_{${i}} = ${formatLatexNumber(
        phaseDeg,
        decimals
      )}^\\circ`,
      term: {
        kind: 'complex-conjugate',
        pole: s1,
        multiplicity: i,
        magnitude: rpc,
        phaseDeg,
        timeDomainLatex: formatted.full,
      },
    });
  }

  return {
    pole: s1,
    totalMultiplicity: r,
    entries,
  };
}
