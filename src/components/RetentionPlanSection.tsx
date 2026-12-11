import { Download } from 'lucide-react';
import type { RetentionRecommendation } from '../types/hr';

interface RetentionPlanSectionProps {
  recommendations: RetentionRecommendation[];
  onDownloadStory: () => void;
}

export function RetentionPlanSection({
  recommendations,
  onDownloadStory,
}: RetentionPlanSectionProps) {
  return (
    <section
      id="recommendations"
      aria-label="HR retention recommendations and success metrics"
      className="scroll-mt-24 space-y-5"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-semibold tracking-tight text-[#0B192C]">
            HR Retention Action Plan &amp; Success Metrics
          </h2>
          <p className="mt-0.5 text-sm text-slate-600">
            Three practical retention initiatives grounded in observed dataset associations, each paired with measurable baselines and targets.
          </p>
        </div>

        <button
          type="button"
          onClick={onDownloadStory}
          className="no-print inline-flex h-10 items-center gap-2 self-start rounded-lg border border-slate-300 bg-white px-4 text-xs font-semibold text-[#0B192C] transition-colors duration-150 hover:border-[#0B192C] hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B192C] whitespace-nowrap shrink-0 sm:self-auto"
        >
          <Download className="h-3.5 w-3.5 text-[#0D9488]" aria-hidden="true" />
          <span>Export Action Brief</span>
        </button>
      </div>

      <div className="space-y-5">
        {recommendations.map((rec) => (
          <article
            key={rec.id}
            className="overflow-hidden rounded-xl border border-slate-200 bg-white"
          >
            {/* Header Row */}
            <div className="border-b border-slate-200 px-6 py-5 sm:px-7">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between">
                <h3 className="font-display text-lg font-semibold text-[#0B192C]">
                  <span className="font-mono text-[#0D9488] tabular-nums">{rec.index}.</span>{' '}
                  {rec.title}
                </h3>
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500">
                  <span className="font-medium text-[#0F766E]">{rec.focusArea}</span>
                  <span aria-hidden="true">·</span>
                  <span>{rec.owner}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{rec.timeline}</span>
                </div>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                <strong className="font-semibold text-[#0B192C]">Observed evidence:</strong>{' '}
                {rec.evidenceSummary}
              </p>
            </div>

            {/* Body Split: Operational HR Actions + Measurable Success Metrics Table */}
            <div className="grid grid-cols-1 divide-y divide-slate-200 lg:grid-cols-12 lg:divide-x lg:divide-y-0">
              <div className="p-6 sm:p-7 lg:col-span-5">
                <div className="text-xs font-semibold text-[#0B192C]">
                  Practical Implementation Steps
                </div>
                <ol className="mt-3.5 space-y-2.5 text-sm leading-relaxed text-slate-700">
                  {rec.actions.map((action, idx) => (
                    <li key={action} className="flex gap-2.5">
                      <span className="font-mono text-xs font-semibold text-[#0D9488] pt-0.5 tabular-nums">
                        {idx + 1}.
                      </span>
                      <span>{action}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="bg-[#FAFBFD] p-6 sm:p-7 lg:col-span-7">
                <div className="text-xs font-semibold text-[#0B192C]">
                  Measurable Success Metrics
                </div>
                <div className="mt-3.5 overflow-x-auto border-t border-b border-slate-200">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-2.5 pr-3 font-semibold">Metric</th>
                        <th className="px-3 py-2.5 font-semibold">Current Baseline</th>
                        <th className="px-3 py-2.5 font-semibold">Target</th>
                        <th className="py-2.5 pl-3 text-right font-semibold">Review</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/70">
                      {rec.successMetrics.map((m) => (
                        <tr key={m.metric}>
                          <td className="py-2.5 pr-3 font-medium text-[#0B192C]">
                            {m.metric}
                          </td>
                          <td className="px-3 py-2.5 font-mono text-slate-600 tabular-nums">
                            {m.baseline}
                          </td>
                          <td className="px-3 py-2.5 font-mono font-semibold text-[#0F766E] tabular-nums">
                            {m.target}
                          </td>
                          <td className="py-2.5 pl-3 text-right text-slate-500 whitespace-nowrap">
                            {m.cadence}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
