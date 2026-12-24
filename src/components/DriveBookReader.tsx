import { useEffect, useRef, useState } from 'react';
import { BookOpen, Download, Loader2, X } from 'lucide-react';

export interface FramedBookCardProps {
  imageSrc: string;
  fallbackImageSrc?: string;
  caption: string;
  href?: string;
  fallbackHref?: string;
  downloadName?: string;
  metaLabel?: string;
  onOpenReader?: () => void;
  compact?: boolean;
  orientation?: 'auto' | 'portrait' | 'landscape';
  onOrientationDetected?: (orientation: 'portrait' | 'landscape') => void;
  priority?: boolean;
}

function resolveAppAssetUrl(raw: string): string {
  if (!raw) return raw;
  if (/^(https?:|data:|blob:)/i.test(raw)) return raw;
  const base = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');
  if (raw.startsWith('/')) {
    return `${base}${raw}`;
  }
  return `${base}/${raw}`;
}

export function FramedBookCard({
  imageSrc,
  fallbackImageSrc,
  caption,
  href,
  fallbackHref,
  downloadName,
  metaLabel,
  onOpenReader,
  compact = false,
  orientation = 'auto',
  onOrientationDetected,
  priority = true,
}: FramedBookCardProps) {
  const [showConfirm, setShowConfirm] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [coverStage, setCoverStage] = useState<'primary' | 'fallback' | 'empty'>('primary');
  const [detectedOrientation, setDetectedOrientation] = useState<'portrait' | 'landscape' | null>(null);
  const [naturalRatio, setNaturalRatio] = useState<number | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const timerRef = useRef<number | null>(null);
  const activeCoverSrc =
    coverStage === 'primary'
      ? resolveAppAssetUrl(imageSrc)
      : coverStage === 'fallback' && fallbackImageSrc
        ? fallbackImageSrc
        : '';

  const reportImageDimensions = (img: HTMLImageElement) => {
    const { naturalWidth, naturalHeight } = img;
    if (!naturalWidth || !naturalHeight) return;
    const ratio = naturalWidth / naturalHeight;
    setNaturalRatio(ratio);
    const nextOrientation: 'portrait' | 'landscape' =
      naturalWidth > naturalHeight * 1.05 ? 'landscape' : 'portrait';
    setDetectedOrientation((prev) => (prev === nextOrientation ? prev : nextOrientation));
    onOrientationDetected?.(nextOrientation);
  };

  useEffect(() => {
    setCoverStage('primary');
    setDetectedOrientation(null);
    setNaturalRatio(null);
  }, [imageSrc]);

  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      reportImageDimensions(img);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCoverSrc]);

  const effectiveOrientation: 'portrait' | 'landscape' =
    orientation === 'auto' ? (detectedOrientation ?? 'portrait') : orientation;

  const isLandscape = effectiveOrientation === 'landscape';
  const useContainInPortrait = !isLandscape && naturalRatio !== null && naturalRatio > 0.82;

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!showConfirm) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowConfirm(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [showConfirm]);

  const handleCardClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (onOpenReader) {
      event.preventDefault();
      onOpenReader();
      return;
    }
    if (!downloadName) return;
    event.preventDefault();
    setShowConfirm(true);
  };

  const handleConfirmDownload = async () => {
    if (!downloadName || !href) return;
    setIsStarting(true);

    let targetHref = href;
    if (fallbackHref && href.startsWith('/api/')) {
      try {
        const probe = await fetch(href, { method: 'HEAD', credentials: 'same-origin' });
        if (!probe.ok) {
          targetHref = fallbackHref;
        }
      } catch {
        targetHref = fallbackHref;
      }
    }

    const anchor = document.createElement('a');
    anchor.href = targetHref;
    if (targetHref === href) {
      anchor.download = downloadName;
    } else {
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
    }
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();

    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setIsStarting(false);
      setShowConfirm(false);
      timerRef.current = null;
    }, 1400);
  };

  const fileSizeText = metaLabel?.includes('·')
    ? metaLabel.split('·').slice(1).join('·').trim()
    : undefined;

  const widthClasses = compact
    ? 'w-full'
    : 'w-44 md:w-48 lg:w-52 shrink-0 mx-auto md:mx-0';

  return (
    <>
      <a
        href={href || '#'}
        download={onOpenReader ? undefined : downloadName}
        target={onOpenReader || downloadName ? undefined : '_blank'}
        rel={onOpenReader || downloadName ? undefined : 'noopener noreferrer'}
        onClick={handleCardClick}
        aria-label={
          onOpenReader
            ? `Mở đọc ${caption}`
            : downloadName
              ? `Tải xuống ${caption}`
              : caption
        }
        className={`group flex flex-col ${widthClasses} rounded-xl border border-slate-700/80 hover:border-cyan-400/70 bg-gradient-to-b from-[#11192D] to-[#0B1120] p-2 shadow-[0_8px_24px_rgba(0,0,0,0.4)] hover:shadow-[0_14px_30px_rgba(34,211,238,0.16)] transition-all duration-200 hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 cursor-pointer`}
      >
        <figure className="m-0 flex-1 flex flex-col items-center gap-2">
          <div
            className={`relative w-full ${
              isLandscape ? 'aspect-[4/3]' : 'aspect-[3/4]'
            } overflow-hidden rounded-lg border border-white/15 bg-white p-1 shadow-inner flex items-center justify-center`}
          >
            {coverStage !== 'empty' && activeCoverSrc ? (
              <img
                ref={imgRef}
                src={activeCoverSrc}
                alt={caption}
                loading={priority ? 'eager' : 'lazy'}
                decoding={priority ? 'sync' : 'async'}
                fetchPriority={priority ? 'high' : 'auto'}
                onLoad={(e) => reportImageDimensions(e.currentTarget)}
                onError={() =>
                  setCoverStage((prev) =>
                    prev === 'primary' && fallbackImageSrc ? 'fallback' : 'empty'
                  )
                }
                className={`block w-full h-full rounded ${
                  isLandscape || useContainInPortrait ? 'object-contain' : 'object-cover object-top'
                } transition-transform duration-300 group-hover:scale-[1.03]`}
              />
            ) : (
              <div className="w-full h-full rounded bg-slate-100 flex flex-col items-center justify-center gap-1.5 text-slate-400 p-2 text-center">
                <BookOpen className="w-7 h-7 text-cyan-600/70" />
                <span className="text-[10px] font-medium text-slate-500 line-clamp-2">{caption}</span>
              </div>
            )}
          </div>
          <figcaption className="text-center px-0.5 pb-0.5 space-y-0.5 w-full mt-auto">
            <span className="block font-heading text-xs font-bold text-slate-100 group-hover:text-cyan-300 transition-colors leading-snug line-clamp-2">
              {caption}
            </span>
            {metaLabel && (
              <span
                className={`inline-flex items-center justify-center gap-1 text-[10px] font-mono transition-colors ${
                  onOpenReader
                    ? 'text-cyan-300/90 group-hover:text-cyan-200'
                    : 'text-slate-400 group-hover:text-cyan-300/90'
                }`}
              >
                {onOpenReader ? (
                  <BookOpen className="w-3 h-3 shrink-0" />
                ) : (
                  <Download className="w-3 h-3 shrink-0" />
                )}
                <span>{metaLabel}</span>
              </span>
            )}
          </figcaption>
        </figure>
      </a>

      {showConfirm && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="book-download-dialog-title"
          onClick={(event) => {
            if (event.target === event.currentTarget && !isStarting) {
              setShowConfirm(false);
            }
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-700/90 bg-[#0F172A] shadow-[0_24px_64px_rgba(0,0,0,0.65)] overflow-hidden">
            <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-12 shrink-0 overflow-hidden rounded-lg border border-white/15 bg-white p-0.5 shadow-sm">
                  {coverStage !== 'empty' && activeCoverSrc ? (
                    <img
                      src={activeCoverSrc}
                      alt={caption}
                      className="block w-full h-auto rounded object-contain"
                    />
                  ) : (
                    <div className="w-full aspect-[3/4] flex items-center justify-center bg-slate-100 text-cyan-600/70">
                      <BookOpen className="w-5 h-5" />
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <h3
                    id="book-download-dialog-title"
                    className="font-heading text-base sm:text-lg font-bold text-slate-50 leading-snug"
                  >
                    Bạn có muốn tải xuống sách này không?
                  </h3>
                  <p className="mt-1 text-xs font-medium text-cyan-300 truncate">
                    {caption}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowConfirm(false)}
                disabled={isStarting}
                aria-label="Đóng hộp thoại"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800/80 disabled:opacity-50 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 pb-5 space-y-4">
              <div className="rounded-xl border border-slate-800 bg-[#0B1120] px-3.5 py-2.5 text-xs text-slate-300 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400">Tên tệp:</span>
                  <span className="font-mono text-slate-100 truncate">
                    {downloadName}
                  </span>
                </div>
                {fileSizeText && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-400">Dung lượng:</span>
                    <span className="font-mono text-amber-300">{fileSizeText}</span>
                  </div>
                )}
              </div>

              <p className="text-xs text-slate-400 leading-relaxed">
                Tệp sẽ được tải trực tiếp từ Google Drive về máy của bạn. Nếu dùng dữ liệu di động, bạn nên cân nhắc kết nối Wi-Fi trước khi tải.
              </p>

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setShowConfirm(false)}
                  disabled={isStarting}
                  className="px-4 py-2 rounded-xl border border-slate-700 bg-slate-800/60 hover:bg-slate-800 text-sm font-medium text-slate-200 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDownload}
                  disabled={isStarting}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-sm font-bold text-slate-950 shadow-[0_6px_18px_rgba(34,211,238,0.28)] disabled:opacity-80 transition-colors cursor-pointer"
                >
                  {isStarting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Đang bắt đầu tải...</span>
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4" />
                      <span>Tải xuống ngay</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
