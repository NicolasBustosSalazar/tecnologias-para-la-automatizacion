import { DEFAULT_TOLERANCE, MAX_POLYNOMIAL_DEGREE } from '../types';
import type { RealPolynomial, RootLocusResult } from '../types';
import {
  cleanFloat,
  evaluatePolynomial,
  multiplyPolynomials,
  normalizePolynomial,
  subtractPolynomials,
} from '../polynomial/operations';
import { evaluateParametricPolynomial } from '../polynomial/parametric';
import { findPolynomialRoots } from '../polynomial/roots';
import { evaluateRouth } from '../routh';
import { findRationalCriticalPoints } from '../routh/rationalInK';
import { buildParametricRouthTable } from '../routh/tableBuilder';
import { ROOT_LOCUS_AXIS_TOL, type NormalizedRootLocusInput } from './rules1to4';

const CROSSING_TOL = 1e-5;
const K_CRIT_MIN = 1e-7;
const IMAG_MATCH_TOL = 1e-4;

export interface JwCrossingPoint {
  omega: number;
  kCrit: number;
}

export interface Rule5JwCrossingsDetail {
  jwCrossings: RootLocusResult['jwCrossings'];
  routhCrossings: JwCrossingPoint[];
  directJwCrossings: JwCrossingPoint[];
  auxiliaryPolyLatexList: string[];
  dEvenInU: RealPolynomial;
  dOddInU: RealPolynomial;
  nEvenInU: RealPolynomial;
  nOddInU: RealPolynomial;
}

/**
 * Descompone un polinomio real P(s) al evaluar s = jω en parte real P_even(u)
 * y parte imaginaria ω·P_odd(u), con u = ω² >= 0 (RF-17).
 */
function splitEvenOddJw(poly: RealPolynomial): {
  even: RealPolynomial;
  odd: RealPolynomial;
} {
  const norm = normalizePolynomial(poly);
  const degree = norm.length - 1;
  const maxEvenDeg = Math.floor(degree / 2);
  const maxOddDeg = degree >= 1 ? Math.floor((degree - 1) / 2) : 0;

  const even = new Array<number>(maxEvenDeg + 1).fill(0);
  const odd = new Array<number>(maxOddDeg + 1).fill(0);

  for (let i = 0; i < norm.length; i += 1) {
    const coeff = norm[i]!;
    const power = degree - i;
    if (power % 2 === 0) {
      const uDeg = power / 2;
      const sign = uDeg % 2 === 0 ? 1 : -1;
      even[maxEvenDeg - uDeg] = coeff * sign;
    } else {
      const uDeg = (power - 1) / 2;
      const sign = uDeg % 2 === 0 ? 1 : -1;
      odd[maxOddDeg - uDeg] = coeff * sign;
    }
  }

  return {
    even: normalizePolynomial(even),
    odd: normalizePolynomial(odd),
  };
}

function pushUniqueCrossing(target: JwCrossingPoint[], candidate: JwCrossingPoint): void {
  const exists = target.some(
    (item) =>
      Math.abs(item.omega - candidate.omega) <= CROSSING_TOL &&
      Math.abs(item.kCrit - candidate.kCrit) <= CROSSING_TOL
  );
  if (!exists) {
    target.push({
      omega: cleanFloat(candidate.omega, DEFAULT_TOLERANCE),
      kCrit: cleanFloat(candidate.kCrit, DEFAULT_TOLERANCE),
    });
  }
}

function sortCrossings(points: JwCrossingPoint[]): JwCrossingPoint[] {
  return [...points].sort((a, b) => {
    if (Math.abs(a.kCrit - b.kCrit) > CROSSING_TOL) {
      return a.kCrit - b.kCrit;
    }
    return a.omega - b.omega;
  });
}

/**
 * Método 1 (Puente con Routh-Hurwitz Caso 2, RF-17): obtiene los K_crit positivos
 * donde la tabla paramétrica de Routh anula una fila (s^p con p >= 1), ejecuta
 * `evaluateRouth` en cada K_crit y extrae las raíces ±jω de la ecuación auxiliar A(s) = 0.
 */
function findCrossingsViaRouth(
  input: NormalizedRootLocusInput,
  options: { decimals: 2 | 3; semanticColors: boolean }
): { crossings: JwCrossingPoint[]; auxiliaryPolyLatexList: string[] } {
  const paramTable = buildParametricRouthTable(input.characteristicPoly, {
    decimals: options.decimals,
    semanticColors: options.semanticColors,
  });

  const candidateKValues: number[] = [];
  for (let i = 0; i < paramTable.rows.length; i += 1) {
    const row = paramTable.rows[i]!;
    if (row.power < 1) {
      continue;
    }
    const rat = paramTable.firstColumnRationals[i]!;
    if (rat.num.length - 1 > MAX_POLYNOMIAL_DEGREE || rat.den.length - 1 > MAX_POLYNOMIAL_DEGREE) {
      continue;
    }
    for (const pt of findRationalCriticalPoints(rat)) {
      if (pt > K_CRIT_MIN && !candidateKValues.some((k) => Math.abs(k - pt) <= CROSSING_TOL)) {
        candidateKValues.push(pt);
      }
    }
  }
  candidateKValues.sort((a, b) => a - b);

  const crossings: JwCrossingPoint[] = [];
  const auxiliaryPolyLatexList: string[] = [];

  for (const kCrit of candidateKValues) {
    const numericQ = evaluateParametricPolynomial(input.characteristicPoly, kCrit);
    const routhAtK = evaluateRouth(numericQ, {
      decimals: options.decimals,
      semanticColors: options.semanticColors,
    });

    for (const banner of routhAtK.specialCaseBanners) {
      if (banner.type !== 'all-zero-row') {
        continue;
      }
      let addedFromBanner = false;
      for (const root of banner.auxiliaryRoots!) {
        if (Math.abs(root.value.re) <= IMAG_MATCH_TOL && root.value.im > CROSSING_TOL) {
          pushUniqueCrossing(crossings, { omega: root.value.im, kCrit });
          addedFromBanner = true;
        }
      }
      if (addedFromBanner) {
        auxiliaryPolyLatexList.push(banner.auxiliaryPolyLatex!);
      }
    }
  }

  return {
    crossings: sortCrossings(crossings),
    auxiliaryPolyLatexList,
  };
}

/**
 * Método 2 (Sustitución directa s = jω, RF-17): separa Re[q(jω, K)] = 0 e Im[q(jω, K)] = 0
 * en u = ω² > 0, elimina K resolviendo D_even(u)N_odd(u) - D_odd(u)N_even(u) = 0 y despeja K > 0.
 */
function findCrossingsViaDirectJw(input: NormalizedRootLocusInput): {
  crossings: JwCrossingPoint[];
  dEvenInU: RealPolynomial;
  dOddInU: RealPolynomial;
  nEvenInU: RealPolynomial;
  nOddInU: RealPolynomial;
} {
  const { num, den, kMultiplier } = input.openLoopGH;
  const { even: dEvenInU, odd: dOddInU } = splitEvenOddJw(den);
  const { even: nEvenInU, odd: nOddInU } = splitEvenOddJw(num);

  const elimPoly = subtractPolynomials(
    multiplyPolynomials(dEvenInU, nOddInU),
    multiplyPolynomials(dOddInU, nEvenInU)
  );

  const crossings: JwCrossingPoint[] = [];
  if (elimPoly.length <= 1) {
    return { crossings, dEvenInU, dOddInU, nEvenInU, nOddInU };
  }

  const uRoots = findPolynomialRoots(elimPoly);
  for (const root of uRoots) {
    if (Math.abs(root.value.im) > ROOT_LOCUS_AXIS_TOL || root.value.re <= 1e-9) {
      continue;
    }
    const u = root.value.re;
    const omega = Math.sqrt(u);

    const kNumEven = kMultiplier * evaluatePolynomial(nEvenInU, u);
    const kNumOdd = kMultiplier * evaluatePolynomial(nOddInU, u);

    const useEven = Math.abs(kNumEven) >= Math.abs(kNumOdd);
    const denom = useEven ? kNumEven : kNumOdd;
    if (Math.abs(denom) <= 1e-10) {
      continue;
    }
    const rhs = useEven ? -evaluatePolynomial(dEvenInU, u) : -evaluatePolynomial(dOddInU, u);
    const kCrit = rhs / denom;

    if (kCrit > K_CRIT_MIN) {
      pushUniqueCrossing(crossings, { omega, kCrit });
    }
  }

  return {
    crossings: sortCrossings(crossings),
    dEvenInU,
    dOddInU,
    nEvenInU,
    nOddInU,
  };
}

/**
 * Regla 5 del LGR (RF-17, TC-MA08-02): calcula los cruces con el eje imaginario jω
 * y la ganancia crítica K_crit contrastando el puente con Routh Caso 2 y la sustitución s = jω.
 * En sistemas de orden <= 2 sin cruce informa explícitamente que la regla no corresponde.
 */
export function computeRule5JwCrossings(
  input: NormalizedRootLocusInput,
  options: { decimals?: 2 | 3; semanticColors?: boolean } = {}
): Rule5JwCrossingsDetail {
  const decimals = options.decimals ?? 3;
  const semanticColors = options.semanticColors ?? false;

  const direct = findCrossingsViaDirectJw(input);
  const routh = findCrossingsViaRouth(input, { decimals, semanticColors });

  const merged: JwCrossingPoint[] = [];
  for (const pt of [...routh.crossings, ...direct.crossings]) {
    pushUniqueCrossing(merged, pt);
  }
  const points = sortCrossings(merged);

  if (points.length === 0) {
    const reason =
      input.n <= 2
        ? 'Sistema de 2.º orden (o menor) sin cruce con el eje imaginario para K > 0: la Regla 5 no corresponde.'
        : 'Las ramas no cruzan el eje imaginario jω para ningún valor de K > 0.';

    return {
      jwCrossings: {
        applicable: false,
        reason,
        points: [],
      },
      routhCrossings: routh.crossings,
      directJwCrossings: direct.crossings,
      auxiliaryPolyLatexList: routh.auxiliaryPolyLatexList,
      dEvenInU: direct.dEvenInU,
      dOddInU: direct.dOddInU,
      nEvenInU: direct.nEvenInU,
      nOddInU: direct.nOddInU,
    };
  }

  return {
    jwCrossings: {
      applicable: true,
      points,
    },
    routhCrossings: routh.crossings,
    directJwCrossings: direct.crossings,
    auxiliaryPolyLatexList: routh.auxiliaryPolyLatexList,
    dEvenInU: direct.dEvenInU,
    dOddInU: direct.dOddInU,
    nEvenInU: direct.nEvenInU,
    nOddInU: direct.nOddInU,
  };
}
