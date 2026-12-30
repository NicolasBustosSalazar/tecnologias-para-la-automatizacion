import { DEFAULT_TOLERANCE } from '../types';
import type { Complex, PoleOrZero, ResidueTerm } from '../types';
import { cleanFloat } from '../polynomial/operations';
import { computeVectorGeometry } from '../polynomial/transform';
import { formatLatexNumber } from '../polynomial/latex';
import { AXIS_TOLERANCE } from './factorization';
import type { ResiduesOptions } from './factorization';

const POLE_MATCH_TOLERANCE = 1e-6;

export interface ResidueVectorRecord {
  from: Complex;
  to: Complex;
  length: number;
  angleDeg: number;
  isZero: boolean;
}

export interface GraphicalRealResidueDetail {
  term: ResidueTerm;
  rightSideCount: number;
  sign: 1 | -1;
  formulaLatex: string;
}

export interface GraphicalComplexResidueDetail {
  term: ResidueTerm;
  rawPhaseDeg: number;
  zeroAnglesSumDeg: number;
  poleAnglesSumDeg: number;
  formulaLatex: string;
  phaseFormulaLatex: string;
}

export interface FormattedTimeDomainTerm {
  sign: '+' | '-';
  body: string;
  full: string;
}

/**
 * Calcula n! de forma exacta para enteros no negativos pequeños (n <= 8).
 */
export function factorial(n: number): number {
  let acc = 1;
  for (let k = 2; k <= n; k += 1) {
    acc *= k;
  }
  return acc;
}

/**
 * Normaliza un ángulo de fase en grados al intervalo principal (-180°, 180°]
 * preservando exactamente sin(ω_d t + φ) (RF-10, RF-11).
 */
export function normalizePhaseDeg(angleDeg: number): number {
  let wrapped = ((((angleDeg + 180) % 360) + 360) % 360) - 180;
  if (Math.abs(wrapped + 180) <= 1e-9) {
    wrapped = 180;
  }
  return Math.abs(wrapped) <= 1e-9 ? 0 : wrapped;
}

function isRealComplex(z: Complex): boolean {
  return Math.abs(z.im) <= AXIS_TOLERANCE;
}

function isSameComplex(a: Complex, b: Complex): boolean {
  return (
    Math.abs(a.re - b.re) <= POLE_MATCH_TOLERANCE &&
    Math.abs(a.im - b.im) <= POLE_MATCH_TOLERANCE
  );
}

function formatExponentialLatex(realPart: number, decimals: 2 | 3): string {
  if (Math.abs(realPart) <= AXIS_TOLERANCE) {
    return '';
  }
  if (Math.abs(realPart - 1) <= DEFAULT_TOLERANCE) {
    return 'e^{t}';
  }
  if (Math.abs(realPart + 1) <= DEFAULT_TOLERANCE) {
    return 'e^{-t}';
  }
  const sign = realPart < 0 ? '-' : '';
  return `e^{${sign}${formatLatexNumber(Math.abs(realPart), decimals)}t}`;
}

function formatPowerTLatex(multiplicity: number): string {
  if (multiplicity <= 1) {
    return '';
  }
  if (multiplicity === 2) {
    return 't';
  }
  return `\\frac{t^${multiplicity - 1}}{${multiplicity - 1}!}`;
}

/**
 * Formatea un término individual de la Transformada Inversa de Laplace en notación oficial de cátedra
 * (RF-11: +R_PC e^{-σt} sin(ω_d t + φ) para complejos, t^{i-1}/(i-1)! e^{-p_k t} para múltiples).
 */
export function formatResidueTimeTermLatex(
  term: Pick<ResidueTerm, 'kind' | 'pole' | 'multiplicity' | 'magnitude' | 'phaseDeg'>,
  decimals: 2 | 3 = 3
): FormattedTimeDomainTerm {
  const mag = cleanFloat(term.magnitude);
  if (mag === 0) {
    return { sign: '+', body: '0', full: '0' };
  }

  const sign: '+' | '-' = mag < 0 ? '-' : '+';
  const absMag = Math.abs(mag);

  if (term.kind === 'constant') {
    const coeffStr =
      Math.abs(absMag - 1) <= DEFAULT_TOLERANCE ? '' : `${formatLatexNumber(absMag, decimals)}\\,`;
    const body = `${coeffStr}\\delta(t)`;
    return { sign, body, full: sign === '-' ? `-${body}` : body };
  }

  const pole = term.pole!;
  const multiplicity = term.multiplicity!;
  const tPart = formatPowerTLatex(multiplicity);
  const expPart = formatExponentialLatex(pole.re, decimals);

  if (term.kind === 'complex-conjugate') {
    const omega = Math.abs(pole.im);
    const omegaPart =
      Math.abs(omega - 1) <= DEFAULT_TOLERANCE
        ? 't'
        : `${formatLatexNumber(omega, decimals)}t`;
    const phase = normalizePhaseDeg(term.phaseDeg!);
    let phasePart = '';
    if (Math.abs(phase) > 1e-6) {
      const phaseSign = phase > 0 ? ' + ' : ' - ';
      phasePart = `${phaseSign}${formatLatexNumber(Math.abs(phase), decimals)}^\\circ`;
    }
    const coeffStr =
      Math.abs(absMag - 1) <= DEFAULT_TOLERANCE ? '' : formatLatexNumber(absMag, decimals);
    const body = `${coeffStr}${tPart}${expPart}\\sin(${omegaPart}${phasePart})`;
    return { sign, body, full: body };
  }

  const hasVariablePart = tPart.length > 0 || expPart.length > 0;
  const coeffStr =
    hasVariablePart && Math.abs(absMag - 1) <= DEFAULT_TOLERANCE
      ? ''
      : formatLatexNumber(absMag, decimals);
  const body = `${coeffStr}${tPart}${expPart}`;
  return { sign, body, full: sign === '-' ? `-${body}` : body };
}

/**
 * Calcula el residuo de un polo real simple por el método gráfico de distancias y signo (-1)^r
 * donde r cuenta todos los polos y ceros reales estrictamente a la derecha de p_i con multiplicidad (RF-10, CT-02).
 */
export function computeSimpleRealResidue(
  pole: PoleOrZero,
  allPoles: readonly PoleOrZero[],
  zeros: readonly PoleOrZero[],
  effectiveGainK: number,
  options: ResiduesOptions = {}
): GraphicalRealResidueDetail {
  const decimals = options.decimals ?? 3;
  const vectors: ResidueVectorRecord[] = [];
  let numProd = Math.abs(effectiveGainK);
  let denProd = 1;
  let rightSideCount = 0;

  for (const zero of zeros) {
    const vec = computeVectorGeometry(zero.value, pole.value);
    vectors.push({
      from: vec.from,
      to: vec.to,
      length: vec.length,
      angleDeg: vec.angleDeg,
      isZero: true,
    });
    numProd *= Math.pow(vec.length, zero.multiplicity);
    if (isRealComplex(zero.value) && zero.value.re > pole.value.re + AXIS_TOLERANCE) {
      rightSideCount += zero.multiplicity;
    }
  }

  for (const other of allPoles) {
    if (isSameComplex(other.value, pole.value)) {
      continue;
    }
    const vec = computeVectorGeometry(other.value, pole.value);
    vectors.push({
      from: vec.from,
      to: vec.to,
      length: vec.length,
      angleDeg: vec.angleDeg,
      isZero: false,
    });
    denProd *= Math.pow(vec.length, other.multiplicity);
    if (isRealComplex(other.value) && other.value.re > pole.value.re + AXIS_TOLERANCE) {
      rightSideCount += other.multiplicity;
    }
  }

  const gainSign: 1 | -1 = effectiveGainK < 0 ? -1 : 1;
  const paritySign: 1 | -1 = rightSideCount % 2 === 0 ? 1 : -1;
  const sign = (gainSign * paritySign) as 1 | -1;
  const magnitude = cleanFloat(sign * (numProd / denProd));

  const poleCoord = { re: pole.value.re, im: 0 };
  const formatted = formatResidueTimeTermLatex(
    {
      kind: 'real-simple',
      pole: poleCoord,
      multiplicity: 1,
      magnitude,
    },
    decimals
  );

  const pLabel = formatLatexNumber(pole.value.re, decimals);
  const formulaLatex = `R_{${pLabel}} = ${
    effectiveGainK < 0 ? '-' : ''
  }(-1)^{${rightSideCount}} \\cdot \\frac{${formatLatexNumber(numProd, decimals)}}{${formatLatexNumber(
    denProd,
    decimals
  )}} = ${formatLatexNumber(magnitude, decimals)}`;

  return {
    term: {
      kind: 'real-simple',
      pole: poleCoord,
      multiplicity: 1,
      magnitude,
      vectors,
      timeDomainLatex: formatted.full,
    },
    rightSideCount,
    sign,
    formulaLatex,
  };
}

/**
 * Calcula R_PC (> 0) y fase φ para un par de polos complejos conjugados simples s_{1,2} = -σ ± jω_d
 * mediante el método gráfico de cátedra: factor 2 en numerador, distancia 2ω_d a s_2 en denominador,
 * y fase φ = ∑φ_z - ∑_{k≠1,2} φ_{p_k} en [0°, 360°) excluyendo explícitamente s_1 y s_2 (RF-10, CT-03).
 */
export function computeComplexConjugateResidue(
  upperPole: PoleOrZero,
  allPoles: readonly PoleOrZero[],
  zeros: readonly PoleOrZero[],
  effectiveGainK: number,
  options: ResiduesOptions = {}
): GraphicalComplexResidueDetail {
  const decimals = options.decimals ?? 3;
  const s1: Complex = { re: upperPole.value.re, im: upperPole.value.im };
  const s2: Complex = { re: upperPole.value.re, im: -upperPole.value.im };

  const vectors: ResidueVectorRecord[] = [];
  let numProd = 2 * Math.abs(effectiveGainK);
  let denProd = 1;
  let zeroAnglesSumDeg = 0;
  let poleAnglesSumDeg = 0;

  for (const zero of zeros) {
    const vec = computeVectorGeometry(zero.value, s1);
    vectors.push({
      from: vec.from,
      to: vec.to,
      length: vec.length,
      angleDeg: vec.angleDeg,
      isZero: true,
    });
    numProd *= Math.pow(vec.length, zero.multiplicity);
    zeroAnglesSumDeg += vec.angleDeg * zero.multiplicity;
  }

  for (const other of allPoles) {
    if (isSameComplex(other.value, s1)) {
      continue;
    }
    const vec = computeVectorGeometry(other.value, s1);
    vectors.push({
      from: vec.from,
      to: vec.to,
      length: vec.length,
      angleDeg: vec.angleDeg,
      isZero: false,
    });
    denProd *= Math.pow(vec.length, other.multiplicity);

    // Excluir explícitamente s_2 (y s_1 ya omitido) de la suma de ángulos (RF-10)
    if (!isSameComplex(other.value, s2)) {
      poleAnglesSumDeg += vec.angleDeg * other.multiplicity;
    }
  }

  const rpc = cleanFloat(numProd / denProd);
  const gainPhaseOffset = effectiveGainK < 0 ? 180 : 0;
  const rawPhaseDeg = gainPhaseOffset + zeroAnglesSumDeg - poleAnglesSumDeg;
  const phaseDeg = normalizePhaseDeg(rawPhaseDeg);

  const formatted = formatResidueTimeTermLatex(
    {
      kind: 'complex-conjugate',
      pole: s1,
      multiplicity: 1,
      magnitude: rpc,
      phaseDeg,
    },
    decimals
  );

  const formulaLatex = `R_{PC} = \\frac{${formatLatexNumber(numProd, decimals)}}{${formatLatexNumber(
    denProd,
    decimals
  )}} = ${formatLatexNumber(rpc, decimals)}`;

  const gainOffsetPrefix = gainPhaseOffset > 0 ? '180^\\circ + ' : '';
  const phaseFormulaLatex = `\\varphi = ${gainOffsetPrefix}${formatLatexNumber(
    zeroAnglesSumDeg,
    decimals
  )}^\\circ - ${formatLatexNumber(poleAnglesSumDeg, decimals)}^\\circ = ${formatLatexNumber(
    phaseDeg,
    decimals
  )}^\\circ`;

  return {
    term: {
      kind: 'complex-conjugate',
      pole: s1,
      multiplicity: 1,
      magnitude: rpc,
      phaseDeg,
      vectors,
      timeDomainLatex: formatted.full,
    },
    rawPhaseDeg,
    zeroAnglesSumDeg,
    poleAnglesSumDeg,
    formulaLatex,
    phaseFormulaLatex,
  };
}
