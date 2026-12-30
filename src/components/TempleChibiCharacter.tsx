import React from 'react';

export type ChibiPose =
  | 'sit'
  | 'bowRaise'
  | 'bowMid'
  | 'bowDeep'
  | 'stand'
  | 'walk'
  | 'incensePrep'
  | 'incenseOffer'
  | 'xam';

export type ChibiRobeVariant =
  | 'khachVangLai'
  | 'soCo'
  | 'cuSi'
  | 'hoPhap'
  | 'truongBan'
  | 'saDi'
  | 'daiDuc'
  | 'thuongToa'
  | 'hoaThuong'
  // Legacy fallbacks for older presence payloads
  | 'playerGrey'
  | 'lamBlue'
  | 'ochre'
  | 'slateBlue';

export type ChibiHairStyle = 'monk' | 'bun' | 'bob';
export type ChibiSeatBase = 'lotus' | 'cushion' | 'none';
export type ChibiHaloTier = 'none' | 'small' | 'medium' | 'rainbowLarge';
export type DharmaNameTheme = 'default' | 'green' | 'navy' | 'brightYellow' | 'rainbow';

interface RobePalette {
  main: string;
  shade: string;
  hem: string;
  sash: string;
  sashEdge: string;
  hasSash: boolean;
  isAbbotPatchwork?: boolean;
  hasRubyClasp?: boolean;
}

interface TempleChibiCharacterProps {
  pose: ChibiPose;
  facing?: 'up' | 'down';
  walkStep?: number;
  xamStep?: number;
  robe?: ChibiRobeVariant;
  hair?: ChibiHairStyle;
  seatBase?: ChibiSeatBase;
  haloTier?: ChibiHaloTier;
  showHalo?: boolean;
  showMarker?: boolean;
  className?: string;
}

const ROBE_PALETTES: Record<ChibiRobeVariant, RobePalette> = {
  khachVangLai: {
    main: '#D9D4C7',
    shade: '#B7B0A1',
    hem: '#475569',
    sash: '#94A3B8',
    sashEdge: '#64748B',
    hasSash: false,
  },
  soCo: {
    main: '#9AA8BA',
    shade: '#6F7E91',
    hem: '#586678',
    sash: '#EAB308',
    sashEdge: '#B45309',
    hasSash: true,
  },
  cuSi: {
    main: '#4778A8',
    shade: '#2F5780',
    hem: '#234263',
    sash: '#EAB308',
    sashEdge: '#92400E',
    hasSash: true,
  },
  hoPhap: {
    main: '#284A70',
    shade: '#1B3452',
    hem: '#12243B',
    sash: '#F59E0B',
    sashEdge: '#92400E',
    hasSash: true,
  },
  truongBan: {
    main: '#7C4D25',
    shade: '#5B3617',
    hem: '#43260E',
    sash: '#FBBF24',
    sashEdge: '#92400E',
    hasSash: true,
  },
  saDi: {
    main: '#C78326',
    shade: '#9A5E14',
    hem: '#7C2D12',
    sash: '#FACC15',
    sashEdge: '#92400E',
    hasSash: true,
  },
  daiDuc: {
    main: '#D97706',
    shade: '#B45309',
    hem: '#7F1D1D',
    sash: '#9F1239',
    sashEdge: '#FDE047',
    hasSash: true,
  },
  thuongToa: {
    main: '#B91C1C',
    shade: '#991B1B',
    hem: '#7F1D1D',
    sash: '#FACC15',
    sashEdge: '#FEF08A',
    hasSash: true,
    hasRubyClasp: true,
  },
  hoaThuong: {
    main: '#991B1B',
    shade: '#7F1D1D',
    hem: '#450A0A',
    sash: '#FDE047',
    sashEdge: '#F59E0B',
    hasSash: true,
    isAbbotPatchwork: true,
    hasRubyClasp: true,
  },
  // Legacy aliases
  playerGrey: {
    main: '#9AA8BA',
    shade: '#6F7E91',
    hem: '#586678',
    sash: '#EAB308',
    sashEdge: '#B45309',
    hasSash: true,
  },
  lamBlue: {
    main: '#3F6E9C',
    shade: '#294B6E',
    hem: '#1F3A57',
    sash: '#EAB308',
    sashEdge: '#92400E',
    hasSash: true,
  },
  ochre: {
    main: '#B7792B',
    shade: '#8A5619',
    hem: '#6E4210',
    sash: '#FDE047',
    sashEdge: '#A16207',
    hasSash: true,
  },
  slateBlue: {
    main: '#5F7C9B',
    shade: '#435C78',
    hem: '#334860',
    sash: '#FACC15',
    sashEdge: '#92400E',
    hasSash: true,
  },
};

export function DharmaNameplate({
  name,
  theme = 'default',
  rankLabel,
  className = '',
}: {
  name: string;
  theme?: DharmaNameTheme;
  rankLabel?: string;
  className?: string;
}) {
  const plateClass =
    theme === 'navy'
      ? 'bg-[#EFF6FF]/95 border-[#1E3A8A]/85 shadow-[0_2px_6px_rgba(0,0,0,0.65)]'
      : theme === 'rainbow'
        ? 'bg-[#1D0B14]/92 border-fuchsia-300/75 shadow-[0_2px_10px_rgba(244,114,182,0.55)]'
        : theme === 'brightYellow'
          ? 'bg-[#261404]/92 border-yellow-300/80 shadow-[0_2px_8px_rgba(253,224,71,0.45)]'
          : theme === 'green'
            ? 'bg-[#081F13]/92 border-emerald-400/75 shadow-[0_2px_8px_rgba(74,222,128,0.35)]'
            : 'bg-[#1D0B07]/90 border-amber-400/55 shadow-[0_2px_6px_rgba(0,0,0,0.6)]';

  const textClass =
    theme === 'navy'
      ? 'text-[#1E3A8A] font-bold'
      : theme === 'rainbow'
        ? 'bg-gradient-to-r from-rose-300 via-amber-200 via-emerald-300 via-cyan-300 to-fuchsia-300 bg-clip-text text-transparent font-bold'
        : theme === 'brightYellow'
          ? 'text-[#FEF08A] font-bold drop-shadow-[0_0_4px_rgba(250,204,21,0.65)]'
          : theme === 'green'
            ? 'text-[#4ADE80] font-bold'
            : 'text-amber-100 font-semibold';

  return (
    <span
      title={rankLabel ? `${name} · ${rankLabel}` : name}
      className={`inline-flex items-center px-1.5 py-[1px] rounded border text-[9px] sm:text-[10px] leading-tight whitespace-nowrap max-w-[140px] truncate ${plateClass} ${className}`}
    >
      <span className={textClass}>{name}</span>
    </span>
  );
}

export function BrownFloorCushion2D({
  highlighted = false,
  className = '',
}: {
  highlighted?: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 120 62"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <ellipse cx="60" cy="49" rx="54" ry="11" fill="#180804" fillOpacity="0.46" />
      <path
        d="M18 20 L102 20 L114 48 L6 48 Z"
        fill="#4A2112"
        stroke={highlighted ? '#FDE047' : '#C68B3A'}
        strokeWidth={highlighted ? '2.2' : '1.5'}
        strokeLinejoin="round"
      />
      <path
        d="M23 23 L97 23 L106 44 L14 44 Z"
        fill="#5D2B18"
        stroke="#A16207"
        strokeOpacity="0.65"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <ellipse
        cx="60"
        cy="34"
        rx="37"
        ry="15"
        fill="#7A5234"
        stroke="#452715"
        strokeWidth="1.5"
      />
      <ellipse
        cx="60"
        cy="30"
        rx="35"
        ry="13.2"
        fill="#A4754D"
        stroke={highlighted ? '#FDE68A' : '#6A452A'}
        strokeWidth="1.4"
      />
      <ellipse cx="58" cy="28" rx="26" ry="9" fill="#B8875E" fillOpacity="0.65" />
      <g stroke="#7A5234" strokeOpacity="0.42" strokeWidth="1" strokeLinecap="round">
        <line x1="60" y1="29" x2="36" y2="26" />
        <line x1="60" y1="29" x2="84" y2="26" />
        <line x1="60" y1="29" x2="43" y2="35" />
        <line x1="60" y1="29" x2="77" y2="35" />
      </g>
      <circle cx="60" cy="29" r="3" fill="#8C5F3B" />
    </svg>
  );
}

function LotusSeat2D() {
  return (
    <g aria-hidden="true">
      <ellipse cx="90" cy="181" rx="56" ry="8" fill="#1C0906" fillOpacity="0.45" />
      <g stroke="#831843" strokeWidth="1.4" strokeLinejoin="round">
        <path d="M90 132 C80 144, 79 162, 90 166 C101 162, 100 144, 90 132 Z" fill="#DB2777" />
        <path d="M62 135 C56 148, 60 164, 74 166 C80 154, 74 140, 62 135 Z" fill="#BE185D" />
        <path d="M118 135 C124 148, 120 164, 106 166 C100 154, 106 140, 118 135 Z" fill="#BE185D" />
        <path d="M40 145 C39 158, 49 169, 64 170 C65 158, 53 147, 40 145 Z" fill="#9D174D" />
        <path d="M140 145 C141 158, 131 169, 116 170 C115 158, 127 147, 140 145 Z" fill="#9D174D" />
      </g>
      <ellipse cx="90" cy="166" rx="44" ry="11" fill="#FDE2E9" stroke="#BE185D" strokeWidth="1.5" />
      <ellipse cx="90" cy="165" rx="33" ry="6.5" fill="#F9A8D4" fillOpacity="0.55" />
      <g stroke="#831843" strokeWidth="1.5" strokeLinejoin="round">
        <path d="M27 156 C33 171, 49 179, 66 177 C60 166, 44 156, 27 156 Z" fill="#EC4899" />
        <path d="M153 156 C147 171, 131 179, 114 177 C120 166, 136 156, 153 156 Z" fill="#EC4899" />
      </g>
      <g stroke="#831843" strokeWidth="1.5" strokeLinejoin="round">
        <path d="M45 160 C49 176, 65 184, 80 181 C77 169, 61 159, 45 160 Z" fill="#F472B6" />
        <path d="M135 160 C131 176, 115 184, 100 181 C103 169, 119 159, 135 160 Z" fill="#F472B6" />
        <path d="M68 161 C71 177, 81 185, 90 185 C99 185, 109 177, 112 161 C101 169, 79 169, 68 161 Z" fill="#F9A8D4" />
      </g>
      <circle cx="90" cy="180" r="2" fill="#FFF1F2" />
      <circle cx="62" cy="176" r="1.6" fill="#FCE7F3" />
      <circle cx="118" cy="176" r="1.6" fill="#FCE7F3" />
    </g>
  );
}

function CushionSeat2D() {
  return (
    <g aria-hidden="true">
      <ellipse cx="90" cy="178" rx="44" ry="8" fill="#1C0906" fillOpacity="0.4" />
      <rect
        x="48"
        y="156"
        width="84"
        height="22"
        rx="8"
        fill="#7A5234"
        stroke="#C68B3A"
        strokeWidth="1.5"
      />
      <ellipse cx="90" cy="162" rx="34" ry="9" fill="#A4754D" stroke="#6A452A" strokeWidth="1.2" />
    </g>
  );
}

function PrayerBeads2D({ yOffset = 0 }: { yOffset?: number }) {
  const beads = [
    { cx: 66, cy: 96 },
    { cx: 71, cy: 100 },
    { cx: 77, cy: 103 },
    { cx: 83.5, cy: 104.5 },
    { cx: 90, cy: 105 },
    { cx: 96.5, cy: 104.5 },
    { cx: 103, cy: 103 },
    { cx: 109, cy: 100 },
    { cx: 114, cy: 96 },
  ];
  return (
    <g transform={`translate(0, ${yOffset})`}>
      {beads.map((b, i) => (
        <circle
          key={i}
          cx={b.cx}
          cy={b.cy}
          r="3.2"
          fill="#F8FAFC"
          stroke="#475569"
          strokeWidth="1"
        />
      ))}
    </g>
  );
}

function IncenseSticks2D({ extended = false }: { extended?: boolean }) {
  const offsetX = extended ? 6 : 0;
  const offsetY = extended ? -4 : 0;
  return (
    <g transform={`translate(${offsetX}, ${offsetY})`} aria-hidden="true">
      <g stroke="#78350F" strokeWidth="1" strokeLinecap="round">
        <line x1="84" y1="90" x2="78" y2="54" stroke="#B45309" strokeWidth="2.2" />
        <line x1="90" y1="88" x2="90" y2="50" stroke="#D97706" strokeWidth="2.2" />
        <line x1="96" y1="90" x2="102" y2="54" stroke="#B45309" strokeWidth="2.2" />
      </g>
      <circle cx="78" cy="53" r="2.6" fill="#EF4444" />
      <circle cx="78" cy="53" r="1.2" fill="#FEF08A" />
      <circle cx="90" cy="49" r="2.8" fill="#EF4444" />
      <circle cx="90" cy="49" r="1.3" fill="#FEF08A" />
      <circle cx="102" cy="53" r="2.6" fill="#EF4444" />
      <circle cx="102" cy="53" r="1.2" fill="#FEF08A" />
      <path
        d="M78 48 C75 40, 81 33, 78 24"
        fill="none"
        stroke="#F8FAFC"
        strokeOpacity="0.6"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path
        d="M90 44 C94 35, 86 28, 91 18"
        fill="none"
        stroke="#F8FAFC"
        strokeOpacity="0.7"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M102 48 C105 40, 99 33, 102 24"
        fill="none"
        stroke="#F8FAFC"
        strokeOpacity="0.6"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </g>
  );
}

function FortuneCylinderHeld2D({ tiltDeg }: { tiltDeg: number }) {
  return (
    <g transform={`rotate(${tiltDeg} 112 108)`} aria-hidden="true">
      <rect
        x="104"
        y="78"
        width="16"
        height="34"
        rx="4"
        fill="#991B1B"
        stroke="#FBBF24"
        strokeWidth="1.4"
      />
      <line x1="104" y1="86" x2="120" y2="86" stroke="#FBBF24" strokeWidth="1.5" />
      <rect x="107" y="68" width="2.5" height="11" rx="1" fill="#FDE68A" />
      <rect x="111" y="65" width="2.5" height="14" rx="1" fill="#FEF3C7" />
      <rect x="115" y="69" width="2.5" height="10" rx="1" fill="#FCD34D" />
      <rect x="111" y="65" width="2.5" height="3" fill="#DC2626" />
    </g>
  );
}

function RankHeadHalo2D({
  cx,
  cy,
  tier,
  activeAura,
}: {
  cx: number;
  cy: number;
  tier: ChibiHaloTier;
  activeAura: boolean;
}) {
  const effectiveTier: ChibiHaloTier =
    tier !== 'none' ? tier : activeAura ? 'small' : 'none';

  if (effectiveTier === 'none') return null;

  if (effectiveTier === 'small') {
    return (
      <g aria-hidden="true">
        <circle cx={cx} cy={cy} r="36" fill="#FDE047" fillOpacity="0.16" />
        <circle
          cx={cx}
          cy={cy}
          r="34"
          stroke="#FDE047"
          strokeOpacity="0.92"
          strokeWidth="2.4"
        />
      </g>
    );
  }

  if (effectiveTier === 'medium') {
    const rays = [0, 45, 90, 135, 180, 225, 270, 315];
    return (
      <g aria-hidden="true">
        <circle cx={cx} cy={cy} r="44" fill="#FACC15" fillOpacity="0.18" />
        {rays.map((deg) => {
          const rad = (deg * Math.PI) / 180;
          const x1 = cx + Math.cos(rad) * 33;
          const y1 = cy + Math.sin(rad) * 33;
          const x2 = cx + Math.cos(rad) * 46;
          const y2 = cy + Math.sin(rad) * 46;
          return (
            <line
              key={deg}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="#FEF08A"
              strokeOpacity="0.72"
              strokeWidth="2"
              strokeLinecap="round"
            />
          );
        })}
        <circle cx={cx} cy={cy} r="40" stroke="#F59E0B" strokeOpacity="0.88" strokeWidth="2.2" />
        <circle cx={cx} cy={cy} r="34" stroke="#FEF08A" strokeOpacity="0.95" strokeWidth="2.4" />
      </g>
    );
  }

  // rainbowLarge — Hoà Thượng: lớn & đa sắc cầu vồng rực rỡ
  const prismRays = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];
  const prismColors = [
    '#FB7185',
    '#F97316',
    '#FACC15',
    '#4ADE80',
    '#38BDF8',
    '#A855F7',
  ];
  return (
    <g aria-hidden="true">
      <defs>
        <linearGradient id="hoaThuongRainbowGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FB7185" />
          <stop offset="20%" stopColor="#FB923C" />
          <stop offset="40%" stopColor="#FACC15" />
          <stop offset="60%" stopColor="#4ADE80" />
          <stop offset="80%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#E879F9" />
        </linearGradient>
      </defs>
      <circle cx={cx} cy={cy} r="52" fill="url(#hoaThuongRainbowGrad)" fillOpacity="0.22" />
      {prismRays.map((deg, idx) => {
        const rad = (deg * Math.PI) / 180;
        const x1 = cx + Math.cos(rad) * 34;
        const y1 = cy + Math.sin(rad) * 34;
        const x2 = cx + Math.cos(rad) * 53;
        const y2 = cy + Math.sin(rad) * 53;
        return (
          <line
            key={deg}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke={prismColors[idx % prismColors.length]}
            strokeOpacity="0.88"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        );
      })}
      <circle
        cx={cx}
        cy={cy}
        r="47"
        stroke="url(#hoaThuongRainbowGrad)"
        strokeWidth="3.4"
      />
      <circle cx={cx} cy={cy} r="39" stroke="#FEF08A" strokeOpacity="0.92" strokeWidth="2" />
      <circle cx={cx} cy={cy} r="33" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="1.4" />
    </g>
  );
}

export function TempleChibiCharacter({
  pose,
  facing = 'up',
  walkStep = 0,
  xamStep = 0,
  robe = 'khachVangLai',
  hair = 'monk',
  seatBase,
  haloTier = 'none',
  showHalo = false,
  showMarker = false,
  className = '',
}: TempleChibiCharacterProps) {
  const palette = ROBE_PALETTES[robe] || ROBE_PALETTES.khachVangLai;
  const isSeated =
    pose === 'sit' ||
    pose === 'bowRaise' ||
    pose === 'bowMid' ||
    pose === 'bowDeep' ||
    pose === 'xam';

  const resolvedSeatBase: ChibiSeatBase = seatBase ?? 'lotus';

  const stepMod = walkStep % 4;
  const leftFootDy = pose === 'walk' ? (stepMod === 1 ? -6 : stepMod === 3 ? 2 : 0) : 0;
  const rightFootDy = pose === 'walk' ? (stepMod === 3 ? -6 : stepMod === 1 ? 2 : 0) : 0;
  const walkBobY = pose === 'walk' ? (stepMod % 2 === 1 ? -3 : 0) : 0;
  const walkTilt = pose === 'walk' ? (stepMod === 1 ? -2.2 : stepMod === 3 ? 2.2 : 0) : 0;

  const bowHeadOffsetY =
    pose === 'bowRaise'
      ? -4
      : pose === 'bowMid'
        ? 18
        : pose === 'bowDeep'
          ? 42
          : pose === 'incenseOffer'
            ? 7
            : 0;
  const bowTorsoScaleY =
    pose === 'bowMid' ? 0.85 : pose === 'bowDeep' ? 0.68 : 1;
  const bowBodyShiftY =
    pose === 'bowMid' ? 14 : pose === 'bowDeep' ? 30 : 0;
  const xamTilt = pose === 'xam' ? (xamStep % 2 === 0 ? -12 : 12) : 0;

  const headRadius = 29;
  const headCx = 90;
  const headCy = (isSeated ? 70 : 66) + bowHeadOffsetY + walkBobY;

  return (
    <svg
      viewBox="0 0 180 195"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Rank Head Halo (Small / Medium / Rainbow Large) */}
      {pose !== 'bowDeep' && (
        <RankHeadHalo2D
          cx={headCx}
          cy={headCy}
          tier={haloTier}
          activeAura={showHalo}
        />
      )}

      {/* Green Local Player Identification Inverted Triangle Marker (visible only on local client) */}
      {showMarker && (
        <path
          d={`M${headCx - 7} ${Math.max(2, headCy - 47)} H${headCx + 7} L${headCx} ${Math.max(14, headCy - 35)} Z`}
          fill="#22C55E"
          stroke="#052E16"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      )}

      {/* SEATED LOTUS / CUSHION / KNEELING ON CARPET (NO LOTUS when seatBase === 'none' or standing/walking) */}
      {isSeated ? (
        resolvedSeatBase === 'lotus' ? (
          <LotusSeat2D />
        ) : resolvedSeatBase === 'cushion' ? (
          <CushionSeat2D />
        ) : (
          <g aria-hidden="true">
            <ellipse cx="90" cy="171" rx="40" ry="7.5" fill="#1C0906" fillOpacity="0.45" />
            <ellipse
              cx="76"
              cy="166"
              rx="10"
              ry="5"
              fill="#334155"
              stroke="#0F172A"
              strokeWidth="1.2"
            />
            <ellipse
              cx="104"
              cy="166"
              rx="10"
              ry="5"
              fill="#334155"
              stroke="#0F172A"
              strokeWidth="1.2"
            />
          </g>
        )
      ) : (
        <g aria-hidden="true">
          <ellipse cx="90" cy="180" rx="34" ry="7" fill="#1C0906" fillOpacity="0.48" />
          <ellipse
            cx="77"
            cy={174 + leftFootDy}
            rx="9"
            ry="5.5"
            fill="#334155"
            stroke="#0F172A"
            strokeWidth="1.4"
          />
          <ellipse
            cx="103"
            cy={174 + rightFootDy}
            rx="9"
            ry="5.5"
            fill="#334155"
            stroke="#0F172A"
            strokeWidth="1.4"
          />
        </g>
      )}

      {(pose === 'incensePrep' || pose === 'incenseOffer') && (
        <IncenseSticks2D extended={pose === 'incenseOffer'} />
      )}

      {/* MAIN BODY GROUP */}
      <g
        transform={`translate(0, ${walkBobY + bowBodyShiftY}) rotate(${walkTilt} 90 140)`}
      >
        {pose === 'bowRaise' && (
          <g stroke="#334155" strokeWidth="1.5" strokeLinejoin="round">
            <path d="M62 104 C50 86, 56 64, 72 56 L82 64 C72 74, 68 92, 72 108 Z" fill={palette.main} />
            <path d="M118 104 C130 86, 124 64, 108 56 L98 64 C108 74, 112 92, 108 108 Z" fill={palette.main} />
            <circle cx="90" cy="54" r="6" fill="#E8B89A" />
          </g>
        )}

        {(pose === 'bowMid' || pose === 'bowDeep') && (
          <g stroke="#334155" strokeWidth="1.5" strokeLinejoin="round">
            <path
              d={
                pose === 'bowDeep'
                  ? 'M56 126 C42 134, 48 156, 68 156 L76 146 C66 142, 62 134, 64 126 Z'
                  : 'M58 112 C46 116, 48 134, 64 138 L72 130 C64 124, 64 116, 66 112 Z'
              }
              fill={palette.main}
            />
            <path
              d={
                pose === 'bowDeep'
                  ? 'M124 126 C138 134, 132 156, 112 156 L104 146 C114 142, 118 134, 116 126 Z'
                  : 'M122 112 C134 116, 132 134, 116 138 L108 130 C116 124, 116 116, 114 112 Z'
              }
              fill={palette.main}
            />
          </g>
        )}

        {(pose === 'incensePrep' || pose === 'incenseOffer') && (
          <g stroke="#334155" strokeWidth="1.5" strokeLinejoin="round">
            <path d="M62 106 C50 96, 54 78, 72 78 L78 88 C68 92, 68 100, 70 108 Z" fill={palette.main} />
            <path d="M118 106 C130 96, 126 78, 108 78 L102 88 C112 92, 112 100, 110 108 Z" fill={palette.main} />
          </g>
        )}

        <g transform={`translate(90, 148) scale(1, ${bowTorsoScaleY}) translate(-90, -148)`}>
          {isSeated ? (
            <g>
              <path
                d="M64 96 C55 114, 51 138, 53 156 C55 162, 66 165, 90 165 C114 165, 125 162, 127 156 C129 138, 125 114, 116 96 Z"
                fill={palette.main}
                stroke="#1E293B"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              <path
                d="M68 104 C64 122, 62 142, 64 158"
                stroke={palette.shade}
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <path
                d="M112 104 C116 122, 118 142, 116 158"
                stroke={palette.shade}
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <path
                d="M54 150 C68 156, 112 156, 126 150 L127 157 C113 164, 67 164, 53 157 Z"
                fill={palette.hem}
                stroke="#1E293B"
                strokeWidth="1.4"
              />
              {palette.hasSash && (
                <path
                  d="M62 103 C76 120, 102 135, 127 141 L126 151 C100 146, 72 131, 58 113 Z"
                  fill={palette.sash}
                  stroke={palette.sashEdge}
                  strokeWidth="1.3"
                  strokeLinejoin="round"
                />
              )}
              {palette.isAbbotPatchwork && (
                <g stroke="#B45309" strokeWidth="1.1" strokeOpacity="0.8">
                  <line x1="74" y1="114" x2="67" y2="125" />
                  <line x1="90" y1="126" x2="84" y2="138" />
                  <line x1="108" y1="135" x2="103" y2="147" />
                </g>
              )}
              {palette.hasRubyClasp && (
                <circle cx="67" cy="111" r="4.2" fill="#E11D48" stroke="#FEF08A" strokeWidth="1.4" />
              )}
            </g>
          ) : (
            <g>
              <path
                d="M65 92 C58 114, 56 144, 57 170 C70 174, 110 174, 123 170 C124 144, 122 114, 115 92 Z"
                fill={palette.main}
                stroke="#1E293B"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              <path d="M72 102 L68 168" stroke={palette.shade} strokeWidth="2" strokeLinecap="round" />
              <path d="M90 105 L90 170" stroke={palette.shade} strokeWidth="2" strokeLinecap="round" />
              <path d="M108 102 L112 168" stroke={palette.shade} strokeWidth="2" strokeLinecap="round" />
              <path
                d="M57 159 C72 163, 108 163, 123 159 L123 170 C108 174, 72 174, 57 170 Z"
                fill={palette.hem}
                stroke="#1E293B"
                strokeWidth="1.4"
              />
              {palette.hasSash && (
                <path
                  d="M62 98 C76 116, 101 131, 123 137 L123 147 C99 142, 72 126, 59 108 Z"
                  fill={palette.sash}
                  stroke={palette.sashEdge}
                  strokeWidth="1.3"
                  strokeLinejoin="round"
                />
              )}
              {palette.isAbbotPatchwork && (
                <g stroke="#B45309" strokeWidth="1.1" strokeOpacity="0.8">
                  <line x1="74" y1="110" x2="68" y2="120" />
                  <line x1="90" y1="122" x2="85" y2="133" />
                  <line x1="106" y1="131" x2="101" y2="143" />
                </g>
              )}
              {palette.hasRubyClasp && (
                <circle cx="67" cy="107" r="4.2" fill="#E11D48" stroke="#FEF08A" strokeWidth="1.4" />
              )}
            </g>
          )}
        </g>

        {pose !== 'bowDeep' && palette.hasSash && (
          <PrayerBeads2D yOffset={(isSeated ? 0 : -4) + (pose === 'bowMid' ? 8 : 0)} />
        )}

        {pose === 'xam' && <FortuneCylinderHeld2D tiltDeg={xamTilt} />}
      </g>

      {/* HEAD GROUP */}
      <g>
        <circle cx={headCx - headRadius} cy={headCy + 2} r="5.5" fill="#E3AE8E" stroke="#5C3A28" strokeWidth="1.3" />
        <circle cx={headCx + headRadius} cy={headCy + 2} r="5.5" fill="#E3AE8E" stroke="#5C3A28" strokeWidth="1.3" />

        <circle
          cx={headCx}
          cy={headCy}
          r={headRadius}
          fill="#E8B99B"
          stroke="#5C3A28"
          strokeWidth="1.6"
        />

        <ellipse
          cx={headCx - 8}
          cy={headCy - 12}
          rx="11"
          ry="6"
          fill="#F7D5BE"
          fillOpacity="0.65"
        />

        {hair === 'bun' && (
          <g fill="#1E293B" stroke="#0F172A" strokeWidth="1.2">
            <path d={`M${headCx - 29} ${headCy - 2} A29 29 0 0 1 ${headCx + 29} ${headCy - 2} C${headCx + 24} ${headCy + 14}, ${headCx - 24} ${headCy + 14}, ${headCx - 29} ${headCy - 2} Z`} />
            <circle cx={headCx} cy={headCy - 29} r="8.5" />
          </g>
        )}

        {hair === 'bob' && (
          <path
            d={`M${headCx - 29} ${headCy - 1} A29 29 0 0 1 ${headCx + 29} ${headCy - 1} L${headCx + 25} ${headCy + 22} C${headCx + 10} ${headCy + 26}, ${headCx - 10} ${headCy + 26}, ${headCx - 25} ${headCy + 22} Z`}
            fill="#1E293B"
            stroke="#0F172A"
            strokeWidth="1.2"
          />
        )}

        {facing === 'down' && hair === 'monk' && (
          <g>
            <path
              d={`M${headCx - 14} ${headCy + 2} Q${headCx - 9} ${headCy - 2} ${headCx - 4} ${headCy + 2}`}
              stroke="#4A2C1D"
              strokeWidth="2"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d={`M${headCx + 4} ${headCy + 2} Q${headCx + 9} ${headCy - 2} ${headCx + 14} ${headCy + 2}`}
              stroke="#4A2C1D"
              strokeWidth="2"
              strokeLinecap="round"
              fill="none"
            />
            <ellipse cx={headCx - 15} cy={headCy + 9} rx="4" ry="2.2" fill="#FB7185" fillOpacity="0.45" />
            <ellipse cx={headCx + 15} cy={headCy + 9} rx="4" ry="2.2" fill="#FB7185" fillOpacity="0.45" />
            <path
              d={`M${headCx - 4} ${headCy + 10} Q${headCx} ${headCy + 14} ${headCx + 4} ${headCy + 10}`}
              stroke="#7C2D12"
              strokeWidth="1.6"
              strokeLinecap="round"
              fill="none"
            />
          </g>
        )}
      </g>
    </svg>
  );
}
