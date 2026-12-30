import {
  DEFAULT_TOLERANCE,
  MAX_EXPRESSION_LENGTH,
  MAX_PAREN_DEPTH,
  MAX_POLYNOMIAL_DEGREE,
  MathParserError,
} from '../types';
import type { RealPolynomial } from '../types';
import {
  cleanFloat,
  normalizePolynomial,
  polynomialDegree,
  scalePolynomial,
} from '../polynomial/operations';

export type EdoSignal = 'y' | 'r';

export type EdoTokenType =
  | 'number'
  | 'signal_deriv'
  | 'deriv_op'
  | 'plus'
  | 'minus'
  | 'star'
  | 'lparen'
  | 'rparen'
  | 'equals'
  | 'eof';

export interface EdoToken {
  type: EdoTokenType;
  raw: string;
  position: number;
  numericValue?: number;
  signal?: EdoSignal;
  order?: number;
}

export interface EdoParseOptions {
  /** Orden diferencial mínimo requerido para y(t) (por defecto 1 según RF-08) */
  minOrder?: number;
  /** Orden diferencial máximo permitido (por defecto 8 según SRS Sec. 1.4 y SEC-04) */
  maxOrder?: number;
}

export interface ParsedLinearEdo {
  /** Polinomio A(s) en A(s)Y(s) = B(s)R(s) con coeficiente principal positivo */
  yPoly: RealPolynomial;
  /** Polinomio B(s) en A(s)Y(s) = B(s)R(s) con el mismo signo normalizado */
  rPoly: RealPolynomial;
  /** Términos originales por miembro (orden derivada -> coeficiente) para trazabilidad LaTeX */
  lhsY: ReadonlyMap<number, number>;
  lhsR: ReadonlyMap<number, number>;
  rhsY: ReadonlyMap<number, number>;
  rhsR: ReadonlyMap<number, number>;
  maxOrderY: number;
  maxOrderR: number;
}

interface LinearEdoForm {
  constant: number;
  y: Map<number, number>;
  r: Map<number, number>;
}

const LEIBNIZ_ORDER_1_RE = /^d\s*([yr])?\s*\/\s*dt(?![a-zA-Z0-9_^])/i;
const LEIBNIZ_ORDER_N_RE = /^d\^(\d+)\s*([yr])?\s*\/\s*dt(?:\^(\d+))?(?![a-zA-Z0-9_])/i;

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
 * Analizador léxico del Contexto 2 (Ecuaciones Diferenciales Lineales) conforme a
 * docs/diseno/seguridad-y-amenazas.md (SEC-01, SEC-04, RNF-05).
 *
 * Lista blanca cerrada: dígitos, `.`, `,`, espacios, `+`, `-`, `*`, `(`, `)`, `=`,
 * señales `y`/`r` con derivadas primas (`y'`.. orden 8) y notación reservada de Leibniz
 * `d/dt`, `dy/dt`, `dr/dt`, `d^n/dt^n`, `d^ny/dt^n`, `d^nr/dt^n` con `1 <= n <= 8`.
 */
export function tokenizeEdo(input: string, maxOrder = MAX_POLYNOMIAL_DEGREE): EdoToken[] {
  if (input.length > MAX_EXPRESSION_LENGTH) {
    throw new MathParserError(
      'MAX_LENGTH_EXCEEDED',
      `La EDO supera la longitud máxima permitida (${MAX_EXPRESSION_LENGTH} caracteres).`,
      { position: MAX_EXPRESSION_LENGTH }
    );
  }

  const tokens: EdoToken[] = [];
  let index = 0;
  let parenDepth = 0;

  while (index < input.length) {
    const ch = input[index]!;

    if (ch === ' ' || ch === '\t') {
      index += 1;
      continue;
    }

    if (ch === '+') {
      tokens.push({ type: 'plus', raw: ch, position: index });
      index += 1;
      continue;
    }

    if (ch === '-') {
      tokens.push({ type: 'minus', raw: ch, position: index });
      index += 1;
      continue;
    }

    if (ch === '*') {
      tokens.push({ type: 'star', raw: ch, position: index });
      index += 1;
      continue;
    }

    if (ch === '=') {
      tokens.push({ type: 'equals', raw: ch, position: index });
      index += 1;
      continue;
    }

    if (ch === '(') {
      parenDepth += 1;
      if (parenDepth > MAX_PAREN_DEPTH) {
        throw new MathParserError(
          'MAX_DEPTH_EXCEEDED',
          `La EDO excede la profundidad máxima de paréntesis (${MAX_PAREN_DEPTH}).`,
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

    if (ch === '^') {
      throw new MathParserError(
        'NON_POLYNOMIAL_EXPRESSION',
        'No se admiten potencias ni términos no lineales (como y^2) en una EDO lineal.',
        { position: index, token: ch }
      );
    }

    if (isDigit(ch) || ch === '.' || ch === ',') {
      const start = index;
      let separators = 0;
      let digits = 0;

      while (index < input.length) {
        const cur = input[index]!;
        if (isDigit(cur)) {
          digits += 1;
          index += 1;
        } else if (cur === '.' || cur === ',') {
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

      tokens.push({
        type: 'number',
        raw,
        position: start,
        numericValue: Number(raw.replace(',', '.')),
      });
      continue;
    }

    if (ch === 'd' || ch === 'D') {
      const rest = input.slice(index);
      const matchN = LEIBNIZ_ORDER_N_RE.exec(rest);
      if (matchN) {
        const raw = matchN[0];
        const numOrder = Number(matchN[1]);
        const denOrder = matchN[3] !== undefined ? Number(matchN[3]) : 1;
        if (numOrder < 1 || numOrder !== denOrder) {
          throw new MathParserError(
            'SYNTAX_ERROR',
            `Notación de derivada inválida "${raw}": el orden debe coincidir en numerador y denominador y ser >= 1.`,
            { position: index, token: raw }
          );
        }
        if (numOrder > maxOrder) {
          throw new MathParserError(
            'DEGREE_EXCEEDED',
            `El orden de la derivada (${numOrder}) supera el máximo permitido (${maxOrder}).`,
            { position: index, token: raw }
          );
        }
        const sig = matchN[2]?.toLowerCase() as EdoSignal | undefined;
        if (sig) {
          tokens.push({
            type: 'signal_deriv',
            raw,
            position: index,
            signal: sig,
            order: numOrder,
          });
        } else {
          tokens.push({
            type: 'deriv_op',
            raw,
            position: index,
            order: numOrder,
          });
        }
        index += raw.length;
        continue;
      }

      const match1 = LEIBNIZ_ORDER_1_RE.exec(rest);
      if (match1) {
        const raw = match1[0];
        const sig = match1[1]?.toLowerCase() as EdoSignal | undefined;
        if (sig) {
          tokens.push({
            type: 'signal_deriv',
            raw,
            position: index,
            signal: sig,
            order: 1,
          });
        } else {
          tokens.push({
            type: 'deriv_op',
            raw,
            position: index,
            order: 1,
          });
        }
        index += raw.length;
        continue;
      }
    }

    if (isIdentStart(ch)) {
      const start = index;
      while (index < input.length && isIdentPart(input[index]!)) {
        index += 1;
      }
      const rawIdent = input.slice(start, index);
      const lower = rawIdent.toLowerCase();

      if (lower === 'y' || lower === 'r') {
        let primes = 0;
        while (index < input.length && input[index] === "'") {
          primes += 1;
          index += 1;
        }
        if (primes > maxOrder) {
          throw new MathParserError(
            'DEGREE_EXCEEDED',
            `El orden de la derivada (${primes}) supera el máximo permitido (${maxOrder}).`,
            { position: start, token: input.slice(start, index) }
          );
        }
        tokens.push({
          type: 'signal_deriv',
          raw: input.slice(start, index),
          position: start,
          signal: lower,
          order: primes,
        });
        continue;
      }

      throw new MathParserError(
        'INVALID_IDENTIFIER',
        `Identificador no permitido "${rawIdent}" en una EDO lineal (SEC-01).`,
        { position: start, token: rawIdent }
      );
    }

    throw new MathParserError(
      'INVALID_CHARACTER',
      `Carácter no permitido "${ch}" en la posición ${index} de la EDO (SEC-01).`,
      { position: index, token: ch }
    );
  }

  if (tokens.length === 0) {
    throw new MathParserError('EMPTY_EXPRESSION', 'La ecuación diferencial está vacía.');
  }

  if (parenDepth !== 0) {
    throw new MathParserError(
      'UNBALANCED_PARENTHESES',
      'Faltan paréntesis de cierre en la ecuación diferencial.'
    );
  }

  tokens.push({ type: 'eof', raw: '', position: input.length });
  return tokens;
}

function emptyLinearForm(): LinearEdoForm {
  return { constant: 0, y: new Map(), r: new Map() };
}

function addMapEntry(map: Map<number, number>, order: number, delta: number): void {
  const next = cleanFloat((map.get(order) ?? 0) + delta);
  if (next === 0) {
    map.delete(order);
  } else {
    map.set(order, next);
  }
}

function addForms(a: LinearEdoForm, b: LinearEdoForm, sign: 1 | -1): LinearEdoForm {
  const result = emptyLinearForm();
  result.constant = cleanFloat(a.constant + sign * b.constant);
  for (const [ord, coeff] of a.y) {
    addMapEntry(result.y, ord, coeff);
  }
  for (const [ord, coeff] of b.y) {
    addMapEntry(result.y, ord, sign * coeff);
  }
  for (const [ord, coeff] of a.r) {
    addMapEntry(result.r, ord, coeff);
  }
  for (const [ord, coeff] of b.r) {
    addMapEntry(result.r, ord, sign * coeff);
  }
  return result;
}

function scaleForm(form: LinearEdoForm, scalar: number): LinearEdoForm {
  const s = cleanFloat(scalar);
  const result = emptyLinearForm();
  if (s === 0) {
    return result;
  }
  result.constant = cleanFloat(form.constant * s);
  for (const [ord, coeff] of form.y) {
    addMapEntry(result.y, ord, coeff * s);
  }
  for (const [ord, coeff] of form.r) {
    addMapEntry(result.r, ord, coeff * s);
  }
  return result;
}

function hasSignals(form: LinearEdoForm): boolean {
  return form.y.size > 0 || form.r.size > 0;
}

function multiplyForms(a: LinearEdoForm, b: LinearEdoForm): LinearEdoForm {
  if (hasSignals(a) && hasSignals(b)) {
    throw new MathParserError(
      'NON_POLYNOMIAL_EXPRESSION',
      'La EDO debe ser lineal: no se admiten productos entre señales o derivadas (ej. y*y\' o y*r).'
    );
  }
  return hasSignals(a) ? scaleForm(a, b.constant) : scaleForm(b, a.constant);
}

function differentiateForm(
  form: LinearEdoForm,
  orderDelta: number,
  maxOrder: number
): LinearEdoForm {
  if (!hasSignals(form)) {
    throw new MathParserError(
      'SYNTAX_ERROR',
      'El operador diferencial d/dt debe aplicarse sobre y, r o una combinación lineal de ellas.'
    );
  }
  const result = emptyLinearForm();
  for (const [ord, coeff] of form.y) {
    const nextOrder = ord + orderDelta;
    if (nextOrder > maxOrder) {
      throw new MathParserError(
        'DEGREE_EXCEEDED',
        `El orden diferencial resultante (${nextOrder}) supera el máximo permitido (${maxOrder}).`
      );
    }
    addMapEntry(result.y, nextOrder, coeff);
  }
  for (const [ord, coeff] of form.r) {
    const nextOrder = ord + orderDelta;
    if (nextOrder > maxOrder) {
      throw new MathParserError(
        'DEGREE_EXCEEDED',
        `El orden diferencial resultante (${nextOrder}) supera el máximo permitido (${maxOrder}).`
      );
    }
    addMapEntry(result.r, nextOrder, coeff);
  }
  return result;
}

class EdoRecursiveParser {
  private readonly tokens: readonly EdoToken[];
  private readonly maxOrder: number;
  private cursor = 0;

  constructor(tokens: readonly EdoToken[], maxOrder: number) {
    this.tokens = tokens;
    this.maxOrder = maxOrder;
  }

  private peek(): EdoToken {
    return this.tokens[this.cursor]!;
  }

  private consume(): EdoToken {
    const tok = this.tokens[this.cursor]!;
    this.cursor += 1;
    return tok;
  }

  private startsImplicitFactor(type: EdoTokenType): boolean {
    return type === 'signal_deriv' || type === 'deriv_op' || type === 'lparen';
  }

  parseEquation(): { lhs: LinearEdoForm; rhs: LinearEdoForm } {
    const lhs = this.parseAdditive();
    if (this.peek().type !== 'equals') {
      throw new MathParserError(
        'SYNTAX_ERROR',
        'La ecuación diferencial debe incluir un signo "=" separando ambos miembros.',
        { position: this.peek().position, token: this.peek().raw }
      );
    }
    this.consume();
    const rhs = this.parseAdditive();

    if (this.peek().type !== 'eof') {
      throw new MathParserError(
        'SYNTAX_ERROR',
        `Token inesperado "${this.peek().raw}" en la posición ${this.peek().position}.`,
        { position: this.peek().position, token: this.peek().raw }
      );
    }
    return { lhs, rhs };
  }

  private parseAdditive(): LinearEdoForm {
    let left = this.parseMultiplicative();
    while (this.peek().type === 'plus' || this.peek().type === 'minus') {
      const op = this.consume();
      const right = this.parseMultiplicative();
      left = addForms(left, right, op.type === 'plus' ? 1 : -1);
    }
    return left;
  }

  private parseMultiplicative(): LinearEdoForm {
    let left = this.parseUnary();
    while (true) {
      if (this.peek().type === 'star') {
        this.consume();
        const right = this.parseUnary();
        left = multiplyForms(left, right);
        continue;
      }
      if (this.startsImplicitFactor(this.peek().type)) {
        const right = this.parseUnary();
        left = multiplyForms(left, right);
        continue;
      }
      break;
    }
    return left;
  }

  private parseUnary(): LinearEdoForm {
    if (this.peek().type === 'plus') {
      this.consume();
      return this.parseUnary();
    }
    if (this.peek().type === 'minus') {
      this.consume();
      return scaleForm(this.parseUnary(), -1);
    }
    return this.parseDerivativeOrPrimary();
  }

  private parseDerivativeOrPrimary(): LinearEdoForm {
    if (this.peek().type === 'deriv_op') {
      const op = this.consume();
      if (this.peek().type === 'star') {
        this.consume();
      }
      const operand = this.parseDerivativeOrPrimary();
      return differentiateForm(operand, op.order!, this.maxOrder);
    }
    return this.parsePrimary();
  }

  private parsePrimary(): LinearEdoForm {
    const tok = this.peek();

    if (tok.type === 'number') {
      this.consume();
      const form = emptyLinearForm();
      form.constant = cleanFloat(tok.numericValue!);
      return form;
    }

    if (tok.type === 'signal_deriv') {
      this.consume();
      const form = emptyLinearForm();
      if (tok.signal === 'y') {
        form.y.set(tok.order!, 1);
      } else {
        form.r.set(tok.order!, 1);
      }
      return form;
    }

    if (tok.type === 'lparen') {
      this.consume();
      const inner = this.parseAdditive();
      if (this.peek().type !== 'rparen') {
        throw new MathParserError(
          'UNBALANCED_PARENTHESES',
          `Se esperaba ")" en la posición ${this.peek().position}.`,
          { position: this.peek().position, token: this.peek().raw }
        );
      }
      this.consume();
      return inner;
    }

    throw new MathParserError(
      'SYNTAX_ERROR',
      `Se esperaba un coeficiente, señal o paréntesis en la posición ${tok.position}.`,
      { position: tok.position, token: tok.raw }
    );
  }
}

function mapToDescendingPolynomial(map: ReadonlyMap<number, number>): RealPolynomial {
  let maxOrder = 0;
  for (const ord of map.keys()) {
    if (ord > maxOrder) {
      maxOrder = ord;
    }
  }
  const coeffs = new Array<number>(maxOrder + 1).fill(0);
  for (const [ord, coeff] of map) {
    coeffs[maxOrder - ord] = coeff;
  }
  return normalizePolynomial(coeffs);
}

/**
 * Parsea una Ecuación Diferencial Ordinaria (EDO) lineal con coeficientes constantes
 * y condiciones iniciales nulas en sus polinomios de Laplace A(s)Y(s) = B(s)R(s) (RF-08).
 */
export function parseLinearEdo(
  input: string,
  options: EdoParseOptions = {}
): ParsedLinearEdo {
  const minOrder = options.minOrder ?? 1;
  const maxOrder = options.maxOrder ?? MAX_POLYNOMIAL_DEGREE;

  const tokens = tokenizeEdo(input, maxOrder);
  const parser = new EdoRecursiveParser(tokens, maxOrder);
  const { lhs, rhs } = parser.parseEquation();

  if (Math.abs(lhs.constant - rhs.constant) > DEFAULT_TOLERANCE) {
    throw new MathParserError(
      'SYNTAX_ERROR',
      'La EDO debe contener únicamente términos lineales en y, r y sus derivadas (sin constantes independientes).'
    );
  }

  const combinedY = new Map<number, number>();
  for (const [ord, coeff] of lhs.y) {
    addMapEntry(combinedY, ord, coeff);
  }
  for (const [ord, coeff] of rhs.y) {
    addMapEntry(combinedY, ord, -coeff);
  }

  const combinedR = new Map<number, number>();
  for (const [ord, coeff] of rhs.r) {
    addMapEntry(combinedR, ord, coeff);
  }
  for (const [ord, coeff] of lhs.r) {
    addMapEntry(combinedR, ord, -coeff);
  }

  if (combinedY.size === 0) {
    throw new MathParserError(
      'SYNTAX_ERROR',
      'La EDO debe contener al menos un término en la salida y(t) o sus derivadas.'
    );
  }

  if (combinedR.size === 0) {
    throw new MathParserError(
      'SYNTAX_ERROR',
      'La EDO debe contener al menos un término en la entrada r(t) o sus derivadas.'
    );
  }

  let yPoly = mapToDescendingPolynomial(combinedY);
  let rPoly = mapToDescendingPolynomial(combinedR);

  const maxOrderY = polynomialDegree(yPoly);
  const maxOrderR = polynomialDegree(rPoly);

  if (maxOrderY < minOrder) {
    throw new MathParserError(
      'MIN_ORDER_NOT_MET',
      `La EDO requiere al menos una derivada de orden ${minOrder} en y(t) (se obtuvo orden ${maxOrderY}).`
    );
  }

  if (yPoly[0]! < 0) {
    yPoly = scalePolynomial(yPoly, -1);
    rPoly = scalePolynomial(rPoly, -1);
  }

  return {
    yPoly,
    rPoly,
    lhsY: lhs.y,
    lhsR: lhs.r,
    rhsY: rhs.y,
    rhsR: rhs.r,
    maxOrderY,
    maxOrderR,
  };
}
