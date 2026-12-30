import { DEFAULT_TOLERANCE } from '../types';
import type {
  CalculationStep,
  InputSignalType,
  NumericRationalFunction,
  PoleOrZero,
  ResidueTerm,
  ResiduesResult,
} from '../types';
import { cleanFloat, evaluatePolynomial } from '../polynomial/operations';
import { formatLatexNumber } from '../polynomial/latex';
import { AXIS_TOLERANCE, factorizeForResidues } from './factorization';
import type { ResiduesOptions } from './factorization';
import {
  computeComplexConjugateResidue,
  computeSimpleRealResidue,
  factorial,
  formatResidueTimeTermLatex,
} from './graphical';
import {
  computeComplexMultipleResidues,
  computeRealMultipleResidues,
} from './analyticMultiple';

export interface FinalValueTheoremResult {
  applicable: boolean;
  value?: number;
  warning?: string;
}

/**
 * Evalúa la aplicabilidad y el resultado del Teorema del Valor Final y(∞) = lim_{s->0} s·Y(s) (RF-11, CU-07 FA-01).
 * Emite alerta explícita y omite valor finito si existen polos en el semiplano derecho (SPD)
 * o sobre el eje imaginario distintos del polo simple 1/s aportado por el escalón.
 */
export function evaluateFinalValueTheorem(
  Y: NumericRationalFunction,
  poles: readonly PoleOrZero[],
  hasInputOriginPole: boolean
): FinalValueTheoremResult {
  let hasRhpPoles = false;
  let hasImagAxisPoles = false;

  for (const pole of poles) {
    const isAllowedStepOrigin =
      hasInputOriginPole &&
      pole.kind === 'input-pole' &&
      pole.multiplicity === 1 &&
      Math.abs(pole.value.re) <= AXIS_TOLERANCE &&
      Math.abs(pole.value.im) <= AXIS_TOLERANCE;

    if (pole.value.re > AXIS_TOLERANCE) {
      hasRhpPoles = true;
    } else if (Math.abs(pole.value.re) <= AXIS_TOLERANCE && !isAllowedStepOrigin) {
      hasImagAxisPoles = true;
    }
  }

  if (hasRhpPoles || hasImagAxisPoles) {
    let warning: string;
    if (hasRhpPoles && hasImagAxisPoles) {
      warning =
        'Teorema del Valor Final no aplicable: existen polos en el semiplano derecho (SPD) y sobre el eje imaginario.';
    } else if (hasRhpPoles) {
      warning =
        'Teorema del Valor Final no aplicable: existen polos en el semiplano derecho (SPD), por lo que el sistema es inestable.';
    } else {
      warning =
        'Teorema del Valor Final no aplicable: existen polos sobre el eje imaginario distintos del polo simple 1/s del escalón.';
    }
    return { applicable: false, warning };
  }

  if (hasInputOriginPole) {
    const denWithoutS = Y.den.slice(0, -1);
    const val = evaluatePolynomial(Y.num, 0) / evaluatePolynomial(denWithoutS, 0);
    return { applicable: true, value: cleanFloat(val) };
  }

  return { applicable: true, value: 0 };
}

/**
 * Construye la función determinista evaluateY(t) en doble precisión float64 (RNF-02, RF-11)
 * a partir de los términos de residuos calculados. Para t < 0 retorna 0 (sistema causal).
 */
export function buildTimeDomainEvaluator(terms: readonly ResidueTerm[]): (t: number) => number {
  return (t: number): number => {
    const time = cleanFloat(t, 0);
    if (time < 0) {
      return 0;
    }

    let acc = 0;
    for (const term of terms) {
      if (term.kind === 'constant') {
        continue;
      }
      if (term.kind === 'real-simple') {
        acc += term.magnitude * Math.exp(term.pole!.re * time);
        continue;
      }
      if (term.kind === 'real-multiple') {
        const power = term.multiplicity! - 1;
        acc +=
          term.magnitude *
          (Math.pow(time, power) / factorial(power)) *
          Math.exp(term.pole!.re * time);
        continue;
      }
      const power = term.multiplicity! - 1;
      const tFactor = power === 0 ? 1 : Math.pow(time, power) / factorial(power);
      const phaseRad = (term.phaseDeg! * Math.PI) / 180;
      acc +=
        term.magnitude *
        tFactor *
        Math.exp(term.pole!.re * time) *
        Math.sin(term.pole!.im * time + phaseRad);
    }

    return acc;
  };
}

/**
 * Ensambla la expresión LaTeX completa y(t) = ... aplicando la tabla TIL de cátedra (RF-11).
 */
export function formatTotalYOfTLatex(
  terms: readonly ResidueTerm[],
  decimals: 2 | 3 = 3
): string {
  const parts: Array<{ sign: '+' | '-'; body: string }> = [];

  for (const term of terms) {
    if (Math.abs(term.magnitude) <= DEFAULT_TOLERANCE) {
      continue;
    }
    const formatted = formatResidueTimeTermLatex(term, decimals);
    parts.push({ sign: formatted.sign, body: formatted.body });
  }

  if (parts.length === 0) {
    return 'y(t) = 0';
  }

  const expr = parts
    .map((part, idx) => {
      if (idx === 0) {
        return part.sign === '-' ? `-${part.body}` : part.body;
      }
      return part.sign === '-' ? ` - ${part.body}` : ` + ${part.body}`;
    })
    .join('');

  return `y(t) = ${expr}`;
}

/**
 * Orquestador completo del módulo `residuos-til-motor` (RF-09, RF-10, RF-11, CT-02, CT-03, CT-11):
 * factoriza Y(s) = P(s)R(s), completa cuadrados, calcula residuos (gráficos para polos reales simples
 * y complejos conjugados, analíticos A_{ir} para polos múltiples), construye la TIL y(t),
 * verifica el Teorema del Valor Final y entrega el desarrollo pedagógico paso a paso.
 */
export function computeResiduesAndTil(
  P: NumericRationalFunction,
  inputSignal: InputSignalType = 'step',
  options: ResiduesOptions = {}
): ResiduesResult {
  const decimals = options.decimals ?? 3;
  const factorized = factorizeForResidues(P, inputSignal, options);

  if (factorized.isZeroOutput) {
    const zeroSteps: CalculationStep[] = [
      ...factorized.steps,
      {
        id: 'residues-step-til',
        index: 1,
        title: 'Transformada Inversa de Laplace (TIL) y Teorema del Valor Final',
        summary: 'La salida temporal es idénticamente nula y(t) = 0 con valor final y(∞) = 0.',
        latexBlocks: ['y(t) = 0', 'y(\\infty) = \\lim_{s \\to 0} s Y(s) = 0'],
        helpTopicId: 'respuesta-transitoria-estacionaria',
      },
    ];
    return {
      Y: factorized.Y,
      completedSquaresLatex: [],
      poles: [],
      zeros: [],
      terms: [],
      finalValueTheorem: { applicable: true, value: 0 },
      yOfTLatex: 'y(t) = 0',
      evaluateY: buildTimeDomainEvaluator([]),
      steps: zeroSteps,
    };
  }

  const terms: ResidueTerm[] = [];
  const residueLatexBlocks: string[] = [];
  let hasMultipleMethod = false;
  let hasComplexMethod = false;

  if (factorized.constantTerm !== 0) {
    const formattedConst = formatResidueTimeTermLatex(
      { kind: 'constant', magnitude: factorized.constantTerm },
      decimals
    );
    terms.push({
      kind: 'constant',
      magnitude: factorized.constantTerm,
      timeDomainLatex: formattedConst.full,
    });
    residueLatexBlocks.push(`b = ${formatLatexNumber(factorized.constantTerm, decimals)}`);
  }

  for (const pole of factorized.poles) {
    const isReal = Math.abs(pole.value.im) <= AXIS_TOLERANCE;
    if (isReal) {
      if (pole.multiplicity === 1) {
        const detail = computeSimpleRealResidue(
          pole,
          factorized.poles,
          factorized.zeros,
          factorized.effectiveGainK,
          options
        );
        terms.push(detail.term);
        residueLatexBlocks.push(detail.formulaLatex);
      } else {
        hasMultipleMethod = true;
        const detail = computeRealMultipleResidues(factorized.Y, pole, options);
        for (const entry of detail.entries) {
          terms.push(entry.term);
          residueLatexBlocks.push(entry.formulaLatex);
        }
      }
      continue;
    }

    if (pole.value.im > AXIS_TOLERANCE) {
      hasComplexMethod = true;
      if (pole.multiplicity === 1) {
        const detail = computeComplexConjugateResidue(
          pole,
          factorized.poles,
          factorized.zeros,
          factorized.effectiveGainK,
          options
        );
        terms.push(detail.term);
        residueLatexBlocks.push(detail.formulaLatex, detail.phaseFormulaLatex);
      } else {
        hasMultipleMethod = true;
        const detail = computeComplexMultipleResidues(factorized.Y, pole, options);
        for (const entry of detail.entries) {
          terms.push(entry.term);
          residueLatexBlocks.push(entry.formulaLatex);
        }
      }
    }
  }

  const finalValueTheorem = evaluateFinalValueTheorem(
    factorized.Y,
    factorized.poles,
    factorized.hasInputOriginPole
  );
  const yOfTLatex = formatTotalYOfTLatex(terms, decimals);
  const evaluateY = buildTimeDomainEvaluator(terms);

  const residueHelpTopicId = hasMultipleMethod
    ? 'residuos-multiples'
    : hasComplexMethod
      ? 'residuos-complejos'
      : 'residuos-simples';

  const tilLatexBlocks = [yOfTLatex];
  if (finalValueTheorem.applicable) {
    tilLatexBlocks.push(
      `y(\\infty) = \\lim_{s \\to 0} s Y(s) = ${formatLatexNumber(finalValueTheorem.value!, decimals)}`
    );
  }

  const steps: CalculationStep[] = [
    ...factorized.steps,
    {
      id: 'residues-step-residues',
      index: 2,
      title: 'Cálculo de residuos',
      summary: hasMultipleMethod
        ? 'Se calculan los residuos por método gráfico en polos simples y método analítico de derivación A_{ir} en polos múltiples.'
        : hasComplexMethod
          ? 'Se calculan los residuos por método gráfico de vectores de distancia y fase φ (excluyendo s₁ y s₂ en polos complejos).'
          : 'Se calculan los residuos de polos reales simples por el método gráfico de distancias con signo (−1)^r.',
      latexBlocks: residueLatexBlocks,
      helpTopicId: residueHelpTopicId,
    },
    {
      id: 'residues-step-til',
      index: 3,
      title: 'Transformada Inversa de Laplace (TIL) y Teorema del Valor Final',
      summary: finalValueTheorem.applicable
        ? 'Se aplica la tabla TIL de cátedra para construir y(t) y se confirma el régimen permanente mediante el Teorema del Valor Final.'
        : finalValueTheorem.warning!,
      latexBlocks: tilLatexBlocks,
      helpTopicId: 'respuesta-transitoria-estacionaria',
      alertIds: finalValueTheorem.applicable ? undefined : ['tvf-not-applicable'],
    },
  ];

  return {
    Y: factorized.Y,
    completedSquaresLatex: factorized.completedSquaresLatex,
    poles: factorized.poles,
    zeros: factorized.zeros,
    terms,
    finalValueTheorem,
    yOfTLatex,
    evaluateY,
    steps,
  };
}
