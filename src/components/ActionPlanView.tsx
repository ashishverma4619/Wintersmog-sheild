import { lazy, memo, Suspense } from 'react';
import {
  AlertTriangle,
  ClipboardList,
  Clock,
  Copy,
  GitCommit,
  Printer,
  Table,
} from 'lucide-react';
import { motion } from 'motion/react';
import { SmogVisualShowcase } from './SmogVisualShowcase';
import { ActionStepCard } from './shared/ActionStepCard';
import { GeminiErrorBanner } from './shared/GeminiErrorBanner';
import { ImpactLedgerContent } from './shared/ImpactLedgerContent';
import type { ActionPlan, SmogContext } from '../types/smog';

const AqiProjectionChart = lazy(() =>
  import('./AqiProjectionChart').then((m) => ({ default: m.AqiProjectionChart }))
);

interface ActionPlanViewProps {
  context: SmogContext;
  plan: ActionPlan;
  completedIds: Record<string, boolean>;
  isGenerating: boolean;
  errorMsg: string | null;
  onToggleComplete: (id: string) => void;
  onCopyPlan: () => void;
  onPrintPlan: () => void;
  onScrollToLedger: () => void;
  onFallbackToRuleEngine: () => void;
}

export const ActionPlanView = memo(function ActionPlanView({
  context,
  plan,
  completedIds,
  isGenerating,
  errorMsg,
  onToggleComplete,
  onCopyPlan,
  onPrintPlan,
  onScrollToLedger,
  onFallbackToRuleEngine,
}: ActionPlanViewProps) {
  const sectionHeading = plan.title.includes('Routine')
    ? 'Hour-by-Hour Winter Routine Strategy'
    : plan.title.includes('IAQ')
    ? 'Room-by-Room Hack Blueprint'
    : 'Community & Sustainable Action Cards';

  const completedCount = plan.actions.filter((a) => completedIds[a.id]).length;
  const totalActions = Math.max(plan.actions.length, 1);
  const progressRatio = completedCount / totalActions;

  return (
    <section className="lg:col-span-8 space-y-5">
      {errorMsg && <GeminiErrorBanner message={errorMsg} onFallback={onFallbackToRuleEngine} />}

      {/* Top Toolbar & Plan Header */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 shrink-0">
            <ClipboardList className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900">{plan.title}</h2>
            <p className="text-xs text-slate-600">{plan.subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 no-print">
          <button
            type="button"
            onClick={onCopyPlan}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-200 text-xs text-slate-700 transition font-semibold cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <Copy className="w-3.5 h-3.5 text-teal-600" aria-hidden="true" />
            <span>Copy Plan</span>
          </button>
          <button
            type="button"
            onClick={onPrintPlan}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-200 text-xs text-slate-700 transition font-semibold cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <Printer className="w-3.5 h-3.5 text-cyan-600" aria-hidden="true" />
            <span>Print Checklist</span>
          </button>
          <button
            type="button"
            onClick={onScrollToLedger}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-xs text-emerald-800 transition font-semibold cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <Table className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
            <span>Impact Ledger</span>
          </button>
        </div>
      </div>

      {/* Main Print-Ready Plan Container */}
      <div className={`space-y-5 print-card transition-opacity duration-150 ${isGenerating ? 'opacity-60' : 'opacity-100'}`}>
        {/* Summary Metric Banner */}
        <motion.div
          key={`${plan.title}-${plan.sourceLabel}-metrics`}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="grid grid-cols-2 sm:grid-cols-4 gap-3"
        >
          <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs text-left">
            <div className="text-[11px] text-slate-600 font-bold">Estimated PM2.5 Inhalation Cut</div>
            <div className="text-lg sm:text-xl font-bold font-mono tabular-nums text-emerald-700 mt-1">
              {plan.metrics.exposureCut}
            </div>
            <div className="text-[11px] text-slate-600 mt-0.5 font-medium">via timed clean-room &amp; commute shifts</div>
          </div>
          <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs text-left">
            <div className="text-[11px] text-slate-600 font-bold">Indoor Infiltration Redux</div>
            <div className="text-lg sm:text-xl font-bold font-mono tabular-nums text-teal-700 mt-1">
              {plan.metrics.indoorRedux}
            </div>
            <div className="text-[11px] text-slate-600 mt-0.5 font-medium">draft sealing &amp; door-sweep hacks</div>
          </div>
          <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs text-left">
            <div className="text-[11px] text-slate-600 font-bold">Community Emission Delta</div>
            <div className="text-lg sm:text-xl font-bold font-mono tabular-nums text-cyan-700 mt-1">
              {plan.metrics.communityDelta}
            </div>
            <div className="text-[11px] text-slate-600 mt-0.5 font-medium">zero cold-start short idling trips</div>
          </div>
          <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs text-left">
            <div className="text-[11px] text-slate-600 font-bold">Safe Ventilation Window</div>
            <div className="text-lg sm:text-xl font-bold font-mono tabular-nums text-amber-700 mt-1">
              {plan.metrics.ventilationWindow}
            </div>
            <div className="text-[11px] text-slate-600 mt-0.5 font-medium">peak solar thermal boundary mixing</div>
          </div>
        </motion.div>

        {/* Interactive Atmospheric & Protection Visualizer */}
        <SmogVisualShowcase context={context} plan={plan} completedCount={completedCount} />

        {/* Projected Air Quality Improvement Chart (Lazy-Loaded) */}
        <Suspense
          fallback={
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs h-72 flex items-center justify-center text-xs text-slate-500">
              Loading 24-hour projection chart...
            </div>
          }
        >
          <AqiProjectionChart context={context} plan={plan} completedIds={completedIds} />
        </Suspense>

        {/* Section 1: Action Timeline Cards */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-4">
          <div className="space-y-2.5 border-b border-slate-100 pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Clock className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                <span>{sectionHeading}</span>
              </h3>
              <div className="flex items-center gap-2 text-[11px] font-mono text-slate-600 tabular-nums">
                <span>
                  {completedCount}/{plan.actions.length} Checked
                </span>
                <span aria-hidden="true">·</span>
                <span className="bg-slate-100 px-2 py-0.5 rounded border border-slate-200 font-semibold">
                  {plan.sourceLabel}
                </span>
              </div>
            </div>

            <div
              role="progressbar"
              aria-label="Action steps completed"
              aria-valuemin={0}
              aria-valuemax={totalActions}
              aria-valuenow={completedCount}
              className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden no-print"
            >
              <motion.div
                className="h-full w-full origin-left bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full"
                initial={false}
                animate={{ scaleX: progressRatio }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              />
            </div>
          </div>

          <div className="space-y-3.5">
            {plan.actions.map((act, idx) => (
              <ActionStepCard
                key={act.id}
                action={act}
                index={idx}
                isDone={Boolean(completedIds[act.id])}
                onToggleComplete={onToggleComplete}
              />
            ))}
          </div>
        </div>

        {/* Section 2: Choice -> Direct Impact Ledger */}
        <div id="impactLedgerSection" className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <GitCommit className="w-4 h-4 text-cyan-600" aria-hidden="true" />
                <span>Choice → Direct Impact Ledger</span>
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Explicit correlation of actions to personal biological dose &amp; neighborhood ambient pollution
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-600 font-medium whitespace-nowrap">
              <span className="text-emerald-700 font-semibold">Personal Exposure</span>
              <span aria-hidden="true">·</span>
              <span className="text-cyan-700 font-semibold">Community Footprint</span>
            </div>
          </div>

          <ImpactLedgerContent items={plan.ledger} showCategoryColumn />
        </div>

        {/* Section 3: Public Health Safety Guardrail & Medical Disclaimer */}
        <div className="rounded-2xl p-4 sm:p-5 border border-amber-200 bg-amber-50/60 space-y-3">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-xl bg-amber-100 text-amber-700 border border-amber-200 shrink-0">
              <AlertTriangle className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <h4 className="text-xs font-bold text-amber-900">
                Public Health Safety Guardrail &amp; Medical Disclaimer
              </h4>
              <p className="text-xs text-slate-700 leading-relaxed">
                This assistant delivers environmental engineering and lifestyle exposure-reduction guidance grounded in
                urban air pollution science. Recommendations do <strong>not</strong> substitute for personalized medical
                advice or prescription clinical management. Vulnerable individuals, asthmatics, children, and heart
                patients experiencing acute chest tightness, wheezing, or desaturation must contact a physician or
                emergency healthcare provider immediately.
              </p>
              <div className="pt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-700 font-medium">
                <span>Mask Standard: Certified N95/FFP2 with airtight nose clip</span>
                <span aria-hidden="true">·</span>
                <span>No Dry Sweeping: Wet microfiber mops only</span>
                <span aria-hidden="true">·</span>
                <span>Pulse Oximeter monitoring recommended when AQI &gt; 300</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
});
