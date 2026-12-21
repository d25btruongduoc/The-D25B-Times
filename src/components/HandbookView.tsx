import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Bell,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Clock,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  HeartPulse,
  MapPin,
  Search,
  ShieldCheck,
  Smartphone,
  UserCheck,
  X,
} from 'lucide-react';
import {
  CONTACTS,
  DRL_CLASS_FORMS,
  DRL_GUIDES,
  DRL_LINKS,
  EXAM_FORMS,
  HandbookTab,
  ORIENTATION_DOCS,
  PHARMACY_HEALTH_CHECKUP_PDF,
  PHARMACY_HEALTH_CHECKUP_SCHEDULE,
  SCHOOL_NOTICES,
} from '../data/d25bData';
import {
  getClassCheckupScheduleSummary,
  HEALTH_RECORD_CLASS_OPTIONS,
  PHARMACY_HEALTH_RECORDS,
  PHARMACY_HEALTH_RECORDS_PDF,
  searchPharmacyHealthRecords,
} from '../data/pharmacyHealthRecords';
import { HoverPreviewCard } from './HoverMiniPreview';
import { DrlScoringGuideSection } from './DrlScoringGuideSection';
import { DrlActivityListSection } from './DrlActivityListSection';
import { DrlProofTemplateSection } from './DrlProofTemplateSection';

interface HandbookViewProps {
  initialTab?: HandbookTab;
}

const TABS: { id: HandbookTab; label: string }[] = [
  { id: 'exam', label: 'Học tập & Khảo thí' },
  { id: 'drl', label: 'Điểm rèn luyện & SV 5 Tốt' },
  { id: 'bhyt', label: 'Khám sức khoẻ & BHYT' },
  { id: 'admin', label: 'Tổ chức lớp & Văn bản' },
  { id: 'campus', label: 'Tân sinh viên & UMPSP' },
];

function CopyInlineButton({ text, label }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore clipboard errors
    }
  };
  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-cyan-300 bg-cyan-400/10 border border-cyan-500/30 hover:bg-cyan-400/20 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
    >
      {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
      <span>{copied ? 'Đã chép' : label || 'Chép'}</span>
    </button>
  );
}

export function HandbookView({ initialTab }: HandbookViewProps) {
  const [activeTab, setActiveTab] = useState<HandbookTab>(initialTab || 'exam');
  const [mssv, setMssv] = useState('111250001');
  const [studentName, setStudentName] = useState('NGUYEN VAN A');
  const [expandedNoticeIds, setExpandedNoticeIds] = useState<string[]>([
    'notice-drl-hk1-2026-2027',
    'notice-dkhp-hk2',
  ]);

  const [bhytSubTab, setBhytSubTab] = useState<'ksk' | 'bhyt'>('ksk');
  const [makeupModalOpen, setMakeupModalOpen] = useState(false);
  const [kskCohortFilter, setKskCohortFilter] = useState<
    'ALL' | 'D25' | 'D26' | 'D24' | 'D23' | 'D22' | 'HD_CNDP'
  >('ALL');
  const [kskToInput, setKskToInput] = useState('');
  const [kskRecordQuery, setKskRecordQuery] = useState('');
  const [kskRecordClassFilter, setKskRecordClassFilter] = useState('ALL');
  const [drlSubTab, setDrlSubTab] = useState<'drl' | 'sv5t'>('drl');
  const [selectedDrlFile, setSelectedDrlFile] = useState<
    'notice' | 'activities' | 'guide' | 'template' | 'links'
  >('notice');

  const [drlTo, setDrlTo] = useState('01');
  const [drlMssv, setDrlMssv] = useState('511250001');
  const [drlName, setDrlName] = useState('Nguyễn Văn A');
  const [drlClass, setDrlClass] = useState('D25');
  const [drlDob, setDrlDob] = useState('01012007');

  const formattedDrlTo = drlTo.trim().padStart(2, '0').slice(-2);
  const drlFileName = `${formattedDrlTo || '01'} - ${drlMssv.trim() || 'MSSV'} - ${drlName.trim() || 'Họ và tên'} - ${drlClass.trim() || 'D25'} - ${drlDob.trim() || 'DDMMYYYY'}.pdf`;

  useEffect(() => {
    if (initialTab) setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (makeupModalOpen) return;
      if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;

      const target = e.target as HTMLElement | null;
      if (target) {
        const tag = target.tagName;
        if (
          tag === 'INPUT' ||
          tag === 'TEXTAREA' ||
          tag === 'SELECT' ||
          target.isContentEditable
        ) {
          return;
        }
      }

      e.preventDefault();
      setActiveTab((current) => {
        const idx = TABS.findIndex((t) => t.id === current);
        if (idx === -1) return TABS[0].id;
        const nextIdx =
          e.key === 'ArrowRight'
            ? (idx + 1) % TABS.length
            : (idx - 1 + TABS.length) % TABS.length;
        return TABS[nextIdx].id;
      });
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [makeupModalOpen]);

  const toggleNotice = (id: string) => {
    setExpandedNoticeIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const transferSyntax = `BHYT ${mssv.trim() || 'MSSV'} ${(studentName.trim() || 'HO VA TEN').toUpperCase()}`;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="pb-6 border-b border-slate-800">
        <p className="text-xs uppercase tracking-widest text-cyan-400 font-medium">
          Cẩm nang sinh viên Trường Dược · ĐHYD TP.HCM
        </p>
        <h1 className="mt-1.5 font-heading text-3xl sm:text-4xl font-bold text-slate-50">
          Hướng dẫn Sinh hoạt, Khảo thí &amp; Thủ tục Lớp
        </h1>
      </div>

      {/* Sub-navigation Segmented Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Các mục Cẩm nang"
          className="flex items-center gap-1.5 p-1 bg-[#0E1525] border border-slate-800 rounded-lg overflow-x-auto w-fit max-w-full"
        >
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={activeTab === t.id}
              onClick={() => setActiveTab(t.id)}
              className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === t.id
                  ? 'bg-cyan-400 text-slate-950 font-semibold'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <p className="hidden sm:block text-xs text-slate-500 font-mono whitespace-nowrap">
          Nhấn phím ← / → để chuyển mục
        </p>
      </div>

      {/* TAB 1: UMPSP & TÂN SINH VIÊN */}
      {activeTab === 'campus' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-6">
            <section className="bg-[#0E1525] border border-slate-800 rounded-xl p-6 sm:p-8">
              <h2 className="font-heading text-2xl font-bold text-slate-50">
                1. Lịch sử &amp; Kiến trúc 41–43 Đinh Tiên Hoàng
              </h2>
              <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed">
                Trường Dược – Đại học Y Dược TP.HCM tọa lạc tại{' '}
                <strong className="text-slate-100">41–43 Đinh Tiên Hoàng, phường Sài Gòn</strong> (trước đây thuộc phường Bến Nghé, quận 1). Tiền thân là Dược Khoa Đại Học Đường, tách ra từ Y Dược Đại Học Đường và dời về địa chỉ 41 Cường Để (nay là 41 Đinh Tiên Hoàng) vào tháng 4 năm 1964.
              </p>
              <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed">
                Dãy nhà ngoài cùng sát đường Lê Duẩn hiện nay chính là một phần của di tích &ldquo;Thành Cộng Hòa – Martin des Pallières&rdquo; (dấu tích Thành Gia Định xưa), tạo nên lối kiến trúc pháo đài cổ kính, độc đáo và đầy hoài niệm.
              </p>
            </section>

            <section className="bg-[#0E1525] border border-slate-800 rounded-xl p-6 sm:p-8">
              <h2 className="font-heading text-2xl font-bold text-slate-50">
                2. Gửi xe miễn phí từ 01/01/2026 &amp; Di chuyển tại Trường Dược
              </h2>
              <ul className="mt-4 space-y-3 text-sm sm:text-base text-slate-300 leading-relaxed">
                <li>
                  <strong className="text-cyan-300">Miễn phí 100% gửi xe từ 01/01/2026:</strong> Áp dụng cho toàn thể Sinh viên, Học viên khi xuất trình <strong className="text-slate-100">Thẻ Sinh viên / Thẻ Học viên</strong> lúc ra vào cổng. Học viên khóa chuyên đề ngắn hạn hoặc khách tập thể thao: <span className="font-mono text-slate-100">4.000đ/lượt</span>.
                </li>
                <li>
                  <strong className="text-slate-100">Giờ mở cửa nhà xe:</strong> Thứ 2 – Thứ 7: <span className="font-mono text-cyan-300">06h00 – 21h00</span> · Chủ nhật: <span className="font-mono text-cyan-300">06h00 – 17h00</span> (Nghỉ Lễ, Tết theo quy định).
                </li>
                <li>
                  <strong className="text-slate-100">Lưu ý an toàn &amp; Mất thẻ xe:</strong> Không để tài sản giá trị (laptop, ví tiền...) trong cốp xe. Nếu làm mất thẻ xe, cần chuẩn bị <span className="font-medium text-amber-300">CCCD + Giấy tờ xe + Thẻ SV</span> để làm thủ tục lấy xe và đóng phí làm lại thẻ.
                </li>
                <li>
                  <strong className="text-slate-100">Quy tắc qua cổng &amp; Bơm lốp:</strong> Xuống xe dắt bộ khoảng 5m khi qua cổng (trời mưa được chạy thẳng). Có máy bơm lốp miễn phí trước hành lang khu tự học (đối diện phòng bảo vệ — nhớ khóa van lại sau khi dùng).
                </li>
                <li>
                  <strong className="text-slate-100">Điểm đỗ dự phòng dịp lễ lớn:</strong> Khi nhà xe trường hết chỗ, có thể gửi tại{' '}
                  <span className="font-medium text-slate-100">
                    Diamond Plaza, Trường ĐH KHXH&amp;NV, Trung tâm TDTT Hoa Lư hoặc Thảo Cầm Viên
                  </span>{' '}
                  (lưu ý giờ đóng cửa khoảng 17h–19h để tránh phí qua đêm, sau đó có thể dời xe về lại trường khi vơi bớt).
                </li>
              </ul>
            </section>

            <section className="bg-[#0E1525] border border-slate-800 rounded-xl p-6 sm:p-8">
              <h2 className="font-heading text-2xl font-bold text-slate-50">
                3. Văn hóa ứng xử, Áo Blouse &amp; An toàn Phòng thí nghiệm
              </h2>
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm text-slate-300 leading-relaxed">
                <div className="space-y-2.5">
                  <h3 className="font-bold text-slate-100">Áo Blouse &amp; Trang phục</h3>
                  <p>
                    Tuyệt đối <strong className="text-amber-300">nghiêm cấm mặc áo Blouse ra đường</strong>; chỉ mặc thoải mái khi di chuyển trong khuôn viên Trường.
                  </p>
                  <p>
                    Nên chuẩn bị <strong className="text-slate-100">2 áo Blouse</strong> (nhà trường sẽ tặng miễn phí 1 áo vào ngày lễ Khoác Áo Blouse).
                  </p>
                  <p>
                    Trang phục lên giảng đường tự do, lịch sự (không quá ngắn) và nên mang theo áo khoác mỏng vì máy lạnh giảng đường khá lạnh.
                  </p>
                </div>
                <div className="space-y-2.5">
                  <h3 className="font-bold text-slate-100">Phòng thí nghiệm &amp; Văn hóa</h3>
                  <p>
                    Vào phòng thí nghiệm bắt buộc mang <strong className="text-slate-100">giày hoặc dép kín mũi chân</strong> để bảo vệ khỏi hóa chất rơi vãi.
                  </p>
                  <p>
                    Sinh viên được phép nhuộm tóc, xăm, đeo khuyên; riêng các bộ môn Hóa yêu cầu cắt ngắn móng tay và không dùng nails giả khi thực tập.
                  </p>
                  <p>
                    Kính trên nhường dưới, lễ phép với thầy cô, anh chị khóa trên, nhân viên công tác tại trường và bảo quản tư trang cá nhân cẩn thận.
                  </p>
                </div>
              </div>
            </section>

            <section className="bg-[#0E1525] border border-slate-800 rounded-xl p-6 sm:p-8">
              <h2 className="font-heading text-2xl font-bold text-slate-50">
                4. Tiện ích tại Văn phòng Đoàn – Hội Trường Dược
              </h2>
              <p className="mt-2 text-xs font-mono text-cyan-400">
                Hoạt động: Thứ Hai – Thứ Sáu · 08h00 – 16h30 · Văn phòng Đoàn TN – Hội SV Trường Dược
              </p>
              <ul className="mt-3 space-y-2 text-sm text-slate-300 leading-relaxed list-disc pl-5">
                <li>Cho mượn áo Blouse giải cứu trong những ca thực tập quên áo bất chợt &amp; cho mượn mũ bảo hiểm (hoàn trả đúng hạn).</li>
                <li>Bơm bánh xe miễn phí &amp; Phòng họp nhóm sinh hoạt, trao đổi công việc.</li>
                <li>In ấn giá sinh viên (áp dụng từ 12/01/2026): <strong className="text-slate-100">250 đồng / 1 tờ</strong>, mỗi lần in tối đa 20 tờ.</li>
              </ul>
            </section>
          </div>

          <aside className="lg:col-span-4 space-y-6">
            <div className="bg-[#0E1525] border border-slate-800 rounded-xl p-5 space-y-3 text-xs sm:text-sm text-slate-300">
              <div className="flex items-center gap-2 font-semibold text-slate-100">
                <MapPin className="w-4 h-4 text-cyan-400" />
                <span>Địa chỉ hành chính</span>
              </div>
              <p>{CONTACTS.academicOffice.school}</p>
              <p className="font-medium text-slate-100">{CONTACTS.academicOffice.address}</p>
              <a
                href={CONTACTS.academicOffice.website}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-cyan-400 hover:underline"
              >
                <span>pharm.ump.edu.vn</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </aside>
        </div>
      )}

      {/* TAB 2: HỌC TẬP & KHẢO THÍ */}
      {activeTab === 'exam' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
            {/* Compacted: Quy chế & Cách nộp đơn xin phúc khảo */}
            <div className="bg-[#0E1525] border border-slate-800 rounded-xl p-5 sm:p-6 flex flex-col justify-between gap-4">
              <div className="space-y-4">
                <div>
                  <p className="text-[11px] uppercase tracking-widest text-amber-300 font-semibold">
                    Áp dụng cho tất cả các môn thi tại Trường Dược
                  </p>
                  <h2 className="mt-1 font-heading text-xl sm:text-2xl font-bold text-slate-50 leading-snug">
                    Quy chế &amp; Cách nộp Đơn xin Phúc khảo
                  </h2>
                </div>

                <ul className="p-4 bg-[#0B1120] border border-slate-800 rounded-lg space-y-2 text-xs sm:text-sm text-slate-300 leading-relaxed">
                  <li>
                    <strong className="text-slate-100">Thời hạn:</strong> Trong vòng{' '}
                    <span className="font-mono font-semibold text-amber-300">07 ngày</span> kể từ ngày công bố điểm.
                  </li>
                  <li>
                    <strong className="text-slate-100">Quy trình (từ 2026):</strong> Nộp trực tiếp tại{' '}
                    <strong className="text-slate-100">Phòng KH-ĐT-ĐN</strong> (không cần qua lớp trưởng).
                  </li>
                  <li>
                    <strong className="text-slate-100">Địa điểm:</strong>{' '}
                    <span className="font-medium text-cyan-300">
                      Sảnh tầng trệt tòa hành chính, một bên Vườn Dược Liệu
                    </span>{' '}
                    (đối diện cửa chính).
                  </li>
                </ul>
              </div>

              <div className="pt-1 flex flex-wrap items-center gap-2.5">
                <a
                  href={EXAM_FORMS[0].url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg transition-colors whitespace-nowrap"
                >
                  <FileText className="w-4 h-4" />
                  <span>Tải Đơn xin chấm phúc khảo</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            {/* New: Hướng dẫn nộp đơn xin học bù thực tập */}
            <div className="bg-[#0E1525] border border-emerald-500/30 rounded-xl p-5 sm:p-6 flex flex-col justify-between gap-4">
              <div className="space-y-4">
                <div>
                  <p className="text-[11px] uppercase tracking-widest text-emerald-300 font-semibold">
                    Áp dụng cho các học phần thực tập tại Trường Dược
                  </p>
                  <h2 className="mt-1 font-heading text-xl sm:text-2xl font-bold text-slate-50 leading-snug">
                    Hướng dẫn nộp đơn xin học bù thực tập
                  </h2>
                </div>

                <ul className="p-4 bg-[#0B1120] border border-slate-800 rounded-lg space-y-2.5 text-xs sm:text-sm text-slate-300 leading-relaxed">
                  <li>
                    <strong className="text-slate-100">Thời hạn nộp đơn:</strong> Nộp trực tiếp về{' '}
                    <strong className="text-emerald-300">văn phòng bộ môn</strong> phụ trách học phần{' '}
                    <strong className="text-slate-100">trước giờ lên lớp</strong> buổi thực tập xin nghỉ.
                  </li>
                  <li>
                    <strong className="text-slate-100">Trường hợp đột xuất:</strong> Nộp đơn kèm{' '}
                    <strong className="text-slate-100">lý do chính đáng</strong> trong{' '}
                    <span className="font-medium text-amber-300">giờ làm việc ngay trong ngày</span>.
                  </li>
                  <li>
                    <strong className="text-slate-100">Chọn buổi học bù:</strong> Thời gian xin học bù{' '}
                    <strong className="text-slate-100">không được quá tuần học</strong> của bài thực tập đã xin nghỉ.
                  </li>
                  <li className="text-rose-200 bg-rose-500/10 border border-rose-500/25 rounded-md px-3 py-2 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" />
                    <span>
                      <strong>Lưu ý:</strong> Sinh viên học vào <strong>buổi cuối cùng của bài</strong> sẽ{' '}
                      <strong>không được phép học bù</strong> với bất kỳ lý do nào.
                    </span>
                  </li>
                </ul>
              </div>

              <div className="pt-1 flex flex-wrap items-center gap-2.5">
                <a
                  href="https://drive.google.com/drive/folders/15kPqO3P-mi75eDdOhP3IYiewrPyJibLO?usp=sharing"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-lg transition-colors whitespace-nowrap"
                >
                  <FolderOpen className="w-4 h-4" />
                  <span>Tải mẫu đơn xin học bù</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <button
                  type="button"
                  onClick={() => setMakeupModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-200 bg-[#0B1120] border border-slate-700 hover:border-emerald-400/60 hover:text-emerald-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  <FileText className="w-4 h-4" />
                  <span>Xem mẫu &amp; Sao chép</span>
                </button>
              </div>
            </div>
          </div>

          {/* Biểu mẫu Quy trình Khảo thí ĐHYD TP.HCM */}
          <div className="bg-[#0E1525] border border-slate-800 rounded-xl p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-800">
              <div>
                <h3 className="font-heading text-lg sm:text-xl font-bold text-slate-50">
                  Biểu mẫu Quy trình Khảo thí ĐHYD TP.HCM
                </h3>
                <p className="mt-0.5 text-xs text-slate-400">
                  Bộ biểu mẫu chính thức đính kèm từ Phòng ĐBCLGD &amp; Khảo thí.
                </p>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {EXAM_FORMS.slice(1).map((form) => (
                <a
                  key={form.title}
                  href={form.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-3.5 rounded-lg bg-[#0B1120] border border-slate-800 hover:border-cyan-500/40 flex items-start justify-between gap-3 group transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-medium text-slate-200 group-hover:text-cyan-300 leading-snug">
                      {form.title}
                    </p>
                    <p className="mt-1 text-xs text-slate-400 leading-relaxed">{form.note}</p>
                  </div>
                  <ExternalLink className="w-4 h-4 text-slate-500 group-hover:text-cyan-400 shrink-0 mt-0.5" />
                </a>
              ))}
            </div>
          </div>

          {/* Modal xem trước & sao chép Mẫu Đơn xin học bù */}
          {makeupModalOpen && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#04070E]/80 backdrop-blur-sm"
              role="dialog"
              aria-modal="true"
              aria-labelledby="makeup-form-modal-title"
              onClick={() => setMakeupModalOpen(false)}
            >
              <div
                className="relative w-full max-w-2xl max-h-[88vh] flex flex-col rounded-2xl bg-[#0E1525] border border-emerald-500/40 shadow-2xl overflow-hidden"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between gap-3 shrink-0">
                  <div>
                    <h3
                      id="makeup-form-modal-title"
                      className="font-heading text-lg font-bold text-slate-50"
                    >
                      Mẫu Đơn xin học bù thực tập
                    </h3>
                    <p className="text-xs text-slate-400">
                      Điền đầy đủ thông tin và nộp tại văn phòng bộ môn phụ trách.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMakeupModalOpen(false)}
                    aria-label="Đóng mẫu đơn"
                    className="p-2 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-5 sm:p-6 overflow-y-auto space-y-4">
                  <div className="bg-slate-50 text-slate-900 rounded-xl p-5 sm:p-7 shadow-inner text-xs sm:text-sm leading-relaxed space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-center">
                      <div>
                        <p className="font-medium">ĐẠI HỌC Y DƯỢC TPHCM</p>
                        <p className="font-bold">TRƯỜNG DƯỢC</p>
                        <div className="w-20 h-px bg-slate-800 mx-auto mt-1" />
                      </div>
                      <div>
                        <p className="font-bold">CỘNG HOÀ XÃ HỘI CHỦ NGHĨA VIỆT NAM</p>
                        <p className="font-semibold underline underline-offset-4">
                          Độc lập - Tự do - Hạnh phúc
                        </p>
                      </div>
                    </div>

                    <p className="text-right italic pt-2">
                      TP. Hồ Chí Minh, ngày ## tháng ## năm ####
                    </p>

                    <h4 className="text-center font-bold text-base sm:text-lg pt-1">
                      ĐƠN XIN HỌC BÙ
                    </h4>

                    <div className="space-y-2 pt-1">
                      <p>
                        <strong>Kính gửi:</strong> [Học hàm (Thầy/Ths/PGS/…) + Họ và tên giảng viên], quý thầy cô bộ môn [Tên bộ môn].
                      </p>
                      <p>
                        Em tên là: ............................................................ MSSV: .................................
                      </p>
                      <p>
                        Hiện em đang là sinh viên lớp: .......................................... Tổ: ........................
                      </p>
                      <p>
                        Là sinh viên học buổi thực tập [Sáng/Chiều + Ngày thực tập]
                      </p>
                      <p>
                        Nay em làm đơn này kính xin [Học hàm (Thầy/Ths/PGS/…) + Họ và tên giảng viên] cùng quý thầy cô bộ môn [Tên bộ môn] cho em xin được học bù 01 buổi học [Tên học phần].
                      </p>
                      <p>Vào [Sáng/Chiều + Ngày thực tập bù]</p>
                      <p>
                        Với lý do: ............................................................................................................
                      </p>
                      <p className="text-slate-400">
                        ............................................................................................................................
                      </p>
                      <p>
                        Em kính mong [Học hàm (Thầy/Ths/PGS/…) + Họ và tên giảng viên] cùng quý thầy cô bộ môn xem xét và chấp thuận.
                      </p>
                      <p>Em xin trân trọng cảm ơn!</p>
                    </div>

                    <div className="grid grid-cols-2 gap-4 text-center pt-4">
                      <div>
                        <p className="font-bold">Ý kiến giảng viên bộ môn</p>
                      </div>
                      <div>
                        <p className="font-bold">Kính đơn</p>
                        <p className="italic text-xs">(ký và ghi rõ họ tên)</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-5 py-3.5 border-t border-slate-800 bg-[#0B1120] flex flex-wrap items-center justify-between gap-2.5 shrink-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href="https://drive.google.com/drive/folders/15kPqO3P-mi75eDdOhP3IYiewrPyJibLO?usp=sharing"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-lg transition-colors"
                    >
                      <FolderOpen className="w-3.5 h-3.5" />
                      <span>Mở mẫu đơn trên Drive</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <CopyInlineButton
                      label="Sao chép văn bản"
                      text={`ĐẠI HỌC Y DƯỢC TPHCM
TRƯỜNG DƯỢC

CỘNG HOÀ XÃ HỘI CHỦ NGHĨA VIỆT NAM
Độc lập - Tự do - Hạnh phúc

TP. Hồ Chí Minh, ngày ## tháng ## năm ####

ĐƠN XIN HỌC BÙ

Kính gửi: [Học hàm (Thầy/Ths/PGS/…) + Họ và tên giảng viên], quý thầy cô bộ môn [Tên bộ môn].
Em tên là: ............................................................ MSSV: .................................
Hiện em đang là sinh viên lớp: .......................................... Tổ: ........................
Là sinh viên học buổi thực tập [Sáng/Chiều + Ngày thực tập]
Nay em làm đơn này kính xin [Học hàm (Thầy/Ths/PGS/…) + Họ và tên giảng viên] cùng quý thầy cô bộ môn [Tên bộ môn] cho em xin được học bù 01 buổi học [Tên học phần].
Vào [Sáng/Chiều + Ngày thực tập bù]
Với lý do: ............................................................................................................
............................................................................................................................
Em kính mong [Học hàm (Thầy/Ths/PGS/…) + Họ và tên giảng viên] cùng quý thầy cô bộ môn xem xét và chấp thuận.
Em xin trân trọng cảm ơn!

Ý kiến giảng viên bộ môn          Kính đơn (ký và ghi rõ họ tên)`}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setMakeupModalOpen(false)}
                    className="text-xs font-medium text-slate-400 hover:text-slate-100 px-2 py-1 cursor-pointer"
                  >
                    Đóng
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Nhắc nhở Phòng KH-ĐT-ĐN: Quy định học phần lý thuyết K2025 trở về trước & K2026+ */}
          <section className="bg-[#0E1525] border border-cyan-500/35 rounded-xl p-6 sm:p-8 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800">
              <div>
                <p className="text-xs uppercase tracking-widest text-cyan-400 font-semibold">
                  Phòng KH-ĐT-ĐN nhắc lại · Sinh viên từ K2025 trở về trước
                </p>
                <h2 className="mt-1 font-heading text-xl sm:text-2xl font-bold text-slate-50">
                  Quy định đánh giá học phần lý thuyết &amp; Trọng số điểm học phần K2026+
                </h2>
              </div>
              <a
                href="https://elearning.ump.edu.vn"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-cyan-300 bg-[#0B1120] hover:bg-[#131C31] border border-cyan-500/35 rounded-lg transition-colors whitespace-nowrap self-start sm:self-auto"
              >
                <span>Xem Đề cương trên E-learning</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Khối 1: K2025 trở về trước */}
              <div className="p-5 rounded-xl bg-[#0B1120] border border-amber-500/35 space-y-3">
                <div className="flex items-center gap-2 text-amber-300">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <h3 className="text-sm font-bold uppercase tracking-wider">
                    Quy định các học phần lý thuyết (K2025 trở về trước)
                  </h3>
                </div>
                <ul className="space-y-2.5 text-sm text-slate-200 leading-relaxed">
                  <li className="flex items-start gap-2.5">
                    <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />
                    <span>
                      Sinh viên <strong className="text-amber-300">vắng thi giữa kỳ không có lý do chính đáng</strong> sẽ{' '}
                      <strong className="text-rose-300">không được đánh giá cuối kỳ</strong>.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />
                    <span>
                      Sinh viên <strong className="text-amber-300">vắng học &gt;20% số tiết lên lớp</strong> thì{' '}
                      <strong className="text-rose-300">không được đánh giá cuối kỳ</strong>.
                    </span>
                  </li>
                </ul>
              </div>

              {/* Khối 2: Học phần của khóa K2026 trở đi */}
              <div className="p-5 rounded-xl bg-[#0B1120] border border-emerald-500/35 space-y-3">
                <div className="flex items-center gap-2 text-emerald-300">
                  <ClipboardList className="w-4 h-4 shrink-0" />
                  <h3 className="text-sm font-bold uppercase tracking-wider">
                    Khi đăng ký học phần của khóa K2026 trở đi
                  </h3>
                </div>
                <div className="space-y-3 text-xs sm:text-sm text-slate-200">
                  <div className="p-3 rounded-lg bg-[#0E1525] border border-slate-800 space-y-1.5">
                    <p className="font-semibold text-emerald-300">
                      Học phần thông thường (≥ 2 tín chỉ · tối thiểu 3 điểm thành phần):
                    </p>
                    <p className="text-slate-300">
                      Kiểm tra thường xuyên <span className="font-mono font-bold text-emerald-300">20%</span> · Thi giữa kỳ{' '}
                      <span className="font-mono font-bold text-cyan-300">25%</span> · Thi cuối kỳ{' '}
                      <span className="font-mono font-bold text-amber-300">55%</span>
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-[#0E1525] border border-slate-800 space-y-1.5">
                    <p className="font-semibold text-cyan-300">
                      Học phần &lt; 2 tín chỉ (có thể chỉ có 2 điểm đánh giá):
                    </p>
                    <p className="text-slate-300">
                      Thi giữa kỳ <span className="font-mono font-bold text-cyan-300">30%</span> · Thi cuối kỳ{' '}
                      <span className="font-mono font-bold text-amber-300">70%</span>
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed bg-[#0B1120] border border-slate-800 rounded-lg p-4">
              <strong className="text-slate-100">Lưu ý chung:</strong> Các điểm thành phần được đánh giá theo{' '}
              <strong className="text-emerald-300">thang điểm 10</strong>. Phương pháp đánh giá, hình thức đánh giá, trọng số của mỗi điểm thành phần được quy định trong{' '}
              <strong className="text-cyan-300">đề cương chi tiết</strong> của mỗi học phần (tham khảo tại trang e-learning).
            </p>
          </section>
        </div>
      )}

      {/* TAB 3: KHÁM SỨC KHOẺ & BHYT (Tách riêng 2 mục Khám sức khỏe và BHYT) */}
      {activeTab === 'bhyt' && (
        <div className="space-y-6">
          {/* Sub-section Switcher: Clearly separate Khám sức khỏe vs Bảo hiểm Y tế */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#0E1525] p-2 rounded-2xl border border-slate-800">
            <button
              type="button"
              onClick={() => setBhytSubTab('ksk')}
              className={`flex items-center justify-between gap-3 px-4 py-3.5 rounded-xl text-left transition-all cursor-pointer ${
                bhytSubTab === 'ksk'
                  ? 'bg-emerald-400/15 border border-emerald-400/60 shadow-md'
                  : 'bg-[#0B1120] border border-transparent hover:border-slate-700'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`p-2 rounded-lg shrink-0 ${
                    bhytSubTab === 'ksk'
                      ? 'bg-emerald-400 text-slate-950'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  <HeartPulse className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p
                    className={`text-sm font-bold truncate ${
                      bhytSubTab === 'ksk' ? 'text-emerald-300' : 'text-slate-200'
                    }`}
                  >
                    1. Khám sức khỏe Trường Dược (2026–2027)
                  </p>
                  <p className="text-xs text-slate-400 truncate">
                    01/12 – 05/12/2026 · Số hồ sơ, 217 Hồng Bàng &amp; UMC Care
                  </p>
                </div>
              </div>
              <span className="shrink-0 text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                01–05/12
              </span>
            </button>

            <button
              type="button"
              onClick={() => setBhytSubTab('bhyt')}
              className={`flex items-center justify-between gap-3 px-4 py-3.5 rounded-xl text-left transition-all cursor-pointer ${
                bhytSubTab === 'bhyt'
                  ? 'bg-cyan-400/15 border border-cyan-400/60 shadow-md'
                  : 'bg-[#0B1120] border border-transparent hover:border-slate-700'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`p-2 rounded-lg shrink-0 ${
                    bhytSubTab === 'bhyt'
                      ? 'bg-cyan-400 text-slate-950'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p
                    className={`text-sm font-bold truncate ${
                      bhytSubTab === 'bhyt' ? 'text-cyan-300' : 'text-slate-200'
                    }`}
                  >
                    2. Bảo hiểm Y tế (BHYT)
                  </p>
                  <p className="text-xs text-slate-400 truncate">
                    Đợt 9 tháng (473.850đ) · Tạo cú pháp chuyển khoản &amp; VssID
                  </p>
                </div>
              </div>
              <span className="shrink-0 text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                BHYT
              </span>
            </button>
          </div>

          {/* SUB-SECTION 1: KHÁM SỨC KHỎE SINH VIÊN */}
          {bhytSubTab === 'ksk' && (
            <div className="space-y-6">
              {/* Compact Timetable Matrix AT TOP for ALL Trường Dược Classes (5470/TB-ĐHYD) */}
              {(() => {
                const parsedTo = Number.parseInt(kskToInput.trim(), 10);
                const hasToFilter = !Number.isNaN(parsedTo) && parsedTo > 0;
                const hasActiveFilter = kskCohortFilter !== 'ALL' || hasToFilter;

                const isSlotMatched = (slot: (typeof PHARMACY_HEALTH_CHECKUP_SCHEDULE)[number]) => {
                  if (kskCohortFilter !== 'ALL' && slot.cohortGroup !== kskCohortFilter) {
                    return false;
                  }
                  if (hasToFilter) {
                    if (typeof slot.minTo !== 'number' || typeof slot.maxTo !== 'number') {
                      return false;
                    }
                    return parsedTo >= slot.minTo && parsedTo <= slot.maxTo;
                  }
                  return true;
                };

                const matchedSlots = PHARMACY_HEALTH_CHECKUP_SCHEDULE.filter(isSlotMatched);

                const days = [
                  { isoDate: '2026-12-01', dayLabel: 'Thứ 3', shortDate: '01/12', umc: '30/11' },
                  { isoDate: '2026-12-02', dayLabel: 'Thứ 4', shortDate: '02/12', umc: '01/12' },
                  { isoDate: '2026-12-03', dayLabel: 'Thứ 5', shortDate: '03/12', umc: '02/12' },
                  { isoDate: '2026-12-04', dayLabel: 'Thứ 6', shortDate: '04/12', umc: '03/12' },
                  { isoDate: '2026-12-05', dayLabel: 'Thứ 7', shortDate: '05/12', umc: '04/12' },
                ];

                const timeRows: { time: string; session: 'Buổi Sáng' | 'Buổi Chiều'; shortSession: string }[] = [
                  { time: '7g30', session: 'Buổi Sáng', shortSession: 'Sáng' },
                  { time: '9g00', session: 'Buổi Sáng', shortSession: 'Sáng' },
                  { time: '10g00', session: 'Buổi Sáng', shortSession: 'Sáng' },
                  { time: '13g00', session: 'Buổi Chiều', shortSession: 'Chiều' },
                  { time: '14g00', session: 'Buổi Chiều', shortSession: 'Chiều' },
                  { time: '15g00', session: 'Buổi Chiều', shortSession: 'Chiều' },
                ];

                const cohortTabs: {
                  id: 'ALL' | 'D25' | 'D26' | 'D24' | 'D23' | 'D22' | 'HD_CNDP';
                  label: string;
                }[] = [
                  { id: 'ALL', label: 'Tất cả' },
                  { id: 'D25', label: 'Dược 2025 (D25)' },
                  { id: 'D26', label: 'Dược 2026' },
                  { id: 'D24', label: 'Dược 2024' },
                  { id: 'D23', label: 'Dược 2023' },
                  { id: 'D22', label: 'Dược 2022' },
                  { id: 'HD_CNDP', label: 'Hóa dược & CNDP' },
                ];

                const shortClassLabel = (name: string) =>
                  name
                    .replace('Dược học ', 'Dược ')
                    .replace('Công nghệ dược phẩm ', 'CNDP ');

                return (
                  <section className="bg-[#0E1525] border border-cyan-500/35 rounded-xl p-4 sm:p-5 space-y-3.5 shadow-lg">
                    {/* Compact Top Header */}
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-800">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[10px] uppercase tracking-widest text-cyan-400 font-semibold">
                            Thời gian biểu Khám sức khỏe Trường Dược · 5470/TB-ĐHYD
                          </span>
                          <span className="text-[10px] font-mono text-amber-300 bg-amber-400/10 border border-amber-400/30 px-2 py-0.5 rounded">
                            Lầu 1 - Khối C (217 Hồng Bàng)
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-400">
                          Chưa đủ 18t dự kiến khám <span className="font-mono text-amber-300 font-semibold">12/12/2026</span> · Khai báo UMC Care trước 01 ngày.
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <label className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#0B1120] border border-slate-700 focus-within:border-emerald-400">
                          <span className="text-[11px] text-slate-400 whitespace-nowrap">
                            Tổ:
                          </span>
                          <input
                            type="number"
                            min={1}
                            max={42}
                            value={kskToInput}
                            onChange={(e) => setKskToInput(e.target.value)}
                            placeholder="1–42"
                            className="w-12 bg-transparent text-xs font-mono text-emerald-300 placeholder:text-slate-600 focus:outline-none"
                          />
                        </label>
                        {kskToInput && (
                          <button
                            type="button"
                            onClick={() => setKskToInput('')}
                            className="px-2 py-1 text-[11px] font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 rounded-md cursor-pointer"
                          >
                            Xóa
                          </button>
                        )}
                        <a
                          href={PHARMACY_HEALTH_CHECKUP_PDF}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold text-cyan-300 bg-[#0B1120] hover:bg-[#131C31] border border-cyan-500/35 rounded-md transition-colors whitespace-nowrap"
                        >
                          <FileText className="w-3.5 h-3.5 shrink-0" />
                          <span>PDF 5470</span>
                        </a>
                      </div>
                    </div>

                    {/* Compact Cohort Filter Pills */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1">
                        {cohortTabs.map((tab) => {
                          const active = kskCohortFilter === tab.id;
                          return (
                            <button
                              key={tab.id}
                              type="button"
                              onClick={() => setKskCohortFilter(tab.id)}
                              className={`px-2.5 py-1 text-[11px] font-medium rounded-md border transition-colors cursor-pointer ${
                                active
                                  ? 'bg-emerald-400 text-slate-950 border-emerald-400 font-bold'
                                  : 'bg-[#0B1120] text-slate-300 border-slate-800 hover:border-emerald-400/50'
                              }`}
                            >
                              {tab.label}
                            </button>
                          );
                        })}
                      </div>

                      {hasActiveFilter && (
                        <span className="text-[11px] font-mono text-emerald-300">
                          {matchedSlots.length > 0
                            ? `Tìm thấy ${matchedSlots.length} khung giờ khớp`
                            : 'Không có khung giờ khớp'}
                        </span>
                      )}
                    </div>

                    {/* Compact 5-Day × 6-Slot Timetable Matrix */}
                    <div className="overflow-x-auto rounded-lg border border-slate-800 bg-[#080D1A]">
                      <table className="w-full min-w-[720px] border-collapse text-left text-[11px]">
                        <thead>
                          <tr className="border-b border-slate-800 bg-[#070B14]">
                            <th className="py-2 px-2.5 w-24 font-semibold text-slate-400 uppercase tracking-wider border-r border-slate-800/80">
                              Giờ / Thứ
                            </th>
                            {days.map((d) => (
                              <th
                                key={d.isoDate}
                                className="py-2 px-2.5 font-semibold text-slate-100 border-r last:border-r-0 border-slate-800/80"
                              >
                                <div className="flex items-center justify-between gap-1">
                                  <span>
                                    {d.dayLabel}{' '}
                                    <span className="font-mono text-cyan-300">{d.shortDate}</span>
                                  </span>
                                  <span className="text-[9px] font-mono font-normal text-amber-300/90">
                                    UMC ≤{d.umc}
                                  </span>
                                </div>
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/70">
                          {timeRows.map((row, rowIdx) => {
                            const isAfternoonStart = rowIdx === 3;
                            return (
                              <tr
                                key={row.time}
                                className={
                                  isAfternoonStart ? 'border-t-2 border-t-slate-700/80' : ''
                                }
                              >
                                <td className="py-2 px-2.5 align-middle border-r border-slate-800/80 bg-[#0B1120]/70 whitespace-nowrap">
                                  <div className="flex items-center justify-between gap-1.5">
                                    <span className="font-mono font-bold text-emerald-300">
                                      {row.time}
                                    </span>
                                    <span
                                      className={`text-[9px] px-1.5 py-0.5 rounded border ${
                                        row.session === 'Buổi Sáng'
                                          ? 'bg-amber-400/10 text-amber-200 border-amber-400/25'
                                          : 'bg-sky-400/10 text-sky-200 border-sky-400/25'
                                      }`}
                                    >
                                      {row.shortSession}
                                    </span>
                                  </div>
                                </td>

                                {days.map((d) => {
                                  const cellSlots = PHARMACY_HEALTH_CHECKUP_SCHEDULE.filter(
                                    (s) => s.isoDate === d.isoDate && s.time === row.time
                                  );
                                  return (
                                    <td
                                      key={d.isoDate}
                                      className="p-1.5 align-top border-r last:border-r-0 border-slate-800/70"
                                    >
                                      {cellSlots.length > 0 ? (
                                        <div className="space-y-1">
                                          {cellSlots.map((slot) => {
                                            const matched = isSlotMatched(slot);
                                            return (
                                              <div
                                                key={slot.id}
                                                className={`px-2 py-1 rounded border leading-tight transition-all ${
                                                  !matched
                                                    ? 'opacity-20 bg-[#0B1120] border-slate-800/60'
                                                    : hasActiveFilter
                                                      ? 'bg-emerald-400/15 border-emerald-400 text-slate-50 shadow-sm'
                                                      : slot.isCurrentCohort
                                                        ? 'bg-cyan-400/12 border-cyan-400/50 text-slate-50'
                                                        : 'bg-[#0E1525] border-slate-700/80 text-slate-200'
                                                }`}
                                              >
                                                <div className="flex items-center justify-between gap-1">
                                                  <span className="font-semibold truncate">
                                                    {shortClassLabel(slot.className)}
                                                  </span>
                                                  {slot.isCurrentCohort && (
                                                    <span className="text-[9px] font-mono font-bold text-cyan-300 shrink-0">
                                                      D25
                                                    </span>
                                                  )}
                                                </div>
                                                <p className="font-mono text-[10px] text-cyan-300 mt-0.5">
                                                  {slot.groupRangeLabel}
                                                </p>
                                              </div>
                                            );
                                          })}
                                        </div>
                                      ) : (
                                        <span className="block text-center text-slate-700 select-none py-1">
                                          —
                                        </span>
                                      )}
                                    </td>
                                  );
                                })}
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </section>
                );
              })()}

              {/* Personal Health Checkup Record Lookup (Search-only, never dumps all 2,902 rows) */}
              {(() => {
                const { matches, totalMatches } = searchPharmacyHealthRecords(
                  kskRecordQuery,
                  kskRecordClassFilter,
                  12
                );
                const hasQuery = kskRecordQuery.trim().length >= 2;

                return (
                  <section className="bg-[#0E1525] border border-emerald-500/35 rounded-xl p-4 sm:p-5 space-y-4 shadow-lg">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-800">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <UserCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                          <span className="text-[11px] uppercase tracking-widest text-emerald-400 font-semibold">
                            Tra cứu Số hồ sơ Khám sức khỏe cá nhân
                          </span>
                          <span className="text-[10px] font-mono text-slate-300 bg-[#0B1120] border border-slate-700 px-2 py-0.5 rounded">
                            {PHARMACY_HEALTH_RECORDS.length.toLocaleString('vi-VN')} SV Trường Dược
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-400">
                          Nhập <strong className="text-slate-200">Họ và tên</strong> (có dấu hoặc không dấu) hoặc <strong className="text-slate-200">MSSV</strong> để xem riêng thông tin và Số hồ sơ ghi trên Phiếu khám sức khỏe toàn dân.
                        </p>
                      </div>

                      <a
                        href={PHARMACY_HEALTH_RECORDS_PDF}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-300 bg-[#0B1120] hover:bg-[#131C31] border border-emerald-500/35 rounded-md transition-colors whitespace-nowrap shrink-0"
                      >
                        <FileText className="w-3.5 h-3.5 shrink-0" />
                        <span>PDF Danh sách số hồ sơ</span>
                        <Download className="w-3 h-3 shrink-0" />
                      </a>
                    </div>

                    {/* Search Bar + Class Filter */}
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                      <div className="sm:col-span-9 relative flex items-center bg-[#0B1120] border border-slate-700 focus-within:border-emerald-400 rounded-lg transition-colors">
                        <Search className="w-4 h-4 text-slate-400 ml-3 shrink-0" />
                        <input
                          type="text"
                          value={kskRecordQuery}
                          onChange={(e) => setKskRecordQuery(e.target.value)}
                          placeholder="Nhập MSSV (vd: 511256001) hoặc Họ và tên (vd: Nguyen Van A)..."
                          className="w-full bg-transparent px-3 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
                        />
                        {kskRecordQuery && (
                          <button
                            type="button"
                            onClick={() => setKskRecordQuery('')}
                            aria-label="Xóa từ khóa tra cứu"
                            className="mr-2 p-1 text-slate-400 hover:text-slate-100 rounded cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      <div className="sm:col-span-3">
                        <select
                          value={kskRecordClassFilter}
                          onChange={(e) => setKskRecordClassFilter(e.target.value)}
                          aria-label="Lọc theo mã lớp"
                          className="w-full h-full bg-[#0B1120] border border-slate-700 focus:border-emerald-400 rounded-lg px-3 py-2.5 text-xs sm:text-sm font-medium text-slate-200 focus:outline-none cursor-pointer"
                        >
                          {HEALTH_RECORD_CLASS_OPTIONS.map((cls) => (
                            <option key={cls} value={cls}>
                              {cls === 'ALL' ? 'Tất cả lớp (2.902 SV)' : `Lớp ${cls}`}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Privacy-preserving lookup output */}
                    {!hasQuery ? (
                      <div className="p-3.5 rounded-lg bg-[#0B1120] border border-slate-800/90 text-xs text-slate-400 flex items-center justify-between gap-3">
                        <span>
                          Nhập tối thiểu <strong className="text-slate-200 font-mono">2 ký tự</strong> để tra cứu. Toàn bộ danh sách không hiển thị công khai để dễ tập trung vào thông tin cá nhân của bạn.
                        </span>
                      </div>
                    ) : totalMatches === 0 ? (
                      <div className="p-4 rounded-lg bg-[#0B1120] border border-amber-500/30 text-xs sm:text-sm text-amber-200">
                        Không tìm thấy sinh viên nào khớp với{' '}
                        <strong className="font-mono text-amber-300">"{kskRecordQuery.trim()}"</strong>
                        {kskRecordClassFilter !== 'ALL' ? ` trong lớp ${kskRecordClassFilter}` : ''}. Hãy thử kiểm tra lại MSSV hoặc chọn{' '}
                        <button
                          type="button"
                          onClick={() => setKskRecordClassFilter('ALL')}
                          className="underline text-cyan-300 hover:text-cyan-200 cursor-pointer"
                        >
                          Tất cả lớp
                        </button>
                        .
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="text-emerald-300 font-medium">
                            Tìm thấy <strong className="font-mono">{totalMatches}</strong> sinh viên khớp
                          </span>
                          {totalMatches > matches.length && (
                            <span className="text-slate-400">
                              Đang hiển thị {matches.length} kết quả phù hợp nhất — hãy nhập đầy đủ Họ tên hoặc MSSV để thu hẹp.
                            </span>
                          )}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {matches.map((student) => {
                            const hasCode = student.recordCode !== '#N/A';
                            const isD25 = student.classCode === 'D25';
                            return (
                              <div
                                key={`${student.tt}-${student.mssv}`}
                                className={`p-4 rounded-xl border space-y-3 ${
                                  isD25
                                    ? 'bg-[#0B1120] border-cyan-500/40'
                                    : 'bg-[#0B1120] border-slate-800'
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <h3 className="text-sm sm:text-base font-bold text-slate-50 truncate">
                                        {student.fullName}
                                      </h3>
                                      <span
                                        className={`px-2 py-0.5 text-[10px] font-mono font-bold rounded border ${
                                          isD25
                                            ? 'bg-cyan-400/15 text-cyan-300 border-cyan-400/40'
                                            : 'bg-slate-800 text-slate-200 border-slate-700'
                                        }`}
                                      >
                                        {student.classCode}
                                      </span>
                                    </div>
                                    <p className="mt-1 text-xs text-slate-400">
                                      MSSV:{' '}
                                      <span className="font-mono font-semibold text-slate-200">
                                        {student.mssv}
                                      </span>{' '}
                                      · Giới tính:{' '}
                                      <span className="text-slate-200">{student.gender}</span> · STT{' '}
                                      <span className="font-mono text-slate-300">#{student.tt}</span>
                                    </p>
                                  </div>
                                </div>

                                <div
                                  className={`p-3 rounded-lg border space-y-2 ${
                                    hasCode
                                      ? 'bg-emerald-500/10 border-emerald-500/35'
                                      : 'bg-slate-900/90 border-amber-500/35'
                                  }`}
                                >
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div>
                                      <p className="text-[10px] uppercase tracking-wider text-slate-400">
                                        Số hồ sơ khám sức khỏe
                                      </p>
                                      {hasCode ? (
                                        <p className="text-sm sm:text-base font-mono font-bold text-emerald-300">
                                          {student.recordCode}
                                        </p>
                                      ) : (
                                        <p className="text-xs sm:text-sm font-mono font-semibold text-amber-300">
                                          #N/A · Không có số hồ sơ
                                        </p>
                                      )}
                                    </div>

                                    {hasCode && (
                                      <CopyInlineButton text={student.recordCode} label="Chép số HS" />
                                    )}
                                  </div>

                                  {!hasCode && (
                                    <p className="text-xs text-amber-200/95 leading-relaxed pt-1 border-t border-amber-500/20">
                                      Vì bạn chưa đăng ký khám sức khỏe nên không có số hồ sơ trong đợt này. Bạn có thể không cần tham dự buổi khám sức khỏe này nhé. Hẹn gặp lại bạn ở dịp khác! Thân mến.
                                    </p>
                                  )}
                                </div>

                                {hasCode && (
                                  <p className="text-[11px] text-slate-300 leading-snug">
                                    <span className="text-cyan-300 font-semibold">Lịch lớp {student.classCode}:</span>{' '}
                                    {getClassCheckupScheduleSummary(student.classCode)}
                                  </p>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </section>
                );
              })()}

              {/* Notice & Drive + UMC Care Guide Below Timetable */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-7 bg-[#0E1525] border border-emerald-500/35 rounded-xl p-6 sm:p-8 space-y-6">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 text-[11px] font-mono uppercase tracking-wider font-semibold text-emerald-300 bg-emerald-400/15 border border-emerald-400/40 rounded">
                        Phòng KH-ĐT-ĐN · Số 5470/TB-ĐHYD
                      </span>
                      <span className="text-xs font-mono text-amber-300 font-medium">
                        01/12/2026 – 05/12/2026
                      </span>
                    </div>
                    <h2 className="mt-2 font-heading text-2xl sm:text-3xl font-bold text-slate-50 leading-tight">
                      Thông báo số hồ sơ &amp; Lịch khám sức khỏe Trường Dược (2026–2027)
                    </h2>
                    <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                      Phòng KH-ĐT-ĐN và Phòng HCTH thông báo lịch cùng <strong className="text-slate-100">SỐ HỒ SƠ</strong> khám sức khỏe từ ngày <strong className="text-emerald-300 font-mono">01/12/2026</strong> đến ngày <strong className="text-emerald-300 font-mono">05/12/2026</strong> dành cho toàn thể sinh viên Trường Dược.
                    </p>
                  </div>

                  {/* Time & Location Highlight Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-4 rounded-xl bg-[#0B1120] border border-slate-800 space-y-1.5">
                      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-300">
                        <Clock className="w-4 h-4 shrink-0" />
                        <span>Thời gian khám</span>
                      </div>
                      <p className="text-sm font-bold text-slate-100 font-mono">
                        01/12/2026 – 05/12/2026
                      </p>
                      <p className="text-xs text-amber-300">
                        SV chưa đủ 18 tuổi dự kiến khám ngày <span className="font-mono font-semibold">12/12/2026</span>
                      </p>
                    </div>

                    <div className="p-4 rounded-xl bg-[#0B1120] border border-slate-800 space-y-1.5">
                      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-300">
                        <MapPin className="w-4 h-4 shrink-0" />
                        <span>Địa điểm khám</span>
                      </div>
                      <p className="text-sm font-bold text-slate-100">
                        Lầu 1 - Khối C
                      </p>
                      <p className="text-xs text-slate-300">
                        Đối diện Đại giảng đường; 217 Hồng Bàng, phường Chợ Lớn
                      </p>
                    </div>
                  </div>

                  {/* Key Notes */}
                  <div className="space-y-3">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-slate-200">
                      Các điểm lưu ý khi đi khám sức khỏe
                    </h3>

                    <div className="space-y-3 text-sm text-slate-300">
                      <div className="p-4 rounded-lg bg-[#0B1120] border border-slate-800 flex items-start gap-3">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <p className="leading-relaxed">
                          <strong className="text-slate-100">Độ tuổi quy định:</strong> Sinh viên đi khám phải từ <strong className="text-emerald-300">đủ 18 tuổi trở lên</strong> (tính đến ngày khám). Đối với sinh viên chưa đủ 18 tuổi dự kiến khám vào ngày <strong className="text-amber-300 font-mono">12/12/2026</strong>.
                        </p>
                      </div>

                      <div className="p-4 rounded-lg bg-[#0B1120] border border-slate-800 flex items-start gap-3">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <p className="leading-relaxed">
                          <strong className="text-slate-100">Phiếu khám sức khỏe toàn dân:</strong> Ghi đầy đủ thông tin trong Phiếu khám sức khỏe toàn dân (bao gồm cả <strong className="text-cyan-300">số hồ sơ do Bệnh viện cung cấp</strong> trong file đính kèm).
                        </p>
                      </div>

                      <div className="p-4 rounded-lg bg-[#0B1120] border border-amber-500/35 flex items-start gap-3">
                        <Smartphone className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                        <div className="space-y-1 leading-relaxed">
                          <p>
                            <strong className="text-amber-300">Khai báo UMC Care (trước ngày khám 01 ngày):</strong> Cài đặt ứng dụng <strong className="text-slate-100">UMC Care</strong> và khai báo bệnh sử trước ngày khám 01 ngày.
                          </p>
                          <p className="text-xs text-slate-400">
                            Đăng nhập UMC Care → Chức năng → Khảo sát → Khai thác thông tin trước khám sức khỏe toàn dân → Thực hiện khảo sát và ký tên → Chụp màn hình đã thực hiện.
                          </p>
                        </div>
                      </div>

                      <div className="p-4 rounded-lg bg-[#0B1120] border border-slate-800 flex items-start gap-3">
                        <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                        <p className="leading-relaxed">
                          <strong className="text-slate-100">Xem kết quả khám sức khỏe:</strong> Tra cứu trên app <strong className="text-cyan-300">Công dân số</strong> hoặc <strong className="text-cyan-300">VNeID</strong> sau ngày khám <strong className="text-slate-100 font-mono">05–07 ngày</strong>.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-800 text-xs sm:text-sm text-slate-400 italic">
                    Đề nghị sinh viên tham gia khám theo thông báo và thực hiện theo hướng dẫn. Trân trọng./.
                  </div>
                </div>

                {/* Right Column: Drive Folder & UMC Care Step-by-step */}
                <aside className="lg:col-span-5 space-y-5">
                  <div className="bg-[#111A2E] border border-emerald-500/35 rounded-xl p-6 space-y-4">
                    <div className="flex items-center gap-2 text-emerald-300">
                      <FolderOpen className="w-5 h-5" />
                      <h3 className="font-heading text-xl font-bold text-slate-50">
                        File lịch &amp; Số hồ sơ
                      </h3>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                      Tra cứu <strong className="text-emerald-300">số hồ sơ</strong> trên Drive Trường Dược và xem văn bản gốc <strong className="text-slate-100">5470/TB-ĐHYD</strong> trước khi đi khám.
                    </p>
                    <div className="space-y-2.5">
                      <HoverPreviewCard
                        url="https://drive.google.com/drive/folders/1JO21hLrWifHsRa1SYIfMRW8W848sn9IJ?usp=drive_link"
                        label="Thư mục Drive: Số hồ sơ & Lịch khám sức khỏe (2026–2027)"
                      >
                        <a
                          href="https://drive.google.com/drive/folders/1JO21hLrWifHsRa1SYIfMRW8W848sn9IJ?usp=drive_link"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-xs sm:text-sm font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-lg transition-colors shadow-sm"
                        >
                          <span>Mở thư mục Drive Số hồ sơ</span>
                          <ExternalLink className="w-4 h-4 shrink-0" />
                        </a>
                      </HoverPreviewCard>

                      <a
                        href={PHARMACY_HEALTH_CHECKUP_PDF}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-cyan-300 bg-[#0B1120] hover:bg-[#131C31] border border-cyan-500/35 rounded-lg transition-colors"
                      >
                        <FileText className="w-4 h-4 shrink-0" />
                        <span>Xem Thông báo 5470/TB-ĐHYD (.pdf)</span>
                        <Download className="w-3.5 h-3.5 shrink-0" />
                      </a>

                      <a
                        href={PHARMACY_HEALTH_RECORDS_PDF}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-emerald-300 bg-[#0B1120] hover:bg-[#131C31] border border-emerald-500/35 rounded-lg transition-colors"
                      >
                        <FileText className="w-4 h-4 shrink-0" />
                        <span>Xem Danh sách Số hồ sơ KSK (.pdf)</span>
                        <Download className="w-3.5 h-3.5 shrink-0" />
                      </a>
                    </div>
                  </div>

                  <div className="bg-[#0E1525] border border-slate-800 rounded-xl p-6 space-y-4">
                    <div className="flex items-center gap-2 text-amber-300">
                      <Smartphone className="w-5 h-5" />
                      <h3 className="font-heading text-lg font-bold text-slate-50">
                        Các bước khai báo UMC Care
                      </h3>
                    </div>
                    <p className="text-xs text-slate-400">
                      Thực hiện <strong className="text-amber-300">trước ngày khám 01 ngày</strong>:
                    </p>
                    <ol className="space-y-2.5 text-xs sm:text-sm">
                      {[
                        'Đăng nhập ứng dụng UMC Care',
                        'Chọn mục Chức năng',
                        'Chọn Khảo sát',
                        'Chọn Khai thác thông tin trước khám sức khỏe toàn dân',
                        'Thực hiện khảo sát và ký tên xác nhận',
                        'Chụp màn hình đã thực hiện để đối chiếu khi đi khám',
                      ].map((step, idx) => (
                        <li
                          key={step}
                          className="flex items-start gap-2.5 p-2.5 rounded-lg bg-[#0B1120] border border-slate-800/90 text-slate-200"
                        >
                          <span className="w-5 h-5 rounded bg-amber-400/15 border border-amber-400/40 text-amber-300 font-mono text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                            {idx + 1}
                          </span>
                          <span className="leading-snug">{step}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                </aside>
              </div>
            </div>
          )}

          {/* SUB-SECTION 2: BẢO HIỂM Y TẾ (BHYT) */}
          {bhytSubTab === 'bhyt' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-7 bg-[#0E1525] border border-slate-800 rounded-xl p-6 sm:p-8 space-y-6">
                <div>
                  <p className="text-xs uppercase tracking-widest text-cyan-400 font-semibold">
                    Thông báo từ CVHT (Thầy Nguyễn Thanh Minh) · Hạn 16:00 ngày 20/03/2026
                  </p>
                  <h2 className="mt-1 font-heading text-2xl sm:text-3xl font-bold text-slate-50">
                    Đăng ký mua BHYT đợt 9 tháng (01/04 – 31/12/2026)
                  </h2>
                  <p className="mt-2 text-sm text-slate-300">
                    Dành cho các bạn chưa đăng ký mua BHYT các đợt trước tại trường hoặc thẻ BHYT sắp hết hạn. Bắt buộc hoàn thành đủ cả 2 bước dưới đây.
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="p-4 border border-slate-800 bg-[#0B1120] rounded-lg">
                    <p className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
                      Bước 1 · Điền Form đăng ký trực tuyến
                    </p>
                    <p className="mt-1 text-sm text-slate-300">
                      Điền đầy đủ thông tin cá nhân trên biểu mẫu Microsoft Forms của nhà trường.
                    </p>
                    <a
                      href="https://forms.office.com/r/KMcXuG6ytD"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-md"
                    >
                      <span>Mở Form đăng ký BHYT</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>

                  <div className="p-4 border border-slate-800 bg-[#0B1120] rounded-lg space-y-3">
                    <p className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
                      Bước 2 · Chuyển khoản đóng tiền (473.850 VNĐ)
                    </p>
                    <p className="text-sm text-slate-300">
                      Chủ tài khoản: <strong className="text-slate-100">Đại học Y Dược Thành phố Hồ Chí Minh</strong>
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="p-3 bg-[#070B14] border border-slate-800 rounded-md flex items-center justify-between gap-2">
                        <div>
                          <p className="font-semibold text-slate-100">Vietcombank · CN Sài Thành</p>
                          <p className="font-mono text-sm text-cyan-300 mt-0.5">0511000099999</p>
                        </div>
                        <CopyInlineButton text="0511000099999" />
                      </div>
                      <div className="p-3 bg-[#070B14] border border-slate-800 rounded-md flex items-center justify-between gap-2">
                        <div>
                          <p className="font-semibold text-slate-100">Vietinbank · Chi nhánh 5</p>
                          <p className="font-mono text-sm text-cyan-300 mt-0.5">112000093351</p>
                        </div>
                        <CopyInlineButton text="112000093351" />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="text-xs sm:text-sm text-slate-400 space-y-1.5 pt-2 border-t border-slate-800">
                  <p>
                    <strong className="text-slate-200">Sử dụng thẻ:</strong> Cơ quan BHXH không cấp thẻ giấy; sinh viên dùng ảnh thẻ BHYT trên ứng dụng <span className="font-semibold text-slate-200">VssID</span> khi đi khám chữa bệnh.
                  </p>
                  <p>
                    <strong className="text-slate-200">Hỗ trợ lỗi:</strong> {CONTACTS.studentAffairs.name} · ĐT{' '}
                    <span className="font-mono text-slate-200">{CONTACTS.studentAffairs.phone}</span> · {CONTACTS.studentAffairs.email} ({CONTACTS.studentAffairs.location}).
                  </p>
                  <a
                    href="https://drive.google.com/file/d/1-IbVzeG8VsePvVnKFooDHuR6OU9IpaOf/view?usp=drive_link"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 pt-1 text-xs font-medium text-cyan-400 hover:underline"
                  >
                    <span>Xem công văn 521-THONG BAO.DANG KY MUA BHYT NH 25-26</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              {/* Interactive BHYT Syntax Generator */}
              <aside className="lg:col-span-5 bg-[#111A2E] border border-slate-800 rounded-xl p-6 space-y-4">
                <div className="flex items-center gap-2 text-cyan-400">
                  <ShieldCheck className="w-5 h-5" />
                  <h3 className="font-heading text-xl font-bold text-slate-50">
                    Tạo nhanh cú pháp chuyển khoản BHYT
                  </h3>
                </div>
                <p className="text-xs text-slate-400">
                  Điền MSSV và Họ tên không dấu để tạo chính xác nội dung chuyển khoản theo quy định của nhà trường.
                </p>

                <div className="space-y-3">
                  <label className="block">
                    <span className="text-xs font-medium text-slate-300">Mã số sinh viên (MSSV)</span>
                    <input
                      type="text"
                      value={mssv}
                      onChange={(e) => setMssv(e.target.value)}
                      className="mt-1 w-full px-3 py-2 text-sm font-mono bg-[#070B14] border border-slate-700 text-slate-100 rounded-md focus:outline-none focus:border-cyan-400"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-slate-300">Họ và tên (không dấu)</span>
                    <input
                      type="text"
                      value={studentName}
                      onChange={(e) => setStudentName(e.target.value)}
                      className="mt-1 w-full px-3 py-2 text-sm bg-[#070B14] border border-slate-700 text-slate-100 rounded-md focus:outline-none focus:border-cyan-400"
                    />
                  </label>
                </div>

                <div className="p-3.5 bg-[#070B14] border border-slate-800 rounded-lg space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-400">Nội dung chuyển khoản:</span>
                    <CopyInlineButton text={transferSyntax} label="Chép nội dung" />
                  </div>
                  <p className="font-mono text-sm font-semibold text-cyan-300 break-all">
                    {transferSyntax}
                  </p>
                  <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
                    <span>Số tiền: <strong className="font-mono text-slate-100">473850</strong></span>
                    <CopyInlineButton text="473850" label="Chép số tiền" />
                  </div>
                </div>
              </aside>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: ĐIỂM RÈN LUYỆN & SINH VIÊN 5 TỐT (Tách riêng 2 phân mục rõ ràng) */}
      {activeTab === 'drl' && (
        <div className="space-y-6">
          {/* Sub-section Switcher: Clearly separate Điểm rèn luyện vs Sinh viên 5 Tốt */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#0E1525] p-2 rounded-2xl border border-slate-800">
            <button
              type="button"
              onClick={() => setDrlSubTab('drl')}
              className={`flex items-center justify-between gap-3 px-4 py-3.5 rounded-xl text-left transition-all cursor-pointer ${
                drlSubTab === 'drl'
                  ? 'bg-cyan-400/15 border border-cyan-400/60 shadow-md'
                  : 'bg-[#0B1120] border border-transparent hover:border-slate-700'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`p-2 rounded-lg shrink-0 ${
                    drlSubTab === 'drl'
                      ? 'bg-cyan-400 text-slate-950'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  <ClipboardList className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p
                    className={`text-sm font-bold truncate ${
                      drlSubTab === 'drl' ? 'text-cyan-300' : 'text-slate-200'
                    }`}
                  >
                    1. Chấm Điểm rèn luyện (HK1 2026–2027)
                  </p>
                  <p className="text-xs text-slate-400 truncate">
                    Thông báo, bảng tính điểm, danh sách 47 hoạt động &amp; mẫu minh chứng
                  </p>
                </div>
              </div>
              <span className="shrink-0 text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                5 tài liệu
              </span>
            </button>

            <button
              type="button"
              onClick={() => setDrlSubTab('sv5t')}
              className={`flex items-center justify-between gap-3 px-4 py-3.5 rounded-xl text-left transition-all cursor-pointer ${
                drlSubTab === 'sv5t'
                  ? 'bg-yellow-400/15 border border-yellow-400/60 shadow-md'
                  : 'bg-[#0B1120] border border-transparent hover:border-slate-700'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`p-2 rounded-lg shrink-0 ${
                    drlSubTab === 'sv5t'
                      ? 'bg-yellow-400 text-slate-950'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  <Award className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p
                    className={`text-sm font-bold truncate ${
                      drlSubTab === 'sv5t' ? 'text-yellow-300' : 'text-slate-200'
                    }`}
                  >
                    2. Danh hiệu &ldquo;Sinh viên 5 Tốt&rdquo; Trường Dược
                  </p>
                  <p className="text-xs text-slate-400 truncate">
                    5 tiêu chí xét chọn, mốc nộp hồ sơ &amp; giấy xác nhận cấp Trường
                  </p>
                </div>
              </div>
              <span className="shrink-0 text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                Hồ sơ SV5T
              </span>
            </button>
          </div>

          {/* SUB-SECTION 1: ĐIỂM RÈN LUYỆN (2-column: Left Essential Files Column + Right Active Viewer) */}
          {drlSubTab === 'drl' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* LEFT COLUMN: Cột các file & công cụ cần thiết để lựa chọn nhanh */}
              <aside className="lg:col-span-4 lg:sticky lg:top-20 space-y-4">
                <div className="bg-[#0E1525] border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3 shadow-lg">
                  <div className="pb-3 border-b border-slate-800 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <FolderOpen className="w-4 h-4 text-cyan-400 shrink-0" />
                      <h2 className="text-xs uppercase tracking-widest font-bold text-cyan-300">
                        Các file &amp; mục cần thiết
                      </h2>
                    </div>
                    <span className="text-[10px] font-mono text-slate-400">Chọn để xem</span>
                  </div>

                  <div className="space-y-2">
                    {[
                      {
                        id: 'notice' as const,
                        title: 'Thông báo & Link Forms ĐRL',
                        desc: 'Thời hạn 27/11–29/11, Forms từng khối lớp & tạo tên file PDF',
                        badge: 'Khẩn',
                        badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
                        icon: Bell,
                        activeRing: 'border-cyan-400 bg-cyan-950/35',
                      },
                      {
                        id: 'activities' as const,
                        title: 'Tổng hợp Hoạt động cấp Trường',
                        desc: 'Bảng Excel 47 chương trình (11 CLB/Đơn vị) & link điểm danh',
                        badge: '.xlsx',
                        badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
                        icon: FileSpreadsheet,
                        activeRing: 'border-emerald-400 bg-emerald-950/35',
                      },
                      {
                        id: 'guide' as const,
                        title: 'Bảng Hướng dẫn Chấm ĐRL',
                        desc: 'Quy đổi điểm 5 lĩnh vực (100đ) theo QĐ 1714/QĐ-ĐHYD',
                        badge: 'QĐ 1714',
                        badgeColor: 'bg-[#39FF14]/15 text-[#39FF14] border-[#39FF14]/40',
                        icon: ShieldCheck,
                        activeRing: 'border-[#39FF14] bg-[#39FF14]/10',
                      },
                      {
                        id: 'template' as const,
                        title: 'Mẫu File Minh Chứng & Quy định',
                        desc: 'Mẫu bảng Word 5 cột, 6 quy tắc chụp ảnh GCN & đặt tên file',
                        badge: '.docx',
                        badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
                        icon: FileText,
                        activeRing: 'border-amber-400 bg-amber-950/35',
                      },
                      {
                        id: 'links' as const,
                        title: 'Form Đóng góp & Tài liệu D25B',
                        desc: 'Form chia sẻ hoạt động cho lớp D25B & quy trình cộng điểm',
                        badge: 'Lớp D25B',
                        badgeColor: 'bg-slate-800 text-slate-300 border-slate-700',
                        icon: ExternalLink,
                        activeRing: 'border-cyan-400 bg-cyan-950/35',
                      },
                    ].map((item) => {
                      const Icon = item.icon;
                      const isActive = selectedDrlFile === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setSelectedDrlFile(item.id)}
                          className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer flex items-start gap-3 ${
                            isActive
                              ? `${item.activeRing} shadow-md`
                              : 'bg-[#0B1120] border-slate-800 hover:border-slate-700 hover:bg-[#111A2E]'
                          }`}
                        >
                          <span
                            className={`p-2 rounded-lg shrink-0 mt-0.5 ${
                              isActive
                                ? 'bg-slate-950/80 text-cyan-300 border border-slate-700'
                                : 'bg-slate-900 text-slate-400'
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                          </span>
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`text-xs sm:text-sm font-bold leading-snug ${
                                  isActive ? 'text-slate-50' : 'text-slate-200'
                                }`}
                              >
                                {item.title}
                              </span>
                              <span
                                className={`text-[10px] font-mono px-1.5 py-0.5 rounded border shrink-0 ${item.badgeColor}`}
                              >
                                {item.badge}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-400 leading-snug">{item.desc}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Quick 1-click Raw Downloads / Direct Links */}
                  <div className="pt-3 border-t border-slate-800 space-y-2">
                    <p className="text-[11px] uppercase tracking-wider font-semibold text-slate-400">
                      Mở nhanh file gốc &amp; nộp bài:
                    </p>
                    <a
                      href="https://forms.cloud.microsoft/r/BxgkvkGrrT"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full inline-flex items-center justify-between px-3 py-2 rounded-lg bg-gradient-to-r from-cyan-400 to-teal-400 hover:from-cyan-300 hover:to-teal-300 text-slate-950 text-xs font-bold transition-colors"
                    >
                      <span>Mở Form Chấm ĐRL D25B</span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    </a>
                    <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                      <a
                        href="/assets/aistudio/1._THO_NG_BA_O_CHA__M__RL_HK1_2026-2027_9e978317.pdf"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1.5 rounded-lg bg-[#0B1120] hover:bg-[#131C31] border border-slate-800 hover:border-cyan-500/40 text-slate-200 flex items-center justify-between gap-1"
                      >
                        <span className="truncate">Thông báo PDF</span>
                        <Download className="w-3 h-3 text-cyan-400 shrink-0" />
                      </a>
                      <a
                        href="/assets/aistudio/BA_NG_HU_O__NG_DA__N_CHA__M__IE__M_RE_N_LUYE__N_-_BA_NG_HU_O__NG_DA__N_update_fa2fcdb7.pdf"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1.5 rounded-lg bg-[#0B1120] hover:bg-[#131C31] border border-slate-800 hover:border-[#39FF14]/40 text-slate-200 flex items-center justify-between gap-1"
                      >
                        <span className="truncate">Bảng điểm PDF</span>
                        <Download className="w-3 h-3 text-[#39FF14] shrink-0" />
                      </a>
                      <a
                        href="https://umpedu-my.sharepoint.com/:x:/g/personal/doanhoikhoaduoc_ump_edu_vn/IQCkLVT7m6QtTaX7CbRjbvD4Ab85Apadth3bQhDaE3J6JBs?e=DdeNvR"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1.5 rounded-lg bg-[#0B1120] hover:bg-[#131C31] border border-slate-800 hover:border-emerald-400/40 text-slate-200 flex items-center justify-between gap-1"
                      >
                        <span className="truncate">DS Hoạt động (.xlsx)</span>
                        <ExternalLink className="w-3 h-3 text-emerald-400 shrink-0" />
                      </a>
                      <a
                        href="https://umpedu-my.sharepoint.com/:w:/g/personal/doanhoikhoaduoc_ump_edu_vn/ERP9PqaAvkxKt_rLG1TMI3UBuVQ2XK1v56OMiUZka7lGbA?e=8WwJee"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1.5 rounded-lg bg-[#0B1120] hover:bg-[#131C31] border border-slate-800 hover:border-amber-400/40 text-slate-200 flex items-center justify-between gap-1"
                      >
                        <span className="truncate">Mẫu Minh Chứng (.docx)</span>
                        <ExternalLink className="w-3 h-3 text-amber-400 shrink-0" />
                      </a>
                    </div>
                  </div>
                </div>
              </aside>

              {/* RIGHT COLUMN: Focused Viewer for the Selected File/Section */}
              <div className="lg:col-span-8 min-w-0">
                {selectedDrlFile === 'notice' && (
                  <section className="bg-gradient-to-br from-[#0F1D38] via-[#0E1525] to-[#0A0F1D] border-2 border-cyan-500/40 rounded-2xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-80 h-80 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

                    <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-700/80">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-1 text-xs font-semibold uppercase tracking-wider rounded-md bg-amber-500/20 text-amber-300 border border-amber-500/40 animate-pulse">
                          Thông báo khẩn · Đang mở chấm
                        </span>
                        <span className="text-xs text-slate-400">BCH Đoàn – Hội Trường Dược</span>
                      </div>
                      <span className="font-mono text-xs text-cyan-300 bg-cyan-950/60 px-3 py-1 rounded-full border border-cyan-500/30">
                        07h00 27/11/2026 – 17h00 29/11/2026
                      </span>
                    </div>

                    <div className="mt-5 space-y-4">
                      <h2 className="font-heading text-2xl sm:text-3xl font-bold text-slate-50 leading-tight">
                        Triển khai Chấm Điểm rèn luyện Học kỳ 1 Năm học 2026–2027
                      </h2>

                      <div className="p-4 sm:p-5 rounded-xl bg-[#090E1A]/85 border border-slate-700/80 space-y-3 text-xs sm:text-sm text-slate-300 leading-relaxed">
                        <p className="font-medium text-slate-200">Thân gửi các bạn sinh viên,</p>
                        <p>
                          Ban Chấp Hành Đoàn – Hội Trường Dược xin thông báo về việc triển khai chấm điểm rèn luyện HK1 năm học 2026–2027. Thông tin chi tiết về nội dung, hình thức và hướng dẫn chấm điểm được đính kèm trong file thông báo. Các bạn vui lòng đọc kỹ hướng dẫn và thực hiện chấm điểm theo đúng quy định.
                        </p>
                        <div className="space-y-1.5 font-medium text-slate-200 pt-1">
                          <p className="text-cyan-300 font-semibold">Một số lưu ý quan trọng:</p>
                          <ul className="list-disc pl-5 space-y-1 text-slate-300">
                            <li>
                              <strong className="text-slate-100">Thời gian chấm qua forms:</strong> Từ{' '}
                              <span className="text-amber-300 font-mono font-semibold">07h00 ngày 27/11/2026</span> đến{' '}
                              <span className="text-amber-300 font-mono font-semibold">17h00 ngày 29/11/2026</span>.
                            </li>
                            <li>
                              <strong className="text-slate-100">Thời gian ghi nhận hoạt động HK1:</strong>{' '}
                              <span className="font-mono text-cyan-300">04/05/2026 – 15/11/2026</span>.
                            </li>
                            <li>
                              <strong className="text-slate-100">Chọn đúng khối lớp:</strong> Sinh viên cần lựa chọn đúng biểu mẫu Microsoft Forms tương ứng với khối lớp mình đang theo học trước khi tiến hành kê khai thông tin.
                            </li>
                            <li>
                              <strong className="text-amber-300">Kiểm tra thông tin kỹ:</strong> Vui lòng kiểm tra kỹ các thông tin đã kê khai trước khi gửi biểu mẫu. Trường hợp điền sai Forms, sinh viên tự chịu trách nhiệm và BCH Đoàn – Hội Trường Dược không hỗ trợ chuyển hoặc khôi phục dữ liệu giữa các biểu mẫu.
                            </li>
                            <li>
                              <strong className="text-slate-100">Điểm học tập &amp; thưởng:</strong> Sẽ được BCH Trường Dược cộng sau khi có bảng điểm chính thức từ đào tạo.
                            </li>
                          </ul>
                        </div>
                        <p className="pt-2 text-slate-400 italic">
                          Đề nghị các bạn chủ động theo dõi thông báo, thực hiện chấm điểm trong thời gian quy định và tránh để sát thời hạn mới hoàn thành nhằm hạn chế các sai sót phát sinh. Chúc các bạn hoàn thành tốt đợt chấm điểm rèn luyện!
                        </p>
                        <p className="text-right text-xs font-semibold text-slate-300">
                          Trân trọng,<br />Ban Chấp Hành Đoàn – Hội Trường Dược.
                        </p>
                      </div>

                      {/* Main Actions Row */}
                      <div className="pt-2 flex flex-wrap items-center gap-3">
                        <a
                          href="https://forms.cloud.microsoft/r/BxgkvkGrrT"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-cyan-400 to-teal-400 text-slate-950 text-sm font-bold shadow-lg shadow-cyan-500/20 hover:from-cyan-300 hover:to-teal-300 transition-all hover:scale-[1.02] cursor-pointer"
                        >
                          <span>Mở Form Chấm ĐRL DCQ2025 (D25B)</span>
                          <ExternalLink className="w-4 h-4" />
                        </a>

                        <a
                          href="/assets/aistudio/1._THO_NG_BA_O_CHA__M__RL_HK1_2026-2027_9e978317.pdf"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-[#131C31] hover:bg-[#1A2642] text-slate-100 text-xs sm:text-sm font-medium border border-slate-700 hover:border-cyan-400/50 transition-colors"
                        >
                          <FileText className="w-4 h-4 text-cyan-400" />
                          <span>Xem File Thông báo PDF gốc</span>
                          <Download className="w-3.5 h-3.5 text-slate-400" />
                        </a>
                      </div>

                      {/* Other Class Forms Grid */}
                      <div className="mt-4 p-4 rounded-xl bg-[#0B1120] border border-slate-800 space-y-2.5">
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                          Biểu mẫu Microsoft Forms theo từng khối lớp:
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                          {DRL_CLASS_FORMS.map((f) => (
                            <a
                              key={f.classId}
                              href={f.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={`p-2.5 rounded-lg border transition-colors flex items-center justify-between gap-2 ${
                                f.isCurrentClass
                                  ? 'bg-cyan-950/40 border-cyan-500/50 text-cyan-300 font-semibold'
                                  : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:border-slate-700'
                              }`}
                            >
                              <span className="truncate">{f.label}</span>
                              <ExternalLink className="w-3 h-3 shrink-0" />
                            </a>
                          ))}
                        </div>
                      </div>

                      {/* Syntax & File Naming Generator Tool */}
                      <div className="mt-4 p-4 sm:p-5 rounded-xl bg-amber-950/20 border border-amber-500/30 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                            <h3 className="text-xs sm:text-sm font-bold text-amber-300">
                              Quy định đặt tên file minh chứng PDF (Nộp ở cuối Forms)
                            </h3>
                          </div>
                          <span className="text-[11px] font-medium text-rose-400 bg-rose-950/50 px-2 py-0.5 rounded border border-rose-500/30">
                            Sai cú pháp trừ 2 điểm tổng
                          </span>
                        </div>

                        <p className="text-xs text-slate-300">
                          Cú pháp chuẩn:{' '}
                          <strong className="font-mono text-cyan-300">
                            Tổ - MSSV - Họ và tên - Lớp - Ngày tháng năm sinh
                          </strong>{' '}
                          (Tổ lấy đúng 2 chữ số). Chỉnh các ô bên dưới để sao chép chuẩn 100%:
                        </p>

                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                          <div>
                            <label className="block text-[11px] text-slate-400 mb-1">Tổ (2 số)</label>
                            <input
                              type="text"
                              value={drlTo}
                              onChange={(e) => setDrlTo(e.target.value)}
                              placeholder="01"
                              className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-slate-100 font-mono text-xs focus:border-cyan-400 focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-slate-400 mb-1">MSSV</label>
                            <input
                              type="text"
                              value={drlMssv}
                              onChange={(e) => setDrlMssv(e.target.value)}
                              placeholder="511250001"
                              className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-slate-100 font-mono text-xs focus:border-cyan-400 focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-slate-400 mb-1">Họ và tên</label>
                            <input
                              type="text"
                              value={drlName}
                              onChange={(e) => setDrlName(e.target.value)}
                              placeholder="Nguyễn Văn A"
                              className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-slate-100 text-xs focus:border-cyan-400 focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-slate-400 mb-1">Lớp</label>
                            <input
                              type="text"
                              value={drlClass}
                              onChange={(e) => setDrlClass(e.target.value)}
                              placeholder="D25"
                              className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-slate-100 font-mono text-xs focus:border-cyan-400 focus:outline-none"
                            />
                          </div>
                          <div className="col-span-2 sm:col-span-1">
                            <label className="block text-[11px] text-slate-400 mb-1">
                              Ngày sinh (DDMMYYYY)
                            </label>
                            <input
                              type="text"
                              value={drlDob}
                              onChange={(e) => setDrlDob(e.target.value)}
                              placeholder="07052000"
                              className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-slate-100 font-mono text-xs focus:border-cyan-400 focus:outline-none"
                            />
                          </div>
                        </div>

                        <div className="p-2.5 rounded-lg bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-3">
                          <span className="font-mono text-xs text-amber-200 select-all break-all">
                            {drlFileName}
                          </span>
                          <CopyInlineButton text={drlFileName} label="Sao chép tên file" />
                        </div>
                      </div>
                    </div>
                  </section>
                )}

                {selectedDrlFile === 'activities' && <DrlActivityListSection />}

                {selectedDrlFile === 'guide' && <DrlScoringGuideSection />}

                {selectedDrlFile === 'template' && (
                  <DrlProofTemplateSection
                    onJumpToActivities={() => setSelectedDrlFile('activities')}
                    onJumpToGuide={() => setSelectedDrlFile('guide')}
                  />
                )}

                {selectedDrlFile === 'links' && (
                  <section className="bg-[#0E1525] border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6">
                    <div>
                      <p className="text-xs uppercase tracking-widest text-cyan-400 font-semibold">
                        Tài liệu &amp; Biểu mẫu ĐRL · Lớp D25B
                      </p>
                      <h2 className="mt-1 font-heading text-2xl sm:text-3xl font-bold text-slate-50">
                        Form đóng góp, Danh sách hoạt động &amp; Quy trình
                      </h2>
                      <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                        Nếu bạn có thông tin về các chương trình, hội thảo, hoạt động tình nguyện cộng điểm rèn luyện, hãy điền vào Form để chia sẻ chung cho cả lớp D25B cùng tham gia.
                      </p>
                    </div>

                    <div className="divide-y divide-slate-800 border-t border-slate-800">
                      {DRL_LINKS.map((item) => (
                        <a
                          key={item.url}
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="py-3.5 flex items-center justify-between gap-4 group"
                        >
                          <span className="text-sm font-medium text-slate-200 group-hover:text-cyan-300">
                            {item.label}
                          </span>
                          <ExternalLink className="w-4 h-4 text-slate-500 group-hover:text-cyan-400 shrink-0" />
                        </a>
                      ))}
                    </div>

                    <div className="space-y-4">
                      {DRL_GUIDES.map((guide) => (
                        <div
                          key={guide.id}
                          className="p-4 bg-[#0B1120] border border-slate-800 rounded-xl space-y-2.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-sm font-bold text-slate-100">{guide.title}</h3>
                            <span className="text-[11px] font-mono text-cyan-400 shrink-0">
                              {guide.badge}
                            </span>
                          </div>
                          <ul className="space-y-1.5 text-xs sm:text-sm text-slate-300 leading-relaxed list-disc pl-5">
                            {guide.items.map((item, idx) => (
                              <li key={idx}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </div>
            </div>
          )}

          {/* SUB-SECTION 2: SINH VIÊN 5 TỐT (Dedicated Clean View) */}
          {drlSubTab === 'sv5t' && (
            <section className="bg-[#0E1525] border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6 shadow-xl">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-800">
                <div>
                  <p className="text-xs uppercase tracking-widest text-yellow-400 font-semibold">
                    Tuổi trẻ Trường Dược · Năm học 2025–2026
                  </p>
                  <h2 className="mt-1 font-heading text-2xl sm:text-3xl font-bold text-slate-50">
                    Xét chọn danh hiệu &ldquo;Sinh viên 5 Tốt&rdquo; Trường Dược
                  </h2>
                </div>
                <span className="font-mono text-xs text-yellow-300 bg-yellow-500/10 border border-yellow-400/30 px-3 py-1.5 rounded-full self-start md:self-auto">
                  Hạn nộp: 18/09/2026 – 28/09/2026
                </span>
              </div>

              {/* 5 Criteria Visual Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {[
                  { name: '1. Đạo đức tốt', desc: 'ĐRL cao, không vi phạm quy chế & tích cực hoạt động chính trị.' },
                  { name: '2. Học tập tốt', desc: 'Điểm TB tích lũy đạt chuẩn, tham gia NCKH / hội thảo học thuật.' },
                  { name: '3. Thể lực tốt', desc: 'Đạt danh hiệu Sinh viên Khỏe hoặc tham gia giải thể thao.' },
                  { name: '4. Tình nguyện tốt', desc: 'Tham gia đủ ngày tình nguyện / chiến dịch cộng đồng, hiến máu.' },
                  { name: '5. Hội nhập tốt', desc: 'Ngoại ngữ đạt chuẩn & tham gia hoạt động giao lưu quốc tế / kỹ năng.' },
                ].map((c) => (
                  <div
                    key={c.name}
                    className="p-3.5 rounded-xl bg-[#0B1120] border border-slate-800 space-y-1.5"
                  >
                    <p className="text-xs font-bold text-yellow-300">{c.name}</p>
                    <p className="text-[11px] text-slate-300 leading-relaxed">{c.desc}</p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-7 p-5 rounded-xl bg-[#0B1120] border border-slate-800 space-y-3 text-xs sm:text-sm text-slate-300 leading-relaxed">
                  <h3 className="text-sm font-bold text-slate-100">
                    Thông tin nộp hồ sơ &amp; lưu ý quan trọng
                  </h3>
                  <ul className="space-y-2 list-disc pl-5">
                    <li>
                      <strong className="text-slate-100">Thời gian nộp:</strong> 08:00 – 17:00 từ{' '}
                      <span className="font-mono text-cyan-300">18/09/2026 – 28/09/2026</span> (trừ Thứ 7 &amp; Chủ nhật).
                    </li>
                    <li>
                      <strong className="text-slate-100">Địa điểm nộp:</strong> Văn phòng Đoàn – Hội Trường Dược (41–43 Đinh Tiên Hoàng, P. Sài Gòn, TP.HCM).
                    </li>
                    <li>
                      <strong className="text-amber-300">Chuẩn bị hồ sơ sớm:</strong> Việc đề xuất biểu mẫu và xin bảng điểm có thể mất 4–6 ngày nên sinh viên cần chuẩn bị trước; giấy xác nhận sau khi duyệt sẽ được đăng lên Drive chậm nhất sau 03 ngày.
                    </li>
                  </ul>
                </div>

                <div className="lg:col-span-5 flex flex-col gap-3">
                  <a
                    href="https://docs.google.com/document/d/124E602jfVBZIPRaMKQLOqfpLFiAy5DbLs877umhmWE4/edit?usp=sharing"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-4 rounded-xl bg-[#0B1120] hover:bg-[#131C31] border border-slate-800 hover:border-yellow-400/50 transition-colors flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-xs font-mono text-yellow-400">Văn bản tiêu chuẩn</p>
                      <p className="text-sm font-semibold text-slate-100 mt-0.5">
                        Bộ tiêu chí xét chọn Sinh viên 5 Tốt
                      </p>
                    </div>
                    <ExternalLink className="w-4 h-4 text-yellow-400 shrink-0" />
                  </a>
                  <a
                    href="https://docs.google.com/document/d/18T4O5dlNvtEDxJbXoi8by1mVyTobIQU2/edit?usp=sharing&ouid=105633943479691261981&rtpof=true&sd=true"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-4 rounded-xl bg-[#0B1120] hover:bg-[#131C31] border border-slate-800 hover:border-cyan-400/50 transition-colors flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-xs font-mono text-cyan-400">Biểu mẫu &amp; Tra cứu</p>
                      <p className="text-sm font-semibold text-slate-100 mt-0.5">
                        Mẫu &amp; Tra cứu giấy xác nhận hoạt động cấp Trường
                      </p>
                    </div>
                    <ExternalLink className="w-4 h-4 text-cyan-400 shrink-0" />
                  </a>
                </div>
              </div>
            </section>
          )}
        </div>
      )}

      {/* TAB 5: TỔ CHỨC LỚP & VĂN BẢN ĐẦU KHÓA */}
      {activeTab === 'admin' && (
        <div className="space-y-8">
          {/* Migrated & Archived School/Class Notices (Click-to-Expand Full Content) */}
          <section className="bg-[#0E1525] border border-slate-800 rounded-xl overflow-hidden">
            <div className="p-6 border-b border-slate-800">
              <p className="text-xs uppercase tracking-widest text-cyan-400 font-semibold">
                Thông báo Trường – Lớp &amp; Lưu trữ Học vụ (Nguồn đầy đủ từ Site)
              </p>
              <h2 className="mt-1 font-heading text-2xl font-bold text-slate-50">
                Tổng hợp Thông báo, Quy định ĐKHP &amp; Hoạt động Trường Dược
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm text-slate-400">
                Các mốc deadline quá hạn và thông báo sinh hoạt trường – lớp được phân bổ và lưu trữ đầy đủ tại đây. Bấm vào từng mục để mở toàn bộ nội dung chi tiết.
              </p>
            </div>

            <div className="divide-y divide-slate-800">
              {SCHOOL_NOTICES.map((notice) => {
                const isOpen = expandedNoticeIds.includes(notice.id);
                return (
                  <div key={notice.id} className="transition-colors">
                    <button
                      type="button"
                      onClick={() => toggleNotice(notice.id)}
                      className="w-full text-left p-5 sm:p-6 flex items-start justify-between gap-4 hover:bg-[#131C31]/70 transition-colors cursor-pointer"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-semibold text-cyan-400">
                            {notice.category}
                          </span>
                          <span className="text-slate-600">·</span>
                          <span className="font-mono text-amber-300">
                            {notice.dateLabel}
                          </span>
                          <span className="text-slate-600">·</span>
                          <span className="text-slate-400">{notice.audience}</span>
                        </div>
                        <h3 className="text-base sm:text-lg font-bold text-slate-50">
                          {notice.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                          {notice.summary}
                        </p>
                      </div>

                      <span className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-cyan-400 shrink-0">
                        <span>{isOpen ? 'Thu gọn' : 'Mở đầy đủ'}</span>
                        {isOpen ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </span>
                    </button>

                    {isOpen && (
                      <div className="px-5 sm:px-6 pb-6 pt-3 bg-[#0B1120]/80 border-t border-slate-800/80 space-y-4">
                        <ul className="space-y-2 text-xs sm:text-sm text-slate-300 leading-relaxed list-disc pl-5">
                          {notice.details.map((line, i) => (
                            <li key={i}>{line}</li>
                          ))}
                        </ul>

                        {notice.links && notice.links.length > 0 && (
                          <div className="pt-1 flex flex-wrap gap-2.5">
                            {notice.links.map((link) => (
                              <HoverPreviewCard key={link.url} url={link.url} label={link.label}>
                                <a
                                  href={link.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-cyan-300 bg-cyan-400/10 border border-cyan-500/30 hover:bg-cyan-400/20 rounded-md"
                                >
                                  <span>{link.label}</span>
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                              </HoverPreviewCard>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 bg-[#0E1525] border border-slate-800 rounded-xl p-6 sm:p-8 space-y-5">
              <div>
                <p className="text-xs uppercase tracking-widest text-slate-400">
                  Sinh hoạt đầu khóa Tân sinh viên 2025
                </p>
                <h2 className="mt-1 font-heading text-2xl font-bold text-slate-50">
                  Hệ thống Quy chế, Văn bản &amp; Biểu mẫu thông dụng
                </h2>
              </div>

              <div className="divide-y divide-slate-800">
                {ORIENTATION_DOCS.map((doc, idx) => (
                  <HoverPreviewCard key={`${doc.code}-${idx}`} url={doc.url} label={doc.title}>
                    <a
                      href={doc.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-3.5 flex items-center justify-between gap-4 group"
                    >
                      <div className="flex items-baseline gap-4 min-w-0">
                        <span className="font-mono tabular-nums text-xs font-semibold text-cyan-400 w-14 shrink-0">
                          {doc.code === 'MẪU' ? 'MẪU ĐƠN' : `Số ${doc.code}`}
                        </span>
                        <p className="text-sm text-slate-200 group-hover:text-cyan-300 transition-colors">
                          {doc.title}
                        </p>
                      </div>
                      <ExternalLink className="w-4 h-4 text-slate-500 group-hover:text-cyan-400 shrink-0" />
                    </a>
                  </HoverPreviewCard>
                ))}
              </div>

              <div className="pt-3 flex flex-wrap gap-3">
                <a
                  href="https://sv.ump.edu.vn/sinh-vien/tin-tuc/huong-dan-nop-cac-khoan-phi-tai-dai-hoc-y-duoc-thanh-pho-ho-chi-minh.html?pIDDanhMuc=13"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#0B1120] hover:bg-[#131C31] border border-slate-800 hover:border-cyan-500/40 rounded-md text-slate-200"
                >
                  <span>Hướng dẫn đóng học phí (OneUni &amp; sv.ump.edu.vn)</span>
                  <ExternalLink className="w-3.5 h-3.5 text-cyan-400" />
                </a>
                <a
                  href="https://sv.ump.edu.vn/sinh-vien/tin-tuc/thong-tin-phong-tham-van.html?pIDDanhMuc=11"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#0B1120] hover:bg-[#131C31] border border-slate-800 hover:border-cyan-500/40 rounded-md text-slate-200"
                >
                  <span>Thông tin Phòng Tham vấn Sinh viên</span>
                  <ExternalLink className="w-3.5 h-3.5 text-cyan-400" />
                </a>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-6">
              <div className="bg-[#0E1525] border border-slate-800 rounded-xl p-6 space-y-4">
                <h3 className="font-heading text-xl font-bold text-slate-50">
                  Đầu mối liên hệ nhanh
                </h3>
                <dl className="divide-y divide-slate-800 text-sm">
                  <div className="py-3">
                    <dt className="text-xs text-slate-400">Lớp trưởng Lớp D25B</dt>
                    <dd className="mt-0.5 font-medium text-slate-100">
                      {CONTACTS.classPresident.name} · Zalo{' '}
                      <span className="font-mono text-cyan-300">{CONTACTS.classPresident.zalo}</span>
                    </dd>
                    <dd className="text-xs font-mono text-slate-400">
                      {CONTACTS.classPresident.umpEmail}
                    </dd>
                  </div>
                  <div className="py-3">
                    <dt className="text-xs text-slate-400">{CONTACTS.academicOffice.name}</dt>
                    <dd className="mt-0.5 text-slate-200">{CONTACTS.academicOffice.address}</dd>
                    <dd className="text-xs font-mono text-slate-400">
                      {CONTACTS.academicOffice.email}
                    </dd>
                  </div>
                  <div className="py-3">
                    <dt className="text-xs text-slate-400">{CONTACTS.studentAffairs.name}</dt>
                    <dd className="mt-0.5 text-slate-200">{CONTACTS.studentAffairs.location}</dd>
                    <dd className="text-xs font-mono text-slate-400">
                      {CONTACTS.studentAffairs.phone} · {CONTACTS.studentAffairs.email}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="bg-[#111A2E] border border-slate-800 rounded-xl p-6 space-y-2">
                <h3 className="font-heading text-lg font-bold text-slate-50">
                  Thu nộp quỹ lớp &amp; Thông báo học bổng
                </h3>
                <p className="text-sm text-slate-300">
                  Hai mục sao kê quỹ tài chính chi tiêu lớp và tổng hợp học bổng đang được Ban cán sự tiếp tục hoàn thiện dữ liệu minh bạch. Mọi đóng góp xin gửi về Zalo lớp trưởng hoặc{' '}
                  <a
                    href={`mailto:${CONTACTS.libraryEmail}`}
                    className="font-mono text-xs text-cyan-400 hover:underline"
                  >
                    {CONTACTS.libraryEmail}
                  </a>
                  .
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
