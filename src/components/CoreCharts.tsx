import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  LabelList,
  Line,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  DepartmentStat,
  ExitReasonStat,
  ExitTypeStat,
  SatisfactionStat,
} from '../types/hr';

interface CoreChartsProps {
  departmentStats: DepartmentStat[];
  exitTypeStats: ExitTypeStat[];
  exitReasonStats: ExitReasonStat[];
  satisfactionStats: SatisfactionStat[];
  overallAttritionRate: number;
  totalExits: number;
  voluntaryExits: number;
  otherExits: number;
  voluntaryExitShare: number;
  otherExitShare: number;
  satisfactionMax: number;
}

const OTHER_EXIT_COLORS = ['#0D9488', '#3B82A6', '#64748B', '#94A3B8'];

function getExitSliceColor(item: ExitTypeStat, index: number): string {
  if (item.category === 'Voluntary') return '#0B192C';
  return OTHER_EXIT_COLORS[(index - 1 + OTHER_EXIT_COLORS.length) % OTHER_EXIT_COLORS.length];
}

export function CoreCharts({
  departmentStats,
  exitTypeStats,
  exitReasonStats,
  satisfactionStats,
  overallAttritionRate,
  totalExits,
  voluntaryExits,
  otherExits,
  voluntaryExitShare,
  otherExitShare,
  satisfactionMax,
}: CoreChartsProps) {
  const hasData = departmentStats.length > 0;

  return (
    <section id="charts" aria-label="Core attrition visualizations" className="scroll-mt-24 space-y-5">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-semibold tracking-tight text-[#0B192C]">
            Core Attrition Visualizations
          </h2>
          <p className="mt-0.5 text-sm text-slate-600">
            Three interactive views tracking department attrition rates, voluntary vs. other exits, and job satisfaction patterns.
          </p>
        </div>
        <div className="text-xs text-slate-500">
          Active slice average:{' '}
          <span className="font-mono font-semibold text-[#0B192C] tabular-nums">
            {overallAttritionRate.toFixed(1)}%
          </span>
        </div>
      </div>

      {!hasData ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center">
          <p className="text-sm font-medium text-[#0B192C]">No records available to visualize.</p>
          <p className="mt-1 text-xs text-slate-500">
            Adjust or reset the active Department, Job Level, or Location filters to restore charts.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          {/* Chart 1: Horizontal Bar Chart — Department-wise Attrition Rate */}
          <article className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 sm:p-6 xl:col-span-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-display text-base font-semibold text-[#0B192C]">
                  Department-Wise Attrition Rate (%)
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  Ranked highest to lowest · Hover any bar for exact exits, headcount, and average leaver tenure
                </p>
              </div>
              <span className="font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                {departmentStats.length} {departmentStats.length === 1 ? 'dept' : 'depts'}
              </span>
            </div>

            <div className="mt-4 h-[330px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={departmentStats}
                  layout="vertical"
                  margin={{ top: 22, right: 54, left: 4, bottom: 24 }}
                >
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E2E8F0" />
                  <XAxis
                    type="number"
                    domain={[0, (dataMax: number) => Math.max(30, Math.ceil(dataMax / 5) * 5 + 8)]}
                    tickFormatter={(v) => `${v}%`}
                    tick={{ fill: '#475569', fontSize: 11 }}
                    axisLine={{ stroke: '#CBD5E1' }}
                    tickLine={false}
                    label={{
                      value: 'Attrition Rate (%)',
                      position: 'insideBottom',
                      offset: -14,
                      style: { fill: '#64748B', fontSize: 11, fontWeight: 500 },
                    }}
                  />
                  <YAxis
                    type="category"
                    dataKey="department"
                    width={118}
                    tick={{ fill: '#0B192C', fontSize: 12, fontWeight: 500 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: '#F1F5F9' }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const d = payload[0].payload as DepartmentStat;
                      return (
                        <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs shadow-sm">
                          <div className="font-semibold text-[#0B192C]">{d.department}</div>
                          <div className="mt-1.5 space-y-1 font-mono tabular-nums text-slate-600">
                            <div>
                              Attrition Rate:{' '}
                              <span className="font-semibold text-[#0B192C]">
                                {d.attritionRate.toFixed(1)}%
                              </span>
                            </div>
                            <div>
                              Exits / Headcount: {d.exits} / {d.headcount}
                            </div>
                            <div>
                              Avg Leaver Tenure: {d.exits > 0 ? `${d.avgTenureLeft.toFixed(1)} yrs` : '—'}
                            </div>
                          </div>
                        </div>
                      );
                    }}
                  />
                  {departmentStats.length > 1 && (
                    <ReferenceLine
                      x={overallAttritionRate}
                      stroke="#0F766E"
                      strokeDasharray="4 4"
                      strokeWidth={1.5}
                      label={{
                        value: `Avg ${overallAttritionRate.toFixed(1)}%`,
                        position: 'top',
                        fill: '#0F766E',
                        fontSize: 11,
                        fontWeight: 600,
                      }}
                    />
                  )}
                  <Bar dataKey="attritionRate" radius={[0, 5, 5, 0]} maxBarSize={24}>
                    {departmentStats.map((entry) => (
                      <Cell
                        key={entry.department}
                        fill={entry.attritionRate >= overallAttritionRate ? '#0B192C' : '#0D9488'}
                      />
                    ))}
                    <LabelList
                      dataKey="attritionRate"
                      position="right"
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

            <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-100 pt-3.5 text-xs text-slate-600">
              <span className="inline-flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#0B192C]" aria-hidden="true" />
                At or above slice average ({overallAttritionRate.toFixed(1)}%)
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#0D9488]" aria-hidden="true" />
                Below slice average
              </span>
              {departmentStats.length > 1 && (
                <span className="inline-flex items-center gap-2">
                  <span className="h-0.5 w-4 border-t-2 border-dashed border-[#0F766E]" aria-hidden="true" />
                  Slice benchmark line
                </span>
              )}
            </div>
          </article>

          {/* Chart 2: Donut Chart — Attrition by Exit Type (Voluntary vs. Other Exits) */}
          <article className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 sm:p-6 xl:col-span-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-display text-base font-semibold text-[#0B192C]">
                  Attrition by Exit Type
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  Voluntary ({voluntaryExitShare.toFixed(1)}%) vs. involuntary &amp; other exits ({otherExitShare.toFixed(1)}%)
                </p>
              </div>
              <span className="font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                {totalExits} {totalExits === 1 ? 'exit' : 'exits'}
              </span>
            </div>

            {totalExits === 0 ? (
              <div className="flex flex-1 items-center justify-center py-16 text-xs text-slate-500">
                No departures recorded in the active filter selection.
              </div>
            ) : (
              <div className="mt-3 flex flex-1 flex-col justify-between gap-4">
                <div className="relative h-[210px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={exitTypeStats}
                        dataKey="count"
                        nameKey="exitType"
                        cx="50%"
                        cy="50%"
                        innerRadius={58}
                        outerRadius={84}
                        paddingAngle={exitTypeStats.length > 1 ? 2 : 0}
                        stroke="#FFFFFF"
                        strokeWidth={2}
                      >
                        {exitTypeStats.map((entry, idx) => (
                          <Cell
                            key={entry.exitType}
                            fill={getExitSliceColor(entry, idx)}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        content={({ active, payload }) => {
                          if (!active || !payload?.length) return null;
                          const item = payload[0].payload as ExitTypeStat;
                          return (
                            <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-sm">
                              <div className="font-semibold text-[#0B192C]">
                                {item.exitType}{' '}
                                <span className="font-normal text-slate-500">
                                  ({item.category === 'Voluntary' ? 'Employee-initiated' : 'Other exit'})
                                </span>
                              </div>
                              <div className="mt-1 font-mono tabular-nums text-slate-600">
                                {item.count} {item.count === 1 ? 'exit' : 'exits'} ({item.share.toFixed(1)}% of all exits)
                              </div>
                            </div>
                          );
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <span className="font-mono text-2xl font-semibold text-[#0B192C] tabular-nums">
                      {totalExits}
                    </span>
                    <span className="text-[11px] font-medium text-slate-500">
                      {totalExits === 1 ? 'Total Exit' : 'Total Exits'}
                    </span>
                  </div>
                </div>

                {/* Clear Legend with Visual Share Bars Distinguishing Voluntary vs Other Exits */}
                <div className="space-y-3 border-t border-slate-100 pt-3">
                  {exitTypeStats.map((item, idx) => {
                    const color = getExitSliceColor(item, idx);
                    return (
                      <div key={item.exitType} className="space-y-1.5 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-xs"
                              style={{ backgroundColor: color }}
                              aria-hidden="true"
                            />
                            <span className="font-semibold text-[#0B192C] truncate">{item.exitType}</span>
                            <span className="text-slate-500 whitespace-nowrap">
                              · {item.category === 'Voluntary' ? 'Employee-initiated' : 'Other exit'}
                            </span>
                          </div>
                          <div className="shrink-0 font-mono tabular-nums text-slate-600">
                            <span className="font-semibold text-[#0B192C]">{item.count}</span>
                            <span className="ml-2 font-medium text-[#0F766E]">
                              {item.share.toFixed(1)}%
                            </span>
                          </div>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full transition-all duration-200"
                            style={{ width: `${Math.max(2, item.share)}%`, backgroundColor: color }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Voluntary vs Other Summary + Top Recorded Voluntary Exit Reasons */}
                <div className="border-t border-slate-100 pt-3 text-xs">
                  <div className="flex items-center justify-between gap-2 text-slate-600">
                    <span>Voluntary vs. Other split</span>
                    <span className="font-mono tabular-nums text-[#0B192C] whitespace-nowrap">
                      <strong>{voluntaryExits}</strong> voluntary · <strong>{otherExits}</strong> other
                    </span>
                  </div>

                  {exitReasonStats.length > 0 && (
                    <div className="mt-2 leading-relaxed text-slate-600">
                      <span className="font-semibold text-[#0B192C]">Top voluntary reasons: </span>
                      {exitReasonStats.slice(0, 3).map((r, idx) => (
                        <span key={r.reason}>
                          {r.reason}{' '}
                          <span className="font-mono text-slate-500 tabular-nums">
                            ({r.count} · {r.share.toFixed(0)}%)
                          </span>
                          {idx < Math.min(2, exitReasonStats.length - 1) ? ', ' : ''}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </article>

          {/* Chart 3: Composed Bar + Line Chart — Job Satisfaction vs Attrition */}
          <article className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 sm:p-6 xl:col-span-12">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h3 className="font-display text-base font-semibold text-[#0B192C]">
                  Job Satisfaction (1–{satisfactionMax} Scale) vs. Observed Attrition Rate (%)
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  Columns show employee headcount per satisfaction rating; teal trend line shows observed attrition rate (%) for each tier
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
                <span className="inline-flex items-center gap-2 whitespace-nowrap">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#CBD5E1]" aria-hidden="true" />
                  Headcount (Left Axis)
                </span>
                <span className="inline-flex items-center gap-2 whitespace-nowrap">
                  <span className="h-0.5 w-4 bg-[#0D9488]" aria-hidden="true" />
                  Attrition Rate % (Right Axis)
                </span>
              </div>
            </div>

            <div className="mt-4 h-[310px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={satisfactionStats}
                  margin={{ top: 28, right: 24, left: 12, bottom: 24 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis
                    dataKey="label"
                    interval={0}
                    tickFormatter={(val: string) => val.replace(' · ', ' ')}
                    tick={{ fill: '#0B192C', fontSize: 11, fontWeight: 500 }}
                    axisLine={{ stroke: '#CBD5E1' }}
                    tickLine={false}
                    label={{
                      value: `Job Satisfaction Score (1 = Lowest to ${satisfactionMax} = Highest)`,
                      position: 'insideBottom',
                      offset: -14,
                      style: { fill: '#64748B', fontSize: 11, fontWeight: 500 },
                    }}
                  />
                  <YAxis
                    yAxisId="left"
                    width={54}
                    tick={{ fill: '#64748B', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    label={{
                      value: 'Headcount',
                      angle: -90,
                      position: 'insideLeft',
                      offset: 4,
                      style: { fill: '#64748B', fontSize: 11, fontWeight: 500, textAnchor: 'middle' },
                    }}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    width={54}
                    tickFormatter={(v) => `${v}%`}
                    domain={[0, (dataMax: number) => Math.max(35, Math.ceil(dataMax / 10) * 10 + 10)]}
                    tick={{ fill: '#0F766E', fontSize: 11, fontWeight: 500 }}
                    axisLine={false}
                    tickLine={false}
                    label={{
                      value: 'Attrition %',
                      angle: 90,
                      position: 'insideRight',
                      offset: 4,
                      style: { fill: '#0F766E', fontSize: 11, fontWeight: 500, textAnchor: 'middle' },
                    }}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const item = payload[0].payload as SatisfactionStat;
                      return (
                        <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs shadow-sm">
                          <div className="font-semibold text-[#0B192C]">Satisfaction {item.label}</div>
                          <div className="mt-1.5 space-y-1 font-mono tabular-nums text-slate-600">
                            <div>
                              Attrition Rate:{' '}
                              <span className="font-semibold text-[#0F766E]">
                                {item.attritionRate.toFixed(1)}%
                              </span>
                            </div>
                            <div>Exits: {item.exits}</div>
                            <div>Headcount: {item.headcount}</div>
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Bar
                    yAxisId="left"
                    dataKey="headcount"
                    fill="#CBD5E1"
                    radius={[5, 5, 0, 0]}
                    maxBarSize={52}
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="attritionRate"
                    stroke="#0D9488"
                    strokeWidth={3}
                    dot={{ r: 5, fill: '#0B192C', stroke: '#FFFFFF', strokeWidth: 2 }}
                    activeDot={{ r: 7, fill: '#0D9488', stroke: '#0B192C', strokeWidth: 2 }}
                  >
                    <LabelList
                      dataKey="attritionRate"
                      position="top"
                      offset={12}
                      formatter={(val: unknown) => `${Number(val).toFixed(1)}%`}
                      style={{
                        fill: '#0B192C',
                        fontSize: 11,
                        fontWeight: 600,
                        fontFamily: 'IBM Plex Mono, monospace',
                      }}
                    />
                  </Line>
                </ComposedChart>
              </ResponsiveContainer>
            </div>

            {/* Clean Direct Readout Strip per Satisfaction Level */}
            <div
              className={`mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3.5 ${
                satisfactionStats.length === 4 ? 'sm:grid-cols-4' : 'sm:grid-cols-5'
              }`}
            >
              {satisfactionStats.map((s) => (
                <div key={s.level} className="text-xs">
                  <div className="font-medium text-[#0B192C]">{s.label}</div>
                  <div className="mt-0.5 font-mono text-slate-600 tabular-nums">
                    <span className="font-semibold text-[#0F766E]">{s.attritionRate.toFixed(1)}%</span>
                    <span className="ml-1.5 text-slate-400">
                      ({s.exits}/{s.headcount})
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </article>
        </div>
      )}
    </section>
  );
}
