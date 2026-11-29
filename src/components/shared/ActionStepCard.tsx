import { memo } from 'react';
import { Check, CheckCircle2 } from 'lucide-react';
import { motion } from 'motion/react';
import { BADGE_COLORS } from './badgeStyles';
import type { ActionStep } from '../../types/smog';

interface ActionStepCardProps {
  action: ActionStep;
  index: number;
  isDone: boolean;
  compact?: boolean;
  onToggleComplete: (id: string) => void;
}

export const ActionStepCard = memo(function ActionStepCard({
  action,
  index,
  isDone,
  compact = false,
  onToggleComplete,
}: ActionStepCardProps) {
  const colorClass = BADGE_COLORS[action.badgeColor] || BADGE_COLORS.emerald;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, delay: index * 0.04, ease: [0.16, 1, 0.3, 1] }}
      className={`${compact ? 'p-3.5 space-y-2' : 'p-4 space-y-2.5'} rounded-xl border transition-colors duration-150 print-card ${
        isDone
          ? 'bg-emerald-50/30 border-emerald-200'
          : 'bg-slate-50/70 border-slate-200 hover:border-slate-300'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <motion.button
            type="button"
            onClick={() => onToggleComplete(action.id)}
            whileTap={{ scale: 0.9 }}
            aria-pressed={isDone}
            aria-label={`Mark "${action.title}" as ${isDone ? 'incomplete' : 'completed'}`}
            className={`${compact ? 'w-5 h-5 rounded-md' : 'w-6 h-6 rounded-lg'} border flex items-center justify-center text-xs font-bold font-mono tabular-nums shadow-xs transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
              isDone
                ? 'bg-emerald-600 border-emerald-600 text-white'
                : 'bg-white border-slate-300 text-slate-800 hover:border-emerald-500'
            }`}
          >
            {isDone ? <Check className={compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} aria-hidden="true" /> : index + 1}
          </motion.button>
          <span className="text-xs font-bold text-slate-900 tabular-nums">{action.time}</span>
        </div>
        <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${colorClass}`}>
          {action.badge}
        </span>
      </div>

      <div>
        <h4
          className={`${compact ? 'text-xs' : 'text-xs sm:text-sm'} font-bold ${
            isDone ? 'line-through text-slate-600' : 'text-slate-900'
          }`}
        >
          {action.title}
        </h4>
        <p className={`text-xs ${compact ? 'text-slate-600 mt-0.5' : 'text-slate-700 mt-1'} leading-relaxed`}>
          {action.description}
        </p>
      </div>

      <div
        className={`${
          compact ? 'p-2 gap-1.5' : 'p-2.5 gap-2'
        } rounded-lg bg-emerald-50/80 border border-emerald-200 text-[11px] text-emerald-900 flex items-start`}
      >
        <CheckCircle2
          className={`${compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} text-emerald-600 shrink-0 mt-0.5`}
          aria-hidden="true"
        />
        <div>
          <strong className="text-emerald-950 font-bold">{compact ? 'Tactic:' : 'Execution Tactic:'}</strong>{' '}
          {action.keyTactic}
        </div>
      </div>
    </motion.div>
  );
});
