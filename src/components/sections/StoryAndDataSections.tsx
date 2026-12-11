import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckSquare,
  Compass,
  Download,
  FileSpreadsheet,
  FileText,
  Lightbulb,
  RotateCcw,
  Search,
  Target,
  Trash2,
} from 'lucide-react';
import {
  DatasetMetadata,
  EmployeeRecord,
  FilterState,
  FullAnalytics,
} from '../../types/hr';
import {
  exportFilteredCsv,
  exportFilteredExcel,
  exportKpiSummaryReport,
  exportStoryPdf,
} from '../../utils/exporters';
import { DatasetUploadPanel } from '../DatasetUploadPanel';

interface StorySectionProps {
  analytics: FullAnalytics;
  metadata: DatasetMetadata;
  filters: FilterState;
}

export const StoryDeskSection: React.FC<StorySectionProps> = ({
  analytics,
  metadata,
  filters,
}) => {
  const { story, kpis } = analytics;
  const involShare =
    kpis.totalExits > 0 ? (kpis.involuntaryExits / kpis.totalExits) * 100 : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 font-display tracking-tight">
            09. Context–Insight–Action Story
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Executive business narrative calibrated dynamically to active filters · Reporting period: {metadata.reportingPeriod}
          </p>
        </div>

        <button
          type="button"
          onClick={() => exportStoryPdf(analytics, metadata, filters)}
          disabled={kpis.totalHeadcount === 0}
          className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-2 transition-all duration-150 shadow-xs whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <FileText className="w-4 h-4 text-teal-400" />
          <span>Export Business Story (PDF)</span>
        </button>
      </div>

      {/* PART 1: CONTEXT – WHAT HAPPENED? */}
      <section className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
        <div className="bg-slate-900 text-white px-6 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Compass className="w-4 h-4 text-teal-400 shrink-0" />
            <h3 className="text-base font-bold font-display">
              Part 1 · Context — What Happened?
            </h3>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-300">
            {metadata.reportingPeriod}
          </span>
        </div>

        <div className="p-6 space-y-5">
          {/* Concise Executive Headline */}
          <div className="pb-4 border-b border-slate-200">
            <p className="text-xs font-semibold text-teal-700 mb-1">
              Executive Headline
            </p>
            <h4 className="text-lg sm:text-xl font-bold text-slate-900 font-display leading-snug">
              {story.contextHeadline}
            </h4>
          </div>

          {/* Context Metric Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
              <p className="text-[11px] font-medium text-slate-500">Total Headcount</p>
              <p className="text-lg font-bold font-mono tabular-nums text-slate-900 mt-1">
                {kpis.totalHeadcount.toLocaleString()}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {kpis.totalActive.toLocaleString()} retained
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
              <p className="text-[11px] font-medium text-slate-500">Employees Who Left</p>
              <p className="text-lg font-bold font-mono tabular-nums text-red-700 mt-1">
                {kpis.totalExits.toLocaleString()}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Avg tenure {kpis.totalExits > 0 ? `${kpis.avgTenureLeavers.toFixed(1)} yrs` : '—'}
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
              <p className="text-[11px] font-medium text-slate-500">Overall Attrition Rate</p>
              <p className="text-lg font-bold font-mono tabular-nums text-slate-900 mt-1">
                {kpis.overallAttritionRate.toFixed(1)}%
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Exits / Headcount
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
              <p className="text-[11px] font-medium text-slate-500">Voluntary Exits</p>
              <p className="text-lg font-bold font-mono tabular-nums text-teal-700 mt-1">
                {kpis.voluntaryExits.toLocaleString()}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {kpis.voluntaryShareOfExits.toFixed(1)}% of total exits
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 col-span-2 sm:col-span-1">
              <p className="text-[11px] font-medium text-slate-500">Involuntary Exits</p>
              <p className="text-lg font-bold font-mono tabular-nums text-slate-900 mt-1">
                {kpis.involuntaryExits.toLocaleString()}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {involShare.toFixed(1)}% of total exits
              </p>
            </div>
          </div>

          <div className="space-y-3 text-sm text-slate-700 leading-relaxed max-w-4xl">
            {story.contextParagraphs.map((para, i) => (
              <p key={i}>{para}</p>
            ))}
          </div>
        </div>
      </section>

      {/* PART 2: INSIGHT – WHY DOES IT MATTER? */}
      <section className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <Lightbulb className="w-4 h-4 text-teal-700 shrink-0" />
            <h3 className="text-base font-bold text-slate-900 font-display">
              Part 2 · Insight — Why Does It Matter?
            </h3>
          </div>
          <span className="text-xs text-slate-500">
            Evidence-based patterns across {story.insightPoints.length} key findings (correlation does not prove causation)
          </span>
        </div>

        <div className="p-6">
          {story.insightPoints.length === 0 ? (
            <p className="text-sm text-slate-500 py-4">
              No insight patterns can be computed for an empty filter selection.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {story.insightPoints.map((pt, idx) => (
                <div
                  key={pt.title}
                  className={`p-5 rounded-xl bg-slate-50/70 border border-slate-200/80 hover:border-teal-600/30 hover:bg-white transition-all duration-200 ${
                    story.insightPoints.length % 2 === 1 && idx === story.insightPoints.length - 1
                      ? 'md:col-span-2'
                      : ''
                  }`}
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
                    <div className="flex items-baseline gap-2">
                      <span className="text-xs font-bold font-mono text-teal-700">
                        0{idx + 1}.
                      </span>
                      <h4 className="text-sm font-bold text-slate-900 font-display">
                        {pt.title}
                      </h4>
                    </div>
                    <span className="text-xs font-bold font-mono tabular-nums text-slate-900">
                      {pt.metricHighlight}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-teal-800 mb-2">
                    Comparison: {pt.comparisonNote}
                  </p>
                  <p className="text-sm text-slate-700 leading-relaxed">{pt.detail}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* PART 3: ACTION – WHAT SHOULD HR DO NEXT? */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-teal-700" />
            <h3 className="text-base font-bold text-slate-900 font-display">
              Part 3 · Action — What Should HR Do Next?
            </h3>
          </div>
          <span className="text-xs text-slate-500">
            Three prioritized interventions grounded strictly in the observed findings
          </span>
        </div>

        <div className="grid grid-cols-1 gap-5">
          {story.actions.map((act) => (
            <div
              key={act.id}
              className="bg-white border border-slate-200/90 rounded-2xl shadow-xs hover:shadow-md transition-shadow duration-200 overflow-hidden"
            >
              <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70">
                <div className="flex items-center gap-2.5">
                  <CheckSquare className="w-4 h-4 text-teal-700 shrink-0" />
                  <h4 className="text-base font-bold text-slate-900 font-display">
                    Priority {act.rank}: {act.title}
                  </h4>
                </div>
                <span
                  className={`text-xs font-semibold font-mono ${
                    act.priority === 'High' ? 'text-red-700' : 'text-amber-700'
                  }`}
                >
                  {act.priority} Priority · {act.timeline}
                </span>
              </div>

              <div className="p-6 space-y-5 text-sm">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <p className="text-xs font-semibold text-slate-500 mb-1">
                      1. Business Problem
                    </p>
                    <p className="text-slate-800 leading-relaxed">{act.businessProblem}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-500 mb-1">
                      2. Evidence from the Dataset
                    </p>
                    <p className="text-slate-700 leading-relaxed">{act.identifiedPattern}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-500 mb-1">
                      3. Proposed HR Intervention
                    </p>
                    <p className="text-slate-800 leading-relaxed">{act.proposedAction}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-500 mb-1">
                      4. Why It Matters
                    </p>
                    <p className="text-slate-700 leading-relaxed">{act.businessImportance}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-slate-100">
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <p className="text-[11px] font-semibold text-slate-500">
                      5. Priority & Owner
                    </p>
                    <p
                      className={`text-xs font-bold font-mono mt-1 ${
                        act.priority === 'High' ? 'text-red-700' : 'text-amber-700'
                      }`}
                    >
                      {act.priority} Priority
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5">{act.owner}</p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <p className="text-[11px] font-semibold text-slate-500">
                      6. Success KPI
                    </p>
                    <p className="text-xs font-semibold text-slate-900 mt-1 leading-relaxed">
                      {act.kpi}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">{act.affectedCohort}</p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-teal-50/50 border border-teal-200/70">
                    <p className="text-[11px] font-semibold text-teal-800">
                      7. Target & Measurement Period
                    </p>
                    <p className="text-xs font-semibold text-teal-900 mt-1 leading-relaxed">
                      {act.target}
                    </p>
                    <p className="text-[11px] text-teal-700 mt-0.5">{act.timeline}</p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export const RecommendationsSection: React.FC<{ analytics: FullAnalytics }> = ({
  analytics,
}) => {
  const { actions } = analytics.story;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 font-display tracking-tight">
          10. HR Recommendations & Execution Roadmap
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Operationalized action tracker linking priority cohorts, accountable owners, KPIs, and measurable targets
        </p>
      </div>

      <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3.5 px-5">Priority</th>
                <th className="py-3.5 px-4">Initiative</th>
                <th className="py-3.5 px-4">Target Cohort</th>
                <th className="py-3.5 px-4">Accountable Owner</th>
                <th className="py-3.5 px-4">Measurement Period</th>
                <th className="py-3.5 px-4">Success KPI</th>
                <th className="py-3.5 px-5">Suggested Target</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {actions.map((act) => (
                <tr key={act.id} className="hover:bg-teal-50/40 transition-colors align-top">
                  <td
                    className={`py-4 px-5 font-mono text-xs font-semibold whitespace-nowrap ${
                      act.priority === 'High' ? 'text-red-700' : 'text-amber-700'
                    }`}
                  >
                    #{act.rank} · {act.priority}
                  </td>
                  <td className="py-4 px-4 font-semibold text-slate-900 min-w-[200px]">
                    {act.title}
                  </td>
                  <td className="py-4 px-4 text-slate-700 text-xs min-w-[180px] leading-relaxed">
                    {act.affectedCohort}
                  </td>
                  <td className="py-4 px-4 text-slate-700 text-xs min-w-[160px] leading-relaxed">
                    {act.owner}
                  </td>
                  <td className="py-4 px-4 text-slate-600 text-xs whitespace-nowrap">
                    {act.timeline}
                  </td>
                  <td className="py-4 px-4 text-slate-800 text-xs min-w-[180px] leading-relaxed">
                    {act.kpi}
                  </td>
                  <td className="py-4 px-5 text-teal-800 font-medium text-xs min-w-[220px] leading-relaxed">
                    {act.target}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

interface DataManagementProps {
  records: EmployeeRecord[];
  filteredRecords: EmployeeRecord[];
  analytics: FullAnalytics;
  metadata: DatasetMetadata;
  filters: FilterState;
  onFileSelected: (file: File) => Promise<void>;
  onRestoreBuiltin: () => Promise<void>;
  onClearDataset: () => Promise<void>;
  uploadError: string | null;
  isUploading: boolean;
}

export const DataManagementSection: React.FC<DataManagementProps> = ({
  records,
  filteredRecords,
  analytics,
  metadata,
  filters,
  onFileSelected,
  onRestoreBuiltin,
  onClearDataset,
  uploadError,
  isUploading,
}) => {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [activeTab, setActiveTab] = useState<'records' | 'dictionary' | 'notes'>('records');
  const pageSize = 15;

  useEffect(() => {
    setPage(0);
  }, [filteredRecords]);

  const searchedRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return filteredRecords;
    return filteredRecords.filter(
      (r) =>
        r.Employee_ID.toLowerCase().includes(q) ||
        r.Department.toLowerCase().includes(q) ||
        r.Location.toLowerCase().includes(q) ||
        r.Job_Level.toLowerCase().includes(q) ||
        (r.Exit_Reason ?? '').toLowerCase().includes(q)
    );
  }, [filteredRecords, search]);

  const totalPages = Math.max(1, Math.ceil(searchedRows.length / pageSize));
  const safePage = Math.min(page, totalPages - 1);
  const pageRows = searchedRows.slice(safePage * pageSize, safePage * pageSize + pageSize);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 font-display tracking-tight">
            11. Data Upload and Export
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Export filtered datasets, executive PDF story, and KPI summary reports, or upload a new workbook
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void onRestoreBuiltin()}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5 text-teal-700" />
            <span>Restore Built-in Dataset</span>
          </button>

          <button
            type="button"
            onClick={() => void onClearDataset()}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-red-50 hover:border-red-200 text-xs font-medium text-slate-700 hover:text-red-700 inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear Active Data</span>
          </button>
        </div>
      </div>

      {/* Export Actions */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900 font-display">
              Filtered Reports & Data Exports
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              All exports reflect the currently selected filters ({filteredRecords.length.toLocaleString()} of{' '}
              {records.length.toLocaleString()} records from <span className="font-mono text-slate-700">{metadata.fileName}</span>)
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <button
            type="button"
            onClick={() => exportFilteredCsv(filteredRecords)}
            disabled={filteredRecords.length === 0}
            className="h-11 px-4 rounded-xl bg-white border border-slate-200 hover:border-teal-600/40 hover:bg-slate-50 text-xs font-semibold text-slate-800 flex items-center justify-center gap-2 transition-all duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shadow-xs"
          >
            <Download className="w-4 h-4 text-teal-700 shrink-0" />
            <span>Download Filtered CSV</span>
          </button>

          <button
            type="button"
            onClick={() => exportFilteredExcel(filteredRecords, metadata)}
            disabled={filteredRecords.length === 0}
            className="h-11 px-4 rounded-xl bg-white border border-slate-200 hover:border-teal-600/40 hover:bg-slate-50 text-xs font-semibold text-slate-800 flex items-center justify-center gap-2 transition-all duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shadow-xs"
          >
            <FileSpreadsheet className="w-4 h-4 text-teal-700 shrink-0" />
            <span>Download Filtered Excel</span>
          </button>

          <button
            type="button"
            onClick={() => exportStoryPdf(analytics, metadata, filters)}
            disabled={filteredRecords.length === 0}
            className="h-11 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-all duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shadow-xs"
          >
            <FileText className="w-4 h-4 text-teal-400 shrink-0" />
            <span>Export Business Story (PDF)</span>
          </button>

          <button
            type="button"
            onClick={() => exportKpiSummaryReport(analytics, metadata, filters)}
            disabled={filteredRecords.length === 0}
            className="h-11 px-4 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-all duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shadow-xs"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>Download KPI Summary Report</span>
          </button>
        </div>

        {filteredRecords.length === 0 && (
          <p className="mt-3 text-xs text-amber-700">
            No employee records match your active filters. Reset filters above to enable downloads.
          </p>
        )}
      </div>

      {/* Upload / Replace Dataset */}
      <DatasetUploadPanel
        onFileSelected={onFileSelected}
        error={uploadError}
        isLoading={isUploading}
        compact
        currentFileName={metadata.fileName}
        currentRowCount={records.length}
      />

      {/* Explorer Tabs */}
      <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setActiveTab('records')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'records'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Employee_Data ({searchedRows.length.toLocaleString()})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('dictionary')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'dictionary'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Data_Dictionary ({metadata.dataDictionary.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('notes')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'notes'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Notes ({metadata.notes.length})
            </button>
          </div>

          {activeTab === 'records' && (
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(0);
                }}
                placeholder="Search ID, department, reason..."
                className="w-full h-9 pl-8 pr-3 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:border-teal-600"
              />
            </div>
          )}
        </div>

        {activeTab === 'records' && (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/90 border-b border-slate-200 text-slate-600 font-semibold">
                    <th className="py-3 px-4 whitespace-nowrap">Employee_ID</th>
                    <th className="py-3 px-3 whitespace-nowrap">Department</th>
                    <th className="py-3 px-3 whitespace-nowrap">Job_Level</th>
                    <th className="py-3 px-3 whitespace-nowrap">Location</th>
                    <th className="py-3 px-3 whitespace-nowrap">Work_Mode</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">Tenure</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">CTC (₹L)</th>
                    <th className="py-3 px-3 whitespace-nowrap">Overtime</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">Perf</th>
                    <th className="py-3 px-3 whitespace-nowrap">Attrition</th>
                    <th className="py-3 px-3 whitespace-nowrap">Exit_Type</th>
                    <th className="py-3 px-4 whitespace-nowrap">Exit_Reason</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pageRows.length === 0 ? (
                    <tr>
                      <td colSpan={12} className="py-8 px-4 text-center text-slate-500">
                        No matching employee records found.
                      </td>
                    </tr>
                  ) : (
                    pageRows.map((r, idx) => (
                      <tr
                        key={`${r.Employee_ID}-${safePage}-${idx}`}
                        className="hover:bg-teal-50/40 transition-colors"
                      >
                        <td className="py-2.5 px-4 font-mono text-slate-900 whitespace-nowrap">
                          {r.Employee_ID}
                        </td>
                        <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                          {r.Department}
                        </td>
                        <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                          {r.Job_Level}
                        </td>
                        <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                          {r.Location}
                        </td>
                        <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                          {r.Work_Mode}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                          {r.Tenure_Years.toFixed(1)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                          {r.Annual_CTC_Lakh.toFixed(1)}
                        </td>
                        <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                          {r.Overtime}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                          {r.Performance_Rating}
                        </td>
                        <td
                          className={`py-2.5 px-3 font-semibold whitespace-nowrap ${
                            r.isAttrition ? 'text-red-700' : 'text-teal-700'
                          }`}
                        >
                          {r.Attrition}
                        </td>
                        <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                          {r.Exit_Type ?? '—'}
                        </td>
                        <td className="py-2.5 px-4 text-slate-600 whitespace-nowrap">
                          {r.Exit_Reason ?? '—'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="px-6 py-3.5 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
              <span className="font-mono tabular-nums">
                Page {safePage + 1} of {totalPages}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safePage === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  className="px-3.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer transition-colors"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages - 1}
                  onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                  className="px-3.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer transition-colors"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}

        {activeTab === 'dictionary' && (
          <div className="overflow-x-auto">
            {metadata.dataDictionary.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No <span className="font-mono">Data_Dictionary</span> sheet was found in this workbook.
              </div>
            ) : (
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/90 border-b border-slate-200 text-slate-600 font-semibold">
                    {Object.keys(metadata.dataDictionary[0]).map((key) => (
                      <th key={key} className="py-3 px-4 whitespace-nowrap">
                        {key}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {metadata.dataDictionary.map((row, i) => (
                    <tr key={i} className="hover:bg-teal-50/40 transition-colors">
                      {Object.keys(metadata.dataDictionary[0]).map((key) => (
                        <td key={key} className="py-2.5 px-4 text-slate-700">
                          {String(row[key] ?? '')}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {activeTab === 'notes' && (
          <div className="p-6">
            {metadata.notes.length === 0 ? (
              <p className="text-sm text-slate-500 text-center">
                No <span className="font-mono">Notes</span> sheet was found in this workbook.
              </p>
            ) : (
              <ul className="space-y-2.5 text-sm text-slate-700 list-disc pl-5">
                {metadata.notes.map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
