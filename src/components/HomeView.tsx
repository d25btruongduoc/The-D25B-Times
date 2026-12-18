import { ArrowRight, Clock, ExternalLink } from 'lucide-react';
import {
  CONTACTS,
  getActiveDeadlines,
  getCalendarDaysRemaining,
  HandbookTab,
  IMAGES,
  NavSection,
} from '../data/d25bData';
import { EditorialImage } from './EditorialImage';
import { HollyAccent, PineBranchCorner } from './ChristmasDecor';

interface HomeViewProps {
  onNavigate: (section: NavSection, options?: { courseId?: string; handbookTab?: HandbookTab }) => void;
  completedDeadlines: string[];
}

export function HomeView({
  onNavigate,
  completedDeadlines,
}: HomeViewProps) {
  const now = new Date();
  const activeDeadlines = getActiveDeadlines(now);
  const activeDoneCount = activeDeadlines.filter((d) =>
    completedDeadlines.includes(d.id)
  ).length;

  return (
    <div className="pb-16">
      {/* Festive Christmas Masthead */}
      <section className="relative overflow-hidden border-b border-emerald-900/50 bg-gradient-to-br from-[#0C211B] via-[#0B121D] to-[#1A0E14]">
        <PineBranchCorner className="pointer-events-none hidden sm:block absolute -top-1 right-0 w-44 md:w-56 opacity-90" />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 md:pt-16 pb-8 sm:pb-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 text-xs uppercase tracking-widest text-amber-300 font-medium">
                <HollyAccent className="w-5 h-4 shrink-0" />
                <span>Trường Dược - Đại học Y Dược TP.Hồ Chí Minh - D25B</span>
              </div>
              <h1 className="mt-2 font-heading text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-slate-50">
                The D25B Times
              </h1>
              <p className="mt-2 text-xs sm:text-sm text-emerald-200/90 font-medium">
                Chúc mùa Giáng sinh an lành, ấm áp &amp; kỳ thi thật rực rỡ cùng D25B
              </p>
            </div>
            <div className="text-xs sm:text-sm text-slate-300 md:text-right space-y-1">
              <p className="font-medium text-slate-100">41–43 Đinh Tiên Hoàng, P. Sài Gòn, TP.HCM</p>
              <p className="font-mono tabular-nums text-xs leading-relaxed text-slate-300">
                <span className="block">Cổng thông tin học tập &amp; Sinh hoạt lớp</span>
                <span className="block text-amber-300">Năm học 2025-2030 · Giáng sinh 2026</span>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Dải thông báo tràn viền 1 hàng: Lịch cập nhật mỗi ngày lúc 21:00 */}
      <section className="w-full border-y border-red-500/35 bg-gradient-to-r from-[#2A1015] via-[#1B160C] to-[#0D211B] shadow-[0_4px_24px_-8px_rgba(220,38,38,0.28)]">
        <div className="w-full px-4 sm:px-6 lg:px-8 py-2.5 flex flex-nowrap items-center justify-between gap-3 text-xs sm:text-[13px] whitespace-nowrap">
          <div className="flex flex-nowrap items-center gap-2 min-w-0 flex-1 overflow-hidden">
            <span className="relative flex h-2 w-2 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-300 opacity-80" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-400" />
            </span>
            <span className="font-semibold text-amber-300 inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap">
              <Clock className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span>Thời gian cập nhật:</span>
            </span>
            <span className="text-amber-50/95 whitespace-nowrap truncate min-w-0">
              Cập nhật định kỳ mỗi ngày lúc <strong className="text-amber-200 font-semibold font-mono">21:00</strong> — dữ liệu học tập, deadline học phần và thông báo mới từ Ban cán sự.
            </span>
          </div>
          <div className="shrink-0 flex items-center text-[11px] font-mono text-amber-200 whitespace-nowrap">
            <span className="px-2 py-0.5 rounded bg-red-600/25 border border-amber-400/40 whitespace-nowrap">
              21:00 hàng ngày
            </span>
          </div>
        </div>
      </section>

      {/* Tier 1: Lead Story Split (items-stretch) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10 sm:mt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-6 bg-[#0E1522] border border-emerald-900/50 rounded-xl p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-400 font-medium">
                <HollyAccent className="w-4 h-3.5 shrink-0" />
                <span className="text-amber-300 font-semibold">Thư ngỏ Ban cán sự</span>
                <span aria-hidden="true">·</span>
                <span>Lớp trưởng Nguyễn Minh Huy</span>
              </div>

              <h2 className="mt-3 font-heading text-3xl sm:text-4xl font-bold text-slate-50 leading-tight">
                Chào mừng bạn đến với The D25B Times!
              </h2>

              <div className="mt-5 space-y-4 text-[15px] sm:text-base text-slate-300 leading-relaxed max-w-2xl">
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
                <p className="font-semibold text-slate-100">Minh Huy</p>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-slate-800/90 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('study')}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 rounded-lg shadow-[0_6px_20px_-6px_rgba(220,38,38,0.55)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Khám phá Kho học phần</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('deadline')}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-emerald-200 bg-[#0D1F1A] border border-emerald-700/60 hover:border-amber-400/60 hover:text-amber-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Xem Deadline &amp; ĐKHP</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 flex">
            <EditorialImage
              src={IMAGES.campus}
              alt="Khuôn viên Trường Dược – Đại học Y Dược TP. Hồ Chí Minh tại 41-43 Đinh Tiên Hoàng"
              figureNumber="Ảnh 01."
              caption="Khuôn viên Trường Dược – ĐHYD TP.HCM tại 41–43 Đinh Tiên Hoàng (tiền thân Dược Khoa Đại Học Đường từ tháng 4/1964)."
              className="w-full h-full"
              imgClassName="w-full h-full min-h-[320px] lg:min-h-[420px] object-cover"
            />
          </div>
        </div>
      </section>

      {/* Tier 2: Priority Deadlines (Only in-progress deadline tasks) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-emerald-900/50">
          <div>
            <p className="text-xs uppercase tracking-widest text-amber-300 font-medium">
              Công việc đang trong tiến độ
            </p>
            <h2 className="mt-1 font-heading text-2xl sm:text-3xl font-bold text-slate-50">
              Các mốc thời gian cần lưu ý
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('deadline')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-amber-300 hover:text-amber-200 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>
              Mở lịch thời gian thực ({activeDoneCount}/{activeDeadlines.length} mốc)
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {activeDeadlines.length === 0 ? (
          <div className="mt-6 bg-[#0E1522] border border-emerald-900/45 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-sm text-slate-300">
              Hiện tại không có công việc nào đang trong tiến độ deadline. Bạn có thể xem lại toàn bộ lịch trình và các mốc đã lưu trong mục Thời hạn.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('deadline')}
              className="text-xs font-semibold text-amber-300 hover:text-amber-200 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Xem lịch thời hạn →
            </button>
          </div>
        ) : (
          <div
            className={`mt-6 grid grid-cols-1 gap-6 ${
              activeDeadlines.length === 1
                ? ''
                : activeDeadlines.length === 2
                  ? 'md:grid-cols-2'
                  : 'md:grid-cols-3'
            }`}
          >
            {activeDeadlines.slice(0, 3).map((dl) => {
              const isDone = completedDeadlines.includes(dl.id);
              const daysLeft = getCalendarDaysRemaining(dl.expiresAt, now);
              return (
                <article
                  key={dl.id}
                  className="bg-[#0E1522] border border-emerald-900/45 hover:border-amber-400/50 rounded-xl p-6 flex flex-col justify-between transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                      <span className="font-medium text-emerald-300">{dl.category}</span>
                      <span className="font-mono tabular-nums text-amber-300">
                        {isDone ? 'Đã hoàn thành' : daysLeft <= 0 ? 'Hôm nay' : `Còn ${daysLeft} ngày`}
                      </span>
                    </div>
                    <h3 className="mt-2.5 font-heading text-lg font-bold text-slate-50 leading-snug">
                      {dl.title}
                    </h3>
                    <p className="mt-2 text-xs font-mono tabular-nums text-amber-300 font-medium">
                      Mốc: {dl.dueLabel}
                    </p>
                    <p className="mt-2.5 text-sm text-slate-300 leading-relaxed">{dl.summary}</p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-800/80 flex items-center justify-between">
                    <span className="text-xs text-slate-400 truncate max-w-[60%]">{dl.audience}</span>
                    <button
                      type="button"
                      onClick={() => onNavigate('deadline')}
                      className="text-xs font-semibold text-amber-300 hover:text-amber-200 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Xem chi tiết →
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Tier 3: Recruitment & Contact */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12">
        <aside className="bg-gradient-to-br from-[#0F1F1B] via-[#0F1724] to-[#1D1116] border border-emerald-900/55 rounded-xl p-6 sm:p-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-1.5 text-xs uppercase tracking-widest text-amber-300 font-semibold">
                <HollyAccent className="w-4 h-3.5 shrink-0" />
                <span>Góc Tuyển dụng lớp mình</span>
              </div>
              <h3 className="mt-2 font-heading text-xl sm:text-2xl font-bold text-slate-50">
                Chung tay xây dựng The D25B Times
              </h3>
              <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed">
                &ldquo;Về sơ bộ thì tui đã làm sườn cho site này nhưng vẫn rất cần sự hỗ trợ từ anh em trong lớp có khả năng design, tổng hợp tài liệu hoặc cập nhật thông tin học bổng, tài chính để trang web của lớp ngày càng xịn hơn!&rdquo;
              </p>
              <div className="mt-5 pt-4 border-t border-slate-800 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-300">
                <p>
                  Zalo Lớp trưởng:{' '}
                  <span className="font-mono font-semibold text-slate-50">
                    {CONTACTS.classPresident.zalo}
                  </span>
                </p>
                <p>
                  Email lớp:{' '}
                  <a
                    href={`mailto:${CONTACTS.libraryEmail}`}
                    className="font-mono text-cyan-400 hover:underline"
                  >
                    {CONTACTS.libraryEmail}
                  </a>
                </p>
                <div className="flex items-center gap-4">
                  <a
                    href={CONTACTS.classPresident.facebook}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-cyan-400 hover:text-cyan-300"
                  >
                    <span>Facebook Minh Huy</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <a
                    href={CONTACTS.classPresident.youtube}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-cyan-400 hover:text-cyan-300"
                  >
                    <span>YouTube</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-2.5 text-xs text-slate-300">
              <p className="font-semibold text-slate-200">Video giới thiệu &amp; hướng dẫn:</p>
              <div className="relative w-full aspect-video rounded-lg overflow-hidden bg-slate-950 border border-slate-800 shadow-md">
                <iframe
                  src="https://www.youtube.com/embed/Y6c1mGd-9tw"
                  title="The D25B Times Video"
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                />
              </div>
            </div>
          </div>
        </aside>
      </section>
    </div>
  );
}
