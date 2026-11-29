import { memo, useState } from 'react';
import {
  Wind,
  ShieldCheck,
  Sun,
  Layers,
  MoveHorizontal,
  Sparkles,
  Home,
  Route,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { getAqiCategory, SETUP_LABELS } from '../data/smogEngine';
import type { ActionPlan, SmogContext } from '../types/smog';

interface SmogVisualShowcaseProps {
  context: SmogContext;
  plan: ActionPlan;
  completedCount: number;
}

type VisualTab = 'atmospheric' | 'defense';
type HotspotId = 'cap' | 'plume' | 'solar';
type DefenseFocusId = 'indoor' | 'commute';

const ASSETS = {
  inversion: '/src/assets/images/hero_inversion_cityscape_1795963131317.jpg',
  dispersion: '/src/assets/images/solar_dispersion_sky_1795963132719.jpg',
  sanctuary: '/src/assets/images/purifier_hepa_sanctuary_1795963132369.jpg',
  commute: '/src/assets/images/n95_commute_protection_1795963131506.jpg',
} as const;

const PARTICLE_SEEDS = [
  { id: 1, x: '10%', y: '62%', size: 4, duration: 5.2, delay: 0 },
  { id: 2, x: '22%', y: '74%', size: 6, duration: 6.1, delay: 0.7 },
  { id: 3, x: '34%', y: '56%', size: 5, duration: 4.8, delay: 1.2 },
  { id: 4, x: '48%', y: '70%', size: 7, duration: 6.8, delay: 0.3 },
  { id: 5, x: '60%', y: '60%', size: 4, duration: 5.5, delay: 1.5 },
  { id: 6, x: '74%', y: '72%', size: 5, duration: 5.9, delay: 0.9 },
  { id: 7, x: '86%', y: '58%', size: 6, duration: 6.4, delay: 0.4 },
];

export const SmogVisualShowcase = memo(function SmogVisualShowcase({
  context,
  plan,
  completedCount,
}: SmogVisualShowcaseProps) {
  const [activeTab, setActiveTab] = useState<VisualTab>('atmospheric');
  const [splitPercent, setSplitPercent] = useState<number>(52);
  const [activeHotspot, setActiveHotspot] = useState<HotspotId>('cap');
  const [defenseFocus, setDefenseFocus] = useState<DefenseFocusId>('indoor');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const cat = getAqiCategory(context.aqi);
  const particleIntensity = Math.min(1, Math.max(0.2, context.aqi / 420));
  const totalSteps = Math.max(plan.actions.length, 1);
  const completionPct = Math.round((completedCount / totalSteps) * 100);

  const markFailed = (key: string) => {
    setFailedImages((prev) => ({ ...prev, [key]: true }));
  };

  const hotspots: Array<{
    id: HotspotId;
    label: string;
    xClass: string;
    yClass: string;
    title: string;
    detail: string;
    metric: string;
  }> = [
    {
      id: 'cap',
      label: 'Inversion Lid',
      xClass: 'left-[22%]',
      yClass: 'top-[32%]',
      title: 'Thermal Inversion Lid (~120m Altitude)',
      detail:
        'Cold ground air traps warm exhaust underneath like a sealed ceiling before solar heating breaks it apart.',
      metric: `Peak Trapped AQI ${context.aqi}`,
    },
    {
      id: 'plume',
      label: 'Street Plume',
      xClass: 'left-[38%]',
      yClass: 'top-[70%]',
      title: 'Cold-Start & Corridor Plume Zone',
      detail:
        'Ground-level traffic emissions concentrate in stagnant morning air; avoid brisk outdoor cardio until mixing begins.',
      metric: `Exposure Cut ${plan.metrics.exposureCut}`,
    },
    {
      id: 'solar',
      label: 'Mixing Window',
      xClass: 'left-[77%]',
      yClass: 'top-[36%]',
      title: 'Afternoon Solar Boundary Mixing',
      detail:
        'Sunlight warms the surface, lifting the inversion cap so vertical air currents rapidly dilute trapped PM2.5.',
      metric: `Window ${plan.metrics.ventilationWindow}`,
    },
  ];

  const selectedHotspot = hotspots.find((h) => h.id === activeHotspot) ?? hotspots[0];

  return (
    <section className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-xs space-y-4 no-print">
      {/* Header & Interactive Mode Switch */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Layers className="w-4 h-4 text-teal-600 shrink-0" />
            <span>Interactive Atmospheric &amp; Protection Visualizer</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Compare trapped morning inversion against afternoon dispersion or inspect clean-room gear protocols
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Visual inspection mode"
          className="flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200 self-start sm:self-auto shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'atmospheric'}
            onClick={() => setActiveTab('atmospheric')}
            className={`relative px-2.5 py-1.5 rounded-md text-xs transition cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
              activeTab === 'atmospheric'
                ? 'bg-white text-slate-900 font-bold shadow-xs'
                : 'text-slate-600 hover:text-slate-900 font-medium'
            }`}
          >
            <Sun className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
            <span>Inversion Compare</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'defense'}
            onClick={() => setActiveTab('defense')}
            className={`relative px-2.5 py-1.5 rounded-md text-xs transition cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
              activeTab === 'defense'
                ? 'bg-white text-slate-900 font-bold shadow-xs'
                : 'text-slate-600 hover:text-slate-900 font-medium'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
            <span>Home &amp; Commute Kit</span>
          </button>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'atmospheric' ? (
          <motion.div
            key="atmospheric-tab"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-3"
          >
            {/* Interactive Split-Comparison Frame (16:9 responsive container) */}
            <div className="relative w-full aspect-[16/9] sm:aspect-[21/9] rounded-xl overflow-hidden border border-slate-200 bg-slate-900 select-none">
              {/* Base Layer: Clean Afternoon Solar Dispersion */}
              {failedImages.dispersion ? (
                <div className="absolute inset-0 bg-gradient-to-br from-sky-600 via-teal-600 to-emerald-700 flex items-center justify-center text-white/90">
                  <div className="text-center space-y-1">
                    <Sun className="w-8 h-8 mx-auto" />
                    <div className="text-xs font-semibold">Afternoon Solar Dispersion Window</div>
                  </div>
                </div>
              ) : (
                <img
                  src={ASSETS.dispersion}
                  alt="Clear sunlit winter afternoon boulevard during safe ventilation window"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={() => markFailed('dispersion')}
                  className="absolute inset-0 w-full h-full object-cover"
                />
              )}

              {/* Clipped Overlay Layer: Morning Thermal Inversion Cityscape */}
              <div
                className="absolute inset-0 will-change-transform"
                style={{ clipPath: `inset(0 ${100 - splitPercent}% 0 0)` }}
              >
                {failedImages.inversion ? (
                  <div className="absolute inset-0 bg-gradient-to-br from-slate-800 via-slate-700 to-amber-900/70 flex items-center justify-center text-slate-100">
                    <div className="text-center space-y-1">
                      <Wind className="w-8 h-8 mx-auto" />
                      <div className="text-xs font-semibold">Morning Thermal Inversion Haze</div>
                    </div>
                  </div>
                ) : (
                  <img
                    src={ASSETS.inversion}
                    alt="Winter city skyline under low-lying morning thermal inversion smog"
                    fetchPriority="high"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={() => markFailed('inversion')}
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                )}

                {/* Animated Suspended Particulate Drift (Compositor-only transform/opacity) */}
                <div className="absolute inset-0 pointer-events-none overflow-hidden">
                  {PARTICLE_SEEDS.map((p) => (
                    <motion.span
                      key={p.id}
                      aria-hidden="true"
                      className="absolute rounded-full bg-amber-200/70 blur-[0.5px]"
                      style={{
                        left: p.x,
                        top: p.y,
                        width: p.size,
                        height: p.size,
                      }}
                      animate={{
                        x: [0, 22, -8, 0],
                        y: [0, -10, 6, 0],
                        opacity: [0.15 * particleIntensity, 0.75 * particleIntensity, 0.2 * particleIntensity],
                      }}
                      transition={{
                        duration: p.duration,
                        delay: p.delay,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      }}
                    />
                  ))}
                </div>
              </div>

              {/* Contrast Scrim for Top & Bottom Readability */}
              <div
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-slate-950/75 via-slate-950/35 to-transparent pointer-events-none"
              />
              <div
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-slate-950/85 via-slate-950/45 to-transparent pointer-events-none"
              />

              {/* Top Corner Context Captions */}
              <div className="absolute top-3 left-3 right-3 flex items-start justify-between gap-2 pointer-events-none">
                <div className="bg-slate-950/75 backdrop-blur-sm border border-white/15 rounded-lg px-2.5 py-1.5 text-white">
                  <div className="text-[10px] font-mono text-rose-300 font-bold">06:30 – 09:30 INVERSION</div>
                  <div className="text-xs font-bold tabular-nums">
                    AQI {context.aqi} · {cat.shortLabel}
                  </div>
                </div>
                <div className="bg-slate-950/75 backdrop-blur-sm border border-white/15 rounded-lg px-2.5 py-1.5 text-white text-right">
                  <div className="text-[10px] font-mono text-emerald-300 font-bold">DISPERSION WINDOW</div>
                  <div className="text-xs font-bold tabular-nums">{plan.metrics.ventilationWindow}</div>
                </div>
              </div>

              {/* Interactive Environmental Hotspots */}
              {hotspots.map((spot) => {
                const isSelected = spot.id === activeHotspot;
                return (
                  <motion.button
                    key={spot.id}
                    type="button"
                    onClick={() => setActiveHotspot(spot.id)}
                    whileHover={{ scale: 1.06 }}
                    whileTap={{ scale: 0.96 }}
                    aria-pressed={isSelected}
                    className={`absolute ${spot.xClass} ${spot.yClass} -translate-x-1/2 -translate-y-1/2 z-20 flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold shadow-lg transition-colors cursor-pointer whitespace-nowrap ${
                      isSelected
                        ? 'bg-emerald-600 text-white border border-emerald-300'
                        : 'bg-slate-950/80 text-slate-100 border border-white/25 hover:bg-slate-900'
                    }`}
                  >
                    <Sparkles className="w-3 h-3 shrink-0" />
                    <span>{spot.label}</span>
                  </motion.button>
                );
              })}

              {/* Vertical Comparison Divider Line & Handle */}
              <div
                aria-hidden="true"
                className="absolute inset-y-0 z-10 w-0.5 bg-white/90 shadow-[0_0_12px_rgba(15,23,42,0.7)] pointer-events-none"
                style={{ left: `${splitPercent}%` }}
              >
                <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white text-slate-900 border border-slate-300 shadow-lg flex items-center justify-center">
                  <MoveHorizontal className="w-4 h-4" />
                </div>
              </div>

              {/* Accessible Full-Width Range Input for Smooth Scrubbing */}
              <input
                type="range"
                min={10}
                max={90}
                value={splitPercent}
                onChange={(e) => setSplitPercent(Number(e.target.value))}
                aria-label="Slide to compare morning thermal inversion smog with afternoon clean dispersion"
                aria-valuetext={`${splitPercent}% morning inversion visible`}
                className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize z-10 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
              />

              {/* Bottom Drag Hint & Live Progress */}
              <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2 text-[11px] text-slate-100 pointer-events-none">
                <span className="font-medium">Drag horizontally or click a zone pin to inspect boundary physics</span>
                <span className="font-mono font-bold tabular-nums text-emerald-300 shrink-0">
                  {completionPct}% steps active
                </span>
              </div>
            </div>

            {/* Active Hotspot Detail Readout */}
            <div aria-live="polite">
              <AnimatePresence mode="wait">
                <motion.div
                  key={selectedHotspot.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="space-y-0.5">
                    <div className="text-xs font-bold text-slate-900">{selectedHotspot.title}</div>
                    <p className="text-xs text-slate-600 leading-relaxed">{selectedHotspot.detail}</p>
                  </div>
                  <div className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-mono font-bold text-emerald-700 tabular-nums whitespace-nowrap shrink-0 self-start sm:self-center">
                    {selectedHotspot.metric}
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="defense-tab"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="grid grid-cols-1 md:grid-cols-2 gap-3.5"
          >
            {/* Card 1: Indoor Clean-Room HEPA Sanctuary */}
            <motion.button
              type="button"
              onClick={() => setDefenseFocus('indoor')}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.99 }}
              className={`group text-left rounded-xl overflow-hidden border transition cursor-pointer flex flex-col ${
                defenseFocus === 'indoor'
                  ? 'border-emerald-500 ring-1 ring-emerald-500/30 bg-emerald-50/30'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
                {failedImages.sanctuary ? (
                  <div className="w-full h-full bg-gradient-to-br from-emerald-50 to-teal-100 flex items-center justify-center text-emerald-700">
                    <Home className="w-10 h-10" />
                  </div>
                ) : (
                  <img
                    src={ASSETS.sanctuary}
                    alt="Sealed bright living room running a HEPA air purifier during winter smog"
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={() => markFailed('sanctuary')}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                )}
                {/* Animated Laminar Clean-Air Rings */}
                <div
                  aria-hidden="true"
                  className="absolute bottom-[20%] left-[56%] w-16 h-16 -translate-x-1/2 -translate-y-1/2 pointer-events-none"
                >
                  <motion.div
                    className="w-full h-full rounded-full border border-emerald-400/70"
                    animate={{ scale: [0.6, 1.5], opacity: [0.7, 0] }}
                    transition={{ duration: 2.6, repeat: Infinity, ease: 'easeOut' }}
                  />
                </div>
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-slate-950/80 via-slate-950/35 to-transparent pointer-events-none"
                />
                <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-white">
                  <span className="text-xs font-bold flex items-center gap-1.5">
                    <Home className="w-3.5 h-3.5 text-emerald-300" aria-hidden="true" />
                    Clean-Room Sanctuary
                  </span>
                  <span className="text-[11px] font-mono font-bold tabular-nums text-emerald-300">
                    {plan.metrics.indoorRedux}
                  </span>
                </div>
              </div>
              <div className="p-3.5 space-y-1 flex-1">
                <div className="text-xs font-bold text-slate-900">
                  Active Gear: {SETUP_LABELS[context.setup].split('(')[0].trim()}
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Seal window frames and run continuous recirculation in one primary room to maintain a low-PM2.5 sleep
                  and study sanctuary.
                </p>
              </div>
            </motion.button>

            {/* Card 2: Outdoor Commute & Personal Respiratory Shield */}
            <motion.button
              type="button"
              aria-pressed={defenseFocus === 'commute'}
              onClick={() => setDefenseFocus('commute')}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.99 }}
              className={`group text-left rounded-xl overflow-hidden border transition cursor-pointer flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600 ${
                defenseFocus === 'commute'
                  ? 'border-cyan-600 ring-1 ring-cyan-600/30 bg-cyan-50/30'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
                {failedImages.commute ? (
                  <div className="w-full h-full bg-gradient-to-br from-slate-100 to-cyan-100 flex items-center justify-center text-cyan-800">
                    <Route className="w-10 h-10" />
                  </div>
                ) : (
                  <img
                    src={ASSETS.commute}
                    alt="N95 FFP2 respirator mask, handheld PM2.5 monitor, and winter scarf kit"
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={() => markFailed('commute')}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                )}
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-slate-950/80 via-slate-950/35 to-transparent pointer-events-none"
                />
                <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-white">
                  <span className="text-xs font-bold flex items-center gap-1.5">
                    <Route className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
                    Transit &amp; Mask Seal Protocol
                  </span>
                  <span className="text-[11px] font-mono font-bold tabular-nums text-cyan-300">
                    {plan.metrics.exposureCut}
                  </span>
                </div>
              </div>
              <div className="p-3.5 space-y-1 flex-1">
                <div className="text-xs font-bold text-slate-900">N95 / FFP2 Airtight Seal &amp; Route Timing</div>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Pinch the nasal bridge before stepping onto arterial roads and switch short cold-start car trips to
                  grouped transit or midday walks.
                </p>
              </div>
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
});
