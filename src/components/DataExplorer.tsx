import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Download, FileSpreadsheet, Search, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { EmployeeRecord, SalaryUnit } from '../types/hr';
import { formatSalary } from '../utils/analytics';

interface DataExplorerProps {
  records: EmployeeRecord[];
  salaryUnit: SalaryUnit;
  satisfactionMax: number;
  performanceMax: number;
  onDownloadCsv: () => void;
  onDownloadExcel: () => void;
}

type SortKey =
  | 'employeeId'
  | 'department'
  | 'jobLevel'
  | 'location'
  | 'tenureYears'
  | 'annualSalary'
  | 'jobSatisfaction'
  | 'managerRating'
  | 'promotionGapYears'
  | 'performanceRating';

const PAGE_SIZE = 12;

export function DataExplorer({
  records,
  salaryUnit,
  satisfactionMax,
  performanceMax,
  onDownloadCsv,
  onDownloadExcel,
}: DataExplorerProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'exited' | 'active'>('all');
  const [sortKey, setSortKey] = useState<SortKey>('employeeId');
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [records]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (statusFilter === 'exited' && !r.attrition) return false;
      if (statusFilter === 'active' && r.attrition) return false;
      if (!q) return true;
      return (
        r.employeeId.toLowerCase().includes(q) ||
        r.department.toLowerCase().includes(q) ||
        r.jobLevel.toLowerCase().includes(q) ||
        r.location.toLowerCase().includes(q) ||
        r.exitType.toLowerCase().includes(q)
      );
    });
  }, [records, search, statusFilter]);

  const sortedRows = useMemo(() => {
    const copy = [...filteredRows];
    copy.sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      if (typeof av === 'number' && typeof bv === 'number') {
        return sortAsc ? av - bv : bv - av;
      }
      return sortAsc
        ? String(av).localeCompare(String(bv))
        : String(bv).localeCompare(String(av));
    });
    return copy;
  }, [filteredRows, sortKey, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(sortedRows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = sortedRows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc(!sortAsc);
    } else {
      setSortKey(key);
      setSortAsc(true);
    }
    setPage(1);
  };

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) return null;
    return sortAsc ? (
      <ArrowUp className="ml-1 inline h-3 w-3 text-[#0D9488]" aria-hidden="true" />
    ) : (
      <ArrowDown className="ml-1 inline h-3 w-3 text-[#0D9488]" aria-hidden="true" />
    );
  };

  return (
    <section id="records" aria-label="Filtered employee records explorer" className="scroll-mt-24 space-y-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="font-display text-xl font-semibold tracking-tight text-[#0B192C]">
            Filtered Employee Records
          </h2>
          <p className="mt-0.5 text-sm text-slate-600">
            Inspect individual records driving the active dashboard metrics or export the filtered slice to CSV or Excel.
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onDownloadCsv}
            disabled={records.length === 0}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-semibold text-[#0B192C] transition-colors hover:border-[#0B192C] hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5 text-[#0D9488]" aria-hidden="true" />
            <span>Download CSV</span>
          </button>

          <button
            type="button"
            onClick={onDownloadExcel}
            disabled={records.length === 0}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#0B192C] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#132844] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-[#5EEAD4]" aria-hidden="true" />
            <span>Download Excel</span>
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {/* Table Controls */}
        <div className="no-print flex flex-col gap-3 border-b border-slate-200 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative max-w-sm flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search ID, department, location, exit type..."
              aria-label="Search employee records"
              className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-9 text-sm text-[#0B192C] placeholder:text-slate-400 focus:border-[#0D9488] focus:outline-none focus:ring-2 focus:ring-[#0D9488]/20"
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setPage(1);
                }}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-[#0B192C]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1" role="group" aria-label="Filter by attrition status">
            {(['all', 'exited', 'active'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => {
                  setStatusFilter(status);
                  setPage(1);
                }}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  statusFilter === status
                    ? 'bg-white text-[#0B192C] shadow-xs'
                    : 'text-slate-600 hover:text-[#0B192C]'
                }`}
              >
                {status === 'all' ? 'All Records' : status === 'exited' ? 'Exited Only' : 'Active Only'}
              </button>
            ))}
          </div>
        </div>

        {/* High-Density Data Table */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="px-4 py-3 font-semibold whitespace-nowrap">
                  <button type="button" onClick={() => handleSort('employeeId')} className="hover:text-[#0B192C]">
                    Employee ID {renderSortIcon('employeeId')}
                  </button>
                </th>
                <th className="px-4 py-3 font-semibold whitespace-nowrap">
                  <button type="button" onClick={() => handleSort('department')} className="hover:text-[#0B192C]">
                    Department {renderSortIcon('department')}
                  </button>
                </th>
                <th className="px-4 py-3 font-semibold whitespace-nowrap">
                  <button type="button" onClick={() => handleSort('jobLevel')} className="hover:text-[#0B192C]">
                    Level {renderSortIcon('jobLevel')}
                  </button>
                </th>
                <th className="px-4 py-3 font-semibold whitespace-nowrap">
                  <button type="button" onClick={() => handleSort('location')} className="hover:text-[#0B192C]">
                    Location {renderSortIcon('location')}
                  </button>
                </th>
                <th className="px-4 py-3 font-semibold whitespace-nowrap">Status / Exit</th>
                <th className="px-4 py-3 text-right font-semibold whitespace-nowrap">
                  <button type="button" onClick={() => handleSort('tenureYears')} className="hover:text-[#0B192C]">
                    Tenure {renderSortIcon('tenureYears')}
                  </button>
                </th>
                <th className="px-4 py-3 text-right font-semibold whitespace-nowrap">
                  <button type="button" onClick={() => handleSort('annualSalary')} className="hover:text-[#0B192C]">
                    {salaryUnit === 'lakh' ? 'Annual CTC' : 'Salary'} {renderSortIcon('annualSalary')}
                  </button>
                </th>
                <th className="px-4 py-3 font-semibold whitespace-nowrap">Overtime</th>
                <th className="px-4 py-3 text-right font-semibold whitespace-nowrap">
                  <button type="button" onClick={() => handleSort('jobSatisfaction')} className="hover:text-[#0B192C]">
                    Sat {renderSortIcon('jobSatisfaction')}
                  </button>
                </th>
                <th className="px-4 py-3 text-right font-semibold whitespace-nowrap">
                  <button type="button" onClick={() => handleSort('managerRating')} className="hover:text-[#0B192C]">
                    Mgr {renderSortIcon('managerRating')}
                  </button>
                </th>
                <th className="px-4 py-3 text-right font-semibold whitespace-nowrap">
                  <button type="button" onClick={() => handleSort('promotionGapYears')} className="hover:text-[#0B192C]">
                    Promo Gap {renderSortIcon('promotionGapYears')}
                  </button>
                </th>
                <th className="px-4 py-3 text-right font-semibold whitespace-nowrap">
                  <button type="button" onClick={() => handleSort('performanceRating')} className="hover:text-[#0B192C]">
                    Perf {renderSortIcon('performanceRating')}
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pageRows.length === 0 ? (
                <tr>
                  <td colSpan={12} className="px-4 py-10 text-center text-sm text-slate-500">
                    No employee records match your current filters and search term.
                  </td>
                </tr>
              ) : (
                pageRows.map((row, idx) => (
                  <tr key={`${row.employeeId}-${idx}`} className="transition-colors hover:bg-slate-50/80">
                    <td className="px-4 py-2.5 font-mono font-medium text-[#0B192C] whitespace-nowrap">
                      {row.employeeId}
                    </td>
                    <td className="px-4 py-2.5 text-slate-700 whitespace-nowrap">{row.department}</td>
                    <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">{row.jobLevel}</td>
                    <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">{row.location}</td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      {row.attrition ? (
                        <span className="font-semibold text-amber-800">
                          Exited · {row.exitType}
                        </span>
                      ) : (
                        <span className="font-medium text-[#0F766E]">Active</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      {row.tenureYears.toFixed(1)} yrs
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      {formatSalary(row.annualSalary, salaryUnit)}
                    </td>
                    <td className="px-4 py-2.5 text-slate-700 whitespace-nowrap">
                      {row.overtime ? 'Yes' : 'No'}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-700">
                      {row.jobSatisfaction}/{satisfactionMax}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-700">
                      {row.managerRating}/5
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      {row.promotionGapYears.toFixed(1)} yrs
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-700">
                      {row.performanceRating}/{performanceMax}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="flex flex-col gap-2 border-t border-slate-200 px-5 py-3 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between">
          <div className="font-mono tabular-nums">
            Showing{' '}
            <span className="font-semibold text-[#0B192C]">
              {sortedRows.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}–
              {Math.min(safePage * PAGE_SIZE, sortedRows.length)}
            </span>{' '}
            of <span className="font-semibold text-[#0B192C]">{sortedRows.length.toLocaleString()}</span> records
          </div>

          <div className="no-print flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage(safePage - 1)}
              className="inline-flex h-10 items-center gap-1 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-medium text-[#0B192C] transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B192C] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Previous</span>
            </button>
            <span className="font-mono tabular-nums text-slate-500 whitespace-nowrap">
              Page {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage(safePage + 1)}
              className="inline-flex h-10 items-center gap-1 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-medium text-[#0B192C] transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B192C] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
            >
              <span>Next</span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
