import { describe, expect, it } from 'vitest';
import { computeSystemRadiography } from '../../../src/core/math/radiography';
import {
  parseCharacteristicPolynomial,
  parseOpenLoopRational,
  parseParametricRational,
} from '../../../src/core/math/parser/toRational';
import { linear, simplifyParametricRational } from '../../../src/core/math/polynomial/parametric';
import { MathParserError } from '../../../src/core/math/types';
import type { AcademicModuleId } from '../../../src/core/math/types';

const ALL_MODULES: AcademicModuleId[] = [
  'algebra-bloques',
  'residuos-til',
  'estabilidad-routh',
  'lugar-raices',
  'respuesta-transitoria',
  'modo-integrador',
];

describe('Radiografía del Sistema (TC-02-06, RF-04, SUP-03, RNF-01)', () => {
  it('TC-02-06a: deriva expresiones exactas de TP8-Ej2 (CT-10) en modo G_and_H con K = 20', () => {
    const G = parseOpenLoopRational('3K/(s^2+8s+2)');
    const H = parseOpenLoopRational('1/3');

    const radio = computeSystemRadiography({
      mode: 'G_and_H',
      G,
      H,
      gainK: 20,
    });

    // G(s)H(s) = K / (s^2 + 8s + 2)
    expect(radio.openLoopGH).toEqual({
      num: [1],
      den: [1, 8, 2],
      hasSymbolicK: true,
      kMultiplier: 1,
    });

    // P(s) simbólico = 3K / (s^2 + 8s + 2 + K)
    expect(radio.closedLoopP).toEqual({
      num: [linear(0, 3)],
      den: [linear(1, 0), linear(8, 0), linear(2, 1)],
      hasSymbolicK: true,
    });

    // P(s) evaluado en K = 20 -> 60 / (s^2 + 8s + 22)
    expect(radio.closedLoopPEvaluated).toEqual({
      num: [60],
      den: [1, 8, 22],
    });

    // q(s) = s^2 + 8s + 2 + K
    expect(radio.characteristicPoly).toEqual([linear(1, 0), linear(8, 0), linear(2, 1)]);
    expect(radio.characteristicEqLatex).toContain('1 +');
    expect(radio.characteristicEqLatex).toContain('= 0');

    // Todos los módulos habilitados
    for (const mod of ALL_MODULES) {
      expect(radio.availableModules[mod].enabled).toBe(true);
    }
  });

  it('TC-02-06b: reproduce CT-01 (TP3-Ej8) y propaga perturbación opcional P_N(s)', () => {
    const G = parseOpenLoopRational('K/(s+1)');
    const H = parseOpenLoopRational('s + 0,1');
    const pn = simplifyParametricRational([linear(1, 0), linear(1, 0)], [linear(1, 1), linear(1, 0.1)]);

    const radio = computeSystemRadiography({
      mode: 'G_and_H',
      G,
      H,
      gainK: 10,
      perturbationPN: pn,
      semanticColors: true,
      decimals: 2,
    });

    expect(radio.closedLoopP?.num).toEqual([linear(0, 1)]);
    expect(radio.closedLoopP?.den).toEqual([linear(1, 1), linear(1, 0.1)]);
    expect(radio.closedLoopPEvaluated).toEqual({ num: [10], den: [11, 2] });
    expect(radio.perturbationPN).toEqual(pn);
  });

  it('TC-02-06c: modo GH_open_loop (modo b) calcula GH y q(s) y habilita Routh y LGR', () => {
    const GH = parseOpenLoopRational('K/(s(s+4))');
    const radio = computeSystemRadiography({
      mode: 'GH_open_loop',
      GH,
      gainK: 4,
    });

    expect(radio.openLoopGH).toEqual({
      num: [1],
      den: [1, 4, 0],
      hasSymbolicK: true,
      kMultiplier: 1,
    });
    expect(radio.closedLoopP).toBeUndefined();
    expect(radio.closedLoopPEvaluated).toBeUndefined();
    expect(radio.characteristicPoly).toEqual([linear(1, 0), linear(4, 0), linear(0, 1)]);
    expect(radio.characteristicEqLatex).toContain('1 +');

    expect(radio.availableModules['estabilidad-routh'].enabled).toBe(true);
    expect(radio.availableModules['lugar-raices'].enabled).toBe(true);
    expect(radio.availableModules['residuos-til'].enabled).toBe(false);
    expect(radio.availableModules['residuos-til'].reason).toBeTruthy();
    expect(radio.availableModules['respuesta-transitoria'].enabled).toBe(false);
    expect(radio.availableModules['algebra-bloques'].enabled).toBe(false);
    expect(radio.availableModules['modo-integrador'].enabled).toBe(false);
  });

  it('TC-02-06d: modo P_closed_loop (modo c) aplica SUP-03 deshabilitando lugar-raices', () => {
    const P = parseParametricRational('15(s+2)/((s+3)(s+10))');
    const radio = computeSystemRadiography({
      mode: 'P_closed_loop',
      P,
      gainK: 1,
    });

    expect(radio.openLoopGH).toBeUndefined();
    expect(radio.closedLoopP?.num).toEqual([linear(15), linear(30)]);
    expect(radio.closedLoopP?.den).toEqual([linear(1), linear(13), linear(30)]);
    expect(radio.closedLoopPEvaluated).toEqual({ num: [15, 30], den: [1, 13, 30] });
    expect(radio.characteristicPoly).toEqual([linear(1), linear(13), linear(30)]);
    expect(radio.characteristicEqLatex).toBe('s^2 + 13s + 30 = 0');

    expect(radio.availableModules['residuos-til'].enabled).toBe(true);
    expect(radio.availableModules['estabilidad-routh'].enabled).toBe(true);
    expect(radio.availableModules['respuesta-transitoria'].enabled).toBe(true);
    expect(radio.availableModules['lugar-raices'].enabled).toBe(false);
    expect(radio.availableModules['lugar-raices'].reason).toMatch(/G\(s\)H\(s\)/);
    expect(radio.availableModules['algebra-bloques'].enabled).toBe(false);
    expect(radio.availableModules['modo-integrador'].enabled).toBe(false);
  });

  it('TC-02-06e: modo q_characteristic (modo d) aplica SUP-03 habilitando únicamente Routh', () => {
    const q = parseCharacteristicPolynomial('3s^4+s^3+5s^2+12s+1+15K=0');
    const radio = computeSystemRadiography({
      mode: 'q_characteristic',
      q,
    });

    expect(radio.openLoopGH).toBeUndefined();
    expect(radio.closedLoopP).toBeUndefined();
    expect(radio.closedLoopPEvaluated).toBeUndefined();
    expect(radio.characteristicPoly).toEqual(q);
    expect(radio.characteristicEqLatex).toBe('3s^4 + s^3 + 5s^2 + 12s + 1 + 15K = 0');

    expect(radio.availableModules['estabilidad-routh'].enabled).toBe(true);
    for (const mod of ALL_MODULES.filter((m) => m !== 'estabilidad-routh')) {
      expect(radio.availableModules[mod].enabled).toBe(false);
      expect(radio.availableModules[mod].reason).toBeTruthy();
    }
  });

  it('TC-02-06f: rechaza sistemas de orden 0, grado > 8, gainK no finito o cancelación degenerada', () => {
    // Orden 0 en cada modo
    expect(() =>
      computeSystemRadiography({
        mode: 'G_and_H',
        G: parseOpenLoopRational('5'),
        H: parseOpenLoopRational('2'),
        gainK: 1,
      })
    ).toThrowError(MathParserError);

    expect(() =>
      computeSystemRadiography({
        mode: 'GH_open_loop',
        GH: parseOpenLoopRational('5'),
        gainK: 1,
      })
    ).toThrowError(MathParserError);

    expect(() =>
      computeSystemRadiography({
        mode: 'P_closed_loop',
        P: parseParametricRational('5'),
        gainK: 1,
      })
    ).toThrowError(MathParserError);

    expect(() =>
      computeSystemRadiography({
        mode: 'q_characteristic',
        q: [linear(5)],
      })
    ).toThrowError(MathParserError);

    // Grado > 8 al componer G y H (5 + 4 = 9) o en P / q directos
    expect(() =>
      computeSystemRadiography({
        mode: 'G_and_H',
        G: parseOpenLoopRational('1/(s^5+1)'),
        H: parseOpenLoopRational('1/(s^4+1)'),
        gainK: 1,
      })
    ).toThrowError(/grado máximo/i);

    expect(() =>
      computeSystemRadiography({
        mode: 'q_characteristic',
        q: [
          linear(1),
          linear(0),
          linear(0),
          linear(0),
          linear(0),
          linear(0),
          linear(0),
          linear(0),
          linear(0),
          linear(1),
        ],
      })
    ).toThrowError(/grado máximo/i);

    expect(() =>
      computeSystemRadiography({
        mode: 'P_closed_loop',
        P: {
          num: [
            linear(1),
            linear(0),
            linear(0),
            linear(0),
            linear(0),
            linear(0),
            linear(0),
            linear(0),
            linear(0),
            linear(1),
          ],
          den: [linear(1), linear(1)],
          hasSymbolicK: false,
        },
        gainK: 1,
      })
    ).toThrowError(/grado máximo/i);

    // gainK no finito
    expect(() =>
      computeSystemRadiography({
        mode: 'G_and_H',
        G: parseOpenLoopRational('K/(s+1)'),
        H: parseOpenLoopRational('1'),
        gainK: Number.NaN,
      })
    ).toThrowError(MathParserError);

    // Cancelación degenerada 1 + G*H = 0 (G = 1/s, H = -s)
    expect(() =>
      computeSystemRadiography({
        mode: 'G_and_H',
        G: parseOpenLoopRational('1/s'),
        H: parseOpenLoopRational('-s'),
        gainK: 1,
      })
    ).toThrowError(MathParserError);
  });

  it('TC-02-06g: benchmark de sistema de orden 6 completa en < 5 ms (RNF-01)', () => {
    const G = parseOpenLoopRational('K/(s^6 + s^5 + 3s^4 + 2s^3 + 3s^2 + s + 1)');
    const H = parseOpenLoopRational('1');

    // Warm-up breve para JIT
    computeSystemRadiography({ mode: 'G_and_H', G, H, gainK: 2 });

    const start = performance.now();
    const result = computeSystemRadiography({ mode: 'G_and_H', G, H, gainK: 2 });
    const elapsedMs = performance.now() - start;

    expect(result.characteristicPoly?.length).toBe(7);
    expect(result.closedLoopPEvaluated?.den).toEqual([1, 1, 3, 2, 3, 1, 3]);
    expect(elapsedMs).toBeLessThan(5);
  });

  it('AUD-F1-02 (regresión SEC-03, RF-04): valida finitud al evaluar openLoopGH y q(s) en gainK extremo', () => {
    // Caso nominal sin K simbólica en GH_open_loop (cubre rama hasSymbolicK === false)
    const ghNoK = computeSystemRadiography({
      mode: 'GH_open_loop',
      GH: parseOpenLoopRational('1/(s+2)'),
      gainK: 1,
    });
    expect(ghNoK.openLoopGH?.hasSymbolicK).toBe(false);
    expect(ghNoK.characteristicPoly).toEqual([linear(1, 0), linear(3, 0)]);

    // Desbordamiento c * kMultiplier * gainK -> Infinity en modo GH_open_loop
    expect(() =>
      computeSystemRadiography({
        mode: 'GH_open_loop',
        GH: { num: [1], den: [1, 1], hasSymbolicK: true, kMultiplier: 3 },
        gainK: 1e308,
      })
    ).toThrowError(MathParserError);

    // Desbordamiento en coeficiente no principal de num con kMultiplier = 1
    expect(() =>
      computeSystemRadiography({
        mode: 'GH_open_loop',
        GH: { num: [1, 10], den: [1, 4, 0], hasSymbolicK: true, kMultiplier: 1 },
        gainK: 1e308,
      })
    ).toThrowError(MathParserError);

    // Modo q_characteristic con gainK válido y con gainK que desborda q(s)|_K
    const qParam = parseCharacteristicPolynomial('s^3+6s^2+12s+15K=0');
    const qValid = computeSystemRadiography({
      mode: 'q_characteristic',
      q: qParam,
      gainK: 10,
    });
    expect(qValid.characteristicPoly).toEqual(qParam);

    expect(() =>
      computeSystemRadiography({
        mode: 'q_characteristic',
        q: qParam,
        gainK: 1e308,
      })
    ).toThrowError(MathParserError);
  });
});
