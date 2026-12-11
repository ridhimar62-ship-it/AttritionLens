import { CheckCircle2, Download, Menu, Upload } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { CoreCharts } from './components/CoreCharts';
import { CsvUploadBar } from './components/CsvUploadBar';
import { DataExplorer } from './components/DataExplorer';
import { FactorAnalysisSection } from './components/FactorAnalysisSection';
import { FilterBar } from './components/FilterBar';
import { KpiGrid } from './components/KpiGrid';
import { RetentionPlanSection } from './components/RetentionPlanSection';
import { Sidebar, type SectionId } from './components/Sidebar';
import { StoryDesk } from './components/StoryDesk';
import { UploadModal } from './components/UploadModal';
import {
  BUILT_IN_DATASET,
  BUILT_IN_DATASET_NAME,
  BUILT_IN_DETECTED_COLUMNS,
} from './data/builtInDataset';
import type { DatasetMetadata, EmployeeRecord, FilterState } from './types/hr';
import { computeAnalytics, filterRecords, getFilterOptions } from './utils/analytics';
import {
  downloadBuiltInCsvTemplate,
  downloadBusinessStory,
  downloadFilteredCsv,
  downloadFilteredExcel,
  formatBusinessStoryReport,
} from './utils/fileIO';

const DEFAULT_FILTERS: FilterState = {
  department: 'All',
  jobLevel: 'All',
  location: 'All',
};

const DEFAULT_DATASET_META: DatasetMetadata = {
  name: BUILT_IN_DATASET_NAME,
  sourceType: 'built-in',
  recordCount: BUILT_IN_DATASET.length,
  detectedColumns: BUILT_IN_DETECTED_COLUMNS,
};

const SECTION_LABELS: Record<SectionId, string> = {
  overview: 'Executive Overview',
  'story-desk': 'Business Story Desk',
  charts: 'Core Visualizations',
  factors: 'Six-Factor Associations',
  recommendations: 'Retention Strategy',
  records: 'Employee Records',
};

export default function App() {
  const [records, setRecords] = useState<EmployeeRecord[]>(BUILT_IN_DATASET);
  const [datasetMeta, setDatasetMeta] = useState<DatasetMetadata>(DEFAULT_DATASET_META);
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [activeSection, setActiveSection] = useState<SectionId>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 2800);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const filterOptions = useMemo(() => getFilterOptions(records), [records]);
  const filteredRecords = useMemo(() => filterRecords(records, filters), [records, filters]);
  const analytics = useMemo(
    () => computeAnalytics(filteredRecords, records, filters),
    [filteredRecords, records, filters]
  );

  const isFiltered =
    filters.department !== 'All' ||
    filters.jobLevel !== 'All' ||
    filters.location !== 'All';

  // Track active section while scrolling
  useEffect(() => {
    const sectionIds: SectionId[] = [
      'overview',
      'story-desk',
      'charts',
      'factors',
      'recommendations',
      'records',
    ];
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) {
          setActiveSection(visible[0].target.id as SectionId);
        }
      },
      { rootMargin: '-18% 0px -60% 0px', threshold: [0.1, 0.35] }
    );

    sectionIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  const handleSelectSection = (id: SectionId) => {
    setActiveSection(id);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleDatasetLoaded = (nextRecords: EmployeeRecord[], meta: DatasetMetadata) => {
    setRecords(nextRecords);
    setDatasetMeta(meta);
    setFilters(DEFAULT_FILTERS);
  };

  const handleResetBuiltIn = () => {
    setRecords(BUILT_IN_DATASET);
    setDatasetMeta(DEFAULT_DATASET_META);
    setFilters(DEFAULT_FILTERS);
  };

  const handleDownloadStory = () => {
    downloadBusinessStory(analytics, filters, datasetMeta.name);
    showToast('Downloaded executive business story brief (.txt).');
  };

  const handleCopyStory = async () => {
    const text = formatBusinessStoryReport(analytics, filters, datasetMeta.name);
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        showToast('Business story copied to clipboard.');
        return;
      }
    } catch {
      // Fallback for restricted iframe clipboard permissions
    }
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
    showToast('Business story copied to clipboard.');
  };

  const handleDownloadCsv = () => {
    downloadFilteredCsv(filteredRecords, filters, analytics.salaryUnit);
    showToast(`Downloaded ${filteredRecords.length.toLocaleString()} filtered records as CSV.`);
  };

  const handleDownloadExcel = () => {
    downloadFilteredExcel(filteredRecords, analytics, filters, datasetMeta.name);
    showToast(`Downloaded Excel workbook (${filteredRecords.length.toLocaleString()} records + story).`);
  };

  return (
    <div className="min-h-screen bg-[#F7F9FC] text-[#0F172A]">
      {/* Executive Navy Sidebar */}
      <Sidebar
        activeSection={activeSection}
        onSelectSection={handleSelectSection}
        datasetMeta={datasetMeta}
        filteredCount={filteredRecords.length}
        onOpenUpload={() => setUploadModalOpen(true)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Main Content Shell */}
      <div className="lg:pl-64">
        {/* Clean Top Bar: Contextual Breadcrumb + 2 Primary Actions */}
        <header className="no-print sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-[#0B192C] hover:bg-slate-50 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="font-display font-semibold text-[#0B192C] whitespace-nowrap">
                AttritionLens
              </span>
              <span className="text-slate-300" aria-hidden="true">/</span>
              <span className="truncate font-medium text-slate-600">
                {SECTION_LABELS[activeSection]}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setUploadModalOpen(true)}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-semibold text-[#0B192C] transition-colors duration-150 hover:border-[#0B192C] hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B192C] whitespace-nowrap shrink-0"
            >
              <Upload className="h-3.5 w-3.5 text-[#0D9488]" aria-hidden="true" />
              <span className="hidden sm:inline">Upload CSV / Excel</span>
              <span className="sm:hidden">Upload</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadStory}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#0B192C] px-4 text-xs font-semibold text-white transition-colors duration-150 hover:bg-[#132844] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488] whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5 text-[#5EEAD4]" aria-hidden="true" />
              <span className="hidden sm:inline">Download Story</span>
              <span className="sm:hidden">Export</span>
            </button>
          </div>
        </header>

        {/* Scrollable Executive Workspace */}
        <main className="mx-auto max-w-[1320px] space-y-8 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {/* Page Intro, First-Time Guide, CSV Upload Bar, Interactive Filters, and 4 KPI Cards */}
          <section id="overview" className="scroll-mt-24 space-y-5">
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-[#0B192C] sm:text-3xl text-balance">
                HR Attrition Story Desk
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Data-driven retention workspace built for the HR Head · Analyzing{' '}
                <span className="font-mono font-semibold text-[#0B192C] tabular-nums">
                  {records.length.toLocaleString()}
                </span>{' '}
                actual employee records from <span className="font-medium text-[#0B192C]">{datasetMeta.name}</span>.
              </p>

              {/* Quick Orientation Guide for First-Time HR Head */}
              <div className="no-print mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                <span>
                  <strong className="font-semibold text-[#0B192C]">1. Filter</strong> by Department, Job Level, or Location
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  <strong className="font-semibold text-[#0B192C]">2. Inspect</strong> live KPIs, charts, and the Business Story Desk
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  <strong className="font-semibold text-[#0B192C]">3. Act</strong> using the 3 retention plans or export your brief
                </span>
              </div>
            </div>

            {/* Direct In-Dashboard CSV / Excel Upload Bar */}
            <CsvUploadBar
              datasetMeta={datasetMeta}
              onDatasetLoaded={handleDatasetLoaded}
              onResetBuiltIn={handleResetBuiltIn}
              onOpenDetails={() => setUploadModalOpen(true)}
            />

            {/* Interactive Filters: Department · Job Level · Location */}
            <FilterBar
              filters={filters}
              options={filterOptions}
              filteredCount={filteredRecords.length}
              totalCount={records.length}
              onChange={setFilters}
              onReset={() => setFilters(DEFAULT_FILTERS)}
            />

            {/* 4 Executive KPI Cards */}
            <KpiGrid kpis={analytics.kpis} isFiltered={isFiltered} />
          </section>

          {/* Business Story Panel: Headline Finding, Context, Insight, Recommended Action */}
          <StoryDesk
            story={analytics.story}
            onDownloadStory={handleDownloadStory}
            onCopyStory={handleCopyStory}
          />

          {/* 3 Core Visualizations: Department Bar, Exit Type Donut, Job Satisfaction Composed */}
          <CoreCharts
            departmentStats={analytics.departmentStats}
            exitTypeStats={analytics.exitTypeStats}
            exitReasonStats={analytics.exitReasonStats}
            satisfactionStats={analytics.satisfactionStats}
            overallAttritionRate={analytics.kpis.attritionRate}
            totalExits={analytics.kpis.totalExits}
            voluntaryExits={analytics.kpis.voluntaryExits}
            otherExits={analytics.kpis.otherExits}
            voluntaryExitShare={analytics.kpis.voluntaryExitShare}
            otherExitShare={analytics.kpis.otherExitShare}
            satisfactionMax={analytics.satisfactionMax}
          />

          {/* 6-Factor Association Analysis */}
          <FactorAnalysisSection
            factors={analytics.factors}
            factorList={analytics.factorList}
            overallAttritionRate={analytics.kpis.attritionRate}
          />

          {/* 3 Practical HR Retention Recommendations with Measurable Success Metrics */}
          <RetentionPlanSection
            recommendations={analytics.recommendations}
            onDownloadStory={handleDownloadStory}
          />

          {/* Filtered Employee Records Explorer + CSV/Excel Downloads */}
          <DataExplorer
            records={filteredRecords}
            salaryUnit={analytics.salaryUnit}
            satisfactionMax={analytics.satisfactionMax}
            performanceMax={analytics.performanceMax}
            onDownloadCsv={handleDownloadCsv}
            onDownloadExcel={handleDownloadExcel}
          />

          {/* Quiet Academic / Methodological Footer */}
          <footer className="flex flex-col gap-2 border-t border-slate-200 pt-6 pb-8 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
            <div>
              AttritionLens: HR Attrition Story Desk · Bennett University Business Storytelling End-Term Project
            </div>
            <div>
              All metrics are calculated directly from the active dataset using non-causal association analysis.
            </div>
          </footer>
        </main>
      </div>

      {/* Excel / CSV Upload Modal */}
      <UploadModal
        open={uploadModalOpen}
        onClose={() => setUploadModalOpen(false)}
        datasetMeta={datasetMeta}
        onDatasetLoaded={handleDatasetLoaded}
        onResetBuiltIn={handleResetBuiltIn}
        onDownloadTemplate={() => {
          downloadBuiltInCsvTemplate(BUILT_IN_DATASET, 'lakh');
          showToast('Downloaded Employee_Data.csv (1,200 records).');
        }}
      />

      {/* Non-intrusive Action Feedback Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed right-4 bottom-4 z-50 flex items-center gap-2.5 rounded-lg border border-[#0D9488]/30 bg-[#0B192C] px-4 py-3 text-xs font-medium text-white shadow-lg sm:right-6 sm:bottom-6"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#5EEAD4]" aria-hidden="true" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
