import {
  MAX_EXPRESSION_LENGTH,
  MAX_PAREN_DEPTH,
  MathParserError,
} from '../types';
import type { ExtraParamName, ParserContextOptions } from '../types';

export type TokenType =
  | 'number'
  | 'var_s'
  | 'gain_k'
  | 'param'
  | 'plus'
  | 'minus'
  | 'star'
  | 'slash'
  | 'caret'
  | 'lparen'
  | 'rparen'
  | 'equals'
  | 'eof';

export interface Token {
  type: TokenType;
  raw: string;
  position: number;
  numericValue?: number;
  paramName?: ExtraParamName;
}

const OPERATOR_TOKENS: Readonly<Record<string, TokenType>> = {
  '+': 'plus',
  '-': 'minus',
  '*': 'star',
  '/': 'slash',
  '^': 'caret',
};

function isDigit(ch: string): boolean {
  return ch >= '0' && ch <= '9';
}

function isIdentStart(ch: string): boolean {
  return (ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z') || ch === '_';
}

function isIdentPart(ch: string): boolean {
  return isIdentStart(ch) || isDigit(ch);
}

/**
 * Analizador léxico con lista blanca cerrada conforme a docs/diseno/seguridad-y-amenazas.md
 * (SEC-01, SEC-04, RNF-05). Rechaza cualquier símbolo o identificador fuera de lista blanca
 * antes del análisis sintáctico y aplica cotas duras de longitud y profundidad.
 */
export function tokenizeAlgebraic(
  input: string,
  options: ParserContextOptions = {}
): Token[] {
  if (input.length > MAX_EXPRESSION_LENGTH) {
    throw new MathParserError(
      'MAX_LENGTH_EXCEEDED',
      `La expresión supera la longitud máxima permitida (${MAX_EXPRESSION_LENGTH} caracteres).`,
      { position: MAX_EXPRESSION_LENGTH }
    );
  }

  const tokens: Token[] = [];
  let index = 0;
  let parenDepth = 0;

  while (index < input.length) {
    const ch = input[index]!;

    if (ch === ' ' || ch === '\t') {
      index += 1;
      continue;
    }

    const opType = OPERATOR_TOKENS[ch];
    if (opType !== undefined) {
      tokens.push({ type: opType, raw: ch, position: index });
      index += 1;
      continue;
    }

    if (ch === '(') {
      parenDepth += 1;
      if (parenDepth > MAX_PAREN_DEPTH) {
        throw new MathParserError(
          'MAX_DEPTH_EXCEEDED',
          `La expresión excede la profundidad máxima de paréntesis (${MAX_PAREN_DEPTH}).`,
          { position: index, token: ch }
        );
      }
      tokens.push({ type: 'lparen', raw: ch, position: index });
      index += 1;
      continue;
    }

    if (ch === ')') {
      parenDepth -= 1;
      if (parenDepth < 0) {
        throw new MathParserError(
          'UNBALANCED_PARENTHESES',
          `Paréntesis de cierre inesperado en la posición ${index}.`,
          { position: index, token: ch }
        );
      }
      tokens.push({ type: 'rparen', raw: ch, position: index });
      index += 1;
      continue;
    }

    if (ch === '=') {
      if (!options.allowEquals) {
        throw new MathParserError(
          'DISALLOWED_EQUALS',
          'El símbolo "=" solo está permitido en el modo de ecuación característica q(s) = 0.',
          { position: index, token: ch }
        );
      }
      tokens.push({ type: 'equals', raw: ch, position: index });
      index += 1;
      continue;
    }

    if (isDigit(ch) || ch === '.' || ch === ',') {
      const start = index;
      let separators = 0;
      let digits = 0;

      while (index < input.length) {
        const current = input[index]!;
        if (isDigit(current)) {
          digits += 1;
          index += 1;
        } else if (current === '.' || current === ',') {
          separators += 1;
          index += 1;
        } else {
          break;
        }
      }

      const raw = input.slice(start, index);
      if (separators > 1 || digits === 0) {
        throw new MathParserError(
          'INVALID_NUMBER',
          `Número mal formado "${raw}" en la posición ${start}.`,
          { position: start, token: raw }
        );
      }

      const numericValue = Number(raw.replace(',', '.'));
      tokens.push({
        type: 'number',
        raw,
        position: start,
        numericValue,
      });
      continue;
    }

    if (isIdentStart(ch)) {
      const start = index;
      while (index < input.length && isIdentPart(input[index]!)) {
        index += 1;
      }

      const raw = input.slice(start, index);
      const lower = raw.toLowerCase();

      if (lower === 's') {
        tokens.push({ type: 'var_s', raw, position: start });
        continue;
      }

      if (lower === 'k') {
        tokens.push({ type: 'gain_k', raw, position: start });
        continue;
      }

      if (lower === 'a' || lower === 'k1' || lower === 'k2') {
        if (!options.allowExtraParams) {
          throw new MathParserError(
            'DISALLOWED_EXTRA_PARAM',
            `El parámetro "${raw}" solo está permitido en contextos de bloques o diseño inverso.`,
            { position: start, token: raw }
          );
        }
        const paramName: ExtraParamName = lower === 'a' ? 'a' : lower === 'k1' ? 'K1' : 'K2';
        tokens.push({
          type: 'param',
          raw,
          position: start,
          paramName,
        });
        continue;
      }

      throw new MathParserError(
        'INVALID_IDENTIFIER',
        `Identificador no permitido "${raw}" en la posición ${start}.`,
        { position: start, token: raw }
      );
    }

    throw new MathParserError(
      'INVALID_CHARACTER',
      `Carácter no permitido "${ch}" en la posición ${index}.`,
      { position: index, token: ch }
    );
  }

  if (tokens.length === 0) {
    throw new MathParserError('EMPTY_EXPRESSION', 'La expresión matemática está vacía.');
  }

  if (parenDepth !== 0) {
    throw new MathParserError(
      'UNBALANCED_PARENTHESES',
      'Faltan paréntesis de cierre en la expresión.'
    );
  }

  tokens.push({ type: 'eof', raw: '', position: input.length });
  return tokens;
}
