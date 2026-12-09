import { useEffect } from 'react';
import { ExternalLink, FileCheck2, ShieldCheck, X } from 'lucide-react';

interface PdfReportToolModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultMon?: 'THHPT1' | 'THHPT2' | 'THKN';
  courseTitle?: string;
}

export function getPtknToolUrl(defaultMon: 'THHPT1' | 'THHPT2' | 'THKN' = 'THHPT2') {
  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}tools/tao-pdf-bai-bc.html?mon=${encodeURIComponent(defaultMon)}`;
}

export function PdfReportToolModal({
  isOpen,
  onClose,
  defaultMon = 'THHPT2',
  courseTitle = 'Thực Hành - Hoá Phân Tích 2 (THHPT2)',
}: PdfReportToolModalProps) {
  const toolUrl = getPtknToolUrl(defaultMon);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-5 bg-slate-950/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ptkn-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="w-full max-w-3xl h-[90vh] max-h-[860px] flex flex-col bg-[#0B1120] border border-cyan-400/50 rounded-2xl overflow-hidden shadow-[0_24px_80px_rgba(0,0,0,0.75)]">
        {/* Top Floating Window Header */}
        <div className="px-3.5 sm:px-4 py-2.5 bg-[#070B14] border-b border-slate-800 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-[#3d8b83]/20 border border-[#5a9f97]/50 text-[#8cc5bd] flex items-center justify-center shrink-0">
              <FileCheck2 className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3
                  id="ptkn-modal-title"
                  className="font-heading text-sm sm:text-base font-bold text-slate-50 truncate"
                >
                  Tạo file PDF bài báo cáo TT HPT &amp; KN
                </h3>
                <span className="hidden sm:inline-block px-2 py-0.5 text-[10px] font-mono font-semibold bg-cyan-400/15 text-cyan-300 border border-cyan-400/35 rounded shrink-0">
                  {defaultMon}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 truncate flex items-center gap-1.5">
                <ShieldCheck className="w-3 h-3 text-emerald-400 shrink-0" />
                <span className="italic font-semibold text-amber-300">
                  Powered by DaraNox - The D25B Times
                </span>
                <span className="text-slate-600" aria-hidden="true">·</span>
                <span className="truncate">{courseTitle}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={toolUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-mono font-medium text-cyan-300 hover:text-cyan-200 bg-[#0E1525] border border-slate-700 hover:border-cyan-400/50 rounded-lg transition-colors"
              title="Mở công cụ ở tab toàn màn hình"
            >
              <span>Mở tab mới</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>

            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng cửa sổ công cụ tạo PDF"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:text-white bg-slate-800/80 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span className="hidden sm:inline">Đóng</span>
            </button>
          </div>
        </div>

        {/* Embedded PTKN Tool */}
        <div className="flex-1 bg-[#f3f7f6] min-h-0">
          <iframe
            key={toolUrl}
            src={toolUrl}
            title="Công cụ PTKN Tạo file PDF bài báo cáo"
            className="w-full h-full border-0 block"
            allow="camera"
          />
        </div>
      </div>
    </div>
  );
}
