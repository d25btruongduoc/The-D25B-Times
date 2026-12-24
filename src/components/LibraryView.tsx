import { lazy, Suspense, useRef, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  FileCheck2,
  Mail,
  MessageSquareQuote,
  Puzzle,
  Search,
  Sparkles,
  Wrench,
  X,
  ZoomIn,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  CONTACTS,
  EXTERNAL_STUDY_TOOLS,
  LIBRARY_RESOURCES,
} from '../data/d25bData';
import { resolveAssetUrl } from '../utils/previewUtils';
import { HoverPreviewCard } from './HoverMiniPreview';
import { LinearRegressionTool } from './LinearRegressionTool';
import { getPtknToolUrl, PdfReportToolModal } from './PdfReportToolModal';

const InteractivePdfModal = lazy(() =>
  import('./InteractivePdfModal').then((m) => ({ default: m.InteractivePdfModal }))
);

type LibrarySectionTab = 'utilities' | 'books' | 'sharing';
type PdfReportMon = 'THHPT1' | 'THHPT2' | 'THKN';

const PDF_MON_OPTIONS: { id: PdfReportMon; label: string; courseTitle: string }[] = [
  { id: 'THHPT2', label: 'THHPT2', courseTitle: 'Thực Hành - Hoá Phân Tích 2 (THHPT2)' },
  { id: 'THHPT1', label: 'THHPT1', courseTitle: 'Thực Hành - Hoá Phân Tích 1 (THHPT1)' },
  { id: 'THKN', label: 'THKN', courseTitle: 'Thực Hành - Kiểm Nghiệm (THKN)' },
];

interface LibraryViewProps {
  user?: User | null;
  autoDriveBackup?: boolean;
  onOpenMemberModal?: () => void;
}

export function LibraryView({
  user = null,
  autoDriveBackup = false,
  onOpenMemberModal,
}: LibraryViewProps = {}) {
  const [activeTab, setActiveTab] = useState<LibrarySectionTab | null>(null);
  const [isPdfCardExpanded, setIsPdfCardExpanded] = useState(false);
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);
  const [isMyLoftExpanded, setIsMyLoftExpanded] = useState(true);
  const [zoomedImage, setZoomedImage] = useState<{
    src: string;
    title: string;
    subtitle: string;
  } | null>(null);
  const [activeReaderBookId, setActiveReaderBookId] = useState<string | null>(null);
  const [pdfMon, setPdfMon] = useState<PdfReportMon>('THHPT2');
  const contentAnchorRef = useRef<HTMLDivElement | null>(null);

  const showUtilities = activeTab === 'utilities';
  const showBooks = activeTab === 'books';
  const showSharing = activeTab === 'sharing';

  const activeMonMeta =
    PDF_MON_OPTIONS.find((item) => item.id === pdfMon) ?? PDF_MON_OPTIONS[0];

  const handleSelectSection = (tab: LibrarySectionTab) => {
    setActiveTab(tab);
    window.setTimeout(() => {
      contentAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const navCards: {
    id: LibrarySectionTab;
    title: string;
    subtitle: string;
    badge: string;
    icon: typeof Wrench;
    accentCard: string;
    accentActive: string;
    accentIcon: string;
    accentBadge: string;
    accentAction: string;
  }[] = [
    {
      id: 'utilities',
      title: 'Tiện ích',
      subtitle:
        'Vẽ đồ thị đường chuẩn (2 mẫu Excel/PDF), Tạo file PDF bài báo cáo TT HPT & KN và Tiện ích mở rộng MyLOFT (Thư viện ĐHYD).',
      badge: '3 công cụ / tiện ích',
      icon: Wrench,
      accentCard: 'border-emerald-500/35 hover:border-emerald-400/80',
      accentActive:
        'border-emerald-400 ring-2 ring-emerald-400/45 bg-gradient-to-br from-emerald-950/60 via-[#0E1826] to-[#08101C]',
      accentIcon: 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300',
      accentBadge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
      accentAction: 'text-emerald-300',
    },
    {
      id: 'books',
      title: 'Đầu sách & EBook',
      subtitle:
        'Kho đầu sách uy tín, tài liệu điện tử chuyên ngành Dược dưới định hướng Thư viện ĐHYD.',
      badge: `${LIBRARY_RESOURCES.length} đầu sách`,
      icon: BookOpen,
      accentCard: 'border-cyan-500/35 hover:border-cyan-400/80',
      accentActive:
        'border-cyan-400 ring-2 ring-cyan-400/45 bg-gradient-to-br from-cyan-950/55 via-[#0E1826] to-[#08101C]',
      accentIcon: 'bg-cyan-500/15 border-cyan-400/40 text-cyan-300',
      accentBadge: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35',
      accentAction: 'text-cyan-300',
    },
    {
      id: 'sharing',
      title: 'Góc chia sẻ',
      subtitle:
        'Nền tảng mô phỏng, video học thuật quốc tế và góc suy ngẫm Y – Dược.',
      badge: `${EXTERNAL_STUDY_TOOLS.length} nguồn chia sẻ`,
      icon: MessageSquareQuote,
      accentCard: 'border-amber-500/35 hover:border-amber-400/80',
      accentActive:
        'border-amber-400 ring-2 ring-amber-400/45 bg-gradient-to-br from-amber-950/45 via-[#0E1826] to-[#08101C]',
      accentIcon: 'bg-amber-500/15 border-amber-400/40 text-amber-300',
      accentBadge: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
      accentAction: 'text-amber-300',
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      {/* Header */}
      <section className="space-y-8 pb-8 border-b border-slate-800">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-3xl">
            <p className="text-xs uppercase tracking-widest text-cyan-400 font-semibold">
              Thư viện D25B – ĐHYD TP.HCM
            </p>
            <h1 className="mt-2 font-heading text-3xl sm:text-4xl font-bold text-slate-50">
              Kho đầu sách chính thống, Tiện ích &amp; Góc chia sẻ học thuật
            </h1>
            <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed">
              Chào mừng quý độc giả đến với Thư viện D25B – ĐHYD TP.HCM. Bấm chọn một trong ba mục lớn bên dưới để mở nội dung bạn cần xem.
            </p>
          </div>

          <div className="bg-[#0E1525] border border-slate-800 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4 shrink-0">
            <div className="text-xs text-slate-400">
              <p className="font-medium text-slate-100">Đóng góp đầu sách cho Thư viện D25B:</p>
              <p className="font-mono text-cyan-400 mt-0.5">{CONTACTS.libraryEmail}</p>
            </div>
            <a
              href={`mailto:${CONTACTS.libraryEmail}?subject=Dong%20gop%20tai%20lieu%20Thu%20vien%20D25B`}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg whitespace-nowrap shrink-0"
            >
              <Mail className="w-4 h-4" />
              <span>Quyên góp tài liệu</span>
            </a>
          </div>
        </div>

        {/* 3 Large Prominent Section Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {navCards.map((card) => {
            const Icon = card.icon;
            const isSelected = activeTab === card.id;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => handleSelectSection(card.id)}
                aria-pressed={isSelected}
                className={`group rounded-2xl border p-6 sm:p-7 min-h-[192px] text-left flex flex-col justify-between gap-5 transition-all cursor-pointer shadow-lg ${
                  isSelected
                    ? card.accentActive
                    : `bg-[#0B1220] hover:bg-[#0F192D] ${card.accentCard}`
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <span
                      className={`w-12 h-12 rounded-xl border flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${card.accentIcon}`}
                    >
                      <Icon className="w-6 h-6" />
                    </span>
                    <span
                      className={`px-2.5 py-1 rounded-md border text-[11px] font-mono font-semibold whitespace-nowrap ${card.accentBadge}`}
                    >
                      {card.badge}
                    </span>
                  </div>

                  <div>
                    <h2 className="font-heading text-xl sm:text-2xl font-bold text-slate-50">
                      {card.title}
                    </h2>
                    <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">
                      {card.subtitle}
                    </p>
                  </div>
                </div>

                <div
                  className={`flex items-center gap-1.5 text-sm font-semibold ${card.accentAction}`}
                >
                  <span>{isSelected ? 'Đang xem mục này' : 'Mở mục'}</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <div ref={contentAnchorRef} className="scroll-mt-24" />

      {/* Major Section: Tiện ích */}
      {showUtilities && (
        <section id="library-utilities" className="space-y-4 scroll-mt-24">
          <div className="pb-4 border-b border-slate-800 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs uppercase tracking-widest text-emerald-400 font-semibold flex items-center gap-1.5">
                <Wrench className="w-3.5 h-3.5" />
                <span>Công cụ học tập &amp; Thực tập</span>
              </p>
              <h2 className="mt-1 font-heading text-2xl sm:text-3xl font-bold text-slate-50">
                Tiện ích
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-400 max-w-md">
              Bấm vào từng mục bên dưới để mở đầy đủ công cụ xử lý số liệu hoặc tạo file PDF báo cáo thực tập.
            </p>
          </div>

          <div className="space-y-4">
            {/* Utility 1: Linear Regression (collapsed by default) */}
            <LinearRegressionTool defaultExpanded={false} />

            {/* Utility 2: PDF Report Builder (collapsed by default) */}
            <div className="rounded-2xl border border-slate-800 hover:border-cyan-500/40 bg-[#0B1220] overflow-hidden shadow-xl transition-colors">
              <button
                type="button"
                onClick={() => setIsPdfCardExpanded((prev) => !prev)}
                aria-expanded={isPdfCardExpanded}
                className={`w-full px-4 sm:px-6 py-4 bg-[#070B14] hover:bg-[#0A1120] flex flex-wrap items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                  isPdfCardExpanded ? 'border-b border-slate-800' : ''
                }`}
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <span className="flex items-center justify-center w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/35 text-cyan-300 shrink-0">
                    <FileCheck2 className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-heading text-base sm:text-lg font-bold text-slate-50">
                        Tạo file PDF bài báo cáo TT HPT &amp; KN
                      </h3>
                      <span className="px-2 py-0.5 text-[10px] font-mono font-semibold uppercase tracking-wider rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/35 shrink-0">
                        THHPT1 / 2 / KN
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-400">
                      <span className="italic font-semibold text-amber-300">
                        Powered by DaraNox - The D25B Times
                      </span>{' '}
                      · Tự động scan ảnh, ghép PDF có sẵn và đặt tên file chuẩn nộp bài.
                    </p>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0E1525] border border-slate-700 text-xs font-semibold text-cyan-300 shrink-0">
                  <span>{isPdfCardExpanded ? 'Thu gọn' : 'Mở công cụ'}</span>
                  {isPdfCardExpanded ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </span>
              </button>

              {isPdfCardExpanded && (
                <div className="p-4 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                  <div className="space-y-3 min-w-0">
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-2xl">
                      Chọn học phần mặc định để mở công cụ Tạo file PDF bài báo cáo (hỗ trợ tự động scan khi chọn ảnh có sẵn, đính kèm/ghép file PDF, cắt gọn, chèn chữ và đặt tên file chuẩn <span className="font-mono text-cyan-300">{'{Môn}_{Lớp}_{Mã bài}_N{Nhóm}_{STT}_{MSSV}_{Họ tên}.pdf'}</span>).
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono text-slate-400 mr-1">Chọn môn:</span>
                      {PDF_MON_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setPdfMon(opt.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold border transition-colors cursor-pointer ${
                            pdfMon === opt.id
                              ? 'bg-cyan-400 text-slate-950 border-cyan-300'
                              : 'bg-[#070B14] text-slate-300 border-slate-700 hover:border-cyan-400/50'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row lg:flex-col items-stretch gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setIsPdfModalOpen(true)}
                      className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-bold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <FileCheck2 className="w-4 h-4" />
                      <span>Mở công cụ Tạo PDF (Cửa sổ nổi)</span>
                    </button>
                    <a
                      href={getPtknToolUrl(pdfMon)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-mono font-medium text-cyan-200 hover:text-white bg-[#070B14] hover:bg-[#131C31] border border-cyan-500/35 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <span>Mở toàn màn hình (tab mới)</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              )}
            </div>

            {/* Utility 3: MyLOFT Chrome Extension */}
            <div className="rounded-2xl border border-slate-800 hover:border-cyan-500/40 bg-[#0B1220] overflow-hidden shadow-xl transition-colors">
              <button
                type="button"
                onClick={() => setIsMyLoftExpanded((prev) => !prev)}
                aria-expanded={isMyLoftExpanded}
                className={`w-full px-4 sm:px-6 py-4 bg-[#070B14] hover:bg-[#0A1120] flex flex-wrap items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                  isMyLoftExpanded ? 'border-b border-slate-800' : ''
                }`}
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <span className="flex items-center justify-center w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/35 text-cyan-300 shrink-0">
                    <Puzzle className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-heading text-base sm:text-lg font-bold text-slate-50">
                        Tiện ích mở rộng MyLOFT (MyLOFT Extension – Thư viện ĐHYD TP.HCM)
                      </h3>
                      <span className="px-2 py-0.5 text-[10px] font-mono font-semibold uppercase tracking-wider rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/35 shrink-0">
                        Chrome Web Store
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-400">
                      Nhận diện nguồn tài nguyên điện tử (eResources) uy tín trên Google Search &amp; Lưu bài báo khoa học vào MyLOFT WebApp.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href="https://chromewebstore.google.com/detail/myloft/hljakogpibfgelmoegmajaeefcnefngd?hl=vi&utm_source=ext_sidebar"
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-xs transition-colors whitespace-nowrap shadow-sm"
                  >
                    <span>Cài đặt tiện ích</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0E1525] border border-slate-700 text-xs font-semibold text-cyan-300 shrink-0">
                    <span>{isMyLoftExpanded ? 'Thu gọn' : 'Xem chi tiết'}</span>
                    {isMyLoftExpanded ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </span>
                </div>
              </button>

              {isMyLoftExpanded && (
                <div className="p-4 sm:p-6 space-y-6">
                  {/* Summary & Feature list */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                    <div className="lg:col-span-7 space-y-4">
                      <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                        <strong className="text-cyan-300">MyLOFT Extension</strong> là tiện ích mở rộng chính thức cho trình duyệt do Thư viện ĐHYD TP.HCM hướng dẫn sinh viên và giảng viên cài đặt nhằm truy cập các cơ sở dữ liệu chuyên ngành y dược (ScienceDirect, Scopus, PubMed, UpToDate, Springer, Wiley...) mọi lúc mọi nơi.
                      </p>

                      <div className="space-y-2.5 text-xs sm:text-sm">
                        <div className="flex items-start gap-3 p-3 rounded-xl bg-[#070B14] border border-slate-800/90">
                          <span className="p-1 rounded bg-cyan-400/10 text-cyan-400 shrink-0 mt-0.5">
                            <Sparkles className="w-3.5 h-3.5" />
                          </span>
                          <div className="space-y-1">
                            <strong className="text-slate-100 block">
                              1. Nhận diện tài nguyên điện tử (eResources) đáng tin cậy trên Google Search
                            </strong>
                            <p className="text-slate-300 leading-relaxed text-xs">
                              Khi tìm kiếm trên Google, biểu tượng <strong>logo MyLOFT</strong> sẽ xuất hiện cạnh các bài báo thuộc cơ sở dữ liệu Thư viện có mua bản quyền hoặc tài liệu Truy cập Mở (OA), giúp bạn lập tức phân biệt nguồn khoa học chính thống.
                            </p>
                          </div>
                        </div>

                        <div className="flex items-start gap-3 p-3 rounded-xl bg-[#070B14] border border-slate-800/90">
                          <span className="p-1 rounded bg-emerald-400/10 text-emerald-400 shrink-0 mt-0.5">
                            <Bookmark className="w-3.5 h-3.5" />
                          </span>
                          <div className="space-y-1">
                            <strong className="text-slate-100 block">
                              2. Lưu bài báo trực tiếp vào Ứng dụng web MyLOFT (MyLOFT WebApp)
                            </strong>
                            <p className="text-slate-300 leading-relaxed text-xs">
                              Khi thấy bài báo hay, chỉ cần bấm vào tiện ích để chọn <strong>Bộ sưu tập (Collection)</strong> và gắn <strong>Thẻ (Tags)</strong>. Nếu chưa chọn thư mục, bài báo tự động lưu vào bộ sưu tập mặc định để đồng bộ sang điện thoại và máy tính.
                            </p>
                          </div>
                        </div>

                        <div className="flex items-start gap-3 p-3 rounded-xl bg-[#070B14] border border-slate-800/90">
                          <span className="p-1 rounded bg-amber-400/10 text-amber-400 shrink-0 mt-0.5">
                            <Search className="w-3.5 h-3.5" />
                          </span>
                          <div className="space-y-1">
                            <strong className="text-slate-100 block">
                              3. Tìm kiếm tập trung &amp; Tra cứu mục Đã lưu gần đây (Recently Saved)
                            </strong>
                            <p className="text-slate-300 leading-relaxed text-xs">
                              Quản lý các bài báo khoa học đã lưu tại mục &ldquo;Bộ sưu tập&rdquo; hoặc &ldquo;Đã lưu gần đây&rdquo; trên Trang chủ MyLOFT, hoặc sử dụng công cụ <strong>Tìm kiếm MyLOFT (MyLOFT Search)</strong> để truy hồi tài liệu nhanh chóng.
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs leading-relaxed">
                        <p>
                          <strong className="font-semibold text-amber-300">Lưu ý quan trọng từ Thư viện ĐHYD:</strong>{' '}
                          Việc logo MyLOFT xuất hiện khi tìm kiếm trên Google chỉ ra rằng tài liệu đó có trong các CSDL, tạp chí được Thư viện chỉ mục trong MyLOFT,{' '}
                          <span className="font-semibold underline">có thể có hoặc không có file fulltext</span>, tùy vào phạm vi quyền truy cập Nhà trường đã mua bản quyền hoặc chính sách truy cập mở / miễn phí của nhà xuất bản.
                        </p>
                      </div>
                    </div>

                    {/* Right column: Action card */}
                    <div className="lg:col-span-5 space-y-4 bg-[#070B14] border border-slate-800 rounded-xl p-4 sm:p-5">
                      <div className="space-y-1">
                        <p className="text-[11px] font-mono uppercase tracking-widest text-cyan-400">
                          Thư viện ĐHYD TP.HCM
                        </p>
                        <h4 className="font-heading text-base font-bold text-slate-100">
                          Cài đặt tiện ích mở rộng
                        </h4>
                        <p className="text-xs text-slate-400 leading-relaxed">
                          Tương thích với Google Chrome, Microsoft Edge, Cốc Cốc, Brave và các trình duyệt Chromium trên máy tính.
                        </p>
                      </div>

                      <div className="space-y-2.5 pt-1">
                        <a
                          href="https://chromewebstore.google.com/detail/myloft/hljakogpibfgelmoegmajaeefcnefngd?hl=vi&utm_source=ext_sidebar"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-xl transition-colors whitespace-nowrap shadow-md shadow-cyan-950/40 cursor-pointer"
                        >
                          <ExternalLink className="w-4 h-4" />
                          <span>Mở trên Chrome Web Store</span>
                        </a>

                        <a
                          href="https://app.myloft.xyz"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-mono font-medium text-cyan-200 hover:text-white bg-[#0E1525] hover:bg-[#131C31] border border-cyan-500/35 rounded-xl transition-colors whitespace-nowrap"
                        >
                          <span>Đăng nhập MyLOFT WebApp ĐHYD</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>

                      <div className="pt-3 border-t border-slate-800 text-[11px] text-slate-400 space-y-1 font-mono">
                        <p>ID tiện ích: <span className="text-slate-300 select-all">hljakogpibfgelmoegmajaeefcnefngd</span></p>
                        <p>Phát triển bởi: <span className="text-slate-300">Eclat Engineering Pvt Ltd</span></p>
                        <p>Đơn vị triển khai: <span className="text-slate-300">Thư viện Đại học Y Dược TP.HCM</span></p>
                      </div>
                    </div>
                  </div>

                  {/* 2 Slide Illustration Cards */}
                  <div className="pt-4 border-t border-slate-800 space-y-3">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div>
                        <h4 className="font-heading text-sm sm:text-base font-bold text-slate-100">
                          Hình ảnh minh họa tính năng (Slide chính thức Thư viện ĐHYD)
                        </h4>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Nhấn vào hình để phóng to xem chi tiết các bước lưu bài báo và nhận diện logo trên Google.
                        </p>
                      </div>
                      <span className="text-xs font-mono text-cyan-400">2 slide hướng dẫn</span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {[
                        {
                          rawPath:
                            '/assets/aistudio/1798041450474_4767536621047429142_g1579349219823496405_574aacda588c9cb68ba4818169f88da7_7180b811.jpg',
                          title: 'MyLOFT Extension: Tiện ích mở rộng',
                          subtitle:
                            'Lưu các bài báo trực tiếp vào MyLOFT WebApp, phân loại theo bộ sưu tập và gắn thẻ nhanh.',
                          alt: 'MyLOFT Extension: Tiện ích mở rộng - Lưu bài báo vào MyLOFT WebApp',
                          zoomLabel: 'Phóng to slide 1',
                          cardTitle: 'Slide 1: Lưu bài báo & Quản lý bộ sưu tập trên WebApp',
                          cardDesc:
                            'Lưu bài báo trực tiếp, chọn bộ sưu tập (Collection), gắn thẻ (Tags) và tra cứu nhanh qua MyLOFT Search.',
                        },
                        {
                          rawPath:
                            '/assets/aistudio/1798041450508_4767536621047429142_g1579349219823496405_9a90128a97e38c8ba225bda354e112ea_de536af9.jpg',
                          title: 'MyLOFT Extension: Tính năng độc đáo',
                          subtitle:
                            'Nhận diện tài nguyên điện tử (eResources) uy tín với logo MyLOFT hiển thị trực tiếp trên kết quả tìm kiếm Google.',
                          alt: 'MyLOFT Extension: Tính năng độc đáo - Nhận diện tài nguyên điện tử trên Google',
                          zoomLabel: 'Phóng to slide 2',
                          cardTitle: 'Slide 2: Nhận diện nguồn tin cậy trên Google Search',
                          cardDesc:
                            'Hiển thị biểu tượng MyLOFT bên cạnh các bài báo thuộc cơ sở dữ liệu có bản quyền hoặc Truy cập Mở (OA).',
                        },
                      ].map((slide) => {
                        const resolvedSrc = resolveAssetUrl(slide.rawPath);
                        const altSrc = resolvedSrc.startsWith('./')
                          ? slide.rawPath
                          : `.${slide.rawPath}`;
                        return (
                          <div
                            key={slide.rawPath}
                            onClick={() =>
                              setZoomedImage({
                                src: resolvedSrc,
                                title: slide.title,
                                subtitle: slide.subtitle,
                              })
                            }
                            className="group relative bg-[#070B14] border border-slate-800 hover:border-cyan-400/60 rounded-xl overflow-hidden cursor-pointer transition-all shadow-md hover:shadow-cyan-950/20"
                          >
                            <div className="aspect-[4/3] bg-slate-950 overflow-hidden relative">
                              <img
                                src={resolvedSrc}
                                alt={slide.alt}
                                className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-[1.02]"
                                loading="eager"
                                decoding="sync"
                                fetchPriority="high"
                                onError={(e) => {
                                  const img = e.currentTarget;
                                  if (!img.dataset.fallbackTried) {
                                    img.dataset.fallbackTried = '1';
                                    img.src = altSrc;
                                  }
                                }}
                              />
                              <div className="absolute inset-0 bg-slate-950/0 group-hover:bg-slate-950/30 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#070B14]/90 text-cyan-300 border border-cyan-500/40 text-xs font-medium shadow-lg backdrop-blur-sm">
                                  <ZoomIn className="w-3.5 h-3.5" />
                                  <span>{slide.zoomLabel}</span>
                                </span>
                              </div>
                            </div>
                            <div className="p-3.5 border-t border-slate-800 bg-[#0B1220]/70">
                              <p className="text-xs font-semibold text-slate-100 group-hover:text-cyan-300 transition-colors">
                                {slide.cardTitle}
                              </p>
                              <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">
                                {slide.cardDesc}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Bookshelf */}
      {showBooks && (
        <section>
          <div className="pb-4 border-b border-slate-800">
            <p className="text-xs uppercase tracking-widest text-slate-400">Tài liệu lưu hành</p>
            <h2 className="mt-1 font-heading text-2xl font-bold text-slate-50">
              Đầu sách &amp; EBook chuyên ngành
            </h2>
          </div>

          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
            {LIBRARY_RESOURCES.map((book) => (
              <article
                key={book.title}
                className="bg-[#0E1525] border border-slate-800 hover:border-cyan-500/40 rounded-xl p-6 flex flex-col justify-between transition-colors"
              >
                <div>
                  <div className="flex items-center gap-2 text-xs text-cyan-400 font-medium">
                    <BookOpen className="w-4 h-4" />
                    <span>{book.usage}</span>
                  </div>
                  <h3 className="mt-2 font-heading text-xl font-bold text-slate-50">
                    {book.title}
                  </h3>
                  <p className="mt-1 text-sm text-slate-400">{book.author}</p>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-800 flex flex-wrap items-center gap-3">
                  {(book.title.includes('English in Pharmacy') ||
                    book.title.includes('English for Pharmacy Writing') ||
                    book.title.includes('Medical Statistics')) && (
                    <button
                      type="button"
                      onClick={() =>
                        setActiveReaderBookId(
                          book.title.includes('Writing')
                            ? 'tacn-pharmacy-writing'
                            : book.title.includes('Medical Statistics')
                              ? 'lib-medical-statistics'
                              : 'tacn-english-in-pharmacy'
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-xs transition-colors cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Đọc ngay (EBook)</span>
                    </button>
                  )}
                  <HoverPreviewCard url={book.url} label={book.title}>
                    <a
                      href={book.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-cyan-400 hover:text-cyan-300"
                    >
                      <span>Đọc / Xem trên Drive</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </HoverPreviewCard>
                  {book.downloadUrl && (
                    <HoverPreviewCard url={book.downloadUrl} label={`${book.title} (PDF)`}>
                      <a
                        href={book.downloadUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-slate-300 hover:text-slate-100"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Tải PDF</span>
                      </a>
                    </HoverPreviewCard>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Góc chia sẻ - tâm sự */}
      {showSharing && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-4">
            <div className="pb-3 border-b border-slate-800">
              <p className="text-xs uppercase tracking-widest text-slate-400">
                Góc chia sẻ – Tâm sự · Trích nguồn Thầy Nguyễn Thanh Minh
              </p>
              <h2 className="mt-1 font-heading text-2xl font-bold text-slate-50">
                Nền tảng mô phỏng &amp; Video tham khảo quốc tế
              </h2>
            </div>

            <div className="divide-y divide-slate-800 bg-[#0E1525] border border-slate-800 rounded-xl">
              {EXTERNAL_STUDY_TOOLS.map((tool) => (
                <div key={tool.name} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium text-cyan-400">{tool.tag}</p>
                    <h3 className="mt-1 text-base font-bold text-slate-50">{tool.name}</h3>
                    <p className="mt-1 text-sm text-slate-300 leading-relaxed">{tool.description}</p>
                  </div>
                  <a
                    href={tool.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-cyan-300 bg-cyan-400/10 border border-cyan-500/30 hover:bg-cyan-400/20 rounded-md whitespace-nowrap shrink-0 self-start sm:self-center"
                  >
                    <span>Truy cập</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              ))}
            </div>
          </div>

          {/* Editorial Reflection Pull-Quote */}
          <aside className="lg:col-span-5 bg-[#111A2E] border border-slate-800 rounded-xl p-6 sm:p-8 space-y-4">
            <p className="text-xs uppercase tracking-widest text-cyan-400 font-semibold">
              Góc suy ngẫm Y – Dược
            </p>
            <blockquote className="py-4 border-y border-slate-700 font-sans italic text-lg text-slate-100 leading-relaxed">
              &ldquo;Quy tắc &lsquo;dùng nó hoặc mất nó&rsquo; — trí nhớ hình thành do tín hiệu mạnh hoặc lặp đi lặp lại nhiều lần. Suy nghĩ tạo nên hành động, hành động tạo nên thói quen, thói quen tạo nên tính cách, tính cách tạo nên số phận.&rdquo;
            </blockquote>
            <p className="text-sm text-slate-300 leading-relaxed">
              Khi hiểu cơ chế hoạt động của não bộ dưới góc nhìn y học, các bạn sẽ tự biết cách điều chỉnh nhịp học tập và cuộc sống lành mạnh: giữ tâm trí hướng về những điều tích cực, ôn tập lặp lại có chủ đích và đồng hành cùng nhau suốt 5 năm Trường Dược.
            </p>
            <p className="text-xs font-medium text-slate-400">
              — Trích chia sẻ từ Thầy Nguyễn Thanh Minh &amp; Lớp trưởng Nguyễn Minh Huy
            </p>
          </aside>
        </section>
      )}

      <PdfReportToolModal
        isOpen={isPdfModalOpen}
        onClose={() => setIsPdfModalOpen(false)}
        defaultMon={pdfMon}
        courseTitle={activeMonMeta.courseTitle}
      />

      {/* Lightbox Modal for enlarged slide images */}
      {zoomedImage && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 sm:p-6"
          onClick={() => setZoomedImage(null)}
        >
          <div
            className="relative max-w-4xl w-full bg-[#070B14] border border-cyan-500/40 rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 bg-[#0B1220] border-b border-slate-800 flex items-center justify-between gap-3">
              <div>
                <h4 className="font-heading text-sm sm:text-base font-bold text-slate-50">
                  {zoomedImage.title}
                </h4>
                <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">{zoomedImage.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setZoomedImage(null)}
                className="p-1.5 rounded-lg bg-[#070B14] hover:bg-[#131C31] text-slate-400 hover:text-slate-100 border border-slate-700 transition-colors cursor-pointer"
                aria-label="Đóng ảnh"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-2 sm:p-4 bg-slate-950 flex-1 overflow-auto flex items-center justify-center min-h-[300px]">
              <img
                src={zoomedImage.src}
                alt={zoomedImage.title}
                loading="eager"
                decoding="sync"
                fetchPriority="high"
                onError={(e) => {
                  const img = e.currentTarget;
                  if (!img.dataset.fallbackTried) {
                    img.dataset.fallbackTried = '1';
                    const raw = zoomedImage.src;
                    img.src = raw.startsWith('./')
                      ? raw.slice(1)
                      : raw.startsWith('/')
                        ? `.${raw}`
                        : raw;
                  }
                }}
                className="max-h-[72vh] w-auto max-w-full object-contain rounded-lg shadow-lg"
              />
            </div>

            <div className="px-5 py-3 bg-[#0B1220] border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-slate-400">
                Tài liệu giới thiệu Tiện ích mở rộng MyLOFT · Thư viện ĐHYD TP.HCM
              </span>
              <a
                href="https://chromewebstore.google.com/detail/myloft/hljakogpibfgelmoegmajaeefcnefngd?hl=vi&utm_source=ext_sidebar"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-semibold text-cyan-400 hover:text-cyan-300"
              >
                <span>Mở Chrome Web Store</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Interactive EBook Reader Modal from Library */}
      {activeReaderBookId !== null &&
        (() => {
          const readerConfig =
            activeReaderBookId === 'tacn-english-in-pharmacy'
              ? {
                  bookId: 'tacn-english-in-pharmacy',
                  title: 'English in Pharmacy – Luisa Benigni',
                  pdfUrl: '/api/drive-pdf/tacn-english-in-pharmacy',
                  downloadUrl: '/api/drive-download/tacn-english-in-pharmacy',
                  directDownloadUrl:
                    'https://drive.google.com/uc?export=download&id=1KE1UYUcMssLzTJ7YEMKB0WfK85OHCV94',
                  drivePreviewUrl:
                    'https://drive.google.com/file/d/1KE1UYUcMssLzTJ7YEMKB0WfK85OHCV94/preview',
                  folderUrl:
                    'https://drive.google.com/open?id=1KE1UYUcMssLzTJ7YEMKB0WfK85OHCV94',
                  sizeLabel: '2.51 MB',
                }
              : activeReaderBookId === 'lib-medical-statistics'
                ? {
                    bookId: 'lib-medical-statistics',
                    title: 'Medical Statistics Made Easy (4th Edition, 2020)',
                    pdfUrl: '/api/drive-pdf/lib-medical-statistics',
                    downloadUrl: '/api/drive-download/lib-medical-statistics',
                    directDownloadUrl:
                      'https://drive.google.com/uc?export=download&id=1UjaLaQTFun210uORnhxAUf41lRcixFUF',
                    drivePreviewUrl:
                      'https://drive.google.com/file/d/1UjaLaQTFun210uORnhxAUf41lRcixFUF/preview',
                    folderUrl:
                      'https://drive.google.com/open?id=1UjaLaQTFun210uORnhxAUf41lRcixFUF',
                    sizeLabel: '10.5 MB',
                  }
                : {
                    bookId: 'tacn-pharmacy-writing',
                    title: 'English for Pharmacy Writing & Oral Communication',
                    pdfUrl: '/api/drive-pdf/tacn-pharmacy-writing',
                    downloadUrl: '/api/drive-download/tacn-pharmacy-writing',
                    directDownloadUrl:
                      'https://drive.google.com/uc?export=download&id=1cURYOMgNaHoRNVFgReIC3SYo1XUabZg1',
                    drivePreviewUrl:
                      'https://drive.google.com/file/d/1cURYOMgNaHoRNVFgReIC3SYo1XUabZg1/preview',
                    folderUrl:
                      'https://drive.google.com/open?id=1cURYOMgNaHoRNVFgReIC3SYo1XUabZg1',
                    sizeLabel: '11.46 MB',
                  };

          return (
            <Suspense
              fallback={
                <div className="fixed inset-0 z-[80] flex items-center justify-center bg-[#070B14]/95 text-slate-200 text-sm">
                  Đang mở trình đọc EBook...
                </div>
              }
            >
              <InteractivePdfModal
                key={readerConfig.bookId}
                isOpen
                onClose={() => setActiveReaderBookId(null)}
                bookId={readerConfig.bookId}
                title={readerConfig.title}
                pdfUrl={readerConfig.pdfUrl}
                downloadUrl={readerConfig.downloadUrl}
                directDownloadUrl={readerConfig.directDownloadUrl}
                drivePreviewUrl={readerConfig.drivePreviewUrl}
                folderUrl={readerConfig.folderUrl}
                sizeLabel={readerConfig.sizeLabel}
                user={user}
                autoDriveBackup={autoDriveBackup}
                onOpenMemberModal={onOpenMemberModal}
              />
            </Suspense>
          );
        })()}
    </div>
  );
}
