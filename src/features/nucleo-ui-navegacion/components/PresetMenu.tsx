import { useEffect, useRef, useState } from 'react';
import { PRESETS_CATALOG, type PresetId } from '../../../data/presetsCatalog';
import { useControlStore } from '../../../store/useControlStore';

/**
 * Menú desplegable de los 12 ejercicios precargados obligatorios de cátedra (RF-02, CU-02).
 * Iconografía 100% SVG propia conforme a ADR-002.
 */
export function PresetMenu() {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const activePresetId = useControlStore((state) => state.activeSystem.sourcePresetId);
  const loadPreset = useControlStore((state) => state.loadPreset);

  useEffect(() => {
    if (!open) {
      return;
    }
    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleSelect = (presetId: PresetId) => {
    loadPreset(presetId);
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Ejemplos precargados de cátedra"
        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] px-2.5 py-1.5 text-xs font-medium text-[var(--on-surface)] transition-colors hover:bg-[var(--surface-subtle)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-primary)]"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className="h-4 w-4 text-[var(--color-brand-primary)]"
        >
          <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
        </svg>
        <span>Ejemplos</span>
        <span className="rounded bg-[var(--surface-subtle)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--on-surface-muted)]">
          {PRESETS_CATALOG.length}
        </span>
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Catálogo de 12 ejercicios de cátedra"
          className="absolute right-0 z-30 mt-1.5 max-h-96 w-80 overflow-y-auto rounded-xl border border-[var(--surface-outline)] bg-[var(--surface-card)] p-1.5 shadow-lg"
        >
          <p className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--on-surface-muted)]">
            Catálogo oficial (TP3 a TP8)
          </p>
          <div className="space-y-0.5">
            {PRESETS_CATALOG.map((preset) => {
              const isSelected = preset.id === activePresetId;
              return (
                <button
                  key={preset.id}
                  type="button"
                  role="menuitem"
                  onClick={() => handleSelect(preset.id)}
                  className={`flex w-full flex-col rounded-lg px-2.5 py-2 text-left transition-colors ${
                    isSelected
                      ? 'bg-blue-50 text-[var(--color-brand-primary)]'
                      : 'text-[var(--on-surface)] hover:bg-[var(--surface-subtle)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold">
                      {preset.id} · {preset.title}
                    </span>
                    <span className="rounded bg-[var(--surface-subtle)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--on-surface-muted)]">
                      {preset.category}
                    </span>
                  </div>
                  <span className="mt-0.5 text-[11px] text-[var(--on-surface-muted)]">
                    {preset.subtitle}
                  </span>
                  <span className="mt-0.5 font-mono text-[11px] text-[var(--on-surface)] opacity-80">
                    {preset.formulaSummary}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
