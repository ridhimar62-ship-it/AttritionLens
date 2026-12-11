import {
  BarChart3,
  BookOpen,
  Compass,
  Database,
  LayoutDashboard,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import { useEffect } from 'react';
import type { DatasetMetadata } from '../types/hr';

export type SectionId =
  | 'overview'
  | 'story-desk'
  | 'charts'
  | 'factors'
  | 'recommendations'
  | 'records';

interface SidebarProps {
  activeSection: SectionId;
  onSelectSection: (section: SectionId) => void;
  datasetMeta: DatasetMetadata;
  filteredCount: number;
  onOpenUpload: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{ id: SectionId; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Executive Overview', icon: LayoutDashboard },
  { id: 'story-desk', label: 'Business Story Desk', icon: BookOpen },
  { id: 'charts', label: 'Core Visualizations', icon: BarChart3 },
  { id: 'factors', label: 'Factor Associations', icon: Compass },
  { id: 'recommendations', label: 'Retention Strategy', icon: ShieldCheck },
  { id: 'records', label: 'Employee Records', icon: Database },
];

export function Sidebar({
  activeSection,
  onSelectSection,
  datasetMeta,
  filteredCount,
  onOpenUpload,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMobile();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen, onCloseMobile]);

  const handleNav = (id: SectionId) => {
    onSelectSection(id);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0B192C] text-white">
      {/* Subtle Top Teal Hairline */}
      <div className="h-0.5 w-full bg-[#0D9488]" aria-hidden="true" />

      {/* Brand Header */}
      <div className="flex items-center justify-between border-b border-white/10 px-6 py-5">
        <div>
          <div className="font-display text-lg font-bold tracking-tight text-white">
            AttritionLens
          </div>
          <div className="mt-0.5 text-xs tracking-[0.01em] text-slate-300">
            HR Attrition Story Desk
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14B8A6] lg:hidden"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Primary Section Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-5" aria-label="Dashboard sections">
        <div className="px-3 pb-2 text-xs font-medium tracking-[0.01em] text-slate-400">
          Workspace Sections
        </div>
        <ul className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => handleNav(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14B8A6] whitespace-nowrap ${
                    isActive
                      ? 'bg-[#132844] text-white'
                      : 'text-slate-300 hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 transition-colors ${
                      isActive ? 'text-[#2DD4BF]' : 'text-slate-400'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="truncate">{item.label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Active Dataset Summary & Upload Trigger */}
      <div className="border-t border-white/10 px-5 py-4">
        <div className="text-xs font-medium tracking-[0.01em] text-slate-400">Active Dataset</div>
        <div className="mt-1 truncate text-sm font-semibold text-white" title={datasetMeta.name}>
          {datasetMeta.name}
        </div>
        <div className="mt-1 font-mono text-xs text-slate-300 tabular-nums">
          {filteredCount.toLocaleString()} / {datasetMeta.recordCount.toLocaleString()} records shown
        </div>
        <button
          type="button"
          onClick={() => {
            onOpenUpload();
            onCloseMobile();
          }}
          className="mt-3.5 flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#0D9488] px-4 text-xs font-semibold text-white transition-colors duration-150 hover:bg-[#0F766E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] whitespace-nowrap"
        >
          <Upload className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Upload CSV / Excel</span>
        </button>

        <div className="mt-4 border-t border-white/10 pt-3 text-xs leading-relaxed text-slate-400">
          Bennett University · Business Storytelling Project
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div
            className="fixed inset-0 bg-[#081322]/65 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
