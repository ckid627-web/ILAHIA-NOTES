import { useRef, useState } from 'react';
import { FileText, Upload, X } from 'lucide-react';

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** i).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

export function PdfDropzone({ file, onFileChange, error, onError }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const validateAndSelect = (selected) => {
    if (!selected) return;
    if (!selected.name.toLowerCase().endsWith('.pdf')) {
      onError?.('Only PDF files are allowed.');
      onFileChange?.(null);
      return;
    }
    onError?.('');
    onFileChange?.(selected);
  };

  return (
    <div>
      <label className="mb-1.5 block text-[12px] font-medium text-[#6E6E73]">PDF File</label>

      {!file ? (
        <div
          role="button"
          tabIndex={0}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            validateAndSelect(e.dataTransfer.files?.[0]);
          }}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-[12px] border border-dashed px-6 py-8 text-center transition-colors ${
            dragging
              ? 'border-[#0071E3] bg-[#0071E3]/[0.06]'
              : error
              ? 'border-[#FF3B30] bg-[#FF3B30]/[0.05]'
              : 'border-[#D2D2D7] bg-[#F5F5F7]/70 hover:border-[#86868B]'
          }`}
        >
          <Upload className="mb-2 h-5 w-5 text-[#86868B]" strokeWidth={1.6} aria-hidden="true" />
          <p className="text-[14px] text-[#1D1D1F]">
            Drop PDF here or <span className="text-[#0066CC]">browse</span>
          </p>
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,application/pdf"
            className="hidden"
            onChange={(e) => {
              validateAndSelect(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </div>
      ) : (
        <div className="flex items-center justify-between gap-3 rounded-[12px] border border-[#E5E5EA] bg-[#F5F5F7]/70 px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <FileText className="h-[18px] w-[18px] shrink-0 text-[#6E6E73]" strokeWidth={1.6} />
            <div className="min-w-0">
              <p className="truncate text-[14px] font-medium text-[#1D1D1F]">{file.name}</p>
              <p className="text-[12px] text-[#86868B] tabular-nums">{formatBytes(file.size)}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onFileChange?.(null)}
            aria-label="Remove file"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#86868B] transition-colors hover:bg-black/[0.06] hover:text-[#1D1D1F]"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-1.5 text-[13px] text-[#B42318]">
          {error}
        </p>
      )}
    </div>
  );
}
