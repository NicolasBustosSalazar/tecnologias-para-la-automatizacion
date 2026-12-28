import { MathParserError } from '../types';
import type { ExtraParamName, ParserContextOptions } from '../types';
import { tokenizeAlgebraic } from './tokenizer';
import type { Token, TokenType } from './tokenizer';

export type ExprNode =
  | { type: 'number'; value: number }
  | { type: 'var_s' }
  | { type: 'gain_k' }
  | { type: 'param'; name: ExtraParamName }
  | { type: 'unary'; operator: '+' | '-'; operand: ExprNode }
  | { type: 'binary'; operator: '+' | '-' | '*' | '/' | '^'; left: ExprNode; right: ExprNode }
  | { type: 'equation'; left: ExprNode; right: ExprNode };

function canStartImplicitMultiplication(prevType: TokenType, nextType: TokenType): boolean {
  if (
    nextType === 'lparen' ||
    nextType === 'var_s' ||
    nextType === 'gain_k' ||
    nextType === 'param'
  ) {
    return true;
  }
  return prevType === 'rparen' && nextType === 'number';
}

/**
 * Analizador sintáctico por descenso recursivo que construye un AST tipado
 * mediante análisis determinista seguro sin evaluación dinámica (RNF-05, SEC-01, SEC-04).
 */
export function parseAlgebraicExpression(
  input: string,
  options: ParserContextOptions = {}
): ExprNode {
  const tokens = tokenizeAlgebraic(input, options);
  let pos = 0;

  const peek = (): Token => tokens[pos]!;
  const prev = (): Token => tokens[pos - 1]!;
  const advance = (): Token => {
    const token = tokens[pos]!;
    pos += 1;
    return token;
  };

  const expectEof = (): void => {
    const tok = peek();
    if (tok.type !== 'eof') {
      throw new MathParserError(
        'SYNTAX_ERROR',
        `Error de sintaxis: token inesperado "${tok.raw}" en la posición ${tok.position}.`,
        { position: tok.position, token: tok.raw }
      );
    }
  };

  const parsePrimary = (): ExprNode => {
    const tok = peek();
    switch (tok.type) {
      case 'number':
        advance();
        return { type: 'number', value: tok.numericValue! };
      case 'var_s':
        advance();
        return { type: 'var_s' };
      case 'gain_k':
        advance();
        return { type: 'gain_k' };
      case 'param':
        advance();
        return { type: 'param', name: tok.paramName! };
      case 'lparen': {
        advance();
        const inner = parseAdditive();
        const closing = peek();
        if (closing.type !== 'rparen') {
          throw new MathParserError(
            'SYNTAX_ERROR',
            `Error de sintaxis: se esperaba ")" y se encontró "${closing.raw}" en la posición ${closing.position}.`,
            { position: closing.position, token: closing.raw }
          );
        }
        advance();
        return inner;
      }
      default:
        throw new MathParserError(
          'SYNTAX_ERROR',
          `Error de sintaxis: token inesperado "${tok.raw || 'fin de expresión'}" en la posición ${tok.position}.`,
          { position: tok.position, token: tok.raw }
        );
    }
  };

  const parsePower = (): ExprNode => {
    const base = parsePrimary();
    if (peek().type === 'caret') {
      advance();
      const exponent = parseUnary();
      return { type: 'binary', operator: '^', left: base, right: exponent };
    }
    return base;
  };

  const parseUnary = (): ExprNode => {
    const tok = peek();
    if (tok.type === 'plus' || tok.type === 'minus') {
      advance();
      const operator = tok.type === 'plus' ? '+' : '-';
      return { type: 'unary', operator, operand: parseUnary() };
    }
    return parsePower();
  };

  const parseMultiplicative = (): ExprNode => {
    let left = parseUnary();
    while (true) {
      const nextType = peek().type;
      if (nextType === 'star' || nextType === 'slash') {
        advance();
        const operator = nextType === 'star' ? '*' : '/';
        const right = parseUnary();
        left = { type: 'binary', operator, left, right };
      } else if (canStartImplicitMultiplication(prev().type, nextType)) {
        const right = parsePower();
        left = { type: 'binary', operator: '*', left, right };
      } else {
        break;
      }
    }
    return left;
  };

  const parseAdditive = (): ExprNode => {
    let left = parseMultiplicative();
    while (peek().type === 'plus' || peek().type === 'minus') {
      const operator = advance().type === 'plus' ? '+' : '-';
      const right = parseMultiplicative();
      left = { type: 'binary', operator, left, right };
    }
    return left;
  };

  const left = parseAdditive();
  if (peek().type === 'equals') {
    advance();
    const right = parseAdditive();
    expectEof();
    return { type: 'equation', left, right };
  }
  expectEof();
  return left;
}
