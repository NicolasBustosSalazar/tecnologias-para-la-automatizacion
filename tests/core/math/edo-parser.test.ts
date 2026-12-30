import { describe, expect, it } from 'vitest';
import { MathParserError } from '../../../src/core/math/types';
import { parseLinearEdo, tokenizeEdo } from '../../../src/core/math/blocks/edoParser';
import { transformEdoToTransferFunction } from '../../../src/core/math/blocks/edoTransform';

describe('Entrada por Ecuación Diferencial (EDO) — parser Contexto 2 y Transformada de Laplace (RF-08, SEC-01, SEC-04)', () => {
  it('TC-MA02-04: parsea notación prima y Leibniz con coma decimal y despeja P(s) paso a paso', () => {
    const resPrime = transformEdoToTransferFunction("y'' + 2y' + 5y = 5r");
    expect(resPrime.transferFunction).toEqual({
      num: [5],
      den: [1, 2, 5],
    });
    expect(resPrime.originalEdoLatex).toContain('y');
    expect(resPrime.laplaceTermsLatex).toContain('s^2 Y(s)');
    expect(resPrime.laplaceTermsLatex).toContain('2s Y(s)');
    expect(resPrime.laplaceTermsLatex).toContain('5 R(s)');
    expect(resPrime.factoredLatex).toContain('Y(s)');
    expect(resPrime.factoredLatex).toContain('R(s)');
    expect(resPrime.steps).toHaveLength(4);
    expect(resPrime.steps[3]!.latexBlocks[0]).toContain('\\frac{5}{s^2 + 2s + 5}');

    const resLeibniz = transformEdoToTransferFunction('d^2y/dt^2 + 2 dy/dt + 5y = 5r');
    expect(resLeibniz.transferFunction).toEqual({
      num: [5],
      den: [1, 2, 5],
    });

    // Notación operador prefijo d^n/dt^n y + decimales con coma + derivada de r
    const resOperator = transformEdoToTransferFunction(
      '0,5 d^2/dt^2(y) + 1,5 d/dt y + 2,5y = 1,5 dr/dt + 2,5r'
    );
    expect(resOperator.transferFunction.num).toEqual([1.5, 2.5]);
    expect(resOperator.transferFunction.den).toEqual([0.5, 1.5, 2.5]);

    // Miembros invertidos, paréntesis y simplificación entera (2y'' + 4y' + 10y = 10r)
    const resSwapped = transformEdoToTransferFunction("10r = 2(y'' + 2*y' + 5y)");
    expect(resSwapped.transferFunction).toEqual({
      num: [5],
      den: [1, 2, 5],
    });

    // Orden máximo válido = 8
    const order8 = parseLinearEdo('d^8y/dt^8 + y = r');
    expect(order8.maxOrderY).toBe(8);
    expect(order8.yPoly).toEqual([1, 0, 0, 0, 0, 0, 0, 0, 1]);
    expect(order8.rPoly).toEqual([1]);

    // 8 primas consecutivas
    const prime8 = parseLinearEdo("y'''''''' + 3y = 2r");
    expect(prime8.maxOrderY).toBe(8);

    // Coeficientes negativos, signos unarios +/-, cancelación, 0*término, miembro = 0, multiplicación señal*constante y d/dt * y
    const resNegAndZeroRhs = transformEdoToTransferFunction(
      "-y'' - 2y' + 3y - 3y + 0*y''' + d/dt * y - 5r + y'*2 = 0"
    );
    // (-1)y'' + (-2 + 1 + 2)y' - 5r = 0 => -y'' + y' = 5r => y'' - y' = -5r
    expect(resNegAndZeroRhs.transferFunction).toEqual({
      num: [-5],
      den: [1, -1, 0],
    });
    expect(resNegAndZeroRhs.originalEdoLatex).toContain('= 0');

    const resUnaryAndDerivR = transformEdoToTransferFunction(
      "+y' + 2y = +d/dt(2r) - r",
      { decimals: 2, semanticColors: true }
    );
    expect(resUnaryAndDerivR.transferFunction).toEqual({
      num: [2, -1],
      den: [1, 2],
    });
  });

  it('TC-MA02-05: rechaza EDO no lineales, orden > 8, falta de y o r y payloads SEC-01/SEC-04', () => {
    const invalidInputs = [
      'y^2 + y = r',
      "y*y' = r",
      "y'' + y*r = r",
      'd^9y/dt^9 + y = r',
      "y''''''''' + y = r",
      "y'' + 2y' + 5y = 0",
      '5r = 0',
      "y' + y = r + 3",
      "y' + 2y",
      "y' = r = y",
      'eval(y) = r',
      'document + y = r',
      'window + y = r',
      '__proto__ + y = r',
      "y' + y = r; alert(1)",
      'd^2y/dt^3 + y = r',
      'd^2y/dt + y = r',
      'd^0y/dt^0 + y = r',
      'y / 2 + y = r',
      "y' + y) = r",
      "(y' + y = r",
      "(y' = r)",
      "1..2 y' = r",
      "d/dt(5) + y' = r",
      "d/dt(y'''''''') = r",
      "y' + y = d/dt(r'''''''')",
      "y' + = r",
      '2y = 5r',
      '   ',
    ];

    for (const bad of invalidInputs) {
      expect(() => transformEdoToTransferFunction(bad), `Debió rechazar: ${bad}`).toThrow(
        MathParserError
      );
    }

    // Límites duros SEC-04: longitud > 256 y paréntesis > 16
    const tooLong = `${'y + '.repeat(70)}y = r`;
    expect(() => tokenizeEdo(tooLong)).toThrow(MathParserError);
    const tooDeep = `${'('.repeat(17)}y'${')'.repeat(17)} = r`;
    expect(() => tokenizeEdo(tooDeep)).toThrow(MathParserError);
  });
});
