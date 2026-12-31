import 'dotenv/config';
import express, { Request, Response } from 'express';
import fs from 'fs';
import net from 'node:net';
import path from 'path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import type { ReadableStream as NodeReadableStream } from 'node:stream/web';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import {
  APP_UPDATES,
  CONTACTS,
  COURSES,
  DEADLINES,
  DRL_GUIDES,
  DRL_LINKS,
  EXAM_FORMS,
  EXTERNAL_STUDY_TOOLS,
  HK2_HOLIDAYS,
  LIBRARY_RESOURCES,
  ORIENTATION_DOCS,
  REGISTRATION_WINDOWS,
  SCHEDULE_CLASS_META,
  SCHOOL_NOTICES,
} from './src/data/d25bData';
import { HK2_SCHEDULE_EVENTS } from './src/data/hk2ScheduleEventsData';
import { GPSL_SLIDES_FLAT } from './src/data/gpslSlidesData';
import {
  buildIndex,
  normalize,
  renderHits,
  routeQuestion,
  search,
  type Hit,
} from './server/localSearch';
import { createTtlCache, createUsageLimits } from './server/usageLimits';
import {
  DEFAULT_TEMPLE_SERVER_ID,
  TEMPLE_SEAT_IDS,
  TEMPLE_SERVER_CAPACITY,
  TEMPLE_SERVER_IDS,
} from './src/data/templeSeats';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function envNumber(value: string | undefined, fallback: number): number {
  if (value === undefined || value.trim() === '') return fallback;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

const PORT = Number(process.env.PORT || 3000);
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite';
const AI_DAILY_USER_LIMIT = Math.max(
  1,
  envNumber(process.env.AI_DAILY_USER_LIMIT || process.env.AI_DAILY_LIMIT_PER_IP, 5)
);
const AI_DAILY_GLOBAL_LIMIT = Math.max(
  5,
  envNumber(process.env.AI_DAILY_GLOBAL_LIMIT || process.env.AI_DAILY_LIMIT_GLOBAL, 50)
);
const CHAT_REQUESTS_PER_MINUTE = Math.max(
  5,
  envNumber(process.env.CHAT_REQUESTS_PER_MINUTE, 20)
);
const AI_HISTORY_MESSAGES = Math.max(2, envNumber(process.env.AI_HISTORY_MESSAGES, 4));
const AI_MAX_OUTPUT_TOKENS = Math.max(250, envNumber(process.env.AI_MAX_OUTPUT_TOKENS, 700));
const TRUST_PROXY_HOPS = envNumber(process.env.TRUST_PROXY_HOPS, 1);

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const CAMPUS_RULES = {
  address: '41-43 Đinh Tiên Hoàng, Phường Sài Gòn, TP.HCM',
  parking:
    'Từ 01/01/2026 miễn phí 100% gửi xe cho SV khi xuất trình Thẻ SV (06h00-21h00 T2-T7, CN 06h00-17h00, nghỉ Lễ/Tết). Không để laptop/ví trong cốp. Tới cổng dắt bộ 5m. Dịp lễ gửi tại Diamond Plaza, KHXHNV, Hoa Lư hoặc Thảo Cầm Viên.',
  unionOffice:
    'VP Đoàn TN - Hội SV (T2-T6, 08h00-16h30): mượn áo Blouse, mũ BH, bơm xe miễn phí, in ấn 250đ/tờ (tối đa 20 tờ/lần).',
  blouseAndLab:
    'Không mặc Blouse ra đường. Chuẩn bị 2 áo Blouse. PTN bắt buộc giày/dép kín mũi; bộ môn Hóa yêu cầu cắt ngắn móng tay, không nails giả.',
  bhyt:
    'BHYT 9 tháng (01/04/2026-31/12/2026), hạn 16h00 20/03/2026, mức đóng 473.850đ. Form https://forms.office.com/r/KMcXuG6ytD. CK Vietcombank 0511000099999 (CN Sài Thành) hoặc Vietinbank 112000093351 (CN 5), cú pháp: BHYT MSSV HO VA TEN.',
  examRegrading:
    'Phúc khảo trong vòng 7 ngày từ ngày công bố điểm. Nộp đơn trực tiếp Phòng KH-ĐT-ĐN (sảnh tầng trệt tòa hành chính, cạnh Vườn Dược Liệu).',
  theoryCourseAssessment:
    'Phòng KH-ĐT-ĐN nhắc lại cho SV các khóa từ K2025 trở về trước về học phần lý thuyết: (1) Vắng thi giữa kỳ không có lý do chính đáng sẽ không được đánh giá cuối kỳ; (2) Vắng học >20% số tiết lên lớp thì không được đánh giá cuối kỳ. Ngoài ra, SV đăng ký học các học phần của khóa K2026 trở đi: đánh giá qua tối thiểu 3 điểm thành phần gồm Kiểm tra thường xuyên (20%), Thi giữa kỳ (25%), Thi cuối kỳ (55%); học phần <2 tín chỉ có thể chỉ có 2 điểm đánh giá gồm Thi giữa kỳ (30%) và Thi cuối kỳ (70%). Thang điểm 10; phương pháp, hình thức, trọng số quy định trong đề cương chi tiết trên e-learning.',
  hpt1Report:
    'Báo cáo TH HPT1 viết tay 100%, ghép 1 PDF nộp OneDrive + Form trong 24h. Tên file: THHPT1_D25_Nhóm_Mã bài_STT_Họ Tên_MSSV.',
  ptn2Rules:
    'TT Hóa Lý Dược (PTN 2 - BM CNDP): Ca sáng 7h30, chiều 13h00. Trễ >15 phút tính vắng.',
};

const CORE_CAMPUS_KNOWLEDGE = {
  contacts: CONTACTS,
  registrationWindows: REGISTRATION_WINDOWS,
  scheduleClasses: SCHEDULE_CLASS_META,
  holidays: HK2_HOLIDAYS,
  campusRules: CAMPUS_RULES,
  deadlinesSummary: DEADLINES.map((d) => ({
    title: d.title,
    dueLabel: d.dueLabel,
    summary: d.summary,
    url: d.externalUrl || d.links?.[0]?.url,
  })),
  coursesSummary: COURSES.map((c) => ({
    name: c.name,
    shortCode: c.shortCode,
    semester: c.semester,
    summary: c.summary,
    highlights: c.highlights,
  })),
  examForms: EXAM_FORMS.map((e) => ({ title: e.title, note: e.note, url: e.url })),
  drlLinks: DRL_LINKS,
  noticesSummary: SCHOOL_NOTICES.map((n) => ({
    title: n.title,
    date: n.dateLabel,
    summary: n.summary,
  })),
};

// Local IDF search index across all official datasets (used both for zero-AI lookup and compact AI grounding)
const SECTION_LABELS: Record<string, string> = {
  contacts: 'Liên hệ',
  deadlines: 'Deadline',
  appUpdates: 'Cập nhật ứng dụng',
  schoolNotices: 'Thông báo trường',
  registrationWindows: 'Đăng ký học phần',
  hk2Schedule2026_2027: 'Lịch học HK2',
  courses: 'Học phần',
  examForms: 'Biểu mẫu khảo thí',
  orientationDocs: 'Tài liệu định hướng',
  drlLinks: 'Điểm rèn luyện',
  drlGuides: 'Hướng dẫn ĐRL',
  library: 'Thư viện',
  externalStudyTools: 'Công cụ học tập',
  campusRules: 'Quy định & tiện ích',
};

const CAMPUS_RULE_TITLES: Record<keyof typeof CAMPUS_RULES, string> = {
  address: 'Địa chỉ trường',
  parking: 'Gửi xe',
  unionOffice: 'Văn phòng Đoàn – Hội SV',
  blouseAndLab: 'Áo Blouse & phòng thí nghiệm',
  bhyt: 'Bảo hiểm y tế (BHYT)',
  examRegrading: 'Phúc khảo',
  theoryCourseAssessment: 'Quy định đánh giá học phần lý thuyết (K2025 trở về trước & K2026+)',
  hpt1Report: 'Báo cáo thực hành Hóa Phân Tích 1',
  ptn2Rules: 'Quy định PTN 2 (Hóa Lý Dược)',
};

const searchIndex = buildIndex(
  {
    contacts: CONTACTS,
    deadlines: DEADLINES,
    appUpdates: APP_UPDATES,
    schoolNotices: SCHOOL_NOTICES,
    registrationWindows: REGISTRATION_WINDOWS,
    hk2Schedule2026_2027: {
      classes: SCHEDULE_CLASS_META,
      holidays: HK2_HOLIDAYS,
      events: HK2_SCHEDULE_EVENTS,
    },
    courses: COURSES.map((c) => ({
      name: c.name,
      shortCode: c.shortCode,
      semester: c.semester,
      category: c.category,
      summary: c.summary,
      highlights: c.highlights,
      chapters: c.chapters,
      sections: c.sections,
      facultyContact: c.facultyContact,
      links: c.links,
    })),
    examForms: EXAM_FORMS,
    orientationDocs: ORIENTATION_DOCS,
    drlLinks: DRL_LINKS,
    drlGuides: DRL_GUIDES,
    library: LIBRARY_RESOURCES,
    externalStudyTools: EXTERNAL_STUDY_TOOLS,
    campusRules: (Object.keys(CAMPUS_RULES) as Array<keyof typeof CAMPUS_RULES>).map((key) => ({
      title: CAMPUS_RULE_TITLES[key],
      text: CAMPUS_RULES[key],
    })),
  },
  SECTION_LABELS
);

function buildScopedKnowledgeContext(queryText: string, hits: Hit[]): string {
  const retrievedHits = (hits.length > 0 ? hits : search(searchIndex, queryText, 6)).map((h) => ({
    nhom: h.doc.sectionLabel,
    ...h.doc.raw,
  }));

  return JSON.stringify({
    ...CORE_CAMPUS_KNOWLEDGE,
    retrievedDetails: retrievedHits,
  });
}

function buildSystemInstruction(queryText: string, hits: Hit[]): string {
  return `Bạn là Trợ lí tìm kiếm của cổng thông tin "The D25B Times" (Trường Dược – ĐHYD TP.HCM).
Phong cách: Xưng "tôi", gọi người dùng là "quý ngài". Trả lời tiếng Việt thật ngắn gọn, súc tích bằng gạch đầu dòng, tối đa ~180 chữ.
Chỉ dùng dữ liệu chính thức dưới đây; nếu thiếu hãy gợi ý liên hệ Minh Huy (Zalo 0888103145) hoặc Phòng KH-ĐT-ĐN (ree.sp@ump.edu.vn). Không bịa link hay thời hạn.

DỮ LIỆU LIÊN QUAN:
${buildScopedKnowledgeContext(queryText, hits)}`;
}

interface ChatMessageInput {
  role: 'user' | 'assistant';
  text: string;
}

const limits = createUsageLimits({
  aiPerIpPerDay: AI_DAILY_USER_LIMIT,
  aiGlobalPerDay: AI_DAILY_GLOBAL_LIMIT,
  requestsPerMinute: CHAT_REQUESTS_PER_MINUTE,
});

// Cache identical single-turn AI responses for 24h to conserve free-tier quota
const aiCache = createTtlCache<string>(250, 24 * 60 * 60_000);

// Allowlisted Google Drive assets streamed straight to client with attachment or inline headers
interface DriveCatalogEntry {
  folderId: string;
  fallbackFileId: string;
  asciiFilename: string;
  utf8Filename: string;
  inlineAllowed?: boolean;
  useDirectFileId?: boolean;
}

const SLIDE_CATALOG_ENTRIES: Record<string, DriveCatalogEntry> = Object.fromEntries(
  GPSL_SLIDES_FLAT.map((slide) => [
    slide.id,
    {
      folderId: slide.folderId,
      fallbackFileId: slide.fileId,
      asciiFilename: slide.asciiFilename,
      utf8Filename: slide.utf8Filename,
      inlineAllowed: true,
      useDirectFileId: true,
    },
  ])
);

const DRIVE_DOWNLOAD_CATALOG: Record<string, DriveCatalogEntry> = {
  'gpsl-sinh-ly': {
    folderId: '19rkoauXY_8Sy9FPEnG-DMdqFQiTCs99V',
    fallbackFileId: '14DihKUmVQW_LQJj0EZJcADucMsD43iJj',
    asciiFilename: 'Sinh_ly_hoc_Y_khoa.pdf',
    utf8Filename: 'Sinh lý học Y khoa.pdf',
    inlineAllowed: false,
  },
  'gpsl-1000-tn': {
    folderId: '1SXbe6jMs_OL2HjFVw11VyES-EZdQpO-X',
    fallbackFileId: '1U1LH8TYJ176lX8fUOAeH3L1OXGWrY3ZN',
    asciiFilename: '1000_cau_trac_nghiem_Sinh_ly_hoc.pdf',
    utf8Filename: '1000 câu trắc nghiệm Sinh lý học.pdf',
    inlineAllowed: true,
  },
  'gpsl-tn-2022': {
    folderId: '1H0gqT6eAnson5XaW05rLRryIH7w1gwDY',
    fallbackFileId: '1lKwH-JIAICnArvoGioqMbmJgjDeQLW0a',
    asciiFilename: 'Trac_nghiem_Sinh_ly_YDS_2022.pdf',
    utf8Filename: 'Trắc nghiệm Sinh lý YDS 2022.pdf',
    inlineAllowed: true,
  },
  'tacn-english-in-pharmacy': {
    folderId: '1KE1UYUcMssLzTJ7YEMKB0WfK85OHCV94',
    fallbackFileId: '1KE1UYUcMssLzTJ7YEMKB0WfK85OHCV94',
    asciiFilename: 'English_in_Pharmacy_Luisa_Benigni.pdf',
    utf8Filename: 'English in Pharmacy – Luisa Benigni.pdf',
    inlineAllowed: true,
    useDirectFileId: true,
  },
  'tacn-pharmacy-writing': {
    folderId: '1cURYOMgNaHoRNVFgReIC3SYo1XUabZg1',
    fallbackFileId: '1cURYOMgNaHoRNVFgReIC3SYo1XUabZg1',
    asciiFilename: 'English_for_Pharmacy_Writing_Oral_Communication.pdf',
    utf8Filename: 'English for Pharmacy Writing & Oral Communication.pdf',
    inlineAllowed: true,
    useDirectFileId: true,
  },
  // Kinh tế chính trị Mác – Lênin
  'ktct-giao-trinh': {
    folderId: '1MTrhAthnxyDEY-zMM8hf8V6y7Xk2Uo8T',
    fallbackFileId: '1MTrhAthnxyDEY-zMM8hf8V6y7Xk2Uo8T',
    asciiFilename: 'Giao_trinh_Kinh_te_chinh_tri_2021.pdf',
    utf8Filename: 'Giáo trình Kinh tế chính trị 2021.pdf',
    inlineAllowed: true,
    useDirectFileId: true,
  },
  'ktct-chuong-1': {
    folderId: '1oninlRV24A0yl6-6JHjNWxHFxy3st2dC',
    fallbackFileId: '1oninlRV24A0yl6-6JHjNWxHFxy3st2dC',
    asciiFilename: 'KTCT_Bai_giang_Chuong_1.pdf',
    utf8Filename: 'KTCT Bài giảng Chương 1.pdf',
    inlineAllowed: true,
    useDirectFileId: true,
  },
  'ktct-chuong-2': {
    folderId: '19K31mDWwBT_o5QXCnVhrezo746wO8-7b',
    fallbackFileId: '19K31mDWwBT_o5QXCnVhrezo746wO8-7b',
    asciiFilename: 'KTCT_Bai_giang_Chuong_2.pdf',
    utf8Filename: 'KTCT Bài giảng Chương 2.pdf',
    inlineAllowed: true,
    useDirectFileId: true,
  },
  'ktct-chuong-3': {
    folderId: '1a-aFs9z5eOp6Z223gDfajqdmLUKfFqY-',
    fallbackFileId: '1a-aFs9z5eOp6Z223gDfajqdmLUKfFqY-',
    asciiFilename: 'KTCT_Bai_giang_Chuong_3.pdf',
    utf8Filename: 'KTCT Bài giảng Chương 3.pdf',
    inlineAllowed: true,
    useDirectFileId: true,
  },
  'ktct-trac-nghiem-c3': {
    folderId: '1yPyPlgQRGEB98sMY8VAkgPJ6pod4X9wZ',
    fallbackFileId: '1yPyPlgQRGEB98sMY8VAkgPJ6pod4X9wZ',
    asciiFilename: 'KTCT_Trac_nghiem_Chuong_3.pdf',
    utf8Filename: 'KTCT Trắc nghiệm Chương 3.pdf',
    inlineAllowed: true,
    useDirectFileId: true,
  },
  // Sinh học tế bào
  'shtb-eukaryote': {
    folderId: '1_tdr87CBT-tUqn74RaEXP1tjzP2G85Xi',
    fallbackFileId: '1_tdr87CBT-tUqn74RaEXP1tjzP2G85Xi',
    asciiFilename: 'SHTB_Te_bao_Eukaryote_2025.pdf',
    utf8Filename: 'SHTB Tế bào Eukaryote 2025.pdf',
    inlineAllowed: true,
    useDirectFileId: true,
  },
  'shtb-ho-hap-quang-hop': {
    folderId: '1RDFH-t97Tdou3hGjM_oJ_Vou8zQ7zo50',
    fallbackFileId: '1RDFH-t97Tdou3hGjM_oJ_Vou8zQ7zo50',
    asciiFilename: 'SHTB_Ho_hap_Quang_hop_2025.pdf',
    utf8Filename: 'SHTB Hô hấp – Quang hợp 2025.pdf',
    inlineAllowed: true,
    useDirectFileId: true,
  },
  'shtb-prokaryote': {
    folderId: '1Z9ndWspM_VaXb55zxRYSZcBtnnFXgEt9',
    fallbackFileId: '1Z9ndWspM_VaXb55zxRYSZcBtnnFXgEt9',
    asciiFilename: 'SHTB_Te_bao_Prokaryote_2025.pdf',
    utf8Filename: 'SHTB Tế bào Prokaryote 2025.pdf',
    inlineAllowed: true,
    useDirectFileId: true,
  },
  'shtb-van-chuyen-phan-bao': {
    folderId: '1cHOYqVxYcqbzESJQfnV1aUhC-6z4Kkq1',
    fallbackFileId: '1cHOYqVxYcqbzESJQfnV1aUhC-6z4Kkq1',
    asciiFilename: 'SHTB_Van_chuyen_Phan_bao_2026.pdf',
    utf8Filename: 'SHTB Vận chuyển & Phân bào 2026.pdf',
    inlineAllowed: true,
    useDirectFileId: true,
  },
  'shtb-de-cuong': {
    folderId: '1Tg2XDMDGneJ0xYDipy4Pf5yCS4XLIrqy',
    fallbackFileId: '1Tg2XDMDGneJ0xYDipy4Pf5yCS4XLIrqy',
    asciiFilename: 'SHTB_De_cuong_chi_tiet_Ly_thuyet.pdf',
    utf8Filename: 'SHTB Đề cương chi tiết Lý thuyết.pdf',
    inlineAllowed: true,
    useDirectFileId: true,
  },
  // Thư viện & Chuyên ngành khác
  'lib-medical-statistics': {
    folderId: '1UjaLaQTFun210uORnhxAUf41lRcixFUF',
    fallbackFileId: '1UjaLaQTFun210uORnhxAUf41lRcixFUF',
    asciiFilename: 'Medical_Statistics_Made_Easy_4th_Ed.pdf',
    utf8Filename: 'Medical Statistics Made Easy (4th Ed).pdf',
    inlineAllowed: true,
    useDirectFileId: true,
  },
  'ttdk2-giao-trinh': {
    folderId: '18fbwHzjShsr1iBPB3zTyAQLqNoU53PQb',
    fallbackFileId: '18fbwHzjShsr1iBPB3zTyAQLqNoU53PQb',
    asciiFilename: 'Giao_trinh_TTDK2_Bao_che.pdf',
    utf8Filename: 'Giáo trình TTDK2 – Bào chế.pdf',
    inlineAllowed: true,
    useDirectFileId: true,
  },
  'shpt-bai-mo-dau': {
    folderId: '1VGwkSZyr0COVsf8ULvIKEAJWIIbGa1e5',
    fallbackFileId: '1VGwkSZyr0COVsf8ULvIKEAJWIIbGa1e5',
    asciiFilename: 'SHPT_Bai_mo_dau.pdf',
    utf8Filename: 'SHPT Bài mở đầu.pdf',
    inlineAllowed: true,
    useDirectFileId: true,
  },
  ...SLIDE_CATALOG_ENTRIES,
};

const DRIVE_ID_RE = /^[A-Za-z0-9_-]{10,80}$/;
const DRIVE_FOLDER_CACHE_TTL_MS = 10 * 60_000;
const DRIVE_DOWNLOAD_LIMIT_PER_MIN = 60;
const CLOUD_RUN_MAX_FIXED_CONTENT_LENGTH = 28 * 1024 * 1024;
const driveFileIdCache = new Map<string, { fileId: string; expiresAt: number }>();
const driveDownloadHits = new Map<string, number[]>();
const driveThumbCache = new Map<string, { contentType: string; data: Buffer; expiresAt: number }>();

function allowDriveDownload(clientKey: string): boolean {
  const now = Date.now();
  const windowStart = now - 60_000;
  const recent = (driveDownloadHits.get(clientKey) || []).filter((t) => t > windowStart);
  if (recent.length >= DRIVE_DOWNLOAD_LIMIT_PER_MIN) {
    driveDownloadHits.set(clientKey, recent);
    return false;
  }
  recent.push(now);
  driveDownloadHits.set(clientKey, recent);
  return true;
}

function isAllowedGoogleHost(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return (
      host === 'drive.google.com' ||
      host === 'drive.usercontent.google.com' ||
      host.endsWith('.googleusercontent.com')
    );
  } catch {
    return false;
  }
}

function extractHiddenInput(html: string, name: string): string | null {
  const patterns = [
    new RegExp(`name=["']${name}["'][^>]*?value=["']([^"']+)["']`, 'i'),
    new RegExp(`value=["']([^"']+)["'][^>]*?name=["']${name}["']`, 'i'),
  ];
  for (const re of patterns) {
    const match = html.match(re);
    if (match?.[1]) return match[1];
  }
  return null;
}

function hasPdfSignature(bytes: Uint8Array): boolean {
  const limit = Math.min(bytes.length, 512);
  for (let i = 0; i <= limit - 4; i += 1) {
    if (
      bytes[i] === 0x25 && // %
      bytes[i + 1] === 0x50 && // P
      bytes[i + 2] === 0x44 && // D
      bytes[i + 3] === 0x46 // F
    ) {
      return true;
    }
  }
  return false;
}

async function resolveLatestDriveFileId(entry: DriveCatalogEntry): Promise<string> {
  const cached = driveFileIdCache.get(entry.folderId);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.fileId;
  }

  try {
    const folderUrl = `https://drive.google.com/embeddedfolderview?id=${encodeURIComponent(entry.folderId)}#list`;
    const folderRes = await fetch(folderUrl, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      signal: AbortSignal.timeout(8000),
    });
    if (folderRes.ok) {
      const html = await folderRes.text();
      const match = html.match(/drive\.google\.com\/file\/d\/([A-Za-z0-9_-]{10,80})/);
      if (match && DRIVE_ID_RE.test(match[1])) {
        driveFileIdCache.set(entry.folderId, {
          fileId: match[1],
          expiresAt: Date.now() + DRIVE_FOLDER_CACHE_TTL_MS,
        });
        return match[1];
      }
    }
  } catch (err) {
    console.warn('[drive-download] Folder lookup fallback:', err instanceof Error ? err.message : err);
  }

  return entry.fallbackFileId;
}

function cleanIpCandidate(raw: string): string {
  let token = raw.trim().replace(/^["']|["']$/g, '');
  if (!token || token.toLowerCase() === 'unknown') return '';
  if (token.startsWith('[')) {
    const endBracket = token.indexOf(']');
    if (endBracket > 1) {
      token = token.slice(1, endBracket);
    }
  } else {
    const colonCount = (token.match(/:/g) || []).length;
    // IPv4 with port e.g. 203.0.113.5:54321
    if (colonCount === 1 && token.includes('.')) {
      token = token.split(':')[0];
    }
  }
  if (token.startsWith('::ffff:')) {
    token = token.slice(7);
  }
  if (token === '::1') {
    return '127.0.0.1';
  }
  return token.trim();
}

function isValidIp(ip: string): boolean {
  return Boolean(ip) && net.isIP(ip) !== 0;
}

function isLoopbackOrPrivateIp(ip: string): boolean {
  const lower = ip.toLowerCase();
  if (lower === '::1' || lower === '::' || lower === 'localhost') return true;
  if (net.isIPv4(lower)) {
    const octets = lower.split('.').map((n) => Number(n));
    if (octets.length !== 4 || octets.some((o) => Number.isNaN(o))) return true;
    const [a, b] = octets;
    if (a === 127 || a === 0 || a === 10) return true;
    if (a === 192 && b === 168) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    return false;
  }
  if (net.isIPv6(lower)) {
    if (lower.startsWith('fc') || lower.startsWith('fd')) return true; // ULA
    if (lower.startsWith('fe80:') || lower.startsWith('fe9') || lower.startsWith('fea') || lower.startsWith('feb')) {
      return true; // link-local
    }
    return false;
  }
  return true;
}

function extractServerIpCandidates(req: Request): string[] {
  const rawList: string[] = [];
  const pushVal = (val: string | string[] | undefined) => {
    if (!val) return;
    if (Array.isArray(val)) {
      val.forEach((v) => rawList.push(v));
    } else {
      rawList.push(val);
    }
  };

  pushVal(req.headers['cf-connecting-ip']);
  pushVal(req.headers['true-client-ip']);
  pushVal(req.headers['x-appengine-user-ip']);
  pushVal(req.headers['x-envoy-external-address']);
  pushVal(req.headers['fastly-client-ip']);
  pushVal(req.headers['x-real-ip']);
  pushVal(req.headers['x-client-ip']);

  const xff = req.headers['x-forwarded-for'];
  if (Array.isArray(xff)) {
    xff.forEach((entry) => entry.split(',').forEach((part) => rawList.push(part)));
  } else if (typeof xff === 'string') {
    xff.split(',').forEach((part) => rawList.push(part));
  }

  const forwarded = req.headers['forwarded'];
  if (typeof forwarded === 'string') {
    const matches = forwarded.matchAll(/for=([^;,\s]+)/gi);
    for (const m of matches) {
      if (m[1]) rawList.push(m[1]);
    }
  }

  if (req.ip) rawList.push(req.ip);
  if (req.socket?.remoteAddress) rawList.push(req.socket.remoteAddress);

  return rawList.map(cleanIpCandidate).filter(isValidIp);
}

function resolveRequestIp(req: Request, allowClientHint = true): {
  ip: string;
  isPublic: boolean;
  source: 'proxy-header' | 'client-public' | 'socket';
} {
  const serverCandidates = extractServerIpCandidates(req);
  const publicHeaderIp = serverCandidates.find((ip) => !isLoopbackOrPrivateIp(ip));
  if (publicHeaderIp) {
    return { ip: publicHeaderIp, isPublic: true, source: 'proxy-header' };
  }

  if (allowClientHint) {
    const headerHint =
      typeof req.headers['x-client-public-ip'] === 'string'
        ? req.headers['x-client-public-ip']
        : '';
    const bodyHint =
      typeof req.body?.clientPublicIp === 'string' ? req.body.clientPublicIp : '';
    for (const rawHint of [headerHint, bodyHint]) {
      const cleaned = cleanIpCandidate(rawHint);
      if (isValidIp(cleaned) && !isLoopbackOrPrivateIp(cleaned)) {
        return { ip: cleaned, isPublic: true, source: 'client-public' };
      }
    }
  }

  const fallbackIp = serverCandidates[0] || '127.0.0.1';
  return {
    ip: fallbackIp,
    isPublic: !isLoopbackOrPrivateIp(fallbackIp),
    source: 'socket',
  };
}

function getClientKey(req: Request): string {
  return resolveRequestIp(req).ip || 'anonymous';
}

function readPublicFirebaseConfig(): Record<string, string> | null {
  const envApiKey = process.env.VITE_FIREBASE_API_KEY || process.env.FIREBASE_API_KEY;
  const envProjectId = process.env.VITE_FIREBASE_PROJECT_ID || process.env.FIREBASE_PROJECT_ID;
  const envAppId = process.env.VITE_FIREBASE_APP_ID || process.env.FIREBASE_APP_ID;
  const envAuthDomain = process.env.VITE_FIREBASE_AUTH_DOMAIN || process.env.FIREBASE_AUTH_DOMAIN;

  if (envApiKey && envProjectId && envAppId && envAuthDomain) {
    return {
      apiKey: envApiKey,
      projectId: envProjectId,
      appId: envAppId,
      authDomain: envAuthDomain,
      firestoreDatabaseId:
        process.env.VITE_FIREBASE_FIRESTORE_DATABASE_ID ||
        process.env.FIREBASE_FIRESTORE_DATABASE_ID ||
        '',
      storageBucket:
        process.env.VITE_FIREBASE_STORAGE_BUCKET ||
        process.env.FIREBASE_STORAGE_BUCKET ||
        '',
      messagingSenderId:
        process.env.VITE_FIREBASE_MESSAGING_SENDER_ID ||
        process.env.FIREBASE_MESSAGING_SENDER_ID ||
        '',
    };
  }

  const configPath = path.resolve(__dirname, 'firebase-applet-config.json');
  if (fs.existsSync(configPath)) {
    try {
      const raw = JSON.parse(fs.readFileSync(configPath, 'utf-8')) as Record<string, string>;
      return {
        apiKey: raw.apiKey || '',
        projectId: raw.projectId || '',
        appId: raw.appId || '',
        authDomain: raw.authDomain || '',
        firestoreDatabaseId: raw.firestoreDatabaseId || '',
        storageBucket: raw.storageBucket || '',
        messagingSenderId: raw.messagingSenderId || '',
      };
    } catch {
      return null;
    }
  }
  return null;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', TRUST_PROXY_HOPS);
  app.use(express.json({ limit: '64kb' }));
  app.use('/assets', (_req: Request, res: Response, next) => {
    res.setHeader('Cache-Control', 'public, max-age=86400');
    next();
  });

  const sweepTimer = setInterval(() => {
    limits.sweep();
    const cutoff = Date.now() - 60_000;
    for (const [key, times] of driveDownloadHits.entries()) {
      const kept = times.filter((t) => t > cutoff);
      if (kept.length === 0) {
        driveDownloadHits.delete(key);
      } else {
        driveDownloadHits.set(key, kept);
      }
    }
  }, 10 * 60_000);
  (sweepTimer as unknown as { unref?: () => void }).unref?.();

  // Runtime public Firebase client configuration endpoint (keeps keys out of Git)
  app.get('/api/firebase-config', (_req: Request, res: Response) => {
    const config = readPublicFirebaseConfig();
    if (!config || !config.apiKey) {
      res.status(404).json({ error: 'Chưa cấu hình Firebase cho môi trường này.' });
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    res.json(config);
  });

  app.get('/api/ai-quota', (req: Request, res: Response) => {
    const clientKey = getClientKey(req);
    res.json(limits.peek(clientKey));
  });

  // ---- An Lac Tu: Client IP detection, Multi-User Cushion Seating & Mai Tree Prayer Envelopes ----
  interface TemplePresenceRecord {
    clientId: string;
    ip: string;
    maskedIp: string;
    displayName: string;
    isSignedIn: boolean;
    serverId: string;
    seatId: string;
    robe: string;
    hair: string;
    haloTier: string;
    nameTheme: string;
    action: string;
    lastSeen: number;
  }

  interface MaiPrayerRecord {
    id: string;
    author: string;
    wish: string;
    memberUid: string;
    branchIndex: number;
    createdAt: string;
  }

  const TEMPLE_OCCUPANCY_TTL_MS = 28_000;
  const MAI_PRAYERS_FILE = path.resolve(__dirname, 'server', 'mai-prayers.json');
  const templePresence = new Map<string, TemplePresenceRecord>();

  interface ServerTempleSkillEvent {
    eventId: string;
    casterClientId: string;
    casterName: string;
    serverId: string;
    skill: 'splash' | 'chant' | 'reconcile';
    targetClientId: string;
    targetName: string;
    sanskritText: string;
    durationMs: number;
    createdAtMs: number;
  }

  interface ServerPeaceSeal {
    serverId: string;
    casterClientId: string;
    casterName: string;
    durationMs: number;
    activatedAtMs: number;
  }

  const templeSkillEventsByCaster = new Map<string, ServerTempleSkillEvent>();
  const templePeaceSealsByServer = new Map<string, ServerPeaceSeal>();

  function pruneStaleSkillState(): void {
    const now = Date.now();
    for (const [cid, ev] of templeSkillEventsByCaster.entries()) {
      if (now - ev.createdAtMs > 45_000) {
        templeSkillEventsByCaster.delete(cid);
      }
    }
    for (const [sid, seal] of templePeaceSealsByServer.entries()) {
      if (now - seal.activatedAtMs >= seal.durationMs + 10_000) {
        templePeaceSealsByServer.delete(sid);
      }
    }
  }

  function normalizeClientIp(raw: string): string {
    const cleaned = cleanIpCandidate(raw);
    if (!cleaned) return '127.0.0.1';
    return cleaned;
  }

  function maskIpAddress(ip: string): string {
    if (ip.includes('.')) {
      const parts = ip.split('.');
      if (parts.length === 4) {
        return `${parts[0]}.${parts[1]}.***.${parts[3]}`;
      }
    }
    if (ip.includes(':')) {
      const parts = ip.split(':').filter(Boolean);
      if (parts.length >= 2) {
        return `${parts[0]}:****:${parts[parts.length - 1]}`;
      }
    }
    return ip.slice(0, 6) + '***';
  }

  function hashStringIndex(input: string, mod: number): number {
    let hash = 2166136261;
    for (let i = 0; i < input.length; i += 1) {
      hash ^= input.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return Math.abs(hash >>> 0) % Math.max(1, mod);
  }

  function pruneStalePresence(): void {
    const cutoff = Date.now() - TEMPLE_OCCUPANCY_TTL_MS;
    for (const [cid, rec] of templePresence.entries()) {
      if (rec.lastSeen < cutoff) {
        templePresence.delete(cid);
      }
    }
  }

  const VALID_TEMPLE_ACTIONS = new Set([
    'sit',
    'bow',
    'incense',
    'lotus',
    'ceremony',
    'xam',
    'tapMo',
  ]);

  function normalizeServerId(raw?: string): string {
    return raw && TEMPLE_SERVER_IDS.includes(raw) ? raw : DEFAULT_TEMPLE_SERVER_ID;
  }

  function normalizeTempleAction(raw?: unknown): string {
    return typeof raw === 'string' && VALID_TEMPLE_ACTIONS.has(raw) ? raw : 'sit';
  }

  function pickAvailableSeatInServer(
    clientId: string,
    ip: string,
    serverId: string,
    preferredSeatId?: string
  ): string {
    pruneStalePresence();
    const occupied = new Set<string>();
    const sameServerOthers: TemplePresenceRecord[] = [];
    for (const [cid, rec] of templePresence.entries()) {
      if (cid !== clientId && rec.serverId === serverId) {
        occupied.add(rec.seatId);
        sameServerOthers.push(rec);
      }
    }

    if (preferredSeatId && TEMPLE_SEAT_IDS.includes(preferredSeatId) && !occupied.has(preferredSeatId)) {
      return preferredSeatId;
    }

    const existing = templePresence.get(clientId);
    if (
      existing &&
      existing.serverId === serverId &&
      TEMPLE_SEAT_IDS.includes(existing.seatId) &&
      !occupied.has(existing.seatId)
    ) {
      return existing.seatId;
    }

    const ipBase = hashStringIndex(ip, TEMPLE_SEAT_IDS.length);
    const sameIpCount = sameServerOthers.filter((rec) => rec.ip === ip).length;
    const startIdx = (ipBase + sameIpCount * 3) % TEMPLE_SEAT_IDS.length;

    for (let step = 0; step < TEMPLE_SEAT_IDS.length; step += 1) {
      const candidate = TEMPLE_SEAT_IDS[(startIdx + step) % TEMPLE_SEAT_IDS.length];
      if (!occupied.has(candidate)) {
        return candidate;
      }
    }
    return TEMPLE_SEAT_IDS[startIdx];
  }

  function pickServerAndSeat(
    clientId: string,
    ip: string,
    preferredServerId?: string,
    preferredSeatId?: string
  ): { serverId: string; seatId: string; overflowedFromServerId: string | null } {
    pruneStalePresence();
    const cleanPreferred = normalizeServerId(preferredServerId);
    const counts: Record<string, number> = {};
    for (const sid of TEMPLE_SERVER_IDS) counts[sid] = 0;
    for (const rec of templePresence.values()) {
      if (rec.clientId !== clientId) {
        const sid = normalizeServerId(rec.serverId);
        counts[sid] = (counts[sid] || 0) + 1;
      }
    }

    if ((counts[cleanPreferred] || 0) < TEMPLE_SERVER_CAPACITY) {
      return {
        serverId: cleanPreferred,
        seatId: pickAvailableSeatInServer(clientId, ip, cleanPreferred, preferredSeatId),
        overflowedFromServerId: null,
      };
    }

    for (const candidate of TEMPLE_SERVER_IDS) {
      if ((counts[candidate] || 0) < TEMPLE_SERVER_CAPACITY) {
        return {
          serverId: candidate,
          seatId: pickAvailableSeatInServer(clientId, ip, candidate),
          overflowedFromServerId: cleanPreferred,
        };
      }
    }

    const least = [...TEMPLE_SERVER_IDS].sort((a, b) => (counts[a] || 0) - (counts[b] || 0))[0] || DEFAULT_TEMPLE_SERVER_ID;
    return {
      serverId: least,
      seatId: pickAvailableSeatInServer(clientId, ip, least, preferredSeatId),
      overflowedFromServerId: least !== cleanPreferred ? cleanPreferred : null,
    };
  }

  function publicOccupants() {
    pruneStalePresence();
    return Array.from(templePresence.values()).map((r) => ({
      clientId: r.clientId,
      maskedIp: r.maskedIp,
      displayName: r.displayName,
      isSignedIn: r.isSignedIn,
      serverId: r.serverId,
      seatId: r.seatId,
      robe: r.robe,
      hair: r.hair,
      haloTier: r.haloTier,
      nameTheme: r.nameTheme,
      action: r.action || 'sit',
    }));
  }

  function loadMaiPrayers(): MaiPrayerRecord[] {
    try {
      if (!fs.existsSync(MAI_PRAYERS_FILE)) return [];
      const raw = JSON.parse(fs.readFileSync(MAI_PRAYERS_FILE, 'utf-8'));
      if (!Array.isArray(raw)) return [];
      return raw
        .filter(
          (item): item is MaiPrayerRecord =>
            Boolean(item) &&
            typeof item.id === 'string' &&
            typeof item.author === 'string' &&
            typeof item.wish === 'string'
        )
        .slice(0, 24);
    } catch {
      return [];
    }
  }

  function saveMaiPrayers(items: MaiPrayerRecord[]): void {
    try {
      fs.mkdirSync(path.dirname(MAI_PRAYERS_FILE), { recursive: true });
      fs.writeFileSync(MAI_PRAYERS_FILE, JSON.stringify(items.slice(0, 24), null, 2), 'utf-8');
    } catch {
      // Non-fatal persistence fallback
    }
  }

  app.get('/api/client-ip', (req: Request, res: Response) => {
    const resolved = resolveRequestIp(req);
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ip: resolved.ip,
      isPublic: resolved.isPublic,
      source: resolved.source,
      maskedIp: maskIpAddress(resolved.ip),
      seatPoolSize: TEMPLE_SEAT_IDS.length,
    });
  });

  app.get('/api/temple/presence', (req: Request, res: Response) => {
    const resolved = resolveRequestIp(req);
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ip: resolved.ip,
      isPublic: resolved.isPublic,
      maskedIp: maskIpAddress(resolved.ip),
      occupants: publicOccupants(),
    });
  });

  app.post('/api/temple/presence/join', (req: Request, res: Response) => {
    const resolved = resolveRequestIp(req);
    const ip = resolved.ip;
    const maskedIp = maskIpAddress(ip);
    const clientId =
      typeof req.body?.clientId === 'string' && req.body.clientId.trim()
        ? req.body.clientId.trim().slice(0, 80)
        : `ip-${ip}-${Date.now()}`;
    const displayName =
      typeof req.body?.displayName === 'string' && req.body.displayName.trim()
        ? req.body.displayName.trim().slice(0, 42)
        : 'Khách Vãng Lai';
    const requestedServerId =
      typeof req.body?.requestedServerId === 'string' ? req.body.requestedServerId.trim() : undefined;
    const requestedSeatId =
      typeof req.body?.requestedSeatId === 'string' ? req.body.requestedSeatId.trim() : undefined;
    const isSignedIn = req.body?.isSignedIn === true;
    const robe = typeof req.body?.robe === 'string' ? req.body.robe.slice(0, 24) : 'khachVangLai';
    const hair = typeof req.body?.hair === 'string' ? req.body.hair.slice(0, 16) : 'monk';
    const haloTier = typeof req.body?.haloTier === 'string' ? req.body.haloTier.slice(0, 20) : 'none';
    const nameTheme = typeof req.body?.nameTheme === 'string' ? req.body.nameTheme.slice(0, 20) : 'default';

    const picked = pickServerAndSeat(clientId, ip, requestedServerId, requestedSeatId);
    templePresence.set(clientId, {
      clientId,
      ip,
      maskedIp,
      displayName,
      isSignedIn,
      serverId: picked.serverId,
      seatId: picked.seatId,
      robe,
      hair,
      haloTier,
      nameTheme,
      action: normalizeTempleAction(req.body?.action),
      lastSeen: Date.now(),
    });

    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ip,
      maskedIp,
      assignedServerId: picked.serverId,
      assignedSeatId: picked.seatId,
      overflowedFromServerId: picked.overflowedFromServerId,
      occupants: publicOccupants(),
    });
  });

  app.post('/api/temple/presence/seat', (req: Request, res: Response) => {
    const ip = normalizeClientIp(getClientKey(req));
    const maskedIp = maskIpAddress(ip);
    const clientId =
      typeof req.body?.clientId === 'string' && req.body.clientId.trim()
        ? req.body.clientId.trim().slice(0, 80)
        : '';
    const serverId = normalizeServerId(
      typeof req.body?.serverId === 'string' ? req.body.serverId.trim() : templePresence.get(clientId)?.serverId
    );
    const seatId =
      typeof req.body?.seatId === 'string' ? req.body.seatId.trim() : '';

    if (!clientId || !TEMPLE_SEAT_IDS.includes(seatId)) {
      res.status(400).json({ error: 'Vị trí đệm ngồi không hợp lệ.' });
      return;
    }

    pruneStalePresence();
    const takenByOther = Array.from(templePresence.values()).some(
      (rec) => rec.serverId === serverId && rec.seatId === seatId && rec.clientId !== clientId
    );
    if (takenByOther) {
      res.status(409).json({
        error: 'Đệm ngồi này đã có người khác ngồi. Vui lòng chọn đệm trống hoặc đổi kênh khác.',
        occupants: publicOccupants(),
      });
      return;
    }

    const prev = templePresence.get(clientId);
    const displayName =
      typeof req.body?.displayName === 'string' && req.body.displayName.trim()
        ? req.body.displayName.trim().slice(0, 42)
        : prev?.displayName || 'Khách Vãng Lai';

    templePresence.set(clientId, {
      clientId,
      ip,
      maskedIp,
      displayName,
      isSignedIn: req.body?.isSignedIn === true || Boolean(prev?.isSignedIn),
      serverId,
      seatId,
      robe: typeof req.body?.robe === 'string' ? req.body.robe.slice(0, 24) : prev?.robe || 'khachVangLai',
      hair: typeof req.body?.hair === 'string' ? req.body.hair.slice(0, 16) : prev?.hair || 'monk',
      haloTier: typeof req.body?.haloTier === 'string' ? req.body.haloTier.slice(0, 20) : prev?.haloTier || 'none',
      nameTheme: typeof req.body?.nameTheme === 'string' ? req.body.nameTheme.slice(0, 20) : prev?.nameTheme || 'default',
      action: req.body?.action !== undefined ? normalizeTempleAction(req.body.action) : prev?.action || 'sit',
      lastSeen: Date.now(),
    });

    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      ip,
      maskedIp,
      assignedServerId: serverId,
      assignedSeatId: seatId,
      occupants: publicOccupants(),
    });
  });

  app.post('/api/temple/presence/server', (req: Request, res: Response) => {
    const resolved = resolveRequestIp(req);
    const ip = resolved.ip;
    const maskedIp = maskIpAddress(ip);
    const clientId =
      typeof req.body?.clientId === 'string' && req.body.clientId.trim()
        ? req.body.clientId.trim().slice(0, 80)
        : '';
    const targetServerId = normalizeServerId(
      typeof req.body?.targetServerId === 'string' ? req.body.targetServerId.trim() : undefined
    );
    const preferredSeatId =
      typeof req.body?.preferredSeatId === 'string' ? req.body.preferredSeatId.trim() : undefined;

    if (!clientId) {
      res.status(400).json({ error: 'Thiếu định danh khách viếng chùa.' });
      return;
    }

    pruneStalePresence();
    const othersInTarget = Array.from(templePresence.values()).filter(
      (rec) => rec.serverId === targetServerId && rec.clientId !== clientId
    ).length;

    if (othersInTarget >= TEMPLE_SERVER_CAPACITY) {
      res.status(409).json({
        error: `Kênh này đã kín ${TEMPLE_SERVER_CAPACITY}/${TEMPLE_SERVER_CAPACITY} chỗ. Vui lòng chọn kênh khác.`,
        occupants: publicOccupants(),
      });
      return;
    }

    const assignedSeatId = pickAvailableSeatInServer(clientId, ip, targetServerId, preferredSeatId);
    const prev = templePresence.get(clientId);
    const displayName =
      typeof req.body?.displayName === 'string' && req.body.displayName.trim()
        ? req.body.displayName.trim().slice(0, 42)
        : prev?.displayName || 'Khách Vãng Lai';

    templePresence.set(clientId, {
      clientId,
      ip,
      maskedIp,
      displayName,
      isSignedIn: req.body?.isSignedIn === true || Boolean(prev?.isSignedIn),
      serverId: targetServerId,
      seatId: assignedSeatId,
      robe: typeof req.body?.robe === 'string' ? req.body.robe.slice(0, 24) : prev?.robe || 'khachVangLai',
      hair: typeof req.body?.hair === 'string' ? req.body.hair.slice(0, 16) : prev?.hair || 'monk',
      haloTier: typeof req.body?.haloTier === 'string' ? req.body.haloTier.slice(0, 20) : prev?.haloTier || 'none',
      nameTheme: typeof req.body?.nameTheme === 'string' ? req.body.nameTheme.slice(0, 20) : prev?.nameTheme || 'default',
      action: req.body?.action !== undefined ? normalizeTempleAction(req.body.action) : prev?.action || 'sit',
      lastSeen: Date.now(),
    });

    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      ip,
      maskedIp,
      assignedServerId: targetServerId,
      assignedSeatId,
      occupants: publicOccupants(),
    });
  });

  app.post('/api/temple/presence/action', (req: Request, res: Response) => {
    const resolved = resolveRequestIp(req);
    const ip = resolved.ip;
    const maskedIp = maskIpAddress(ip);
    const clientId =
      typeof req.body?.clientId === 'string' && req.body.clientId.trim()
        ? req.body.clientId.trim().slice(0, 80)
        : '';

    if (!clientId) {
      res.status(400).json({ error: 'Thiếu định danh khách viếng chùa.' });
      return;
    }

    const prev = templePresence.get(clientId);
    const serverId = normalizeServerId(
      typeof req.body?.serverId === 'string' ? req.body.serverId.trim() : prev?.serverId
    );
    const seatId =
      typeof req.body?.seatId === 'string' && TEMPLE_SEAT_IDS.includes(req.body.seatId.trim())
        ? req.body.seatId.trim()
        : prev?.seatId || TEMPLE_SEAT_IDS[0];
    const displayName =
      typeof req.body?.displayName === 'string' && req.body.displayName.trim()
        ? req.body.displayName.trim().slice(0, 42)
        : prev?.displayName || 'Khách Vãng Lai';

    templePresence.set(clientId, {
      clientId,
      ip,
      maskedIp,
      displayName,
      isSignedIn: req.body?.isSignedIn === true || Boolean(prev?.isSignedIn),
      serverId,
      seatId,
      robe: typeof req.body?.robe === 'string' ? req.body.robe.slice(0, 24) : prev?.robe || 'khachVangLai',
      hair: typeof req.body?.hair === 'string' ? req.body.hair.slice(0, 16) : prev?.hair || 'monk',
      haloTier: typeof req.body?.haloTier === 'string' ? req.body.haloTier.slice(0, 20) : prev?.haloTier || 'none',
      nameTheme: typeof req.body?.nameTheme === 'string' ? req.body.nameTheme.slice(0, 20) : prev?.nameTheme || 'default',
      action: normalizeTempleAction(req.body?.action),
      lastSeen: Date.now(),
    });

    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      occupants: publicOccupants(),
    });
  });

  app.post('/api/temple/presence/leave', (req: Request, res: Response) => {
    const rawBody = typeof req.body === 'string' ? req.body : '';
    let clientId = typeof req.body?.clientId === 'string' ? req.body.clientId.trim() : '';
    if (!clientId && rawBody) {
      try {
        const parsed = JSON.parse(rawBody) as { clientId?: string };
        if (typeof parsed.clientId === 'string') clientId = parsed.clientId.trim();
      } catch {
        // ignore parse error
      }
    }
    if (clientId) {
      templePresence.delete(clientId);
      templeSkillEventsByCaster.delete(clientId);
    }
    res.status(204).end();
  });

  app.get('/api/temple/skills/state', (_req: Request, res: Response) => {
    pruneStaleSkillState();
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      events: Array.from(templeSkillEventsByCaster.values()),
      seals: Array.from(templePeaceSealsByServer.values()),
    });
  });

  app.post('/api/temple/skills/cast', (req: Request, res: Response) => {
    const casterClientId =
      typeof req.body?.casterClientId === 'string'
        ? req.body.casterClientId.trim().slice(0, 80)
        : '';
    const eventId =
      typeof req.body?.eventId === 'string' && req.body.eventId.trim()
        ? req.body.eventId.trim().slice(0, 80)
        : `sk-${Date.now()}`;
    const rawSkill = typeof req.body?.skill === 'string' ? req.body.skill.trim() : '';
    const skill: ServerTempleSkillEvent['skill'] =
      rawSkill === 'splash' || rawSkill === 'chant' || rawSkill === 'reconcile'
        ? rawSkill
        : 'splash';

    if (!casterClientId) {
      res.status(400).json({ error: 'Thiếu định danh người dùng chiêu thức.' });
      return;
    }

    const serverId = normalizeServerId(
      typeof req.body?.serverId === 'string' ? req.body.serverId.trim() : undefined
    );
    const casterName =
      typeof req.body?.casterName === 'string' && req.body.casterName.trim()
        ? req.body.casterName.trim().slice(0, 42)
        : 'Phật tử D25B';
    const targetClientId =
      typeof req.body?.targetClientId === 'string' && req.body.targetClientId.trim()
        ? req.body.targetClientId.trim().slice(0, 80)
        : 'all';
    const targetName =
      typeof req.body?.targetName === 'string' && req.body.targetName.trim()
        ? req.body.targetName.trim().slice(0, 42)
        : 'Chúng sanh';
    const sanskritText =
      typeof req.body?.sanskritText === 'string' ? req.body.sanskritText.trim().slice(0, 160) : '';
    const rawDuration = Number(req.body?.durationMs);
    const durationMs =
      Number.isFinite(rawDuration) && rawDuration >= 5000 && rawDuration <= 35_000
        ? Math.floor(rawDuration)
        : skill === 'reconcile'
          ? 30_000
          : skill === 'chant'
            ? 10_000
            : 12_000;

    const now = Date.now();
    const record: ServerTempleSkillEvent = {
      eventId,
      casterClientId,
      casterName,
      serverId,
      skill,
      targetClientId,
      targetName,
      sanskritText,
      durationMs,
      createdAtMs: now,
    };

    templeSkillEventsByCaster.set(casterClientId, record);

    if (skill === 'reconcile') {
      templePeaceSealsByServer.set(serverId, {
        serverId,
        casterClientId,
        casterName,
        durationMs,
        activatedAtMs: now,
      });
    }

    pruneStaleSkillState();
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      event: record,
      events: Array.from(templeSkillEventsByCaster.values()),
      seals: Array.from(templePeaceSealsByServer.values()),
    });
  });

  // ---- An Lạc Tự: Per-Server Compact Chat Fallback (max 12 latest messages) ----
  interface ServerTempleChatMessage {
    id: string;
    senderId: string;
    senderName: string;
    nameTheme: string;
    text: string;
    createdAtMs: number;
  }
  const TEMPLE_CHAT_MAX_MESSAGES = 12;
  const VALID_CHAT_THEMES = new Set(['default', 'green', 'navy', 'brightYellow', 'rainbow']);
  const templeChatByServer = new Map<string, ServerTempleChatMessage[]>();

  app.get('/api/temple/chat/:serverId', (req: Request, res: Response) => {
    const serverId = normalizeServerId(req.params.serverId);
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      serverId,
      messages: templeChatByServer.get(serverId) || [],
    });
  });

  app.post('/api/temple/chat/:serverId', (req: Request, res: Response) => {
    const serverId = normalizeServerId(req.params.serverId);
    const text = typeof req.body?.text === 'string' ? req.body.text.trim().slice(0, 200) : '';
    if (!text) {
      res.status(400).json({ error: 'Tin nhắn không được để trống.' });
      return;
    }
    const rawId = typeof req.body?.id === 'string' ? req.body.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80) : '';
    const rawSenderId = typeof req.body?.senderId === 'string' ? req.body.senderId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80) : '';
    const senderName =
      typeof req.body?.senderName === 'string' && req.body.senderName.trim()
        ? req.body.senderName.trim().slice(0, 42)
        : 'Khách Vãng Lai';
    const rawTheme = typeof req.body?.nameTheme === 'string' ? req.body.nameTheme : 'default';
    const nameTheme = VALID_CHAT_THEMES.has(rawTheme) ? rawTheme : 'default';
    const createdAtMs =
      typeof req.body?.createdAtMs === 'number' && Number.isFinite(req.body.createdAtMs) && req.body.createdAtMs > 0
        ? Math.floor(req.body.createdAtMs)
        : Date.now();

    const msg: ServerTempleChatMessage = {
      id: rawId || `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      senderId: rawSenderId || 'guest',
      senderName,
      nameTheme,
      text,
      createdAtMs,
    };

    const existing = templeChatByServer.get(serverId) || [];
    const next = [...existing, msg].slice(-TEMPLE_CHAT_MAX_MESSAGES);
    templeChatByServer.set(serverId, next);

    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      serverId,
      message: msg,
      messages: next,
    });
  });

  app.get('/api/temple/mai-prayers', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ prayers: loadMaiPrayers() });
  });

  app.post('/api/temple/mai-prayers', (req: Request, res: Response) => {
    const memberUid = typeof req.body?.memberUid === 'string' ? req.body.memberUid.trim() : '';
    const author = typeof req.body?.author === 'string' ? req.body.author.trim().slice(0, 42) : '';
    const wish = typeof req.body?.wish === 'string' ? req.body.wish.trim().slice(0, 160) : '';

    if (!memberUid) {
      res.status(401).json({
        error: 'Chỉ thành viên đã đăng nhập mới được tự động đóng gói bao lì xì treo lên cây mai.',
      });
      return;
    }
    if (wish.length < 4) {
      res.status(400).json({ error: 'Lời cầu nguyện cần ít nhất 4 ký tự.' });
      return;
    }

    const existing = loadMaiPrayers();
    const usedSlots = new Set(existing.map((e) => e.branchIndex));
    let branchIndex = existing.length % 16;
    for (let i = 0; i < 16; i += 1) {
      const candidate = (existing.length + i) % 16;
      if (!usedSlots.has(candidate)) {
        branchIndex = candidate;
        break;
      }
    }

    const envelope: MaiPrayerRecord = {
      id: `lixi-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      author: author || 'Thành viên D25B',
      wish,
      memberUid: memberUid.slice(0, 128),
      branchIndex,
      createdAt: new Date().toISOString(),
    };

    const next = [envelope, ...existing].slice(0, 24);
    saveMaiPrayers(next);

    res.setHeader('Cache-Control', 'no-store');
    res.status(201).json({ envelope, prayers: next });
  });

  // ---- An Lac Tu: 12-Hour Per-IP Kinh Dịch Fortune Cooldown & Member Auto-Save ----
  const FORTUNE_COOLDOWN_MS = 12 * 60 * 60 * 1000;
  const FORTUNE_COOLDOWNS_FILE = path.resolve(__dirname, 'server', 'fortune-cooldowns.json');
  const TEMPLE_PROGRESS_FILE = path.resolve(__dirname, 'server', 'temple-progress.json');

  interface FortuneCooldownRecord {
    lastDrawnAt: number;
    nextAllowedAt: number;
    lastHexagramNumber: number;
  }

  interface StoredWishRecord {
    id: string;
    author: string;
    wish: string;
    createdAt: string;
    ritual: 'cau' | 'lay' | 'huong' | 'sen' | 'daile';
  }

  interface StoredTempleProgress {
    bows: number;
    incense: number;
    lotuses: number;
    grandCeremonies: number;
    lanterns: number;
    donations: number;
    meritPoints: number;
    dharmaName: string;
    recentWishes: StoredWishRecord[];
  }

  interface MemberTempleProgressEntry {
    uid: string;
    progress: StoredTempleProgress;
    updatedAt: string;
  }

  function loadFortuneCooldowns(): Record<string, FortuneCooldownRecord> {
    try {
      if (!fs.existsSync(FORTUNE_COOLDOWNS_FILE)) return {};
      const raw = JSON.parse(fs.readFileSync(FORTUNE_COOLDOWNS_FILE, 'utf-8'));
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
      return raw as Record<string, FortuneCooldownRecord>;
    } catch {
      return {};
    }
  }

  function saveFortuneCooldowns(data: Record<string, FortuneCooldownRecord>): void {
    try {
      fs.mkdirSync(path.dirname(FORTUNE_COOLDOWNS_FILE), { recursive: true });
      fs.writeFileSync(FORTUNE_COOLDOWNS_FILE, JSON.stringify(data, null, 2), 'utf-8');
    } catch {
      // Non-fatal persistence fallback
    }
  }

  function clampInt(val: unknown, max = 1_000_000): number {
    const n = Number(val);
    if (!Number.isFinite(n) || n < 0) return 0;
    return Math.min(max, Math.floor(n));
  }

  function sanitizeWishRitual(val: unknown): StoredWishRecord['ritual'] {
    if (val === 'lay' || val === 'huong' || val === 'sen' || val === 'daile') {
      return val;
    }
    return 'cau';
  }

  function sanitizeTempleProgress(raw: unknown): StoredTempleProgress {
    const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
    const rawWishes = Array.isArray(obj.recentWishes) ? obj.recentWishes : [];
    const recentWishes: StoredWishRecord[] = rawWishes
      .filter((w): w is Record<string, unknown> => Boolean(w) && typeof w === 'object')
      .map((w) => ({
        id: typeof w.id === 'string' && w.id.trim() ? w.id.trim().slice(0, 64) : `wish-${Date.now()}`,
        author: typeof w.author === 'string' && w.author.trim() ? w.author.trim().slice(0, 42) : 'Phật tử D25B',
        wish: typeof w.wish === 'string' ? w.wish.trim().slice(0, 160) : '',
        createdAt: typeof w.createdAt === 'string' && w.createdAt.trim() ? w.createdAt.trim().slice(0, 40) : new Date().toISOString(),
        ritual: sanitizeWishRitual(w.ritual),
      }))
      .filter((w) => w.wish.length > 0)
      .slice(0, 15);

    return {
      bows: clampInt(obj.bows),
      incense: clampInt(obj.incense),
      lotuses: clampInt(obj.lotuses),
      grandCeremonies: clampInt(obj.grandCeremonies),
      lanterns: clampInt(obj.lanterns),
      donations: clampInt(obj.donations),
      meritPoints: clampInt(obj.meritPoints),
      dharmaName: typeof obj.dharmaName === 'string' ? obj.dharmaName.slice(0, 28) : '',
      recentWishes,
    };
  }

  function loadAllMemberProgress(): Record<string, MemberTempleProgressEntry> {
    try {
      if (!fs.existsSync(TEMPLE_PROGRESS_FILE)) return {};
      const raw = JSON.parse(fs.readFileSync(TEMPLE_PROGRESS_FILE, 'utf-8'));
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
      return raw as Record<string, MemberTempleProgressEntry>;
    } catch {
      return {};
    }
  }

  function saveAllMemberProgress(data: Record<string, MemberTempleProgressEntry>): void {
    try {
      fs.mkdirSync(path.dirname(TEMPLE_PROGRESS_FILE), { recursive: true });
      fs.writeFileSync(TEMPLE_PROGRESS_FILE, JSON.stringify(data, null, 2), 'utf-8');
    } catch {
      // Non-fatal persistence fallback
    }
  }

  app.get('/api/temple/fortune/status', (req: Request, res: Response) => {
    const ip = normalizeClientIp(getClientKey(req));
    const cooldowns = loadFortuneCooldowns();
    const record = cooldowns[ip];
    const now = Date.now();
    const remainingMs = record && record.nextAllowedAt > now ? record.nextAllowedAt - now : 0;

    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ip,
      canShake: remainingMs === 0,
      nextAllowedAt: remainingMs > 0 ? record.nextAllowedAt : null,
      remainingMs,
      lastHexagramNumber:
        record && Number.isInteger(record.lastHexagramNumber) ? record.lastHexagramNumber : null,
    });
  });

  app.post('/api/temple/fortune/draw', (req: Request, res: Response) => {
    const ip = normalizeClientIp(getClientKey(req));
    const cooldowns = loadFortuneCooldowns();
    const record = cooldowns[ip];
    const now = Date.now();

    if (record && record.nextAllowedAt > now) {
      res.setHeader('Cache-Control', 'no-store');
      res.status(429).json({
        error: 'IP này đã xóc quẻ trong 12 giờ qua.',
        ip,
        canShake: false,
        nextAllowedAt: record.nextAllowedAt,
        remainingMs: record.nextAllowedAt - now,
        lastHexagramNumber: record.lastHexagramNumber ?? null,
      });
      return;
    }

    const excludeNum = Number(req.body?.excludeNumber);
    let pool = Array.from({ length: 64 }, (_, i) => i + 1);
    if (Number.isInteger(excludeNum) && excludeNum >= 1 && excludeNum <= 64) {
      pool = pool.filter((n) => n !== excludeNum);
    }
    const hexagramNumber = pool[Math.floor(Math.random() * pool.length)];
    const nextAllowedAt = now + FORTUNE_COOLDOWN_MS;

    cooldowns[ip] = {
      lastDrawnAt: now,
      nextAllowedAt,
      lastHexagramNumber: hexagramNumber,
    };
    saveFortuneCooldowns(cooldowns);

    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      ip,
      canShake: false,
      hexagramNumber,
      nextAllowedAt,
      remainingMs: FORTUNE_COOLDOWN_MS,
    });
  });

  app.get('/api/temple/member-progress', (req: Request, res: Response) => {
    const uid = typeof req.query.uid === 'string' ? req.query.uid.trim().slice(0, 128) : '';
    if (!uid) {
      res.status(400).json({ error: 'Thiếu mã thành viên.' });
      return;
    }

    const store = loadAllMemberProgress();
    const entry = store[uid] ?? null;
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      uid,
      progress: entry ? sanitizeTempleProgress(entry.progress) : null,
      updatedAt: entry?.updatedAt ?? null,
    });
  });

  app.post('/api/temple/member-progress', (req: Request, res: Response) => {
    const uid = typeof req.body?.uid === 'string' ? req.body.uid.trim().slice(0, 128) : '';
    if (!uid) {
      res.status(400).json({ error: 'Chỉ thành viên đã đăng nhập mới có thể đồng bộ tiến trình.' });
      return;
    }

    const progress = sanitizeTempleProgress(req.body?.progress);
    const updatedAt = new Date().toISOString();
    const store = loadAllMemberProgress();
    store[uid] = { uid, progress, updatedAt };
    saveAllMemberProgress(store);

    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      uid,
      progress,
      updatedAt,
    });
  });

  async function fetchDriveStreamCandidate(
    fileId: string,
    abortSignal: AbortSignal
  ): Promise<{
    upstream: globalThis.Response;
    reader: ReadableStreamDefaultReader<Uint8Array>;
    firstChunks: Uint8Array[];
  } | null> {
    const fetchWithHandshakeTimeout = async (url: string, headers: Record<string, string>) => {
      const handshakeCtrl = new AbortController();
      const onParentAbort = () => handshakeCtrl.abort();
      abortSignal.addEventListener('abort', onParentAbort, { once: true });
      const timer = setTimeout(() => handshakeCtrl.abort(), 25_000);
      try {
        const res = await fetch(url, {
          headers,
          redirect: 'follow',
          signal: handshakeCtrl.signal,
        });
        clearTimeout(timer);
        return res;
      } catch (err) {
        clearTimeout(timer);
        throw err;
      } finally {
        abortSignal.removeEventListener('abort', onParentAbort);
      }
    };

    const candidates = [
      `https://drive.usercontent.google.com/download?id=${encodeURIComponent(fileId)}&export=download&confirm=t`,
      `https://drive.google.com/uc?export=download&confirm=t&id=${encodeURIComponent(fileId)}`,
    ];

    for (const startUrl of candidates) {
      if (abortSignal.aborted) return null;
      let upstream = await fetchWithHandshakeTimeout(startUrl, { 'User-Agent': 'Mozilla/5.0' });
      if (!isAllowedGoogleHost(upstream.url || startUrl)) {
        await upstream.body?.cancel();
        continue;
      }

      const initialType = (upstream.headers.get('content-type') || '').toLowerCase();
      if (upstream.ok && initialType.includes('text/html')) {
        const html = await upstream.text();
        const confirm = extractHiddenInput(html, 'confirm') || 't';
        const uuid = extractHiddenInput(html, 'uuid');
        const at = extractHiddenInput(html, 'at');
        const setCookies =
          typeof upstream.headers.getSetCookie === 'function'
            ? upstream.headers.getSetCookie()
            : [];
        const cookieHeader = setCookies.map((c) => c.split(';')[0]).filter(Boolean).join('; ');

        const confirmUrl = new URL('https://drive.usercontent.google.com/download');
        confirmUrl.searchParams.set('id', fileId);
        confirmUrl.searchParams.set('export', 'download');
        confirmUrl.searchParams.set('confirm', confirm);
        if (uuid) confirmUrl.searchParams.set('uuid', uuid);
        if (at) confirmUrl.searchParams.set('at', at);

        const headers: Record<string, string> = { 'User-Agent': 'Mozilla/5.0' };
        if (cookieHeader) headers.Cookie = cookieHeader;

        upstream = await fetchWithHandshakeTimeout(confirmUrl.toString(), headers);
        if (!isAllowedGoogleHost(upstream.url || confirmUrl.toString())) {
          await upstream.body?.cancel();
          continue;
        }
      }

      const finalType = (upstream.headers.get('content-type') || '').toLowerCase();
      if (!upstream.ok || !upstream.body || finalType.includes('text/html')) {
        await upstream.body?.cancel();
        continue;
      }

      // Peek initial bytes to guarantee valid PDF payload before sending HTTP 200
      const reader = upstream.body.getReader();
      const firstChunks: Uint8Array[] = [];
      let totalPeeked = 0;
      try {
        while (totalPeeked < 64) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value && value.byteLength > 0) {
            firstChunks.push(value);
            totalPeeked += value.byteLength;
            if (totalPeeked >= 16) break;
          }
        }
      } catch {
        await reader.cancel().catch(() => undefined);
        continue;
      }

      if (totalPeeked === 0) {
        await reader.cancel().catch(() => undefined);
        continue;
      }

      const combined = new Uint8Array(Math.min(512, totalPeeked));
      let offset = 0;
      for (const ch of firstChunks) {
        const take = Math.min(ch.byteLength, combined.length - offset);
        if (take <= 0) break;
        combined.set(ch.subarray(0, take), offset);
        offset += take;
      }

      if (!hasPdfSignature(combined)) {
        await reader.cancel().catch(() => undefined);
        continue;
      }

      return { upstream, reader, firstChunks };
    }

    return null;
  }

  async function streamDriveAsset(
    req: Request,
    res: Response,
    entry: DriveCatalogEntry,
    disposition: 'attachment' | 'inline'
  ): Promise<void> {
    const clientKey = getClientKey(req);
    if (!allowDriveDownload(clientKey)) {
      res.setHeader('Cache-Control', 'no-store');
      res.status(429).json({
        error: 'Bạn thao tác tải quá nhanh. Vui lòng đợi một phút rồi thử lại.',
      });
      return;
    }

    const abortController = new AbortController();
    const onClose = () => {
      if (!res.writableEnded) {
        abortController.abort();
      }
    };
    res.on('close', onClose);

    try {
      const resolvedId = entry.useDirectFileId
        ? entry.fallbackFileId
        : await resolveLatestDriveFileId(entry);

      const fileIdsToTry = [resolvedId];
      if (entry.fallbackFileId && entry.fallbackFileId !== resolvedId) {
        fileIdsToTry.push(entry.fallbackFileId);
      }

      let found: Awaited<ReturnType<typeof fetchDriveStreamCandidate>> = null;
      for (const fid of fileIdsToTry) {
        if (!DRIVE_ID_RE.test(fid)) continue;
        found = await fetchDriveStreamCandidate(fid, abortController.signal);
        if (found) break;
      }

      if (!found) {
        res.setHeader('Cache-Control', 'no-store');
        res.status(502).json({
          error: 'Google Drive chưa trả về tệp PDF hợp lệ. Vui lòng thử lại sau ít phút.',
        });
        return;
      }

      const { upstream, reader, firstChunks } = found;
      const contentLength = upstream.headers.get('content-length');
      const numericLength =
        contentLength && /^\d+$/.test(contentLength) ? Number(contentLength) : 0;

      res.status(200);
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
      res.setHeader('Access-Control-Expose-Headers', 'Content-Length, X-Pdf-Total-Bytes');
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader(
        'Content-Disposition',
        `${disposition}; filename="${entry.asciiFilename}"; filename*=UTF-8''${encodeURIComponent(entry.utf8Filename)}`
      );
      if (numericLength > 0) {
        res.setHeader('X-Pdf-Total-Bytes', String(numericLength));
        if (numericLength <= CLOUD_RUN_MAX_FIXED_CONTENT_LENGTH) {
          res.setHeader('Content-Length', String(numericLength));
        }
      }
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader(
        'Cache-Control',
        disposition === 'inline' ? 'private, max-age=3600' : 'no-store'
      );

      for (const ch of firstChunks) {
        if (abortController.signal.aborted || res.writableEnded) {
          await reader.cancel().catch(() => undefined);
          return;
        }
        if (!res.write(ch)) {
          await new Promise<void>((resolve) => res.once('drain', resolve));
        }
      }

      while (!abortController.signal.aborted && !res.writableEnded) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value && value.byteLength > 0) {
          if (!res.write(value)) {
            await new Promise<void>((resolve) => res.once('drain', resolve));
          }
        }
      }

      if (!res.writableEnded) {
        res.end();
      }
    } catch (err) {
      if (abortController.signal.aborted) {
        return;
      }
      console.error('[api/drive-asset] Error:', err instanceof Error ? err.message : err);
      if (!res.headersSent) {
        res.setHeader('Cache-Control', 'no-store');
        res.status(502).json({ error: 'Không thể kết nối tới tệp trên Google Drive lúc này.' });
      } else {
        res.end();
      }
    } finally {
      res.off('close', onClose);
    }
  }

  function resolveCatalogEntry(key: string): DriveCatalogEntry | undefined {
    if (Object.prototype.hasOwnProperty.call(DRIVE_DOWNLOAD_CATALOG, key)) {
      return DRIVE_DOWNLOAD_CATALOG[key];
    }
    const cleanId = key.startsWith('drive-') ? key.slice(6) : key;
    if (DRIVE_ID_RE.test(cleanId)) {
      return {
        folderId: cleanId,
        fallbackFileId: cleanId,
        asciiFilename: `Tai_lieu_${cleanId}.pdf`,
        utf8Filename: `Tài liệu (${cleanId}).pdf`,
        inlineAllowed: true,
        useDirectFileId: true,
      };
    }
    return undefined;
  }

  app.options(['/api/drive-download/:key', '/api/drive-pdf/:key'], (_req: Request, res: Response) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.status(204).end();
  });

  // Allowlisted direct download proxy for large Google Drive PDFs (bypasses virus-scan confirm screen)
  app.get('/api/drive-download/:key', async (req: Request, res: Response) => {
    const key = typeof req.params.key === 'string' ? req.params.key : '';
    const entry = resolveCatalogEntry(key);
    if (!entry) {
      res.status(404).json({ error: 'Không tìm thấy tệp tải xuống.' });
      return;
    }
    await streamDriveAsset(req, res, entry, 'attachment');
  });

  // Allowlisted inline PDF streaming route for the built-in interactive reader
  app.get('/api/drive-pdf/:key', async (req: Request, res: Response) => {
    const key = typeof req.params.key === 'string' ? req.params.key : '';
    const entry = resolveCatalogEntry(key);
    if (!entry || !entry.inlineAllowed) {
      res.status(404).json({ error: 'Không tìm thấy tệp đọc trực tiếp.' });
      return;
    }
    await streamDriveAsset(req, res, entry, 'inline');
  });

  // Allowlisted page-1 thumbnail proxy for slide PDF cards
  app.get('/api/drive-thumb/:key', async (req: Request, res: Response) => {
    const key = typeof req.params.key === 'string' ? req.params.key : '';
    const entry = resolveCatalogEntry(key);
    if (!entry || !entry.inlineAllowed) {
      res.status(404).json({ error: 'Không tìm thấy ảnh bìa.' });
      return;
    }

    const cachedThumb = driveThumbCache.get(key);
    if (cachedThumb && cachedThumb.expiresAt > Date.now()) {
      res.status(200);
      res.setHeader('Content-Type', cachedThumb.contentType);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(cachedThumb.data);
      return;
    }

    try {
      const fileId = entry.useDirectFileId
        ? entry.fallbackFileId
        : await resolveLatestDriveFileId(entry);
      if (!DRIVE_ID_RE.test(fileId)) {
        res.status(502).json({ error: 'Mã tệp Drive không hợp lệ.' });
        return;
      }

      const thumbUrl = `https://drive.google.com/thumbnail?id=${encodeURIComponent(fileId)}&sz=w480`;
      const upstream = await fetch(thumbUrl, {
        headers: { 'User-Agent': 'Mozilla/5.0' },
        redirect: 'follow',
        signal: AbortSignal.timeout(10000),
      });

      if (!isAllowedGoogleHost(upstream.url || thumbUrl) || !upstream.ok || !upstream.body) {
        await upstream.body?.cancel();
        res.status(502).json({ error: 'Không lấy được ảnh xem trước.' });
        return;
      }

      const contentType = (upstream.headers.get('content-type') || '').toLowerCase();
      if (!contentType.startsWith('image/')) {
        await upstream.body?.cancel();
        res.status(502).json({ error: 'Định dạng ảnh xem trước không hợp lệ.' });
        return;
      }

      const imgBuf = Buffer.from(await upstream.arrayBuffer());
      const cleanType = contentType.split(';')[0];
      if (imgBuf.length > 0 && imgBuf.length <= 1_500_000) {
        if (driveThumbCache.size >= 40) {
          const oldestKey = driveThumbCache.keys().next().value;
          if (oldestKey) driveThumbCache.delete(oldestKey);
        }
        driveThumbCache.set(key, {
          contentType: cleanType,
          data: imgBuf,
          expiresAt: Date.now() + 60 * 60_000,
        });
      }

      res.status(200);
      res.setHeader('Content-Type', cleanType);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(imgBuf);
    } catch (err) {
      console.warn('[api/drive-thumb] Error:', err instanceof Error ? err.message : err);
      if (!res.headersSent) {
        res.status(502).json({ error: 'Lỗi tải ảnh xem trước.' });
      }
    }
  });

  app.post('/api/chat', async (req: Request, res: Response) => {
    const clientKey = getClientKey(req);

    if (!limits.allowRequest(clientKey)) {
      res.status(429).json({
        error: 'Quý ngài gửi yêu cầu quá nhanh. Vui lòng đợi khoảng một phút rồi hỏi tiếp.',
        quota: limits.peek(clientKey),
      });
      return;
    }

    const rawMessages = req.body?.messages;
    if (!Array.isArray(rawMessages) || rawMessages.length === 0) {
      res.status(400).json({ error: 'Yêu cầu tin nhắn không hợp lệ.' });
      return;
    }

    const sanitizedMessages: ChatMessageInput[] = rawMessages
      .slice(-AI_HISTORY_MESSAGES)
      .filter(
        (m): m is ChatMessageInput =>
          Boolean(m) &&
          (m.role === 'user' || m.role === 'assistant') &&
          typeof m.text === 'string' &&
          m.text.trim().length > 0
      )
      .map((m) => ({
        role: m.role,
        text: m.text.trim().slice(0, 2000),
      }));

    // Ensure Gemini history begins with a user turn
    while (sanitizedMessages.length > 0 && sanitizedMessages[0].role !== 'user') {
      sanitizedMessages.shift();
    }

    const lastUserMessage = sanitizedMessages[sanitizedMessages.length - 1];
    if (!lastUserMessage || lastUserMessage.role !== 'user') {
      res.status(400).json({ error: 'Nội dung tin nhắn không được để trống.' });
      return;
    }

    const forceAi = req.body?.forceAi === true;
    const route = routeQuestion(searchIndex, lastUserMessage.text);

    // 1) Zero-token server-side defense for greetings & local lookups (unless user explicitly requested deep AI analysis)
    if (!forceAi && route.kind !== 'ai') {
      res.json({
        reply: route.reply,
        source: 'local',
        quota: limits.peek(clientKey),
      });
      return;
    }

    const hits = route.kind === 'ai' ? route.hits : search(searchIndex, lastUserMessage.text, 5);
    const fallbackText = renderHits(hits);

    // 2) Reuse 24h TTL cache for identical single-turn prompts
    const cacheKey = normalize(lastUserMessage.text);
    const cachedReply = cacheKey ? aiCache.get(cacheKey) : undefined;
    if (cachedReply) {
      res.json({
        reply: cachedReply,
        source: 'cache',
        cached: true,
        quota: limits.peek(clientKey),
      });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      if (fallbackText) {
        res.json({
          reply: `Mục gần nhất tôi tìm được trong dữ liệu lớp (chưa bật GEMINI_API_KEY):\n\n${fallbackText}`,
          source: 'local-fallback',
          quota: limits.peek(clientKey),
        });
        return;
      }
      res.status(503).json({
        error:
          'Chưa cấu hình GEMINI_API_KEY trên máy chủ. Vui lòng kiểm tra mục Settings > Secrets.',
        quota: limits.peek(clientKey),
      });
      return;
    }

    // 3) Check & reserve daily quota before calling Gemini (refunded on API error)
    const usage = limits.tryConsumeAi(clientKey);
    if (!usage.ok) {
      const notice =
        usage.reason === 'global'
          ? 'Hệ thống đã chạm ngưỡng lượt AI miễn phí trong ngày để bảo vệ hạn mức (làm mới lúc 00:00 giờ Việt Nam).'
          : `Bạn đã dùng hết ${AI_DAILY_USER_LIMIT} lượt phân tích AI miễn phí hôm nay (làm mới lúc 00:00 giờ Việt Nam).`;
      if (fallbackText) {
        res.json({
          reply: `${notice}\n\nDưới đây là mục gần nhất hệ thống tự dò được:\n\n${fallbackText}`,
          source: 'quota',
          quota: {
            dateKey: usage.dateKey,
            used: usage.used,
            limit: usage.limit,
            remaining: usage.remaining,
            globalRemaining: usage.globalRemaining,
            globalLimit: usage.globalLimit,
          },
        });
        return;
      }
      res.status(429).json({
        error: `${notice} Bạn vẫn có thể tra cứu thông tin trực tiếp qua bộ tìm kiếm nội bộ không giới hạn.`,
        quota: {
          dateKey: usage.dateKey,
          used: usage.used,
          limit: usage.limit,
          remaining: usage.remaining,
          globalRemaining: usage.globalRemaining,
          globalLimit: usage.globalLimit,
        },
      });
      return;
    }

    const contents = sanitizedMessages.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.text }],
    }));

    try {
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents,
        config: {
          systemInstruction: buildSystemInstruction(lastUserMessage.text, hits),
          maxOutputTokens: AI_MAX_OUTPUT_TOKENS,
        },
      });

      const reply = response.text?.trim();
      if (!reply) {
        limits.refundAi(clientKey);
        res.status(502).json({
          error: 'Mô hình AI không trả về nội dung. Vui lòng thử lại.',
          quota: limits.peek(clientKey),
        });
        return;
      }

      if (cacheKey) aiCache.set(cacheKey, reply);
      res.json({
        reply,
        source: 'ai',
        quota: limits.peek(clientKey),
      });
    } catch (err: unknown) {
      limits.refundAi(clientKey);
      const message = err instanceof Error ? err.message : String(err);
      console.error('[api/chat] Gemini error:', message);
      if (message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')) {
        res.status(403).json({
          error: 'Dịch vụ AI từ chối yêu cầu. Chủ trang vui lòng kiểm tra khóa API.',
          quota: limits.peek(clientKey),
        });
      } else if (message.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          error: 'Dịch vụ AI đang quá tải hoặc đã hết hạn mức. Vui lòng thử lại sau.',
          quota: limits.peek(clientKey),
        });
      } else {
        res.status(500).json({
          error: 'Lỗi kết nối dịch vụ AI. Vui lòng thử lại.',
          quota: limits.peek(clientKey),
        });
      }
    }
  });

  const distDir = path.resolve(__dirname, 'dist');
  const distIndexPath = path.join(distDir, 'index.html');
  const disableHmr = process.env.DISABLE_HMR === 'true';
  const useStaticDist =
    process.env.NODE_ENV === 'production' || (disableHmr && fs.existsSync(distIndexPath));

  if (!useStaticDist) {
    if (disableHmr) {
      app.get('/@vite/client', (_req: Request, res: Response) => {
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  }
  style.textContent = content;
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    decline() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url, queryToInject) {
  if (!url || (url[0] !== '.' && url[0] !== '/')) return url;
  const hashIdx = url.indexOf('#');
  const hash = hashIdx >= 0 ? url.slice(hashIdx) : '';
  const withoutHash = hashIdx >= 0 ? url.slice(0, hashIdx) : url;
  const qIdx = withoutHash.indexOf('?');
  const pathname = qIdx >= 0 ? withoutHash.slice(0, qIdx) : withoutHash;
  const search = qIdx >= 0 ? withoutHash.slice(qIdx + 1) : '';
  return pathname + '?' + queryToInject + (search ? '&' + search : '') + hash;
}
export class ErrorOverlay extends HTMLElement {}
`);
      });
    }
    const vite = await createViteServer({
      server: disableHmr
        ? { middlewareMode: true, hmr: false, ws: false, watch: null }
        : { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(
      express.static(distDir, {
        index: false,
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          } else if (
            filePath.includes(`${path.sep}assets${path.sep}`) &&
            /\.(js|css)$/.test(filePath)
          ) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          } else {
            res.setHeader('Cache-Control', 'public, max-age=86400');
          }
        },
      })
    );
    app.get('*', (_req: Request, res: Response) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(distIndexPath);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`The D25B Times server running on http://0.0.0.0:${PORT}`);
    console.log(
      `[chat] ${searchIndex.docs.length} mục tra cứu cục bộ · AI: ${AI_DAILY_LIMIT_PER_IP_LABEL()}`
    );
  });
}

function AI_DAILY_LIMIT_PER_IP_LABEL() {
  return `${AI_DAILY_USER_LIMIT}/user/ngày, ${AI_DAILY_GLOBAL_LIMIT}/ngày toàn hệ thống · ${AI_MAX_OUTPUT_TOKENS} max output tokens`;
}

startServer();
