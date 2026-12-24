import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  ExternalLink,
  FileText,
  MapPin,
  Search,
  X,
} from 'lucide-react';
import {
  KST_EXAM_VIOLATION_POLICY_URL,
  KST_MIDTERM_META,
  KST_MIDTERM_PDF,
  KST_MIDTERM_STUDENTS,
} from '../data/kstMidtermExamData';

function normalizeVi(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

export function KstStudentLookupCard() {
  const [query, setQuery] = useState('');

  const trimmed = query.trim();
  const normalized = normalizeVi(trimmed);
  const canSearch = normalized.length >= 2;

  const matches = useMemo(() => {
    if (!canSearch) return [];
    return KST_MIDTERM_STUDENTS.filter(
      (st) =>
        st.sbd.includes(normalized) ||
        st.mssv.includes(normalized) ||
        normalizeVi(st.fullName).includes(normalized)
    );
  }, [canSearch, normalized]);

  const MAX_DISPLAY = 8;
  const visibleMatches = matches.slice(0, MAX_DISPLAY);

  return (
    <div className="rounded-xl bg-[#0B1120] border border-slate-800 p-4 sm:p-5 space-y-4">
      <div>
        <h3 className="font-heading text-base sm:text-lg font-bold text-slate-50">
          Tra cứu Tên, SBD &amp; Phòng thi
        </h3>
        <p className="mt-0.5 text-xs text-slate-400">
          Nhập họ tên (có hoặc không dấu), MSSV hoặc SBD để xem ngay số báo danh và giảng đường dự thi.
        </p>
      </div>

      {/* Search Bar Only */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Nhập họ tên, MSSV (vd: 511256001) hoặc SBD (vd: 10001)..."
          aria-label="Tra cứu tên, SBD và phòng thi giữa kỳ Ký sinh trùng"
          className="w-full pl-10 pr-9 py-2.5 rounded-lg bg-[#0E1525] border border-amber-400/50 focus:border-amber-300 focus:outline-none text-sm text-slate-100 placeholder:text-slate-500"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Xóa từ khóa tìm kiếm"
            className="p-1 rounded text-slate-400 hover:text-slate-100 absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Results appear ONLY after user enters a search query */}
      {canSearch && (
        <div className="space-y-3">
          {matches.length === 0 ? (
            <p className="py-4 text-center text-xs sm:text-sm text-slate-400 rounded-lg border border-dashed border-slate-800">
              Không tìm thấy thí sinh khớp với &ldquo;{trimmed}&rdquo;. Vui lòng kiểm tra lại họ tên, MSSV hoặc SBD.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {visibleMatches.map((st) => (
                  <div
                    key={st.sbd}
                    className="rounded-xl border border-amber-400/55 bg-gradient-to-br from-[#23190C] via-[#121A2B] to-[#0D1524] p-4 flex flex-col justify-between gap-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-heading text-base font-bold text-slate-50 truncate">
                          {st.fullName}
                        </p>
                        <p className="text-xs font-mono text-cyan-300 tabular-nums">
                          MSSV: {st.mssv} · Lớp {st.className} · {st.gender}
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 font-mono text-sm font-bold shrink-0">
                        {st.room}
                      </span>
                    </div>
                    <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-mono text-slate-200">
                        SBD: <strong className="text-amber-300 text-sm">{st.sbd}</strong>
                      </span>
                      <span className="text-slate-300">7h30 CN 27/12 (có mặt 7h15)</span>
                    </div>
                  </div>
                ))}
              </div>
              {matches.length > MAX_DISPLAY && (
                <p className="text-xs text-slate-400">
                  Tìm thấy {matches.length} kết quả khớp — vui lòng nhập đầy đủ hơn (họ tên đầy đủ hoặc MSSV) để thu hẹp.
                </p>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

export function KstExamNoticeSection({
  onOpenPdf,
}: {
  onOpenPdf?: (pdfUrl: string, title: string) => void;
} = {}) {
  return (
    <div className="space-y-5">
      {/* Search-only Lookup Bar (Placed first for instant access) */}
      <KstStudentLookupCard />

      {/* Prominent Midterm Exam Announcement */}
      <div className="rounded-xl border-2 border-amber-400/55 bg-gradient-to-br from-[#23170A] via-[#121623] to-[#0E1826] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] font-mono font-bold uppercase tracking-wider bg-amber-400 text-slate-950 rounded">
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Thông báo khẩn · Điều chỉnh giảng đường thi</span>
          </span>
          <span className="text-[11px] font-mono text-slate-400">
            Mã HP: {KST_MIDTERM_META.courseCode}
          </span>
        </div>

        <div>
          <h3 className="font-heading text-lg sm:text-xl font-bold text-slate-50 leading-snug">
            THÔNG BÁO SỐ BÁO DANH VÀ GIẢNG ĐƯỜNG THI GIỮA KỲ HP KÝ SINH TRÙNG (HK2 NH 2026–2027)
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
          <div className="rounded-lg bg-[#0B1120]/90 border border-slate-800 p-3.5 flex items-start gap-3">
            <CalendarClock className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
            <div>
              <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                Thời gian thi
              </p>
              <p className="mt-0.5 font-semibold text-amber-200">
                {KST_MIDTERM_META.dateLabel}
              </p>
              <p className="mt-0.5 text-xs text-slate-400">
                Có mặt trước <strong className="text-slate-200">15 phút (7h15)</strong> để gọi tên vào phòng thi.
              </p>
            </div>
          </div>

          <div className="rounded-lg bg-[#0B1120]/90 border border-slate-800 p-3.5 flex items-start gap-3">
            <MapPin className="w-5 h-5 text-cyan-300 shrink-0 mt-0.5" />
            <div>
              <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                Địa điểm thi
              </p>
              <p className="mt-0.5 font-semibold text-cyan-200">
                {KST_MIDTERM_META.location}
              </p>
            </div>
          </div>
        </div>

        {/* Reason for Change */}
        <div className="rounded-lg border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs sm:text-sm text-rose-100 leading-relaxed">
          <strong className="text-rose-300">Lý do điều chỉnh giảng đường thi:</strong>{' '}
          {KST_MIDTERM_META.adjustReason}
        </div>

        {/* Required Notes */}
        <div className="rounded-lg bg-[#0B1120]/85 border border-slate-800 p-4 space-y-1.5 text-xs sm:text-sm text-slate-300 leading-relaxed">
          <p className="font-semibold text-slate-100 mb-1">Ghi chú bắt buộc:</p>
          <p>• Sinh viên có mặt trước <strong>15 phút</strong> so với giờ thi để được gọi tên vào phòng thi.</p>
          <p>• Mang theo <strong>Thẻ sinh viên</strong>.</p>
          <p>
            • Tham khảo lại quy định xử lý vi phạm quy chế thi:{' '}
            <a
              href={KST_EXAM_VIOLATION_POLICY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-cyan-300 hover:text-cyan-200 underline underline-offset-2 font-medium"
            >
              2971_QUY ĐỊNH XỬ LÝ VI PHẠM QUY CHẾ THI.pdf
            </a>
          </p>
          <p className="pt-1 italic text-amber-200/90">
            Chúc các bạn thi tốt và đạt kết quả cao. Trân trọng!
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          {onOpenPdf && (
            <button
              type="button"
              onClick={() => onOpenPdf(KST_MIDTERM_PDF, 'Danh sách thi giữa kỳ Ký sinh trùng HK2')}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg transition-colors whitespace-nowrap cursor-pointer shadow-md"
            >
              <FileText className="w-4 h-4" />
              <span>Đọc trực tiếp (Interactive Reader)</span>
            </button>
          )}
          <a
            href={KST_MIDTERM_PDF}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors whitespace-nowrap"
          >
            <FileText className="w-4 h-4" />
            <span>Mở PDF Danh sách thi gốc</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <a
            href={KST_EXAM_VIOLATION_POLICY_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium text-cyan-200 bg-[#0B1120] border border-cyan-500/40 hover:border-cyan-300 rounded-lg transition-colors whitespace-nowrap"
          >
            <FileText className="w-4 h-4" />
            <span>Quy định vi phạm quy chế thi (2971)</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
