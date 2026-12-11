import { AlertCircle, CheckCircle2, Download, FileSpreadsheet, RotateCcw, Upload, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { DatasetMetadata, EmployeeRecord } from '../types/hr';
import { parseUploadedFile } from '../utils/fileIO';

interface UploadModalProps {
  open: boolean;
  onClose: () => void;
  datasetMeta: DatasetMetadata;
  onDatasetLoaded: (records: EmployeeRecord[], meta: DatasetMetadata) => void;
  onResetBuiltIn: () => void;
  onDownloadTemplate: () => void;
}

export function UploadModal({
  open,
  onClose,
  datasetMeta,
  onDatasetLoaded,
  onResetBuiltIn,
  onDownloadTemplate,
}: UploadModalProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setSuccessMsg(null);
    setDragging(false);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const processFile = async (file: File) => {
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
      setSuccessMsg(`Loaded ${result.records.length.toLocaleString()} records from ${file.name}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to read the selected file.');
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void processFile(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void processFile(file);
    }
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#081322]/65 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-modal-title"
    >
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-[#0B192C] px-6 py-4 text-white">
          <div>
            <h2 id="upload-modal-title" className="font-display text-base font-semibold">
              Upload HR Attrition Dataset (CSV / Excel)
            </h2>
            <p className="mt-0.5 text-xs text-slate-300">
              Accepts Employee_Data.csv and standard CSV (.csv) or Excel (.xlsx, .xls) files processed locally in your browser.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close upload dialog"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5EEAD4]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 p-6">
          {/* Dropzone */}
          <div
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
            className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors ${
              dragging
                ? 'border-[#0D9488] bg-[#F0FDFA]'
                : 'border-slate-300 bg-slate-50/70 hover:border-slate-400'
            }`}
          >
            <FileSpreadsheet className="h-8 w-8 text-[#0D9488]" aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold text-[#0B192C]">
              Drop Employee_Data.csv or any HR CSV / Excel file here
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Auto-maps Employee_ID, Department, Job_Level, Location, Tenure_Years, Annual_CTC_Lakh, Overtime, Job_Satisfaction, Manager_Rating, Performance_Rating, Years_Since_Promotion, Attrition, and Exit_Type.
            </p>
            <input
              ref={inputRef}
              type="file"
              accept=".csv,.xlsx,.xls,text/csv"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              disabled={loading}
              onClick={() => inputRef.current?.click()}
              className="mt-4 inline-flex h-10 items-center gap-2 rounded-lg bg-[#0D9488] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#0F766E] disabled:opacity-50"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{loading ? 'Parsing dataset...' : 'Choose CSV / Excel File'}</span>
            </button>
          </div>

          {error && (
            <div role="alert" className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
              <div>
                <span className="font-semibold text-red-900">Invalid file: </span>
                <span>{error}</span>
              </div>
            </div>
          )}

          {successMsg && (
            <div role="status" className="flex items-start gap-2.5 rounded-lg border border-teal-200 bg-teal-50 px-4 py-3 text-xs text-teal-900">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" aria-hidden="true" />
              <div>
                <div className="font-semibold">{successMsg}</div>
                {datasetMeta.warnings && datasetMeta.warnings.length > 0 && (
                  <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-teal-800">
                    {datasetMeta.warnings.slice(0, 3).map((w) => (
                      <li key={w}>{w}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          {/* Active Dataset Status & Template Actions */}
          <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-xs">
              <div className="font-medium text-slate-500">Currently loaded</div>
              <div className="mt-0.5 font-semibold text-[#0B192C]">
                {datasetMeta.name} ·{' '}
                <span className="font-mono tabular-nums">
                  {datasetMeta.recordCount.toLocaleString()} records
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onDownloadTemplate}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-[#0B192C] hover:bg-slate-50 whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5 text-[#0D9488]" aria-hidden="true" />
                <span>Download Employee_Data.csv</span>
              </button>

              {datasetMeta.sourceType === 'uploaded' && (
                <button
                  type="button"
                  onClick={() => {
                    onResetBuiltIn();
                    setError(null);
                    setSuccessMsg('Restored default Employee_Data.csv (1,200 records).');
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-[#0B192C] hover:bg-slate-50 whitespace-nowrap"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reset Default</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-slate-200 px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-lg bg-[#0B192C] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#132844]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
