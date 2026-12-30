import { useMemo, useState } from 'react';
import { HelpTrigger } from '../../../../components/help/HelpTrigger';
import { KatexFormula } from '../../../../components/math/KatexFormula';
import type { RouthCell, RouthRow } from '../../../../core/math/types';

export interface RouthTableViewProps {
  rows: readonly RouthRow[];
  signChanges?: number;
  variable?: 's' | 'r';
  isParametric?: boolean;
  title?: string;
  helpTopicId?: string;
}

interface SelectedCellCoord {
  rowIdx: number;
  colIdx: number;
}

function getNumericSign(row: RouthRow): -1 | 0 | 1 {
  if (row.firstColLimitSign !== undefined && row.firstColLimitSign !== 0) {
    return row.firstColLimitSign;
  }
  if (row.replacedWithEpsilon) {
    return 1;
  }
  if (row.numericFirstCol !== undefined && Number.isFinite(row.numericFirstCol)) {
    if (row.numericFirstCol > 1e-10) {
      return 1;
    }
    if (row.numericFirstCol < -1e-10) {
      return -1;
    }
  }
  return 0;
}

function findDefaultSelection(rows: readonly RouthRow[]): SelectedCellCoord | null {
  for (let r = 0; r < rows.length; r += 1) {
    const cells = rows[r]?.cells ?? [];
    for (let c = 0; c < cells.length; c += 1) {
      if (cells[c]?.formulaLatex) {
        return { rowIdx: r, colIdx: c };
      }
    }
  }
  return null;
}

/**
 * Tabla interactiva de Routh-Hurwitz s^n..s^0 (o r^n..r^0) con inspección de operaciones
 * cruzadas `formulaLatex`, conteo de cambios de signo en 1.ª columna y marcas visuales de
 * Caso Especial 1 (ε → 0⁺) y Caso Especial 2 (dA/ds) (RF-13, RF-14, CU-08).
 */
export function RouthTableView({
  rows,
  signChanges,
  variable = 's',
  isParametric = false,
  title = 'Tabla de Routh-Hurwitz',
  helpTopicId = 'routh-hurwitz',
}: RouthTableViewProps) {
  const defaultSelection = findDefaultSelection(rows);
  const [manualSelection, setManualSelection] = useState<SelectedCellCoord | null>(null);

  const activeSelection: SelectedCellCoord | null =
    manualSelection && rows[manualSelection.rowIdx]?.cells[manualSelection.colIdx]?.formulaLatex
      ? manualSelection
      : defaultSelection;

  const selectedCell: RouthCell | undefined = activeSelection
    ? rows[activeSelection.rowIdx]?.cells[activeSelection.colIdx]
    : undefined;
  const selectedRowPower = activeSelection ? rows[activeSelection.rowIdx]?.power : undefined;

  const colCount = rows.reduce((max, row) => Math.max(max, row.cells.length), 0);

  const rowSigns = useMemo(() => {
    if (isParametric) {
      return rows.map(() => ({ sign: 0 as -1 | 0 | 1, changedFromPrev: false }));
    }
    let prevSign: -1 | 0 | 1 = 0;
    return rows.map((row) => {
      const sign = getNumericSign(row);
      const changedFromPrev = prevSign !== 0 && sign !== 0 && sign !== prevSign;
      if (sign !== 0) {
        prevSign = sign;
      }
      return { sign, changedFromPrev };
    });
  }, [rows, isParametric]);

  return (
    <section
      role="region"
      aria-label={title}
      className="space-y-3 rounded-xl border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] p-4 shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-sm font-semibold text-[var(--on-surface)]">{title}</h3>
          {!isParametric && signChanges !== undefined && (
            <span
              className={`rounded-md px-2.5 py-0.5 text-xs font-semibold ${
                signChanges === 0
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-red-50 text-red-800 border border-red-200'
              }`}
            >
              {signChanges === 1
                ? '1 cambio de signo en 1.ª columna'
                : `${signChanges} cambios de signo en 1.ª columna`}
            </span>
          )}
          {isParametric && (
            <span className="rounded-md border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-[var(--ctrl-gain)]">
              Tabla simbólica en K
            </span>
          )}
        </div>
        <HelpTrigger topicId={helpTopicId} align="right" />
      </div>

      <p className="text-xs text-[var(--on-surface-muted)]">
        Seleccioná cualquier celda calculada (con borde resaltable) para inspeccionar su operación
        cruzada exacta. La primera columna determina los cambios de signo.
      </p>

      <div className="overflow-x-auto rounded-lg border border-[var(--surface-outline-subtle)]">
        <table className="w-full min-w-[420px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[var(--surface-outline-subtle)] bg-[var(--surface-subtle)] text-[var(--on-surface-muted)]">
              <th scope="col" className="px-3 py-2 font-semibold">
                Potencia
              </th>
              {!isParametric && (
                <th scope="col" className="px-2.5 py-2 text-center font-semibold">
                  Signo 1.ª col.
                </th>
              )}
              {Array.from({ length: colCount }, (_, colIdx) => (
                <th
                  key={`col-head-${colIdx}`}
                  scope="col"
                  className={`px-3 py-2 font-semibold ${
                    colIdx === 0 ? 'bg-amber-50/70 text-[var(--ctrl-characteristic)]' : ''
                  }`}
                >
                  {colIdx === 0 ? '1.ª columna' : `Col. ${colIdx + 1}`}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--surface-outline-subtle)]">
            {rows.map((row, rowIdx) => {
              const signInfo = rowSigns[rowIdx] ?? { sign: 0, changedFromPrev: false };
              return (
                <tr
                  key={`routh-row-${row.power}-${rowIdx}`}
                  data-routh-power={row.power}
                  className={
                    row.replacedWithAuxDerivative
                      ? 'bg-red-50/40'
                      : row.replacedWithEpsilon
                        ? 'bg-amber-50/40'
                        : 'bg-[var(--surface-card)]'
                  }
                >
                  <th
                    scope="row"
                    className="whitespace-nowrap border-r border-[var(--surface-outline-subtle)] bg-[var(--surface-canvas)] px-3 py-2 font-semibold text-[var(--on-surface)]"
                  >
                    <div className="flex flex-wrap items-center gap-1.5">
                      <KatexFormula expression={`${variable}^${row.power}`} />
                      {row.replacedWithEpsilon && (
                        <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                          ε → 0⁺
                        </span>
                      )}
                      {row.replacedWithAuxDerivative && (
                        <span className="rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-bold text-red-900">
                          dA/ds · Caso 2
                        </span>
                      )}
                    </div>
                  </th>

                  {!isParametric && (
                    <td className="border-r border-[var(--surface-outline-subtle)] px-2.5 py-2 text-center">
                      <div className="flex flex-col items-center gap-0.5">
                        {signInfo.sign !== 0 ? (
                          <>
                            <span
                              className={`inline-flex h-5 w-5 items-center justify-center rounded-full font-mono text-xs font-bold ${
                                signInfo.sign > 0
                                  ? 'bg-emerald-100 text-emerald-900'
                                  : 'bg-red-100 text-red-900'
                              }`}
                              aria-label={signInfo.sign > 0 ? 'Signo positivo' : 'Signo negativo'}
                            >
                              {signInfo.sign > 0 ? '+' : '−'}
                            </span>
                            {row.numericFirstCol === undefined && !row.replacedWithEpsilon && (
                              <span className="font-mono text-[10px] text-[var(--on-surface-muted)]">
                                ε→0⁺
                              </span>
                            )}
                          </>
                        ) : (
                          <span className="font-mono text-[11px] text-[var(--on-surface-muted)]">
                            ε→0⁺
                          </span>
                        )}
                        {signInfo.changedFromPrev && (
                          <span className="rounded bg-red-100 px-1 py-0.5 text-[9px] font-bold uppercase text-red-800">
                            Cambio
                          </span>
                        )}
                      </div>
                    </td>
                  )}

                  {Array.from({ length: colCount }, (_, colIdx) => {
                    const cell = row.cells[colIdx];
                    if (!cell) {
                      return (
                        <td
                          key={`cell-${rowIdx}-${colIdx}`}
                          className="px-3 py-2 text-[var(--on-surface-muted)]"
                        >
                          0
                        </td>
                      );
                    }
                    const isFirstCol = colIdx === 0;
                    const isSelected =
                      activeSelection?.rowIdx === rowIdx && activeSelection?.colIdx === colIdx;
                    const isInspectable = Boolean(cell.formulaLatex);

                    return (
                      <td
                        key={`cell-${rowIdx}-${colIdx}`}
                        className={`px-2.5 py-2 align-middle ${
                          isFirstCol ? 'bg-amber-50/40 font-medium' : ''
                        }`}
                      >
                        {isInspectable ? (
                          <button
                            type="button"
                            aria-pressed={isSelected}
                            aria-label={`Inspeccionar operación cruzada de fila ${variable}^${row.power}, columna ${colIdx + 1}`}
                            onClick={() => setManualSelection({ rowIdx, colIdx })}
                            className={`inline-flex max-w-full items-center rounded-md border px-2 py-1 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--color-brand-primary)] ${
                              isSelected
                                ? 'border-[var(--color-brand-primary)] bg-blue-50/90 shadow-xs'
                                : 'border-transparent hover:border-[var(--surface-outline)] hover:bg-[var(--surface-subtle)]'
                            }`}
                          >
                            <KatexFormula expression={cell.latex} />
                          </button>
                        ) : (
                          <span className="inline-block px-1.5 py-1">
                            <KatexFormula expression={cell.latex} />
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {selectedCell?.formulaLatex && activeSelection && (
        <section
          role="region"
          aria-label="Detalle de operación cruzada"
          className="rounded-lg border border-blue-200/80 bg-blue-50/40 p-3.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[var(--color-brand-primary)]">
              Operación cruzada — Fila {variable}
              <sup>{selectedRowPower}</sup>, Columna {activeSelection.colIdx + 1}
            </p>
            <span className="text-[11px] text-[var(--on-surface-muted)]">
              Fórmula: (pivote · sup. der. − sup. izq. · inf. der.) / pivote
            </span>
          </div>
          <div className="mt-2 overflow-x-auto rounded-md border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] px-3 py-2">
            <KatexFormula
              displayMode
              expression={`${selectedCell.formulaLatex} = ${selectedCell.latex}`}
            />
          </div>
          {selectedCell.crossRefs && (
            <div className="mt-2 grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-4">
              <div className="rounded border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] px-2.5 py-1.5">
                <p className="text-[10px] font-semibold uppercase text-[var(--on-surface-muted)]">
                  Sup. izq.
                </p>
                <div className="mt-0.5 overflow-x-auto">
                  <KatexFormula expression={selectedCell.crossRefs.topLeft} />
                </div>
              </div>
              <div className="rounded border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] px-2.5 py-1.5">
                <p className="text-[10px] font-semibold uppercase text-[var(--on-surface-muted)]">
                  Sup. der.
                </p>
                <div className="mt-0.5 overflow-x-auto">
                  <KatexFormula expression={selectedCell.crossRefs.topRight} />
                </div>
              </div>
              <div className="rounded border border-amber-200 bg-amber-50/60 px-2.5 py-1.5">
                <p className="text-[10px] font-semibold uppercase text-[var(--ctrl-characteristic)]">
                  Pivote (inf. izq.)
                </p>
                <div className="mt-0.5 overflow-x-auto">
                  <KatexFormula expression={selectedCell.crossRefs.bottomLeft} />
                </div>
              </div>
              <div className="rounded border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] px-2.5 py-1.5">
                <p className="text-[10px] font-semibold uppercase text-[var(--on-surface-muted)]">
                  Inf. der.
                </p>
                <div className="mt-0.5 overflow-x-auto">
                  <KatexFormula expression={selectedCell.crossRefs.bottomRight} />
                </div>
              </div>
            </div>
          )}
        </section>
      )}
    </section>
  );
}
