import {
  MAX_POLYNOMIAL_DEGREE,
  MathParserError,
} from './types';
import type {
  AcademicModuleId,
  DirectInputMode,
  ModuleAvailability,
  ParametricPolynomial,
  ParametricRationalFunction,
  RationalFunction,
  SystemRadiography,
} from './types';
import { cleanFloat } from './polynomial/operations';
import {
  addParametricPolynomials,
  evaluateParametricPolynomial,
  evaluateParametricRational,
  isZeroParametricPolynomial,
  multiplyOpenLoopRationals,
  multiplyParametricPolynomials,
  normalizeOpenLoopRational,
  normalizeParametricPolynomial,
  parametricDegree,
  rationalToParametric,
  simplifyParametricRational,
} from './polynomial/parametric';
import { formatCharacteristicEqLatex } from './polynomial/latex';

export type RadiographyInput =
  | {
      mode: 'G_and_H';
      G: RationalFunction;
      H: RationalFunction;
      gainK: number;
      perturbationPN?: ParametricRationalFunction;
      decimals?: 2 | 3;
      semanticColors?: boolean;
    }
  | {
      mode: 'GH_open_loop';
      GH: RationalFunction;
      gainK: number;
      decimals?: 2 | 3;
      semanticColors?: boolean;
    }
  | {
      mode: 'P_closed_loop';
      P: ParametricRationalFunction;
      gainK: number;
      decimals?: 2 | 3;
      semanticColors?: boolean;
    }
  | {
      mode: 'q_characteristic';
      q: ParametricPolynomial;
      gainK?: number;
      decimals?: 2 | 3;
      semanticColors?: boolean;
    };

function validateOpenLoopAtGain(
  openLoopGH: RationalFunction,
  characteristicPoly: ParametricPolynomial,
  gainK: number
): void {
  const k = cleanFloat(gainK, 0);
  if (openLoopGH.hasSymbolicK) {
    for (const coeff of openLoopGH.num) {
      cleanFloat(coeff * openLoopGH.kMultiplier * k, 0);
    }
  }
  evaluateParametricPolynomial(characteristicPoly, k);
}

function validateSystemOrder(poly: ParametricPolynomial, label: string): void {
  const degree = parametricDegree(poly);
  if (isZeroParametricPolynomial(poly) || degree < 1) {
    throw new MathParserError(
      'MIN_ORDER_NOT_MET',
      `${label} debe tener orden entre 1 y ${MAX_POLYNOMIAL_DEGREE} (se obtuvo grado ${degree}).`
    );
  }
  if (degree > MAX_POLYNOMIAL_DEGREE) {
    throw new MathParserError(
      'DEGREE_EXCEEDED',
      `${label} excede el grado máximo permitido (${MAX_POLYNOMIAL_DEGREE}).`
    );
  }
}

/**
 * Construye el mapa de módulos académicos habilitados según el modo de entrada
 * conforme a RF-31 y SUP-03 (docs/SRS.md).
 */
function buildAvailableModules(
  mode: DirectInputMode
): Record<AcademicModuleId, ModuleAvailability> {
  switch (mode) {
    case 'G_and_H':
      return {
        'algebra-bloques': { enabled: true },
        'residuos-til': { enabled: true },
        'estabilidad-routh': { enabled: true },
        'lugar-raices': { enabled: true },
        'respuesta-transitoria': { enabled: true },
        'modo-integrador': { enabled: true },
      };
    case 'GH_open_loop':
      return {
        'algebra-bloques': {
          enabled: false,
          reason:
            'En modo lazo abierto G(s)H(s) no se separan G(s) y H(s); ingresá ambos bloques para reducción.',
        },
        'residuos-til': {
          enabled: false,
          reason:
            'Requiere la función de lazo cerrado P(s) (ingresá G(s) y H(s) por separado o P(s)).',
        },
        'estabilidad-routh': { enabled: true },
        'lugar-raices': { enabled: true },
        'respuesta-transitoria': {
          enabled: false,
          reason:
            'Requiere P(s) para calcular y(∞) = P(0) y las métricas temporales (ingresá G(s) y H(s) o P(s)).',
        },
        'modo-integrador': {
          enabled: false,
          reason:
            'El Modo Integrador requiere G(s) y H(s) por separado para encadenar todos los análisis.',
        },
      };
    case 'P_closed_loop':
      return {
        'algebra-bloques': {
          enabled: false,
          reason: 'No hay diagrama de bloques G(s)/H(s) definido en modo solo P(s).',
        },
        'residuos-til': { enabled: true },
        'estabilidad-routh': { enabled: true },
        'lugar-raices': {
          enabled: false,
          reason:
            'El Lugar de las Raíces requiere la función de lazo abierto G(s)H(s) (no disponible en modo solo P(s)).',
        },
        'respuesta-transitoria': { enabled: true },
        'modo-integrador': {
          enabled: false,
          reason:
            'El Modo Integrador requiere G(s)H(s) para trazar el Lugar de las Raíces junto con P(s).',
        },
      };
    case 'q_characteristic':
      return {
        'algebra-bloques': {
          enabled: false,
          reason:
            'En modo polinomio característico q(s) solo está habilitado el análisis de Estabilidad (Routh-Hurwitz).',
        },
        'residuos-til': {
          enabled: false,
          reason:
            'En modo polinomio característico q(s) solo está habilitado el análisis de Estabilidad (Routh-Hurwitz).',
        },
        'estabilidad-routh': { enabled: true },
        'lugar-raices': {
          enabled: false,
          reason:
            'En modo polinomio característico q(s) solo está habilitado el análisis de Estabilidad (Routh-Hurwitz).',
        },
        'respuesta-transitoria': {
          enabled: false,
          reason:
            'En modo polinomio característico q(s) solo está habilitado el análisis de Estabilidad (Routh-Hurwitz).',
        },
        'modo-integrador': {
          enabled: false,
          reason:
            'En modo polinomio característico q(s) solo está habilitado el análisis de Estabilidad (Routh-Hurwitz).',
        },
      };
  }
}

/**
 * Calcula de forma pura y determinista las cuatro expresiones nodales de la
 * Radiografía del Sistema (RF-04) y la disponibilidad de módulos (SUP-03).
 */
export function computeSystemRadiography(input: RadiographyInput): SystemRadiography {
  const formatOptions = {
    decimals: input.decimals ?? 3,
    semanticColors: input.semanticColors ?? false,
  };

  switch (input.mode) {
    case 'G_and_H': {
      cleanFloat(input.gainK, 0);
      const openLoopGH = multiplyOpenLoopRationals(input.G, input.H);
      const gParam = rationalToParametric(input.G);
      const hParam = rationalToParametric(input.H);

      const numP = multiplyParametricPolynomials(gParam.num, hParam.den);
      const denP = addParametricPolynomials(
        multiplyParametricPolynomials(gParam.den, hParam.den),
        multiplyParametricPolynomials(gParam.num, hParam.num)
      );
      const closedLoopP = simplifyParametricRational(numP, denP);

      const ghParam = rationalToParametric(openLoopGH);
      const characteristicPoly = addParametricPolynomials(ghParam.den, ghParam.num);
      validateSystemOrder(characteristicPoly, 'El polinomio característico q(s)');
      validateOpenLoopAtGain(openLoopGH, characteristicPoly, input.gainK);

      const closedLoopPEvaluated = evaluateParametricRational(closedLoopP, input.gainK);
      const characteristicEqLatex = formatCharacteristicEqLatex(
        openLoopGH,
        characteristicPoly,
        formatOptions
      );

      return {
        openLoopGH,
        closedLoopP,
        closedLoopPEvaluated,
        perturbationPN: input.perturbationPN,
        characteristicPoly,
        characteristicEqLatex,
        availableModules: buildAvailableModules('G_and_H'),
      };
    }

    case 'GH_open_loop': {
      cleanFloat(input.gainK, 0);
      const openLoopGH = normalizeOpenLoopRational(input.GH);
      const ghParam = rationalToParametric(openLoopGH);
      const characteristicPoly = addParametricPolynomials(ghParam.den, ghParam.num);
      validateSystemOrder(characteristicPoly, 'El polinomio característico q(s)');
      validateOpenLoopAtGain(openLoopGH, characteristicPoly, input.gainK);

      const characteristicEqLatex = formatCharacteristicEqLatex(
        openLoopGH,
        characteristicPoly,
        formatOptions
      );

      return {
        openLoopGH,
        characteristicPoly,
        characteristicEqLatex,
        availableModules: buildAvailableModules('GH_open_loop'),
      };
    }

    case 'P_closed_loop': {
      cleanFloat(input.gainK, 0);
      const closedLoopP = simplifyParametricRational(input.P.num, input.P.den);
      if (parametricDegree(closedLoopP.num) > MAX_POLYNOMIAL_DEGREE) {
        throw new MathParserError(
          'DEGREE_EXCEEDED',
          `El numerador de P(s) excede el grado máximo permitido (${MAX_POLYNOMIAL_DEGREE}).`
        );
      }
      validateSystemOrder(closedLoopP.den, 'El denominador de P(s)');

      const closedLoopPEvaluated = evaluateParametricRational(closedLoopP, input.gainK);
      const characteristicPoly = closedLoopP.den;
      const characteristicEqLatex = formatCharacteristicEqLatex(
        undefined,
        characteristicPoly,
        formatOptions
      );

      return {
        closedLoopP,
        closedLoopPEvaluated,
        characteristicPoly,
        characteristicEqLatex,
        availableModules: buildAvailableModules('P_closed_loop'),
      };
    }

    case 'q_characteristic': {
      const characteristicPoly = normalizeParametricPolynomial(input.q);
      validateSystemOrder(characteristicPoly, 'El polinomio característico q(s)');
      if (input.gainK !== undefined) {
        evaluateParametricPolynomial(characteristicPoly, input.gainK);
      }
      const characteristicEqLatex = formatCharacteristicEqLatex(
        undefined,
        characteristicPoly,
        formatOptions
      );

      return {
        characteristicPoly,
        characteristicEqLatex,
        availableModules: buildAvailableModules('q_characteristic'),
      };
    }
  }
}
