import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { ActionPlanView } from './components/ActionPlanView';
import { ContextInputsPanel } from './components/ContextInputsPanel';
import { MobileBottomNav } from './components/MobileBottomNav';
import { PresetsBar } from './components/PresetsBar';
import { TopNav } from './components/TopNav';
import {
  formatLedgerForClipboard,
  formatPlanForClipboard,
  generateSimulatedPlan,
  MASTER_SYSTEM_PROMPT,
  PRESET_SCENARIOS,
} from './data/smogEngine';
import type {
  ActionPlan,
  ActiveView,
  EngineMode,
  GoalMode,
  ScenarioId,
  SmogContext,
} from './types/smog';

const ResponseEngineView = lazy(() =>
  import('./components/ResponseEngineView').then((m) => ({ default: m.ResponseEngineView }))
);
const PromptBlueprintModal = lazy(() =>
  import('./components/PromptBlueprintModal').then((m) => ({ default: m.PromptBlueprintModal }))
);

const DEFAULT_SCENARIO = PRESET_SCENARIOS[0];

export function App() {
  const [activeView, setActiveView] = useState<ActiveView>('shield');
  const [activeScenarioId, setActiveScenarioId] = useState<ScenarioId | null>('scenarioA');
  const [context, setContext] = useState<SmogContext>(DEFAULT_SCENARIO.context);
  const [engineMode, setEngineMode] = useState<EngineMode>('rule_engine');
  const [geminiConfigured, setGeminiConfigured] = useState<boolean>(false);
  const [plan, setPlan] = useState<ActionPlan>(() => generateSimulatedPlan(DEFAULT_SCENARIO.context));
  const [completedIds, setCompletedIds] = useState<Record<string, boolean>>({});
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [promptModalOpen, setPromptModalOpen] = useState<boolean>(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState<boolean>(false);

  useEffect(() => {
    const handleQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuotaExceeded);
  }, []);

  useEffect(() => {
    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && typeof data.geminiConfigured === 'boolean') {
          setGeminiConfigured(data.geminiConfigured);
        }
      })
      .catch(() => {
        setGeminiConfigured(false);
      });
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const timer = window.setTimeout(() => setToastMsg(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toastMsg]);

  const runSynthesis = useCallback(
    async (targetCtx: SmogContext, modeToUse: EngineMode) => {
      setErrorMsg(null);
      if (modeToUse === 'rule_engine') {
        setPlan(generateSimulatedPlan(targetCtx));
        setCompletedIds({});
        showToast('Action Plan generated & Impact Ledger updated!');
        return;
      }

      setIsGenerating(true);
      try {
        const response = await fetch('/api/generate-plan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(targetCtx),
        });
        const data = await response.json();
        if (!response.ok || !data?.plan) {
          throw new Error(data?.error || `Server returned ${response.status}`);
        }
        setPlan(data.plan as ActionPlan);
        setCompletedIds({});
        showToast('Action Plan synthesized via Gemini AI!');
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Unable to reach Gemini synthesis endpoint.';
        setErrorMsg(message);
      } finally {
        setIsGenerating(false);
      }
    },
    [showToast]
  );

  const handleSelectPreset = useCallback(
    (id: ScenarioId) => {
      const preset = PRESET_SCENARIOS.find((p) => p.id === id);
      if (!preset) return;
      setActiveScenarioId(id);
      setContext(preset.context);
      void runSynthesis(preset.context, engineMode);
    },
    [engineMode, runSynthesis]
  );

  const handleContextChange = useCallback((next: SmogContext) => {
    setActiveScenarioId(null);
    setContext(next);
  }, []);

  const handleGoalModeSwitch = useCallback(
    (mode: GoalMode) => {
      const nextCtx: SmogContext = { ...context, mode };
      setContext(nextCtx);
      void runSynthesis(nextCtx, engineMode);
    },
    [context, engineMode, runSynthesis]
  );

  const handleReset = useCallback(() => {
    setActiveScenarioId('scenarioA');
    setContext(DEFAULT_SCENARIO.context);
    setEngineMode('rule_engine');
    setErrorMsg(null);
    setCompletedIds({});
    setPlan(generateSimulatedPlan(DEFAULT_SCENARIO.context));
    showToast('Reset to Scenario A: Morning Inversion');
  }, [showToast]);

  const handleToggleComplete = useCallback((id: string) => {
    setCompletedIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  }, []);

  const handleCopyPlan = useCallback(() => {
    navigator.clipboard
      .writeText(formatPlanForClipboard(plan))
      .then(() => showToast('Complete Action Plan copied to clipboard!'))
      .catch(() => showToast('Clipboard permission unavailable.'));
  }, [plan, showToast]);

  const handleCopyLedger = useCallback(() => {
    navigator.clipboard
      .writeText(formatLedgerForClipboard(plan))
      .then(() => showToast('Impact Ledger copied to clipboard!'))
      .catch(() => showToast('Clipboard permission unavailable.'));
  }, [plan, showToast]);

  const handleCopyPrompt = useCallback(() => {
    navigator.clipboard
      .writeText(MASTER_SYSTEM_PROMPT)
      .then(() => showToast('Master System Prompt copied to clipboard!'))
      .catch(() => showToast('Clipboard permission unavailable.'));
  }, [showToast]);

  const handlePrint = useCallback(() => {
    window.print();
  }, []);

  const scrollToLedger = useCallback(() => {
    const targetId = activeView === 'shield' ? 'impactLedgerSection' : 'engineLedgerSection';
    document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
  }, [activeView]);

  const handleFallbackToRuleEngine = useCallback(() => {
    setEngineMode('rule_engine');
    setErrorMsg(null);
    setPlan(generateSimulatedPlan(context));
    setCompletedIds({});
    showToast('Switched to Local Rule-Engine & updated plan.');
  }, [context, showToast]);

  const handleChangeEngineMode = useCallback((mode: EngineMode) => {
    setEngineMode(mode);
    setErrorMsg(null);
  }, []);

  const handleOpenPromptModal = useCallback(() => setPromptModalOpen(true), []);
  const handleClosePromptModal = useCallback(() => setPromptModalOpen(false), []);
  const handleGenerate = useCallback(() => {
    void runSynthesis(context, engineMode);
  }, [context, engineMode, runSynthesis]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800 pb-18 md:pb-8">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-slate-900 focus:text-white focus:text-xs focus:font-bold focus:shadow-lg"
        >
          Skip to main content
        </a>

        {mapsQuotaExceeded && (
          <div
            role="status"
            className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm no-print"
          >
            <span>
              Google Maps Platform quota reached. If you are the app owner, visit{' '}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-semibold text-amber-950 hover:text-amber-800"
              >
                maps developer site
              </a>{' '}
              for instructions to update your account.
            </span>
          </div>
        )}

        <TopNav
          activeView={activeView}
          onSelectView={setActiveView}
          aqi={context.aqi}
          onOpenPromptModal={handleOpenPromptModal}
        />

        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 space-y-6 focus:outline-none"
        >
          <AnimatePresence mode="wait">
            {activeView === 'shield' ? (
              <motion.div
                key="view-shield"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-6"
              >
                <PresetsBar activeScenarioId={activeScenarioId} onSelectPreset={handleSelectPreset} />

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <ContextInputsPanel
                    context={context}
                    engineMode={engineMode}
                    geminiConfigured={geminiConfigured}
                    isGenerating={isGenerating}
                    onChangeContext={handleContextChange}
                    onChangeEngineMode={handleChangeEngineMode}
                    onGenerate={handleGenerate}
                    onReset={handleReset}
                    onOpenPromptModal={handleOpenPromptModal}
                  />

                  <ActionPlanView
                    context={context}
                    plan={plan}
                    completedIds={completedIds}
                    isGenerating={isGenerating}
                    errorMsg={errorMsg}
                    onToggleComplete={handleToggleComplete}
                    onCopyPlan={handleCopyPlan}
                    onPrintPlan={handlePrint}
                    onScrollToLedger={scrollToLedger}
                    onFallbackToRuleEngine={handleFallbackToRuleEngine}
                  />
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="view-engine"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              >
                <Suspense
                  fallback={
                    <div
                      className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4 animate-pulse"
                      aria-label="Loading AI Response Engine"
                    >
                      <div className="h-6 w-56 rounded bg-slate-200" />
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div className="h-20 rounded-xl bg-slate-100" />
                        <div className="h-20 rounded-xl bg-slate-100" />
                        <div className="h-20 rounded-xl bg-slate-100" />
                      </div>
                    </div>
                  }
                >
                  <ResponseEngineView
                    plan={plan}
                    activeGoalMode={context.mode}
                    activeScenarioId={activeScenarioId}
                    engineMode={engineMode}
                    completedIds={completedIds}
                    isGenerating={isGenerating}
                    errorMsg={errorMsg}
                    onSelectGoalMode={handleGoalModeSwitch}
                    onSelectPreset={handleSelectPreset}
                    onChangeEngineMode={handleChangeEngineMode}
                    onToggleComplete={handleToggleComplete}
                    onCopyLedger={handleCopyLedger}
                    onPrintLedger={handlePrint}
                    onFallbackToRuleEngine={handleFallbackToRuleEngine}
                  />
                </Suspense>
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        <MobileBottomNav
          activeView={activeView}
          onSelectView={setActiveView}
          onScrollToLedger={scrollToLedger}
          onOpenPromptModal={handleOpenPromptModal}
        />

        {promptModalOpen && (
          <Suspense fallback={null}>
            <PromptBlueprintModal
              open={promptModalOpen}
              onClose={handleClosePromptModal}
              onCopyPrompt={handleCopyPrompt}
            />
          </Suspense>
        )}

        {/* Toast Notification */}
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-18 md:bottom-5 right-4 sm:right-5 z-50 bg-slate-900 border border-slate-800 text-white px-4 py-2.5 rounded-xl shadow-2xl text-xs flex items-center gap-2 transition duration-200 pointer-events-none no-print ${
            toastMsg ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
          <span>{toastMsg ?? ''}</span>
        </div>
      </div>
    </MotionConfig>
  );
}

export default App;
