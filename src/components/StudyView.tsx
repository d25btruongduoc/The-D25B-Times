import { Fragment, lazy, Suspense, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Copy,
  ExternalLink,
  Eye,
  FileCheck2,
  FileText,
  FolderOpen,
  Globe,
  LayoutGrid,
  List,
  Mail,
  Maximize2,
  Minimize2,
  Search,
  Sparkles,
  Table,
  Video,
  X,
} from 'lucide-react';
import { CONTACTS, COURSES, CourseItem, ResourceLink } from '../data/d25bData';
import { getPreviewInfo, resolveAssetUrl } from '../utils/previewUtils';
import { HoverPreviewCard } from './HoverMiniPreview';
import type { User } from 'firebase/auth';
import { FramedBookCard } from './DriveBookReader';
import { GPSL_SLIDE_GROUPS, GPSL_SLIDES_FLAT } from '../data/gpslSlidesData';

export interface ActiveReaderConfig {
  bookId: string;
  title: string;
  pdfUrl: string;
  downloadUrl: string;
  directDownloadUrl?: string;
  drivePreviewUrl?: string;
  folderUrl?: string;
  sizeLabel?: string;
}

export function extractDriveFileId(url: string): string | null {
  if (!url) return null;
  if (url.includes('/folders/') || url.includes('folderview') || url.includes('folder/')) {
    return null;
  }
  const fileDMatch = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (fileDMatch) return fileDMatch[1];
  const idMatch = url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (idMatch) return idMatch[1];
  return null;
}

function isWithinExpiration(expiresAt?: string, nowMs: number = Date.now()): boolean {
  if (!expiresAt) return true;
  const ts = new Date(expiresAt).getTime();
  return Number.isNaN(ts) || ts >= nowMs;
}

function renderTextWithLinks(text: string): ReactNode {
  const urlRegex = /(https?:\/\/[^\s]+)/g;
  const parts = text.split(urlRegex);
  if (parts.length === 1) return text;
  return parts.map((part, idx) => {
    if (/^https?:\/\/[^\s]+$/i.test(part)) {
      return (
        <a
          key={`${part}-${idx}`}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className="text-cyan-400 hover:text-cyan-300 underline break-all"
        >
          {part}
        </a>
      );
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

export function isPdfResource(link: ResourceLink): boolean {
  if (!link || !link.url) return false;
  const urlLower = link.url.toLowerCase();
  const labelLower = link.label.toLowerCase();

  if (/\.(docx|pptx|xlsx|csv)\b/i.test(urlLower) || /\.(docx|pptx|xlsx|csv)\b/i.test(labelLower)) {
    return false;
  }
  if (
    link.kind === 'sheets' ||
    link.kind === 'docs' ||
    link.kind === 'forms' ||
    link.kind === 'teams' ||
    link.kind === 'video'
  ) {
    return false;
  }
  if (
    urlLower.includes('/folders/') ||
    urlLower.includes('folderview') ||
    labelLower.includes('(folder)') ||
    labelLower.includes('thư mục')
  ) {
    return false;
  }
  if (
    urlLower.includes('youtube.com') ||
    urlLower.includes('youtu.be') ||
    urlLower.includes('forms.') ||
    urlLower.includes('sharepoint.com')
  ) {
    return false;
  }

  if (link.kind === 'pdf') return true;
  if (/\.pdf\b/i.test(urlLower) || /\.pdf\b/i.test(labelLower) || /\(pdf\)/i.test(labelLower)) {
    return true;
  }

  const driveId = extractDriveFileId(link.url);
  if (driveId && link.kind === 'drive') {
    return true;
  }
  return false;
}

const PDF_ORIENTATIONS_KEY = 'd25b_pdf_orientations_v1';

function guessInitialOrientation(link: ResourceLink): 'portrait' | 'landscape' {
  const combined = `${link.label} ${link.url}`.toLowerCase();
  if (
    /slide|bài giảng|chuong|chương|bai\s|bài\s|c3p1_tn_ktct|eukaryote|prokaryote|hô hấp|quang hợp|vận chuyển|phân bào|bài mở đầu|ntdl bài 1|ppt/i.test(
      combined
    )
  ) {
    return 'landscape';
  }
  return 'portrait';
}

export function getPdfReaderConfig(link: ResourceLink, courseName?: string): ActiveReaderConfig {
  const cleanTitle = link.label
    .replace(/\s*\((?:PDF|\.pdf)\)/gi, '')
    .replace(/\.pdf$/gi, '')
    .trim();

  const driveId = extractDriveFileId(link.url);
  if (driveId) {
    return {
      bookId: `drive-${driveId}`,
      title: cleanTitle || (courseName ? `${courseName} – Tài liệu` : 'Tài liệu PDF'),
      pdfUrl: `/api/drive-pdf/${driveId}`,
      downloadUrl: `/api/drive-download/${driveId}`,
      directDownloadUrl: `https://drive.google.com/uc?export=download&id=${driveId}`,
      drivePreviewUrl: `https://drive.google.com/file/d/${driveId}/preview`,
      folderUrl: link.url,
      sizeLabel: 'PDF Drive',
    };
  }

  const resolved = resolveAssetUrl(link.url);
  const safeId = link.url.replace(/[^a-zA-Z0-9_-]/g, '_');
  return {
    bookId: `pdf-${safeId}`,
    title: cleanTitle || (courseName ? `${courseName} – Tài liệu` : 'Tài liệu PDF'),
    pdfUrl: resolved,
    downloadUrl: resolved,
    directDownloadUrl: resolved,
    folderUrl: resolved,
    sizeLabel: 'Bản PDF',
  };
}

function getPtknToolUrl(defaultMon: 'THHPT1' | 'THHPT2' | 'THKN' = 'THHPT2') {
  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}tools/tao-pdf-bai-bc.html?mon=${encodeURIComponent(defaultMon)}`;
}

const PdfReportToolModal = lazy(() =>
  import('./PdfReportToolModal').then((m) => ({ default: m.PdfReportToolModal }))
);
const ReportQrGrid = lazy(() =>
  import('./ReportQrGrid').then((m) => ({ default: m.ReportQrGrid }))
);
const KstExamNoticeSection = lazy(() =>
  import('./KstExamNoticeSection').then((m) => ({ default: m.KstExamNoticeSection }))
);
const Hpt2CourseSection = lazy(() =>
  import('./Hpt2CourseSection').then((m) => ({ default: m.Hpt2CourseSection }))
);
const DriveSlidesShelf = lazy(() =>
  import('./DriveSlidesShelf').then((m) => ({ default: m.DriveSlidesShelf }))
);
const InteractivePdfModal = lazy(() =>
  import('./InteractivePdfModal').then((m) => ({ default: m.InteractivePdfModal }))
);

interface StudyViewProps {
  initialCourseId?: string;
  bookmarkedCourseIds?: string[];
  onToggleBookmarkCourse?: (courseId: string) => void;
  user?: User | null;
  autoDriveBackup?: boolean;
  onOpenMemberModal?: () => void;
}

type SemesterFilter = 'all' | 'y1-hk1' | 'y1-hk2' | 'y2-hk1' | 'y2-hk2' | 'y3-5';

const SEMESTER_TABS: { id: SemesterFilter; label: string }[] = [
  { id: 'all', label: 'Tất cả học phần' },
  { id: 'y1-hk1', label: 'Năm 1 · HK1' },
  { id: 'y1-hk2', label: 'Năm 1 · HK2' },
  { id: 'y2-hk1', label: 'Năm 2 · HK1' },
  { id: 'y2-hk2', label: 'Năm 2 · HK2' },
  { id: 'y3-5', label: 'Năm 3 – 5' },
];

const COMPACT_SEMESTER_MAP: Record<CourseItem['semesterKey'], string> = {
  'y1-hk1': 'N1·K1',
  'y1-hk2': 'N1·K2',
  'y2-hk1': 'N2·K1',
  'y2-hk2': 'N2·K2',
  'y3-5': 'N3–5',
};

const PTN2_STEPS = [
  'Xem xét cơ sở lý thuyết ở mỗi bài thực tập (e-learning)',
  'Xem và phân tích video hướng dẫn thực tập (e-learning)',
  'Đọc và phân tích bài thực tập trong giáo trình',
  'Xem kỹ hình ảnh rổ dụng cụ (e-learning)',
  'Sắp xếp trình tự thực hiện các thí nghiệm cho phù hợp',
  'Xem xét việc sử dụng hóa chất, dụng cụ phù hợp cho từng thí nghiệm',
  'Nêu được các ứng dụng từ nội dung của bài thực tập trong ngành Dược',
];

const HPT2_RUBRIC_PDF =
  'assets/aistudio/BA_NG_QUY__I_NH__IE__M_TRU___CU__THE___BA_O_CA_O_TT_HPT2_353ef8b9.pdf';

const HPT2_DEDUCTION_ROWS: {
  stt: number;
  error: string;
  penalty: string;
  note: string;
  severity?: 'high' | 'medium' | 'none';
}[] = [
  {
    stt: 1,
    error: 'Thiếu đơn vị (nồng độ, khối lượng, thể tích, thời gian, …)',
    penalty: '0,25 đ/lỗi (tối đa 0,5 đ)',
    note: '',
  },
  {
    stt: 2,
    error: 'Sai số chữ số lẻ sau dấu phẩy / không đúng số chữ số có nghĩa',
    penalty: '0,25 đ/lỗi (tối đa 0,5 đ)',
    note: 'Thông thường KQ cuối cùng lấy 4 chữ số lẻ sau dấu phẩy',
  },
  {
    stt: 3,
    error: 'Thiếu thông số đo (tmax, λmax, độ hấp thụ không ghi ở bước sóng nào, …)',
    penalty: '1 đ/lỗi (tối đa 1,0 đ)',
    note: '',
    severity: 'medium',
  },
  {
    stt: 4,
    error: 'Phương trình hồi quy không nêu rõ thông số nào tuyến tính với thông số nào',
    penalty: '0,5 đ/lỗi (tối đa 1,0 đ)',
    note: '',
  },
  {
    stt: 5,
    error: 'Đồ thị thiếu tên',
    penalty: '1 đ/lỗi',
    note: '',
    severity: 'medium',
  },
  {
    stt: 6,
    error: 'Đồ thị thiếu đại lượng / đơn vị các trục đo, thiếu chú thích, …',
    penalty: '0,25 đ/lỗi (tối đa 0,5 đ)',
    note: '',
  },
  {
    stt: 7,
    error: 'Thiếu nhân độ pha loãng (D) trong công thức / tính toán',
    penalty: '2,0 đ',
    note: 'Lỗi nghiêm trọng vì sai kết quả',
    severity: 'high',
  },
  {
    stt: 8,
    error: 'Không ghi số của dung dịch X định lượng (khi bài yêu cầu ghi số mẫu thử)',
    penalty: '1,0 đ',
    note: 'Tùy bài; thầy cô chấm kết quả của dung dịch cho điểm cao nhất rồi trừ điểm',
    severity: 'medium',
  },
  {
    stt: 9,
    error: 'Xin thêm dung dịch định lượng X',
    penalty: 'Không trừ điểm',
    note: 'Bài thực tập không trừ điểm, bài thi sẽ có thang điểm riêng',
    severity: 'none',
  },
  {
    stt: 10,
    error: 'Trình bày cẩu thả, gạch xóa, không đúng form',
    penalty: '0,25–0,5 đ',
    note: 'Tuỳ mức độ thầy cô trừ điểm phù hợp',
  },
  {
    stt: 11,
    error:
      'Thiếu sắc ký đồ / phổ / hình ảnh minh họa theo yêu cầu; Không vẽ sơ đồ khối thiết bị (bài yêu cầu)',
    penalty: '1,0 đ',
    note: 'Tùy bài',
    severity: 'medium',
  },
  {
    stt: 12,
    error: 'Không vẽ đồ thị',
    penalty: '1,0 đ',
    note: 'Tùy bài',
    severity: 'medium',
  },
  {
    stt: 13,
    error: 'Không có giá trị R',
    penalty: '1,0 đ',
    note: 'Tùy bài',
    severity: 'medium',
  },
  {
    stt: 14,
    error: 'Không có chữ ký GV',
    penalty: '1,0 đ',
    note: 'GV kiểm tra lại SV có đi học, nếu có đi học thì trừ điểm',
    severity: 'medium',
  },
  {
    stt: 15,
    error: 'Thiếu khối lượng cân',
    penalty: '0,5 đ',
    note: 'Đối với các bài có KL cân mẫu thử',
  },
];

const HPT2_R_SCALE_ROWS: {
  range: string;
  adjustment: string;
  tone: 'ok' | 'warn' | 'bad' | 'severe';
}[] = [
  { range: 'R ≥ 0,998', adjustment: 'Giữ nguyên điểm', tone: 'ok' },
  { range: '0,995 ≤ R < 0,998', adjustment: '- 1 đ', tone: 'warn' },
  { range: '0,990 ≤ R < 0,995', adjustment: '- 2 đ', tone: 'bad' },
  { range: 'R < 0,990', adjustment: '- 3 đ', tone: 'severe' },
];

function Hpt2DeductionRubricSection({
  onOpenReader,
}: {
  onOpenReader?: (cfg: ActiveReaderConfig) => void;
} = {}) {
  const pdfHref = resolveAssetUrl(HPT2_RUBRIC_PDF);
  const rubricConfig: ActiveReaderConfig = {
    bookId: 'hpt2-rubric-pdf',
    title: 'Bảng quy định điểm trừ báo cáo TT HPT2',
    pdfUrl: pdfHref,
    downloadUrl: pdfHref,
    directDownloadUrl: pdfHref,
    folderUrl: pdfHref,
    sizeLabel: 'PDF Quy chuẩn',
  };

  return (
    <div className="space-y-5">
      {/* Table 1: Bảng quy định điểm trừ cụ thể báo cáo TT HPT2 */}
      <div className="bg-[#0B1120] border border-slate-800 rounded-xl overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 bg-[#070B14] border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-widest text-cyan-400">
              Quy chuẩn chấm báo cáo TT HPT2
            </p>
            <h3 className="font-heading text-base sm:text-lg font-bold text-slate-50">
              Bảng quy định điểm trừ cụ thể báo cáo TT HPT2
            </h3>
          </div>
          <div className="flex items-center gap-2">
            {onOpenReader && (
              <button
                type="button"
                onClick={() => onOpenReader(rubricConfig)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-bold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg transition-colors cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Đọc trực tiếp</span>
              </button>
            )}
            <a
              href={pdfHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-medium text-cyan-300 hover:text-white bg-[#0E1525] border border-cyan-500/35 hover:border-cyan-400 rounded-lg transition-colors"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Mở bản PDF gốc</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead className="bg-[#070B14]/70 border-b border-slate-800 text-[11px] font-mono uppercase tracking-wider text-slate-400">
              <tr>
                <th scope="col" className="py-2.5 pl-4 pr-2 w-12">
                  STT
                </th>
                <th scope="col" className="py-2.5 px-3">
                  Lỗi
                </th>
                <th scope="col" className="py-2.5 px-3 whitespace-nowrap">
                  Mức trừ gợi ý
                </th>
                <th scope="col" className="py-2.5 pl-3 pr-4">
                  Ghi chú
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {HPT2_DEDUCTION_ROWS.map((row) => {
                const badgeClass =
                  row.severity === 'high'
                    ? 'bg-rose-500/15 text-rose-300 border-rose-500/40'
                    : row.severity === 'medium'
                      ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                      : row.severity === 'none'
                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                        : 'bg-slate-800/80 text-slate-200 border-slate-700';

                return (
                  <tr key={row.stt} className="hover:bg-[#131C31]/70 transition-colors">
                    <td className="py-2.5 pl-4 pr-2 font-mono text-xs text-cyan-400 align-top">
                      {String(row.stt).padStart(2, '0')}
                    </td>
                    <td className="py-2.5 px-3 text-slate-100 align-top leading-relaxed">
                      {row.error}
                    </td>
                    <td className="py-2.5 px-3 align-top whitespace-nowrap">
                      <span
                        className={`inline-block px-2 py-0.5 text-xs font-mono font-semibold border rounded ${badgeClass}`}
                      >
                        {row.penalty}
                      </span>
                    </td>
                    <td className="py-2.5 pl-3 pr-4 text-slate-300 align-top leading-relaxed">
                      {row.note || <span className="text-slate-600">—</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Table 2: Thang điểm cộng/trừ theo hệ số tương quan R² */}
      <div className="bg-[#0B1120] border border-slate-800 rounded-xl overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 bg-[#070B14] border-b border-slate-800">
          <h3 className="font-heading text-base font-bold text-slate-50">
            Thang điểm cộng/trừ theo hệ số tương quan R²
          </h3>
          <p className="mt-1 text-xs text-amber-300 leading-relaxed">
            Thông thường: (Thầy cô chấm trên <strong className="font-semibold">R</strong>, không phải R²). Trường hợp Thầy Cô thử bài có quy định khác vui lòng ghi rõ trong thang điểm chấm bài.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead className="bg-[#070B14]/70 border-b border-slate-800 text-[11px] font-mono uppercase tracking-wider text-slate-400">
              <tr>
                <th scope="col" className="py-2.5 pl-4 pr-3">
                  Hệ số R
                </th>
                <th scope="col" className="py-2.5 pl-3 pr-4">
                  Điểm trừ gợi ý
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {HPT2_R_SCALE_ROWS.map((row) => {
                const adjClass =
                  row.tone === 'ok'
                    ? 'text-emerald-300 bg-emerald-500/15 border-emerald-500/40'
                    : row.tone === 'warn'
                      ? 'text-amber-300 bg-amber-500/15 border-amber-500/40'
                      : 'text-rose-300 bg-rose-500/15 border-rose-500/40';
                return (
                  <tr key={row.range} className="hover:bg-[#131C31]/70 transition-colors">
                    <td className="py-2.5 pl-4 pr-3 font-mono font-semibold text-slate-100">
                      {row.range}
                    </td>
                    <td className="py-2.5 pl-3 pr-4">
                      <span
                        className={`inline-block px-2.5 py-0.5 text-xs font-mono font-semibold border rounded ${adjClass}`}
                      >
                        {row.adjustment}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

const TTHCM_FEEDBACK_PDF =
  '/assets/aistudio/PHAN_HOI_HINH_THUC_THI_GIUA_KI_de72e03c.pdf';

const TTHCM_RUBRIC_PDF =
  'assets/aistudio/Thang__ie__m_sa_n_kha__u_ho_a_2f512073.pdf';

const TTHCM_GENRES = [
  'Hát',
  'Múa',
  'Kịch',
  'Tiểu phẩm',
  'Tuyên truyền ca',
  'Khác',
];

const TTHCM_RUBRIC_ROWS: {
  stt: number;
  title: string;
  detail: string;
  maxScore: string;
  weightPct: number;
  barClass: string;
  badgeClass: string;
}[] = [
  {
    stt: 1,
    title: 'Chủ đề, nội dung tư tưởng',
    detail: 'Đúng chủ đề cách mạng, tình yêu quê hương đất nước, Tư tưởng Hồ Chí Minh',
    maxScore: '2,0',
    weightPct: 20,
    barClass: 'bg-cyan-400',
    badgeClass: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40',
  },
  {
    stt: 2,
    title: 'Tính nghệ thuật',
    detail: 'Hình thức thể hiện, dàn dựng, đạo cụ, âm thanh, ánh sáng',
    maxScore: '2,0',
    weightPct: 20,
    barClass: 'bg-sky-400',
    badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/40',
  },
  {
    stt: 3,
    title: 'Giọng hát – diễn xuất – biểu cảm',
    detail: 'Truyền cảm, đúng nhạc, rõ lời, diễn xuất tự nhiên',
    maxScore: '2,0',
    weightPct: 20,
    barClass: 'bg-teal-400',
    badgeClass: 'bg-teal-500/15 text-teal-300 border-teal-500/40',
  },
  {
    stt: 4,
    title: 'Phong cách, trang phục, tác phong biểu diễn',
    detail: 'Phù hợp chủ đề, đẹp, lịch sự',
    maxScore: '1,5',
    weightPct: 15,
    barClass: 'bg-indigo-400',
    badgeClass: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/40',
  },
  {
    stt: 5,
    title: 'Sáng tạo',
    detail: 'Ý tưởng mới, dàn dựng sáng tạo, ấn tượng',
    maxScore: '1,5',
    weightPct: 15,
    barClass: 'bg-amber-400',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  },
  {
    stt: 6,
    title: 'Tác động tuyên truyền – cảm xúc đối với khán giả',
    detail: 'Sức lan tỏa thông điệp và cảm xúc mang lại cho người xem',
    maxScore: '1,0',
    weightPct: 10,
    barClass: 'bg-emerald-400',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
  },
];

function TthcmStageRubricSection({
  onOpenReader,
}: {
  onOpenReader?: (cfg: ActiveReaderConfig) => void;
} = {}) {
  const [showArchivedRubric, setShowArchivedRubric] = useState(false);
  const feedbackPdfHref = resolveAssetUrl(TTHCM_FEEDBACK_PDF);
  const pdfHref = resolveAssetUrl(TTHCM_RUBRIC_PDF);

  const feedbackConfig: ActiveReaderConfig = {
    bookId: 'tthcm-feedback-pdf',
    title: 'Công văn phản hồi hình thức thi GK TTHCM (21/12/2026)',
    pdfUrl: feedbackPdfHref,
    downloadUrl: feedbackPdfHref,
    directDownloadUrl: feedbackPdfHref,
    folderUrl: feedbackPdfHref,
    sizeLabel: 'PDF Công văn',
  };

  const archivedRubricConfig: ActiveReaderConfig = {
    bookId: 'tthcm-archived-rubric-pdf',
    title: 'Phiếu chấm điểm Sân khấu hóa TTHCM (Lưu trữ)',
    pdfUrl: pdfHref,
    downloadUrl: pdfHref,
    directDownloadUrl: pdfHref,
    folderUrl: pdfHref,
    sizeLabel: 'PDF Phiếu điểm',
  };

  return (
    <div className="space-y-4">
      {/* Official Feedback Notice Banner (21/12/2026) */}
      <div className="rounded-xl border-2 border-amber-400/60 bg-gradient-to-br from-[#23170A] via-[#121623] to-[#0E1826] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] font-mono font-bold uppercase tracking-wider bg-amber-400 text-slate-950 rounded">
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Phản hồi chính thức · 21/12/2026</span>
          </span>
          <span className="text-[11px] font-mono text-slate-400">
            Khoa Khoa học Cơ bản · BM Lý luận Chính trị
          </span>
        </div>

        <div className="space-y-1">
          <h3 className="font-heading text-base sm:text-lg font-bold text-slate-50 leading-snug">
            V/v kiến nghị thay đổi hình thức thi giữa kỳ HP Tư tưởng Hồ Chí Minh — Lớp D25B &amp; D25C
          </h3>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Kính gửi: Phòng Khoa học – Đào tạo – Đối ngoại, Trường Dược. Thành phần đánh giá giữa kỳ của 2 lớp <strong className="text-slate-100">D25B, D25C</strong> bám sát theo đề cương chi tiết mà Bộ môn Lý luận Chính trị đã cung cấp cho Trường Dược.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs sm:text-sm">
          <div className="rounded-lg bg-[#0B1120]/90 border border-rose-500/40 p-4 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-mono uppercase tracking-wider text-rose-300 font-semibold">
                Thường xuyên &amp; Giữa kỳ
              </p>
              <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-200 font-mono text-xs font-bold">
                30%
              </span>
            </div>
            <p className="text-slate-200 leading-relaxed">
              <strong className="text-rose-300">Không sử dụng hình thức “sân khấu hóa”.</strong> Phải thực hiện theo hình thức: <strong className="text-slate-50">tự luận, trắc nghiệm hoặc tự luận + trắc nghiệm</strong> (có lưu minh chứng bài kiểm tra) để đảm bảo đúng quy định học phần.
            </p>
          </div>

          <div className="rounded-lg bg-[#0B1120]/90 border border-cyan-500/35 p-4 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-mono uppercase tracking-wider text-cyan-300 font-semibold">
                Đánh giá cuối kỳ
              </p>
              <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-200 font-mono text-xs font-bold">
                70%
              </span>
            </div>
            <p className="text-slate-200 leading-relaxed">
              Bài kiểm tra tổng kết theo hình thức: <strong className="text-slate-50">tự luận hoặc tự luận + trắc nghiệm</strong>.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="text-[11px] font-mono text-slate-400">
            Ký tên: Trưởng khoa Khoa học Cơ bản — <span className="text-slate-200">Đặng Văn Hoài</span> (21/12/2026)
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {onOpenReader && (
              <button
                type="button"
                onClick={() => onOpenReader(feedbackConfig)}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg transition-colors whitespace-nowrap cursor-pointer shadow-md"
              >
                <BookOpen className="w-4 h-4" />
                <span>Đọc trực tiếp (Interactive Reader)</span>
              </button>
            )}
            <a
              href={feedbackPdfHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors whitespace-nowrap"
            >
              <FileText className="w-4 h-4" />
              <span>Mở công văn phản hồi (PDF)</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>

      {/* Collapsible Archived Stage Rubric Reference */}
      <div className="bg-[#0B1120] border border-slate-800 rounded-xl overflow-hidden">
        <button
          type="button"
          onClick={() => setShowArchivedRubric((prev) => !prev)}
          aria-expanded={showArchivedRubric}
          className="w-full px-4 sm:px-5 py-3.5 bg-[#070B14] hover:bg-[#0B1220] flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
        >
          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2 py-0.5 text-[10px] font-mono font-semibold uppercase tracking-wider bg-slate-800 text-slate-300 border border-slate-700 rounded">
                Lưu trữ tham khảo · Không còn áp dụng
              </span>
            </div>
            <p className="font-heading text-sm sm:text-base font-bold text-slate-300">
              Phiếu chấm điểm Hội thi Diễn văn nghệ – Sân khấu hóa (cũ)
            </p>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-mono text-slate-400 shrink-0">
            <span>{showArchivedRubric ? 'Ẩn' : 'Xem lại'}</span>
            {showArchivedRubric ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </span>
        </button>

        {showArchivedRubric && (
          <div className="border-t border-slate-800">
            {/* Header */}
            <div className="px-4 sm:px-5 py-4 bg-[#070B14] border-b border-slate-800 flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-mono uppercase tracking-widest text-slate-400">
                    Phiếu chấm điểm cũ
                  </span>
                  <span className="px-2 py-0.5 text-[11px] font-mono font-semibold bg-slate-800 text-slate-300 border border-slate-700 rounded">
                    Thang điểm 10,0
                  </span>
                </div>
                <h3 className="font-heading text-base sm:text-lg font-bold text-slate-200">
                  Hội thi Diễn văn nghệ – Sân khấu hóa
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Chủ đề:{' '}
                  <span className="text-slate-300 font-medium">
                    “cách mạng, tình yêu quê hương đất nước, Tư tưởng Hồ Chí Minh”
                  </span>
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {onOpenReader && (
                  <button
                    type="button"
                    onClick={() => onOpenReader(archivedRubricConfig)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-bold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg transition-colors cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Đọc trực tiếp</span>
                  </button>
                )}
                <a
                  href={pdfHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-medium text-cyan-300 hover:text-white bg-[#0E1525] border border-cyan-500/35 hover:border-cyan-400 rounded-lg transition-colors"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Mở bản PDF gốc</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>

      {/* Compact Info & Genres Strip */}
      <div className="px-4 sm:px-5 py-3.5 bg-[#090F1D] border-b border-slate-800/80 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
        <div className="space-y-1.5">
          <p className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
            Thể loại dự thi
          </p>
          <div className="flex flex-wrap gap-1.5">
            {TTHCM_GENRES.map((genre) => (
              <span
                key={genre}
                className="px-2 py-0.5 rounded bg-[#0E1525] border border-slate-700/80 text-slate-200 text-[11px] font-medium"
              >
                {genre}
              </span>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <p className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
            Thông tin trên phiếu &amp; Xác nhận BGK
          </p>
          <p className="text-slate-300 leading-relaxed">
            Nhóm dự thi · Tên tiết mục · Thời gian biểu diễn (phút) · Nhận xét, Chữ ký BGK &amp; Ngày chấm (…/…/2026)
          </p>
        </div>
      </div>

      {/* Visual Score Weight Bar */}
      <div className="px-4 sm:px-5 py-3 border-b border-slate-800/80 bg-[#0B1120]">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-400 mb-1.5">
          <span>Phân bổ tỷ trọng 6 tiêu chí (Tổng 10,0 điểm)</span>
          <span className="text-cyan-300 font-semibold">
            60% nhóm 2,0đ · 30% nhóm 1,5đ · 10% nhóm 1,0đ
          </span>
        </div>
        <div
          className="h-2.5 w-full rounded-full overflow-hidden flex gap-0.5 bg-slate-900"
          aria-hidden="true"
        >
          {TTHCM_RUBRIC_ROWS.map((row) => (
            <div
              key={row.stt}
              style={{ width: `${row.weightPct}%` }}
              title={`${row.title}: ${row.maxScore} điểm (${row.weightPct}%)`}
              className={`${row.barClass} h-full`}
            />
          ))}
        </div>
      </div>

      {/* Criteria Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs sm:text-sm">
          <thead className="bg-[#070B14]/70 border-b border-slate-800 text-[11px] font-mono uppercase tracking-wider text-slate-400">
            <tr>
              <th scope="col" className="py-2.5 pl-4 pr-2 w-12">
                TT
              </th>
              <th scope="col" className="py-2.5 px-3">
                Nội dung chấm điểm
              </th>
              <th scope="col" className="py-2.5 px-3 w-36 hidden sm:table-cell">
                Tỷ trọng
              </th>
              <th scope="col" className="py-2.5 pl-3 pr-4 text-right whitespace-nowrap w-28">
                Điểm tối đa
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80">
            {TTHCM_RUBRIC_ROWS.map((row) => (
              <tr key={row.stt} className="hover:bg-[#131C31]/70 transition-colors">
                <td className="py-3 pl-4 pr-2 font-mono text-xs text-cyan-400 align-top">
                  {String(row.stt).padStart(2, '0')}
                </td>
                <td className="py-3 px-3 align-top">
                  <p className="font-semibold text-slate-100 leading-snug">{row.title}</p>
                  <p className="mt-0.5 text-xs text-slate-400 leading-relaxed">{row.detail}</p>
                </td>
                <td className="py-3 px-3 align-middle hidden sm:table-cell">
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${row.barClass}`}
                        style={{ width: `${row.weightPct * 4}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-mono text-slate-400 w-8 text-right">
                      {row.weightPct}%
                    </span>
                  </div>
                </td>
                <td className="py-3 pl-3 pr-4 align-middle text-right whitespace-nowrap">
                  <span
                    className={`inline-block px-2.5 py-0.5 text-xs font-mono font-bold border rounded ${row.badgeClass}`}
                  >
                    {row.maxScore} đ
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot className="bg-[#070B14] border-t border-slate-700">
            <tr>
              <td className="py-2.5 pl-4 pr-2" />
              <td className="py-2.5 px-3 font-heading font-bold text-slate-100">
                Tổng cộng điểm đánh giá
              </td>
              <td className="py-2.5 px-3 text-right font-mono text-xs text-slate-400 hidden sm:table-cell">
                100%
              </td>
              <td className="py-2.5 pl-3 pr-4 text-right whitespace-nowrap">
                <span className="inline-block px-2.5 py-0.5 text-xs font-mono font-bold bg-cyan-400 text-slate-950 rounded">
                  10,0 đ
                </span>
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
          </div>
        )}
      </div>
    </div>
  );
}

function OnlineClassesSection({
  onlineClasses,
}: {
  onlineClasses: NonNullable<CourseItem['onlineClasses']>;
}) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 1600);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  if (onlineClasses.items.length === 0) return null;

  return (
    <div className="bg-[#0B1120] border border-cyan-500/35 rounded-xl p-4 sm:p-5 space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="p-2 rounded-lg bg-cyan-400/15 text-cyan-300 shrink-0">
            <Video className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-mono uppercase tracking-widest text-cyan-400 font-semibold">
              Học trực tuyến · Microsoft Teams
            </p>
            <h3 className="font-heading text-base sm:text-lg font-bold text-slate-50 leading-snug">
              {onlineClasses.title}
            </h3>
          </div>
        </div>
        {onlineClasses.badge && (
          <span className="px-2.5 py-0.5 text-[11px] font-mono font-medium bg-cyan-400/10 text-cyan-300 border border-cyan-400/30 rounded shrink-0">
            {onlineClasses.badge}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {onlineClasses.items.map((item) => {
          const idKey = `${item.classCode}-id`;
          const passKey = `${item.classCode}-pass`;
          return (
            <div
              key={item.classCode}
              className="flex flex-col justify-between gap-3 bg-[#070B14] border border-slate-800 hover:border-cyan-400/50 rounded-xl p-3.5 transition-colors"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-heading text-base font-bold text-slate-50">
                    Lớp {item.classCode}
                  </span>
                  <span className="px-2 py-0.5 text-[10px] font-mono uppercase tracking-wider bg-slate-800 text-cyan-300 rounded">
                    MS Teams
                  </span>
                </div>

                <div className="space-y-1.5 text-xs">
                  <div className="flex items-center justify-between gap-2 bg-[#0B1120] border border-slate-800/90 rounded-lg px-2.5 py-1.5">
                    <div className="min-w-0">
                      <span className="block text-[10px] uppercase tracking-wider text-slate-400">
                        ID Cuộc họp
                      </span>
                      <span className="font-mono text-slate-100 select-all">
                        {item.meetingId}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(idKey, item.meetingId.replace(/\s+/g, ''))}
                      title="Sao chép ID cuộc họp"
                      className="p-1.5 text-slate-400 hover:text-cyan-300 hover:bg-slate-800 rounded transition-colors cursor-pointer shrink-0"
                    >
                      {copiedKey === idKey ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2 bg-[#0B1120] border border-slate-800/90 rounded-lg px-2.5 py-1.5">
                    <div className="min-w-0">
                      <span className="block text-[10px] uppercase tracking-wider text-slate-400">
                        Mật mã
                      </span>
                      <span className="font-mono font-semibold text-cyan-300 select-all">
                        {item.passcode}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(passKey, item.passcode)}
                      title="Sao chép mật mã"
                      className="p-1.5 text-slate-400 hover:text-cyan-300 hover:bg-slate-800 rounded transition-colors cursor-pointer shrink-0"
                    >
                      {copiedKey === passKey ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg transition-colors"
              >
                <Video className="w-3.5 h-3.5" />
                <span>Vào lớp {item.classCode} (Teams)</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function getLinkMeta(kind?: ResourceLink['kind'], url?: string) {
  if (kind === 'pdf' || (url && !/^https?:/i.test(url) && url.toLowerCase().endsWith('.pdf'))) {
    return { Icon: FileText, tag: 'Tài liệu PDF' };
  }
  switch (kind) {
    case 'drive':
      return { Icon: FolderOpen, tag: 'Google Drive' };
    case 'docs':
      return { Icon: FileText, tag: 'Google Docs' };
    case 'sheets':
      return { Icon: Table, tag: 'Google Sheets' };
    case 'video':
      return { Icon: Video, tag: 'Video YouTube' };
    case 'forms':
      return { Icon: FileText, tag: 'Biểu mẫu nộp bài' };
    case 'notebook':
      return { Icon: BookOpen, tag: 'NotebookLM' };
    case 'teams':
      return { Icon: Globe, tag: 'MS Teams' };
    default:
      return { Icon: Globe, tag: 'Trang liên kết' };
  }
}

function Hpt1FilenameBuilder() {
  const [group, setGroup] = useState('N01');
  const [labCode, setLabCode] = useState('1ABN');
  const [stt, setStt] = useState('02');
  const [fullName, setFullName] = useState('Nguyễn Văn A');
  const [mssv, setMssv] = useState('511250001');
  const [copied, setCopied] = useState(false);

  const formattedName = `THHPT1_D25_${group.trim() || 'N01'}_${labCode.trim() || '1ABN'}_${stt.trim() || '01'}_${fullName.trim() || 'HoTen'}_${mssv.trim() || 'MSSV'}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formattedName);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API fallback ignored if denied
    }
  };

  return (
    <div className="border border-slate-700/80 bg-[#0B1120] rounded-xl p-5">
      <p className="text-xs uppercase tracking-widest text-cyan-400 font-semibold">
        Tiện ích thực hành Hóa Phân Tích 1
      </p>
      <h4 className="mt-1 font-heading text-lg font-bold text-slate-50">
        Trình tạo tên file PDF chuẩn trước khi tải lên OneDrive
      </h4>
      <p className="mt-1 text-xs text-slate-400">
        Nhập thông tin cá nhân để tạo đúng định dạng tên file, tránh bị loại báo cáo khi nộp trong 24 giờ.
      </p>

      <div className="mt-4 grid grid-cols-2 sm:grid-cols-5 gap-3">
        <label className="block">
          <span className="text-xs text-slate-400">Nhóm</span>
          <input
            type="text"
            value={group}
            onChange={(e) => setGroup(e.target.value)}
            className="mt-1 w-full px-2.5 py-1.5 text-xs font-mono bg-[#070B14] border border-slate-700 text-slate-100 rounded-md focus:outline-none focus:border-cyan-400"
          />
        </label>
        <label className="block">
          <span className="text-xs text-slate-400">Mã bài</span>
          <input
            type="text"
            value={labCode}
            onChange={(e) => setLabCode(e.target.value)}
            className="mt-1 w-full px-2.5 py-1.5 text-xs font-mono bg-[#070B14] border border-slate-700 text-slate-100 rounded-md focus:outline-none focus:border-cyan-400"
          />
        </label>
        <label className="block">
          <span className="text-xs text-slate-400">STT</span>
          <input
            type="text"
            value={stt}
            onChange={(e) => setStt(e.target.value)}
            className="mt-1 w-full px-2.5 py-1.5 text-xs font-mono bg-[#070B14] border border-slate-700 text-slate-100 rounded-md focus:outline-none focus:border-cyan-400"
          />
        </label>
        <label className="block col-span-2 sm:col-span-1">
          <span className="text-xs text-slate-400">Họ và tên</span>
          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="mt-1 w-full px-2.5 py-1.5 text-xs bg-[#070B14] border border-slate-700 text-slate-100 rounded-md focus:outline-none focus:border-cyan-400"
          />
        </label>
        <label className="block col-span-2 sm:col-span-1">
          <span className="text-xs text-slate-400">MSSV</span>
          <input
            type="text"
            value={mssv}
            onChange={(e) => setMssv(e.target.value)}
            className="mt-1 w-full px-2.5 py-1.5 text-xs font-mono bg-[#070B14] border border-slate-700 text-slate-100 rounded-md focus:outline-none focus:border-cyan-400"
          />
        </label>
      </div>

      <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 bg-[#070B14] border border-slate-800 rounded-lg">
        <code className="text-xs sm:text-sm font-mono text-cyan-300 break-all">
          {formattedName}.pdf
        </code>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? 'Đã sao chép' : 'Sao chép tên file'}</span>
        </button>
      </div>
    </div>
  );
}

function Ptn2PrepChecklist() {
  const [checkedSteps, setCheckedSteps] = useState<number[]>([]);

  const toggleStep = (idx: number) => {
    setCheckedSteps((prev) =>
      prev.includes(idx) ? prev.filter((item) => item !== idx) : [...prev, idx]
    );
  };

  return (
    <div className="border border-slate-700/80 bg-[#0B1120] rounded-xl p-5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-xs uppercase tracking-widest text-cyan-400 font-semibold">
            Kiểm tra trước buổi thực tập PTN 2 – BM. CNDP
          </p>
          <h4 className="mt-1 font-heading text-lg font-bold text-slate-50">
            7 bước chuẩn bị bắt buộc trước khi vào phòng thí nghiệm
          </h4>
        </div>
        <span className="text-xs font-mono tabular-nums font-medium text-cyan-300 shrink-0">
          {checkedSteps.length}/{PTN2_STEPS.length} bước
        </span>
      </div>

      <ul className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-2.5">
        {PTN2_STEPS.map((step, idx) => {
          const isChecked = checkedSteps.includes(idx);
          return (
            <li key={step}>
              <label className="flex items-start gap-2.5 p-2.5 rounded-lg bg-[#070B14] border border-slate-800/80 hover:border-slate-700 cursor-pointer text-xs sm:text-sm text-slate-300 hover:text-slate-100">
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => toggleStep(idx)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-600 bg-[#070B14] text-cyan-400 focus:ring-cyan-400 shrink-0"
                />
                <span className={isChecked ? 'line-through text-slate-500' : ''}>
                  <span className="font-mono text-xs text-cyan-400 mr-1.5">0{idx + 1}.</span>
                  {step}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function FacultyContactItem({ raw }: { raw: string }) {
  const emailMatch = raw.match(/\(([^@\s]+@[^@\s)]+)\)/);
  const email = emailMatch?.[1];
  const cleanLabel = email ? raw.replace(emailMatch[0], '').trim() : raw;
  const [role, person] = cleanLabel.split(':').map((s) => s.trim());

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 px-3.5 py-2.5 bg-[#070B14] border border-slate-800/80 rounded-lg text-xs sm:text-sm">
      <div className="min-w-0">
        {person ? (
          <>
            <span className="text-slate-400">{role}: </span>
            <span className="font-medium text-slate-100">{person}</span>
          </>
        ) : (
          <span className="text-slate-200">{cleanLabel}</span>
        )}
      </div>
      {email && (
        <a
          href={`mailto:${email}`}
          className="inline-flex items-center gap-1.5 font-mono text-xs text-cyan-400 hover:text-cyan-300 shrink-0"
        >
          <Mail className="w-3.5 h-3.5" />
          <span>{email}</span>
        </a>
      )}
    </div>
  );
}

export function StudyView({
  initialCourseId,
  bookmarkedCourseIds = [],
  onToggleBookmarkCourse,
  user = null,
  autoDriveBackup = false,
  onOpenMemberModal,
}: StudyViewProps) {
  const [semesterFilter, setSemesterFilter] = useState<SemesterFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(initialCourseId || null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [folderMode, setFolderMode] = useState<'list' | 'grid'>('list');
  const [isLargePreview, setIsLargePreview] = useState(false);
  const [isPdfToolOpen, setIsPdfToolOpen] = useState(false);
  const [activeReader, setActiveReader] = useState<ActiveReaderConfig | null>(null);
  const [detectedOrientations, setDetectedOrientations] = useState<
    Record<string, 'portrait' | 'landscape'>
  >(() => {
    try {
      const saved = sessionStorage.getItem(PDF_ORIENTATIONS_KEY);
      return saved ? (JSON.parse(saved) as Record<string, 'portrait' | 'landscape'>) : {};
    } catch {
      return {};
    }
  });

  const handleOrientationDetected = useCallback(
    (url: string, orientation: 'portrait' | 'landscape') => {
      setDetectedOrientations((prev) => {
        if (prev[url] === orientation) return prev;
        const next = { ...prev, [url]: orientation };
        try {
          sessionStorage.setItem(PDF_ORIENTATIONS_KEY, JSON.stringify(next));
        } catch {
          // ignore storage errors
        }
        return next;
      });
    },
    []
  );

  const openReaderByIdOrConfig = useCallback((idOrConfig: string | ActiveReaderConfig) => {
    if (typeof idOrConfig !== 'string') {
      setActiveReader(idOrConfig);
      return;
    }
    const matchedSlide = GPSL_SLIDES_FLAT.find((s) => s.id === idOrConfig);
    if (matchedSlide) {
      setActiveReader({
        bookId: matchedSlide.id,
        title: matchedSlide.title,
        pdfUrl: `/api/drive-pdf/${matchedSlide.id}`,
        downloadUrl: `/api/drive-download/${matchedSlide.id}`,
        directDownloadUrl: `https://drive.google.com/uc?export=download&id=${matchedSlide.fileId}`,
        drivePreviewUrl: `https://drive.google.com/file/d/${matchedSlide.fileId}/preview`,
        folderUrl: matchedSlide.folderUrl,
        sizeLabel: matchedSlide.sizeLabel,
      });
      return;
    }
    if (idOrConfig === 'tacn-english-in-pharmacy') {
      setActiveReader({
        bookId: 'tacn-english-in-pharmacy',
        title: 'English in Pharmacy – Luisa Benigni',
        pdfUrl: '/api/drive-pdf/tacn-english-in-pharmacy',
        downloadUrl: '/api/drive-download/tacn-english-in-pharmacy',
        directDownloadUrl: 'https://drive.google.com/uc?export=download&id=1KE1UYUcMssLzTJ7YEMKB0WfK85OHCV94',
        drivePreviewUrl: 'https://drive.google.com/file/d/1KE1UYUcMssLzTJ7YEMKB0WfK85OHCV94/preview',
        folderUrl: 'https://drive.google.com/open?id=1KE1UYUcMssLzTJ7YEMKB0WfK85OHCV94',
        sizeLabel: '2.51 MB',
      });
      return;
    }
    if (idOrConfig === 'tacn-pharmacy-writing') {
      setActiveReader({
        bookId: 'tacn-pharmacy-writing',
        title: 'English for Pharmacy Writing & Oral Communication',
        pdfUrl: '/api/drive-pdf/tacn-pharmacy-writing',
        downloadUrl: '/api/drive-download/tacn-pharmacy-writing',
        directDownloadUrl: 'https://drive.google.com/uc?export=download&id=1cURYOMgNaHoRNVFgReIC3SYo1XUabZg1',
        drivePreviewUrl: 'https://drive.google.com/file/d/1cURYOMgNaHoRNVFgReIC3SYo1XUabZg1/preview',
        folderUrl: 'https://drive.google.com/open?id=1cURYOMgNaHoRNVFgReIC3SYo1XUabZg1',
        sizeLabel: '11.46 MB',
      });
      return;
    }
    if (idOrConfig === 'gpsl-tn-2022') {
      setActiveReader({
        bookId: 'gpsl-tn-2022',
        title: 'Trắc nghiệm Sinh lý 2022',
        pdfUrl: '/api/drive-pdf/gpsl-tn-2022',
        downloadUrl: '/api/drive-download/gpsl-tn-2022',
        directDownloadUrl: 'https://drive.google.com/uc?export=download&id=1lKwH-JIAICnArvoGioqMbmJgjDeQLW0a',
        drivePreviewUrl: 'https://drive.google.com/file/d/1lKwH-JIAICnArvoGioqMbmJgjDeQLW0a/preview',
        folderUrl: 'https://drive.google.com/drive/folders/1H0gqT6eAnson5XaW05rLRryIH7w1gwDY?usp=drive_link',
        sizeLabel: '79.3 MB',
      });
      return;
    }
    if (idOrConfig === 'gpsl-1000-tn') {
      setActiveReader({
        bookId: 'gpsl-1000-tn',
        title: '1000 câu trắc nghiệm Sinh lý học',
        pdfUrl: '/api/drive-pdf/gpsl-1000-tn',
        downloadUrl: '/api/drive-download/gpsl-1000-tn',
        directDownloadUrl: 'https://drive.google.com/uc?export=download&id=1U1LH8TYJ176lX8fUOAeH3L1OXGWrY3ZN',
        drivePreviewUrl: 'https://drive.google.com/file/d/1U1LH8TYJ176lX8fUOAeH3L1OXGWrY3ZN/preview',
        folderUrl: 'https://drive.google.com/drive/folders/1SXbe6jMs_OL2HjFVw11VyES-EZdQpO-X?usp=drive_link',
        sizeLabel: '7.4 MB',
      });
      return;
    }
  }, []);

  useEffect(() => {
    if (initialCourseId) {
      setSelectedId(initialCourseId);
      setSemesterFilter('all');
      setSearchQuery('');
      setIsDrawerOpen(false);
    }
  }, [initialCourseId]);

  useEffect(() => {
    if (!isDrawerOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isDrawerOpen]);

  const filteredCourses = useMemo(() => {
    if (semesterFilter === 'y3-5') return [];
    const q = searchQuery.trim().toLowerCase();
    const nowMs = Date.now();
    return COURSES.filter((c) => {
      const matchSem = semesterFilter === 'all' || c.semesterKey === semesterFilter;
      if (!matchSem) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.shortCode.toLowerCase().includes(q) ||
        c.summary.toLowerCase().includes(q) ||
        c.highlights.some((hl) => hl.toLowerCase().includes(q)) ||
        (c.chapters?.some((ch) => ch.toLowerCase().includes(q)) ?? false) ||
        (c.onlineClasses &&
          isWithinExpiration(c.onlineClasses.expiresAt, nowMs) &&
          (c.onlineClasses.title.toLowerCase().includes(q) ||
            c.onlineClasses.items.some(
              (item) =>
                isWithinExpiration(item.expiresAt, nowMs) &&
                (item.classCode.toLowerCase().includes(q) ||
                  item.meetingId.toLowerCase().includes(q) ||
                  item.passcode.toLowerCase().includes(q))
            ))) ||
        (c.sections?.some(
          (sec) =>
            isWithinExpiration(sec.expiresAt, nowMs) &&
            (sec.title.toLowerCase().includes(q) ||
              sec.items.some((item) => item.toLowerCase().includes(q)))
        ) ?? false)
      );
    });
  }, [semesterFilter, searchQuery]);

  const activeCourse: CourseItem | undefined = useMemo(() => {
    if (!selectedId) return undefined;
    const found =
      filteredCourses.find((c) => c.id === selectedId) || COURSES.find((c) => c.id === selectedId);
    if (!found) return undefined;
    const nowMs = Date.now();
    const activeOnlineClasses =
      found.onlineClasses && isWithinExpiration(found.onlineClasses.expiresAt, nowMs)
        ? {
            ...found.onlineClasses,
            items: found.onlineClasses.items.filter((item) =>
              isWithinExpiration(item.expiresAt, nowMs)
            ),
          }
        : undefined;
    return {
      ...found,
      links: found.links.filter((l) => isWithinExpiration(l.expiresAt, nowMs)),
      sections: found.sections?.filter((s) => isWithinExpiration(s.expiresAt, nowMs)),
      onlineClasses:
        activeOnlineClasses && activeOnlineClasses.items.length > 0
          ? activeOnlineClasses
          : undefined,
    };
  }, [filteredCourses, selectedId]);

  const firstPreviewableUrl = useMemo(() => {
    if (!activeCourse) return null;
    if (
      activeCourse.specialTool === 'tacn-ebook-reader' ||
      activeCourse.specialTool === 'hpt2-slides'
    ) {
      return null;
    }
    const hideShelfPdfs = activeCourse.specialTool !== 'gpsl-book-reader';
    return (
      activeCourse.links.find(
        (l) => !(hideShelfPdfs && isPdfResource(l)) && getPreviewInfo(l.url, 'list') !== null
      )?.url ?? null
    );
  }, [activeCourse]);

  useEffect(() => {
    setPreviewUrl(firstPreviewableUrl);
    setIsLargePreview(Boolean(activeCourse?.largePreview));
  }, [firstPreviewableUrl, activeCourse]);

  const activePreviewLink = useMemo(() => {
    if (!activeCourse || !previewUrl) return null;
    return activeCourse.links.find((l) => l.url === previewUrl) ?? null;
  }, [activeCourse, previewUrl]);

  const activePreviewInfo = useMemo(() => {
    if (!activePreviewLink) return null;
    return getPreviewInfo(activePreviewLink.url, folderMode);
  }, [activePreviewLink, folderMode]);

  const activeSemesterLabel =
    SEMESTER_TABS.find((t) => t.id === semesterFilter)?.label || 'Tất cả học phần';

  const handleSelectSemester = (tabId: SemesterFilter) => {
    setSemesterFilter(tabId);
    setSelectedId(null);
    setIsDrawerOpen(false);
  };

  const handleSelectCourse = (courseId: string) => {
    setSelectedId(courseId);
    setIsDrawerOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 space-y-5">
      {/* Slim Compact Top Header & Semester Controls */}
      <div className="pb-4 border-b border-slate-800 flex flex-col gap-3.5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <h1 className="font-heading text-2xl sm:text-3xl font-bold text-slate-50">
            Kho học phần &amp; Thực tập D25B
          </h1>

          <div className="relative w-full md:w-72 shrink-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Lọc nhanh tên môn, mã môn..."
              aria-label="Lọc nhanh tên môn học"
              className="w-full pl-9 pr-3 py-1.5 text-sm bg-[#0E1525] border border-slate-700 rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
            />
          </div>
        </div>

        {/* Semester Segmented Control */}
        <div className="flex items-center gap-1 p-1 bg-[#0E1525] border border-slate-800 rounded-lg overflow-x-auto w-fit max-w-full">
          {SEMESTER_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleSelectSemester(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                semesterFilter === tab.id
                  ? 'bg-cyan-400 text-slate-950 font-semibold'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Left-Edge Pull-Out Pop-up Handle & Drawer for Courses by Semester */}
      {semesterFilter !== 'y3-5' && filteredCourses.length > 0 && (
        <>
          {!isDrawerOpen && (
            <button
              type="button"
              onClick={() => setIsDrawerOpen(true)}
              aria-label="Kéo ra danh sách học phần theo học kỳ"
              title={`Mở danh sách ${activeSemesterLabel}`}
              className="fixed left-0 top-1/2 -translate-y-1/2 z-40 bg-[#0B1120]/95 backdrop-blur-md border border-l-0 border-cyan-400/50 rounded-r-xl py-4 px-1.5 text-cyan-400 hover:text-cyan-200 hover:bg-[#131C31] hover:pl-2.5 transition-all shadow-[4px_0_24px_rgba(0,0,0,0.55)] cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          )}

          {isDrawerOpen && (
            <>
              <div
                aria-hidden="true"
                onClick={() => setIsDrawerOpen(false)}
                className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[1px]"
              />

              <div
                role="dialog"
                aria-label="Danh sách học phần theo học kỳ"
                className="fixed left-0 top-1/2 -translate-y-1/2 z-50 w-[300px] sm:w-[340px] max-w-[88vw] max-h-[78vh] flex flex-col bg-[#0B1120]/98 backdrop-blur-xl border border-l-0 border-cyan-500/45 rounded-r-2xl shadow-[16px_0_48px_rgba(0,0,0,0.75)] overflow-hidden"
              >
                <div className="px-3.5 py-2.5 bg-[#070B14] border-b border-slate-800 flex items-center justify-between gap-2 shrink-0">
                  <div className="min-w-0">
                    <p className="text-[10px] font-mono uppercase tracking-widest text-cyan-400 truncate">
                      {activeSemesterLabel}
                    </p>
                    <p className="text-xs font-semibold text-slate-100">
                      Danh sách môn ({filteredCourses.length})
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsDrawerOpen(false)}
                    aria-label="Thu vào danh sách học phần"
                    className="p-1.5 text-slate-400 hover:text-cyan-300 bg-[#0E1525] border border-slate-800 rounded-lg transition-colors cursor-pointer shrink-0"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                </div>

                <div className="overflow-y-auto flex-1">
                  <table className="w-full text-left border-collapse">
                    <thead className="sticky top-0 z-10 bg-[#070B14] border-b border-slate-800 text-[10px] uppercase tracking-wider text-slate-400 font-mono">
                      <tr>
                        <th scope="col" className="py-2 pl-3.5 pr-1.5 font-medium">
                          Mã
                        </th>
                        <th scope="col" className="py-2 px-1.5 font-medium">
                          Học phần
                        </th>
                        <th scope="col" className="py-2 pl-1.5 pr-3.5 font-medium text-right">
                          HK
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70 text-xs">
                      {filteredCourses.map((course) => {
                        const isSelected = activeCourse?.id === course.id;
                        return (
                          <tr
                            key={course.id}
                            onClick={() => handleSelectCourse(course.id)}
                            className={`cursor-pointer transition-colors ${
                              isSelected
                                ? 'bg-cyan-400/15 border-l-2 border-l-cyan-400'
                                : 'hover:bg-[#131C31]'
                            }`}
                          >
                            <td className="py-2.5 pl-3.5 pr-1.5 align-top font-mono font-semibold whitespace-nowrap">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleSelectCourse(course.id);
                                }}
                                className={`text-left cursor-pointer ${
                                  isSelected ? 'text-cyan-300' : 'text-cyan-400/85'
                                }`}
                              >
                                {course.shortCode}
                              </button>
                            </td>
                            <td
                              className={`py-2.5 px-1.5 align-top leading-snug ${
                                isSelected ? 'font-semibold text-slate-50' : 'text-slate-300'
                              }`}
                            >
                              {course.name}
                            </td>
                            <td className="py-2.5 pl-1.5 pr-3.5 align-top text-right font-mono text-[10px] text-slate-400 whitespace-nowrap">
                              {COMPACT_SEMESTER_MAP[course.semesterKey]}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </>
      )}

      {/* Main Content Area */}
      {semesterFilter === 'y3-5' ? (
        <div className="bg-[#0E1525] border border-slate-800 rounded-xl p-8 sm:p-12 text-center max-w-3xl mx-auto">
          <p className="text-xs uppercase tracking-widest text-cyan-400 font-semibold">
            Lộ trình Năm 3 · Năm 4 · Năm 5
          </p>
          <h2 className="mt-2 font-heading text-2xl sm:text-3xl font-bold text-slate-50">
            Kho học liệu các năm chuyên ngành đang được hoàn thiện
          </h2>
          <p className="mt-3 text-sm text-slate-300 leading-relaxed">
            Hiện khóa D25B đang tập trung cập nhật đầy đủ học liệu Năm 1 và Năm 2 (HK1). Nếu anh chị khóa trên hoặc các bạn có tài liệu chuyên ngành Năm 3–5 muốn đóng góp cho lớp, vui lòng gửi về email thư viện lớp.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <a
              href={`mailto:${CONTACTS.libraryEmail}`}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg whitespace-nowrap"
            >
              <span>Gửi tài liệu qua {CONTACTS.libraryEmail}</span>
            </a>
            <button
              type="button"
              onClick={() => handleSelectSemester('y2-hk1')}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-100 bg-[#131C31] border border-slate-700 hover:border-cyan-400/50 rounded-lg whitespace-nowrap cursor-pointer"
            >
              <span>Xem môn Năm 2 · HK1</span>
            </button>
          </div>
        </div>
      ) : filteredCourses.length === 0 ? (
        <div className="bg-[#0E1525] border border-slate-800 rounded-xl p-10 text-center">
          <p className="text-base font-medium text-slate-100">
            Không có học phần nào khớp với &ldquo;{searchQuery}&rdquo;
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              handleSelectSemester('all');
            }}
            className="mt-3 text-sm font-medium text-cyan-400 hover:underline cursor-pointer"
          >
            Đặt lại bộ lọc
          </button>
        </div>
      ) : activeCourse ? (
        /* Selected Course Detail Content (Full Width, No Bottom List) */
        <section className="w-full bg-[#0E1525] border border-slate-800 rounded-xl p-5 sm:p-7 space-y-6">
          {/* Course Header & Overview */}
          <div className="pb-5 border-b border-slate-800/90">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setSelectedId(null)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-300 hover:text-cyan-300 bg-[#0B1120] border border-slate-800 hover:border-cyan-500/40 rounded-md transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Danh sách học phần</span>
                </button>
                <span className="px-2 py-0.5 font-mono font-semibold bg-cyan-400/15 text-cyan-300 border border-cyan-400/30 rounded">
                  {activeCourse.shortCode}
                </span>
                <span className="text-cyan-400 font-semibold">{activeCourse.semester}</span>
                <span className="text-slate-600" aria-hidden="true">
                  /
                </span>
                <span className="text-slate-300">{activeCourse.category}</span>
              </div>

              <div className="flex items-center gap-3 text-xs font-mono text-slate-400">
                <span>{activeCourse.links.length} tài liệu</span>
                {activeCourse.chapters && activeCourse.chapters.length > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{activeCourse.chapters.length} chuyên đề</span>
                  </>
                )}
                {onToggleBookmarkCourse && (
                  <button
                    type="button"
                    onClick={() => onToggleBookmarkCourse(activeCourse.id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border font-sans text-xs font-medium transition-colors cursor-pointer ${
                      bookmarkedCourseIds.includes(activeCourse.id)
                        ? 'bg-cyan-400/15 border-cyan-400/50 text-cyan-300'
                        : 'bg-[#0B1120] border-slate-700 text-slate-300 hover:border-cyan-400/40 hover:text-cyan-300'
                    }`}
                  >
                    <Bookmark
                      className={`w-3.5 h-3.5 ${
                        bookmarkedCourseIds.includes(activeCourse.id) ? 'fill-cyan-400 text-cyan-400' : ''
                      }`}
                    />
                    <span>
                      {bookmarkedCourseIds.includes(activeCourse.id) ? 'Đã lưu môn' : 'Đánh dấu'}
                    </span>
                  </button>
                )}
              </div>
            </div>

            <h2 className="mt-3.5 font-heading text-2xl sm:text-3xl font-bold text-slate-50 leading-tight">
              {activeCourse.name}
            </h2>
          </div>

          {activeCourse.specialTool === 'kst-exam-notice' && (
            <Suspense fallback={<div className="h-24 rounded-xl bg-[#0B1120] border border-slate-800" />}>
              <KstExamNoticeSection
                onOpenPdf={(url, title) =>
                  openReaderByIdOrConfig({
                    bookId: 'kst-midterm-pdf',
                    title,
                    pdfUrl: resolveAssetUrl(url),
                    downloadUrl: resolveAssetUrl(url),
                    directDownloadUrl: resolveAssetUrl(url),
                    folderUrl: resolveAssetUrl(url),
                    sizeLabel: 'PDF Danh sách',
                  })
                }
              />
            </Suspense>
          )}

          {activeCourse.specialTool === 'hpt2-slides' && (
            <Suspense fallback={<div className="h-40 rounded-xl bg-[#0B1120] border border-slate-800" />}>
              <Hpt2CourseSection onOpenReader={openReaderByIdOrConfig} />
            </Suspense>
          )}

          {/* Highlighted In-Page Launcher for PDF Report Builder (TT Hóa Phân Tích 1 & 2) */}
          {(activeCourse.specialTool === 'ptkn-pdf-builder' ||
            activeCourse.specialTool === 'hpt1-filename') && (() => {
            const defaultToolMon = activeCourse.id === 'hpt1' ? 'THHPT1' : 'THHPT2';
            return (
              <div className="relative overflow-hidden rounded-xl border-2 border-cyan-400/65 bg-gradient-to-br from-[#0F272D] via-[#0C1928] to-[#0B1120] p-4 sm:p-5 shadow-[0_0_28px_rgba(34,211,238,0.14)]">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-2 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] font-mono font-bold uppercase tracking-wider bg-cyan-400 text-slate-950 rounded">
                        <Sparkles className="w-3 h-3" />
                        <span>Công cụ nổi bật · {defaultToolMon}</span>
                      </span>
                    </div>

                    <div>
                      <h3 className="font-heading text-lg sm:text-xl font-bold text-slate-50 flex items-center gap-2">
                        <FileCheck2 className="w-5 h-5 text-cyan-300 shrink-0" />
                        <span>Tạo file PDF bài báo cáo TT HPT &amp; KN</span>
                      </h3>
                      <p className="mt-1 text-xs italic font-semibold tracking-wide text-amber-300">
                        Powered by DaraNox - The D25B Times
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-stretch gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setIsPdfToolOpen(true)}
                      className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-xl shadow-[0_6px_20px_rgba(34,211,238,0.3)] transition-all cursor-pointer whitespace-nowrap"
                    >
                      <FileCheck2 className="w-4 h-4" />
                      <span>Mở công cụ Tạo PDF (Cửa sổ nổi)</span>
                    </button>

                    <a
                      href={getPtknToolUrl(defaultToolMon)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-mono font-medium text-cyan-200 hover:text-white bg-[#070B14]/80 hover:bg-[#131C31] border border-cyan-500/35 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <span>Hoặc mở toàn màn hình (tab mới)</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              </div>
            );
          })()}

          {activeCourse.onlineClasses && (
            <OnlineClassesSection onlineClasses={activeCourse.onlineClasses} />
          )}

          {/* Priority Lookup: Tài liệu & Liên kết nhanh + Inline Small Preview Window Below */}
          {(() => {
            const reportSubmissionLinks =
              activeCourse.id === 'hpt1' || activeCourse.id === 'hpt2'
                ? activeCourse.links.filter(
                    (l) =>
                      l.kind === 'forms' &&
                      (l.label.startsWith('Nộp báo cáo THHPT1') ||
                        l.label.startsWith('Nộp báo cáo THHPT2'))
                  )
                : [];
            const hasSideBookCover = activeCourse.specialTool === 'gpsl-book-reader';
            const hasTacnEbooks = activeCourse.specialTool === 'tacn-ebook-reader';
            const hasHpt2Slides = activeCourse.specialTool === 'hpt2-slides';
            const coursePdfLinks = activeCourse.links.filter(isPdfResource);
            const regularLinks =
              reportSubmissionLinks.length > 0
                ? activeCourse.links.filter((l) => !reportSubmissionLinks.includes(l))
                : hasSideBookCover
                  ? activeCourse.links.filter((l) => !/^\d+\.\s/.test(l.label))
                  : hasTacnEbooks
                    ? activeCourse.links.filter(
                        (l) =>
                          !l.url.includes('1KE1UYUcMssLzTJ7YEMKB0WfK85OHCV94') &&
                          !l.url.includes('1cURYOMgNaHoRNVFgReIC3SYo1XUabZg1')
                      )
                    : coursePdfLinks.length > 0
                      ? activeCourse.links.filter((l) => !coursePdfLinks.includes(l))
                      : activeCourse.links;

            if (hasHpt2Slides && regularLinks.length === 0) {
              return null;
            }

            return (
              <div className="space-y-6">
                {hasSideBookCover && (
                  <div>
                    <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2.5">
                      <h3 className="text-xs uppercase tracking-widest text-cyan-400 font-semibold">
                        Giáo trình &amp; Ngân hàng đề (3)
                      </h3>
                      <p className="text-[11px] text-slate-400">
                        Thành viên có thể bấm <strong className="text-emerald-300">Chỉnh sửa</strong> để nạp trực tiếp tệp đang mở &amp; dùng Viết, Tô vùng, Văn bản, Sửa trang.
                      </p>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                      <FramedBookCard
                        compact
                        priority
                        orientation="portrait"
                        imageSrc="/assets/aistudio/image_778d5b66.png"
                        fallbackImageSrc="https://drive.google.com/thumbnail?id=14DihKUmVQW_LQJj0EZJcADucMsD43iJj&sz=w480"
                        caption="Sách Sinh lý học Y khoa"
                        href="/api/drive-download/gpsl-sinh-ly"
                        fallbackHref="https://drive.google.com/uc?export=download&id=14DihKUmVQW_LQJj0EZJcADucMsD43iJj"
                        downloadName="Sinh_ly_hoc_Y_khoa.pdf"
                        metaLabel="Tải PDF · 139 MB"
                      />
                      <FramedBookCard
                        compact
                        priority
                        orientation="portrait"
                        imageSrc="/assets/aistudio/image_9c5b1192.png"
                        fallbackImageSrc="https://drive.google.com/thumbnail?id=1U1LH8TYJ176lX8fUOAeH3L1OXGWrY3ZN&sz=w480"
                        caption="1000 câu trắc nghiệm Sinh lý học"
                        metaLabel="Đọc ngay · 7.4 MB"
                        onOpenReader={() => openReaderByIdOrConfig('gpsl-1000-tn')}
                      />
                      <FramedBookCard
                        compact
                        priority
                        orientation="portrait"
                        imageSrc="/assets/aistudio/image_a5077234.png"
                        fallbackImageSrc="https://drive.google.com/thumbnail?id=1lKwH-JIAICnArvoGioqMbmJgjDeQLW0a&sz=w480"
                        caption="Trắc nghiệm Sinh lý 2022"
                        metaLabel="Đọc ngay · 79.3 MB"
                        onOpenReader={() => openReaderByIdOrConfig('gpsl-tn-2022')}
                      />
                    </div>
                  </div>
                )}

                {hasTacnEbooks && (
                  <div>
                    <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2.5">
                      <h3 className="text-xs uppercase tracking-widest text-cyan-400 font-semibold">
                        Giáo trình &amp; EBook Tiếng Anh Chuyên Ngành (2)
                      </h3>
                      <p className="text-[11px] text-slate-400">
                        Thành viên có thể bấm <strong className="text-emerald-300">Chỉnh sửa</strong> để nạp trực tiếp tệp đang mở &amp; dùng Viết, Tô vùng, Văn bản, Sửa trang.
                      </p>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                      <FramedBookCard
                        compact
                        priority
                        orientation="portrait"
                        imageSrc="/api/drive-thumb/tacn-english-in-pharmacy"
                        fallbackImageSrc="https://drive.google.com/thumbnail?id=1KE1UYUcMssLzTJ7YEMKB0WfK85OHCV94&sz=w480"
                        caption="English in Pharmacy – Luisa Benigni"
                        metaLabel="Đọc ngay · 2.5 MB"
                        onOpenReader={() => openReaderByIdOrConfig('tacn-english-in-pharmacy')}
                        href="/api/drive-download/tacn-english-in-pharmacy"
                        fallbackHref="https://drive.google.com/uc?export=download&id=1KE1UYUcMssLzTJ7YEMKB0WfK85OHCV94"
                        downloadName="English_in_Pharmacy_Luisa_Benigni.pdf"
                      />
                      <FramedBookCard
                        compact
                        priority
                        orientation="portrait"
                        imageSrc="/api/drive-thumb/tacn-pharmacy-writing"
                        fallbackImageSrc="https://drive.google.com/thumbnail?id=1cURYOMgNaHoRNVFgReIC3SYo1XUabZg1&sz=w480"
                        caption="English for Pharmacy Writing &amp; Oral Communication"
                        metaLabel="Đọc ngay · 11.5 MB"
                        onOpenReader={() => openReaderByIdOrConfig('tacn-pharmacy-writing')}
                        href="/api/drive-download/tacn-pharmacy-writing"
                        fallbackHref="https://drive.google.com/uc?export=download&id=1cURYOMgNaHoRNVFgReIC3SYo1XUabZg1"
                        downloadName="English_for_Pharmacy_Writing_Oral_Communication.pdf"
                      />
                    </div>
                  </div>
                )}

                {/* Universal Course EBook & Slide Direct-Reading Shelf */}
                {coursePdfLinks.length > 0 && !hasSideBookCover && !hasTacnEbooks && (() => {
                  const portraitPdfs = coursePdfLinks.filter(
                    (link) => (detectedOrientations[link.url] ?? guessInitialOrientation(link)) === 'portrait'
                  );
                  const landscapePdfs = coursePdfLinks.filter(
                    (link) => (detectedOrientations[link.url] ?? guessInitialOrientation(link)) === 'landscape'
                  );

                  const renderPdfCard = (
                    link: ResourceLink,
                    orientation: 'portrait' | 'landscape'
                  ) => {
                    const cfg = getPdfReaderConfig(link, activeCourse.name);
                    const driveId = extractDriveFileId(link.url);
                    const isSlide =
                      orientation === 'landscape' ||
                      /slide|bài giảng|chuong|chương|bai|bài/i.test(link.label);
                    const thumbUrl = driveId
                      ? `/api/drive-thumb/${driveId}`
                      : link.url.endsWith('.png') || link.url.endsWith('.jpg')
                        ? resolveAssetUrl(link.url)
                        : '';
                    const fallbackThumb = driveId
                      ? `https://drive.google.com/thumbnail?id=${encodeURIComponent(driveId)}&sz=w480`
                      : undefined;

                    return (
                      <FramedBookCard
                        key={link.url + link.label}
                        compact
                        priority
                        orientation={orientation}
                        onOrientationDetected={(detected) =>
                          handleOrientationDetected(link.url, detected)
                        }
                        imageSrc={thumbUrl}
                        fallbackImageSrc={fallbackThumb}
                        caption={cfg.title}
                        metaLabel={`Đọc ngay · ${isSlide ? 'Slide' : 'EBook'}`}
                        onOpenReader={() => openReaderByIdOrConfig(cfg)}
                        href={cfg.downloadUrl}
                        fallbackHref={cfg.directDownloadUrl}
                        downloadName={`${cfg.title.replace(/[^a-zA-Z0-9_\u00C0-\u024F\u1EA0-\u1EF9]/g, '_')}.pdf`}
                      />
                    );
                  };

                  return (
                    <div className="space-y-5">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="text-xs uppercase tracking-widest text-cyan-400 font-semibold">
                          Giáo trình &amp; Slide bài giảng đọc trực tiếp ({coursePdfLinks.length})
                        </h3>
                        <p className="text-[11px] text-slate-400">
                          Bấm <strong className="text-cyan-300">Đọc ngay</strong> để mở trực tiếp trong trình đọc tương tác (kèm Viết, Tô vùng, Văn bản, Ghi chú &amp; Xuất PDF).
                        </p>
                      </div>

                      {portraitPdfs.length > 0 && (
                        <div className="space-y-2">
                          {landscapePdfs.length > 0 && (
                            <p className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                              Tài liệu &amp; EBook khổ dọc ({portraitPdfs.length})
                            </p>
                          )}
                          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                            {portraitPdfs.map((link) => renderPdfCard(link, 'portrait'))}
                          </div>
                        </div>
                      )}

                      {landscapePdfs.length > 0 && (
                        <div className="space-y-2">
                          <p className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                            Slide &amp; Tài liệu khổ ngang ({landscapePdfs.length})
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                            {landscapePdfs.map((link) => renderPdfCard(link, 'landscape'))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}

                {hasSideBookCover && (
                  <Suspense fallback={<div className="h-28 rounded-xl bg-[#0B1120] border border-slate-800" />}>
                    <DriveSlidesShelf
                      groups={GPSL_SLIDE_GROUPS}
                      heading="Slide bài giảng theo chuyên đề"
                      onOpenSlide={(slide) => openReaderByIdOrConfig(slide.id)}
                    />
                  </Suspense>
                )}

                <div>
                  {regularLinks.length > 0 && (
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                          <h3 className="text-xs uppercase tracking-widest text-cyan-400 font-semibold">
                            {hasSideBookCover
                              ? `Đề cương & Lịch giảng (${regularLinks.length})`
                              : `Truy cập nhanh tài liệu & thư mục (${regularLinks.length})`}
                          </h3>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {regularLinks.map((link) => {
                      const { Icon, tag } = getLinkMeta(link.kind, link.url);
                      const isPreviewable = getPreviewInfo(link.url, folderMode) !== null;
                      const isPreviewing = activePreviewLink?.url === link.url;
                      const isPdf = isPdfResource(link);

                      if (!isPreviewable) {
                        return (
                          <div
                            key={link.url + link.label}
                            className="group flex items-center justify-between gap-3 px-4 py-3 bg-[#0B1120] hover:bg-[#131C31] border border-slate-800 hover:border-cyan-400/60 rounded-lg transition-colors"
                          >
                            <a
                              href={resolveAssetUrl(link.url)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-3 min-w-0 flex-1"
                            >
                              <span className="p-2 rounded-md bg-cyan-400/10 text-cyan-400 shrink-0">
                                <Icon className="w-4 h-4" />
                              </span>
                              <span className="min-w-0">
                                <span className="block text-sm font-medium text-slate-100 group-hover:text-cyan-300 truncate">
                                  {link.label}
                                </span>
                                <span className="block text-[11px] font-mono text-slate-400">
                                  {tag}
                                </span>
                              </span>
                            </a>
                            <div className="flex items-center gap-2 shrink-0">
                              {isPdf && (
                                <button
                                  type="button"
                                  onClick={() => openReaderByIdOrConfig(getPdfReaderConfig(link, activeCourse?.name))}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded transition-colors cursor-pointer"
                                  title="Đọc tài liệu này trực tiếp"
                                >
                                  <BookOpen className="w-3.5 h-3.5" />
                                  <span>Đọc</span>
                                </button>
                              )}
                              <a
                                href={resolveAssetUrl(link.url)}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="Mở trong tab mới"
                                className="text-slate-500 hover:text-cyan-400 p-1"
                              >
                                <ExternalLink className="w-4 h-4" />
                              </a>
                            </div>
                          </div>
                        );
                      }

                      return (
                        <HoverPreviewCard
                          key={link.url + link.label}
                          url={link.url}
                          label={link.label}
                          folderMode={folderMode}
                          delayMs={2000}
                          onExpandPreview={setPreviewUrl}
                        >
                          <div
                            className={`group flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg border transition-colors ${
                              isPreviewing
                                ? 'bg-cyan-400/12 border-cyan-400 shadow-[0_0_0_1px_rgba(34,211,238,0.2)]'
                                : 'bg-[#0B1120] hover:bg-[#131C31] border-slate-800 hover:border-cyan-400/50'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => setPreviewUrl(link.url)}
                              className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                            >
                              <span
                                className={`p-2 rounded-md shrink-0 ${
                                  isPreviewing
                                    ? 'bg-cyan-400 text-slate-950'
                                    : 'bg-cyan-400/10 text-cyan-400'
                                }`}
                              >
                                <Icon className="w-4 h-4" />
                              </span>
                              <span className="min-w-0">
                                <span
                                  className={`block text-sm font-medium truncate ${
                                    isPreviewing
                                      ? 'text-cyan-200 font-semibold'
                                      : 'text-slate-100 group-hover:text-cyan-300'
                                  }`}
                                >
                                  {link.label}
                                </span>
                                <span className="block text-[11px] font-mono text-slate-400">
                                  {tag}
                                </span>
                              </span>
                            </button>

                            <div className="flex items-center gap-1.5 shrink-0">
                              {isPdf && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openReaderByIdOrConfig(getPdfReaderConfig(link, activeCourse?.name));
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded transition-colors cursor-pointer"
                                  title="Đọc tài liệu này trực tiếp"
                                >
                                  <BookOpen className="w-3.5 h-3.5" />
                                  <span>Đọc</span>
                                </button>
                              )}
                              <a
                                href={resolveAssetUrl(link.url)}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="Mở trong tab mới"
                                aria-label={`Mở ${link.label} trong tab mới`}
                                className="p-2 text-slate-400 hover:text-cyan-300 hover:bg-slate-800/70 rounded-md transition-colors shrink-0"
                              >
                                <ExternalLink className="w-4 h-4" />
                              </a>
                            </div>
                          </div>
                        </HoverPreviewCard>
                      );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Small Inline Preview Window Below File Links */}
            {activePreviewLink && activePreviewInfo ? (
              <div className="mt-4 border border-cyan-500/40 bg-[#0B1120] rounded-xl overflow-hidden shadow-[0_12px_32px_rgba(0,0,0,0.45)]">
                <div className="px-3.5 py-2 bg-[#070B14] border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="flex items-center gap-1 shrink-0" aria-hidden="true">
                      <span className="w-2 h-2 rounded-full bg-cyan-400" />
                      <span className="w-2 h-2 rounded-full bg-slate-600" />
                      <span className="w-2 h-2 rounded-full bg-slate-700" />
                    </span>
                    <Eye className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    <span className="text-xs font-medium text-slate-100 truncate">
                      {activePreviewLink.label}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {activePreviewInfo.isFolder && (
                      <button
                        type="button"
                        onClick={() =>
                          setFolderMode((prev) => (prev === 'list' ? 'grid' : 'list'))
                        }
                        title={
                          folderMode === 'list'
                            ? 'Chuyển sang dạng lưới'
                            : 'Chuyển sang dạng danh sách'
                        }
                        className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-mono text-slate-300 hover:text-cyan-300 bg-[#0E1525] border border-slate-800 hover:border-cyan-500/40 rounded transition-colors cursor-pointer"
                      >
                        {folderMode === 'list' ? (
                          <>
                            <LayoutGrid className="w-3 h-3" />
                            <span>Lưới</span>
                          </>
                        ) : (
                          <>
                            <List className="w-3 h-3" />
                            <span>Danh sách</span>
                          </>
                        )}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setIsLargePreview((prev) => !prev)}
                      title={isLargePreview ? 'Thu gọn khung đọc' : 'Mở khung đọc khổ lớn'}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono text-slate-200 hover:text-cyan-300 bg-[#0E1525] border border-slate-800 hover:border-cyan-500/40 rounded transition-colors cursor-pointer"
                    >
                      {isLargePreview ? (
                        <>
                          <Minimize2 className="w-3 h-3" />
                          <span>Thu gọn</span>
                        </>
                      ) : (
                        <>
                          <Maximize2 className="w-3 h-3" />
                          <span>Khổ lớn</span>
                        </>
                      )}
                    </button>

                    <a
                      href={resolveAssetUrl(activePreviewLink.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono text-cyan-300 hover:text-cyan-200 bg-[#0E1525] border border-slate-800 hover:border-cyan-500/40 rounded transition-colors"
                    >
                      <span>Mở tab mới</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>

                    <button
                      type="button"
                      onClick={() => setPreviewUrl(null)}
                      aria-label="Đóng cửa sổ xem trước"
                      className="p-1 text-slate-400 hover:text-slate-100 bg-[#0E1525] border border-slate-800 rounded transition-colors cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div
                  className={`w-full transition-all ${
                    isLargePreview
                      ? 'h-[72vh] sm:h-[82vh] min-h-[560px] max-h-[960px]'
                      : 'h-[360px] sm:h-[420px]'
                  } ${activePreviewInfo.isVideo ? 'bg-[#070B14]' : 'bg-slate-100'}`}
                >
                  <iframe
                    key={activePreviewInfo.embedUrl}
                    src={activePreviewInfo.embedUrl}
                    title={`Xem trước ${activePreviewLink.label}`}
                    className="w-full h-full border-0"
                    allowFullScreen
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
              </div>
            ) : (
              firstPreviewableUrl && (
                <div className="mt-3 px-3.5 py-2 bg-[#0B1120] border border-dashed border-slate-700 rounded-lg flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                  <span>
                    Nhấn vào bất kỳ tài liệu Drive, thư mục, Docs, Sheets hoặc Video phía trên để xem trước ngay tại đây.
                  </span>
                  <button
                    type="button"
                    onClick={() => setPreviewUrl(firstPreviewableUrl)}
                    className="inline-flex items-center gap-1 font-medium text-cyan-400 hover:text-cyan-300 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Mở xem trước</span>
                  </button>
                </div>
              )
            )}
                </div>

                {reportSubmissionLinks.length > 0 && (
                  <Suspense fallback={null}>
                    <ReportQrGrid
                      links={reportSubmissionLinks}
                      title={
                        activeCourse.id === 'hpt2'
                          ? 'Danh mục các link nộp bài báo cáo THHPT2 lớp D25'
                          : undefined
                      }
                      subtitle={
                        activeCourse.id === 'hpt2'
                          ? 'Quét mã QR bằng điện thoại hoặc bấm nút bên dưới để mở Form nộp bài theo giảng viên'
                          : undefined
                      }
                      courseCode={activeCourse.id === 'hpt2' ? 'THHPT2' : 'THHPT1'}
                      cardHeading={
                        activeCourse.id === 'hpt2'
                          ? 'Nộp bài báo cáo TH HPT2'
                          : 'Nộp bài báo cáo TH HPT1 lớp D25'
                      }
                    />
                  </Suspense>
                )}
              </div>
            );
          })()}

          {/* Scannable Structured Grid: Highlights + Chapters */}
          {activeCourse.specialTool !== 'hpt2-slides' &&
            (activeCourse.highlights.length > 0 ||
              (activeCourse.chapters && activeCourse.chapters.length > 0)) && (
            <div
              className={`grid grid-cols-1 ${
                activeCourse.highlights.length > 0 &&
                activeCourse.chapters &&
                activeCourse.chapters.length > 0
                  ? 'xl:grid-cols-12'
                  : ''
              } gap-5`}
            >
              {activeCourse.highlights.length > 0 && (
                <div
                  className={`${
                    activeCourse.chapters && activeCourse.chapters.length > 0
                      ? 'xl:col-span-5'
                      : ''
                  } bg-[#0B1120] border border-slate-800 rounded-xl p-4 sm:p-5`}
                >
                  <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-cyan-400 font-semibold">
                    <AlertCircle className="w-3.5 h-3.5" />
                    <h3>Điểm cần lưu ý</h3>
                  </div>
                  <ul className="mt-3 space-y-2.5">
                    {activeCourse.highlights.map((hl, idx) => (
                      <li
                        key={hl}
                        className="text-sm text-slate-200 flex items-start gap-2.5 leading-relaxed"
                      >
                        <span className="font-mono text-xs text-cyan-400 mt-0.5 shrink-0">
                          0{idx + 1}
                        </span>
                        <span>{hl}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {activeCourse.chapters && activeCourse.chapters.length > 0 && (
                <div
                  className={`${
                    activeCourse.highlights.length > 0 ? 'xl:col-span-7' : ''
                  } bg-[#0B1120] border border-slate-800 rounded-xl p-4 sm:p-5`}
                >
                  <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-slate-300 font-semibold">
                    <BookOpen className="w-3.5 h-3.5 text-cyan-400" />
                    <h3>Nội dung bài giảng &amp; Chuyên đề</h3>
                  </div>
                  <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {activeCourse.chapters.map((ch, idx) => (
                      <div
                        key={ch}
                        className="flex items-start gap-2 px-3 py-2 text-xs sm:text-sm bg-[#070B14] border border-slate-800/80 rounded-md text-slate-200"
                      >
                        <span className="font-mono text-[11px] text-cyan-400 mt-0.5 shrink-0">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span>{ch}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Detailed Course Posts / Regulations / Schedules from The D25B Times */}
          {activeCourse.sections && activeCourse.sections.length > 0 && (
            <div className="space-y-4">
              {activeCourse.sections.map((sec) => (
                <div
                  key={sec.title}
                  className="bg-[#0B1120] border border-slate-800 rounded-xl p-4 sm:p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <h3 className="font-heading text-base font-bold text-slate-50">
                      {sec.title}
                    </h3>
                    {sec.badge && (
                      <span className="px-2 py-0.5 text-[11px] font-mono font-medium bg-cyan-400/10 text-cyan-300 border border-cyan-400/30 rounded">
                        {sec.badge}
                      </span>
                    )}
                  </div>
                  <ul className="space-y-2">
                    {sec.items.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2.5 px-3 py-2 text-xs sm:text-sm bg-[#070B14] border border-slate-800/80 rounded-lg text-slate-200 leading-relaxed"
                      >
                        <span className="text-cyan-400 font-mono mt-0.5 shrink-0">›</span>
                        <span>{renderTextWithLinks(item)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}

          {/* Faculty Contacts if present */}
          {activeCourse.specialTool !== 'hpt2-slides' &&
            activeCourse.facultyContact &&
            activeCourse.facultyContact.length > 0 && (
            <div className="bg-[#0B1120] border border-slate-800 rounded-xl p-4 sm:p-5">
              <h3 className="text-xs uppercase tracking-widest text-slate-400 font-semibold mb-3">
                Liên hệ Bộ môn &amp; Phụ trách
              </h3>
              <div className="space-y-2">
                {activeCourse.facultyContact.map((fc) => (
                  <FacultyContactItem key={fc} raw={fc} />
                ))}
              </div>
            </div>
          )}

          {/* Special Interactive Course Utilities */}
          {activeCourse.specialTool === 'hpt1-filename' && <Hpt1FilenameBuilder />}
          {activeCourse.specialTool === 'ptkn-pdf-builder' && (
            <Hpt2DeductionRubricSection onOpenReader={openReaderByIdOrConfig} />
          )}
          {activeCourse.specialTool === 'tthcm-rubric' && (
            <TthcmStageRubricSection onOpenReader={openReaderByIdOrConfig} />
          )}
          {activeCourse.specialTool === 'ptn2-checklist' && <Ptn2PrepChecklist />}
          {activeCourse.specialTool === 'chemdraw-notice' && (
            <div className="border border-cyan-500/30 bg-[#0B1120] rounded-xl p-4 text-sm text-slate-300">
              <span className="font-semibold text-cyan-300">Yêu cầu phần mềm:</span> Bộ môn yêu cầu sinh viên cài đặt{' '}
              <span className="font-mono font-medium text-cyan-400">ChemDraw ≥ 18.0</span> trước khi bắt đầu học phần để phục vụ vẽ công thức cấu tạo và cơ chế phản ứng.
            </div>
          )}
        </section>
      ) : (
        /* Default Uncollapsed Course List shown immediately upon opening a Năm - Học Kỳ */
        <section className="w-full bg-[#0E1525] border border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-4 bg-[#0B1120] border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-mono uppercase tracking-widest text-cyan-400">
                {activeSemesterLabel}
              </p>
              <h2 className="mt-0.5 font-heading text-lg sm:text-xl font-bold text-slate-50">
                Danh sách học phần ({filteredCourses.length} môn)
              </h2>
            </div>
            <p className="text-xs text-slate-400">
              Chọn một môn học bên dưới để mở tài liệu và thông tin chi tiết
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-[#0B1120]/70 border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400 font-mono">
                <tr>
                  <th scope="col" className="py-2.5 pl-5 pr-3 font-medium">
                    Mã HP
                  </th>
                  <th scope="col" className="py-2.5 px-3 font-medium">
                    Tên học phần
                  </th>
                  <th scope="col" className="py-2.5 px-3 font-medium whitespace-nowrap">
                    Học kỳ
                  </th>
                  <th scope="col" className="py-2.5 px-3 font-medium text-right whitespace-nowrap">
                    Tài liệu
                  </th>
                  <th scope="col" className="py-2.5 pl-2 pr-5 font-medium text-right">
                    <span className="sr-only">Mở</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-sm">
                {filteredCourses.map((course) => (
                  <tr
                    key={course.id}
                    onClick={() => handleSelectCourse(course.id)}
                    className="group hover:bg-[#131C31] transition-colors cursor-pointer"
                  >
                    <td className="py-3.5 pl-5 pr-3 align-top whitespace-nowrap">
                      <span className="inline-block px-2 py-0.5 text-xs font-mono font-semibold bg-cyan-400/10 text-cyan-300 border border-cyan-400/25 rounded">
                        {course.shortCode}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 align-top">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectCourse(course.id);
                        }}
                        className="text-left font-heading font-bold text-slate-100 group-hover:text-cyan-300 transition-colors cursor-pointer"
                      >
                        {course.name}
                      </button>
                    </td>
                    <td className="py-3.5 px-3 align-top text-xs font-mono text-slate-400 whitespace-nowrap">
                      {COMPACT_SEMESTER_MAP[course.semesterKey]}
                    </td>
                    <td className="py-3.5 px-3 align-top text-right text-xs font-mono text-cyan-400 whitespace-nowrap">
                      {course.links.length} link
                    </td>
                    <td className="py-3.5 pl-2 pr-5 align-top text-right">
                      <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-cyan-400 inline-block transition-transform group-hover:translate-x-0.5" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {isPdfToolOpen && (
        <Suspense fallback={null}>
          <PdfReportToolModal
            isOpen={isPdfToolOpen}
            onClose={() => setIsPdfToolOpen(false)}
            defaultMon={activeCourse?.id === 'hpt1' ? 'THHPT1' : 'THHPT2'}
            courseTitle={activeCourse?.name || 'Thực Hành - Hoá Phân Tích 2 (THHPT2)'}
          />
        </Suspense>
      )}

      {activeReader !== null && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-[80] flex items-center justify-center bg-[#070B14]/95 text-slate-200 text-sm">
              Đang mở trình đọc tương tác...
            </div>
          }
        >
          <InteractivePdfModal
            key={activeReader.bookId}
            isOpen
            onClose={() => setActiveReader(null)}
            bookId={activeReader.bookId}
            title={activeReader.title}
            pdfUrl={activeReader.pdfUrl}
            downloadUrl={activeReader.downloadUrl}
            directDownloadUrl={activeReader.directDownloadUrl}
            drivePreviewUrl={activeReader.drivePreviewUrl}
            folderUrl={activeReader.folderUrl}
            sizeLabel={activeReader.sizeLabel}
            user={user}
            autoDriveBackup={autoDriveBackup}
            onOpenMemberModal={onOpenMemberModal}
          />
        </Suspense>
      )}
    </div>
  );
}
