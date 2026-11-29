import { memo } from 'react';
import { ShieldCheck, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';
import { getAqiCategory } from '../data/smogEngine';
import type { ActiveView } from '../types/smog';

interface TopNavProps {
  activeView: ActiveView;
  onSelectView: (view: ActiveView) => void;
  aqi: number;
  onOpenPromptModal: () => void;
}

export const TopNav = memo(function TopNav({
  activeView,
  onSelectView,
  aqi,
  onOpenPromptModal,
}: TopNavProps) {
  const cat = getAqiCategory(aqi);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-xs no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Brand Mark & Wordmark */}
        <button
          type="button"
          onClick={() => onSelectView('shield')}
          className="flex items-center gap-2.5 text-left shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 rounded-lg cursor-pointer"
        >
          <motion.div
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-tr from-emerald-600 via-teal-500 to-cyan-500 flex items-center justify-center shadow-sm shadow-emerald-500/20 text-white shrink-0"
          >
            <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
          </motion.div>
          <span className="text-sm sm:text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            WinterSmog Shield
          </span>
        </button>

        {/* Zone 2: Clean Single-Line Navigation Links */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6 text-sm font-medium">
          <button
            type="button"
            aria-current={activeView === 'shield' ? 'page' : undefined}
            onClick={() => onSelectView('shield')}
            className={`relative whitespace-nowrap shrink-0 py-1.5 transition-colors cursor-pointer rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
              activeView === 'shield'
                ? 'text-slate-900 font-semibold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span>Shield Assistant</span>
            {activeView === 'shield' && (
              <motion.span
                layoutId="top-nav-underline"
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="absolute inset-x-0 bottom-0 h-0.5 bg-emerald-600 rounded-full"
              />
            )}
          </button>
          <button
            type="button"
            aria-current={activeView === 'engine' ? 'page' : undefined}
            onClick={() => onSelectView('engine')}
            className={`relative whitespace-nowrap shrink-0 py-1.5 transition-colors cursor-pointer rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
              activeView === 'engine'
                ? 'text-slate-900 font-semibold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span>AI Response Engine</span>
            {activeView === 'engine' && (
              <motion.span
                layoutId="top-nav-underline"
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="absolute inset-x-0 bottom-0 h-0.5 bg-emerald-600 rounded-full"
              />
            )}
          </button>
        </nav>

        {/* Zone 3: Live AQI Readout & Prompt Blueprint Action */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-100 border border-slate-200 text-xs whitespace-nowrap shrink-0">
            <span className="text-slate-600 font-medium hidden sm:inline">Current AQI:</span>
            <span className={`font-bold font-mono tabular-nums ${cat.textColor}`}>
              {aqi} ({cat.shortLabel})
            </span>
          </div>

          <button
            type="button"
            onClick={onOpenPromptModal}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 text-xs font-semibold transition shadow-xs whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
            title="View prompt design & architecture"
          >
            <Sparkles className="w-3.5 h-3.5 text-indigo-600" aria-hidden="true" />
            <span className="hidden sm:inline">How AI Works</span>
            <span className="sm:hidden">Blueprint</span>
          </button>
        </div>
      </div>
    </header>
  );
});
