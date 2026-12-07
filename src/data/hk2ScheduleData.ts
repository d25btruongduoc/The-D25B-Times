import rawEvents from './hk2ScheduleEvents.json';

export type ScheduleCohortCode =
  | 'D26'
  | 'D25'
  | 'D24'
  | 'D23'
  | 'D22'
  | 'HD'
  | 'CNDP';

export type ScheduleClassCode =
  | 'D26A'
  | 'D26B'
  | 'D26C'
  | 'D26D'
  | 'D25A'
  | 'D25B'
  | 'D25C'
  | 'D25D'
  | 'D24A'
  | 'D24B'
  | 'D24C'
  | 'D24D'
  | 'D23A'
  | 'D23B'
  | 'D23C'
  | 'D23D'
  | 'D22'
  | 'HD24'
  | 'HD25'
  | 'HD26'
  | 'CNDP26';

export type ScheduleEventKind = 'theory' | 'practice' | 'exam' | 'makeup';

export interface ClassTrackMeta {
  code: ScheduleClassCode;
  cohort: ScheduleCohortCode;
  label: string;
  shortLabel: string;
  description: string;
}

export interface CohortMeta {
  code: ScheduleCohortCode;
  label: string;
  shortLabel: string;
  classes: ScheduleClassCode[];
}

export interface Hk2ScheduleEvent {
  date: string; // YYYY-MM-DD
  week: number;
  classCode: ScheduleClassCode;
  session: 'Sáng' | 'Chiều';
  subject: string;
  detail: string;
  kind: ScheduleEventKind;
}

export interface Hk2Holiday {
  date: string; // YYYY-MM-DD
  week: number;
  label: string;
}

export const SCHEDULE_COHORTS: CohortMeta[] = [
  {
    code: 'D26',
    label: 'Khóa D26 (Năm 1)',
    shortLabel: 'D26',
    classes: ['D26A', 'D26B', 'D26C', 'D26D'],
  },
  {
    code: 'D25',
    label: 'Khóa D25 (Năm 2)',
    shortLabel: 'D25',
    classes: ['D25A', 'D25B', 'D25C', 'D25D'],
  },
  {
    code: 'D24',
    label: 'Khóa D24 (Năm 3)',
    shortLabel: 'D24',
    classes: ['D24A', 'D24B', 'D24C', 'D24D'],
  },
  {
    code: 'D23',
    label: 'Khóa D23 (Năm 4)',
    shortLabel: 'D23',
    classes: ['D23A', 'D23B', 'D23C', 'D23D'],
  },
  {
    code: 'D22',
    label: 'Khóa D22 (Năm 5 · D5)',
    shortLabel: 'D22',
    classes: ['D22'],
  },
  {
    code: 'HD',
    label: 'Hóa dược (HD 24–26)',
    shortLabel: 'Hóa dược',
    classes: ['HD24', 'HD25', 'HD26'],
  },
  {
    code: 'CNDP',
    label: 'Công nghệ Dược phẩm 26',
    shortLabel: 'CNDP 26',
    classes: ['CNDP26'],
  },
];

export const SCHEDULE_CLASS_ORDER: ScheduleClassCode[] = [
  'D26A',
  'D26B',
  'D26C',
  'D26D',
  'D25A',
  'D25B',
  'D25C',
  'D25D',
  'D24A',
  'D24B',
  'D24C',
  'D24D',
  'D23A',
  'D23B',
  'D23C',
  'D23D',
  'D22',
  'HD24',
  'HD25',
  'HD26',
  'CNDP26',
];

export const SCHEDULE_CLASS_META: Record<ScheduleClassCode, ClassTrackMeta> = {
  D26A: {
    code: 'D26A',
    cohort: 'D26',
    label: 'Lớp D26A (D1A)',
    shortLabel: 'D26A',
    description: 'Khóa D26 — Lý thuyết, thực tập (TTTV, Vật lý, SH, DK1, DK2, Sinh lý) & lịch thi HK2',
  },
  D26B: {
    code: 'D26B',
    cohort: 'D26',
    label: 'Lớp D26B (D1B)',
    shortLabel: 'D26B',
    description: 'Khóa D26 — Lý thuyết, thực tập phân nhóm & lịch thi HK2',
  },
  D26C: {
    code: 'D26C',
    cohort: 'D26',
    label: 'Lớp D26C (D1C)',
    shortLabel: 'D26C',
    description: 'Khóa D26 — Lý thuyết, thực tập phân nhóm & lịch thi HK2',
  },
  D26D: {
    code: 'D26D',
    cohort: 'D26',
    label: 'Lớp D26D (D1D)',
    shortLabel: 'D26D',
    description: 'Khóa D26 — Lý thuyết, thực tập phân nhóm & lịch thi HK2',
  },
  D25A: {
    code: 'D25A',
    cohort: 'D25',
    label: 'Lớp D25A (D2A)',
    shortLabel: 'D25A',
    description: 'Khóa D25 — Thực tập TT KST & TT HPT2 (Nhóm 1–8), lý thuyết, lịch bù & lịch thi HK2',
  },
  D25B: {
    code: 'D25B',
    cohort: 'D25',
    label: 'Lớp D25B (D2B)',
    shortLabel: 'D25B',
    description: 'Khóa D25 — Ca Sáng: Thực tập KST & HPT2 (Nhóm 9–18) · Ca Chiều: Lý thuyết & Lịch thi',
  },
  D25C: {
    code: 'D25C',
    cohort: 'D25',
    label: 'Lớp D25C (D2C)',
    shortLabel: 'D25C',
    description: 'Khóa D25 — Ca Sáng: Lý thuyết · Ca Chiều: Thực tập KST & HPT2 (Nhóm 19–26) & Lịch thi',
  },
  D25D: {
    code: 'D25D',
    cohort: 'D25',
    label: 'Lớp D25D (D2D)',
    shortLabel: 'D25D',
    description: 'Khóa D25 — Lý thuyết, thực tập KST & HPT2, nhóm T.ANH & lịch thi HK2',
  },
  D24A: {
    code: 'D24A',
    cohort: 'D24',
    label: 'Lớp D24A (D3A)',
    shortLabel: 'D24A',
    description: 'Khóa D24 — Hóa dược 2, Bào chế 2, Dược lý 2, Bệnh học, Dược liệu 2 & thực tập HK2',
  },
  D24B: {
    code: 'D24B',
    cohort: 'D24',
    label: 'Lớp D24B (D3B)',
    shortLabel: 'D24B',
    description: 'Khóa D24 — Lý thuyết, thực tập phân nhóm (DLy, BC2, HD2, DL2) & lịch thi HK2',
  },
  D24C: {
    code: 'D24C',
    cohort: 'D24',
    label: 'Lớp D24C (D3C)',
    shortLabel: 'D24C',
    description: 'Khóa D24 — Lý thuyết, thực tập phân nhóm (DLy, BC2, HD2, DL2) & lịch thi HK2',
  },
  D24D: {
    code: 'D24D',
    cohort: 'D24',
    label: 'Lớp D24D (D3D)',
    shortLabel: 'D24D',
    description: 'Khóa D24 — Lý thuyết, thực tập phân nhóm, nhóm T.ANH & lịch thi HK2',
  },
  D23A: {
    code: 'D23A',
    cohort: 'D23',
    label: 'Lớp D23A (D4A)',
    shortLabel: 'D23A',
    description: 'Khóa D23 — Dược lâm sàng 2, Kinh tế dược, Dược cổ truyền, Kiểm nghiệm, CNTTD & thực tập HK2',
  },
  D23B: {
    code: 'D23B',
    cohort: 'D23',
    label: 'Lớp D23B (D4B)',
    shortLabel: 'D23B',
    description: 'Khóa D23 — Lý thuyết, thực tập phân nhóm, GDLN1, CNTTD & lịch thi HK2',
  },
  D23C: {
    code: 'D23C',
    cohort: 'D23',
    label: 'Lớp D23C (D4C)',
    shortLabel: 'D23C',
    description: 'Khóa D23 — Lý thuyết, thực tập phân nhóm, GDLN1, CNTTD & lịch thi HK2',
  },
  D23D: {
    code: 'D23D',
    cohort: 'D23',
    label: 'Lớp D23D (D4D)',
    shortLabel: 'D23D',
    description: 'Khóa D23 — Lý thuyết, thực tập phân nhóm, GDLN1, CNTTD & lịch thi HK2',
  },
  D22: {
    code: 'D22',
    cohort: 'D22',
    label: 'Khóa D22 (D5)',
    shortLabel: 'D22 (D5)',
    description: 'Khóa D22 — Các học phần định hướng, Cập nhật kiến thức CN, IPE2, TTSXDP & lịch thi HK2',
  },
  HD24: {
    code: 'HD24',
    cohort: 'HD',
    label: 'Hóa dược 24 (HD 24)',
    shortLabel: 'HD 24',
    description: 'Ngành Hóa dược khóa 2024 — Lý thuyết chuyên ngành & lịch thi HK2',
  },
  HD25: {
    code: 'HD25',
    cohort: 'HD',
    label: 'Hóa dược 25 (HD 25)',
    shortLabel: 'HD 25',
    description: 'Ngành Hóa dược khóa 2025 — Lý thuyết, thực tập HD1/HS/HHCHCTN & lịch thi HK2',
  },
  HD26: {
    code: 'HD26',
    cohort: 'HD',
    label: 'Hóa dược 26 (HD 26)',
    shortLabel: 'HD 26',
    description: 'Ngành Hóa dược khóa 2026 — Lý thuyết, thực tập KTPTNH/SHPT/HLY/HHC/Vi sinh/HPT1 & lịch thi',
  },
  CNDP26: {
    code: 'CNDP26',
    cohort: 'CNDP',
    label: 'Công nghệ Dược phẩm 26',
    shortLabel: 'CNDP 26',
    description: 'Ngành Công nghệ Dược phẩm khóa 2026 — Lý thuyết, thực tập & lịch thi HK2',
  },
};

export function isValidScheduleClassCode(value: string | null | undefined): value is ScheduleClassCode {
  return Boolean(value && value in SCHEDULE_CLASS_META);
}

export function getCohortForClass(code: ScheduleClassCode): ScheduleCohortCode {
  return SCHEDULE_CLASS_META[code].cohort;
}

export const HK2_HOLIDAYS: Hk2Holiday[] = [
  {
    date: '2026-11-24',
    week: 2,
    label: 'Ngày Văn hóa Việt Nam (Nghỉ học)',
  },
  {
    date: '2027-01-01',
    week: 7,
    label: 'Tết Dương lịch 2027 (Nghỉ lễ)',
  },
  { date: '2027-01-25', week: 11, label: 'Nghỉ Tết Nguyên Đán 2027' },
  { date: '2027-01-26', week: 11, label: 'Nghỉ Tết Nguyên Đán 2027' },
  { date: '2027-01-27', week: 11, label: 'Nghỉ Tết Nguyên Đán 2027' },
  { date: '2027-01-28', week: 11, label: 'Nghỉ Tết Nguyên Đán 2027' },
  { date: '2027-01-29', week: 11, label: 'Nghỉ Tết Nguyên Đán 2027' },
  { date: '2027-01-30', week: 11, label: 'Nghỉ Tết Nguyên Đán 2027' },
  { date: '2027-01-31', week: 11, label: 'Nghỉ Tết Nguyên Đán 2027' },
  { date: '2027-02-01', week: 12, label: 'Nghỉ Tết Nguyên Đán 2027' },
  { date: '2027-02-02', week: 12, label: 'Nghỉ Tết Nguyên Đán 2027' },
  { date: '2027-02-03', week: 12, label: 'Nghỉ Tết Nguyên Đán 2027' },
  { date: '2027-02-04', week: 12, label: 'Nghỉ Tết Nguyên Đán 2027' },
  { date: '2027-02-05', week: 12, label: 'Nghỉ Tết Nguyên Đán 2027' },
  { date: '2027-02-06', week: 12, label: 'Nghỉ Tết Nguyên Đán 2027' },
  { date: '2027-02-07', week: 12, label: 'Nghỉ Tết Nguyên Đán 2027' },
  { date: '2027-02-08', week: 13, label: 'Nghỉ Tết Nguyên Đán 2027' },
  { date: '2027-02-09', week: 13, label: 'Nghỉ Tết Nguyên Đán 2027' },
  { date: '2027-02-10', week: 13, label: 'Nghỉ Tết Nguyên Đán 2027' },
  { date: '2027-02-11', week: 13, label: 'Nghỉ Tết Nguyên Đán 2027' },
  { date: '2027-02-12', week: 13, label: 'Nghỉ Tết Nguyên Đán 2027' },
  { date: '2027-02-13', week: 13, label: 'Nghỉ Tết Nguyên Đán 2027' },
  { date: '2027-02-14', week: 13, label: 'Nghỉ Tết Nguyên Đán 2027' },
];

export const HK2_SCHEDULE_EVENTS: Hk2ScheduleEvent[] =
  rawEvents as Hk2ScheduleEvent[];
