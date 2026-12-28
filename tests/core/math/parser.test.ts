import { describe, expect, it } from 'vitest';
import { tokenizeAlgebraic } from '../../../src/core/math/parser/tokenizer';
import { parseAlgebraicExpression } from '../../../src/core/math/parser/parser';
import {
  parseCharacteristicPolynomial,
  parseOpenLoopRational,
  parseParametricRational,
} from '../../../src/core/math/parser/toRational';
import { MathParserError } from '../../../src/core/math/types';
import { linear } from '../../../src/core/math/polynomial/parametric';

import typesSource from '../../../src/core/math/types.ts?raw';
import operationsSource from '../../../src/core/math/polynomial/operations.ts?raw';
import parametricSource from '../../../src/core/math/polynomial/parametric.ts?raw';
import latexSource from '../../../src/core/math/polynomial/latex.ts?raw';
import tokenizerSource from '../../../src/core/math/parser/tokenizer.ts?raw';
import parserSource from '../../../src/core/math/parser/parser.ts?raw';
import toRationalSource from '../../../src/core/math/parser/toRational.ts?raw';
import radiographySource from '../../../src/core/math/radiography.ts?raw';

describe('Parser seguro — Casos positivos del catálogo (TC-02-02, RF-31, RF-02)', () => {
  it('TC-02-02: parsea constantes de grado 0, expresiones factorizadas, paramétricas y ecuaciones q(s)=0', () => {
    // Constantes de grado 0 (H = 1, H = 1/3, H2 = 0,1)
    expect(parseOpenLoopRational('1')).toEqual({
      num: [1],
      den: [1],
      hasSymbolicK: false,
      kMultiplier: 1,
    });
    expect(parseOpenLoopRational('1/3')).toEqual({
      num: [1],
      den: [3],
      hasSymbolicK: false,
      kMultiplier: 1,
    });
    expect(parseOpenLoopRational('0,1')).toEqual({
      num: [0.1],
      den: [1],
      hasSymbolicK: false,
      kMultiplier: 1,
    });
    expect(parseOpenLoopRational('s + 0,1')).toEqual({
      num: [1, 0.1],
      den: [1],
      hasSymbolicK: false,
      kMultiplier: 1,
    });

    // Expresiones factorizadas del catálogo
    const tp3Ej5 = parseParametricRational('15(s+2)/((s+3)(s+10))');
    expect(tp3Ej5.num).toEqual([linear(15), linear(30)]);
    expect(tp3Ej5.den).toEqual([linear(1), linear(13), linear(30)]);
    expect(tp3Ej5.hasSymbolicK).toBe(false);

    const tp3Ej9 = parseParametricRational('10(s+2)/((s+4)(s^2+2s+5))');
    expect(tp3Ej9.num).toEqual([linear(10), linear(20)]);
    expect(tp3Ej9.den).toEqual([linear(1), linear(6), linear(13), linear(20)]);

    const tp4Ej5 = parseParametricRational('9/(s+3)^2');
    expect(tp4Ej5.num).toEqual([linear(9)]);
    expect(tp4Ej5.den).toEqual([linear(1), linear(6), linear(9)]);

    const tp4Ej5K = parseParametricRational('K/(s+3)^2');
    expect(tp4Ej5K.num).toEqual([linear(0, 1)]);
    expect(tp4Ej5K.den).toEqual([linear(1), linear(6), linear(9)]);
    expect(tp4Ej5K.hasSymbolicK).toBe(true);

    // Lazo abierto paramétrico (TP8-Ej2, TP7-Ej1b, TP5-Ej7)
    expect(parseOpenLoopRational('3K/(s^2+8s+2)')).toEqual({
      num: [1],
      den: [1, 8, 2],
      hasSymbolicK: true,
      kMultiplier: 3,
    });
    expect(parseOpenLoopRational('K/(s(s+4))')).toEqual({
      num: [1],
      den: [1, 4, 0],
      hasSymbolicK: true,
      kMultiplier: 1,
    });
    expect(parseOpenLoopRational('k/(S^2+8S+10)')).toEqual({
      num: [1],
      den: [1, 8, 10],
      hasSymbolicK: true,
      kMultiplier: 1,
    });

    // Lazo cerrado afín en K (CT-01)
    const ct01 = parseParametricRational('K/((1+K)s + 1 + 0,1K)');
    expect(ct01.num).toEqual([linear(0, 1)]);
    expect(ct01.den).toEqual([linear(1, 1), linear(1, 0.1)]);

    // Ecuaciones características q(s) = 0 (TP6-Ej2a, Ej4, Ej6, Ej8a, Ej8c)
    expect(parseCharacteristicPolynomial('s^3+6s^2+12s+K=0')).toEqual([
      linear(1),
      linear(6),
      linear(12),
      linear(0, 1),
    ]);
    expect(parseCharacteristicPolynomial('5s^3+4s^2+5s+1=0')).toEqual([
      linear(5),
      linear(4),
      linear(5),
      linear(1),
    ]);
    expect(parseCharacteristicPolynomial('3s^4+s^3+5s^2+12s+1+15K=0')).toEqual([
      linear(3),
      linear(1),
      linear(5),
      linear(12),
      linear(1, 15),
    ]);
    expect(parseCharacteristicPolynomial('s^6+s^5+3s^4+2s^3+3s^2+s+1=0')).toEqual([
      linear(1),
      linear(1),
      linear(3),
      linear(2),
      linear(3),
      linear(1),
      linear(1),
    ]);
    // También sin "= 0" y con término en miembro derecho o fracción escalar
    expect(parseCharacteristicPolynomial('s^3 + 6s^2 + 12s = -K')).toEqual([
      linear(1),
      linear(6),
      linear(12),
      linear(0, 1),
    ]);
    expect(parseCharacteristicPolynomial('1/2 * s^2 + 3s + 1')).toEqual([
      linear(0.5),
      linear(3),
      linear(1),
    ]);
  });

  it('respeta precedencia matemática, signos unarios y multiplicación implícita', () => {
    // -s^2 = -(s^2), distinto de (-s)^2
    expect(parseCharacteristicPolynomial('-s^2 + 2s + 1')).toEqual([
      linear(-1),
      linear(2),
      linear(1),
    ]);
    expect(parseCharacteristicPolynomial('(-s)^2 + 1')).toEqual([
      linear(1),
      linear(0),
      linear(1),
    ]);
    expect(parseCharacteristicPolynomial('+s^2 + (s+1)2 + s^2 * 0')).toEqual([
      linear(1),
      linear(2),
      linear(2),
    ]);
    expect(parseOpenLoopRational('\t2 * (s + 1) / (s^2 + 2s + 5)\t')).toEqual({
      num: [2, 2],
      den: [1, 2, 5],
      hasSymbolicK: false,
      kMultiplier: 1,
    });
    expect(parseOpenLoopRational('0/(s+1)')).toEqual({
      num: [0],
      den: [1],
      hasSymbolicK: false,
      kMultiplier: 1,
    });
    // Decimal sin cero inicial (.5) y multiplicación implícita con espacio (K s)
    expect(parseOpenLoopRational('.5 * K s / (s + 1)')).toEqual({
      num: [1, 0],
      den: [1, 1],
      hasSymbolicK: true,
      kMultiplier: 0.5,
    });
  });
});

describe('Parser seguro — Seguridad y lista blanca léxica (TC-02-03, SEC-01, RNF-05)', () => {
  const maliciousPayloads = [
    'alert(1)',
    'process.exit()',
    'window',
    'globalThis',
    '__proto__',
    'constructor',
    'prototype',
    'eval(1)',
    'Function("return 1")',
    '1;2',
    '<script>',
    '{s+1}',
    '[s+1]',
    's\n+1',
    's$1',
    'sin(s)',
    'Ks+1',
  ];

  it.each(maliciousPayloads)(
    'TC-02-03: rechaza payload malicioso o fuera de lista blanca "%s" en el tokenizador',
    (payload) => {
      expect(() => tokenizeAlgebraic(payload)).toThrowError(MathParserError);
      expect(() => parseOpenLoopRational(payload)).toThrowError(MathParserError);
    }
  );

  it('TC-02-03b: ningún archivo de src/core/math/ utiliza eval ni Function (SEC-01)', () => {
    const allSources = [
      typesSource,
      operationsSource,
      parametricSource,
      latexSource,
      tokenizerSource,
      parserSource,
      toRationalSource,
      radiographySource,
    ];
    for (const source of allSources) {
      expect(source).not.toMatch(/\beval\s*\(/);
      expect(source).not.toMatch(/\bnew\s+Function\b/);
      expect(source).not.toMatch(/\bFunction\s*\(/);
    }
  });
});

describe('Parser seguro — Límites duros y casos negativos de dominio (TC-02-04, SEC-04, RF-31)', () => {
  it('TC-02-04: rechaza orden n=0, n=9, longitud > 256, profundidad > 16, división por cero y exponente no entero', () => {
    // Orden n = 0 en q(s) o cuando minOrder = 1
    expect(() => parseCharacteristicPolynomial('5')).toThrowError(/orden|grado mínimo/i);
    expect(() => parseCharacteristicPolynomial('5 = 0')).toThrowError(/orden|grado mínimo/i);
    expect(() => parseCharacteristicPolynomial('s^2 - s^2 = 0')).toThrowError(
      /orden|grado mínimo/i
    );
    expect(() => parseParametricRational('5', { minOrder: 1 })).toThrowError(
      /orden|grado mínimo/i
    );
    expect(() => parseOpenLoopRational('5', { minOrder: 1 })).toThrowError(
      /orden|grado mínimo/i
    );

    // Orden n = 9 (> 8)
    expect(() => parseCharacteristicPolynomial('s^9 + 1')).toThrowError(/grado máximo/i);
    expect(() => parseOpenLoopRational('1/(s+1)^9')).toThrowError(/grado máximo/i);
    expect(() => parseOpenLoopRational('1/((s^5+1)(s^4+1))')).toThrowError(/grado máximo/i);
    expect(() => parseParametricRational('(s^9+1)/(s+1)')).toThrowError(/grado máximo/i);

    // Longitud > 256 (257 caracteres) vs 256 caracteres permitidos
    const expr257 = 's' + '+1'.repeat(128);
    expect(expr257.length).toBe(257);
    expect(() => tokenizeAlgebraic(expr257)).toThrowError(/256/);

    const expr256 = 's' + ' '.repeat(253) + '+1';
    expect(expr256.length).toBe(256);
    expect(parseCharacteristicPolynomial(expr256)).toEqual([linear(1), linear(1)]);

    // Profundidad de paréntesis > 16 (17 anidados) vs 16 permitidos
    const depth17 = '('.repeat(17) + 's' + ')'.repeat(17);
    expect(() => tokenizeAlgebraic(depth17)).toThrowError(/profundidad|16/i);

    const depth16 = '('.repeat(16) + 's' + ')'.repeat(16);
    expect(parseCharacteristicPolynomial(depth16)).toEqual([linear(1), linear(0)]);

    // División por cero
    expect(() => parseOpenLoopRational('1/(s-s)')).toThrowError(/división por cero/i);
    expect(() => parseParametricRational('K/0')).toThrowError(/división por cero/i);

    // Exponentes inválidos: no entero, negativo, simbólico, desbordamiento
    expect(() => parseCharacteristicPolynomial('s^1.5 + 1')).toThrowError(/exponente/i);
    expect(() => parseCharacteristicPolynomial('s^-1 + 1')).toThrowError(/exponente/i);
    expect(() => parseCharacteristicPolynomial('s^s + 1')).toThrowError(/exponente/i);
    expect(() => parseCharacteristicPolynomial('s^K + 1')).toThrowError(/exponente/i);
    expect(() => parseParametricRational('2^500 / (s + 1)')).toThrowError(/exponente|finito/i);
    // Exponente fraccionario racional (1/2) en denominador no entero
    expect(() => parseCharacteristicPolynomial('s^(1/2) + 1')).toThrowError(/exponente/i);
    // Exponente racional que simplifica a entero (4/2 = 2) funciona
    expect(parseCharacteristicPolynomial('s^(4/2) + 1')).toEqual([
      linear(1),
      linear(0),
      linear(1),
    ]);
  });

  it('rechaza errores de sintaxis, números mal formados, K no lineal y restricciones de contexto racional', () => {
    // Expresión vacía o solo espacios
    expect(() => tokenizeAlgebraic('')).toThrowError(/vacía/i);
    expect(() => tokenizeAlgebraic('   \t  ')).toThrowError(/vacía/i);

    // Números inválidos
    expect(() => tokenizeAlgebraic('1.2.3')).toThrowError(/número/i);
    expect(() => tokenizeAlgebraic('1,2,3')).toThrowError(/número/i);
    expect(() => tokenizeAlgebraic('.')).toThrowError(/número/i);
    expect(() => tokenizeAlgebraic(',')).toThrowError(/número/i);

    // Paréntesis desbalanceados
    expect(() => tokenizeAlgebraic('(s + 1')).toThrowError(/paréntesis/i);
    expect(() => tokenizeAlgebraic('s + 1)')).toThrowError(/paréntesis/i);

    // Sintaxis inválida
    expect(() => parseAlgebraicExpression('s^^2')).toThrowError(/sintaxis|inesperado/i);
    expect(() => parseAlgebraicExpression('2 3')).toThrowError(/sintaxis|inesperado/i);
    expect(() => parseAlgebraicExpression('s 2')).toThrowError(/sintaxis|inesperado/i);
    expect(() => parseAlgebraicExpression('(s+1) +')).toThrowError(/sintaxis|inesperado/i);
    expect(() => parseAlgebraicExpression('()')).toThrowError(/sintaxis|inesperado/i);
    expect(() =>
      parseAlgebraicExpression('s^2 = 1 = 0', { allowEquals: true })
    ).toThrowError(/sintaxis|inesperado/i);
    expect(() =>
      parseAlgebraicExpression('(s = 0)', { allowEquals: true })
    ).toThrowError(/sintaxis|inesperado/i);
    expect(() =>
      parseAlgebraicExpression('= 0', { allowEquals: true })
    ).toThrowError(/sintaxis|inesperado/i);

    // Restricciones algebraicas
    expect(() => parseParametricRational('K*K/(s+1)')).toThrowError(/no lineales en K/i);
    expect(() => parseOpenLoopRational('1/(s+K)')).toThrowError(/denominador/i);
    expect(() => parseOpenLoopRational('(s+K)/(s+1)')).toThrowError(/factor multiplicativo/i);
    expect(() => parseCharacteristicPolynomial('1/(s+1) = 0')).toThrowError(/denominador/i);
    expect(() => parseCharacteristicPolynomial('(s+1)/K = 0')).toThrowError(/denominador/i);
  });
});

describe('Parser seguro — Gramática contextual cerrada (TC-02-05, SEC-01, AUD-05)', () => {
  it('TC-02-05a: rechaza "=" fuera de modo q_characteristic y lo acepta en q_characteristic', () => {
    expect(() => tokenizeAlgebraic('s^2+2s+1=0')).toThrowError(MathParserError);
    expect(() => parseOpenLoopRational('s^2+2s+1=0')).toThrowError(MathParserError);
    expect(() => parseParametricRational('s^2+2s+1=0')).toThrowError(MathParserError);

    expect(parseCharacteristicPolynomial('s^2+2s+1=0')).toEqual([
      linear(1),
      linear(2),
      linear(1),
    ]);
  });

  it('TC-02-05b: rechaza a, K1, K2 en modo estándar y los acepta únicamente con allowExtraParams', () => {
    for (const expr of ['a/(s+4)', 'K1*s + 1', 'K2/(s+1)', 'A/(s+4)', 'k1/(s+1)', 'k2/(s+1)']) {
      expect(() => tokenizeAlgebraic(expr)).toThrowError(MathParserError);
      expect(() => parseOpenLoopRational(expr)).toThrowError(MathParserError);
    }

    // Con allowExtraParams: true el tokenizador y AST los aceptan
    const ast = parseAlgebraicExpression('a/(s+4) + K1 + K2', { allowExtraParams: true });
    expect(ast.type).toBe('binary');

    // Sin valor asignado en extraParams, toRational informa UNBOUND_PARAMETER
    expect(() =>
      parseOpenLoopRational('a/(s+4)', { allowExtraParams: true })
    ).toThrowError(/valor numérico/i);
    expect(() =>
      parseOpenLoopRational('a/(s+4)', {
        allowExtraParams: true,
        extraParams: { a: Number.NaN },
      })
    ).toThrowError(/valor numérico/i);

    // Con extraParams { a: 5 } (TP6-Ej10 estación de soldadura)
    const welding = parseOpenLoopRational('a/(s+4) * K/(s^2+s+5)', {
      allowExtraParams: true,
      extraParams: { a: 5 },
    });
    expect(welding).toEqual({
      num: [1],
      den: [1, 5, 9, 20],
      hasSymbolicK: true,
      kMultiplier: 5,
    });

    // Con K1 y K2 en diseño inverso
    const withK1K2 = parseCharacteristicPolynomial('s^2 + K1*s + K2 = 0', {
      allowExtraParams: true,
      extraParams: { K1: 4, K2: 10 },
    });
    expect(withK1K2).toEqual([linear(1), linear(4), linear(10)]);

    // Identificadores no listados siguen rechazándose aun con allowExtraParams: true
    expect(() => tokenizeAlgebraic('K3/(s+1)', { allowExtraParams: true })).toThrowError(
      MathParserError
    );
    expect(() => tokenizeAlgebraic('b/(s+1)', { allowExtraParams: true })).toThrowError(
      MathParserError
    );
  });
});
