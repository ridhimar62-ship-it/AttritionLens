import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import type { KpiMetrics } from '../types/hr';

interface KpiGridProps {
  kpis: KpiMetrics;
  isFiltered: boolean;
}

export function KpiGrid({ kpis, isFiltered }: KpiGridProps) {
  const rateDelta = Number((kpis.attritionRate - kpis.baselineAttritionRate).toFixed(1));
  const rateDeltaText = !isFiltered
    ? 'Organization-wide baseline'
    : Math.abs(rateDelta) < 0.1
      ? `Matches overall baseline (${kpis.baselineAttritionRate.toFixed(1)}%)`
      : rateDelta > 0
        ? `+${rateDelta.toFixed(1)} pp above overall (${kpis.baselineAttritionRate.toFixed(1)}%)`
        : `${rateDelta.toFixed(1)} pp below overall (${kpis.baselineAttritionRate.toFixed(1)}%)`;

  const rateHighlightClass =
    !isFiltered || Math.abs(rateDelta) < 0.1
      ? 'text-slate-600'
      : rateDelta > 0
        ? 'text-amber-700 font-medium'
        : 'text-[#0F766E] font-medium';

  const RateDeltaIcon =
    !isFiltered || Math.abs(rateDelta) < 0.1
      ? Minus
      : rateDelta > 0
        ? ArrowUpRight
        : ArrowDownRight;

  const tenureGap = Number((kpis.avgTenureActive - kpis.avgTenureLeft).toFixed(1));

  const cards = [
    {
      label: 'Total Headcount',
      value: kpis.totalHeadcount.toLocaleString(),
      unit: kpis.totalHeadcount === 1 ? 'employee' : 'employees',
      footnote: isFiltered
        ? `${kpis.headcountShareOfTotal.toFixed(1)}% of workforce · ${kpis.activeCount.toLocaleString()} active`
        : `${kpis.activeCount.toLocaleString()} active retained (${(100 - kpis.attritionRate).toFixed(1)}%)`,
      footnoteClass: 'text-slate-600',
      accentTop: false,
      showDeltaIcon: false,
    },
    {
      label: 'Total Exits',
      value: kpis.totalExits.toLocaleString(),
      unit: kpis.totalExits === 1 ? 'departure' : 'departures',
      footnote:
        kpis.totalExits > 0
          ? `${kpis.voluntaryExits} voluntary (${kpis.voluntaryExitShare.toFixed(1)}%) · ${kpis.otherExits} other (${kpis.otherExitShare.toFixed(1)}%)`
          : 'No recorded exits in current filter',
      footnoteClass: 'text-slate-600',
      accentTop: false,
      showDeltaIcon: false,
    },
    {
      label: 'Overall Attrition Rate',
      value: `${kpis.attritionRate.toFixed(1)}%`,
      unit: 'of headcount',
      footnote: rateDeltaText,
      footnoteClass: rateHighlightClass,
      accentTop: true,
      showDeltaIcon: isFiltered,
    },
    {
      label: 'Avg. Tenure of Employees Who Left',
      value: kpis.totalExits > 0 ? `${kpis.avgTenureLeft.toFixed(1)}` : '—',
      unit: kpis.totalExits > 0 ? 'years' : 'no exits',
      footnote:
        kpis.totalExits > 0
          ? `Active avg: ${kpis.avgTenureActive.toFixed(1)} yrs (${tenureGap >= 0 ? `${tenureGap.toFixed(1)} yrs shorter` : `${Math.abs(tenureGap).toFixed(1)} yrs longer`})`
          : `Active employee avg: ${kpis.avgTenureActive.toFixed(1)} yrs`,
      footnoteClass: 'text-slate-600',
      accentTop: false,
      showDeltaIcon: false,
    },
  ];

  return (
    <section
      aria-label="Key workforce attrition metrics"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {cards.map((card) => (
        <article
          key={card.label}
          className="relative flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200 bg-white p-5 transition-colors duration-150 hover:border-slate-300"
        >
          {card.accentTop && (
            <div className="absolute inset-x-0 top-0 h-0.5 bg-[#0D9488]" aria-hidden="true" />
          )}
          <div className="text-xs font-medium text-slate-600">{card.label}</div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-mono text-[2rem] leading-none font-semibold tracking-tight text-[#0B192C] tabular-nums">
              {card.value}
            </span>
            <span className="text-xs font-medium text-slate-500">{card.unit}</span>
          </div>
          <div
            className={`mt-4 flex items-center gap-1.5 border-t border-slate-100 pt-3 text-xs leading-snug ${card.footnoteClass}`}
          >
            {card.showDeltaIcon && (
              <RateDeltaIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>{card.footnote}</span>
          </div>
        </article>
      ))}
    </section>
  );
}
