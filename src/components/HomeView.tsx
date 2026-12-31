import { lazy, Suspense, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, Clock, ExternalLink, X } from 'lucide-react';
import {
  CONTACTS,
  getActiveDeadlines,
  getCalendarDaysRemaining,
  HandbookTab,
  IMAGES,
  NavSection,
} from '../data/d25bData';
import { EditorialImage } from './EditorialImage';
import {
  SpringBlossomAccent,
  SpringBlossomBranchCorner,
  SpringFireworksBackdrop,
  SpringPeachBranchLeft,
} from './SpringTetDecor';
import { MAI_TREE_BRANCH_SLOTS } from '../data/templeData';
import type { PreferredScheduleClass } from '../services/memberService';
import type { MaiPrayerEnvelope } from '../services/templeSyncService';
import { HomeMaiTreeArt, HomePagodaArt } from './HomeTempleArtwork';

const MAI_TREE_UPDATED_EVENT = 'd25b-mai-tree-updated';
const MAI_PRAYERS_STORAGE_KEY = 'd25b_mai_tree_prayers_v1';

function readLocalMaiTreePrayers(): MaiPrayerEnvelope[] {
  try {
    const raw = localStorage.getItem(MAI_PRAYERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, 24);
  } catch {
    return [];
  }
}

const TodayScheduleCard = lazy(() =>
  import('./TodayScheduleCard').then((m) => ({ default: m.TodayScheduleCard }))
);
const GiftLetterBox = lazy(() =>
  import('./GiftLetterBox').then((m) => ({ default: m.GiftLetterBox }))
);

interface HomeViewProps {
  priorityStage?: 1 | 2 | 3;
  onNavigate: (section: NavSection, options?: { courseId?: string; handbookTab?: HandbookTab }) => void;
  completedDeadlines: string[];
  preferredClass?: PreferredScheduleClass;
  onChangePreferredClass?: (cls: PreferredScheduleClass) => void;
}

function formatPrayerTimestamp(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return 'Đầu Xuân';
    return d.toLocaleString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
    });
  } catch {
    return 'Đầu Xuân';
  }
}

export function HomeView({
  priorityStage = 2,
  onNavigate,
  completedDeadlines,
}: HomeViewProps) {
  const now = new Date();
  const activeDeadlines = getActiveDeadlines(now);
  const activeDoneCount = activeDeadlines.filter((d) =>
    completedDeadlines.includes(d.id)
  ).length;

  const [maiPrayers, setMaiPrayers] = useState<MaiPrayerEnvelope[]>(() =>
    readLocalMaiTreePrayers()
  );
  const [selectedEnvelope, setSelectedEnvelope] = useState<MaiPrayerEnvelope | null>(null);

  useEffect(() => {
    const onUpdated = () => {
      setMaiPrayers(readLocalMaiTreePrayers());
    };
    window.addEventListener(MAI_TREE_UPDATED_EVENT, onUpdated);
    window.addEventListener('storage', onUpdated);
    return () => {
      window.removeEventListener(MAI_TREE_UPDATED_EVENT, onUpdated);
      window.removeEventListener('storage', onUpdated);
    };
  }, []);

  useEffect(() => {
    if (priorityStage < 2) return;
    let active = true;
    let unsubscribeRemote: (() => void) | null = null;

    void import('../services/templeSyncService').then(
      ({ fetchMaiTreePrayers, subscribeMaiTreePrayers }) => {
        if (!active) return;
        void fetchMaiTreePrayers().then((list) => {
          if (active) setMaiPrayers(list);
        });
        unsubscribeRemote = subscribeMaiTreePrayers((list) => {
          if (active) setMaiPrayers(list);
        });
      }
    );

    return () => {
      active = false;
      unsubscribeRemote?.();
    };
  }, [priorityStage]);

  const visibleEnvelopes = maiPrayers.slice(0, MAI_TREE_BRANCH_SLOTS.length);

  return (
    <div className="pb-16">
      {/* Vibrant Spring & Tet Festival Masthead */}
      <section className="relative overflow-hidden border-b border-amber-400/45 bg-gradient-to-br from-[#4A0B1B] via-[#1C0B16] to-[#2F1A08] shadow-[inset_0_-18px_40px_-24px_rgba(251,191,36,0.35)]">
        <SpringFireworksBackdrop />
        <SpringPeachBranchLeft className="pointer-events-none hidden sm:block absolute -top-1 left-0 w-44 md:w-52 opacity-95" />
        <SpringBlossomBranchCorner className="pointer-events-none hidden sm:block absolute -top-1 right-0 w-52 md:w-64 opacity-95" />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 sm:pt-18 md:pt-20 pb-8 sm:pb-11">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
            <div>
              <div className="inline-flex items-center gap-2 text-xs uppercase tracking-widest text-amber-300 font-semibold">
                <SpringBlossomAccent className="w-5 h-4 shrink-0" />
                <span>Trường Dược - Đại học Y Dược TP.Hồ Chí Minh - D25B</span>
              </div>
              <h1 className="mt-2 font-heading text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-slate-50 drop-shadow-[0_4px_16px_rgba(0,0,0,0.45)]">
                The D25B Times
              </h1>
              <p className="mt-2 text-xs sm:text-sm text-amber-200 font-medium">
                Khai Xuân Đinh Mùi rực rỡ — Chúc tập thể D25B năm mới bình an, học tập bứt phá &amp; vạn sự như ý
              </p>
            </div>
            <div className="flex items-end justify-between md:justify-end gap-4 sm:gap-5 shrink-0">
              <div className="text-xs sm:text-sm text-slate-200 md:text-right space-y-1">
                <p className="font-medium text-slate-50">41–43 Đinh Tiên Hoàng, P. Sài Gòn, TP.HCM</p>
                <p className="font-mono tabular-nums text-xs leading-relaxed text-slate-300">
                  <span className="block">Cổng thông tin học tập &amp; Sinh hoạt lớp</span>
                  <span className="block text-amber-300 font-semibold">Năm học 2025-2030 · Khai Xuân 2027</span>
                </p>
              </div>
              {priorityStage >= 2 ? (
                <div className="flex items-end gap-2 sm:gap-3 shrink-0">
                  <Suspense fallback={<div className="w-16 h-12 shrink-0" />}>
                    <GiftLetterBox onNavigate={(section) => onNavigate(section)} />
                  </Suspense>
                </div>
              ) : (
                <div className="w-16 h-12 shrink-0" />
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Dải thông báo tràn viền 1 hàng: Lịch cập nhật mỗi ngày lúc 21:00 */}
      <section className="w-full border-y border-amber-400/45 bg-gradient-to-r from-[#540B1B] via-[#3B170A] to-[#540B1B] shadow-[0_6px_26px_-8px_rgba(245,158,11,0.38)]">
        <div className="w-full px-4 sm:px-6 lg:px-8 py-2.5 flex flex-nowrap items-center justify-between gap-3 text-xs sm:text-[13px] whitespace-nowrap">
          <div className="flex flex-nowrap items-center gap-2 min-w-0 flex-1 overflow-hidden">
            <span className="relative flex h-2 w-2 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-300 opacity-85" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-400" />
            </span>
            <span className="font-semibold text-amber-300 inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap">
              <Clock className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span>Thời gian cập nhật:</span>
            </span>
            <span className="text-amber-50 whitespace-nowrap truncate min-w-0">
              Cập nhật định kỳ mỗi ngày lúc <strong className="text-amber-200 font-semibold font-mono">21:00</strong> — dữ liệu học tập, deadline học phần và thông báo mới từ Ban cán sự.
            </span>
          </div>
          <div className="shrink-0 flex items-center text-[11px] font-mono text-amber-200 whitespace-nowrap">
            <span className="px-2 py-0.5 rounded bg-rose-600/35 border border-amber-400/50 whitespace-nowrap">
              21:00 hàng ngày
            </span>
          </div>
        </div>
      </section>

      {/* Tier 1: Full-width All-Classes Daily Schedule */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10 sm:mt-12">
        {priorityStage >= 2 ? (
          <Suspense
            fallback={
              <div className="rounded-xl border border-amber-500/20 bg-[#0E1522] p-6 min-h-[210px] flex items-center justify-center text-xs font-mono text-slate-400">
                Đang nạp lịch học hôm nay...
              </div>
            }
          >
            <TodayScheduleCard onNavigate={(section) => onNavigate(section)} />
          </Suspense>
        ) : (
          <div className="rounded-xl border border-amber-500/20 bg-[#0E1522] p-6 min-h-[210px] flex items-center justify-center text-xs font-mono text-slate-500">
            Đang chuẩn bị lịch học...
          </div>
        )}
      </section>

      {/* Tier 2: Priority Deadlines */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-amber-400/35">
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
          <div className="mt-6 bg-gradient-to-r from-[#170D17] to-[#0E1522] border border-amber-400/30 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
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
                  className="bg-gradient-to-b from-[#170D17] to-[#0D1320] border border-amber-400/30 hover:border-amber-300/75 rounded-xl p-6 flex flex-col justify-between transition-colors shadow-[0_12px_30px_-18px_rgba(225,29,72,0.4)]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                      <span className="font-medium text-rose-300">{dl.category}</span>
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

      {/* Campus Showcase Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12">
        <EditorialImage
          src={IMAGES.campus}
          alt="Khuôn viên Trường Dược – Đại học Y Dược TP. Hồ Chí Minh tại 41-43 Đinh Tiên Hoàng"
          figureNumber="Ảnh 01."
          caption="Khuôn viên Trường Dược – ĐHYD TP.HCM tại 41–43 Đinh Tiên Hoàng (tiền thân Dược Khoa Đại Học Đường từ tháng 4/1964)."
          className="w-full"
          imgClassName="w-full h-[220px] sm:h-[300px] lg:h-[340px] object-cover"
        />
      </section>

      {/* Online Temple Sanctuary & Spring Mai Tree Prayer Envelopes Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12">
        <div className="relative overflow-hidden rounded-2xl border border-amber-400/45 bg-gradient-to-br from-[#340A12] via-[#170910] to-[#271507] p-6 sm:p-8 shadow-[0_20px_52px_-20px_rgba(245,158,11,0.42)]">
          {/* Subtle Festive Headline Row */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-5 border-b border-amber-400/25">
            <div>
              <p className="text-xs uppercase tracking-widest text-amber-300 font-semibold">
                An Lạc Tự · Chùa Ảo &amp; Cây Mai Hái Lộc Đầu Xuân
              </p>
              <h2 className="mt-1 font-heading text-2xl sm:text-3xl font-bold text-slate-50">
                Đi chùa online &amp; Treo bao lì xì cầu nguyện
              </h2>
            </div>
            <p className="text-xs font-mono tabular-nums text-amber-200/90 shrink-0">
              {visibleEnvelopes.length > 0
                ? `${visibleEnvelopes.length} phong bao lì xì cầu nguyện đang treo`
                : 'Chưa có bao lì xì cầu nguyện'}
            </p>
          </div>

          {/* Harmonized Unified Courtyard Scene: Left = Swaying Mai Tree | Right = Tall Majestic 5-Tier Pagoda */}
          <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-end">
            {/* LEFT: Blooming Mai Tree with clickable Hanging Red Envelopes */}
            <div className="lg:col-span-5 flex flex-col items-center">
              <HomeMaiTreeArt
                envelopes={visibleEnvelopes}
                onSelectEnvelope={setSelectedEnvelope}
              />

              <div className="mt-3 text-center max-w-md">
                <p className="text-sm font-semibold text-amber-200">
                  Cây Mai Hái Lộc Đầu Năm
                </p>
              </div>
            </div>

            {/* RIGHT: Larger Prominent 5-Tier An Lạc Tự Pagoda + Entry CTA */}
            <div className="lg:col-span-7 flex flex-col items-center">
              <HomePagodaArt />

              <div className="mt-4 flex justify-center">
                <button
                  type="button"
                  onClick={() => onNavigate('temple')}
                  className="inline-flex items-center justify-center gap-2 px-7 py-3 rounded-lg bg-gradient-to-r from-rose-600 via-amber-500 to-amber-400 text-slate-950 font-bold text-sm hover:brightness-110 transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-lg"
                >
                  <span>Vào An Lạc Tự</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Tier 3: Recruitment & Contact */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12">
        <aside className="bg-gradient-to-br from-[#2B0C18] via-[#121625] to-[#261909] border border-amber-400/40 rounded-xl p-6 sm:p-8 shadow-[0_16px_40px_-22px_rgba(251,191,36,0.35)]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-1.5 text-xs uppercase tracking-widest text-amber-300 font-semibold">
                <SpringBlossomAccent className="w-4 h-3.5 shrink-0" />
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
                  loading="lazy"
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                />
              </div>
            </div>
          </div>
        </aside>
      </section>

      {/* Hanging Lì Xì Prayer Viewer Modal (Rendered via Portal above sticky layers) */}
      {selectedEnvelope &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="lixi-prayer-title"
            onClick={() => setSelectedEnvelope(null)}
          >
            <div
              className="relative w-full max-w-md rounded-2xl border-2 border-amber-400/75 bg-gradient-to-b from-[#5E0D17] via-[#2C080E] to-[#140A12] p-6 shadow-[0_24px_60px_rgba(0,0,0,0.85)] gift-modal-enter"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setSelectedEnvelope(null)}
                aria-label="Đóng"
                className="absolute right-4 top-4 p-1.5 rounded-lg text-amber-200/80 hover:text-amber-100 hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <p className="text-xs uppercase tracking-widest text-amber-300 font-semibold">
                Lộc Cầu Nguyện Đầu Xuân · Bao Lì Xì D25B
              </p>
              <h3
                id="lixi-prayer-title"
                className="mt-1.5 font-heading text-xl font-bold text-slate-50"
              >
                Lời nguyện của {selectedEnvelope.author}
              </h3>

              <div className="mt-4 rounded-xl border border-amber-400/45 bg-[#1B080C]/90 p-4 space-y-2.5">
                <p className="text-base text-amber-50 leading-relaxed italic">
                  &ldquo;{selectedEnvelope.wish}&rdquo;
                </p>
                <p className="text-xs text-amber-300 font-mono tabular-nums pt-2 border-t border-amber-400/20">
                  Thành viên: {selectedEnvelope.author} · {formatPrayerTimestamp(selectedEnvelope.createdAt)}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedEnvelope(null)}
                  className="px-4 py-2 rounded-lg border border-amber-400/35 text-xs font-semibold text-amber-200 hover:bg-white/5 transition-colors cursor-pointer"
                >
                  Đóng
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedEnvelope(null);
                    onNavigate('temple');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-gradient-to-r from-rose-600 via-amber-500 to-amber-400 text-slate-950 text-xs font-bold hover:brightness-110 transition-all whitespace-nowrap shrink-0 cursor-pointer shadow"
                >
                  <span>Vào An Lạc Tự gửi lời nguyện</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
