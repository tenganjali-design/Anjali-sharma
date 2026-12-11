import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Award,
  BarChart3,
  BookOpen,
  Building2,
  CheckCircle2,
  ClipboardList,
  Database,
  FileText,
  HeartHandshake,
  Layers,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Upload,
  X,
} from 'lucide-react';
import { DatasetUploadPanel } from './components/DatasetUploadPanel';
import { FilterBar } from './components/FilterBar';
import {
  AttritionAnalysisSection,
  ExecutiveOverviewSection,
} from './components/sections/OverviewAndAttritionSections';
import {
  DepartmentAnalysisSection,
  EmployeeExperienceSection,
  JobLevelAnalysisSection,
  LocationAnalysisSection,
} from './components/sections/SegmentAnalysisSections';
import {
  ExitReasonSection,
  HighPerformerSection,
} from './components/sections/HighPerformerAndExitSections';
import {
  DataManagementSection,
  RecommendationsSection,
  StoryDeskSection,
} from './components/sections/StoryAndDataSections';
import {
  DatasetPayload,
  FilterState,
  SectionId,
} from './types/hr';
import {
  computeFullAnalytics,
  extractFilterOptions,
  filterEmployees,
} from './utils/analytics';
import { loadBuiltinDataset } from './utils/defaultDataset';
import { parseWorkbookBuffer } from './utils/excelParser';
import { exportStoryPdf } from './utils/exporters';
import {
  clearDatasetFromStorage,
  loadDatasetFromStorage,
  saveDatasetToStorage,
} from './utils/storage';

const INITIAL_FILTERS: FilterState = {
  departments: [],
  jobLevels: [],
  locations: [],
  workModes: [],
  overtimes: [],
};

interface NavItem {
  id: SectionId;
  label: string;
  group: 'analytics' | 'strategy';
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'executive-overview', label: 'Executive Overview', group: 'analytics', icon: LayoutDashboard },
  { id: 'attrition-analysis', label: 'Attrition Analysis', group: 'analytics', icon: BarChart3 },
  { id: 'department-analysis', label: 'Department Analysis', group: 'analytics', icon: Building2 },
  { id: 'job-level-analysis', label: 'Job Level Analysis', group: 'analytics', icon: Layers },
  { id: 'location-analysis', label: 'Location Analysis', group: 'analytics', icon: MapPin },
  { id: 'employee-experience', label: 'Employee Experience', group: 'analytics', icon: HeartHandshake },
  { id: 'high-performer', label: 'High Performer Analysis', group: 'analytics', icon: Award },
  { id: 'exit-reasons', label: 'Exit Reason Analysis', group: 'analytics', icon: LogOut },
  { id: 'story-desk', label: 'Context–Insight–Action', group: 'strategy', icon: BookOpen },
  { id: 'recommendations', label: 'HR Recommendations', group: 'strategy', icon: ClipboardList },
  { id: 'data-management', label: 'Data Upload & Export', group: 'strategy', icon: Database },
];

export default function App() {
  const [dataset, setDataset] = useState<DatasetPayload | null>(null);
  const [initializing, setInitializing] = useState(true);
  const [activeSection, setActiveSection] = useState<SectionId>('executive-overview');
  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<{
    fileName: string;
    rowCount: number;
  } | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const quickUploadRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const saved = await loadDatasetFromStorage();
      if (active) {
        if (saved && saved.records && saved.records.length > 0) {
          setDataset(saved);
          setInitializing(false);
          return;
        }
        const builtin = await loadBuiltinDataset();
        if (active && builtin) {
          setDataset(builtin);
        }
        setInitializing(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleFileUpload = async (file: File) => {
    setIsUploading(true);
    setUploadError(null);
    setUploadSuccess(null);
    try {
      const buffer = await file.arrayBuffer();
      const result = parseWorkbookBuffer(buffer, file.name);
      if (!result.success || !result.payload) {
        setUploadError(result.error ?? 'Could not validate the uploaded file.');
        return;
      }
      setDataset(result.payload);
      setFilters(INITIAL_FILTERS);
      setUploadSuccess({
        fileName: result.payload.metadata.fileName,
        rowCount: result.payload.records.length,
      });
      await saveDatasetToStorage(result.payload);
      if (activeSection === 'data-management' && !dataset) {
        setActiveSection('executive-overview');
      }
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Unexpected error reading file.'
      );
    } finally {
      setIsUploading(false);
    }
  };

  const handleRestoreBuiltin = async () => {
    setUploadError(null);
    setUploadSuccess(null);
    await clearDatasetFromStorage();
    const builtin = await loadBuiltinDataset();
    if (builtin) {
      setDataset(builtin);
      setFilters(INITIAL_FILTERS);
      setUploadSuccess({
        fileName: builtin.metadata.fileName,
        rowCount: builtin.records.length,
      });
    }
  };

  const handleClearDataset = async () => {
    await clearDatasetFromStorage();
    setDataset(null);
    setFilters(INITIAL_FILTERS);
    setUploadError(null);
    setUploadSuccess(null);
    setActiveSection('executive-overview');
  };

  const filterOptions = useMemo(
    () =>
      dataset
        ? extractFilterOptions(dataset.records)
        : {
            departments: [],
            jobLevels: [],
            locations: [],
            workModes: [],
            overtimes: [],
          },
    [dataset]
  );

  const filteredRecords = useMemo(
    () => (dataset ? filterEmployees(dataset.records, filters) : []),
    [dataset, filters]
  );

  const analytics = useMemo(
    () =>
      dataset
        ? computeFullAnalytics(filteredRecords, dataset.metadata.reportingPeriod)
        : null,
    [dataset, filteredRecords]
  );

  const handleSelectSection = (id: SectionId) => {
    setActiveSection(id);
    setMobileMenuOpen(false);
  };

  const analyticsNav = NAV_ITEMS.filter((item) => item.group === 'analytics');
  const strategyNav = NAV_ITEMS.filter((item) => item.group === 'strategy');

  const renderNavButton = (item: NavItem, indexNum: number) => {
    const Icon = item.icon;
    const isActive = activeSection === item.id;
    const disabled = !dataset && item.id !== 'data-management';
    return (
      <button
        key={item.id}
        type="button"
        disabled={disabled}
        onClick={() => handleSelectSection(item.id)}
        className={`w-full px-3.5 py-2.5 rounded-xl text-left text-xs font-medium flex items-center gap-3 transition-all duration-150 cursor-pointer whitespace-nowrap ${
          isActive
            ? 'bg-teal-600 text-white shadow-sm'
            : disabled
            ? 'text-slate-600 cursor-not-allowed'
            : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
        }`}
      >
        <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-teal-400/90'}`} />
        <span className="truncate">
          {String(indexNum).padStart(2, '0')}. {item.label}
        </span>
      </button>
    );
  };

  return (
    <div className="min-h-screen bg-[#F4F7FA] text-slate-900 flex">
      {/* Hidden Quick File Input for Header Upload Button */}
      <input
        ref={quickUploadRef}
        type="file"
        accept=".xlsx,.xls,.csv"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handleFileUpload(f);
          e.target.value = '';
        }}
      />

      {/* Mobile Sidebar Overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-[1px] z-40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Left Sidebar Navigation */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-68 bg-[#0B192C] text-slate-100 flex flex-col border-r border-slate-800/80 transition-transform duration-200 lg:static lg:translate-x-0 shrink-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800/80 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-teal-600 flex items-center justify-center shrink-0 shadow-xs">
              <BarChart3 className="w-4 h-4 text-white" />
            </div>
            <div className="min-w-0">
              <span className="text-base font-bold tracking-tight text-white font-display block truncate">
                AttritionLens
              </span>
              <span className="text-[11px] text-teal-300/90 block truncate">
                HR Attrition Story Desk
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
            aria-label="Close navigation menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-5">
          <div className="space-y-1">
            <p className="px-3.5 pb-1 text-[11px] font-semibold text-slate-400">
              Workforce Analytics
            </p>
            {analyticsNav.map((item, idx) => renderNavButton(item, idx + 1))}
          </div>

          <div className="space-y-1 pt-2 border-t border-slate-800/80">
            <p className="px-3.5 pb-1 text-[11px] font-semibold text-slate-400">
              Storytelling & Data
            </p>
            {strategyNav.map((item, idx) =>
              renderNavButton(item, analyticsNav.length + idx + 1)
            )}
          </div>
        </nav>

        <div className="p-4 border-t border-slate-800/80 text-xs text-slate-400 space-y-1 bg-slate-950/30">
          <p className="font-semibold text-slate-200 truncate">
            {dataset ? dataset.metadata.fileName : 'HR_Attrition_Dataset.xlsx'}
          </p>
          <p className="text-[11px] font-mono tabular-nums text-slate-400 truncate">
            {dataset
              ? `${dataset.records.length.toLocaleString()} records · 21 fields`
              : 'No dataset loaded'}
          </p>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Navigation Bar */}
        <header className="h-16 bg-white border-b border-slate-200/90 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="text-sm sm:text-base font-bold text-slate-900 font-display whitespace-nowrap truncate">
                AttritionLens – HR Attrition Story Desk
              </span>
              <span className="hidden md:inline text-slate-300" aria-hidden="true">
                ·
              </span>
              <span className="hidden md:inline text-xs font-medium text-slate-500 whitespace-nowrap truncate">
                {dataset?.metadata.reportingPeriod ?? '1 April 2025 to 31 March 2026'}
              </span>
              {dataset && (
                <>
                  <span className="hidden xl:inline text-slate-300" aria-hidden="true">
                    ·
                  </span>
                  <span className="hidden xl:inline text-xs font-mono text-slate-500 whitespace-nowrap truncate max-w-[260px]">
                    {dataset.metadata.fileName} ({dataset.records.length.toLocaleString()})
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => quickUploadRef.current?.click()}
              className="h-9 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-teal-700" />
              <span className="hidden sm:inline">
                {dataset ? 'Upload Excel / CSV' : 'Upload File'}
              </span>
              <span className="sm:hidden">Upload</span>
            </button>

            {dataset && analytics && (
              <button
                type="button"
                onClick={() => exportStoryPdf(analytics, dataset.metadata, filters)}
                disabled={filteredRecords.length === 0}
                className="h-9 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 shadow-xs"
              >
                <FileText className="w-3.5 h-3.5 text-teal-400" />
                <span className="hidden sm:inline">Export Story PDF</span>
                <span className="sm:hidden">PDF</span>
              </button>
            )}
          </div>
        </header>

        {/* Interactive Multi-Select Filter Bar */}
        {dataset && (
          <FilterBar
            options={filterOptions}
            filters={filters}
            onChange={setFilters}
            onReset={() => setFilters(INITIAL_FILTERS)}
            filteredCount={filteredRecords.length}
            totalCount={dataset.records.length}
          />
        )}

        {/* Active Workspace Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {initializing ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-500 shadow-xs">
              Loading HR_Attrition_Dataset (1,200 employee records)...
            </div>
          ) : !dataset || !analytics ? (
            <div className="max-w-3xl mx-auto py-4 space-y-6">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="text-xl font-bold text-slate-900 font-display">
                    Upload Dataset or Restore Built-in Workbook
                  </h1>
                  <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                    Upload an Excel or CSV file below, or restore the built-in 1,200-record dataset from HR_Attrition_Dataset.xlsx.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleRestoreBuiltin()}
                  className="px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  Load Built-in 1,200 Records
                </button>
              </div>
              <DatasetUploadPanel
                onFileSelected={handleFileUpload}
                error={uploadError}
                isLoading={isUploading}
              />
            </div>
          ) : (
            <>
              {uploadError && (
                <div
                  role="alert"
                  className="mb-5 bg-red-50 border border-red-200 rounded-xl px-4 py-3 flex items-start justify-between gap-3 text-xs text-red-800 shadow-xs"
                >
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold">File Upload Validation Error</p>
                      <p className="mt-0.5 leading-relaxed">{uploadError}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setUploadError(null)}
                    aria-label="Dismiss upload error"
                    className="p-1 rounded-lg text-red-500 hover:text-red-700 hover:bg-red-100 cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {uploadSuccess && (
                <div
                  role="status"
                  className="mb-5 bg-teal-50 border border-teal-200 rounded-xl px-4 py-3 flex items-center justify-between gap-3 text-xs text-teal-900 shadow-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
                    <p className="truncate">
                      Loaded <span className="font-semibold">{uploadSuccess.fileName}</span> with{' '}
                      <span className="font-mono font-semibold tabular-nums">
                        {uploadSuccess.rowCount.toLocaleString()}
                      </span>{' '}
                      validated employee records. Filters reset to all records.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setUploadSuccess(null)}
                    aria-label="Dismiss upload confirmation"
                    className="p-1 rounded-lg text-teal-600 hover:text-teal-800 hover:bg-teal-100 cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {filteredRecords.length === 0 && (
                <div className="mb-5 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-900 shadow-xs">
                  <div className="flex items-center gap-2.5">
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>
                      No employee records match the current filter combination. Reset filters to restore analysis and downloads.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFilters(INITIAL_FILTERS)}
                    className="px-3 py-1.5 rounded-lg bg-amber-900 hover:bg-slate-900 text-white font-semibold cursor-pointer whitespace-nowrap"
                  >
                    Reset Filters
                  </button>
                </div>
              )}

              {activeSection === 'executive-overview' && (
                <ExecutiveOverviewSection
                  analytics={analytics}
                  metadata={dataset.metadata}
                />
              )}
              {activeSection === 'attrition-analysis' && (
                <AttritionAnalysisSection analytics={analytics} />
              )}
              {activeSection === 'department-analysis' && (
                <DepartmentAnalysisSection analytics={analytics} />
              )}
              {activeSection === 'job-level-analysis' && (
                <JobLevelAnalysisSection analytics={analytics} />
              )}
              {activeSection === 'location-analysis' && (
                <LocationAnalysisSection analytics={analytics} />
              )}
              {activeSection === 'employee-experience' && (
                <EmployeeExperienceSection analytics={analytics} />
              )}
              {activeSection === 'high-performer' && (
                <HighPerformerSection analytics={analytics} />
              )}
              {activeSection === 'exit-reasons' && (
                <ExitReasonSection analytics={analytics} />
              )}
              {activeSection === 'story-desk' && (
                <StoryDeskSection
                  analytics={analytics}
                  metadata={dataset.metadata}
                  filters={filters}
                />
              )}
              {activeSection === 'recommendations' && (
                <RecommendationsSection analytics={analytics} />
              )}
              {activeSection === 'data-management' && (
                <DataManagementSection
                  records={dataset.records}
                  filteredRecords={filteredRecords}
                  analytics={analytics}
                  metadata={dataset.metadata}
                  filters={filters}
                  onFileSelected={handleFileUpload}
                  onRestoreBuiltin={handleRestoreBuiltin}
                  onClearDataset={handleClearDataset}
                  uploadError={uploadError}
                  isUploading={isUploading}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
