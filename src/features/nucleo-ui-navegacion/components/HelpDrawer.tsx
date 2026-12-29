import { useEffect, useState, type KeyboardEvent } from 'react';
import { ChartLegendBar } from '../../../components/charts/ChartLegendBar';
import { KatexFormula } from '../../../components/math/KatexFormula';
import {
  COMMON_ERRORS_AND_ALERTS,
  CONCEPTUAL_MAP_NODES,
  DAMPING_REGIME_ROWS,
  FORMULA_SECTIONS,
  HELP_TABS,
  LAPLACE_TABLE_ENTRIES,
  LAPLACE_VACIO_04_NOTE,
  RESPONSE_DEFINITIONS,
  SCREEN_GUIDES,
  getHelpTopic,
  subscribeHelpOpenRequest,
  type HelpTabId,
  type ScreenGuideId,
} from '../../../data/helpContent';
import { useControlStore } from '../../../store/useControlStore';

/**
 * Botón flotante persistente en esquina inferior derecha + panel lateral de ayuda contextual
 * con 4 pestañas cerradas (RF-05, CU-04, RNF-03, RNF-04, SEC-02).
 * Abrir, navegar o cerrar el panel nunca modifica el estado del cálculo en curso.
 */
export function HelpDrawer() {
  const mode = useControlStore((state) => state.ui.mode);
  const activeModule = useControlStore((state) => state.ui.activeModule);
  const activeSimulationModule = useControlStore((state) => state.ui.activeSimulationModule);
  const helpDrawerOpen = useControlStore((state) => state.ui.helpDrawerOpen);
  const setHelpDrawerOpen = useControlStore((state) => state.setHelpDrawerOpen);

  const [activeTab, setActiveTab] = useState<HelpTabId>('guide');
  const [highlightedTopicId, setHighlightedTopicId] = useState<string | null>(null);
  const [expandedMapNodeId, setExpandedMapNodeId] = useState<string | null>('map-radiografia');
  const [formulaFilter, setFormulaFilter] = useState<string>('all');

  useEffect(() => {
    return subscribeHelpOpenRequest((request) => {
      if (request.tab) {
        setActiveTab(request.tab);
      }
      if (request.topicId) {
        setHighlightedTopicId(request.topicId);
        const topic = getHelpTopic(request.topicId);
        if (topic?.drawerTab === 'formula') {
          setFormulaFilter('all');
        }
      } else {
        setHighlightedTopicId(null);
      }
    });
  }, []);

  useEffect(() => {
    if (!helpDrawerOpen) {
      return;
    }

    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        setHelpDrawerOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [helpDrawerOpen, setHelpDrawerOpen]);

  const currentGuideId: ScreenGuideId =
    mode === 'landing'
      ? 'landing'
      : mode === 'academic'
        ? activeModule
        : activeSimulationModule;
  const currentGuide = SCREEN_GUIDES[currentGuideId] ?? SCREEN_GUIDES.landing;

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') {
      return;
    }
    event.preventDefault();
    const delta = event.key === 'ArrowRight' ? 1 : -1;
    const nextIndex = (currentIndex + delta + HELP_TABS.length) % HELP_TABS.length;
    const nextTab = HELP_TABS[nextIndex];
    if (nextTab) {
      setActiveTab(nextTab.id);
    }
  };

  const openTopicFromGuide = (topicId: string) => {
    const topic = getHelpTopic(topicId);
    if (!topic) {
      return;
    }
    setActiveTab(topic.drawerTab);
    setHighlightedTopicId(topic.id);
    if (topic.drawerTab === 'formula') {
      setFormulaFilter('all');
    }
  };

  const visibleFormulaSections =
    formulaFilter === 'all'
      ? FORMULA_SECTIONS
      : FORMULA_SECTIONS.filter((section) => section.id === formulaFilter);

  const showDefinitionsBlock = formulaFilter === 'all' || formulaFilter === 'definiciones';
  const showLaplaceTableBlock = formulaFilter === 'all' || formulaFilter === 'laplace-residuos';
  const showDampingTableBlock = formulaFilter === 'all' || formulaFilter === 'respuesta-transitoria';
  const showVisualConventionsBlock =
    formulaFilter === 'all' || formulaFilter === 'convenciones-visuales';

  const mandatoryAlerts = COMMON_ERRORS_AND_ALERTS.filter(
    (item) => item.category === 'alerta-obligatoria'
  );
  const courseErrata = COMMON_ERRORS_AND_ALERTS.filter(
    (item) => item.category === 'errata-catedra'
  );
  const frequentErrors = COMMON_ERRORS_AND_ALERTS.filter(
    (item) => item.category === 'error-frecuente'
  );

  return (
    <>
      {/* Botón flotante persistente en la esquina inferior derecha (RF-05) */}
      <button
        type="button"
        onClick={() => setHelpDrawerOpen(!helpDrawerOpen)}
        aria-label={helpDrawerOpen ? 'Cerrar ayuda contextual' : 'Abrir ayuda contextual'}
        aria-expanded={helpDrawerOpen}
        aria-controls="contextual-help-drawer"
        className="fixed right-5 bottom-5 z-40 inline-flex items-center gap-2 rounded-full bg-[var(--color-brand-primary)] px-4 py-2.5 text-sm font-semibold text-white shadow-lg transition-all hover:bg-[var(--color-brand-primary-hover)] hover:shadow-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-primary)] print:hidden"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.1}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className="h-4 w-4 shrink-0"
        >
          <circle cx="12" cy="12" r="10" />
          <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
          <line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
        <span>Ayuda</span>
      </button>

      {helpDrawerOpen && (
        <>
          {/* Fondo semitransparente para cierre rápido sin bloquear controles en tablet (768px) */}
          <div
            aria-hidden="true"
            onClick={() => setHelpDrawerOpen(false)}
            className="fixed inset-0 z-40 bg-slate-900/35 backdrop-blur-[1px] print:hidden"
          />

          <aside
            id="contextual-help-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Panel de ayuda contextual"
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-lg flex-col border-l border-[var(--surface-outline)] bg-[var(--surface-card)] text-[var(--on-surface)] shadow-2xl sm:w-[28rem] md:w-[32rem] print:hidden"
          >
            {/* Cabecera sticky del drawer */}
            <div className="flex items-start justify-between gap-3 border-b border-[var(--surface-outline-subtle)] bg-[var(--surface-canvas)] px-5 py-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-blue-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--color-brand-primary)]">
                    RF-05
                  </span>
                  <h2 className="truncate text-base font-bold text-[var(--on-surface)]">
                    Ayuda contextual y manual
                  </h2>
                </div>
                <p className="mt-0.5 truncate text-xs text-[var(--on-surface-muted)]">
                  Tecnologías para la Automatización (ex Teoría de Control)
                </p>
              </div>

              <button
                type="button"
                onClick={() => setHelpDrawerOpen(false)}
                aria-label="Cerrar panel de ayuda"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] text-[var(--on-surface-muted)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--on-surface)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-primary)]"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  className="h-4 w-4"
                >
                  <path d="M18 6 6 18" />
                  <path d="m6 6 12 12" />
                </svg>
              </button>
            </div>

            {/* Selector de las 4 pestañas cerradas de RF-05 */}
            <div
              role="tablist"
              aria-label="Secciones de ayuda contextual"
              className="grid grid-cols-2 gap-1 border-b border-[var(--surface-outline-subtle)] bg-[var(--surface-subtle)] p-2 sm:grid-cols-4"
            >
              {HELP_TABS.map((tab, index) => {
                const isSelected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    id={`help-tab-${tab.id}`}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    aria-controls={`help-tabpanel-${tab.id}`}
                    tabIndex={isSelected ? 0 : -1}
                    onClick={() => setActiveTab(tab.id)}
                    onKeyDown={(event) => handleTabKeyDown(event, index)}
                    title={tab.label}
                    className={`rounded-lg px-2.5 py-2 text-center text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--color-brand-primary)] ${
                      isSelected
                        ? 'bg-[var(--surface-card)] text-[var(--color-brand-primary)] shadow-xs'
                        : 'text-[var(--on-surface-muted)] hover:text-[var(--on-surface)]'
                    }`}
                  >
                    <span className="sr-only">{tab.label}</span>
                    <span aria-hidden="true">{tab.shortLabel}</span>
                  </button>
                );
              })}
            </div>

            {/* Contenido desplazable de la pestaña activa */}
            <div
              id={`help-tabpanel-${activeTab}`}
              role="tabpanel"
              aria-labelledby={`help-tab-${activeTab}`}
              className="min-h-0 flex-1 overflow-y-auto px-5 py-4"
            >
              {/* PESTAÑA 1: GUÍA DE PANTALLA ACTUAL */}
              {activeTab === 'guide' && (
                <div className="space-y-4">
                  <div className="rounded-xl border border-blue-200/70 bg-blue-50/40 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-md bg-blue-100 px-2 py-0.5 text-[11px] font-semibold text-[var(--color-brand-primary)]">
                        {currentGuide.badge}
                      </span>
                      <span className="font-mono text-[10px] text-[var(--on-surface-muted)]">
                        {currentGuide.relatedRf}
                      </span>
                    </div>
                    <h3 className="mt-2 text-sm font-bold text-[var(--on-surface)]">
                      {currentGuide.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--on-surface-muted)]">
                      {currentGuide.overview}
                    </p>
                  </div>

                  <section aria-label="Pasos sugeridos en esta vista" className="space-y-2">
                    <h4 className="text-xs font-semibold uppercase tracking-wide text-[var(--on-surface-muted)]">
                      Cómo trabajar en esta pantalla
                    </h4>
                    <ol className="space-y-2">
                      {currentGuide.steps.map((step, idx) => (
                        <li
                          key={step}
                          className="flex items-start gap-2.5 rounded-lg border border-[var(--surface-outline-subtle)] bg-[var(--surface-canvas)] p-3 text-xs leading-relaxed text-[var(--on-surface)]"
                        >
                          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-50 font-mono text-[11px] font-bold text-[var(--color-brand-primary)]">
                            {idx + 1}
                          </span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ol>
                  </section>

                  {currentGuide.keyConcepts.length > 0 && (
                    <section aria-label="Accesos rápidos al formulario" className="space-y-2">
                      <h4 className="text-xs font-semibold uppercase tracking-wide text-[var(--on-surface-muted)]">
                        Conceptos relacionados
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {currentGuide.keyConcepts.map((concept) => (
                          <button
                            key={concept.topicId}
                            type="button"
                            onClick={() => openTopicFromGuide(concept.topicId)}
                            className="rounded-lg border border-[var(--surface-outline)] bg-[var(--surface-card)] px-2.5 py-1.5 text-xs font-medium text-[var(--on-surface)] transition-colors hover:border-[var(--color-brand-primary)] hover:bg-blue-50 hover:text-[var(--color-brand-primary)]"
                          >
                            {concept.label}
                          </button>
                        ))}
                      </div>
                    </section>
                  )}

                  <section aria-label="Referencias gráficas rápidas" className="space-y-2">
                    <h4 className="text-xs font-semibold uppercase tracking-wide text-[var(--on-surface-muted)]">
                      Leyenda oficial de gráficos (SRS Sec. 2.2)
                    </h4>
                    <ChartLegendBar variant="both" />
                  </section>
                </div>
              )}

              {/* PESTAÑA 2: FORMULARIO OFICIAL DE CÁTEDRA */}
              {activeTab === 'formula' && (
                <div className="space-y-5">
                  {/* Filtros rápidos de sección */}
                  <div className="flex flex-wrap gap-1.5" aria-label="Filtrar formulario">
                    {[
                      { id: 'all', label: 'Todo' },
                      { id: 'definiciones', label: 'Definiciones' },
                      { id: 'laplace-residuos', label: 'Laplace' },
                      { id: 'routh-hurwitz', label: 'Routh' },
                      { id: 'lgr-7-reglas', label: '7 Reglas LGR' },
                      { id: 'respuesta-transitoria', label: 'Transitoria' },
                      { id: 'estrategias-control', label: 'Controladores' },
                      { id: 'convenciones-visuales', label: 'Colores' },
                    ].map((pill) => (
                      <button
                        key={pill.id}
                        type="button"
                        onClick={() => setFormulaFilter(pill.id)}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                          formulaFilter === pill.id
                            ? 'bg-[var(--color-brand-primary)] text-white'
                            : 'bg-[var(--surface-subtle)] text-[var(--on-surface-muted)] hover:text-[var(--on-surface)]'
                        }`}
                      >
                        {pill.label}
                      </button>
                    ))}
                  </div>

                  {/* Definición corregida de respuesta transitoria y estacionaria (RF-05, SRS Sec. 7) */}
                  {showDefinitionsBlock && (
                    <section
                      aria-label="Definición de respuesta transitoria y estacionaria"
                      className={`space-y-2.5 rounded-xl border border-[var(--surface-outline-subtle)] bg-[var(--surface-canvas)] p-3.5 ${
                        highlightedTopicId === 'respuesta-transitoria-estacionaria'
                          ? 'ring-2 ring-[var(--color-brand-primary)]'
                          : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-xs font-bold uppercase tracking-wide text-[var(--on-surface)]">
                          Respuesta transitoria vs. estacionaria
                        </h3>
                        <span className="font-mono text-[10px] text-[var(--on-surface-muted)]">
                          RF-05 · SRS Sec. 7
                        </span>
                      </div>

                      <div className="space-y-2">
                        <article className="rounded-lg border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] p-3">
                          <h4 className="text-xs font-semibold text-[var(--ctrl-temporal)]">
                            {RESPONSE_DEFINITIONS.transient.title}
                          </h4>
                          <p className="mt-1 text-xs leading-relaxed text-[var(--on-surface)]">
                            {RESPONSE_DEFINITIONS.transient.definition}
                          </p>
                          <div className="mt-1.5 overflow-x-auto">
                            <KatexFormula expression={RESPONSE_DEFINITIONS.transient.latex} />
                          </div>
                        </article>

                        <article className="rounded-lg border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] p-3">
                          <h4 className="text-xs font-semibold text-[var(--ctrl-gain)]">
                            {RESPONSE_DEFINITIONS.steadyState.title}
                          </h4>
                          <p className="mt-1 text-xs leading-relaxed text-[var(--on-surface)]">
                            {RESPONSE_DEFINITIONS.steadyState.definition}
                          </p>
                          <div className="mt-1.5 overflow-x-auto">
                            <KatexFormula expression={RESPONSE_DEFINITIONS.steadyState.latex} />
                          </div>
                        </article>
                      </div>

                      <p className="rounded-lg border border-amber-200 bg-amber-50/70 p-2.5 text-[11px] leading-snug text-amber-950">
                        {RESPONSE_DEFINITIONS.errataNote}
                      </p>
                    </section>
                  )}

                  {/* Tabla de Transformadas de Laplace (entradas 1..11 + nota VACÍO-04) */}
                  {showLaplaceTableBlock && (
                    <section
                      aria-label="Tabla de Transformadas de Laplace"
                      className="space-y-2.5 rounded-xl border border-[var(--surface-outline-subtle)] bg-[var(--surface-canvas)] p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-xs font-bold uppercase tracking-wide text-[var(--on-surface)]">
                          Tabla de Transformadas de Laplace (1 a 11)
                        </h3>
                        <span className="font-mono text-[10px] text-[var(--on-surface-muted)]">
                          RF-05 · RF-11
                        </span>
                      </div>

                      <div className="overflow-x-auto rounded-lg border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)]">
                        <table className="w-full border-collapse text-left text-xs">
                          <thead>
                            <tr className="border-b border-[var(--surface-outline-subtle)] bg-[var(--surface-subtle)] text-[11px] text-[var(--on-surface-muted)]">
                              <th className="px-2.5 py-2 font-semibold">#</th>
                              <th className="px-2.5 py-2 font-semibold">Función f(t)</th>
                              <th className="px-2.5 py-2 font-semibold">Transformada F(s)</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[var(--surface-outline-subtle)]">
                            {LAPLACE_TABLE_ENTRIES.map((entry) => (
                              <tr key={entry.index}>
                                <td className="px-2.5 py-2 font-mono text-[11px] text-[var(--on-surface-muted)]">
                                  {entry.index}
                                </td>
                                <td className="px-2.5 py-2">
                                  <div className="font-medium text-[var(--on-surface)]">
                                    <KatexFormula expression={entry.timeLatex} />
                                  </div>
                                  <div className="text-[10px] text-[var(--on-surface-muted)]">
                                    {entry.name}
                                  </div>
                                </td>
                                <td className="px-2.5 py-2">
                                  <KatexFormula expression={entry.laplaceLatex} />
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      <p className="rounded-lg border border-blue-200 bg-blue-50/60 p-2.5 text-[11px] leading-snug text-slate-800">
                        {LAPLACE_VACIO_04_NOTE}
                      </p>
                    </section>
                  )}

                  {/* Secciones del formulario oficial */}
                  {visibleFormulaSections.map((section) => (
                    <section key={section.id} aria-label={section.title} className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-xs font-bold uppercase tracking-wide text-[var(--on-surface)]">
                          {section.title}
                        </h3>
                        <span className="font-mono text-[10px] text-[var(--on-surface-muted)]">
                          {section.rfRef}
                        </span>
                      </div>

                      <div className="space-y-2">
                        {section.items.map((item) => {
                          const isHighlighted = highlightedTopicId === item.topicId;
                          return (
                            <article
                              key={`${section.id}-${item.topicId}-${item.title}`}
                              className={`rounded-lg border border-[var(--surface-outline-subtle)] bg-[var(--surface-canvas)] p-3 ${
                                isHighlighted ? 'ring-2 ring-[var(--color-brand-primary)]' : ''
                              }`}
                            >
                              <h4 className="text-xs font-semibold text-[var(--on-surface)]">
                                {item.title}
                              </h4>
                              {item.latex && (
                                <div className="mt-1.5 overflow-x-auto rounded-md bg-[var(--surface-card)] px-2.5 py-2 text-xs">
                                  <KatexFormula displayMode expression={item.latex} />
                                </div>
                              )}
                              <p className="mt-1.5 text-xs leading-relaxed text-[var(--on-surface-muted)]">
                                {item.description}
                              </p>
                              {item.note && (
                                <p className="mt-1 text-[11px] font-medium text-[var(--ctrl-geometric)]">
                                  {item.note}
                                </p>
                              )}
                            </article>
                          );
                        })}
                      </div>
                    </section>
                  ))}

                  {/* Tabla de regímenes de amortiguamiento según ζ */}
                  {showDampingTableBlock && (
                    <section
                      aria-label="Tabla de regímenes según ζ"
                      className="space-y-2 rounded-xl border border-[var(--surface-outline-subtle)] bg-[var(--surface-canvas)] p-3.5"
                    >
                      <h3 className="text-xs font-bold uppercase tracking-wide text-[var(--on-surface)]">
                        Regímenes según el factor de amortiguamiento ζ
                      </h3>
                      <div className="overflow-x-auto rounded-lg border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)]">
                        <table className="w-full border-collapse text-left text-xs">
                          <thead>
                            <tr className="border-b border-[var(--surface-outline-subtle)] bg-[var(--surface-subtle)] text-[11px] text-[var(--on-surface-muted)]">
                              <th className="px-2.5 py-2 font-semibold">ζ</th>
                              <th className="px-2.5 py-2 font-semibold">Régimen y polos</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[var(--surface-outline-subtle)]">
                            {DAMPING_REGIME_ROWS.map((row) => (
                              <tr key={row.condition}>
                                <td className="whitespace-nowrap px-2.5 py-2 font-mono text-[11px] font-semibold text-[var(--ctrl-geometric)]">
                                  {row.condition}
                                </td>
                                <td className="px-2.5 py-2">
                                  <p className="font-semibold text-[var(--on-surface)]">
                                    {row.regime}
                                  </p>
                                  <p className="text-[11px] text-[var(--on-surface-muted)]">
                                    {row.poles} · {row.observation}
                                  </p>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </section>
                  )}

                  {/* Convenciones de color y símbolos SRS Sec. 2.2 */}
                  {showVisualConventionsBlock && (
                    <section
                      aria-label="Convenciones visuales de cátedra"
                      className={`space-y-2 ${
                        highlightedTopicId === 'convencion-colores'
                          ? 'rounded-xl ring-2 ring-[var(--color-brand-primary)] p-1'
                          : ''
                      }`}
                    >
                      <h3 className="text-xs font-bold uppercase tracking-wide text-[var(--on-surface)]">
                        Código de colores y símbolos (SRS Sec. 2.2)
                      </h3>
                      <ChartLegendBar
                        variant="both"
                        note="Sincronizado entre ecuaciones KaTeX, plano s y respuesta temporal."
                      />
                    </section>
                  )}
                </div>
              )}

              {/* PESTAÑA 3: MAPA CONCEPTUAL DE CONEXIONES ENTRE MÓDULOS */}
              {activeTab === 'map' && (
                <div className="space-y-3">
                  <p className="text-xs leading-relaxed text-[var(--on-surface-muted)]">
                    Recorrido conceptual de la asignatura: cada bloque indica qué expresiones
                    matemáticas produce y hacia qué módulos fluyen (sin modificar el sistema activo).
                  </p>

                  <ol className="space-y-2">
                    {CONCEPTUAL_MAP_NODES.map((node, index) => {
                      const isExpanded = expandedMapNodeId === node.id;
                      return (
                        <li key={node.id} className="space-y-2">
                          <div className="rounded-xl border border-[var(--surface-outline-subtle)] bg-[var(--surface-canvas)] transition-colors">
                            <button
                              type="button"
                              aria-expanded={isExpanded}
                              onClick={() =>
                                setExpandedMapNodeId(isExpanded ? null : node.id)
                              }
                              className="flex w-full items-start justify-between gap-2.5 px-3.5 py-3 text-left"
                            >
                              <div className="flex min-w-0 items-start gap-2.5">
                                <span className="mt-0.5 rounded bg-blue-50 px-1.5 py-0.5 font-mono text-[11px] font-bold text-[var(--color-brand-primary)]">
                                  {node.order}
                                </span>
                                <div className="min-w-0">
                                  <p className="text-xs font-bold text-[var(--on-surface)]">
                                    {node.title}
                                  </p>
                                  <p className="mt-0.5 text-[11px] text-[var(--on-surface-muted)]">
                                    {node.subtitle}
                                  </p>
                                </div>
                              </div>
                              <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth={2}
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                                className={`mt-1 h-4 w-4 shrink-0 text-[var(--on-surface-muted)] transition-transform ${
                                  isExpanded ? 'rotate-180' : ''
                                }`}
                              >
                                <path d="m6 9 6 6 6-6" />
                              </svg>
                            </button>

                            {isExpanded && (
                              <div className="space-y-2 border-t border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] px-3.5 py-3 text-xs">
                                <p className="leading-relaxed text-[var(--on-surface)]">
                                  {node.summary}
                                </p>
                                {node.latex && (
                                  <div className="overflow-x-auto rounded-md bg-[var(--surface-subtle)] px-2.5 py-1.5">
                                    <KatexFormula displayMode expression={node.latex} />
                                  </div>
                                )}
                                <p className="text-[11px] text-[var(--on-surface-muted)]">
                                  <strong className="text-[var(--on-surface)]">Produce:</strong>{' '}
                                  {node.transfersOut}
                                </p>
                                <p className="text-[11px] text-[var(--on-surface-muted)]">
                                  <strong className="text-[var(--on-surface)]">Conecta con:</strong>{' '}
                                  {node.connectsTo.join(' · ')}
                                </p>
                                <p className="font-mono text-[10px] text-[var(--color-brand-primary)]">
                                  {node.rfRef}
                                </p>
                              </div>
                            )}
                          </div>

                          {index < CONCEPTUAL_MAP_NODES.length - 1 && (
                            <div className="flex justify-center" aria-hidden="true">
                              <svg
                                viewBox="0 0 24 18"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth={2}
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                className="h-4 w-5 text-[var(--surface-outline)]"
                              >
                                <path d="M12 2v12" />
                                <path d="m8 10 4 4 4-4" />
                              </svg>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ol>
                </div>
              )}

              {/* PESTAÑA 4: ERRORES FRECUENTES Y ALERTAS PEDAGÓGICAS */}
              {activeTab === 'alerts' && (
                <div className="space-y-5">
                  <section aria-label="Alertas pedagógicas obligatorias" className="space-y-2.5">
                    <h3 className="text-xs font-bold uppercase tracking-wide text-amber-900">
                      Alertas pedagógicas obligatorias (SRS Sec. 2.3)
                    </h3>
                    <div className="space-y-2.5">
                      {mandatoryAlerts.map((item) => {
                        const isHighlighted = highlightedTopicId === item.topicId;
                        return (
                          <article
                            key={item.id}
                            className={`rounded-xl border border-amber-200 bg-amber-50/50 p-3.5 ${
                              isHighlighted ? 'ring-2 ring-[var(--color-brand-primary)]' : ''
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-1.5">
                              <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-950">
                                {item.categoryLabel}
                              </span>
                              <span className="font-mono text-[10px] text-amber-900/80">
                                {item.sourceRef}
                              </span>
                            </div>
                            <h4 className="mt-1.5 text-xs font-bold text-[var(--on-surface)]">
                              {item.title}
                            </h4>
                            <p className="mt-1 text-xs text-[var(--on-surface-muted)]">
                              <strong className="text-red-700">Error habitual:</strong>{' '}
                              {item.wrongIdea}
                            </p>
                            <p className="mt-1 text-xs leading-relaxed text-[var(--on-surface)]">
                              <strong className="text-emerald-800">Criterio correcto:</strong>{' '}
                              {item.correctRule}
                            </p>
                            {item.latex && (
                              <div className="mt-2 overflow-x-auto rounded-md bg-[var(--surface-card)] px-2.5 py-1.5 text-xs">
                                <KatexFormula displayMode expression={item.latex} />
                              </div>
                            )}
                          </article>
                        );
                      })}
                    </div>
                  </section>

                  <section aria-label="Correcciones al material de cátedra" className="space-y-2.5">
                    <h3 className="text-xs font-bold uppercase tracking-wide text-[var(--color-brand-primary)]">
                      Correcciones verificadas al material de cátedra (SRS Sec. 7)
                    </h3>
                    <div className="space-y-2.5">
                      {courseErrata.map((item) => {
                        const isHighlighted = highlightedTopicId === item.topicId;
                        return (
                          <article
                            key={item.id}
                            className={`rounded-xl border border-blue-200 bg-blue-50/40 p-3.5 ${
                              isHighlighted ? 'ring-2 ring-[var(--color-brand-primary)]' : ''
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-1.5">
                              <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-semibold text-[var(--color-brand-primary)]">
                                {item.categoryLabel}
                              </span>
                              <span className="font-mono text-[10px] text-[var(--on-surface-muted)]">
                                {item.sourceRef}
                              </span>
                            </div>
                            <h4 className="mt-1.5 text-xs font-bold text-[var(--on-surface)]">
                              {item.title}
                            </h4>
                            <p className="mt-1 text-xs text-[var(--on-surface-muted)]">
                              <strong className="text-red-700">En la diapositiva:</strong>{' '}
                              {item.wrongIdea}
                            </p>
                            <p className="mt-1 text-xs leading-relaxed text-[var(--on-surface)]">
                              <strong className="text-emerald-800">Correcto:</strong>{' '}
                              {item.correctRule}
                            </p>
                          </article>
                        );
                      })}
                    </div>
                  </section>

                  <section aria-label="Otros errores frecuentes" className="space-y-2.5">
                    <h3 className="text-xs font-bold uppercase tracking-wide text-[var(--on-surface-muted)]">
                      Errores frecuentes de resolución
                    </h3>
                    <div className="space-y-2.5">
                      {frequentErrors.map((item) => {
                        const isHighlighted = highlightedTopicId === item.topicId;
                        return (
                          <article
                            key={item.id}
                            className={`rounded-xl border border-[var(--surface-outline-subtle)] bg-[var(--surface-canvas)] p-3.5 ${
                              isHighlighted ? 'ring-2 ring-[var(--color-brand-primary)]' : ''
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-1.5">
                              <span className="rounded bg-[var(--surface-subtle)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--on-surface-muted)]">
                                {item.categoryLabel}
                              </span>
                              <span className="font-mono text-[10px] text-[var(--on-surface-muted)]">
                                {item.sourceRef}
                              </span>
                            </div>
                            <h4 className="mt-1.5 text-xs font-bold text-[var(--on-surface)]">
                              {item.title}
                            </h4>
                            <p className="mt-1 text-xs text-[var(--on-surface-muted)]">
                              <strong className="text-red-700">Evitar:</strong> {item.wrongIdea}
                            </p>
                            <p className="mt-1 text-xs leading-relaxed text-[var(--on-surface)]">
                              <strong className="text-emerald-800">Aplicar:</strong>{' '}
                              {item.correctRule}
                            </p>
                            {item.latex && (
                              <div className="mt-2 overflow-x-auto rounded-md bg-[var(--surface-card)] px-2.5 py-1.5 text-xs">
                                <KatexFormula displayMode expression={item.latex} />
                              </div>
                            )}
                          </article>
                        );
                      })}
                    </div>
                  </section>
                </div>
              )}
            </div>
          </aside>
        </>
      )}
    </>
  );
}
