import { memo, useMemo, useState } from 'react';
import { BarChart3, TrendingDown } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ActionPlan, SmogContext } from '../types/smog';

interface AqiProjectionChartProps {
  context: SmogContext;
  plan: ActionPlan;
  completedIds: Record<string, boolean>;
}

type ChartMode = 'line' | 'bar';

interface ProjectionPoint {
  time: string;
  phase: string;
  baselineAqi: number;
  projectedAqi: number;
  currentAqi: number;
  reductionPct: number;
}

const SETUP_REDUCTION_FACTOR: Record<SmogContext['setup'], number> = {
  hepa_purifier: 0.72,
  diy_boxfan: 0.64,
  whole_house_central: 0.58,
  no_purifier_basic: 0.48,
};

const LOCATION_EXPOSURE_MULTIPLIER: Record<SmogContext['location'], number> = {
  main_road_apartment: 1.04,
  industrial_construction_belt: 1.06,
  inner_residential_lane: 0.96,
  suburban_independent: 0.94,
  highrise_upper_floor: 0.9,
};

const TIME_WINDOWS: Array<{
  time: string;
  phase: string;
  inversionFactor: number;
  mitigationWeight: number;
}> = [
  { time: '06:30', phase: 'Morning Inversion', inversionFactor: 1.0, mitigationWeight: 0.95 },
  { time: '09:00', phase: 'Commute Peak', inversionFactor: 1.05, mitigationWeight: 0.92 },
  { time: '13:00', phase: 'Solar Dispersion', inversionFactor: 0.68, mitigationWeight: 0.78 },
  { time: '15:30', phase: 'Late Afternoon', inversionFactor: 0.74, mitigationWeight: 0.85 },
  { time: '18:30', phase: 'Evening Rush', inversionFactor: 0.96, mitigationWeight: 0.94 },
  { time: '21:30', phase: 'Night Inversion', inversionFactor: 0.92, mitigationWeight: 0.98 },
  { time: '02:00', phase: 'Sleep Sanctuary', inversionFactor: 0.88, mitigationWeight: 1.0 },
];

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: ProjectionPoint }>;
  showCurrentProgress: boolean;
}

function ProjectionTooltip({ active, payload, showCurrentProgress }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload;
  if (!point) return null;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-lg text-xs space-y-1.5 min-w-[195px]">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-1.5">
        <span className="font-bold text-slate-900 font-mono tabular-nums">{point.time}</span>
        <span className="text-[11px] font-medium text-slate-500">{point.phase}</span>
      </div>

      <div className="space-y-1">
        <div className="flex items-center justify-between gap-3">
          <span className="text-slate-600 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-xs bg-rose-500 inline-block" />
            Baseline (No Action)
          </span>
          <span className="font-mono font-bold tabular-nums text-rose-700">{point.baselineAqi} AQI</span>
        </div>

        {showCurrentProgress && (
          <div className="flex items-center justify-between gap-3">
            <span className="text-slate-600 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-xs bg-amber-500 inline-block" />
              Checked Steps Only
            </span>
            <span className="font-mono font-bold tabular-nums text-amber-700">{point.currentAqi} AQI</span>
          </div>
        )}

        <div className="flex items-center justify-between gap-3">
          <span className="text-slate-600 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-xs bg-emerald-600 inline-block" />
            Full Plan Applied
          </span>
          <span className="font-mono font-bold tabular-nums text-emerald-700">{point.projectedAqi} AQI</span>
        </div>
      </div>

      <div className="pt-1 border-t border-slate-100 flex items-center justify-between text-[11px]">
        <span className="text-slate-500">Projected Reduction</span>
        <span className="font-mono font-bold tabular-nums text-emerald-700">-{point.reductionPct}%</span>
      </div>
    </div>
  );
}

export const AqiProjectionChart = memo(function AqiProjectionChart({
  context,
  plan,
  completedIds,
}: AqiProjectionChartProps) {
  const [chartMode, setChartMode] = useState<ChartMode>('line');

  const totalSteps = Math.max(plan.actions.length, 1);
  const completedCount = plan.actions.filter((a) => completedIds[a.id]).length;
  const completionRatio = completedCount / totalSteps;
  const showCurrentProgress = completedCount > 0 && completedCount < totalSteps;

  const { data, avgBaseline, avgProjected, peakDrop } = useMemo(() => {
    const baseReduction = SETUP_REDUCTION_FACTOR[context.setup] ?? 0.6;
    const modeBonus =
      context.mode === 'iaq_lab' ? 0.05 : context.mode === 'sustainable_swaps' ? 0.03 : 0.04;
    const locMultiplier = LOCATION_EXPOSURE_MULTIPLIER[context.location] ?? 1.0;

    const points: ProjectionPoint[] = TIME_WINDOWS.map((win) => {
      const baseline = Math.min(500, Math.max(40, Math.round(context.aqi * win.inversionFactor * locMultiplier)));
      const effectiveReduction = Math.min(0.82, (baseReduction + modeBonus) * win.mitigationWeight);
      const projected = Math.max(24, Math.round(baseline * (1 - effectiveReduction)));
      const current = Math.round(baseline - (baseline - projected) * completionRatio);
      const reductionPct = Math.round(((baseline - projected) / baseline) * 100);

      return {
        time: win.time,
        phase: win.phase,
        baselineAqi: baseline,
        projectedAqi: projected,
        currentAqi: current,
        reductionPct,
      };
    });

    const meanBase = Math.round(points.reduce((acc, p) => acc + p.baselineAqi, 0) / points.length);
    const meanProj = Math.round(points.reduce((acc, p) => acc + p.projectedAqi, 0) / points.length);
    const maxDrop = Math.max(...points.map((p) => p.baselineAqi - p.projectedAqi));

    return {
      data: points,
      avgBaseline: meanBase,
      avgProjected: meanProj,
      peakDrop: maxDrop,
    };
  }, [context.aqi, context.location, context.mode, context.setup, completionRatio]);

  const yDomainMax = Math.min(520, Math.max(200, Math.ceil((Math.max(...data.map((d) => d.baselineAqi)) + 40) / 50) * 50));

  return (
    <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-4 print-card">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <TrendingDown className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Projected 24-Hour Air Quality Improvement</span>
          </h3>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 mt-0.5 tabular-nums">
            <span>
              24h Avg Exposure:{' '}
              <strong className="font-mono text-rose-700">{avgBaseline}</strong> →{' '}
              <strong className="font-mono text-emerald-700">{avgProjected} AQI</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Peak Drop: <strong className="font-mono text-emerald-700">-{peakDrop} AQI</strong>
            </span>
            {completedCount > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  Checklist Progress: <strong className="font-mono text-slate-700">{completedCount}/{totalSteps}</strong>
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200 self-start sm:self-auto shrink-0 no-print">
          <button
            type="button"
            aria-pressed={chartMode === 'line'}
            onClick={() => setChartMode('line')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs transition cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
              chartMode === 'line'
                ? 'bg-white text-slate-900 font-bold shadow-xs'
                : 'text-slate-600 hover:text-slate-900 font-medium'
            }`}
          >
            <TrendingDown className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
            <span>Trend Line</span>
          </button>
          <button
            type="button"
            aria-pressed={chartMode === 'bar'}
            onClick={() => setChartMode('bar')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs transition cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
              chartMode === 'bar'
                ? 'bg-white text-slate-900 font-bold shadow-xs'
                : 'text-slate-600 hover:text-slate-900 font-medium'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5 text-cyan-600" aria-hidden="true" />
            <span>Bar Chart</span>
          </button>
        </div>
      </div>

      {/* Explicit Text Legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-slate-600 font-medium">
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-rose-500 inline-block rounded-full" />
          Unmitigated Baseline (AQI)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-emerald-600 inline-block rounded-full" />
          Projected With Plan Steps (AQI)
        </span>
        {showCurrentProgress && (
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-amber-500 inline-block rounded-full" />
            Active Checked Progress ({completedCount}/{totalSteps})
          </span>
        )}
        <span className="flex items-center gap-1.5 text-slate-500">
          <span className="w-3 border-t border-dashed border-slate-400 inline-block" />
          Moderate Threshold (100 AQI)
        </span>
      </div>

      {/* Responsive Recharts Canvas */}
      <div className="h-60 sm:h-64 w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          {chartMode === 'line' ? (
            <AreaChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
              <defs>
                <linearGradient id="baselineFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.18} />
                  <stop offset="95%" stopColor="#f43f5e" stopOpacity={0.01} />
                </linearGradient>
                <linearGradient id="projectedFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#059669" stopOpacity={0.24} />
                  <stop offset="95%" stopColor="#059669" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="time"
                tick={{ fontSize: 11, fill: '#64748b', fontFamily: 'var(--font-mono)' }}
                axisLine={{ stroke: '#cbd5e1' }}
                tickLine={false}
              />
              <YAxis
                domain={[0, yDomainMax]}
                tick={{ fontSize: 11, fill: '#64748b', fontFamily: 'var(--font-mono)' }}
                axisLine={false}
                tickLine={false}
                width={44}
              />
              <Tooltip content={<ProjectionTooltip showCurrentProgress={showCurrentProgress} />} />
              <ReferenceLine
                y={100}
                stroke="#94a3b8"
                strokeDasharray="4 4"
                label={{
                  value: 'AQI 100',
                  position: 'insideTopRight',
                  fill: '#64748b',
                  fontSize: 10,
                }}
              />
              <Area
                type="monotone"
                dataKey="baselineAqi"
                name="Baseline Exposure"
                stroke="#e11d48"
                strokeWidth={2}
                fill="url(#baselineFill)"
                dot={{ r: 3, fill: '#e11d48', strokeWidth: 0 }}
                activeDot={{ r: 5 }}
                isAnimationActive={false}
              />
              {showCurrentProgress && (
                <Area
                  type="monotone"
                  dataKey="currentAqi"
                  name="Checked Steps Progress"
                  stroke="#d97706"
                  strokeWidth={2}
                  strokeDasharray="5 4"
                  fill="none"
                  dot={{ r: 2.5, fill: '#d97706', strokeWidth: 0 }}
                  isAnimationActive={false}
                />
              )}
              <Area
                type="monotone"
                dataKey="projectedAqi"
                name="Projected With Plan"
                stroke="#059669"
                strokeWidth={2.5}
                fill="url(#projectedFill)"
                dot={{ r: 3.5, fill: '#059669', strokeWidth: 0 }}
                activeDot={{ r: 5 }}
                isAnimationActive={false}
              />
            </AreaChart>
          ) : (
            <BarChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }} barGap={4}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="time"
                tick={{ fontSize: 11, fill: '#64748b', fontFamily: 'var(--font-mono)' }}
                axisLine={{ stroke: '#cbd5e1' }}
                tickLine={false}
              />
              <YAxis
                domain={[0, yDomainMax]}
                tick={{ fontSize: 11, fill: '#64748b', fontFamily: 'var(--font-mono)' }}
                axisLine={false}
                tickLine={false}
                width={44}
              />
              <Tooltip
                cursor={{ fill: '#f1f5f9' }}
                content={<ProjectionTooltip showCurrentProgress={showCurrentProgress} />}
              />
              <ReferenceLine
                y={100}
                stroke="#94a3b8"
                strokeDasharray="4 4"
                label={{
                  value: 'AQI 100',
                  position: 'insideTopRight',
                  fill: '#64748b',
                  fontSize: 10,
                }}
              />
              <Bar
                dataKey="baselineAqi"
                name="Baseline Exposure"
                fill="#f43f5e"
                radius={[4, 4, 0, 0]}
                maxBarSize={26}
                isAnimationActive={false}
              />
              {showCurrentProgress && (
                <Bar
                  dataKey="currentAqi"
                  name="Checked Steps Progress"
                  fill="#f59e0b"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={26}
                  isAnimationActive={false}
                />
              )}
              <Bar
                dataKey="projectedAqi"
                name="Projected With Plan"
                fill="#059669"
                radius={[4, 4, 0, 0]}
                maxBarSize={26}
                isAnimationActive={false}
              />
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
});
