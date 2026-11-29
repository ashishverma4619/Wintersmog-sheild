import { memo } from 'react';
import { ArrowRight, ChevronRight, Zap } from 'lucide-react';
import { motion } from 'motion/react';
import { PRESET_SCENARIOS } from '../data/smogEngine';
import type { ScenarioId } from '../types/smog';

interface PresetsBarProps {
  activeScenarioId: ScenarioId | null;
  onSelectPreset: (id: ScenarioId) => void;
}

const ACCENT_CLASSES = {
  rose: {
    card: 'border-rose-200 hover:border-rose-400 hover:bg-rose-50/40',
    activeCard: 'border-rose-400 bg-rose-50/50 ring-1 ring-rose-300',
    title: 'text-rose-700',
    badge: 'bg-rose-100 text-rose-800 border-rose-200',
    cta: 'text-rose-700 group-hover:text-rose-800',
  },
  amber: {
    card: 'border-amber-200 hover:border-amber-400 hover:bg-amber-50/40',
    activeCard: 'border-amber-400 bg-amber-50/50 ring-1 ring-amber-300',
    title: 'text-amber-800',
    badge: 'bg-amber-100 text-amber-800 border-amber-200',
    cta: 'text-amber-800 group-hover:text-amber-900',
  },
  indigo: {
    card: 'border-indigo-200 hover:border-indigo-400 hover:bg-indigo-50/40',
    activeCard: 'border-indigo-400 bg-indigo-50/50 ring-1 ring-indigo-300',
    title: 'text-indigo-700',
    badge: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    cta: 'text-indigo-700 group-hover:text-indigo-800',
  },
} as const;

export const PresetsBar = memo(function PresetsBar({ activeScenarioId, onSelectPreset }: PresetsBarProps) {
  return (
    <section className="bg-gradient-to-br from-white via-slate-50/70 to-emerald-50/30 rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-xs no-print">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <span className="font-bold text-emerald-800">1-Click Demo Presets</span>
            <span aria-hidden="true">·</span>
            <span>Instant winter smog test scenarios</span>
          </div>
          <p className="text-sm font-semibold text-slate-800 mt-1">
            Select a winter pollution scenario to simulate real-world emergency and routine guidance:
          </p>
        </div>

        <div className="hidden sm:flex items-center gap-2 text-xs text-slate-600 font-medium shrink-0">
          <Zap className="w-4 h-4 text-amber-500" />
          <span>Auto-populates context and runs instant plan</span>
        </div>
      </div>

      {/* Horizontal snap scroller on mobile, 3-col grid on md+ */}
      <div className="flex md:grid md:grid-cols-3 gap-3.5 mt-4 overflow-x-auto pb-1 md:pb-0 snap-x">
        {PRESET_SCENARIOS.map((preset) => {
          const styles = ACCENT_CLASSES[preset.accent];
          const isActive = activeScenarioId === preset.id;

          return (
            <motion.button
              key={preset.id}
              type="button"
              aria-pressed={isActive}
              onClick={() => onSelectPreset(preset.id)}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.99 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className={`group snap-start shrink-0 w-72 md:w-auto text-left p-4 rounded-xl bg-white border transition-colors duration-150 shadow-xs flex flex-col justify-between cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                isActive ? styles.activeCard : styles.card
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-xs font-bold ${styles.title}`}>{preset.shortLabel}</span>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold tabular-nums border whitespace-nowrap shrink-0 ${styles.badge}`}
                  >
                    {preset.badgeLabel}
                  </span>
                </div>
                <p className="text-xs font-semibold text-slate-900 mt-2">{preset.title}</p>
                <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">{preset.description}</p>
              </div>
              <div
                className={`mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] font-semibold ${styles.cta}`}
              >
                <span>Load &amp; Generate Plan</span>
                <ArrowRight className="w-3.5 h-3.5 hidden sm:block transform group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                <ChevronRight className="w-3.5 h-3.5 sm:hidden" aria-hidden="true" />
              </div>
            </motion.button>
          );
        })}
      </div>
    </section>
  );
});
