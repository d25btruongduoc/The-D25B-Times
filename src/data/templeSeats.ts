export interface TempleSeat {
  id: string;
  label: string;
  row: number;
  side: 'left' | 'right';
  x: number;
  y: number;
}

/**
 * 20 perspective-arranged prayer cushion spots inside An Lac Tu (1080 x 1480 stage).
 * Carefully placed on open wooden floor:
 * - Avoids center red carpet corridor [465..615] and incense censer [540, 940..1040]
 * - Avoids all left/right red-gold pillars along perspective receding lines:
 *   Row 1 (y=958): pillars at x≈150 / x≈930 -> safe x in [235..430] & [650..845]
 *   Row 2 (y=1042): pillars at x≈105 / x≈975 -> safe x in [205..428] & [652..875]
 *   Row 3 (y=1142): pillars at x≈75 / x≈1005 -> safe x in [180..418] & [662..900]
 *   Row 4 (y=1252): foreground outer pillars x≈45 / x≈1035 -> safe x in [172..415] & [665..908]
 */
export const TEMPLE_SEATS: TempleSeat[] = [
  // Row 1 (gần hương án)
  { id: 'L1-3', label: 'Đệm Hàng 1 · Trái ngoài', row: 1, side: 'left', x: 256, y: 958 },
  { id: 'L1-2', label: 'Đệm Hàng 1 · Trái giữa', row: 1, side: 'left', x: 342, y: 958 },
  { id: 'L1-1', label: 'Đệm Hàng 1 · Trái trong', row: 1, side: 'left', x: 426, y: 958 },
  { id: 'R1-1', label: 'Đệm Hàng 1 · Phải trong', row: 1, side: 'right', x: 654, y: 958 },
  { id: 'R1-2', label: 'Đệm Hàng 1 · Phải giữa', row: 1, side: 'right', x: 738, y: 958 },
  { id: 'R1-3', label: 'Đệm Hàng 1 · Phải ngoài', row: 1, side: 'right', x: 824, y: 958 },

  // Row 2 (staggered diagonally relative to Row 1 & Row 3)
  { id: 'L2-3', label: 'Đệm Hàng 2 · Trái ngoài', row: 2, side: 'left', x: 212, y: 1042 },
  { id: 'L2-2', label: 'Đệm Hàng 2 · Trái giữa', row: 2, side: 'left', x: 310, y: 1042 },
  { id: 'L2-1', label: 'Đệm Hàng 2 · Trái trong', row: 2, side: 'left', x: 406, y: 1042 },
  { id: 'R2-1', label: 'Đệm Hàng 2 · Phải trong', row: 2, side: 'right', x: 674, y: 1042 },
  { id: 'R2-2', label: 'Đệm Hàng 2 · Phải giữa', row: 2, side: 'right', x: 770, y: 1042 },
  { id: 'R2-3', label: 'Đệm Hàng 2 · Phải ngoài', row: 2, side: 'right', x: 868, y: 1042 },

  // Row 3 (staggered inward relative to Row 4)
  { id: 'L3-2', label: 'Đệm Hàng 3 · Trái ngoài', row: 3, side: 'left', x: 244, y: 1142 },
  { id: 'L3-1', label: 'Đệm Hàng 3 · Trái trong', row: 3, side: 'left', x: 400, y: 1142 },
  { id: 'R3-1', label: 'Đệm Hàng 3 · Phải trong', row: 3, side: 'right', x: 680, y: 1142 },
  { id: 'R3-2', label: 'Đệm Hàng 3 · Phải ngoài', row: 3, side: 'right', x: 836, y: 1142 },

  // Row 4 (hàng ngoài cùng, sát người xem nhất)
  { id: 'L4-2', label: 'Đệm Hàng 4 · Trái ngoài', row: 4, side: 'left', x: 192, y: 1252 },
  { id: 'L4-1', label: 'Đệm Hàng 4 · Trái trong', row: 4, side: 'left', x: 350, y: 1252 },
  { id: 'R4-1', label: 'Đệm Hàng 4 · Phải trong', row: 4, side: 'right', x: 730, y: 1252 },
  { id: 'R4-2', label: 'Đệm Hàng 4 · Phải ngoài', row: 4, side: 'right', x: 888, y: 1252 },
];

export const TEMPLE_SEAT_IDS = TEMPLE_SEATS.map((s) => s.id);
export const DEFAULT_HOME_SEAT_ID = 'L3-1';
export const TEMPLE_SERVER_CAPACITY = TEMPLE_SEATS.length;

export interface TempleServerInfo {
  id: string;
  shortLabel: string;
  name: string;
  subtitle: string;
  isBackup: boolean;
}

export const TEMPLE_SERVERS: TempleServerInfo[] = [
  {
    id: 'sv-1',
    shortLabel: 'Kênh 1',
    name: 'Kênh 1 · Chính Điện',
    subtitle: 'Server chính',
    isBackup: false,
  },
  {
    id: 'sv-2',
    shortLabel: 'Kênh 2',
    name: 'Kênh 2 · Tĩnh Viện',
    subtitle: 'Server dự phòng 1',
    isBackup: true,
  },
  {
    id: 'sv-3',
    shortLabel: 'Kênh 3',
    name: 'Kênh 3 · Thiền Đường',
    subtitle: 'Server dự phòng 2',
    isBackup: true,
  },
  {
    id: 'sv-4',
    shortLabel: 'Kênh 4',
    name: 'Kênh 4 · Pháp Bảo',
    subtitle: 'Server dự phòng 3',
    isBackup: true,
  },
  {
    id: 'sv-5',
    shortLabel: 'Kênh 5',
    name: 'Kênh 5 · Liên Hoa',
    subtitle: 'Server dự phòng 4',
    isBackup: true,
  },
];

export const TEMPLE_SERVER_IDS = TEMPLE_SERVERS.map((s) => s.id);
export const DEFAULT_TEMPLE_SERVER_ID = 'sv-1';

