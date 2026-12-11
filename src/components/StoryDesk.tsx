import { Check, Copy, Download } from 'lucide-react';
import { useState } from 'react';
import type { BusinessStory } from '../types/hr';

interface StoryDeskProps {
  story: BusinessStory;
  onDownloadStory: () => void;
  onCopyStory: () => Promise<void>;
}

export function StoryDesk({ story, onDownloadStory, onCopyStory }: StoryDeskProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await onCopyStory();
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section
      id="story-desk"
      aria-label="Business Story Desk"
      className="scroll-mt-24 overflow-hidden rounded-xl border border-slate-200 bg-white"
    >
      {/* Executive Dark Navy Headline Band */}
      <div className="bg-[#0B192C] px-6 py-6 text-white sm:px-7 sm:py-7">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs tracking-[0.01em] text-slate-300">
              <span className="font-semibold text-[#5EEAD4]">Business Story Desk</span>
              <span className="text-slate-500" aria-hidden="true">·</span>
              <span>{story.scopeLabel}</span>
              <span className="text-slate-500" aria-hidden="true">·</span>
              <span>Observed associations only</span>
            </div>

            <div className="mt-3.5 text-xs font-medium tracking-[0.01em] text-slate-400">
              Headline Finding
            </div>
            <h2 className="mt-1.5 font-display text-xl font-semibold leading-snug tracking-tight text-white text-balance sm:text-2xl">
              {story.headlineFinding}
            </h2>
          </div>

          <div className="no-print flex flex-wrap shrink-0 items-center gap-2.5">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/20 bg-white/[0.06] px-3.5 text-xs font-semibold text-white transition-colors duration-150 hover:bg-white/12 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5EEAD4] whitespace-nowrap shrink-0"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#5EEAD4]" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-slate-300" aria-hidden="true" />
                  <span>Copy Story</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onDownloadStory}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#0D9488] px-4 text-xs font-semibold text-white transition-colors duration-150 hover:bg-[#0F766E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5EEAD4] whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Download Story</span>
            </button>
          </div>
        </div>

        {story.strongestFactors.length > 0 && (
          <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-white/10 pt-3.5 text-xs tracking-[0.01em] text-slate-300">
            <span className="font-medium text-slate-400">Widest observed factor spreads:</span>
            {story.strongestFactors.map((label, idx) => (
              <span key={label} className="inline-flex items-center gap-3">
                <span className="font-mono text-[#5EEAD4] tabular-nums">{label}</span>
                {idx < story.strongestFactors.length - 1 && (
                  <span className="text-slate-500" aria-hidden="true">/</span>
                )}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Part 1 & Part 2: Context + Insight */}
      <div className="grid grid-cols-1 divide-y divide-slate-200 border-b border-slate-200 lg:grid-cols-12 lg:divide-x lg:divide-y-0">
        {/* CONTEXT */}
        <div className="p-6 sm:p-7 lg:col-span-5">
          <div className="font-display text-sm font-semibold text-[#0B192C]">
            01. Context
          </div>
          <p className="mt-1 text-xs text-slate-500">
            What is happening in the selected workforce right now
          </p>
          <p className="mt-3.5 text-sm leading-[1.7] text-slate-700">
            {story.context}
          </p>
        </div>

        {/* INSIGHT */}
        <div className="p-6 sm:p-7 lg:col-span-7">
          <div className="font-display text-sm font-semibold text-[#0B192C]">
            02. Insight
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Higher-attrition groups and observed factor associations (non-causal)
          </p>
          <p className="mt-3.5 text-sm font-medium leading-[1.65] text-[#0B192C]">
            {story.insightLead}
          </p>

          {story.insightPatterns.length > 0 && (
            <ul className="mt-3.5 space-y-2.5 text-sm leading-[1.65] text-slate-700">
              {story.insightPatterns.map((pattern) => {
                const colonIdx = pattern.indexOf(':');
                const lead = colonIdx > 0 ? pattern.slice(0, colonIdx + 1) : '';
                const rest = colonIdx > 0 ? pattern.slice(colonIdx + 1) : pattern;
                return (
                  <li key={pattern} className="flex gap-2.5">
                    <span className="font-mono text-xs font-semibold text-[#0D9488] pt-0.5 select-none" aria-hidden="true">
                      —
                    </span>
                    <span>
                      {lead && <strong className="font-semibold text-[#0B192C]">{lead}</strong>}
                      {rest}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {/* Part 3: ACTION — 3 Practical Recommendations for the HR Head */}
      <div className="bg-[#FAFBFD]">
        <div className="flex flex-col gap-1 border-b border-slate-200 px-6 py-4 sm:flex-row sm:items-baseline sm:justify-between sm:px-7">
          <div>
            <div className="font-display text-sm font-semibold text-[#0F766E]">
              03. Action — 3 Practical Recommendations for the HR Head
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              Each recommendation pairs a practical action with observed data evidence and a measurable success target.
            </p>
          </div>
          <span className="text-xs text-slate-500 whitespace-nowrap">Updates live with filters</span>
        </div>

        {story.actions.length === 0 ? (
          <div className="px-6 py-6 text-sm text-slate-600 sm:px-7">{story.recommendedAction}</div>
        ) : (
          <div className="grid grid-cols-1 divide-y divide-slate-200 lg:grid-cols-3 lg:divide-x lg:divide-y-0">
            {story.actions.map((item) => (
              <article key={item.number} className="flex flex-col justify-between p-6 sm:p-7">
                <div>
                  <h3 className="font-display text-sm font-semibold text-[#0B192C]">
                    <span className="font-mono text-[#0D9488] tabular-nums">{item.number}.</span>{' '}
                    {item.title}
                  </h3>

                  <div className="mt-4 space-y-3.5 text-xs leading-relaxed">
                    <div>
                      <div className="font-semibold text-[#0B192C]">Suggested action</div>
                      <p className="mt-1 text-slate-700">{item.suggestedAction}</p>
                    </div>

                    <div>
                      <div className="font-semibold text-[#0B192C]">Reason based on the data</div>
                      <p className="mt-1 text-slate-600">{item.dataReason}</p>
                    </div>
                  </div>
                </div>

                <div className="mt-5 border-t border-slate-200 pt-3.5 text-xs leading-relaxed">
                  <div className="font-semibold text-[#0F766E]">Measurable success metric</div>
                  <p className="mt-1 font-medium text-[#0B192C]">{item.successMetric}</p>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
