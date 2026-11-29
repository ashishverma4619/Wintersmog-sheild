import { memo, useState } from 'react';
import {
  AlertTriangle,
  BrainCircuit,
  Calendar,
  Copy,
  GitCommit,
  PlayCircle,
  Printer,
  Sparkles,
  Sun,
} from 'lucide-react';
import { motion } from 'motion/react';
import { PRESET_SCENARIOS } from '../data/smogEngine';
import { ActionStepCard } from './shared/ActionStepCard';
import { GeminiErrorBanner } from './shared/GeminiErrorBanner';
import { ImpactLedgerContent } from './shared/ImpactLedgerContent';
import type { ActionPlan, EngineMode, GoalMode, ScenarioId } from '../types/smog';

interface ResponseEngineViewProps {
  plan: ActionPlan;
  activeGoalMode: GoalMode;
  activeScenarioId: ScenarioId | null;
  engineMode: EngineMode;
  completedIds: Record<string, boolean>;
  isGenerating: boolean;
  errorMsg: string | null;
  onSelectGoalMode: (mode: GoalMode) => void;
  onSelectPreset: (id: ScenarioId) => void;
  onChangeEngineMode: (mode: EngineMode) => void;
  onToggleComplete: (id: string) => void;
  onCopyLedger: () => void;
  onPrintLedger: () => void;
  onFallbackToRuleEngine: () => void;
}

const MODE_TABS: Array<{ mode: GoalMode; label: string; image: string; caption: string }> = [
  {
    mode: 'routine',
    label: '1. Daily Routine Planner',
    image: '/src/assets/images/hero_inversion_cityscape_1795963131317.jpg',
    caption: 'Synchronizes commutes & walks around inversion peaks',
  },
  {
    mode: 'iaq_lab',
    label: '2. IAQ Hack Lab',
    image: '/src/assets/images/purifier_hepa_sanctuary_1795963132369.jpg',
    caption: 'Positive clean-room sealing & HEPA recirculation',
  },
  {
    mode: 'sustainable_swaps',
    label: '3. Sustainable Swaps',
    image: '/src/assets/images/solar_dispersion_sky_1795963132719.jpg',
    caption: 'Zero-idling transit & afternoon ventilation',
  },
];

export const ResponseEngineView = memo(function ResponseEngineView({
  plan,
  activeGoalMode,
  activeScenarioId,
  engineMode,
  completedIds,
  isGenerating,
  errorMsg,
  onSelectGoalMode,
  onSelectPreset,
  onChangeEngineMode,
  onToggleComplete,
  onCopyLedger,
  onPrintLedger,
  onFallbackToRuleEngine,
}: ResponseEngineViewProps) {
  const [failedThumbs, setFailedThumbs] = useState<Record<string, boolean>>({});

  return (
    <div className="space-y-6">
      {errorMsg && <GeminiErrorBanner message={errorMsg} onFallback={onFallbackToRuleEngine} />}

      {/* Engine Control Strip & Scenario Switcher */}
      <section className="bg-gradient-to-br from-white via-slate-50/70 to-emerald-50/30 rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-xs no-print">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
              <span className="font-bold text-emerald-800">Active Synthesis Pipeline</span>
              <span aria-hidden="true">·</span>
              <span>Select strategy mode or scenario to execute through the Master Prompt rules</span>
            </div>
            <p className="text-sm font-semibold text-slate-900 mt-1">
              Simulate or generate comprehensive winter pollution response strategies:
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Engine Mode Toggle */}
            <div className="flex items-center bg-white p-1 rounded-xl border border-slate-200 shadow-xs">
              <button
                type="button"
                aria-pressed={engineMode === 'rule_engine'}
                onClick={() => onChangeEngineMode('rule_engine')}
                className={`px-2.5 py-1.5 rounded-lg text-xs transition cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                  engineMode === 'rule_engine'
                    ? 'bg-slate-900 text-white font-bold'
                    : 'text-slate-600 hover:text-slate-900 font-medium'
                }`}
              >
                Rule-Engine
              </button>
              <button
                type="button"
                aria-pressed={engineMode === 'gemini_live'}
                onClick={() => onChangeEngineMode('gemini_live')}
                className={`px-2.5 py-1.5 rounded-lg text-xs transition flex items-center gap-1 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 ${
                  engineMode === 'gemini_live'
                    ? 'bg-indigo-600 text-white font-bold'
                    : 'text-slate-600 hover:text-slate-900 font-medium'
                }`}
              >
                <Sparkles className="w-3 h-3" aria-hidden="true" />
                <span>Gemini AI</span>
              </button>
            </div>

            {/* Mode Select Tabs */}
            <div
              role="tablist"
              aria-label="Response strategy mode"
              className="flex items-center bg-white p-1 rounded-xl border border-slate-200 shadow-xs overflow-x-auto"
            >
              {MODE_TABS.map((tab) => {
                const active = activeGoalMode === tab.mode;
                return (
                  <button
                    key={tab.mode}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => onSelectGoalMode(tab.mode)}
                    className={`px-3 py-1.5 rounded-lg text-xs transition cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                      active
                        ? 'font-bold bg-emerald-600 text-white shadow-xs'
                        : 'font-semibold text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Interactive Visual Strategy Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-4 border-t border-slate-200/80 mt-4">
          {MODE_TABS.map((tab) => {
            const isSelected = activeGoalMode === tab.mode;
            return (
              <motion.button
                key={tab.mode}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelectGoalMode(tab.mode)}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.99 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className={`group relative overflow-hidden rounded-xl border text-left transition-colors cursor-pointer bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                  isSelected
                    ? 'border-emerald-500 ring-1 ring-emerald-500/30 shadow-xs'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-3 p-2.5">
                  <div className="w-16 h-12 rounded-lg overflow-hidden bg-slate-100 shrink-0 border border-slate-200 flex items-center justify-center">
                    {failedThumbs[tab.mode] ? (
                      <Sun className="w-5 h-5 text-emerald-600" aria-hidden="true" />
                    ) : (
                      <img
                        src={tab.image}
                        alt={tab.label}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        onError={() => setFailedThumbs((prev) => ({ ...prev, [tab.mode]: true }))}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className={`text-xs font-bold truncate ${isSelected ? 'text-emerald-800' : 'text-slate-900'}`}>
                      {tab.label}
                    </div>
                    <div className="text-[11px] text-slate-600 truncate mt-0.5">{tab.caption}</div>
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>

        {/* Quick Preset Selector Bar */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-3 mt-3">
          {PRESET_SCENARIOS.map((preset) => {
            const isSelected = activeScenarioId === preset.id;
            const borderColor =
              preset.accent === 'rose'
                ? isSelected
                  ? 'border-rose-400 bg-rose-50/60'
                  : 'border-rose-200 hover:bg-rose-50/40'
                : preset.accent === 'amber'
                ? isSelected
                  ? 'border-amber-400 bg-amber-50/60'
                  : 'border-amber-200 hover:bg-amber-50/40'
                : isSelected
                ? 'border-indigo-400 bg-indigo-50/60'
                : 'border-indigo-200 hover:bg-indigo-50/40';

            const titleColor =
              preset.accent === 'rose'
                ? 'text-rose-700'
                : preset.accent === 'amber'
                ? 'text-amber-700'
                : 'text-indigo-700';

            const iconColor =
              preset.accent === 'rose'
                ? 'text-rose-600'
                : preset.accent === 'amber'
                ? 'text-amber-600'
                : 'text-indigo-600';

            return (
              <motion.button
                key={preset.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelectPreset(preset.id)}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.99 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className={`p-3 rounded-xl border bg-white text-left transition-colors flex items-center justify-between gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${borderColor}`}
              >
                <div className="min-w-0">
                  <div className={`text-xs font-bold truncate ${titleColor}`}>{preset.shortLabel}</div>
                  <div className="text-[11px] text-slate-600 mt-0.5 truncate">
                    {preset.badgeLabel} · {preset.title}
                  </div>
                </div>
                <PlayCircle className={`w-4 h-4 shrink-0 ${iconColor}`} aria-hidden="true" />
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* 2-Column Side-by-Side Execution View */}
      <div
        className={`grid grid-cols-1 lg:grid-cols-12 gap-6 items-start transition-opacity duration-150 ${
          isGenerating ? 'opacity-60' : 'opacity-100'
        }`}
      >
        {/* Left (6 Cols): Summary Metrics + Generated Action Schedule */}
        <section className="lg:col-span-6 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <div className="text-[11px] text-slate-600 font-bold">Estimated Exposure Reduction</div>
              <div className="text-xl font-bold font-mono tabular-nums text-emerald-700 mt-1">
                {plan.metrics.exposureCut}
              </div>
              <div className="text-[11px] text-slate-600 mt-0.5 font-medium">via thermal inversion scheduling</div>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <div className="text-[11px] text-slate-600 font-bold">Safe Ventilation Window</div>
              <div className="text-xl font-bold font-mono tabular-nums text-amber-700 mt-1">
                {plan.metrics.ventilationWindow}
              </div>
              <div className="text-[11px] text-slate-600 mt-0.5 font-medium">peak boundary layer dispersion</div>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 min-w-0">
                <Calendar className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                <h3 className="text-sm font-bold text-slate-900 truncate">{plan.title}</h3>
              </div>
              <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 whitespace-nowrap shrink-0">
                {plan.sourceLabel}
              </span>
            </div>

            <div className="space-y-3.5">
              {plan.actions.map((act, idx) => (
                <ActionStepCard
                  key={act.id}
                  action={act}
                  index={idx}
                  compact
                  isDone={Boolean(completedIds[act.id])}
                  onToggleComplete={onToggleComplete}
                />
              ))}
            </div>
          </div>
        </section>

        {/* Right (6 Cols): Choice -> Direct Impact Ledger + AI Reasoning & Grounding Audit */}
        <section className="lg:col-span-6 space-y-4">
          <div id="engineLedgerSection" className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <GitCommit className="w-4 h-4 text-cyan-600" aria-hidden="true" />
                  <span>Choice → Direct Impact Ledger</span>
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Exact correlation of actions to individual exposure vs neighborhood footprint
                </p>
              </div>
              <div className="flex items-center gap-1.5 no-print shrink-0">
                <button
                  type="button"
                  onClick={onCopyLedger}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-200 text-xs font-semibold text-slate-700 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                >
                  <Copy className="w-3 h-3" aria-hidden="true" />
                  <span>Copy</span>
                </button>
                <button
                  type="button"
                  onClick={onPrintLedger}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-200 text-xs font-semibold text-slate-700 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                >
                  <Printer className="w-3 h-3" aria-hidden="true" />
                  <span>Print</span>
                </button>
              </div>
            </div>

            <ImpactLedgerContent items={plan.ledger} showCategoryColumn={false} />
          </div>

          {/* AI Reasoning & Grounding Audit */}
          <div className="rounded-2xl p-4 border border-indigo-200 bg-indigo-50/50 space-y-3">
            <div className="flex items-center gap-2 text-indigo-900 font-bold text-xs">
              <BrainCircuit className="w-4 h-4 text-indigo-600" aria-hidden="true" />
              <span>AI Reasoning &amp; Grounding Audit</span>
            </div>
            <p className="text-xs text-indigo-950 leading-relaxed">{plan.reasoning.summary}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] pt-1">
              <div className="p-2.5 rounded-lg bg-white border border-indigo-200 text-indigo-900">
                <strong>Personal Dose Guard:</strong> {plan.reasoning.personalDoseGuard}
              </div>
              <div className="p-2.5 rounded-lg bg-white border border-indigo-200 text-indigo-900">
                <strong>Source Quarantine:</strong> {plan.reasoning.sourceQuarantine}
              </div>
            </div>
          </div>

          {/* Medical Disclaimer */}
          <div className="rounded-2xl p-4 border border-amber-200 bg-amber-50/60 text-xs text-amber-900 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <strong className="font-bold">Medical Safety Disclaimer:</strong> Environmental engineering and lifestyle
              hacks reduce particle exposure but do not replace clinical prescriptions or emergency pulmonology care.
            </div>
          </div>
        </section>
      </div>
    </div>
  );
});
