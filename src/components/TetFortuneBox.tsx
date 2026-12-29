import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { BookOpen, Clock, Compass, RotateCw, Sparkles, X } from 'lucide-react';
import {
  drawRandomHexagram,
  FortuneGrade,
  I_CHING_HEXAGRAMS,
  IChingHexagram,
  TRIGRAMS,
} from '../data/ichingData';
import { drawFortuneByIp, fetchFortuneStatus } from '../services/templeSyncService';
import { SpringBlossomAccent } from './SpringTetDecor';

export const LAST_DRAW_STORAGE_KEY = 'd25b_last_iching_draw_v1';

export type ShakePhase = 'idle' | 'shaking' | 'result';

export function getSavedIChingHexagram(): IChingHexagram | null {
  try {
    const saved = localStorage.getItem(LAST_DRAW_STORAGE_KEY);
    if (!saved) return null;
    const num = Number(saved);
    return I_CHING_HEXAGRAMS.find((h) => h.number === num) ?? null;
  } catch {
    return null;
  }
}

function formatCountdown(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function getGradeAccent(grade: FortuneGrade) {
  switch (grade) {
    case 'Đại Cát':
      return 'text-amber-300';
    case 'Thượng Cát':
      return 'text-emerald-300';
    case 'Trung Cát':
      return 'text-cyan-300';
    case 'Bình Hòa':
      return 'text-slate-200';
    case 'Thận Trọng':
      return 'text-rose-300';
  }
}

function HexagramSvgDiagram({ hexagram }: { hexagram: IChingHexagram }) {
  // Bottom-to-top 6 Yao lines (indices 0..5); SVG renders top-to-bottom (idx 5 down to 0)
  const lowerBits = TRIGRAMS[hexagram.lower].bits;
  const upperBits = TRIGRAMS[hexagram.upper].bits;
  const bottomToTop: (0 | 1)[] = [...lowerBits, ...upperBits];
  const topToBottom = [...bottomToTop].reverse();

  return (
    <svg
      viewBox="0 0 112 92"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label={`Biểu đồ 6 hào của quẻ ${hexagram.name}`}
      className="w-24 h-20 sm:w-28 sm:h-24 shrink-0"
    >
      {topToBottom.map((bit, rowIdx) => {
        const y = 8 + rowIdx * 13.5;
        if (bit === 1) {
          // Solid Yang line (Hào Dương)
          return (
            <rect
              key={rowIdx}
              x="10"
              y={y}
              width="92"
              height="7.5"
              rx="2"
              fill="#FBBF24"
            />
          );
        }
        // Broken Yin line (Hào Âm)
        return (
          <g key={rowIdx} fill="#FB7185">
            <rect x="10" y={y} width="39" height="7.5" rx="2" />
            <rect x="63" y={y} width="39" height="7.5" rx="2" />
          </g>
        );
      })}
    </svg>
  );
}

function FortuneCylinderVisual({ shaking }: { shaking: boolean }) {
  return (
    <svg
      viewBox="0 0 180 180"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`w-40 h-40 sm:w-44 sm:h-44 mx-auto ${shaking ? 'fortune-tube-shake' : ''}`}
    >
      {/* Subtle ground oval */}
      <ellipse cx="90" cy="166" rx="44" ry="7" fill="#020617" fillOpacity="0.65" />

      {/* Back fortune sticks inside tube */}
      <g className={shaking ? 'fortune-sticks-a' : ''}>
        <rect x="64" y="28" width="7" height="60" rx="2" transform="rotate(-10 64 28)" fill="#FDE68A" stroke="#B45309" strokeWidth="1" />
        <rect x="64" y="28" width="7" height="10" rx="1.5" transform="rotate(-10 64 28)" fill="#DC2626" />

        <rect x="86" y="22" width="7" height="64" rx="2" fill="#FEF3C7" stroke="#D97706" strokeWidth="1" />
        <rect x="86" y="22" width="7" height="10" rx="1.5" fill="#E11D48" />

        <rect x="108" y="27" width="7" height="60" rx="2" transform="rotate(10 108 27)" fill="#FCD34D" stroke="#B45309" strokeWidth="1" />
        <rect x="108" y="27" width="7" height="10" rx="1.5" transform="rotate(10 108 27)" fill="#DC2626" />
      </g>

      {/* Front fortune sticks */}
      <g className={shaking ? 'fortune-sticks-b' : ''}>
        <rect x="75" y="25" width="7.5" height="62" rx="2" transform="rotate(-4 75 25)" fill="#FCD34D" stroke="#92400E" strokeWidth="1" />
        <rect x="75" y="25" width="7.5" height="10" rx="1.5" transform="rotate(-4 75 25)" fill="#DC2626" />

        <rect x="97" y="25" width="7.5" height="62" rx="2" transform="rotate(5 97 25)" fill="#FDE68A" stroke="#92400E" strokeWidth="1" />
        <rect x="97" y="25" width="7.5" height="10" rx="1.5" transform="rotate(5 97 25)" fill="#E11D48" />
      </g>

      {/* Ejecting chosen stick when shaking */}
      {shaking && (
        <g className="fortune-stick-eject">
          <rect x="85.5" y="14" width="9" height="68" rx="2.5" fill="#FBBF24" stroke="#FEF3C7" strokeWidth="1.2" />
          <rect x="85.5" y="14" width="9" height="12" rx="2" fill="#E11D48" />
          <circle cx="90" cy="40" r="2.2" fill="#991B1B" />
        </g>
      )}

      {/* Crimson lacquered bamboo tube rim */}
      <ellipse cx="90" cy="70" rx="34" ry="8" fill="#450A0A" stroke="#FBBF24" strokeWidth="1.6" />

      {/* Main crimson lacquered tube body */}
      <path
        d="M56 70V152C56 157.5 71.2 162 90 162C108.8 162 124 157.5 124 152V70C124 74.4 108.8 78 90 78C71.2 78 56 74.4 56 70Z"
        fill="#991B1B"
      />
      {/* Left warm highlight stripe on tube */}
      <path
        d="M58 72V151C58 154 63 156.8 69 158.2V75.6C62.5 74.5 58 73.2 58 72Z"
        fill="#DC2626"
        fillOpacity="0.65"
      />
      {/* Gold decorative bands */}
      <path
        d="M56 84C72 88.5 108 88.5 124 84"
        stroke="#FBBF24"
        strokeWidth="2.4"
      />
      <path
        d="M56 142C72 146.5 108 146.5 124 142"
        stroke="#FBBF24"
        strokeWidth="2.4"
      />

      {/* Golden medallion with Bagua / Kinh Dich emblem on center of tube */}
      <circle cx="90" cy="114" r="19" fill="#B45309" stroke="#FDE68A" strokeWidth="1.6" />
      <circle cx="90" cy="114" r="15" fill="#F59E0B" />
      <g fill="#7F1D1D">
        <rect x="81" y="105" width="18" height="3.2" rx="1" />
        <rect x="81" y="112.4" width="7.5" height="3.2" rx="1" />
        <rect x="91.5" y="112.4" width="7.5" height="3.2" rx="1" />
        <rect x="81" y="119.8" width="18" height="3.2" rx="1" />
      </g>
    </svg>
  );
}

export interface TetFortuneModalProps {
  isOpen: boolean;
  onClose: () => void;
  subtitle?: string;
  title?: string;
  onShakeStart?: () => void;
  onDrawn?: (hexagram: IChingHexagram) => void;
}

export function TetFortuneModal({
  isOpen,
  onClose,
  subtitle = 'Gieo quẻ Khai Xuân Đinh Mùi',
  title = 'Xóc quẻ Kinh Dịch',
  onShakeStart,
  onDrawn,
}: TetFortuneModalProps) {
  const [phase, setPhase] = useState<ShakePhase>('idle');
  const [drawnHexagram, setDrawnHexagram] = useState<IChingHexagram | null>(() =>
    getSavedIChingHexagram()
  );
  const [nextAllowedAt, setNextAllowedAt] = useState<number | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [isSubmittingDraw, setIsSubmittingDraw] = useState(false);
  const shakeTimerRef = useRef<number | null>(null);

  const remainingMs = nextAllowedAt && nextAllowedAt > nowMs ? nextAllowedAt - nowMs : 0;

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setPhase('idle');
    const latest = getSavedIChingHexagram();
    if (latest) setDrawnHexagram(latest);

    void fetchFortuneStatus().then((status) => {
      if (!active) return;
      setNowMs(Date.now());
      setNextAllowedAt(status.nextAllowedAt);
      if (status.lastHexagramNumber) {
        const matched = I_CHING_HEXAGRAMS.find((h) => h.number === status.lastHexagramNumber);
        if (matched) {
          setDrawnHexagram(matched);
          try {
            localStorage.setItem(LAST_DRAW_STORAGE_KEY, String(matched.number));
          } catch {
            // ignore storage errors
          }
        }
      }
    });

    return () => {
      active = false;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !nextAllowedAt) return;
    const timer = window.setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      if (current >= nextAllowedAt) {
        setNextAllowedAt(null);
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isOpen, nextAllowedAt]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    return () => {
      if (shakeTimerRef.current !== null) {
        window.clearTimeout(shakeTimerRef.current);
      }
    };
  }, []);

  const handleShake = async () => {
    if (phase === 'shaking' || isSubmittingDraw || remainingMs > 0) return;
    if (shakeTimerRef.current !== null) {
      window.clearTimeout(shakeTimerRef.current);
    }

    setIsSubmittingDraw(true);
    const drawResult = await drawFortuneByIp(drawnHexagram?.number);
    setIsSubmittingDraw(false);

    if (drawResult.nextAllowedAt) {
      setNextAllowedAt(drawResult.nextAllowedAt);
      setNowMs(Date.now());
    }

    if (!drawResult.ok || drawResult.hexagramNumber === null) {
      return;
    }

    const chosenHexagram =
      I_CHING_HEXAGRAMS.find((h) => h.number === drawResult.hexagramNumber) ??
      drawRandomHexagram(drawnHexagram?.number);

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    onShakeStart?.();
    setPhase('shaking');
    const delayMs = prefersReducedMotion ? 160 : 1550;

    shakeTimerRef.current = window.setTimeout(() => {
      setDrawnHexagram(chosenHexagram);
      setPhase('result');
      try {
        localStorage.setItem(LAST_DRAW_STORAGE_KEY, String(chosenHexagram.number));
      } catch {
        // ignore storage errors
      }
      onDrawn?.(chosenHexagram);
    }, delayMs);
  };

  if (!isOpen) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 sm:p-6 bg-[#04070E]/85 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="fortune-modal-title"
      onClick={onClose}
    >
      <div
        className="gift-modal-enter relative w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-[#0E1522] border border-amber-400/45 shadow-[0_24px_64px_-12px_rgba(2,6,23,0.92)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          aria-hidden="true"
          className="h-1.5 w-full bg-gradient-to-r from-rose-600 via-amber-400 to-rose-600 shrink-0"
        />

        {/* Header */}
        <div className="px-6 sm:px-8 pt-5 pb-4 border-b border-slate-800/90 flex items-start justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-400 font-medium">
              <SpringBlossomAccent className="w-4 h-3.5 shrink-0" />
              <span className="text-amber-300 font-semibold">Kinh Dịch 64 Quẻ</span>
              <span aria-hidden="true">·</span>
              <span>{subtitle}</span>
            </div>
            <h2
              id="fortune-modal-title"
              className="mt-1.5 font-heading text-2xl sm:text-3xl font-bold text-slate-50 leading-tight"
            >
              {title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng khung xóc quẻ"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800/90 transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 sm:px-8 py-6 overflow-y-auto space-y-6">
          {(phase === 'idle' || phase === 'shaking') && (
            <div className="flex flex-col items-center text-center py-2 space-y-5">
              <FortuneCylinderVisual shaking={phase === 'shaking'} />

              <div className="max-w-md space-y-2">
                <p className="text-base sm:text-lg font-heading font-bold text-amber-200">
                  {phase === 'shaking'
                    ? 'Đang xóc ống quẻ...'
                    : 'Tĩnh tâm xin một quẻ Kinh Dịch'}
                </p>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {phase === 'shaking'
                    ? 'Ống xăm đang xoay vòng tìm thẻ quẻ ứng với tâm ý của bạn trong năm Đinh Mùi.'
                    : 'Nghĩ về kế hoạch học tập, kỳ thi sắp tới hoặc điều bạn đang ấp ủ, rồi bấm nút bên dưới để rút ngẫu nhiên 1 trong 64 quẻ.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                {remainingMs > 0 && phase === 'idle' ? (
                  <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-slate-700 bg-[#0B1220] text-sm font-mono tabular-nums font-semibold text-amber-300">
                    <Clock className="w-4 h-4 shrink-0" />
                    <span>{formatCountdown(remainingMs)}</span>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={phase === 'shaking' || isSubmittingDraw}
                    onClick={() => void handleShake()}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-gradient-to-r from-rose-600 via-red-600 to-amber-500 hover:from-rose-500 hover:via-red-500 hover:to-amber-400 disabled:opacity-60 text-white text-sm font-semibold shadow-lg transition-transform hover:-translate-y-0.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                  >
                    <Sparkles className="w-4 h-4 shrink-0" />
                    <span>{phase === 'shaking' ? 'Đang rút thẻ...' : 'Xóc quẻ ngay'}</span>
                  </button>
                )}

                {phase === 'idle' && drawnHexagram && (
                  <button
                    type="button"
                    onClick={() => setPhase('result')}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-700 hover:border-amber-400/60 bg-[#0B1220] text-xs sm:text-sm font-medium text-amber-200 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>
                      Xem lại Quẻ #{String(drawnHexagram.number).padStart(2, '0')} ({drawnHexagram.name})
                    </span>
                  </button>
                )}
              </div>
            </div>
          )}

          {phase === 'result' && drawnHexagram && (
            <div className="gift-modal-enter space-y-5">
              {/* Top Hexagram Identity Card */}
              <div className="bg-gradient-to-br from-[#230E18] via-[#131826] to-[#1E150A] border border-amber-400/40 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center gap-5">
                <div className="flex items-center gap-4 shrink-0">
                  <div className="p-3 rounded-xl bg-[#090D18] border border-amber-400/25">
                    <HexagramSvgDiagram hexagram={drawnHexagram} />
                  </div>
                  <div className="sm:hidden">
                    <p className="font-mono text-2xl text-amber-300 leading-none">
                      {drawnHexagram.hanzi} {drawnHexagram.symbol}
                    </p>
                  </div>
                </div>

                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-mono tabular-nums text-slate-300">
                    <span className="text-amber-300 font-semibold">
                      Thẻ số {String(drawnHexagram.number).padStart(2, '0')} / 64
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className={`font-sans font-bold ${getGradeAccent(drawnHexagram.grade)}`}>
                      {drawnHexagram.grade}
                    </span>
                  </div>

                  <div className="flex items-baseline gap-3 flex-wrap">
                    <h3 className="font-heading text-2xl sm:text-3xl font-bold text-slate-50 leading-tight">
                      {drawnHexagram.name}
                    </h3>
                    <span className="hidden sm:inline font-mono text-xl text-amber-300/90">
                      {drawnHexagram.hanzi} · {drawnHexagram.symbol}
                    </span>
                  </div>

                  <p className="text-xs text-slate-300">
                    Thượng quái:{' '}
                    <strong className="text-slate-100">
                      {TRIGRAMS[drawnHexagram.upper].name} ({TRIGRAMS[drawnHexagram.upper].element})
                    </strong>
                    <span aria-hidden="true"> · </span>
                    Hạ quái:{' '}
                    <strong className="text-slate-100">
                      {TRIGRAMS[drawnHexagram.lower].name} ({TRIGRAMS[drawnHexagram.lower].element})
                    </strong>
                  </p>
                </div>
              </div>

              {/* Verdict */}
              <div className="bg-[#150D17] border border-amber-400/25 rounded-xl p-4">
                <p className="text-xs uppercase tracking-wider font-semibold text-amber-300">
                  Lời quẻ Kinh Dịch
                </p>
                <p className="mt-1.5 text-sm sm:text-base text-slate-100 leading-relaxed font-medium">
                  &ldquo;{drawnHexagram.verdict}&rdquo;
                </p>
              </div>

              {/* 2-Column Practical Interpretation */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-[#0B1220] border border-slate-800 rounded-xl p-4 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                    <BookOpen className="w-4 h-4 shrink-0" />
                    <span>Học tập &amp; Thi cử</span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    {drawnHexagram.studyAdvice}
                  </p>
                </div>

                <div className="bg-[#0B1220] border border-slate-800 rounded-xl p-4 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-rose-300">
                    <Compass className="w-4 h-4 shrink-0" />
                    <span>Vận trình &amp; Sức khỏe</span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    {drawnHexagram.lifeAdvice}
                  </p>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-amber-200/95">
                <strong className="text-amber-300">Gợi ý khai vận:</strong> {drawnHexagram.luckyTip}
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 sm:px-8 py-4 border-t border-slate-800/90 bg-[#0B111C] flex flex-wrap items-center justify-between gap-3 shrink-0">
          {phase === 'result' ? (
            remainingMs > 0 ? (
              <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-700 bg-[#0B1220] text-xs sm:text-sm font-mono tabular-nums font-semibold text-amber-300">
                <Clock className="w-3.5 h-3.5 shrink-0" />
                <span>{formatCountdown(remainingMs)}</span>
              </div>
            ) : (
              <button
                type="button"
                disabled={isSubmittingDraw}
                onClick={() => void handleShake()}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCw className="w-3.5 h-3.5 shrink-0" />
                <span>Xóc quẻ lại</span>
              </button>
            )
          ) : (
            <span className="text-xs text-slate-400">
              Ngẫu nhiên 1 trong 64 quẻ Chu Dịch
            </span>
          )}

          <button
            type="button"
            onClick={onClose}
            className="text-xs sm:text-sm font-medium text-slate-400 hover:text-slate-100 px-3 py-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

/**
 * Interactive 64-Hexagram Kinh Dich (I Ching) Lunar New Year fortune stick shaker.
 */
export function TetFortuneBox() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        title="Bấm để xóc quẻ Kinh Dịch"
        aria-label="Mở ống xóc quẻ Kinh Dịch"
        className="fortune-trigger group relative inline-flex flex-col items-center gap-0.5 shrink-0 rounded-xl px-2 py-1 hover:bg-amber-400/10 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
      >
        <svg
          viewBox="0 0 180 156"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          className="relative z-10 w-[62px] h-[54px] sm:w-[70px] sm:h-[60px] drop-shadow-[0_10px_18px_rgba(2,6,23,0.75)]"
        >
          <ellipse cx="90" cy="144" rx="46" ry="7" fill="#020617" fillOpacity="0.7" />

          {/* Bamboo fortune sticks gently rising on hover */}
          <g className="fortune-trigger-sticks">
            <rect x="64" y="28" width="8" height="44" rx="2" transform="rotate(-12 64 28)" fill="#FDE68A" stroke="#92400E" strokeWidth="1.2" />
            <rect x="64" y="28" width="8" height="9" rx="1.5" transform="rotate(-12 64 28)" fill="#DC2626" />

            <rect x="86" y="20" width="8.5" height="48" rx="2" fill="#FEF3C7" stroke="#B45309" strokeWidth="1.2" />
            <rect x="86" y="20" width="8.5" height="10" rx="1.5" fill="#E11D48" />

            <rect x="108" y="28" width="8" height="44" rx="2" transform="rotate(12 108 28)" fill="#FCD34D" stroke="#92400E" strokeWidth="1.2" />
            <rect x="108" y="28" width="8" height="9" rx="1.5" transform="rotate(12 108 28)" fill="#DC2626" />

            <rect x="75" y="24" width="8" height="45" rx="2" transform="rotate(-5 75 24)" fill="#FBBF24" stroke="#92400E" strokeWidth="1.2" />
            <rect x="75" y="24" width="8" height="9" rx="1.5" transform="rotate(-5 75 24)" fill="#E11D48" />

            <rect x="97" y="24" width="8" height="45" rx="2" transform="rotate(5 97 24)" fill="#FDE68A" stroke="#92400E" strokeWidth="1.2" />
            <rect x="97" y="24" width="8" height="9" rx="1.5" transform="rotate(5 97 24)" fill="#DC2626" />
          </g>

          {/* Tube opening */}
          <ellipse cx="90" cy="58" rx="34" ry="8" fill="#450A0A" stroke="#FBBF24" strokeWidth="1.6" />

          {/* Crimson cylinder body */}
          <path
            d="M56 58V136C56 141.5 71.2 145.5 90 145.5C108.8 145.5 124 141.5 124 136V58C124 62.5 108.8 66 90 66C71.2 66 56 62.5 56 58Z"
            fill="#991B1B"
          />
          <path
            d="M58 60V135C58 138 63 140.8 69 142V63.6C62.5 62.5 58 61.2 58 60Z"
            fill="#DC2626"
            fillOpacity="0.6"
          />
          <path d="M56 72C72 76.5 108 76.5 124 72" stroke="#FBBF24" strokeWidth="2.4" />
          <path d="M56 126C72 130.5 108 130.5 124 126" stroke="#FBBF24" strokeWidth="2.4" />

          {/* Gold center seal */}
          <circle cx="90" cy="100" r="17" fill="#B45309" stroke="#FDE68A" strokeWidth="1.4" />
          <circle cx="90" cy="100" r="13.5" fill="#FBBF24" />
          <g fill="#7F1D1D">
            <rect x="82" y="92" width="16" height="2.8" rx="1" />
            <rect x="82" y="98.6" width="6.6" height="2.8" rx="1" />
            <rect x="91.4" y="98.6" width="6.6" height="2.8" rx="1" />
            <rect x="82" y="105.2" width="16" height="2.8" rx="1" />
          </g>
        </svg>

        <span className="text-[11px] font-semibold text-amber-300 group-hover:text-amber-200 whitespace-nowrap leading-tight">
          Lắc quẻ!
        </span>
      </button>

      <TetFortuneModal isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </>
  );
}
