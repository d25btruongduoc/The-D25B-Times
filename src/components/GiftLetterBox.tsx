import { useEffect, useState } from 'react';
import { ArrowRight, X } from 'lucide-react';
import { NavSection } from '../data/d25bData';
import { HollyAccent } from './ChristmasDecor';

interface GiftLetterBoxProps {
  onNavigate: (section: NavSection) => void;
}

/**
 * Compact festive Christmas gift box trigger placed cleanly inside the masthead.
 * Clicking opens the full executive board open letter inside a focused reading modal.
 */
export function GiftLetterBox({ onNavigate }: GiftLetterBoxProps) {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleGo = (section: NavSection) => {
    setIsOpen(false);
    onNavigate(section);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        title="Bấm mở hộp quà Thư ngỏ Ban cán sự"
        aria-label="Mở hộp quà Thư ngỏ Ban cán sự"
        className="gift-box-trigger group relative inline-flex flex-col items-center gap-0.5 shrink-0 rounded-xl px-1.5 py-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
      >
        <svg
          viewBox="0 0 180 156"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          className="relative z-10 w-[62px] h-[54px] sm:w-[70px] sm:h-[60px] drop-shadow-[0_10px_18px_rgba(2,6,23,0.75)]"
        >
          {/* Soft ground shadow */}
          <ellipse cx="90" cy="144" rx="56" ry="7" fill="#020617" fillOpacity="0.72" />

          {/* Golden inner light peeking when lid lifts */}
          <ellipse
            cx="90"
            cy="66"
            rx="46"
            ry="8"
            fill="#FDE68A"
            className="gift-box-glow opacity-0 group-hover:opacity-80 transition-opacity duration-300"
          />

          {/* Box Body */}
          <g>
            <rect x="34" y="64" width="112" height="76" rx="6" fill="#991B1B" />
            <rect x="34" y="64" width="18" height="76" rx="6" fill="#7F1D1D" fillOpacity="0.65" />
            <rect x="128" y="64" width="18" height="76" rx="6" fill="#450A0A" fillOpacity="0.45" />
            <rect x="52" y="64" width="22" height="76" fill="#DC2626" fillOpacity="0.28" />
            <rect x="34" y="64" width="112" height="9" fill="#450A0A" fillOpacity="0.58" />

            {/* Horizontal satin gold ribbon */}
            <rect x="34" y="96" width="112" height="14" fill="#F59E0B" />
            <rect x="34" y="98" width="112" height="3.5" fill="#FEF3C7" fillOpacity="0.6" />
            <rect x="34" y="106.5" width="112" height="2" fill="#B45309" fillOpacity="0.75" />

            {/* Vertical satin gold ribbon */}
            <rect x="81" y="64" width="18" height="76" fill="#FBBF24" />
            <rect x="83.5" y="64" width="4" height="76" fill="#FEF3C7" fillOpacity="0.58" />
            <rect x="96" y="64" width="3" height="76" fill="#B45309" fillOpacity="0.68" />

            {/* Hanging parchment gift tag */}
            <g transform="translate(111 76) rotate(11)">
              <line x1="0" y1="-10" x2="10" y2="2" stroke="#FDE68A" strokeWidth="1.2" />
              <path
                d="M6 0H29C31.2 0 33 1.8 33 4V19C33 21.2 31.2 23 29 23H6L0 11.5L6 0Z"
                fill="#FEF3C7"
                stroke="#D97706"
                strokeWidth="0.9"
              />
              <circle cx="7" cy="11.5" r="1.6" fill="#991B1B" />
              <path d="M12 8.5H27M12 14.5H23" stroke="#92400E" strokeWidth="1.4" strokeLinecap="round" />
            </g>
          </g>

          {/* Animated Box Lid + Ribbon Bow */}
          <g className="gift-box-lid">
            <rect x="26" y="45" width="128" height="23" rx="5" fill="#B91C1C" />
            <rect x="26" y="45" width="128" height="6" rx="3" fill="#EF4444" fillOpacity="0.5" />
            <rect x="132" y="45" width="22" height="23" rx="5" fill="#7F1D1D" fillOpacity="0.48" />

            <rect x="80" y="45" width="20" height="23" fill="#FBBF24" />
            <rect x="83" y="45" width="4.5" height="23" fill="#FEF3C7" fillOpacity="0.62" />
            <rect x="96.5" y="45" width="3.5" height="23" fill="#B45309" fillOpacity="0.72" />

            <path
              d="M88 45C73 45 50 38 48 25C46 14 60 10 73 20C81 26 86 36 88 45Z"
              fill="#F59E0B"
            />
            <path
              d="M83 41C71 39 56 32 56 24C56 18 65 18 73 26C78 31 81 36 83 41Z"
              fill="#B45309"
              fillOpacity="0.7"
            />

            <path
              d="M92 45C107 45 130 38 132 25C134 14 120 10 107 20C99 26 94 36 92 45Z"
              fill="#FBBF24"
            />
            <path
              d="M97 41C109 39 124 32 124 24C124 18 115 18 107 26C102 31 99 36 97 41Z"
              fill="#B45309"
              fillOpacity="0.6"
            />

            <path
              d="M55 21C62 15 72 19 80 30"
              stroke="#FEF3C7"
              strokeOpacity="0.6"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <path
              d="M125 21C118 15 108 19 100 30"
              stroke="#FEF3C7"
              strokeOpacity="0.68"
              strokeWidth="1.6"
              strokeLinecap="round"
            />

            <rect x="81" y="34" width="18" height="14" rx="5" fill="#FDE68A" />
            <rect x="81" y="42" width="18" height="6" rx="3" fill="#D97706" fillOpacity="0.55" />

            <path d="M77 45C70 43 64 44 61 48C66 49 72 48 77 45Z" fill="#059669" />
            <path d="M103 45C110 43 116 44 119 48C114 49 108 48 103 45Z" fill="#047857" />
            <circle cx="80" cy="46" r="2.6" fill="#EF4444" />
            <circle cx="100" cy="46" r="2.6" fill="#DC2626" />
            <circle cx="79.2" cy="45.1" r="0.8" fill="#FECACA" />
            <circle cx="99.2" cy="45.1" r="0.8" fill="#FECACA" />
          </g>
        </svg>

        <span className="text-[11px] font-semibold text-amber-300 group-hover:text-amber-200 whitespace-nowrap leading-tight">
          Nhận quà!
        </span>
      </button>

      {/* Opened Gift Letter Modal */}
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#04070E]/82 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="gift-letter-title"
          onClick={() => setIsOpen(false)}
        >
          <div
            className="gift-modal-enter relative w-full max-w-2xl max-h-[88vh] flex flex-col rounded-2xl bg-[#0E1522] border border-amber-400/40 shadow-[0_24px_64px_-12px_rgba(2,6,23,0.9)] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              aria-hidden="true"
              className="h-1.5 w-full bg-gradient-to-r from-red-700 via-amber-400 to-emerald-600 shrink-0"
            />

            <div className="px-6 sm:px-8 pt-5 pb-4 border-b border-slate-800/90 flex items-start justify-between gap-4 shrink-0">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs text-slate-400 font-medium">
                  <HollyAccent className="w-4 h-3.5 shrink-0" />
                  <span className="text-amber-300 font-semibold">Thư ngỏ Ban cán sự</span>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">Lớp trưởng Nguyễn Minh Huy</span>
                </div>
                <h2
                  id="gift-letter-title"
                  className="mt-2 font-heading text-2xl sm:text-3xl font-bold text-slate-50 leading-tight"
                >
                  Chào mừng bạn đến với The D25B Times!
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Đóng hộp quà thư ngỏ"
                className="p-2 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800/90 transition-colors shrink-0 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-6 sm:px-8 py-6 overflow-y-auto space-y-4 text-[15px] sm:text-base text-slate-300 leading-relaxed">
              <p className="drop-cap">
                Chào mọi người, mình là Minh Huy - Lớp trưởng lớp D25B, đồng thời là người sáng lập và phát triển The D25B Times.
              </p>
              <p>
                Website được xây dựng với mục tiêu trở thành một trang thông tin tổng hợp, cung cấp những nội dung cần thiết và hữu ích nhất cho các thành viên lớp D25B. Với phương châm đặt trải nghiệm người dùng lên hàng đầu, mình luôn hướng đến việc tối ưu hóa khả năng tra cứu, tiếp cận thông tin và sử dụng các tiện ích trên nền tảng.
              </p>
              <p>
                Bên cạnh những nội dung dành riêng cho D25B, website còn tích hợp nhiều tính năng và học liệu khác, mở rộng cơ hội tiếp cận cho các bạn đồng khóa cũng như các em khóa dưới có nhu cầu tìm hiểu và sử dụng.
              </p>
              <p>
                Hiện tại, The D25B Times đã chính thức bước sang phiên bản 3.0. Đây là một trong những đợt nâng cấp lớn, với kỳ vọng mang đến trải nghiệm thuận tiện, trực quan và hiệu quả hơn, đặc biệt trong việc tìm kiếm và khai thác thông tin.
              </p>
              <p>
                Vậy nên, mình hy vọng rằng The D25B Times sẽ tiếp tục là một người bạn đồng hành hữu ích trong quá trình học tập và sinh hoạt của mọi người.
              </p>
              <p>Xin cảm ơn!</p>
              <p className="font-semibold text-amber-200 pt-1">Minh Huy</p>
            </div>

            <div className="px-6 sm:px-8 py-4 border-t border-slate-800/90 bg-[#0B111C] flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => handleGo('study')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 rounded-lg transition-colors cursor-pointer"
                >
                  <span>Khám phá Kho học phần</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleGo('deadline')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-medium text-emerald-200 bg-[#0D1F1A] border border-emerald-700/60 hover:border-amber-400/60 rounded-lg transition-colors cursor-pointer"
                >
                  <span>Xem Deadline &amp; ĐKHP</span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-xs sm:text-sm font-medium text-slate-400 hover:text-slate-100 px-2 py-1 cursor-pointer"
              >
                Gói lại hộp quà
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
