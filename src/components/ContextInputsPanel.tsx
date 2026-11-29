import { memo } from 'react';
import {
  Activity,
  Cpu,
  Fan,
  Gauge,
  MapPin,
  RotateCcw,
  Sliders,
  Sparkles,
  Target,
  Users,
} from 'lucide-react';
import { getAqiCategory, LOCATION_LABELS, SETUP_LABELS } from '../data/smogEngine';
import { WeatherSummary } from './WeatherSummary';
import type {
  EngineMode,
  GoalMode,
  HouseholdProfiles,
  LocationType,
  PurifierSetup,
  SmogContext,
} from '../types/smog';

interface ContextInputsPanelProps {
  context: SmogContext;
  engineMode: EngineMode;
  geminiConfigured: boolean;
  isGenerating: boolean;
  onChangeContext: (next: SmogContext) => void;
  onChangeEngineMode: (mode: EngineMode) => void;
  onGenerate: () => void;
  onReset: () => void;
  onOpenPromptModal: () => void;
}

const AQI_QUICK_LEVELS = [
  { aqi: 140, label: '140 Moderate' },
  { aqi: 240, label: '240 Poor' },
  { aqi: 320, label: '320 V. Poor' },
  { aqi: 385, label: '385 Severe' },
];

const PROFILE_OPTIONS: Array<{ key: keyof HouseholdProfiles; label: string }> = [
  { key: 'kids', label: 'School Children' },
  { key: 'seniors', label: 'Elderly Parents (65+)' },
  { key: 'asthma', label: 'Asthma / Bronchial' },
  { key: 'commuter', label: 'Outdoor Commuter' },
  { key: 'rwa', label: 'RWA / Community Lead' },
  { key: 'pets', label: 'Pets / Indoor Animals' },
];

const GOAL_OPTIONS: Array<{ value: GoalMode; title: string; subtitle: string }> = [
  {
    value: 'routine',
    title: '1. Family Daily Routine Planner',
    subtitle: 'Hour-by-hour schedule synchronizing with inversion cycles & safe windows.',
  },
  {
    value: 'iaq_lab',
    title: '2. Indoor Air Quality (IAQ) Hack Lab',
    subtitle: 'Clean-room zoning, draft sealing, wet-mopping vs dry sweeping, cooking hacks.',
  },
  {
    value: 'sustainable_swaps',
    title: '3. Sustainable Swaps & Community Habits',
    subtitle: 'Zero-waste heating, avoiding cold-start drives, neighborhood biomass watch.',
  },
];

export const ContextInputsPanel = memo(function ContextInputsPanel({
  context,
  engineMode,
  geminiConfigured,
  isGenerating,
  onChangeContext,
  onChangeEngineMode,
  onGenerate,
  onReset,
  onOpenPromptModal,
}: ContextInputsPanelProps) {
  const cat = getAqiCategory(context.aqi);

  const toggleProfile = (key: keyof HouseholdProfiles) => {
    onChangeContext({
      ...context,
      profiles: {
        ...context.profiles,
        [key]: !context.profiles[key],
      },
    });
  };

  return (
    <aside className="lg:col-span-4 space-y-5 no-print">
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-5">
        <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sliders className="w-5 h-5 text-emerald-600" />
            <h2 className="text-base font-bold text-slate-900">Context &amp; Lifestyle Inputs</h2>
          </div>
          <button
            type="button"
            onClick={onReset}
            className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1 font-medium transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>

        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            onGenerate();
          }}
        >
          {/* 1. AQI Severity & Real-Time Local Weather Summary */}
          <div className="space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-stretch">
              {/* Live AQI Data Block */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 flex flex-col justify-between gap-1.5 min-w-0">
                <label htmlFor="aqiInput" className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
                  <Gauge className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                  <span className="truncate">Smog Severity</span>
                </label>
                <div className="flex items-baseline gap-1.5 min-w-0">
                  <span className={`text-sm font-bold font-mono tabular-nums ${cat.textColor}`}>
                    AQI {context.aqi}
                  </span>
                  <span className="text-[10px] text-slate-400" aria-hidden="true">
                    ·
                  </span>
                  <span className={`text-[11px] font-semibold truncate ${cat.textColor}`}>
                    {cat.shortLabel}
                  </span>
                </div>
                <div className="text-[10px] text-slate-500 truncate">{cat.label}</div>
              </div>

              {/* Real-Time Local Temperature & Humidity Summary */}
              <WeatherSummary />
            </div>

            <input
              id="aqiInput"
              type="range"
              min={50}
              max={500}
              step={5}
              value={context.aqi}
              onChange={(e) =>
                onChangeContext({
                  ...context,
                  aqi: Number(e.target.value),
                })
              }
              className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-rose-600"
            />

            <div className="flex justify-between text-[10px] text-slate-500 font-mono font-medium tabular-nums">
              <span>100 (Mod)</span>
              <span>200 (Poor)</span>
              <span>300 (Very Poor)</span>
              <span>400+ (Severe)</span>
            </div>

            <div className="grid grid-cols-4 gap-1.5 pt-1">
              {AQI_QUICK_LEVELS.map((lvl) => {
                const active = context.aqi === lvl.aqi;
                return (
                  <button
                    key={lvl.aqi}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onChangeContext({ ...context, aqi: lvl.aqi })}
                    className={`py-1.5 px-1 rounded text-[11px] border transition cursor-pointer whitespace-nowrap truncate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 ${
                      active
                        ? 'font-bold border-rose-400 bg-rose-100 text-rose-800'
                        : 'font-medium border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {lvl.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Location & Housing Setting */}
          <div className="space-y-1.5">
            <label htmlFor="locationType" className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-cyan-600" />
              Location &amp; Housing Setting
            </label>
            <select
              id="locationType"
              value={context.location}
              onChange={(e) =>
                onChangeContext({
                  ...context,
                  location: e.target.value as LocationType,
                })
              }
              className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-500"
            >
              {(Object.keys(LOCATION_LABELS) as LocationType[]).map((key) => (
                <option key={key} value={key}>
                  {LOCATION_LABELS[key]}
                </option>
              ))}
            </select>
          </div>

          {/* 3. Household / Group Vulnerability */}
          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-700 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-amber-600" />
                Household / Group Vulnerability
              </span>
              <span className="text-[10px] text-slate-500 font-normal">Select applicable</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {PROFILE_OPTIONS.map((opt) => {
                const checked = context.profiles[opt.key];
                return (
                  <label
                    key={opt.key}
                    className={`flex items-center gap-2 p-2 rounded-lg border cursor-pointer transition ${
                      checked
                        ? 'bg-emerald-50/70 border-emerald-300 text-slate-900'
                        : 'bg-slate-50 border-slate-200 hover:border-slate-300 text-slate-800'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleProfile(opt.key)}
                      className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    <span className="text-[11px] font-medium leading-tight">{opt.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* 4. Purification & Equipment Setup */}
          <div className="space-y-1.5">
            <label htmlFor="setupAvailable" className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Fan className="w-3.5 h-3.5 text-teal-600" />
              Purification &amp; Equipment Setup
            </label>
            <select
              id="setupAvailable"
              value={context.setup}
              onChange={(e) =>
                onChangeContext({
                  ...context,
                  setup: e.target.value as PurifierSetup,
                })
              }
              className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-500"
            >
              {(Object.keys(SETUP_LABELS) as PurifierSetup[]).map((key) => (
                <option key={key} value={key}>
                  {SETUP_LABELS[key]}
                </option>
              ))}
            </select>
          </div>

          {/* 5. Primary Strategic Goal */}
          <div className="space-y-1.5">
            <div className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5 text-indigo-600" />
              Primary Strategic Goal
            </div>
            <div className="space-y-1.5">
              {GOAL_OPTIONS.map((goal) => {
                const selected = context.mode === goal.value;
                return (
                  <label
                    key={goal.value}
                    className={`flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer transition ${
                      selected
                        ? 'border-emerald-300 bg-emerald-50/70 shadow-xs'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="goalMode"
                      value={goal.value}
                      checked={selected}
                      onChange={() => onChangeContext({ ...context, mode: goal.value })}
                      className="mt-0.5 text-emerald-600 focus:ring-emerald-500"
                    />
                    <div>
                      <span className="text-xs font-bold text-slate-900 block">{goal.title}</span>
                      <span className="text-[11px] text-slate-600 block">{goal.subtitle}</span>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          {/* 6. Synthesis Engine Mode */}
          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-700 flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-emerald-600" />
                Synthesis Engine
              </span>
              <button
                type="button"
                onClick={onOpenPromptModal}
                className="text-[11px] text-slate-500 hover:text-slate-800 underline cursor-pointer"
              >
                Prompt Rules
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
              <button
                type="button"
                aria-pressed={engineMode === 'rule_engine'}
                onClick={() => onChangeEngineMode('rule_engine')}
                className={`py-1.5 px-2 rounded-lg text-[11px] transition cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                  engineMode === 'rule_engine'
                    ? 'bg-white text-slate-900 font-bold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 font-medium'
                }`}
              >
                Local Rule-Engine
              </button>
              <button
                type="button"
                aria-pressed={engineMode === 'gemini_live'}
                onClick={() => onChangeEngineMode('gemini_live')}
                className={`py-1.5 px-2 rounded-lg text-[11px] transition cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                  engineMode === 'gemini_live'
                    ? 'bg-emerald-600 text-white font-bold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 font-medium'
                }`}
              >
                Gemini AI {geminiConfigured ? '' : '(Server)'}
              </button>
            </div>
          </div>

          {/* Generate CTA */}
          <button
            type="submit"
            disabled={isGenerating}
            className={`w-full mt-2 py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 text-white font-bold text-sm shadow-md shadow-emerald-600/20 flex items-center justify-center gap-2 transition cursor-pointer ${
              isGenerating ? 'opacity-80 cursor-not-allowed' : 'active:scale-[0.99]'
            }`}
          >
            <Sparkles className={`w-4 h-4 ${isGenerating ? 'animate-spin' : ''}`} />
            <span>
              {isGenerating
                ? engineMode === 'gemini_live'
                  ? 'Synthesizing with Gemini...'
                  : 'Analyzing Urban Smog Matrix...'
                : 'Generate Tailored Action Plan'}
            </span>
          </button>
        </form>
      </div>

      {/* Key Winter Smog Vectors Card */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs text-xs space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="font-bold text-slate-800 flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-rose-500" />
            Key Winter Smog Vectors
          </span>
          <span className="text-[10px] text-slate-500 font-mono">Micro-Particle Impact</span>
        </div>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-100">
            <div className="font-bold font-mono text-rose-700">PM2.5</div>
            <div className="text-[10px] text-slate-600 mt-0.5">Deep lung &amp; blood barrier penetration</div>
          </div>
          <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-100">
            <div className="font-bold font-mono text-amber-700">PM10</div>
            <div className="text-[10px] text-slate-600 mt-0.5">Dust &amp; throat irritation, nasal traps</div>
          </div>
          <div className="p-2.5 rounded-lg bg-cyan-50 border border-cyan-100">
            <div className="font-bold font-mono text-cyan-800">NO2 / VOC</div>
            <div className="text-[10px] text-slate-600 mt-0.5">Tailpipe exhaust &amp; unvented heaters</div>
          </div>
        </div>
      </div>
    </aside>
  );
});
