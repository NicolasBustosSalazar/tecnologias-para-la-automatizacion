import { DEFAULT_TOLERANCE } from '../types';
import type { ParametricPolynomial } from '../types';
import {
  hasSymbolicKInPolynomial,
  isZeroLinear,
  normalizeParametricPolynomial,
} from '../polynomial/parametric';

export type NecessaryPreliminaryVerdict =
  | 'pass'
  | 'unstable-sign-mismatch'
  | 'marginally-or-unstable-missing-terms'
  | 'parametric-pending';

export interface NecessaryConditionsResult {
  allReal: boolean;
  sameSign: boolean;
  complete: boolean;
  preliminaryVerdict: NecessaryPreliminaryVerdict;
  summary: string;
}

/**
 * Evalúa las 3 condiciones necesarias de estabilidad sobre el polinomio característico q(s)
 * antes de construir la tabla de Routh-Hurwitz (RF-12, CU-08):
 * 1) Todos los coeficientes son reales.
 * 2) Todos los coeficientes tienen el mismo signo.
 * 3) El polinomio es completo (no faltan potencias intermedias ni término independiente).
 */
export function evaluateNecessaryConditions(
  poly: ParametricPolynomial
): NecessaryConditionsResult {
  const norm = normalizeParametricPolynomial(poly);
  const isParametric = hasSymbolicKInPolynomial(norm);

  const complete = norm.every((c) => !isZeroLinear(c));

  let hasPositiveFixed = false;
  let hasNegativeFixed = false;
  for (const coeff of norm) {
    if (Math.abs(coeff.kCoeff) > DEFAULT_TOLERANCE) {
      continue;
    }
    if (coeff.constant > DEFAULT_TOLERANCE) {
      hasPositiveFixed = true;
    } else if (coeff.constant < -DEFAULT_TOLERANCE) {
      hasNegativeFixed = true;
    }
  }

  const sameSign = !(hasPositiveFixed && hasNegativeFixed);

  if (!sameSign) {
    const missingClause = complete
      ? ''
      : ' Además faltan términos en el polinomio característico.';
    return {
      allReal: true,
      sameSign: false,
      complete,
      preliminaryVerdict: 'unstable-sign-mismatch',
      summary: `No se cumple la condición necesaria de mismo signo: existen coeficientes con signos opuestos, por lo que el sistema es inestable.${missingClause}`,
    };
  }

  if (!complete) {
    return {
      allReal: true,
      sameSign: true,
      complete: false,
      preliminaryVerdict: 'marginally-or-unstable-missing-terms',
      summary:
        'No se cumple la condición de polinomio completo (faltan uno o más términos): el sistema no puede ser estrictamente estable y, en el mejor de los casos, es marginalmente estable.',
    };
  }

  if (isParametric) {
    return {
      allReal: true,
      sameSign: true,
      complete: true,
      preliminaryVerdict: 'parametric-pending',
      summary:
        'Se cumplen las condiciones necesarias en los coeficientes fijos (reales, mismo signo y polinomio completo); la estabilidad queda condicionada al rango de K en la tabla de Routh.',
    };
  }

  return {
    allReal: true,
    sameSign: true,
    complete: true,
    preliminaryVerdict: 'pass',
    summary:
      'Se cumplen las 3 condiciones necesarias (coeficientes reales, mismo signo y polinomio completo). Se procede a construir la tabla de Routh para verificar suficiencia.',
  };
}
