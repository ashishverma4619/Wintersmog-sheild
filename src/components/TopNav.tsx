import { ShieldCheck, Sparkles } from 'lucide-react';
import { getAqiCategory } from '../data/smogEngine';
import type { ActiveView } from '../types/smog';

interface TopNavProps {
  activeView: ActiveView;
  onSelectView: (view: ActiveView) => void;
  aqi: number;
  onOpenPromptModal: () => void;
}

export function TopNav({ activeView, onSelectView, aqi, onOpenPromptModal }: TopNavProps) {
  const cat = getAqiCategory(aqi);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-xs no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Brand Mark & Wordmark */}
        <button
          type="button"
          onClick={() => onSelectView('shield')}
          className="flex items-center gap-2.5 text-left shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 rounded-lg"
        >
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-tr from-emerald-600 via-teal-500 to-cyan-500 flex items-center justify-center shadow-sm shadow-emerald-500/20 text-white shrink-0">
            <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <span className="text-sm sm:text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            WinterSmog Shield
          </span>
        </button>

        {/* Zone 2: Clean Single-Line Navigation Links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
          <button
            type="button"
            onClick={() => onSelectView('shield')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
              activeView === 'shield'
                ? 'border-emerald-600 text-slate-900 font-semibold'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            Shield Assistant
          </button>
          <button
            type="button"
            onClick={() => onSelectView('engine')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
              activeView === 'engine'
                ? 'border-emerald-600 text-slate-900 font-semibold'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            AI Response Engine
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
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 text-xs font-semibold transition shadow-xs whitespace-nowrap shrink-0 cursor-pointer"
            title="View prompt design & architecture"
          >
            <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
            <span className="hidden sm:inline">How AI Works</span>
            <span className="sm:hidden">Blueprint</span>
          </button>
        </div>
      </div>
    </header>
  );
}
