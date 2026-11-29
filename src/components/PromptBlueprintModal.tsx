import { useEffect, useRef } from 'react';
import { Copy, Cpu, GitBranch, Sliders, Terminal, ThermometerSnowflake, X } from 'lucide-react';
import { MASTER_SYSTEM_PROMPT } from '../data/smogEngine';

interface PromptBlueprintModalProps {
  open: boolean;
  onClose: () => void;
  onCopyPrompt: () => void;
}

export function PromptBlueprintModal({ open, onClose, onCopyPrompt }: PromptBlueprintModalProps) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    closeBtnRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="promptModalTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="bg-white border border-slate-200 rounded-t-2xl sm:rounded-2xl max-w-3xl w-full max-h-[88vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-100 border border-indigo-200 text-indigo-700 flex items-center justify-center">
              <Cpu className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <h3 id="promptModalTitle" className="text-sm font-bold text-slate-900">
                How the AI Works — Prompt Engineering Architecture
              </h3>
              <p className="text-xs text-slate-600">System Instructions, Meteorological Grounding &amp; Safety Guardrails</p>
            </div>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close prompt blueprint"
            className="text-slate-500 hover:text-slate-800 p-1.5 rounded-lg hover:bg-slate-100 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-5 text-xs text-slate-700">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-emerald-800 text-xs flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5 text-emerald-600" />
                Master System Prompt (Server-Side Gemini &amp; Rule Engine)
              </span>
              <button
                type="button"
                onClick={onCopyPrompt}
                className="text-[11px] text-slate-600 hover:text-slate-900 font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Copy className="w-3 h-3" />
                <span>Copy Prompt</span>
              </button>
            </div>
            <pre className="p-4 rounded-xl bg-slate-900 text-slate-100 text-[11px] font-mono whitespace-pre-wrap leading-relaxed shadow-inner">
              {MASTER_SYSTEM_PROMPT}
            </pre>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <div className="font-bold text-slate-900 flex items-center gap-1.5">
                <ThermometerSnowflake className="w-3.5 h-3.5 text-cyan-600" />
                1. Meteorological Grounding
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Models winter thermal boundary inversions: cold dense ground air locks tailpipe and biomass smoke near
                surface level (0–100m) between 6:00 AM – 10:30 AM and 6:30 PM – 11:00 PM.
              </p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <div className="font-bold text-slate-900 flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-teal-600" />
                2. Persona Adaptation Matrix
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Adapts interventions across household personas: kids (school transit &amp; N95 masking), asthmatics
                (clean-room sanctuaries), and RWAs (anti-idling &amp; leaf composting).
              </p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <div className="font-bold text-slate-900 flex items-center gap-1.5">
                <GitBranch className="w-3.5 h-3.5 text-emerald-600" />
                3. Dual Synthesis Architecture
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Supports instant deterministic rule-engine synthesis for zero-latency planning alongside live server-side
                Gemini structured JSON generation.
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-900">
            <span className="font-bold block mb-1">Safety &amp; Epistemic Humility Guardrails:</span>
            <p className="text-[11px] leading-relaxed text-indigo-800">
              The assistant segregates user-entered local AQI readings from general winter smog science and prevents
              unverified folk remedies from masquerading as certified N95/HEPA particle barriers.
            </p>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold cursor-pointer"
          >
            Close Blueprint
          </button>
        </div>
      </div>
    </div>
  );
}
