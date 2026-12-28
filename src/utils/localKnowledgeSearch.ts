import {
  CONTACTS,
  COURSES,
  DEADLINES,
  DRL_GUIDES,
  DRL_LINKS,
  EXAM_FORMS,
  EXTERNAL_STUDY_TOOLS,
  HandbookTab,
  LIBRARY_RESOURCES,
  NavSection,
  ORIENTATION_DOCS,
  REGISTRATION_WINDOWS,
  SCHOOL_NOTICES,
  SEARCH_INDEX,
  SearchIndexItem,
} from '../data/d25bData';
import { HK2_SCHEDULE_EVENTS } from '../data/hk2ScheduleEventsData';
import { KST_MIDTERM_META, KST_MIDTERM_STUDENTS } from '../data/kstMidtermExamData';
import {
  buildIndex,
  isGreetingOrThanks,
  isReasoningNormalized,
  normalize,
  renderHits,
  search as idfSearch,
} from '../../server/localSearch';

export interface LocalSearchResolution {
  handledLocally: boolean;
  answerText: string;
  relatedItems: SearchIndexItem[];
}

const REASONING_TRIGGERS = [
  'so sanh',
  'phan tich',
  'giai thich',
  'tai sao',
  'vi sao',
  'lap ke hoach',
  'len ke hoach',
  'lo trinh',
  'tong hop',
  'tom tat',
  'tu van',
  'goi y',
  'phan biet',
  'danh gia',
  'nen chon',
  'nen lam',
  'kinh nghiem',
  'chien luoc',
  'viet giup',
  'soan giup',
  'tinh toan',
  'tinh diem',
];

function normalizeText(input: string): string {
  return normalize(input);
}

export function isReasoningQuery(queryText: string): boolean {
  const padded = ` ${normalizeText(queryText)} `;
  return (
    isReasoningNormalized(queryText) ||
    REASONING_TRIGGERS.some((kw) => padded.includes(` ${kw} `))
  );
}

export function findRelatedLinks(queryText: string): SearchIndexItem[] {
  const rawTokens = queryText
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t.length >= 2);
  if (rawTokens.length === 0) return [];

  const normTokens = normalizeText(queryText)
    .split(/\s+/)
    .filter((t) => t.length >= 2);

  return SEARCH_INDEX.map((item) => {
    const haystack = `${item.title} ${item.subtitle} ${item.keywords}`.toLowerCase();
    const normHaystack = normalizeText(haystack);

    let score = 0;
    for (const t of rawTokens) {
      if (haystack.includes(t)) score += 2;
    }
    for (const nt of normTokens) {
      if (normHaystack.includes(nt)) score += 1;
    }
    return { item, score };
  })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((entry) => entry.item);
}

const TOPIC_RULES: {
  id: string;
  keywords: string[];
  answer: string;
  target: { section: NavSection; handbookTab?: HandbookTab; courseId?: string };
  title: string;
}[] = [
  {
    id: 'phuc-khao',
    title: 'Đơn & Quy chế phúc khảo điểm thi',
    keywords: ['phuc khao', 'cham lai', 'kh-dt-dn', 'khao thi', 'xin xem bai'],
    target: { section: 'handbook', handbookTab: 'exam' },
    answer:
      '• Thời hạn phúc khảo: Trong vòng **7 ngày** kể từ ngày công bố điểm.\n• Nơi nộp đơn trực tiếp: Phòng KH-ĐT-ĐN (sảnh tầng trệt tòa hành chính, một bên Vườn Dược Liệu, đối diện cửa chính — không cần qua lớp trưởng).\n• Email Phòng KH-ĐT-ĐN: ree.sp@ump.edu.vn\n• Biểu mẫu & chi tiết đã có sẵn trong mục Cẩm nang → Khảo thí.',
  },
  {
    id: 'quy-dinh-danh-gia-hoc-phan',
    title: 'Quy định học phần lý thuyết (K2025 trở về trước & K2026+)',
    keywords: [
      'vang thi giua ky',
      'vang hoc 20',
      '20 so tiet',
      'khong duoc danh gia cuoi ky',
      'hoc phan ly thuyet',
      'k2025 tro ve truoc',
      'khoa k2026',
      'diem thanh phan',
      'kiem tra thuong xuyen',
      'trong so',
      'nho hon 2 tin chi',
      'duoi 2 tin chi',
      'thang diem 10',
      'de cuong chi tiet',
    ],
    target: { section: 'handbook', handbookTab: 'exam' },
    answer:
      '• **SV từ K2025 trở về trước (học phần lý thuyết):**\n  - Vắng thi giữa kỳ không có lý do chính đáng → **không được đánh giá cuối kỳ**.\n  - Vắng học **>20% số tiết lên lớp** → **không được đánh giá cuối kỳ**.\n• **Đăng ký học các học phần của khóa K2026 trở đi:**\n  - Tối thiểu **3 điểm thành phần**: Kiểm tra thường xuyên (**20%**) + Thi giữa kỳ (**25%**) + Thi cuối kỳ (**55%**).\n  - Học phần **< 2 tín chỉ** có thể chỉ có **2 điểm đánh giá**: Thi giữa kỳ (**30%**) + Thi cuối kỳ (**70%**).\n• Các điểm đánh giá theo **thang điểm 10**. Xem chi tiết phương pháp, hình thức và trọng số trong **đề cương chi tiết tại trang e-learning**.',
  },
  {
    id: 'kham-suc-khoe',
    title: 'Lịch Khám sức khỏe Trường Dược (01/12–05/12/2026)',
    keywords: ['kham suc khoe', 'suc khoe', 'umc care', 'so ho so', '217 hong bang', '5470', 'cong dan so', 'vneid'],
    target: { section: 'handbook', handbookTab: 'bhyt' },
    answer:
      '• **Địa điểm:** Lầu 1 - Khối C (đối diện Đại giảng đường, 217 Hồng Bàng, P. Chợ Lớn).\n• **Hóa dược & CNDP:** Hóa dược 2026 (Chiều 01/12 · 14g00); Hóa dược 2025 (Sáng 02/12 · 9g00); Hóa dược 2024 & CNDP 2026 (Sáng 02/12 · 10g00).\n• **Dược học 2026:** Thứ 5 (03/12) 7g30 (Tổ 1–10), 9g00 (Tổ 11–25), 10g00 (Tổ 26–35), 13g00 (Tổ 36–40).\n• **Dược học 2025 (Khóa D25):** Thứ 5 (03/12) 13g00 (Tổ 1–5), 14g00 (Tổ 6–18), 15g00 (Tổ 19–25) · Thứ 6 (04/12) 7g30 (Tổ 26–34), 9g00 (Tổ 35–40).\n• **Dược học 2024:** Thứ 6 (04/12) 9g00 (Tổ 1–7), 10g00 (Tổ 8–20), 13g00 (Tổ 21–30), 14g00 (Tổ 31–42).\n• **Dược học 2023 & 2022:** D23 chiều 04/12 (Tổ 1–15) & sáng 05/12 (Tổ 16–41); D22 thứ 7 (05/12) 10g00–15g00 (Tổ 1–41).\n• **Lưu ý:** SV >= 18 tuổi (chưa đủ 18t dự kiến khám 12/12/2026). Khai báo **UMC Care** trước 01 ngày & xem kết quả trên Công dân số/VNeID sau 5–7 ngày.',
  },
  {
    id: 'bhyt',
    title: 'Hướng dẫn BHYT 9 tháng (473.850đ)',
    keywords: ['bhyt', 'bao hiem y te', '473850', '473.850', 'vssid', 'chuyen khoan'],
    target: { section: 'handbook', handbookTab: 'bhyt' },
    answer:
      '• BHYT đợt 9 tháng (01/04/2026 – 31/12/2026): mức đóng **473.850đ** (hạn 16h00 ngày 20/03/2026).\n• Bước 1: Điền form: https://forms.office.com/r/KMcXuG6ytD\n• Bước 2: Chuyển khoản ĐHYD TP.HCM — Vietcombank `0511000099999` (CN Sài Thành) hoặc Vietinbank `112000093351` (CN 5), cú pháp: `BHYT MSSV HO VA TEN`.\n• Ảnh thẻ BHYT xem trực tiếp trên ứng dụng VssID.',
  },
  {
    id: 'gui-xe',
    title: 'Nhà xe & Bãi đỗ tại 41–43 Đinh Tiên Hoàng',
    keywords: ['gui xe', 'nha xe', 'bai do', 'bom lop', 'thao cam vien', 'diamond plaza', 'the sinh vien'],
    target: { section: 'handbook', handbookTab: 'campus' },
    answer:
      '• Từ 01/01/2026: **Miễn phí 100%** gửi xe cho sinh viên khi xuất trình Thẻ SV (không để laptop/ví tiền trong cốp xe).\n• Giờ mở cửa: T2–T7 `06h00–21h00`, CN `06h00–17h00` (nghỉ Lễ, Tết). Qua cổng dắt bộ 5m.\n• Có máy bơm lốp miễn phí trước khu tự học. Dịp lễ có thể gửi tại Diamond Plaza, ĐH KHXH&NV, SVĐ Hoa Lư hoặc Thảo Cầm Viên (đóng 17–19h).',
  },
  {
    id: 'blouse',
    title: 'Quy định áo Blouse & Văn hóa phòng thí nghiệm',
    keywords: ['blouse', 'ao blouse', 'phong thi nghiem', 'giay kin mui', 'nails', 'mong tay'],
    target: { section: 'handbook', handbookTab: 'campus' },
    answer:
      '• Tuyệt đối không mặc áo Blouse ra đường; chỉ mặc trong khuôn viên trường.\n• Chuẩn bị ít nhất 2 áo Blouse (trường phát miễn phí 1 áo dịp Lễ Khoác Áo Blouse); có thể mượn tại VP Đoàn TN – Hội SV (T2–T6, 08h00–16h30).\n• Phòng thí nghiệm bắt buộc mang giày/dép kín mũi chân; các bộ môn Hóa yêu cầu cắt ngắn móng tay, không dùng nails giả.',
  },
  {
    id: 'drl',
    title: 'Điểm rèn luyện & Chấm ĐRL HK1 2026–2027',
    keywords: ['drl', 'diem ren luyen', 'cham drl', 'hk1', 'forms drl', '5 tot', 'minh chung', '5158', '1706'],
    target: { section: 'handbook', handbookTab: 'drl' },
    answer:
      '• Đợt chấm ĐRL HK1 NH 2026–2027 diễn ra từ **07h00 ngày 27/11/2026 đến 17h00 ngày 29/11/2026** qua Microsoft Forms.\n• Khối D25B điền đúng Form **DCQ2025**.\n• Tên file minh chứng PDF nộp cuối Form bắt buộc: `Tổ - MSSV - Họ và tên - Lớp - Ngày tháng năm sinh` (Tổ 2 chữ số; Ví dụ: `01 – 511186433 - Nguyễn Văn A – D18 – 07052000`). Đặt sai cú pháp bị **TRỪ 2 ĐIỂM**.\n• Vào mục **Cẩm nang → Điểm rèn luyện & SV 5 Tốt** để lấy link Forms và công cụ tạo tên file chuẩn.',
  },
  {
    id: 'lien-he',
    title: 'Đầu mối liên hệ Lớp trưởng & Phòng Đào tạo',
    keywords: ['lien he', 'lop truong', 'zalo', 'minh huy', 'dia chi truong', 'email phong', 'ree.sp'],
    target: { section: 'handbook', handbookTab: 'admin' },
    answer:
      `• Lớp trưởng: **${CONTACTS.classPresident.name}** · Zalo \`${CONTACTS.classPresident.zalo}\`\n• ${CONTACTS.academicOffice.name} (${CONTACTS.academicOffice.school})\n• Địa chỉ: ${CONTACTS.academicOffice.address}\n• Email: ${CONTACTS.academicOffice.email}\n• Website: ${CONTACTS.academicOffice.website}`,
  },
  {
    id: 'hpt1-filename',
    title: 'Chuẩn đặt tên & nộp bài Thực hành Hóa Phân Tích 1',
    keywords: ['thhpt1', 'hoa phan tich 1', 'ten file', 'onedrive', 'bao cao hpt1'],
    target: { section: 'study', courseId: 'hpt1' },
    answer:
      '• Báo cáo TH Hóa Phân Tích 1 viết tay 100%, ghép thành 1 file PDF upload OneDrive và nộp Form trong vòng **24 giờ** kể từ buổi thực hành.\n• Cú pháp tên file chuẩn: `THHPT1_D25_Nhóm_Mã bài_STT_Họ Tên_MSSV`.\n• Trong Kho học phần môn HPT1 có sẵn công cụ tạo nhanh tên file đúng chuẩn.',
  },
  {
    id: 'hpt2-pdf-tool',
    title: 'Công cụ Tạo file PDF bài báo cáo TT HPT & KN',
    keywords: ['thhpt2', 'thuc hanh hoa phan tich 2', 'hoa phan tich 2', 'hpt2', 'ptkn', 'tao pdf', 'bao cao hpt2', 'kmno4', 'hplc', 'nitrit', 'scan', 'dinh kem pdf', 'daranox'],
    target: { section: 'study', courseId: 'hpt2' },
    answer:
      '• Học phần **Thực Hành - Hoá Phân Tích 2 (THHPT2)** & **HPT1** đã tích hợp công cụ **Tạo file PDF bài báo cáo TT HPT & KN** (mở trong cửa sổ nổi ngay trên trang).\n• Hỗ trợ **tự động scan** khi chọn ảnh có sẵn, **đính kèm/ghép file PDF có sẵn**, cắt gọn, chèn chữ và đặt tên file chuẩn `{Môn}_{Lớp}_{Mã bài}_N{Nhóm}_{STT}_{MSSV}_{Họ tên}.pdf`.',
  },
  {
    id: 'hpt2-rubric',
    title: 'Bảng quy định điểm trừ báo cáo TT HPT2 & Thang điểm R',
    keywords: ['diem tru', 'bang quy dinh', 'thang diem', 'he so tuong quan', 'r2', 'do pha loang', 'chu ky gv', 'sai so', 'thhpt2', 'tt hpt2'],
    target: { section: 'study', courseId: 'hpt2' },
    answer:
      '• **Các lỗi trừ điểm nặng trong báo cáo TT HPT2**: Thiếu nhân độ pha loãng D (`-2,0 đ`); thiếu thông số đo / đồ thị thiếu tên / không ghi số dd X / thiếu sắc ký đồ-phổ-sơ đồ khối / không vẽ đồ thị / không có giá trị R / không có chữ ký GV (`-1,0 đ`).\n• **Xin thêm dung dịch định lượng X**: Thực tập **không trừ điểm** (bài thi có thang điểm riêng). KQ cuối thường lấy **4 chữ số lẻ sau dấu phẩy**.\n• **Thang điểm theo R** (thầy cô chấm trên R, không phải R²): `R ≥ 0,998` giữ nguyên; `0,995 ≤ R < 0,998` trừ 1 đ; `0,990 ≤ R < 0,995` trừ 2 đ; `R < 0,990` trừ 3 đ.',
  },
  {
    id: 'ptn2-rules',
    title: 'Nội quy Thực tập Hóa Lý Dược (PTN 2)',
    keywords: ['ptn 2', 'ptn2', 'hoa ly duoc', 'cndp', 'di tre'],
    target: { section: 'study', courseId: 'ptn2' },
    answer:
      '• Thực tập Hóa Lý Dược tại PTN 2 – BM CNDP: Ca sáng **7h30**, Ca chiều **13h00**.\n• Đi trễ quá **15 phút** được tính là vắng buổi thực tập.\n• Cần chuẩn bị đủ 7 bước trước khi đến lớp theo danh sách kiểm tra trong Kho học phần.',
  },
  {
    id: 'dkhp-windows',
    title: 'Khung giờ Đăng ký học phần (ĐKHP)',
    keywords: ['dkhp', 'dang ky hoc phan', 'khung gio', 'tin chi', 'sv.ump.edu.vn'],
    target: { section: 'deadline' },
    answer:
      REGISTRATION_WINDOWS.map(
        (w) => `• **${w.cohort}**: ${w.start} → ${w.end} (${w.note})`
      ).join('\n') + `\n• Cổng thực hiện: ${CONTACTS.studentPortal}`,
  },
];

let cachedClientIndex: ReturnType<typeof buildIndex> | null = null;

function getClientSearchIndex() {
  if (!cachedClientIndex) {
    cachedClientIndex = buildIndex(
      {
        contacts: CONTACTS,
        deadlines: DEADLINES,
        schoolNotices: SCHOOL_NOTICES,
        registrationWindows: REGISTRATION_WINDOWS,
        courses: COURSES.map((c) => {
          const nowMs = Date.now();
          return {
            name: c.name,
            shortCode: c.shortCode,
            semester: c.semester,
            category: c.category,
            summary: c.summary,
            highlights: c.highlights,
            chapters: c.chapters,
            sections: c.sections?.filter(
              (s) => !s.expiresAt || new Date(s.expiresAt).getTime() >= nowMs
            ),
            onlineClasses:
              c.onlineClasses &&
              (!c.onlineClasses.expiresAt || new Date(c.onlineClasses.expiresAt).getTime() >= nowMs)
                ? {
                    ...c.onlineClasses,
                    items: c.onlineClasses.items.filter(
                      (item) => !item.expiresAt || new Date(item.expiresAt).getTime() >= nowMs
                    ),
                  }
                : undefined,
            facultyContact: c.facultyContact,
            links: c.links.filter(
              (l) => !l.expiresAt || new Date(l.expiresAt).getTime() >= nowMs
            ),
          };
        }),
        examForms: EXAM_FORMS,
        orientationDocs: ORIENTATION_DOCS,
        drlLinks: DRL_LINKS,
        drlGuides: DRL_GUIDES,
        library: LIBRARY_RESOURCES,
        externalStudyTools: EXTERNAL_STUDY_TOOLS,
      },
      {
        contacts: 'Liên hệ',
        deadlines: 'Deadline',
        schoolNotices: 'Thông báo trường',
        registrationWindows: 'Đăng ký học phần',
        courses: 'Học phần',
        examForms: 'Biểu mẫu khảo thí',
        orientationDocs: 'Tài liệu định hướng',
        drlLinks: 'Điểm rèn luyện',
        drlGuides: 'Hướng dẫn ĐRL',
        library: 'Thư viện',
        externalStudyTools: 'Công cụ học tập',
      }
    );
  }
  return cachedClientIndex;
}

export function tryResolveQueryLocally(queryText: string): LocalSearchResolution {
  const trimmed = queryText.trim();
  if (!trimmed) {
    return { handledLocally: false, answerText: '', relatedItems: [] };
  }

  // 0. Zero-token greeting / thanks short-circuit
  const greeting = isGreetingOrThanks(trimmed);
  if (greeting.matched) {
    return {
      handledLocally: true,
      answerText: greeting.reply,
      relatedItems: [],
    };
  }

  // If user clearly asks for reasoning / comparison / planning / synthesis, defer to Gemini AI
  if (isReasoningQuery(trimmed)) {
    return {
      handledLocally: false,
      answerText: '',
      relatedItems: findRelatedLinks(trimmed),
    };
  }

  const norm = normalizeText(trimmed);

  // 0.5 Instant KST midterm exam SBD / room lookup by MSSV, SBD, or name
  const mssvMatch = norm.match(/\b(511\d{6})\b/);
  const sbdMatch = norm.match(/\b([1-4]0\d{3})\b/);
  const hasKstLookupIntent =
    Boolean(mssvMatch) ||
    Boolean(sbdMatch) ||
    /\b(sbd|so bao danh|phong thi|giang duong)\b/.test(norm);

  if (hasKstLookupIntent) {
    let matches = KST_MIDTERM_STUDENTS;
    if (mssvMatch) {
      matches = matches.filter((s) => s.mssv === mssvMatch[1]);
    } else if (sbdMatch) {
      matches = matches.filter((s) => s.sbd === sbdMatch[1]);
    } else {
      const nameClean = norm
        .replace(
          /\b(tra cuu|tim|xem|cho minh|cho em|sbd|so bao danh|phong thi|giang duong|thi|giua ky|ky sinh trung|ki sinh trung|kst|cua|la|o|dau|nao)\b/g,
          ' '
        )
        .replace(/\s+/g, ' ')
        .trim();
      if (nameClean.length >= 2) {
        matches = matches.filter(
          (s) =>
            normalizeText(s.fullName).includes(nameClean) ||
            normalizeText(s.room) === nameClean
        );
      } else {
        matches = [];
      }
    }

    if (matches.length > 0 && matches.length <= 8) {
      const lines = matches.map(
        (s) =>
          `• **${s.fullName}** (${s.className} · MSSV \`${s.mssv}\`)\n  SBD: **${s.sbd}** · Giảng đường: **${s.room}**`
      );
      return {
        handledLocally: true,
        answerText: `Kết quả tra cứu thi giữa kỳ **Ký sinh trùng** (${KST_MIDTERM_META.dateLabel} · ${KST_MIDTERM_META.location}):\n\n${lines.join('\n\n')}\n\nLưu ý: Có mặt trước **15 phút (7h15)** và mang theo **Thẻ sinh viên**.`,
        relatedItems: [
          {
            id: 'kst-lookup-shortcut',
            title: 'Kí Sinh Trùng — Tra cứu SBD & Phòng thi',
            category: 'Học phần',
            subtitle: '556 SV · 8 giảng đường (GĐ1–GĐ6, GĐ8, GĐ10)',
            keywords: 'kst ky sinh trung sbd phong thi',
            target: { section: 'study', courseId: 'kst' },
          },
        ],
      };
    }
  }

  // 1. Check dedicated campus/procedure rules
  for (const rule of TOPIC_RULES) {
    if (rule.keywords.some((kw) => norm.includes(kw))) {
      return {
        handledLocally: true,
        answerText: `Kết quả tra cứu nhanh — **${rule.title}**:\n${rule.answer}`,
        relatedItems: findRelatedLinks(trimmed),
      };
    }
  }

  // 2. Check HK2 Schedule queries by class (all 21 classes) or "lịch học / lịch thi"
  const CLASS_QUERY_ALIASES: Array<{ code: (typeof HK2_SCHEDULE_EVENTS)[number]['classCode']; tokens: string[] }> = [
    { code: 'D26A', tokens: ['d26a', 'd1a'] },
    { code: 'D26B', tokens: ['d26b', 'd1b'] },
    { code: 'D26C', tokens: ['d26c', 'd1c'] },
    { code: 'D26D', tokens: ['d26d', 'd1d'] },
    { code: 'D25A', tokens: ['d25a', 'd2a'] },
    { code: 'D25B', tokens: ['d25b', 'd2b'] },
    { code: 'D25C', tokens: ['d25c', 'd2c'] },
    { code: 'D25D', tokens: ['d25d', 'd2d'] },
    { code: 'D24A', tokens: ['d24a', 'd3a'] },
    { code: 'D24B', tokens: ['d24b', 'd3b'] },
    { code: 'D24C', tokens: ['d24c', 'd3c'] },
    { code: 'D24D', tokens: ['d24d', 'd3d'] },
    { code: 'D23A', tokens: ['d23a', 'd4a'] },
    { code: 'D23B', tokens: ['d23b', 'd4b'] },
    { code: 'D23C', tokens: ['d23c', 'd4c'] },
    { code: 'D23D', tokens: ['d23d', 'd4d'] },
    { code: 'D22', tokens: ['d22', 'd5'] },
    { code: 'HD24', tokens: ['hd24', 'hd 24'] },
    { code: 'HD25', tokens: ['hd25', 'hd 25'] },
    { code: 'HD26', tokens: ['hd26', 'hd 26'] },
    { code: 'CNDP26', tokens: ['cndp26', 'cndp 26', 'cndp'] },
  ];
  const matchedClass = CLASS_QUERY_ALIASES.find(({ tokens }) =>
    tokens.some((tok) => new RegExp(`\\b${tok}\\b`, 'i').test(norm))
  )?.code;
  if (
    matchedClass &&
    (norm.includes('lich') || norm.includes('thi') || norm.includes('phong') || norm.includes('hoc'))
  ) {
    const upcoming = HK2_SCHEDULE_EVENTS.filter((e) => e.classCode === matchedClass).slice(0, 6);
    const lines = upcoming.map(
      (e) =>
        `• ${e.date} (${e.session} · Tuần ${e.week}): ${e.subject}${
          e.detail ? ` — ${e.detail}` : ''
        }`
    );
    return {
      handledLocally: true,
      answerText: `Đã tìm thấy lịch HK2 cho lớp **${matchedClass}** (mẫu các buổi học):\n${lines.join(
        '\n'
      )}\n• Mở mục **Deadline** → **Bộ đếm lịch theo ngày**, chọn khối tương ứng và bấm **${matchedClass}** để xem đầy đủ từng ngày.`,
      relatedItems: [
        {
          id: 'dl-schedule-jump',
          title: `Mở Lịch HK2 lớp ${matchedClass}`,
          category: 'Deadline',
          subtitle: 'Xem chi tiết theo ngày và bộ đếm lịch',
          keywords: matchedClass,
          target: { section: 'deadline' },
        },
      ],
    };
  }

  // 3. Check exact Course match
  const tokens = norm.split(/\s+/).filter((t) => t.length >= 2);
  const scoredCourses = COURSES.map((c) => {
    const hay = normalizeText(
      `${c.name} ${c.shortCode} ${c.semester} ${c.summary} ${c.highlights.join(' ')}`
    );
    let score = 0;
    if (hay.includes(norm)) score += 6;
    for (const t of tokens) {
      if (hay.includes(t)) score += 2;
    }
    if (normalizeText(c.shortCode) === norm) score += 8;
    return { c, score };
  })
    .filter((x) => x.score >= 4)
    .sort((a, b) => b.score - a.score);

  if (scoredCourses.length > 0) {
    const top = scoredCourses.slice(0, 2);
    const body = top
      .map(({ c }) => {
        const linksText = c.links
          .slice(0, 3)
          .map((l) => `  - ${l.label}: ${l.url}`)
          .join('\n');
        return `• **${c.name} (${c.shortCode})** — ${c.semester}\n  ${c.summary}${
          linksText ? `\n${linksText}` : ''
        }`;
      })
      .join('\n\n');

    return {
      handledLocally: true,
      answerText: `Đã tự dò thấy học phần khớp trên hệ thống:\n${body}`,
      relatedItems: top.map(({ c }) => ({
        id: `course-${c.id}`,
        title: `${c.name} (${c.shortCode})`,
        category: 'Học phần' as const,
        subtitle: `${c.semester} · ${c.category}`,
        keywords: c.shortCode,
        target: { section: 'study', courseId: c.id },
      })),
    };
  }

  // 4. General lookup across Exam Forms, DRL, Orientation, Library, School Notices, Deadlines
  const catalogEntries: { title: string; detail: string; url?: string; target: SearchIndexItem['target'] }[] = [
    ...EXAM_FORMS.map((f) => ({
      title: f.title,
      detail: f.note,
      url: f.url,
      target: { section: 'handbook' as NavSection, handbookTab: 'exam' as HandbookTab },
    })),
    ...DRL_LINKS.map((l) => ({
      title: l.label,
      detail: 'Liên kết ĐRL & Sinh viên 5 Tốt',
      url: l.url,
      target: { section: 'handbook' as NavSection, handbookTab: 'drl' as HandbookTab },
    })),
    ...DRL_GUIDES.map((g) => ({
      title: g.title,
      detail: `${g.badge} — ${g.items.slice(0, 2).join(' ')}`,
      url: undefined,
      target: { section: 'handbook' as NavSection, handbookTab: 'drl' as HandbookTab },
    })),
    ...ORIENTATION_DOCS.map((o) => ({
      title: o.title,
      detail: `Văn bản mã ${o.code} — Quy chế / Biểu mẫu sinh viên`,
      url: o.url,
      target: { section: 'handbook' as NavSection, handbookTab: 'admin' as HandbookTab },
    })),
    ...SCHOOL_NOTICES.map((n) => ({
      title: n.title,
      detail: `${n.dateLabel} — ${n.summary}`,
      url: n.links?.[0]?.url,
      target: { section: 'deadline' as NavSection },
    })),
    ...DEADLINES.map((d) => ({
      title: d.title,
      detail: `${d.dueLabel} — ${d.summary}`,
      url: d.externalUrl || d.links?.[0]?.url,
      target: { section: 'deadline' as NavSection },
    })),
    ...LIBRARY_RESOURCES.map((b) => ({
      title: b.title,
      detail: `${b.author} — ${b.usage}`,
      url: b.url,
      target: { section: 'library' as NavSection },
    })),
  ];

  const matchedEntries = catalogEntries
    .map((entry) => {
      const hay = normalizeText(`${entry.title} ${entry.detail}`);
      const score = tokens.reduce((acc, t) => (hay.includes(t) ? acc + 2 : acc), 0);
      return { entry, score };
    })
    .filter((x) => x.score >= 4)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  if (matchedEntries.length > 0) {
    const lines = matchedEntries.map(
      ({ entry }) =>
        `• **${entry.title}**\n  ${entry.detail}${entry.url ? `\n  Link: ${entry.url}` : ''}`
    );
    return {
      handledLocally: true,
      answerText: `Đã tìm thấy thông tin phù hợp trong kho dữ liệu nội bộ:\n${lines.join('\n')}`,
      relatedItems: findRelatedLinks(trimmed),
    };
  }

  // 5. IDF-weighted semantic fallback with Vietnamese stopword & noise stripping
  const idfHits = idfSearch(getClientSearchIndex(), trimmed, 4);
  const topHit = idfHits[0];
  if (topHit && topHit.coverage >= 0.6 && topHit.score >= 1.5) {
    return {
      handledLocally: true,
      answerText: renderHits(idfHits),
      relatedItems: findRelatedLinks(trimmed),
    };
  }

  return {
    handledLocally: false,
    answerText: '',
    relatedItems: findRelatedLinks(trimmed),
  };
}
