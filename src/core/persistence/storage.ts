import {
  parseCtrlProjJson,
  serializeCtrlProj,
  type CtrlProjFileV1,
} from './ctrlprojSchema';

export const STORAGE_KEY = 'tpa-control-workbench-v1';

export interface LoadPersistedResult {
  data: CtrlProjFileV1 | null;
  recoveredFromCorruption: boolean;
}

function resolveStorage(explicit?: Storage): Storage | null {
  if (explicit) {
    return explicit;
  }
  try {
    return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
}

/**
 * Guarda de forma segura el estado validado en localStorage (RF-02, SEC-03).
 */
export function savePersistedState(payload: CtrlProjFileV1, storage?: Storage): boolean {
  const target = resolveStorage(storage);
  if (!target) {
    return false;
  }
  try {
    const serialized = serializeCtrlProj(payload);
    target.setItem(STORAGE_KEY, serialized);
    return true;
  } catch {
    return false;
  }
}

/**
 * Lee y valida el estado persistido en localStorage.
 * Ante datos corruptos, alterados o fuera de esquema, limpia la clave y retorna null sin lanzar (SEC-03).
 */
export function loadPersistedState(storage?: Storage): LoadPersistedResult {
  const target = resolveStorage(storage);
  if (!target) {
    return { data: null, recoveredFromCorruption: false };
  }

  let raw: string | null;
  try {
    raw = target.getItem(STORAGE_KEY);
  } catch {
    return { data: null, recoveredFromCorruption: false };
  }

  if (!raw) {
    return { data: null, recoveredFromCorruption: false };
  }

  try {
    const data = parseCtrlProjJson(raw);
    return { data, recoveredFromCorruption: false };
  } catch {
    try {
      target.removeItem(STORAGE_KEY);
    } catch {
      // Ignora fallo secundario de limpieza si storage está bloqueado
    }
    return { data: null, recoveredFromCorruption: true };
  }
}

export function clearPersistedState(storage?: Storage): void {
  const target = resolveStorage(storage);
  if (!target) {
    return;
  }
  try {
    target.removeItem(STORAGE_KEY);
  } catch {
    // Sin acción si localStorage no está disponible
  }
}
