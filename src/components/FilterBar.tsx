import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import type { FilterState } from '../types/hr';

interface FilterBarProps {
  filters: FilterState;
  options: {
    departments: string[];
    jobLevels: string[];
    locations: string[];
  };
  filteredCount: number;
  totalCount: number;
  onChange: (next: FilterState) => void;
  onReset: () => void;
}

export function FilterBar({
  filters,
  options,
  filteredCount,
  totalCount,
  onChange,
  onReset,
}: FilterBarProps) {
  const activeCount = [
    filters.department !== 'All',
    filters.jobLevel !== 'All',
    filters.location !== 'All',
  ].filter(Boolean).length;
  const hasActiveFilter = activeCount > 0;

  const selectClass = (isActive: boolean) =>
    `h-10 w-full rounded-lg border px-3 text-sm font-medium text-[#0B192C] transition-colors duration-150 focus:border-[#0D9488] focus:outline-none focus:ring-2 focus:ring-[#0D9488]/20 ${
      isActive
        ? 'border-[#0D9488] bg-[#F0FDFA]'
        : 'border-slate-300 bg-white hover:border-slate-400'
    }`;

  return (
    <section
      aria-label="Interactive dataset filters"
      className="no-print rounded-xl border border-slate-200 bg-white px-5 py-4"
    >
      <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div className="grid flex-1 grid-cols-1 gap-3.5 sm:grid-cols-3">
          {/* Department Filter */}
          <div>
            <label
              htmlFor="filter-department"
              className="mb-1.5 flex items-center justify-between text-xs font-medium text-slate-600"
            >
              <span>Department</span>
              {filters.department !== 'All' && (
                <span className="text-[11px] font-semibold text-[#0F766E]">Active</span>
              )}
            </label>
            <select
              id="filter-department"
              value={filters.department}
              onChange={(e) => onChange({ ...filters, department: e.target.value })}
              className={selectClass(filters.department !== 'All')}
            >
              <option value="All">All Departments ({options.departments.length})</option>
              {options.departments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>

          {/* Job Level Filter */}
          <div>
            <label
              htmlFor="filter-job-level"
              className="mb-1.5 flex items-center justify-between text-xs font-medium text-slate-600"
            >
              <span>Job Level</span>
              {filters.jobLevel !== 'All' && (
                <span className="text-[11px] font-semibold text-[#0F766E]">Active</span>
              )}
            </label>
            <select
              id="filter-job-level"
              value={filters.jobLevel}
              onChange={(e) => onChange({ ...filters, jobLevel: e.target.value })}
              className={selectClass(filters.jobLevel !== 'All')}
            >
              <option value="All">All Job Levels ({options.jobLevels.length})</option>
              {options.jobLevels.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </div>

          {/* Location Filter */}
          <div>
            <label
              htmlFor="filter-location"
              className="mb-1.5 flex items-center justify-between text-xs font-medium text-slate-600"
            >
              <span>Location</span>
              {filters.location !== 'All' && (
                <span className="text-[11px] font-semibold text-[#0F766E]">Active</span>
              )}
            </label>
            <select
              id="filter-location"
              value={filters.location}
              onChange={(e) => onChange({ ...filters, location: e.target.value })}
              className={selectClass(filters.location !== 'All')}
            >
              <option value="All">All Locations ({options.locations.length})</option>
              {options.locations.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Live Record Scope & Reset */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 xl:justify-end xl:border-t-0 xl:pt-0">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <SlidersHorizontal className="h-3.5 w-3.5 shrink-0 text-[#0D9488]" aria-hidden="true" />
            <span>
              <strong className="font-mono font-semibold text-[#0B192C] tabular-nums">
                {filteredCount.toLocaleString()}
              </strong>{' '}
              of{' '}
              <span className="font-mono tabular-nums">{totalCount.toLocaleString()}</span>{' '}
              employees in scope
            </span>
          </div>

          <button
            type="button"
            onClick={onReset}
            disabled={!hasActiveFilter}
            className={`inline-flex h-10 items-center gap-1.5 rounded-lg border px-3.5 text-xs font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B192C] whitespace-nowrap shrink-0 ${
              hasActiveFilter
                ? 'border-slate-300 bg-white text-[#0B192C] hover:border-[#0B192C] hover:bg-slate-50'
                : 'cursor-not-allowed border-slate-200 bg-slate-50 text-slate-400'
            }`}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{hasActiveFilter ? `Reset Filters (${activeCount})` : 'Reset Filters'}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
