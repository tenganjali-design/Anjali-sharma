import React, { useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, FileSpreadsheet, Upload } from 'lucide-react';
import { REQUIRED_COLUMNS } from '../types/hr';

interface DatasetUploadPanelProps {
  onFileSelected: (file: File) => Promise<void>;
  error: string | null;
  isLoading: boolean;
  compact?: boolean;
  currentFileName?: string;
  currentRowCount?: number;
}

export const DatasetUploadPanel: React.FC<DatasetUploadPanelProps> = ({
  onFileSelected,
  error,
  isLoading,
  compact = false,
  currentFileName,
  currentRowCount,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    await onFileSelected(files[0]);
  };

  return (
    <div className="space-y-6">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void handleFiles(e.dataTransfer.files);
        }}
        className={`bg-white border-2 border-dashed rounded-2xl p-8 text-center shadow-xs transition-colors ${
          dragging
            ? 'border-teal-600 bg-teal-50/40'
            : 'border-slate-300 hover:border-slate-400'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,.xls,.csv"
          className="hidden"
          onChange={(e) => {
            void handleFiles(e.target.files);
            e.target.value = '';
          }}
        />

        <div className="mx-auto w-12 h-12 rounded-xl bg-slate-900 text-white flex items-center justify-center mb-4">
          <FileSpreadsheet className="w-6 h-6 text-teal-400" />
        </div>

        <h2 className="text-xl font-bold text-slate-900 font-display">
          {currentFileName
            ? 'Replace Active HR Dataset'
            : 'Load HR_Attrition_Dataset.xlsx'}
        </h2>
        <p className="text-sm text-slate-600 mt-2 max-w-xl mx-auto leading-relaxed">
          Upload your Excel workbook (<span className="font-mono text-xs">.xlsx</span> /{' '}
          <span className="font-mono text-xs">.xls</span>) or CSV file containing the{' '}
          <span className="font-mono text-xs font-semibold text-slate-800">Employee_Data</span>{' '}
          sheet. All processing runs locally in your browser with zero external uploads.
        </p>

        {currentFileName && currentRowCount !== undefined && (
          <div className="mt-4 inline-flex items-center gap-2 text-xs text-teal-800 bg-teal-50 border border-teal-200 rounded-lg px-3 py-1.5 font-medium">
            <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
            <span>
              Active dataset: {currentFileName} ({currentRowCount.toLocaleString()} employee records)
            </span>
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            disabled={isLoading}
            onClick={() => inputRef.current?.click()}
            className="px-5 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            <Upload className="w-4 h-4" />
            <span>{isLoading ? 'Processing Workbook...' : 'Select Excel or CSV File'}</span>
          </button>
        </div>

        {error && (
          <div className="mt-5 max-w-xl mx-auto text-left bg-red-50 border border-red-200 rounded-lg p-3.5 flex items-start gap-2.5 text-xs text-red-800">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Validation Error</p>
              <p className="mt-0.5 leading-relaxed">{error}</p>
            </div>
          </div>
        )}
      </div>

      {!compact && (
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h3 className="text-sm font-semibold text-slate-900 font-display">
              Required Schema Validation (21 Columns)
            </h3>
            <span className="text-xs text-slate-500">
              Reporting period: 1 April 2025 to 31 March 2026
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 text-xs font-mono text-slate-700">
            {REQUIRED_COLUMNS.map((col, i) => (
              <div
                key={col}
                className="px-2.5 py-1.5 rounded-md bg-slate-50 border border-slate-200/80 truncate"
                title={col}
              >
                <span className="text-slate-400 mr-1.5">{String(i + 1).padStart(2, '0')}.</span>
                {col}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
