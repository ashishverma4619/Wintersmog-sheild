import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  Copy,
  GitCommit,
  Leaf,
  Printer,
  Table,
} from 'lucide-react';
import { motion } from 'motion/react';
import { AqiProjectionChart } from './AqiProjectionChart';
import { SmogVisualShowcase } from './SmogVisualShowcase';
import type { ActionPlan, BadgeColor, SmogContext } from '../types/smog';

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

const BADGE_COLORS: Record<BadgeColor, string> = {
  rose: 'bg-rose-100 text-rose-800 border-rose-200',
  amber: 'bg-amber-100 text-amber-800 border-amber-200',
  emerald: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  cyan: 'bg-cyan-100 text-cyan-800 border-cyan-200',
  indigo: 'bg-indigo-100 text-indigo-800 border-indigo-200',
};

export function ActionPlanView({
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
      {/* Error Banner when Gemini endpoint fails */}
      {errorMsg && (
        <div className="rounded-2xl p-4 border border-rose-200 bg-rose-50 text-rose-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
          <div className="flex items-start gap-2.5 text-xs">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-rose-950">Gemini Live Synthesis Unavailable</p>
              <p className="text-rose-800 mt-0.5">{errorMsg}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onFallbackToRuleEngine}
            className="px-3 py-1.5 rounded-lg bg-white border border-rose-300 hover:bg-rose-100 text-rose-800 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition"
          >
            Run Local Rule-Engine
          </button>
        </div>
      )}

      {/* Top Toolbar & Plan Header */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 shrink-0">
            <ClipboardList className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900">{plan.title}</h2>
            <p className="text-xs text-slate-500">{plan.subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 no-print">
          <button
            type="button"
            onClick={onCopyPlan}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-200 text-xs text-slate-700 transition font-semibold cursor-pointer whitespace-nowrap"
          >
            <Copy className="w-3.5 h-3.5 text-teal-600" />
            <span>Copy Plan</span>
          </button>
          <button
            type="button"
            onClick={onPrintPlan}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-200 text-xs text-slate-700 transition font-semibold cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5 text-cyan-600" />
            <span>Print Checklist</span>
          </button>
          <button
            type="button"
            onClick={onScrollToLedger}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-xs text-emerald-800 transition font-semibold cursor-pointer whitespace-nowrap"
          >
            <Table className="w-3.5 h-3.5 text-emerald-600" />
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
            <div className="text-[11px] text-slate-500 font-bold">Estimated PM2.5 Inhalation Cut</div>
            <div className="text-lg sm:text-xl font-bold font-mono tabular-nums text-emerald-600 mt-1">
              {plan.metrics.exposureCut}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5 font-medium">via timed clean-room &amp; commute shifts</div>
          </div>
          <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs text-left">
            <div className="text-[11px] text-slate-500 font-bold">Indoor Infiltration Redux</div>
            <div className="text-lg sm:text-xl font-bold font-mono tabular-nums text-teal-600 mt-1">
              {plan.metrics.indoorRedux}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5 font-medium">draft sealing &amp; door-sweep hacks</div>
          </div>
          <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs text-left">
            <div className="text-[11px] text-slate-500 font-bold">Community Emission Delta</div>
            <div className="text-lg sm:text-xl font-bold font-mono tabular-nums text-cyan-700 mt-1">
              {plan.metrics.communityDelta}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5 font-medium">zero cold-start short idling trips</div>
          </div>
          <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs text-left">
            <div className="text-[11px] text-slate-500 font-bold">Safe Ventilation Window</div>
            <div className="text-lg sm:text-xl font-bold font-mono tabular-nums text-amber-600 mt-1">
              {plan.metrics.ventilationWindow}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5 font-medium">peak solar thermal boundary mixing</div>
          </div>
        </motion.div>

        {/* Interactive Atmospheric & Protection Visualizer */}
        <SmogVisualShowcase context={context} plan={plan} completedCount={completedCount} />

        {/* Projected Air Quality Improvement Chart */}
        <AqiProjectionChart context={context} plan={plan} completedIds={completedIds} />

        {/* Section 1: Action Timeline Cards */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-4">
          <div className="space-y-2.5 border-b border-slate-100 pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Clock className="w-4 h-4 text-emerald-600" />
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

            {/* Compositor-only Animated Completion Progress Track */}
            <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden no-print">
              <motion.div
                className="h-full w-full origin-left bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full"
                initial={false}
                animate={{ scaleX: progressRatio }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              />
            </div>
          </div>

          <div className="space-y-3.5">
            {plan.actions.map((act, idx) => {
              const colorClass = BADGE_COLORS[act.badgeColor] || BADGE_COLORS.emerald;
              const isDone = Boolean(completedIds[act.id]);

              return (
                <motion.div
                  key={act.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, delay: idx * 0.04, ease: [0.16, 1, 0.3, 1] }}
                  className={`p-4 rounded-xl border transition-colors duration-150 space-y-2.5 print-card ${
                    isDone
                      ? 'bg-emerald-50/30 border-emerald-200'
                      : 'bg-slate-50/70 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <motion.button
                        type="button"
                        onClick={() => onToggleComplete(act.id)}
                        whileTap={{ scale: 0.9 }}
                        aria-label={`Mark "${act.title}" as completed`}
                        className={`w-6 h-6 rounded-lg border flex items-center justify-center text-xs font-bold font-mono tabular-nums shadow-xs transition-colors cursor-pointer ${
                          isDone
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'bg-white border-slate-200 text-slate-800 hover:border-emerald-400'
                        }`}
                      >
                        {isDone ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                      </motion.button>
                      <span className="text-xs font-bold text-slate-900 tabular-nums">{act.time}</span>
                    </div>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${colorClass}`}>
                      {act.badge}
                    </span>
                  </div>

                  <div>
                    <h4 className={`text-xs sm:text-sm font-bold ${isDone ? 'line-through text-slate-500' : 'text-slate-900'}`}>
                      {act.title}
                    </h4>
                    <p className="text-xs text-slate-700 mt-1 leading-relaxed">{act.description}</p>
                  </div>

                  <div className="p-2.5 rounded-lg bg-emerald-50/80 border border-emerald-200 text-[11px] text-emerald-900 flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-emerald-950 font-bold">Execution Tactic:</strong> {act.keyTactic}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Section 2: Choice -> Direct Impact Ledger */}
        <div id="impactLedgerSection" className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <GitCommit className="w-4 h-4 text-cyan-600" />
                <span>Choice → Direct Impact Ledger</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Explicit correlation of actions to personal biological dose &amp; neighborhood ambient pollution
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-600 font-medium whitespace-nowrap">
              <span className="text-emerald-700 font-semibold">Personal Exposure</span>
              <span aria-hidden="true">·</span>
              <span className="text-cyan-700 font-semibold">Community Footprint</span>
            </div>
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 font-bold text-[11px] bg-slate-50">
                  <th className="py-2.5 px-3">Recommended Action</th>
                  <th className="py-2.5 px-3">Category / Timing</th>
                  <th className="py-2.5 px-3 text-emerald-700">Direct Personal Exposure Impact</th>
                  <th className="py-2.5 px-3 text-cyan-700">Community &amp; Emission Impact</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {plan.ledger.map((item, idx) => (
                  <tr key={idx} className="hover:bg-slate-50 transition">
                    <td className="py-3 px-3 font-semibold text-slate-900 align-top">{item.action}</td>
                    <td className="py-3 px-3 text-[11px] font-mono text-slate-600 align-top whitespace-nowrap">
                      {item.category}
                    </td>
                    <td className="py-3 px-3 text-[11px] text-emerald-900 align-top leading-relaxed">
                      <div className="flex items-start gap-1.5">
                        <span className="text-emerald-600 font-bold shrink-0">↓</span>
                        <span className="font-medium">{item.exposure}</span>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-[11px] text-cyan-900 align-top leading-relaxed">
                      <div className="flex items-start gap-1.5">
                        <Leaf className="w-3.5 h-3.5 text-cyan-600 shrink-0 mt-0.5" />
                        <span className="font-medium">{item.community}</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Ledger Cards */}
          <div className="md:hidden space-y-2.5">
            {plan.ledger.map((item, idx) => (
              <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div className="font-bold text-slate-900 text-xs">{item.action}</div>
                  <span className="text-[10px] font-mono text-slate-500 shrink-0">{item.category}</span>
                </div>
                <div className="text-[11px] text-emerald-900 flex items-start gap-1.5">
                  <span className="text-emerald-600 font-bold shrink-0">↓ Personal:</span>
                  <span>{item.exposure}</span>
                </div>
                <div className="text-[11px] text-cyan-900 flex items-start gap-1.5">
                  <Leaf className="w-3.5 h-3.5 text-cyan-600 shrink-0 mt-0.5" />
                  <span>{item.community}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Section 3: Public Health Safety Guardrail & Medical Disclaimer */}
        <div className="rounded-2xl p-4 sm:p-5 border border-amber-200 bg-amber-50/60 space-y-3">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-xl bg-amber-100 text-amber-700 border border-amber-200 shrink-0">
              <AlertTriangle className="w-5 h-5" />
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
}
