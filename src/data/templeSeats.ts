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
  { id: 'L1-3', label: 'Đệm Hàng 1 · Trái ngoài', row: 1, side: 'left', x: 248, y: 958 },
  { id: 'L1-2', label: 'Đệm Hàng 1 · Trái giữa', row: 1, side: 'left', x: 338, y: 958 },
  { id: 'L1-1', label: 'Đệm Hàng 1 · Trái trong', row: 1, side: 'left', x: 424, y: 958 },
  { id: 'R1-1', label: 'Đệm Hàng 1 · Phải trong', row: 1, side: 'right', x: 656, y: 958 },
  { id: 'R1-2', label: 'Đệm Hàng 1 · Phải giữa', row: 1, side: 'right', x: 742, y: 958 },
  { id: 'R1-3', label: 'Đệm Hàng 1 · Phải ngoài', row: 1, side: 'right', x: 832, y: 958 },

  // Row 2
  { id: 'L2-3', label: 'Đệm Hàng 2 · Trái ngoài', row: 2, side: 'left', x: 214, y: 1042 },
  { id: 'L2-2', label: 'Đệm Hàng 2 · Trái giữa', row: 2, side: 'left', x: 320, y: 1042 },
  { id: 'L2-1', label: 'Đệm Hàng 2 · Trái trong', row: 2, side: 'left', x: 422, y: 1042 },
  { id: 'R2-1', label: 'Đệm Hàng 2 · Phải trong', row: 2, side: 'right', x: 658, y: 1042 },
  { id: 'R2-2', label: 'Đệm Hàng 2 · Phải giữa', row: 2, side: 'right', x: 760, y: 1042 },
  { id: 'R2-3', label: 'Đệm Hàng 2 · Phải ngoài', row: 2, side: 'right', x: 866, y: 1042 },

  // Row 3
  { id: 'L3-2', label: 'Đệm Hàng 3 · Trái ngoài', row: 3, side: 'left', x: 210, y: 1142 },
  { id: 'L3-1', label: 'Đệm Hàng 3 · Trái trong', row: 3, side: 'left', x: 375, y: 1142 },
  { id: 'R3-1', label: 'Đệm Hàng 3 · Phải trong', row: 3, side: 'right', x: 705, y: 1142 },
  { id: 'R3-2', label: 'Đệm Hàng 3 · Phải ngoài', row: 3, side: 'right', x: 870, y: 1142 },

  // Row 4 (hàng đầu)
  { id: 'L4-2', label: 'Đệm Hàng 4 · Trái ngoài', row: 4, side: 'left', x: 205, y: 1252 },
  { id: 'L4-1', label: 'Đệm Hàng 4 · Trái trong', row: 4, side: 'left', x: 382, y: 1252 },
  { id: 'R4-1', label: 'Đệm Hàng 4 · Phải trong', row: 4, side: 'right', x: 698, y: 1252 },
  { id: 'R4-2', label: 'Đệm Hàng 4 · Phải ngoài', row: 4, side: 'right', x: 875, y: 1252 },
];

export const TEMPLE_SEAT_IDS = TEMPLE_SEATS.map((s) => s.id);
export const DEFAULT_HOME_SEAT_ID = 'L3-1';
