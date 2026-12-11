import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { FactorAnalysis, FactorBucket, FactorKey } from '../types/hr';

interface FactorAnalysisSectionProps {
  factors: Record<FactorKey, FactorAnalysis>;
  factorList: FactorAnalysis[];
  overallAttritionRate: number;
}

export function FactorAnalysisSection({
  factors,
  factorList,
  overallAttritionRate,
}: FactorAnalysisSectionProps) {
  const [selectedKey, setSelectedKey] = useState<FactorKey>('overtime');
  const activeFactor = factors[selectedKey];
  const maxSpread = Math.max(1, ...factorList.map((f) => f.spreadPp));

  return (
    <section id="factors" aria-label="Six-factor attrition association analysis" className="scroll-mt-24 space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-semibold tracking-tight text-[#0B192C]">
            Six-Factor Association Analysis
          </h2>
          <p className="mt-0.5 text-sm text-slate-600">
            Select any factor below to inspect observed attrition rates across overtime, compensation, tenure, manager rating, promotion gap, and performance rating.
          </p>
        </div>
        <div className="text-xs text-slate-500">
          Observational associations only · No causal claims implied
        </div>
      </div>

      {/* All 6 Factors Overview Grid (Clickable to Inspect Deep-Dive) */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
        {factorList.map((factor) => {
          const isSelected = factor.key === selectedKey;
          const barPct = Math.min(100, Math.max(4, (factor.spreadPp / maxSpread) * 100));
          return (
            <button
              key={factor.key}
              type="button"
              aria-pressed={isSelected}
              onClick={() => setSelectedKey(factor.key)}
              className={`group flex flex-col justify-between rounded-xl border p-4 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488] ${
                isSelected
                  ? 'border-[#0B192C] bg-[#0B192C] text-white'
                  : 'border-slate-200 bg-white text-[#0B192C] hover:border-[#0D9488]'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="font-display text-sm font-semibold">
                    {factor.title}
                  </div>
                  <div
                    className={`font-mono text-xs font-semibold tabular-nums whitespace-nowrap ${
                      isSelected ? 'text-[#5EEAD4]' : 'text-[#0F766E]'
                    }`}
                  >
                    {factor.spreadPp.toFixed(1)} pp gap
                  </div>
                </div>

                {/* Relative Spread Bar */}
                <div
                  className={`mt-2.5 h-1 w-full overflow-hidden rounded-full ${
                    isSelected ? 'bg-white/15' : 'bg-slate-100'
                  }`}
                >
                  <div
                    className={`h-full rounded-full transition-all duration-200 ${
                      isSelected ? 'bg-[#2DD4BF]' : 'bg-[#0D9488]'
                    }`}
                    style={{ width: `${barPct}%` }}
                  />
                </div>
              </div>

              <div className="mt-3 space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className={isSelected ? 'text-slate-300' : 'text-slate-500'}>
                    Highest cohort
                  </span>
                  <span className="font-mono font-medium tabular-nums truncate">
                    {factor.highestBucket
                      ? `${factor.highestBucket.shortLabel} (${factor.highestBucket.attritionRate.toFixed(1)}%)`
                      : '—'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className={isSelected ? 'text-slate-300' : 'text-slate-500'}>
                    Exited vs. Active
                  </span>
                  <span className="font-mono tabular-nums truncate">
                    {factor.leaverMeanText} vs. {factor.activeMeanText}
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Factor Deep-Dive Chart + Tabular Breakdown */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 md:flex-row md:items-start md:justify-between">
          <div>
            <h3 className="font-display text-base font-semibold text-[#0B192C]">
              {activeFactor.title} — Attrition Rate by Segment (%)
            </h3>
            <p className="mt-0.5 text-xs text-slate-600">{activeFactor.subtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs text-slate-600 tabular-nums">
            <span>
              Exited mean: <strong className="text-[#0B192C]">{activeFactor.leaverMeanText}</strong>
            </span>
            <span className="text-slate-300" aria-hidden="true">|</span>
            <span>
              Active mean: <strong className="text-[#0F766E]">{activeFactor.activeMeanText}</strong>
            </span>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Bar Chart for Selected Factor */}
          <div className="lg:col-span-7">
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={activeFactor.buckets}
                  margin={{ top: 28, right: 24, left: 10, bottom: 16 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis
                    dataKey="shortLabel"
                    interval={0}
                    tick={{ fill: '#0B192C', fontSize: 11, fontWeight: 500 }}
                    axisLine={{ stroke: '#CBD5E1' }}
                    tickLine={false}
                  />
                  <YAxis
                    width={54}
                    tickFormatter={(v) => `${v}%`}
                    domain={[0, (dataMax: number) => Math.max(30, Math.ceil(dataMax / 10) * 10 + 10)]}
                    tick={{ fill: '#475569', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    label={{
                      value: 'Attrition Rate (%)',
                      angle: -90,
                      position: 'insideLeft',
                      offset: 4,
                      style: { fill: '#64748B', fontSize: 11, fontWeight: 500, textAnchor: 'middle' },
                    }}
                  />
                  <Tooltip
                    cursor={{ fill: '#F1F5F9' }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const bucket = payload[0].payload as FactorBucket;
                      return (
                        <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs shadow-sm">
                          <div className="font-semibold text-[#0B192C]">{bucket.label}</div>
                          <div className="mt-1.5 space-y-1 font-mono tabular-nums text-slate-600">
                            <div>
                              Attrition Rate:{' '}
                              <span className="font-semibold text-[#0B192C]">
                                {bucket.attritionRate.toFixed(1)}%
                              </span>
                            </div>
                            <div>
                              Exits / Headcount: {bucket.exits} / {bucket.headcount}
                            </div>
                            <div>Share of Total Exits: {bucket.shareOfExits.toFixed(1)}%</div>
                          </div>
                        </div>
                      );
                    }}
                  />
                  <ReferenceLine
                    y={overallAttritionRate}
                    stroke="#0F766E"
                    strokeDasharray="4 4"
                    strokeWidth={1.5}
                    label={{
                      value: `Avg ${overallAttritionRate.toFixed(1)}%`,
                      position: 'insideTopRight',
                      fill: '#0F766E',
                      fontSize: 11,
                      fontWeight: 600,
                    }}
                  />
                  <Bar dataKey="attritionRate" radius={[5, 5, 0, 0]} maxBarSize={52}>
                    {activeFactor.buckets.map((bucket) => (
                      <Cell
                        key={bucket.label}
                        fill={
                          bucket.attritionRate >= overallAttritionRate ? '#0B192C' : '#0D9488'
                        }
                      />
                    ))}
                    <LabelList
                      dataKey="attritionRate"
                      position="top"
                      offset={6}
                      formatter={(val: unknown) => `${Number(val).toFixed(1)}%`}
                      style={{
                        fill: '#0B192C',
                        fontSize: 11,
                        fontWeight: 600,
                        fontFamily: 'IBM Plex Mono, monospace',
                      }}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#0B192C]" aria-hidden="true" />
                At or above slice avg ({overallAttritionRate.toFixed(1)}%)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#0D9488]" aria-hidden="true" />
                Below slice avg
              </span>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-600">
              <strong className="font-semibold text-[#0B192C]">Observed association:</strong>{' '}
              {activeFactor.associationSummary}
            </p>
          </div>

          {/* Clean Hairline Cohort Table */}
          <div className="lg:col-span-5">
            <div className="overflow-x-auto border-t border-b border-slate-200">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-slate-600">
                    <th className="px-3 py-2.5 font-semibold">Segment</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Headcount</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Exits</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activeFactor.buckets.map((b) => {
                    const isElevated = b.attritionRate >= overallAttritionRate && b.headcount > 0;
                    return (
                      <tr key={b.label} className="transition-colors hover:bg-slate-50/70">
                        <td className="px-3 py-2.5 font-medium text-[#0B192C]">{b.label}</td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-600">
                          {b.headcount}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-600">
                          {b.exits}
                        </td>
                        <td
                          className={`px-3 py-2.5 text-right font-mono font-semibold tabular-nums ${
                            isElevated ? 'text-[#0B192C]' : 'text-[#0F766E]'
                          }`}
                        >
                          {b.attritionRate.toFixed(1)}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="mt-3 text-xs leading-relaxed text-slate-500">
              Dashed reference line indicates the active slice average ({overallAttritionRate.toFixed(1)}%).
              Dark navy bars highlight cohorts at or above average; teal bars indicate cohorts below average.
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
