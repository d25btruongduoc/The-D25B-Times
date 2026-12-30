import { resolveAssetUrl } from '../utils/previewUtils';
import type { ChibiHairStyle, ChibiHaloTier, ChibiRobeVariant } from '../components/TempleChibiCharacter';
export {
  DEFAULT_HOME_SEAT_ID,
  DEFAULT_TEMPLE_SERVER_ID,
  TEMPLE_SEATS,
  TEMPLE_SERVERS,
  TEMPLE_SERVER_CAPACITY,
  type TempleSeat,
  type TempleServerInfo,
} from './templeSeats';

export const TEMPLE_STAGE_WIDTH = 1080;
export const TEMPLE_STAGE_HEIGHT = 1480;

export const TEMPLE_ASSETS = {
  bg: resolveAssetUrl('/assets/aistudio/bg-key_6f2bfc0b.jpg'),
  avatarText: resolveAssetUrl('/assets/aistudio/avatar-text_0ee64591.png'),
  avatar: resolveAssetUrl('/assets/aistudio/avatar_c8d901c3.png'),
  vcbQr: resolveAssetUrl('/assets/aistudio/vcb_c92b0ca5.jpg'),
  fx: {
    incense: resolveAssetUrl('/assets/aistudio/fx_incense_af9f4bfa.png'),
    bell: resolveAssetUrl('/assets/aistudio/fx_bell_e62efd95.png'),
    lotus: resolveAssetUrl('/assets/aistudio/fx_lotus_dd41ed49.png'),
    mo: resolveAssetUrl('/assets/aistudio/fx_mo_5d59f9e7.png'),
    petal: resolveAssetUrl('/assets/aistudio/fx_petal_d6ff96d7.png'),
    fxHalo: resolveAssetUrl('/assets/aistudio/fx_halo_83e7fcad.png'),
    halo: resolveAssetUrl('/assets/aistudio/halo_96d89641.png'),
    rays: resolveAssetUrl('/assets/aistudio/rays_23c41054.png'),
    sparkle: resolveAssetUrl('/assets/aistudio/sparkle_e59a0e23.png'),
  },
  sfx: {
    chuong: resolveAssetUrl('/assets/aistudio/chuong_e566e874.mp3'),
    chuongLon: resolveAssetUrl('/assets/aistudio/chuong-lon_953a3631.mp3'),
    mo: resolveAssetUrl('/assets/aistudio/mo_872e04f0.mp3'),
    sen: resolveAssetUrl('/assets/aistudio/sen_fbb19074.mp3'),
  },
  music: [
    {
      id: 'music1',
      label: 'Thiền trà tịnh tâm',
      src: resolveAssetUrl('/assets/aistudio/music1_e8d18cf3.mp3'),
    },
    {
      id: 'music2',
      label: 'Chuông chiều an lạc',
      src: resolveAssetUrl('/assets/aistudio/music2_8315fa97.mp3'),
    },
  ],
} as const;

export const MERIT_BANK_INFO = {
  bankName: 'Vietcombank',
  accountName: 'NGUYEN MINH HUY',
  accountNumber: '1057933059',
  qrSrc: TEMPLE_ASSETS.vcbQr,
} as const;

export interface MaiBranchSlot {
  leftPct: number;
  topPct: number;
  cordHeightPx: number;
  swayDelayMs: number;
  tiltDeg: number;
}

export const MAI_TREE_BRANCH_SLOTS: MaiBranchSlot[] = [
  { leftPct: 30, topPct: 24, cordHeightPx: 18, swayDelayMs: 0, tiltDeg: -3 },
  { leftPct: 68, topPct: 25, cordHeightPx: 20, swayDelayMs: 350, tiltDeg: 3 },
  { leftPct: 20, topPct: 38, cordHeightPx: 16, swayDelayMs: 700, tiltDeg: -4 },
  { leftPct: 78, topPct: 38, cordHeightPx: 18, swayDelayMs: 200, tiltDeg: 4 },
  { leftPct: 49, topPct: 20, cordHeightPx: 18, swayDelayMs: 550, tiltDeg: -2 },
  { leftPct: 14, topPct: 49, cordHeightPx: 16, swayDelayMs: 900, tiltDeg: -3 },
  { leftPct: 86, topPct: 48, cordHeightPx: 16, swayDelayMs: 420, tiltDeg: 3 },
  { leftPct: 37, topPct: 39, cordHeightPx: 15, swayDelayMs: 120, tiltDeg: 2 },
  { leftPct: 62, topPct: 37, cordHeightPx: 17, swayDelayMs: 640, tiltDeg: -2 },
  { leftPct: 26, topPct: 54, cordHeightPx: 15, swayDelayMs: 480, tiltDeg: -3 },
  { leftPct: 73, topPct: 53, cordHeightPx: 17, swayDelayMs: 810, tiltDeg: 3 },
  { leftPct: 41, topPct: 15, cordHeightPx: 15, swayDelayMs: 260, tiltDeg: 2 },
  { leftPct: 58, topPct: 16, cordHeightPx: 16, swayDelayMs: 590, tiltDeg: -3 },
  { leftPct: 66, topPct: 31, cordHeightPx: 16, swayDelayMs: 150, tiltDeg: 2 },
  { leftPct: 33, topPct: 32, cordHeightPx: 17, swayDelayMs: 720, tiltDeg: -2 },
  { leftPct: 51, topPct: 48, cordHeightPx: 15, swayDelayMs: 310, tiltDeg: 2 },
];

export const TEMPLE_POINTS = {
  focus: { x: 540, y: 420 },
  altar: { x: 540, y: 745 },
  censerMouth: { x: 540, y: 940 },
  offer: { x: 540, y: 1066 },
  bow: { x: 540, y: 1134 },
  home: { x: 375, y: 1142 },
} as const;

export const ALTAR_GLOWS = [
  { x: 407, y: 732, r: 22 },
  { x: 433, y: 732, r: 22 },
  { x: 646, y: 732, r: 22 },
  { x: 670, y: 732, r: 22 },
] as const;

export interface TempleRankDefinition {
  id:
    | 'khach_vang_lai'
    | 'so_co'
    | 'cu_si'
    | 'ho_phap'
    | 'truong_ban'
    | 'sa_di'
    | 'dai_duc'
    | 'thuong_toa'
    | 'hoa_thuong';
  level: number;
  label: string;
  rangeLabel: string;
  minScore: number;
  maxScore: number | null;
  requiresLogin: boolean;
  robe: ChibiRobeVariant;
  haloTier: ChibiHaloTier;
  nameTheme:
    | 'default'
    | 'green'
    | 'navy'
    | 'brightYellow'
    | 'rainbow';
  description: string;
  robeNote: string;
}

export const TEMPLE_RANKS: TempleRankDefinition[] = [
  {
    id: 'khach_vang_lai',
    level: 1,
    label: 'Khách Vãng Lai',
    rangeLabel: '0 – 80',
    minScore: 0,
    maxScore: 80,
    requiresLogin: false,
    robe: 'khachVangLai',
    haloTier: 'none',
    nameTheme: 'default',
    description: 'Mới ghé thăm cửa thiền An Lạc Tự',
    robeNote: 'Thường phục trang nhã (trắng xám nhẹ)',
  },
  {
    id: 'so_co',
    level: 2,
    label: 'Sơ Cơ Hành Giả',
    rangeLabel: '81 – 200',
    minScore: 81,
    maxScore: 200,
    requiresLogin: false,
    robe: 'soCo',
    haloTier: 'none',
    nameTheme: 'default',
    description: 'Bắt đầu tập hành lễ, nuôi dưỡng tâm an',
    robeNote: 'Áo tràng xám tro sơ cơ giản dị',
  },
  {
    id: 'cu_si',
    level: 3,
    label: 'Cư Sĩ Tinh Tấn',
    rangeLabel: '201 – 450',
    minScore: 201,
    maxScore: 450,
    requiresLogin: false,
    robe: 'cuSi',
    haloTier: 'none',
    nameTheme: 'default',
    description: 'Siêng năng lễ Phật, giữ tâm thiện lành',
    robeNote: 'Áo tràng lam truyền thống & tràng hạt',
  },
  {
    id: 'ho_phap',
    level: 4,
    label: 'Hộ Pháp Đạo Tràng',
    rangeLabel: '451 – 680',
    minScore: 451,
    maxScore: 680,
    requiresLogin: false,
    robe: 'hoPhap',
    haloTier: 'none',
    nameTheme: 'default',
    description: 'Tinh tấn hộ trì đạo tràng D25B trang nghiêm',
    robeNote: 'Áo lam chàm thẫm viền vàng hộ pháp',
  },
  {
    id: 'truong_ban',
    level: 5,
    label: 'Trưởng Ban Hộ Tự',
    rangeLabel: '681 – 1.000',
    minScore: 681,
    maxScore: 1000,
    requiresLogin: false,
    robe: 'truongBan',
    haloTier: 'none',
    nameTheme: 'default',
    description: 'Gương mẫu dẫn dắt phật tử nơi cửa chùa',
    robeNote: 'Áo nâu sồng cổ điển viền gấm vàng',
  },
  {
    id: 'sa_di',
    level: 6,
    label: 'Sa-di',
    rangeLabel: '1.001 – 1.500',
    minScore: 1001,
    maxScore: 1500,
    requiresLogin: true,
    robe: 'saDi',
    haloTier: 'none',
    nameTheme: 'green',
    description: 'Xuất gia sơ cấp (Yêu cầu đăng nhập thành viên D25B Times)',
    robeNote: 'Y hậu vàng đất nâu trang nghiêm · Tên xanh lá',
  },
  {
    id: 'dai_duc',
    level: 7,
    label: 'Đại Đức',
    rangeLabel: '1.501 – 2.300',
    minScore: 1501,
    maxScore: 2300,
    requiresLogin: true,
    robe: 'daiDuc',
    haloTier: 'small',
    nameTheme: 'navy',
    description: 'Thầy hướng đạo đức hạnh (Đăng nhập D25B Times)',
    robeNote: 'Áo vàng nghệ & hậu nâu đỏ · Tên xanh navy · Hào quang nhỏ',
  },
  {
    id: 'thuong_toa',
    level: 8,
    label: 'Thượng Toạ',
    rangeLabel: '2.301 – 5.000',
    minScore: 2301,
    maxScore: 4999,
    requiresLogin: true,
    robe: 'thuongToa',
    haloTier: 'medium',
    nameTheme: 'brightYellow',
    description: 'Bậc tôn túc uy nghi (Đăng nhập D25B Times)',
    robeNote: 'Cà-sa đỏ thẫm viền vàng kim · Tên vàng sáng · Hào quang vừa',
  },
  {
    id: 'hoa_thuong',
    level: 9,
    label: 'Hoà Thượng',
    rangeLabel: '5.000+',
    minScore: 5000,
    maxScore: null,
    requiresLogin: true,
    robe: 'hoaThuong',
    haloTier: 'rainbowLarge',
    nameTheme: 'rainbow',
    description: 'Bậc cao tăng viên mãn công đức (Đăng nhập D25B Times)',
    robeNote: 'Y Bá Nạp đỏ hoàng kim · Tên cầu vồng · Hào quang lớn đa sắc',
  },
];

export function getTempleRank(meritPoints: number, isSignedIn = false): TempleRankDefinition {
  let matched = TEMPLE_RANKS[0];
  for (const tier of TEMPLE_RANKS) {
    if (meritPoints >= tier.minScore) {
      if (tier.requiresLogin && !isSignedIn) {
        continue;
      }
      matched = tier;
    }
  }
  return matched;
}

export function getRawMeritRank(meritPoints: number): TempleRankDefinition {
  let matched = TEMPLE_RANKS[0];
  for (const tier of TEMPLE_RANKS) {
    if (meritPoints >= tier.minScore) {
      matched = tier;
    }
  }
  return matched;
}

export function getNextTempleRank(
  meritPoints: number,
  isSignedIn = false
): TempleRankDefinition | null {
  const current = getTempleRank(meritPoints, isSignedIn);
  const idx = TEMPLE_RANKS.findIndex((r) => r.id === current.id);
  if (idx < 0 || idx >= TEMPLE_RANKS.length - 1) return null;
  return TEMPLE_RANKS[idx + 1];
}

export interface RankAuraTheme {
  primary: string;
  secondary: string;
  ring: string;
  labelText: string;
  isRainbow?: boolean;
}

const RANK_AURA_BY_ROBE: Record<string, RankAuraTheme> = {
  khachVangLai: {
    primary: '#E2E8F0',
    secondary: '#94A3B8',
    ring: 'rgba(226, 232, 240, 0.85)',
    labelText: '#F8FAFC',
  },
  soCo: {
    primary: '#93C5FD',
    secondary: '#CBD5E1',
    ring: 'rgba(147, 197, 253, 0.9)',
    labelText: '#DBEAFE',
  },
  cuSi: {
    primary: '#38BDF8',
    secondary: '#60A5FA',
    ring: 'rgba(56, 189, 248, 0.92)',
    labelText: '#BAE6FD',
  },
  hoPhap: {
    primary: '#3B82F6',
    secondary: '#FBBF24',
    ring: 'rgba(96, 165, 250, 0.92)',
    labelText: '#93C5FD',
  },
  truongBan: {
    primary: '#F59E0B',
    secondary: '#B45309',
    ring: 'rgba(245, 158, 11, 0.92)',
    labelText: '#FDE68A',
  },
  saDi: {
    primary: '#4ADE80',
    secondary: '#22C55E',
    ring: 'rgba(74, 222, 128, 0.94)',
    labelText: '#86EFAC',
  },
  daiDuc: {
    primary: '#60A5FA',
    secondary: '#1D4ED8',
    ring: 'rgba(59, 130, 246, 0.94)',
    labelText: '#BFDBFE',
  },
  thuongToa: {
    primary: '#FDE047',
    secondary: '#F59E0B',
    ring: 'rgba(253, 224, 71, 0.96)',
    labelText: '#FEF08A',
  },
  hoaThuong: {
    primary: '#F472B6',
    secondary: '#38BDF8',
    ring: 'rgba(244, 114, 182, 0.96)',
    labelText: '#FBCFE8',
    isRainbow: true,
  },
};

export function getRankAuraTheme(robe?: string): RankAuraTheme {
  return (robe && RANK_AURA_BY_ROBE[robe]) || RANK_AURA_BY_ROBE.khachVangLai;
}

export function getRankByRobe(robe?: string): TempleRankDefinition | null {
  if (!robe) return null;
  return TEMPLE_RANKS.find((r) => r.robe === robe) || null;
}

// Legacy alias kept for compatibility
export const TEMPLE_TITLES = TEMPLE_RANKS;
export function getTempleTitle(meritPoints: number, isSignedIn = false) {
  return getTempleRank(meritPoints, isSignedIn);
}

export interface AmbientCompanion {
  id: string;
  x: number;
  y: number;
  scale: number;
  robe: ChibiRobeVariant;
  hair: ChibiHairStyle;
  label: string;
  haloTier: ChibiHaloTier;
  nameTheme: TempleRankDefinition['nameTheme'];
}

export const AMBIENT_COMPANIONS: AmbientCompanion[] = [
  { id: 'comp-monk', x: 462, y: 864, scale: 0.92, robe: 'hoaThuong', hair: 'monk', label: 'Hoà Thượng Thích Tâm An', haloTier: 'rainbowLarge', nameTheme: 'rainbow' },
  { id: 'comp-nun', x: 618, y: 864, scale: 0.92, robe: 'thuongToa', hair: 'monk', label: 'Thượng Toạ Thích Diệu Hạnh', haloTier: 'medium', nameTheme: 'brightYellow' },
  { id: 'comp-man', x: 304, y: 906, scale: 0.95, robe: 'daiDuc', hair: 'monk', label: 'Đại Đức Thiện Quang', haloTier: 'small', nameTheme: 'navy' },
  { id: 'comp-granny', x: 414, y: 906, scale: 0.95, robe: 'cuSi', hair: 'bun', label: 'Cư sĩ Diệu Liên', haloTier: 'none', nameTheme: 'default' },
  { id: 'comp-woman', x: 666, y: 906, scale: 0.95, robe: 'saDi', hair: 'bob', label: 'Sa-di Minh Tâm', haloTier: 'none', nameTheme: 'green' },
  { id: 'comp-child', x: 774, y: 906, scale: 0.88, robe: 'hoPhap', hair: 'bun', label: 'Hộ Pháp D25B', haloTier: 'none', nameTheme: 'default' },
];

export const TEMPLE_CHANTS = [
  'Nam mô Bổn Sư Thích Ca Mâu Ni Phật. Nguyện đem công đức này, hướng về khắp tất cả, đệ tử và chúng sanh, đều trọn thành Phật đạo.',
  'Nam mô A Di Đà Phật. Nguyện sanh Tây Phương Tịnh Độ trung, cửu phẩm liên hoa vi phụ mẫu.',
  'Nam mô Đại Bi Quán Thế Âm Bồ Tát. Nguyện cho tất cả chúng sanh thân tâm an lạc, tai qua nạn khỏi.',
  'Quán Tự Tại Bồ Tát hành thâm Bát Nhã Ba La Mật Đa thời, chiếu kiến ngũ uẩn giai không, độ nhất thiết khổ ách.',
] as const;

export const WISH_PRESETS = [
  'Cầu thi cử hanh thông, GPA vững vàng & kiến thức vững chắc',
  'Cầu gia đạo bình an, cha mẹ mạnh khỏe sống lâu',
  'Cầu thân tâm an lạc, phiền não tiêu trừ, vạn sự cát tường',
  'Cầu tập thể lớp D25B đoàn kết, học tốt & bình an năm mới',
  'Cầu công việc học hành suôn sẻ, gặp nhiều quý nhân phù trợ',
] as const;

export type TempleCombatSkillId = 'splash' | 'chant' | 'reconcile';

export interface TempleCombatSkillDefinition {
  id: TempleCombatSkillId;
  name: string;
  cost: number;
  requiresTarget: boolean;
  durationMs: number;
  shortHint: string;
  badgeText: string;
}

export const TEMPLE_SPLASH_PENALTY = 5;
export const TEMPLE_CHANT_PENALTY = 10;
export const TEMPLE_RECONCILE_SHIELD_VALUE = 5;
export const TEMPLE_RECONCILE_SHIELD_MS = 10_000;

export const TEMPLE_COMBAT_SKILLS: TempleCombatSkillDefinition[] = [
  {
    id: 'splash',
    name: 'Tạt nước',
    cost: 20,
    requiresTarget: true,
    durationMs: 12_000,
    shortHint:
      'Đứng dậy cầm xô nước bước tới trước mặt người bị chọn, tạt thẳng lên đầu làm ướt 12 giây và trừ 5 Công Đức của người đó.',
    badgeText: '-20 CĐ · Mục tiêu -5 CĐ',
  },
  {
    id: 'chant',
    name: 'Niệm chú',
    cost: 30,
    requiresTarget: true,
    durationMs: 10_000,
    shortHint:
      'Đứng dậy niệm đoạn chú tiếng Phạn hiện trên đầu, khiến người bị chọn choáng 10 giây và mất 10 Công Đức.',
    badgeText: '-30 CĐ · Choáng 10s · -10 CĐ',
  },
  {
    id: 'reconcile',
    name: 'Hoà Giải',
    cost: 50,
    requiresTarget: false,
    durationMs: 30_000,
    shortHint:
      'Trong 30 giây, toàn bộ người trong server (trừ bạn) không thể dùng kĩ năng hay nghi lễ. Khi kết thúc, bạn nhận giáp bảo hộ 5 Công Đức trong 10 giây.',
    badgeText: '-50 CĐ · Khoá 30s · Giáp 5 CĐ (10s)',
  },
];

export const TEMPLE_SANSKRIT_CHANTS: string[] = [
  'ॐ मणिपद्मे हूँ · तद्यथा ॐ गते गते पारगते पारसंगते बोधि स्वाहा',
  'नमो रत्नत्रयाय · ॐ आः वज्र गुरु पद्म सिद्धि हूँ',
  'ॐ मुनि मुनि महामुनि शाक्यमुनये स्वाहा · फट्',
];


export interface TempleWishRecord {
  id: string;
  author: string;
  wish: string;
  createdAt: string;
  ritual: 'cau' | 'lay' | 'huong' | 'sen' | 'daile';
}

export interface TempleProgressState {
  bows: number;
  incense: number;
  lotuses: number;
  grandCeremonies: number;
  lanterns: number;
  donations: number;
  meritPoints: number;
  dharmaName: string;
  recentWishes: TempleWishRecord[];
}

export const TEMPLE_STORAGE_KEY = 'd25b_temple_state_v1';

export const DEFAULT_TEMPLE_STATE: TempleProgressState = {
  bows: 0,
  incense: 0,
  lotuses: 0,
  grandCeremonies: 0,
  lanterns: 0,
  donations: 0,
  meritPoints: 0,
  dharmaName: '',
  recentWishes: [
    {
      id: 'seed-1',
      author: 'Tập thể lớp D25B',
      wish: 'Nguyện cầu một học kỳ thật nhiều sức khỏe, chăm chỉ và đạt kết quả xuất sắc.',
      createdAt: '2026-12-29T08:00:00.000Z',
      ritual: 'cau',
    },
  ],
};

export function loadTempleState(): TempleProgressState {
  try {
    const raw = localStorage.getItem(TEMPLE_STORAGE_KEY);
    if (!raw) return DEFAULT_TEMPLE_STATE;
    const parsed = JSON.parse(raw) as Partial<TempleProgressState>;
    return {
      bows: Number(parsed.bows) || 0,
      incense: Number(parsed.incense) || 0,
      lotuses: Number(parsed.lotuses) || 0,
      grandCeremonies: Number(parsed.grandCeremonies) || 0,
      lanterns: Number(parsed.lanterns) || 0,
      donations: Number(parsed.donations) || 0,
      meritPoints: Number(parsed.meritPoints) || 0,
      dharmaName: typeof parsed.dharmaName === 'string' ? parsed.dharmaName : '',
      recentWishes:
        Array.isArray(parsed.recentWishes) && parsed.recentWishes.length > 0
          ? parsed.recentWishes.slice(0, 15)
          : DEFAULT_TEMPLE_STATE.recentWishes,
    };
  } catch {
    return DEFAULT_TEMPLE_STATE;
  }
}

export function saveTempleState(state: TempleProgressState): void {
  try {
    localStorage.setItem(TEMPLE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues
  }
}
