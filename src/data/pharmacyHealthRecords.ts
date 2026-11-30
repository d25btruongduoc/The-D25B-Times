import rawRecords from './pharmacyHealthRecords.json';

export interface PharmacyHealthRecord {
  tt: number;
  mssv: string;
  fullName: string;
  gender: 'Nam' | 'Nữ';
  classCode: string;
  recordCode: string;
  searchName: string;
}

export const PHARMACY_HEALTH_RECORDS_PDF =
  '/assets/aistudio/SO___HO___SO__KHA_M_SK_2026_TRD_58__eaad221a.pdf';

export function normalizeVietnameseText(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

type RawRecordTuple = [number, string, string, string, string, string];

export const PHARMACY_HEALTH_RECORDS: PharmacyHealthRecord[] = (
  rawRecords as RawRecordTuple[]
).map(([tt, mssv, fullName, gender, classCode, recordCode]) => ({
  tt,
  mssv,
  fullName,
  gender: gender === 'Nam' ? 'Nam' : 'Nữ',
  classCode,
  recordCode,
  searchName: normalizeVietnameseText(fullName),
}));

export const HEALTH_RECORD_CLASS_OPTIONS: string[] = [
  'ALL',
  'D25',
  'D26',
  'D24',
  'D23',
  'D22',
  'HD26',
  'HD25',
  'HD24',
  'CNDP26',
  'D21',
  'D20',
  'D19',
  'D18',
  'D17',
];

export function getClassCheckupScheduleSummary(classCode: string): string {
  switch (classCode) {
    case 'HD26':
      return 'Thứ 3, 01/12/2026 · 14g00 (UMC Care ≤ 30/11)';
    case 'HD25':
      return 'Thứ 4, 02/12/2026 · 9g00 (UMC Care ≤ 01/12)';
    case 'HD24':
      return 'Thứ 4, 02/12/2026 · 10g00 (UMC Care ≤ 01/12)';
    case 'CNDP26':
      return 'Thứ 4, 02/12/2026 · 10g00 (UMC Care ≤ 01/12)';
    case 'D26':
      return 'Thứ 5, 03/12/2026 · 7g30–13g00 tùy Tổ 1–40 (UMC Care ≤ 02/12)';
    case 'D25':
      return 'Thứ 5 03/12 (Tổ 1–25: 13g00–15g00) hoặc Thứ 6 04/12 (Tổ 26–40: 7g30–9g00)';
    case 'D24':
      return 'Thứ 6, 04/12/2026 · 9g00–14g00 tùy Tổ 1–42 (UMC Care ≤ 03/12)';
    case 'D23':
      return 'Thứ 6 04/12 (Tổ 1–15: 14g00–15g00) hoặc Thứ 7 05/12 (Tổ 16–41: 7g30–9g00)';
    case 'D22':
      return 'Thứ 7, 05/12/2026 · 10g00–15g00 tùy Tổ 1–41 (UMC Care ≤ 04/12)';
    default:
      return '01/12 – 05/12/2026 tại Lầu 1 - Khối C (217 Hồng Bàng)';
  }
}

export function searchPharmacyHealthRecords(
  query: string,
  classFilter: string = 'ALL',
  limit: number = 12
): {
  matches: PharmacyHealthRecord[];
  totalMatches: number;
} {
  const trimmed = query.trim();
  if (trimmed.length < 2) {
    return { matches: [], totalMatches: 0 };
  }

  const normalizedQuery = normalizeVietnameseText(trimmed);
  const rawLower = trimmed.toLowerCase();
  const isNumericQuery = /^\d+$/.test(trimmed);

  const scored: { record: PharmacyHealthRecord; score: number }[] = [];

  for (const record of PHARMACY_HEALTH_RECORDS) {
    if (classFilter !== 'ALL' && record.classCode !== classFilter) {
      continue;
    }

    let score = 0;

    if (record.mssv === trimmed) {
      score = 1000;
    } else if (record.mssv.startsWith(trimmed)) {
      score = 800;
    } else if (record.mssv.includes(trimmed)) {
      score = 600;
    } else if (record.recordCode.toLowerCase() === rawLower) {
      score = 950;
    } else if (
      rawLower.length >= 3 &&
      record.recordCode !== '#N/A' &&
      record.recordCode.toLowerCase().includes(rawLower)
    ) {
      score = 550;
    } else if (!isNumericQuery) {
      const fullNameLower = record.fullName.toLowerCase();
      if (fullNameLower === rawLower) {
        score = 900;
      } else if (record.searchName === normalizedQuery) {
        score = 850;
      } else if (record.searchName.endsWith(` ${normalizedQuery}`)) {
        score = 700;
      } else if (record.searchName.startsWith(normalizedQuery)) {
        score = 650;
      } else if (record.searchName.includes(normalizedQuery)) {
        score = 500;
      }
    }

    if (score > 0) {
      // Slight boost for D25 class on ties
      if (record.classCode === 'D25') {
        score += 5;
      }
      scored.push({ record, score });
    }
  }

  scored.sort((a, b) => b.score - a.score || a.record.tt - b.record.tt);

  return {
    matches: scored.slice(0, limit).map((item) => item.record),
    totalMatches: scored.length,
  };
}
