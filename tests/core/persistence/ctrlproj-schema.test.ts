import { beforeEach, describe, expect, it } from 'vitest';
import {
  CTRLPROJ_SCHEMA_VERSION,
  CtrlProjValidationError,
  MAX_BLOCK_EDGES,
  MAX_BLOCK_NODES,
  MAX_CTRLPROJ_BYTES,
  parseCtrlProjJson,
  serializeCtrlProj,
  validateCtrlProjObject,
  type CtrlProjFileV1,
} from '../../../src/core/persistence/ctrlprojSchema';
import {
  STORAGE_KEY,
  clearPersistedState,
  loadPersistedState,
  savePersistedState,
} from '../../../src/core/persistence/storage';
import { useControlStore } from '../../../src/store/useControlStore';

function buildValidCtrlProjFixture(): CtrlProjFileV1 {
  return {
    schemaVersion: CTRLPROJ_SCHEMA_VERSION,
    exportedAt: '2026-12-28T12:00:00.000Z',
    ui: {
      mode: 'academic',
      activeModule: 'modo-integrador',
      showAllSteps: true,
      displayDecimals: 3,
    },
    project: {
      projectId: '00000000-0000-4000-8000-000000000001',
      projectName: 'TP8 - Ejercicio 2',
      sourcePresetId: 'TP8-Ej2',
      inputOrigin: 'direct',
      directInputMode: 'G_and_H',
      gainK: 20,
      inputSignal: 'step',
      G: { num: [1], den: [1, 8, 2], hasSymbolicK: true, kMultiplier: 3 },
      H: { num: [1], den: [3], hasSymbolicK: false, kMultiplier: 1 },
      blockDiagram: {
        nodes: [],
        edges: [],
        hasDisturbanceN: false,
      },
    },
    simulation: {
      activeScenarioId: 'ac-inverter',
      disturbanceMagnitude: 0,
      strategyConfig: {
        strategy: 'pid',
        plantGain: 0.8,
        plantTau: 20,
        tAmb: 20,
        setpoint: 60,
        inputMode: 'step',
        rangeMin: 20,
        rangeMax: 100,
        deadbandPercent: 5,
        kp: 2,
        tiValue: 2,
        tiUnit: 'min/rep',
        tdMinutes: 0.2,
        useDerivativeFilter: true,
        u0: 0,
        dt: 0.1,
        duration: 200,
      },
      thermalACConfig: {
        tAmb: 34,
        tau: 120,
        kq: 18,
        setpoint: 24,
        deadbandHalf: 2,
        pid: { kp: 0.25, ti: 120, td: 10, tauFilter: 1 },
        dt: 0.2,
        duration: 3600,
      },
    },
  };
}

describe('Esquema .ctrlproj y almacenamiento seguro (TC-03-02, TC-03-03, TC-03-04)', () => {
  beforeEach(() => {
    clearPersistedState();
    useControlStore.getState().resetAll();
  });

  it('TC-03-02: exporta estado activo (TP8-Ej2 + ui + simulation) a .ctrlproj y lo reimporta en un store limpio', () => {
    const store = useControlStore.getState();
    store.loadPreset('TP8-Ej2');
    store.setProjectName('Mi TP8 Integrador');
    store.setMode('academic');
    store.setActiveModule('modo-integrador');
    store.setShowAllSteps(true);
    store.setDisplayDecimals(3);
    store.setGainK(20);
    store.setSimulationState({ disturbanceMagnitude: 1.5 });

    const exportedJson = useControlStore.getState().exportProjectJson();
    const parsed = parseCtrlProjJson(exportedJson);
    expect(parsed.schemaVersion).toBe('1.0.0');
    expect(parsed.project.projectName).toBe('Mi TP8 Integrador');
    expect(parsed.simulation?.disturbanceMagnitude).toBe(1.5);

    // Simula un store limpio con otro ejercicio cargado
    useControlStore.getState().resetAll();
    useControlStore.getState().loadPreset('TP6-Ej4');
    expect(useControlStore.getState().activeSystem.sourcePresetId).toBe('TP6-Ej4');

    // Reimporta el .ctrlproj
    const result = useControlStore.getState().importProjectJson(exportedJson);
    expect(result).toEqual({ ok: true });

    const hydrated = useControlStore.getState();
    expect(hydrated.activeSystem.projectName).toBe('Mi TP8 Integrador');
    expect(hydrated.activeSystem.sourcePresetId).toBe('TP8-Ej2');
    expect(hydrated.activeSystem.gainK).toBe(20);
    expect(hydrated.activeSystem.radiography.closedLoopPEvaluated).toEqual({
      num: [60],
      den: [1, 8, 22],
    });
    expect(hydrated.ui.mode).toBe('academic');
    expect(hydrated.ui.activeModule).toBe('modo-integrador');
    expect(hydrated.ui.showAllSteps).toBe(true);
    expect(hydrated.ui.displayDecimals).toBe(3);
    expect(hydrated.simulation.disturbanceMagnitude).toBe(1.5);

    // También valida el ejemplo oficial de modelo-de-datos-y-contratos-internos.md Sec. 3
    const officialFixture = buildValidCtrlProjFixture();
    const roundTrip = parseCtrlProjJson(serializeCtrlProj(officialFixture));
    expect(roundTrip.project.G).toEqual(officialFixture.project.G);
    expect(roundTrip.project.H).toEqual(officialFixture.project.H);
  });

  it('TC-03-03: rechaza payloads maliciosos o fuera de límites SEC-03/SEC-04 y deja intacto el store previo', () => {
    useControlStore.getState().loadPreset('TP8-Ej2');
    useControlStore.getState().setProjectName('Proyecto Protegido');
    const beforeSnapshot = useControlStore.getState().activeSystem;

    // 1. JSON malformado
    expect(() => parseCtrlProjJson('{ invalid json')).toThrowError(CtrlProjValidationError);

    // 2. schemaVersion desconocida
    const badVersion = buildValidCtrlProjFixture();
    const badVersionJson = JSON.stringify({ ...badVersion, schemaVersion: '2.0.0' });
    expect(() => parseCtrlProjJson(badVersionJson)).toThrowError(/schemaVersion|versión/i);

    // 3. Claves prohibidas (__proto__, constructor, prototype) en JSON
    const protoPayload =
      '{"schemaVersion":"1.0.0","__proto__":{"polluted":true},"exportedAt":"2026-12-28T12:00:00.000Z"}';
    expect(() => parseCtrlProjJson(protoPayload)).toThrowError(/prohibida|__proto__/i);

    const constructorPayload = JSON.stringify({
      ...buildValidCtrlProjFixture(),
      project: {
        ...buildValidCtrlProjFixture().project,
        constructor: { hacked: true },
      },
    });
    expect(() => parseCtrlProjJson(constructorPayload)).toThrowError(/prohibida|constructor/i);

    const prototypePayload = JSON.stringify({
      ...buildValidCtrlProjFixture(),
      ui: {
        ...buildValidCtrlProjFixture().ui,
        prototype: {},
      },
    });
    expect(() => parseCtrlProjJson(prototypePayload)).toThrowError(/prohibida|prototype/i);

    // 4. Propiedades fuera de lista blanca
    const unknownProp = JSON.stringify({
      ...buildValidCtrlProjFixture(),
      injectedField: 'xss',
    });
    expect(() => parseCtrlProjJson(unknownProp)).toThrowError(/no permitida|lista blanca/i);

    // 5. Coeficientes NaN / Infinity
    const withNaN = buildValidCtrlProjFixture();
    withNaN.project.G = { num: [Number.NaN], den: [1, 1], hasSymbolicK: false, kMultiplier: 1 };
    expect(() => validateCtrlProjObject(withNaN)).toThrowError(/finito/i);

    const withInfinity = buildValidCtrlProjFixture();
    withInfinity.project.gainK = Number.POSITIVE_INFINITY;
    expect(() => validateCtrlProjObject(withInfinity)).toThrowError(/finito/i);

    // 6. Grado n = 9 (> 8)
    const degree9 = buildValidCtrlProjFixture();
    degree9.project.G = {
      num: [1],
      den: [1, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      hasSymbolicK: false,
      kMultiplier: 1,
    };
    expect(() => validateCtrlProjObject(degree9)).toThrowError(/grado/i);

    // 7. Archivo > 256 KB
    const oversized = JSON.stringify({
      ...buildValidCtrlProjFixture(),
      project: {
        ...buildValidCtrlProjFixture().project,
        projectName: 'A'.repeat(MAX_CTRLPROJ_BYTES + 100),
      },
    });
    expect(() => parseCtrlProjJson(oversized)).toThrowError(/256 KB|tamaño/i);

    // 8. blockDiagram.nodes > 50
    const tooManyNodes = buildValidCtrlProjFixture();
    tooManyNodes.project.blockDiagram = {
      nodes: Array.from({ length: MAX_BLOCK_NODES + 1 }, (_, idx) => ({
        id: `n-${idx}`,
        type: 'transfer-block' as const,
        position: { x: idx * 10, y: 0 },
        data: { kind: 'transfer-block' as const, label: `G${idx}`, expression: '1/(s+1)' },
      })),
      edges: [],
      hasDisturbanceN: false,
    };
    expect(() => validateCtrlProjObject(tooManyNodes)).toThrowError(/50/);

    // 9. blockDiagram.edges > 100
    const tooManyEdges = buildValidCtrlProjFixture();
    tooManyEdges.project.blockDiagram = {
      nodes: [],
      edges: Array.from({ length: MAX_BLOCK_EDGES + 1 }, (_, idx) => ({
        id: `e-${idx}`,
        source: 'n1',
        target: 'n2',
      })),
      hasDisturbanceN: false,
    };
    expect(() => validateCtrlProjObject(tooManyEdges)).toThrowError(/100/);

    // 10. Simulación excede cota RK4 de 50 000 pasos (SEC-04)
    const tooManySteps = buildValidCtrlProjFixture();
    tooManySteps.simulation!.strategyConfig.dt = 0.001;
    tooManySteps.simulation!.strategyConfig.duration = 100; // 100 000 pasos > 50 000
    expect(() => validateCtrlProjObject(tooManySteps)).toThrowError(/50\s?000|pasos/i);

    // El store rechaza la importación inválida y preserva intacto el estado previo (CU-02 FE-01)
    const importFail = useControlStore.getState().importProjectJson(protoPayload);
    expect(importFail.ok).toBe(false);
    expect(useControlStore.getState().activeSystem).toEqual(beforeSnapshot);
    expect(useControlStore.getState().activeSystem.projectName).toBe('Proyecto Protegido');
  });

  it('TC-03-04: recupera limpiamente el arranque ante localStorage manipulado con JSON corrupto o malicioso', () => {
    window.localStorage.setItem(STORAGE_KEY, '{"__proto__":{"evil":1},"broken":');
    const loaded = loadPersistedState();
    expect(loaded.data).toBeNull();
    expect(loaded.recoveredFromCorruption).toBe(true);
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();

    // También ante esquema inválido pero JSON sintácticamente válido
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ schemaVersion: '9.9.9' }));
    const okHydrate = useControlStore.getState().hydrateFromStorage();
    expect(okHydrate).toBe(false);
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
    expect(useControlStore.getState().activeSystem.radiography).toBeDefined();

    // Guardar y volver a leer un estado válido funciona
    const valid = buildValidCtrlProjFixture();
    expect(savePersistedState(valid)).toBe(true);
    const reloaded = loadPersistedState();
    expect(reloaded.recoveredFromCorruption).toBe(false);
    expect(reloaded.data?.project.projectName).toBe('TP8 - Ejercicio 2');
  });

  it('AUD-F1-02 (regresión SEC-03, RF-04): rechaza .ctrlproj en modo GH_open_loop cuando kMultiplier * gainK desborda a Infinity', () => {
    useControlStore.getState().loadPreset('TP8-Ej2');
    const beforeSnapshot = structuredClone(useControlStore.getState().activeSystem);

    const overflowFixture = buildValidCtrlProjFixture();
    overflowFixture.project = {
      projectId: 'overflow-gh',
      projectName: 'Overflow GH',
      inputOrigin: 'direct',
      directInputMode: 'GH_open_loop',
      G: { num: [1], den: [1, 1], hasSymbolicK: true, kMultiplier: 3 },
      gainK: 1e308,
      inputSignal: 'step',
    };

    expect(() => validateCtrlProjObject(overflowFixture)).toThrowError(CtrlProjValidationError);
    const result = useControlStore.getState().importProjectJson(JSON.stringify(overflowFixture));
    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/finito/i);
    expect(useControlStore.getState().activeSystem).toEqual(beforeSnapshot);
  });

  it('AUD-F1-04 (regresión OWASP A08, SEC-01): valida blockDiagram.nodes[].data.expression con el parser seguro manteniendo compatibilidad con TP3-Ej8', () => {
    // TP3-Ej8 con expresiones 'K/(s+1)', 's' y '0,1' debe pasar ida y vuelta .ctrlproj
    useControlStore.getState().loadPreset('TP3-Ej8');
    const tp3Json = useControlStore.getState().exportProjectJson();
    const parsedTp3 = parseCtrlProjJson(tp3Json);
    expect(parsedTp3.project.sourcePresetId).toBe('TP3-Ej8');
    expect(parsedTp3.project.blockDiagram?.nodes.length).toBeGreaterThanOrEqual(7);

    // Expresión vacía permitida y expresión con extraParams válido permitida
    const validDiagramFixture = buildValidCtrlProjFixture();
    validDiagramFixture.project.extraParams = { a: 5 };
    validDiagramFixture.project.blockDiagram = {
      nodes: [
        {
          id: 'blk-1',
          type: 'transfer-block',
          position: { x: 0, y: 0 },
          data: { kind: 'transfer-block', label: 'G1', expression: 'a/(s+4)' },
        },
        {
          id: 'blk-empty',
          type: 'transfer-block',
          position: { x: 100, y: 0 },
          data: { kind: 'transfer-block', label: 'Pendiente', expression: '' },
        },
      ],
      edges: [],
      hasDisturbanceN: false,
    };
    expect(validateCtrlProjObject(validDiagramFixture).project.blockDiagram?.nodes).toHaveLength(2);

    // Expresiones maliciosas o inválidas deben rechazarse con INVALID_BLOCK_EXPRESSION
    for (const badExpr of ['alert(1)', '<script>x</script>', 's^9+1', '1/0', 's^^2']) {
      const badFixture = buildValidCtrlProjFixture();
      badFixture.project.blockDiagram = {
        nodes: [
          {
            id: 'blk-bad',
            type: 'transfer-block',
            position: { x: 0, y: 0 },
            data: { kind: 'transfer-block', label: 'Malicioso', expression: badExpr },
          },
        ],
        edges: [],
        hasDisturbanceN: false,
      };
      expect(() => validateCtrlProjObject(badFixture)).toThrowError(CtrlProjValidationError);
    }
  });
});
