import { Cpu, ShieldCheck, Sparkles, Table } from 'lucide-react';
import type { ActiveView } from '../types/smog';

interface MobileBottomNavProps {
  activeView: ActiveView;
  onSelectView: (view: ActiveView) => void;
  onScrollToLedger: () => void;
  onOpenPromptModal: () => void;
}

export function MobileBottomNav({
  activeView,
  onSelectView,
  onScrollToLedger,
  onOpenPromptModal,
}: MobileBottomNavProps) {
  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 h-14 bg-white/95 backdrop-blur-md border-t border-slate-200 px-4 grid grid-cols-4 items-center z-40 shadow-lg no-print">
      <button
        type="button"
        onClick={() => onSelectView('shield')}
        className={`flex flex-col items-center justify-center min-h-[44px] text-[10px] cursor-pointer ${
          activeView === 'shield' ? 'text-emerald-600 font-bold' : 'text-slate-500 font-semibold'
        }`}
      >
        <ShieldCheck className="w-4 h-4" />
        <span className="mt-0.5">Shield</span>
      </button>

      <button
        type="button"
        onClick={() => onSelectView('engine')}
        className={`flex flex-col items-center justify-center min-h-[44px] text-[10px] cursor-pointer ${
          activeView === 'engine' ? 'text-emerald-600 font-bold' : 'text-slate-500 font-semibold'
        }`}
      >
        <Cpu className="w-4 h-4" />
        <span className="mt-0.5">Engine</span>
      </button>

      <button
        type="button"
        onClick={onScrollToLedger}
        className="flex flex-col items-center justify-center min-h-[44px] text-slate-500 hover:text-slate-800 text-[10px] font-semibold cursor-pointer"
      >
        <Table className="w-4 h-4 text-cyan-600" />
        <span className="mt-0.5">Impact</span>
      </button>

      <button
        type="button"
        onClick={onOpenPromptModal}
        className="flex flex-col items-center justify-center min-h-[44px] text-slate-500 hover:text-slate-800 text-[10px] font-semibold cursor-pointer"
      >
        <Sparkles className="w-4 h-4 text-indigo-500" />
        <span className="mt-0.5">AI Blueprint</span>
      </button>
    </nav>
  );
}
