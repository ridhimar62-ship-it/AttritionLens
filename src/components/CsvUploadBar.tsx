import { AlertCircle, CheckCircle2, FileSpreadsheet, RotateCcw, Upload, X } from 'lucide-react';
import { useRef, useState } from 'react';
import type { DatasetMetadata, EmployeeRecord } from '../types/hr';
import { parseUploadedFile } from '../utils/fileIO';

interface CsvUploadBarProps {
  datasetMeta: DatasetMetadata;
  onDatasetLoaded: (records: EmployeeRecord[], meta: DatasetMetadata) => void;
  onResetBuiltIn: () => void;
  onOpenDetails: () => void;
}

export function CsvUploadBar({
  datasetMeta,
  onDatasetLoaded,
  onResetBuiltIn,
  onOpenDetails,
}: CsvUploadBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleFile = async (file: File) => {
    setError(null);
    setSuccessMsg(null);
    setLoading(true);
    try {
      const result = await parseUploadedFile(file);
      const nextMeta: DatasetMetadata = {
        name: file.name,
        sourceType: 'uploaded',
        recordCount: result.records.length,
        uploadedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        warnings: result.warnings,
        detectedColumns: result.detectedColumns,
      };
      onDatasetLoaded(result.records, nextMeta);
      setSuccessMsg(
        `Loaded ${result.records.length.toLocaleString()} employee records from "${file.name}". All KPIs, charts, filters, and story insights have been updated.`
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to parse the uploaded file. Please upload a valid CSV or Excel HR dataset.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void handleFile(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleFile(file);
    }
  };

  return (
    <section
      aria-label="CSV and Excel dataset upload bar"
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) {
          setDragging(false);
        }
      }}
      onDrop={handleDrop}
      className={`no-print rounded-xl border px-5 py-4 transition-colors duration-150 ${
        dragging
          ? 'border-[#0D9488] bg-[#F0FDFA]'
          : 'border-slate-200 bg-white'
      }`}
    >
      <div className="flex flex-col gap-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#0B192C] text-[#5EEAD4]">
            <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-sm font-semibold text-[#0B192C]">
              <span className="truncate">{datasetMeta.name}</span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span className="font-mono text-xs font-medium text-[#0F766E] tabular-nums">
                {datasetMeta.recordCount.toLocaleString()} records loaded
              </span>
              {datasetMeta.uploadedAt && (
                <>
                  <span className="text-slate-300" aria-hidden="true">·</span>
                  <span className="text-xs font-normal text-slate-500">
                    Uploaded {datasetMeta.uploadedAt}
                  </span>
                </>
              )}
            </div>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
              Drag and drop <span className="font-mono font-medium text-[#0B192C]">Employee_Data.csv</span> or any CSV / Excel file to recalculate KPIs, charts, filters, and the business story immediately.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <input
            ref={inputRef}
            type="file"
            accept=".csv,.xlsx,.xls,text/csv"
            onChange={handleChange}
            className="hidden"
            aria-label="Choose CSV or Excel dataset file"
          />

          <button
            type="button"
            disabled={loading}
            onClick={() => inputRef.current?.click()}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#0D9488] px-4 text-xs font-semibold text-white transition-colors duration-150 hover:bg-[#0F766E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488] disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{loading ? 'Reading file...' : 'Upload CSV / Excel'}</span>
          </button>

          {datasetMeta.sourceType === 'uploaded' && (
            <button
              type="button"
              onClick={() => {
                onResetBuiltIn();
                setError(null);
                setSuccessMsg('Restored default Employee_Data.csv (1,200 records).');
              }}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-semibold text-[#0B192C] transition-colors duration-150 hover:border-[#0B192C] hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B192C] whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Default</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenDetails}
            className="inline-flex h-10 items-center rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 transition-colors duration-150 hover:border-slate-400 hover:text-[#0B192C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B192C] whitespace-nowrap shrink-0"
          >
            Schema &amp; Template
          </button>
        </div>
      </div>

      {/* Clear Validation Error Message */}
      {error && (
        <div
          role="alert"
          className="mt-3.5 flex items-start justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
            <div>
              <span className="font-semibold text-red-900">Invalid file upload: </span>
              <span>{error}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setError(null)}
            aria-label="Dismiss error message"
            className="shrink-0 rounded p-0.5 text-red-700 hover:bg-red-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Upload Confirmation Message */}
      {successMsg && (
        <div
          role="status"
          className="mt-3.5 flex items-start justify-between gap-3 rounded-lg border border-teal-200 bg-teal-50 px-4 py-3 text-xs text-teal-900"
        >
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" aria-hidden="true" />
            <div>
              <span className="font-medium">{successMsg}</span>
              {datasetMeta.warnings && datasetMeta.warnings.length > 0 && (
                <div className="mt-1 text-teal-800">
                  Note: {datasetMeta.warnings[0]}
                </div>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSuccessMsg(null)}
            aria-label="Dismiss confirmation message"
            className="shrink-0 rounded p-0.5 text-teal-800 hover:bg-teal-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </section>
  );
}
