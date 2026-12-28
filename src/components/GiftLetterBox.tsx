import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, X } from 'lucide-react';
import { NavSection } from '../data/d25bData';
import { SpringBlossomAccent } from './SpringTetDecor';

interface GiftLetterBoxProps {
  onNavigate: (section: NavSection) => void;
}

/**
 * Compact festive Vietnamese Tet lucky red envelope (Bao Li Xi) trigger placed cleanly
 * inside the masthead. Clicking opens the executive board open letter modal.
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
        title="Bấm mở Bao lì xì Thư ngỏ Ban cán sự"
        aria-label="Mở Bao lì xì Thư ngỏ Ban cán sự"
        className="gift-box-trigger group relative inline-flex flex-col items-center gap-0.5 shrink-0 rounded-xl px-2 py-1 hover:bg-amber-400/10 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
      >
        <svg
          viewBox="0 0 180 156"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          className="relative z-10 w-[62px] h-[54px] sm:w-[70px] sm:h-[60px] drop-shadow-[0_10px_18px_rgba(2,6,23,0.75)]"
        >
          {/* Soft ground shadow */}
          <ellipse cx="90" cy="144" rx="50" ry="7" fill="#020617" fillOpacity="0.72" />

          {/* Golden peeking inner card when envelope flap lifts */}
          <g className="gift-box-lid">
            <rect
              x="54"
              y="26"
              width="72"
              height="44"
              rx="6"
              fill="#FEF3C7"
              stroke="#F59E0B"
              strokeWidth="2"
            />
            <circle cx="90" cy="43" r="10" fill="#FBBF24" />
            <circle cx="90" cy="43" r="5" fill="#DC2626" fillOpacity="0.85" />
          </g>

          {/* Crimson Lucky Envelope (Bao Li Xi) body */}
          <g>
            <rect x="44" y="46" width="92" height="94" rx="10" fill="#B91C1C" />
            <rect x="44" y="46" width="16" height="94" rx="8" fill="#991B1B" fillOpacity="0.72" />
            <rect x="120" y="46" width="16" height="94" rx="8" fill="#7F1D1D" fillOpacity="0.6" />
            {/* Fine gold inner border */}
            <rect
              x="50"
              y="52"
              width="80"
              height="82"
              rx="6"
              stroke="#FBBF24"
              strokeOpacity="0.55"
              strokeWidth="1.4"
            />

            {/* Envelope triangular top pocket edge */}
            <path
              d="M44 50L90 84L136 50"
              stroke="#FDE68A"
              strokeOpacity="0.72"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Golden circular medal in center */}
            <circle cx="90" cy="96" r="20" fill="#F59E0B" />
            <circle cx="90" cy="96" r="16" fill="#FBBF24" stroke="#FEF3C7" strokeWidth="1.2" />
            {/* Decorative 5-petal Hoa Mai seal inside coin */}
            <g transform="translate(90 96)">
              <circle cx="0" cy="-6.2" r="4.3" fill="#B91C1C" />
              <circle cx="5.9" cy="-1.9" r="4.3" fill="#991B1B" />
              <circle cx="3.6" cy="5" r="4.3" fill="#B91C1C" />
              <circle cx="-3.6" cy="5" r="4.3" fill="#991B1B" />
              <circle cx="-5.9" cy="-1.9" r="4.3" fill="#B91C1C" />
              <circle cx="0" cy="0" r="3" fill="#FEF3C7" />
            </g>

            {/* Small spring Hoa Mai blossom sprig at bottom-right corner */}
            <g transform="translate(122 122)">
              <path d="M-12 6C-6 4 0 2 6 -4" stroke="#78350F" strokeWidth="2" strokeLinecap="round" />
              <circle cx="0" cy="-4" r="3.2" fill="#FBBF24" />
              <circle cx="4" cy="-1" r="3.2" fill="#FCD34D" />
              <circle cx="2" cy="3.5" r="3.2" fill="#F59E0B" />
              <circle cx="-3" cy="2" r="3.2" fill="#FBBF24" />
              <circle cx="0.5" cy="0" r="1.8" fill="#FEF3C7" />
            </g>
          </g>

          {/* Animated top crimson flap lifting on hover */}
          <g className="gift-box-lid">
            <path
              d="M44 50C44 46.7 46.7 44 50 44H130C133.3 44 136 46.7 136 50L90 80L44 50Z"
              fill="#DC2626"
              stroke="#FBBF24"
              strokeOpacity="0.65"
              strokeWidth="1.2"
            />
          </g>
        </svg>

        <span className="text-[11px] font-semibold text-amber-300 group-hover:text-amber-200 whitespace-nowrap leading-tight">
          Mở lì xì!
        </span>
      </button>

      {/* Opened Spring Letter Modal */}
      {isOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[70] flex items-center justify-center p-4 sm:p-6 bg-[#04070E]/82 backdrop-blur-sm"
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
              className="h-1.5 w-full bg-gradient-to-r from-rose-600 via-amber-400 to-pink-500 shrink-0"
            />

            <div className="px-6 sm:px-8 pt-5 pb-4 border-b border-slate-800/90 flex items-start justify-between gap-4 shrink-0">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs text-slate-400 font-medium">
                  <SpringBlossomAccent className="w-4 h-3.5 shrink-0" />
                  <span className="text-amber-300 font-semibold">Thư ngỏ Khai xuân Ban cán sự</span>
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
                aria-label="Đóng bao lì xì thư ngỏ"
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
                Nhân dịp đón mùa Xuân mới, mình chúc tập thể D25B thật nhiều sức khỏe, niềm vui và bứt phá trong học tập. Hy vọng The D25B Times sẽ tiếp tục là người bạn đồng hành hữu ích của mọi người!
              </p>
              <p>Xin cảm ơn!</p>
              <p className="font-semibold text-amber-200 pt-1">Minh Huy</p>
            </div>

            <div className="px-6 sm:px-8 py-4 border-t border-slate-800/90 bg-[#0B111C] flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => handleGo('study')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 rounded-lg transition-colors cursor-pointer"
                >
                  <span>Khám phá Kho học phần</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleGo('deadline')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-medium text-amber-200 bg-[#1B1218] border border-amber-500/40 hover:border-amber-400 rounded-lg transition-colors cursor-pointer"
                >
                  <span>Xem Deadline &amp; ĐKHP</span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-xs sm:text-sm font-medium text-slate-400 hover:text-slate-100 px-2 py-1 cursor-pointer"
              >
                Cất bao lì xì
              </button>
            </div>
          </div>
        </div>,
          document.body
        )}
    </>
  );
}
