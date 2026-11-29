import { memo } from 'react';
import { Cpu, ShieldCheck, Sparkles, Table } from 'lucide-react';
import type { ActiveView } from '../types/smog';

interface MobileBottomNavProps {
  activeView: ActiveView;
  onSelectView: (view: ActiveView) => void;
  onScrollToLedger: () => void;
  onOpenPromptModal: () => void;
}

export const MobileBottomNav = memo(function MobileBottomNav({
  activeView,
  onSelectView,
  onScrollToLedger,
  onOpenPromptModal,
}: MobileBottomNavProps) {
  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 inset-x-0 h-14 bg-white/95 backdrop-blur-md border-t border-slate-200 px-4 grid grid-cols-4 items-center z-40 shadow-lg no-print"
    >
      <button
        type="button"
        aria-current={activeView === 'shield' ? 'page' : undefined}
        onClick={() => onSelectView('shield')}
        className={`flex flex-col items-center justify-center min-h-[44px] text-[10px] cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
          activeView === 'shield' ? 'text-emerald-700 font-bold' : 'text-slate-600 font-semibold'
        }`}
      >
        <ShieldCheck className="w-4 h-4" aria-hidden="true" />
        <span className="mt-0.5">Shield</span>
      </button>

      <button
        type="button"
        aria-current={activeView === 'engine' ? 'page' : undefined}
        onClick={() => onSelectView('engine')}
        className={`flex flex-col items-center justify-center min-h-[44px] text-[10px] cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
          activeView === 'engine' ? 'text-emerald-700 font-bold' : 'text-slate-600 font-semibold'
        }`}
      >
        <Cpu className="w-4 h-4" aria-hidden="true" />
        <span className="mt-0.5">Engine</span>
      </button>

      <button
        type="button"
        onClick={onScrollToLedger}
        className="flex flex-col items-center justify-center min-h-[44px] text-slate-600 hover:text-slate-900 text-[10px] font-semibold cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
      >
        <Table className="w-4 h-4 text-cyan-600" aria-hidden="true" />
        <span className="mt-0.5">Impact</span>
      </button>

      <button
        type="button"
        onClick={onOpenPromptModal}
        className="flex flex-col items-center justify-center min-h-[44px] text-slate-600 hover:text-slate-900 text-[10px] font-semibold cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
      >
        <Sparkles className="w-4 h-4 text-indigo-600" aria-hidden="true" />
        <span className="mt-0.5">AI Blueprint</span>
      </button>
    </nav>
  );
});
