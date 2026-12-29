import { MAI_TREE_BRANCH_SLOTS } from '../data/templeData';
import type { MaiPrayerEnvelope } from '../services/templeSyncService';

function HoaMaiBlossom2D({
  x,
  y,
  scale = 1,
  rotate = 0,
  variant = 'gold',
}: {
  x: number;
  y: number;
  scale?: number;
  rotate?: number;
  variant?: 'gold' | 'bright' | 'warm';
}) {
  const petalFill =
    variant === 'bright'
      ? '#FEF08A'
      : variant === 'warm'
        ? '#F59E0B'
        : '#FACC15';
  const petalAlt =
    variant === 'bright'
      ? '#FDE047'
      : variant === 'warm'
        ? '#FBBF24'
        : '#EAB308';

  return (
    <g transform={`translate(${x}, ${y}) rotate(${rotate}) scale(${scale})`}>
      <circle cx="0" cy="-7" r="5.3" fill={petalFill} />
      <circle cx="6.7" cy="-2.2" r="5.3" fill={petalAlt} />
      <circle cx="4.1" cy="5.7" r="5.3" fill={petalFill} />
      <circle cx="-4.1" cy="5.7" r="5.3" fill={petalAlt} />
      <circle cx="-6.7" cy="-2.2" r="5.3" fill={petalFill} />
      {/* Inner floral glow & delicate amber-red stamens */}
      <circle cx="0" cy="0" r="3.4" fill="#FEF9C3" />
      <g stroke="#B45309" strokeWidth="0.9" strokeLinecap="round">
        <line x1="0" y1="0" x2="0" y2="-4.2" />
        <line x1="0" y1="0" x2="3.8" y2="-1.2" />
        <line x1="0" y1="0" x2="2.4" y2="3.4" />
        <line x1="0" y1="0" x2="-2.4" y2="3.4" />
        <line x1="0" y1="0" x2="-3.8" y2="-1.2" />
      </g>
      <circle cx="0" cy="-4.3" r="1.05" fill="#DC2626" />
      <circle cx="3.9" cy="-1.2" r="1.05" fill="#DC2626" />
      <circle cx="2.4" cy="3.5" r="1.05" fill="#EA580C" />
      <circle cx="-2.4" cy="3.5" r="1.05" fill="#DC2626" />
      <circle cx="-3.9" cy="-1.2" r="1.05" fill="#EA580C" />
      <circle cx="0" cy="0" r="1.6" fill="#B91C1C" />
    </g>
  );
}

function FirecrackerString2D({
  x,
  y,
  rotate = 0,
  length = 5,
}: {
  x: number;
  y: number;
  rotate?: number;
  length?: number;
}) {
  const rows = Array.from({ length }, (_, idx) => idx);
  return (
    <g transform={`translate(${x}, ${y}) rotate(${rotate})`}>
      {/* Hanging golden cord & knot */}
      <line x1="0" y1="-12" x2="0" y2="0" stroke="#FDE047" strokeWidth="1.5" />
      <circle cx="0" cy="-2" r="2.6" fill="#FBBF24" stroke="#991B1B" strokeWidth="0.9" />
      {/* Gold medallion header */}
      <rect x="-6" y="0" width="12" height="6" rx="1.5" fill="#F59E0B" stroke="#991B1B" strokeWidth="0.9" />
      {/* Braided crimson firecrackers */}
      <line x1="0" y1="6" x2="0" y2={8 + length * 8.5} stroke="#FCD34D" strokeWidth="1.6" />
      {rows.map((idx) => (
        <g key={idx} transform={`translate(0, ${9 + idx * 8.2})`}>
          <rect
            x="-9.5"
            y="0"
            width="8.5"
            height="4.4"
            rx="1.2"
            transform="rotate(-14 -5 2)"
            fill="#DC2626"
            stroke="#FDE047"
            strokeWidth="0.65"
          />
          <rect
            x="1"
            y="1.5"
            width="8.5"
            height="4.4"
            rx="1.2"
            transform="rotate(14 5 3.5)"
            fill="#EF4444"
            stroke="#FDE047"
            strokeWidth="0.65"
          />
        </g>
      ))}
      {/* Golden tassel tail */}
      <line
        x1="-2"
        y1={8 + length * 8.5}
        x2="-3.5"
        y2={15 + length * 8.5}
        stroke="#FACC15"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      <line
        x1="0"
        y1={8 + length * 8.5}
        x2="0"
        y2={17 + length * 8.5}
        stroke="#EF4444"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <line
        x1="2"
        y1={8 + length * 8.5}
        x2="3.5"
        y2={15 + length * 8.5}
        stroke="#FACC15"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
    </g>
  );
}

function HangingRedEnvelope2D({
  cordHeightPx,
  authorInitials,
}: {
  cordHeightPx: number;
  authorInitials: string;
}) {
  return (
    <span className="flex flex-col items-center">
      <span
        aria-hidden="true"
        className="w-2 h-2 rounded-full bg-amber-300 border border-rose-800 shadow-sm"
      />
      <span
        aria-hidden="true"
        style={{ height: `${cordHeightPx}px` }}
        className="w-[2px] bg-gradient-to-b from-red-500 to-rose-600 shadow-[0_0_5px_rgba(225,29,72,0.85)]"
      />
      <svg
        viewBox="0 0 36 48"
        className="w-7 h-9 sm:w-8 sm:h-10 drop-shadow-[0_4px_10px_rgba(0,0,0,0.72)] transition-transform duration-150 group-hover:scale-115"
        aria-hidden="true"
      >
        <rect
          x="2"
          y="3"
          width="32"
          height="42"
          rx="4"
          fill="#DC2626"
          stroke="#FCD34D"
          strokeWidth="1.6"
        />
        <path
          d="M3 5 L18 17 L33 5"
          fill="#B91C1C"
          stroke="#FDE68A"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <circle cx="18" cy="28" r="8" fill="#FDE047" stroke="#991B1B" strokeWidth="1" />
        <text
          x="18"
          y="31"
          textAnchor="middle"
          fill="#991B1B"
          fontSize="7.5"
          fontWeight="800"
        >
          {authorInitials}
        </text>
      </svg>
    </span>
  );
}

/**
 * Pure transparent-background, edge-halo-free 2D vector Golden Apricot Tree ("Cây Mai Vàng")
 * with gently swaying boughs, abundant golden blossoms, young spring green shoots,
 * hanging firecrackers, and interactive Lì Xì prayer envelopes.
 */
export function HomeMaiTreeArt({
  envelopes,
  onSelectEnvelope,
}: {
  envelopes: MaiPrayerEnvelope[];
  onSelectEnvelope: (env: MaiPrayerEnvelope) => void;
}) {
  return (
    <div className="relative w-full max-w-[460px] aspect-[500/490] flex items-center justify-center select-none">
      {/* Soft warm spring sun aura behind tree (pure radial glow, no rectangular border) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-4 rounded-full bg-[radial-gradient(circle,rgba(251,191,36,0.2)_0%,rgba(225,29,72,0.08)_55%,transparent_76%)] blur-2xl"
      />

      <svg
        viewBox="0 0 500 490"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="Cây mai vàng nở rộ đung đưa trong gió xuân"
        className="relative z-10 w-full h-full drop-shadow-[0_14px_26px_rgba(0,0,0,0.65)] overflow-visible"
      >
        <defs>
          <linearGradient id="maiTrunkGrad" x1="210" y1="220" x2="290" y2="475" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#5C3118" />
            <stop offset="48%" stopColor="#452310" />
            <stop offset="100%" stopColor="#2F160A" />
          </linearGradient>
        </defs>

        {/* Ground mound shadow & spring moss tuft */}
        <ellipse cx="246" cy="466" rx="92" ry="12" fill="#0B0406" fillOpacity="0.65" />
        <ellipse cx="246" cy="462" rx="68" ry="7" fill="#3F2112" fillOpacity="0.7" />

        {/* Gnarled Main Trunk & Spreading Roots */}
        <path
          d="M174 466 C198 450, 219 422, 224 388 C229 354, 228 312, 212 276 L246 254 L274 268 C268 308, 267 352, 272 392 C276 426, 294 452, 322 466 C290 462, 268 468, 248 468 C222 468, 198 462, 174 466 Z"
          fill="url(#maiTrunkGrad)"
          stroke="#271207"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        {/* Organic bark highlights */}
        <g stroke="#7C4727" strokeOpacity="0.75" strokeWidth="2.1" strokeLinecap="round">
          <path d="M234 452 C238 416, 239 366, 236 314" />
          <path d="M252 444 C256 402, 256 356, 252 296" />
          <path d="M204 456 C218 442, 226 420, 229 398" />
          <path d="M286 455 C274 438, 267 416, 265 394" />
        </g>

        {/* LEFT SWAYING BOUGHS */}
        <g className="mai-bough-left">
          {/* Primary & secondary left wood branches */}
          <g stroke="#452310" strokeLinecap="round" strokeLinejoin="round">
            <path d="M225 292 C192 272, 148 258, 92 260" strokeWidth="9" />
            <path d="M168 267 C134 236, 94 218, 48 214" strokeWidth="6.5" />
            <path d="M196 276 C164 238, 134 196, 86 154" strokeWidth="7" />
            <path d="M142 206 C112 192, 82 184, 54 188" strokeWidth="4.2" />
            <path d="M136 260 C108 282, 86 304, 62 324" strokeWidth="4.4" />
            <path d="M198 292 C164 306, 132 320, 102 332" strokeWidth="3.8" />
            <path d="M116 178 C96 144, 80 116, 72 94" strokeWidth="3.6" />
          </g>
          {/* Tender green spring leaves on left boughs */}
          <g fill="#22C55E">
            <path d="M142 206 C132 196, 124 202, 128 212 C136 213, 140 210, 142 206 Z" />
            <path d="M88 260 C78 254, 70 262, 76 269 C83 268, 86 264, 88 260 Z" />
            <path d="M174 252 C178 240, 188 240, 189 249 C184 254, 179 254, 174 252 Z" />
            <path d="M98 158 C88 148, 82 156, 88 164 C94 164, 97 161, 98 158 Z" />
          </g>
          {/* Hanging firecracker strings on left boughs */}
          <FirecrackerString2D x={54} y={248} rotate={4} length={5} />
          <FirecrackerString2D x={106} y={178} rotate={-3} length={4} />
          {/* Golden apricot blossoms on left boughs */}
          <HoaMaiBlossom2D x={46} y={214} scale={0.95} rotate={12} variant="bright" />
          <HoaMaiBlossom2D x={66} y={188} scale={0.85} rotate={-15} variant="gold" />
          <HoaMaiBlossom2D x={88} y={154} scale={1.08} rotate={24} variant="gold" />
          <HoaMaiBlossom2D x={74} y={96} scale={0.82} rotate={8} variant="bright" />
          <HoaMaiBlossom2D x={110} y={132} scale={1.15} rotate={-18} variant="warm" />
          <HoaMaiBlossom2D x={144} y={182} scale={1.0} rotate={30} variant="gold" />
          <HoaMaiBlossom2D x={104} y={226} scale={1.18} rotate={10} variant="bright" />
          <HoaMaiBlossom2D x={146} y={242} scale={1.05} rotate={-12} variant="gold" />
          <HoaMaiBlossom2D x={182} y={230} scale={1.22} rotate={18} variant="warm" />
          <HoaMaiBlossom2D x={82} y={258} scale={0.98} rotate={-8} variant="gold" />
          <HoaMaiBlossom2D x={122} y={276} scale={1.05} rotate={15} variant="bright" />
          <HoaMaiBlossom2D x={162} y={292} scale={0.95} rotate={-22} variant="gold" />
          <HoaMaiBlossom2D x={64} y={322} scale={0.88} rotate={14} variant="warm" />
          <HoaMaiBlossom2D x={104} y={332} scale={0.92} rotate={-10} variant="bright" />
          {/* Unopened buds */}
          <circle cx="52" cy="176" r="4" fill="#FDE047" />
          <circle cx="94" cy="112" r="3.6" fill="#FBBF24" />
          <circle cx="132" cy="306" r="3.8" fill="#FDE047" />
        </g>

        {/* TOP CROWN SWAYING BOUGHS */}
        <g className="mai-bough-crown">
          <g stroke="#452310" strokeLinecap="round" strokeLinejoin="round">
            <path d="M242 272 C240 218, 246 164, 240 94" strokeWidth="8.2" />
            <path d="M243 188 C218 148, 192 114, 166 76" strokeWidth="5.4" />
            <path d="M244 176 C268 136, 294 102, 324 68" strokeWidth="5.2" />
            <path d="M242 128 C222 92, 210 66, 206 38" strokeWidth="3.8" />
            <path d="M244 118 C264 88, 282 64, 294 42" strokeWidth="3.6" />
          </g>
          <g fill="#16A34A">
            <path d="M214 146 C202 140, 196 146, 202 154 C209 154, 212 151, 214 146 Z" />
            <path d="M276 138 C286 132, 292 138, 286 146 C279 146, 276 142, 276 138 Z" />
            <path d="M238 92 C230 82, 222 86, 226 95 C232 96, 236 94, 238 92 Z" />
          </g>
          <FirecrackerString2D x={208} y={108} rotate={-2} length={4} />
          <HoaMaiBlossom2D x={206} y={38} scale={0.9} rotate={8} variant="bright" />
          <HoaMaiBlossom2D x={242} y={56} scale={1.08} rotate={-14} variant="gold" />
          <HoaMaiBlossom2D x={294} y={42} scale={0.86} rotate={22} variant="bright" />
          <HoaMaiBlossom2D x={166} y={76} scale={0.98} rotate={-12} variant="gold" />
          <HoaMaiBlossom2D x={324} y={68} scale={0.95} rotate={18} variant="warm" />
          <HoaMaiBlossom2D x={224} y={96} scale={1.14} rotate={6} variant="warm" />
          <HoaMaiBlossom2D x={270} y={96} scale={1.16} rotate={-20} variant="bright" />
          <HoaMaiBlossom2D x={198} y={142} scale={1.06} rotate={28} variant="gold" />
          <HoaMaiBlossom2D x={246} y={156} scale={1.24} rotate={-6} variant="bright" />
          <HoaMaiBlossom2D x={288} y={144} scale={1.08} rotate={14} variant="gold" />
          <HoaMaiBlossom2D x={222} y={208} scale={1.18} rotate={-16} variant="gold" />
          <HoaMaiBlossom2D x={266} y={214} scale={1.12} rotate={22} variant="warm" />
          <HoaMaiBlossom2D x={242} y={258} scale={1.15} rotate={8} variant="bright" />
          <circle cx="222" cy="54" r="3.6" fill="#FDE047" />
          <circle cx="268" cy="54" r="3.8" fill="#FBBF24" />
        </g>

        {/* RIGHT SWAYING BOUGHS */}
        <g className="mai-bough-right">
          <g stroke="#452310" strokeLinecap="round" strokeLinejoin="round">
            <path d="M265 288 C302 268, 348 250, 412 246" strokeWidth="8.4" />
            <path d="M312 264 C346 226, 378 192, 416 154" strokeWidth="6.4" />
            <path d="M342 254 C382 232, 416 218, 456 214" strokeWidth="4.5" />
            <path d="M362 258 C394 276, 424 294, 448 312" strokeWidth="4.2" />
            <path d="M286 286 C322 296, 352 308, 382 324" strokeWidth="3.8" />
            <path d="M358 208 C384 168, 404 134, 418 106" strokeWidth="3.6" />
          </g>
          <g fill="#22C55E">
            <path d="M332 234 C328 222, 336 216, 344 222 C342 229, 337 232, 332 234 Z" />
            <path d="M402 244 C412 238, 418 244, 414 252 C407 252, 404 248, 402 244 Z" />
            <path d="M388 182 C398 176, 404 182, 400 190 C393 190, 390 186, 388 182 Z" />
          </g>
          <FirecrackerString2D x={386} y={168} rotate={-4} length={4} />
          <FirecrackerString2D x={422} y={292} rotate={3} length={5} />
          <HoaMaiBlossom2D x={418} y={106} scale={0.86} rotate={15} variant="bright" />
          <HoaMaiBlossom2D x={378} y={136} scale={1.06} rotate={-14} variant="gold" />
          <HoaMaiBlossom2D x={418} y={156} scale={0.98} rotate={24} variant="warm" />
          <HoaMaiBlossom2D x={346} y={178} scale={1.14} rotate={-8} variant="bright" />
          <HoaMaiBlossom2D x={374} y={208} scale={1.12} rotate={16} variant="gold" />
          <HoaMaiBlossom2D x={454} y={214} scale={0.94} rotate={-22} variant="bright" />
          <HoaMaiBlossom2D x={418} y={240} scale={1.08} rotate={12} variant="warm" />
          <HoaMaiBlossom2D x={324} y={248} scale={1.18} rotate={-18} variant="gold" />
          <HoaMaiBlossom2D x={294} y={268} scale={1.05} rotate={20} variant="bright" />
          <HoaMaiBlossom2D x={364} y={272} scale={1.1} rotate={-10} variant="warm" />
          <HoaMaiBlossom2D x={446} y={310} scale={0.9} rotate={18} variant="gold" />
          <HoaMaiBlossom2D x={382} y={322} scale={0.95} rotate={-12} variant="bright" />
          <circle cx="436" cy="186" r="3.8" fill="#FDE047" />
          <circle cx="394" cy="272" r="3.8" fill="#FBBF24" />
        </g>
      </svg>

      {/* Clickable Hanging Red Lì Xì Prayer Envelopes */}
      {envelopes.map((env, idx) => {
        const slot =
          MAI_TREE_BRANCH_SLOTS[env.branchIndex % MAI_TREE_BRANCH_SLOTS.length] ||
          MAI_TREE_BRANCH_SLOTS[idx % MAI_TREE_BRANCH_SLOTS.length];
        const initials = env.author.trim().slice(0, 1).toUpperCase() || 'L';

        return (
          <button
            key={env.id}
            type="button"
            onClick={() => onSelectEnvelope(env)}
            title={`Xem lời cầu nguyện của ${env.author}`}
            aria-label={`Mở bao lì xì cầu nguyện của ${env.author}`}
            style={{
              left: `${slot.leftPct}%`,
              top: `${slot.topPct}%`,
              animationDelay: `${slot.swayDelayMs}ms`,
            }}
            className="group absolute z-20 mai-lixi-sway cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 rounded-md"
          >
            <HangingRedEnvelope2D
              cordHeightPx={slot.cordHeightPx}
              authorInitials={initials}
            />
          </button>
        );
      })}
    </div>
  );
}

function PagodaTier({
  y,
  roofWidth,
  bodyWidth,
  bodyHeight,
  roofHeight,
  hasBalcony = true,
}: {
  y: number;
  roofWidth: number;
  bodyWidth: number;
  bodyHeight: number;
  roofHeight: number;
  hasBalcony?: boolean;
}) {
  const cx = 320;
  const halfRoof = roofWidth / 2;
  const halfBody = bodyWidth / 2;
  const roofBottomY = y;
  const roofTopY = y - roofHeight;
  const bodyBottomY = y + bodyHeight;
  const ribCount = Math.max(12, Math.round(roofWidth / 12));
  const ribs = Array.from({ length: ribCount + 1 }, (_, idx) => {
    const t = idx / ribCount;
    const xBottom = cx - halfRoof * 0.92 + t * (halfRoof * 1.84);
    const xTop = cx - halfBody * 0.58 + t * (halfBody * 1.16);
    return { xBottom, xTop };
  });

  const winCount = 3;
  const winW = (bodyWidth * 0.66) / winCount;
  const winGap = (bodyWidth * 0.14) / (winCount - 1);
  const startWinX = cx - (winCount * winW + (winCount - 1) * winGap) / 2;

  return (
    <g>
      {/* Tier Wall & Columns */}
      <rect
        x={cx - halfBody}
        y={roofBottomY}
        width={bodyWidth}
        height={bodyHeight}
        fill="#88131B"
        stroke="#450A0A"
        strokeWidth="1.4"
      />
      {/* Illuminated Golden Shoji Lattice Windows */}
      {Array.from({ length: winCount }, (_, i) => {
        const wx = startWinX + i * (winW + winGap);
        const wy = roofBottomY + 8;
        const wh = bodyHeight - 18;
        return (
          <g key={i} className="pagoda-window-glow">
            <rect
              x={wx}
              y={wy}
              width={winW}
              height={wh}
              rx="1.5"
              fill="#FDE047"
              stroke="#B45309"
              strokeWidth="1.2"
            />
            <line
              x1={wx + winW / 2}
              y1={wy}
              x2={wx + winW / 2}
              y2={wy + wh}
              stroke="#991B1B"
              strokeWidth="1.1"
            />
            <line
              x1={wx}
              y1={wy + wh * 0.48}
              x2={wx + winW}
              y2={wy + wh * 0.48}
              stroke="#991B1B"
              strokeWidth="1.1"
            />
          </g>
        );
      })}
      {/* Outer Crimson Columns */}
      <rect x={cx - halfBody} y={roofBottomY} width="7" height={bodyHeight} fill="#B91C1C" />
      <rect x={cx + halfBody - 7} y={roofBottomY} width="7" height={bodyHeight} fill="#B91C1C" />

      {/* Crimson Balcony Railing */}
      {hasBalcony && (
        <g>
          <rect
            x={cx - halfBody - 10}
            y={bodyBottomY - 11}
            width={bodyWidth + 20}
            height="11"
            fill="#DC2626"
            stroke="#7F1D1D"
            strokeWidth="1.2"
          />
          <line
            x1={cx - halfBody - 10}
            y1={bodyBottomY - 6}
            x2={cx + halfBody + 10}
            y2={bodyBottomY - 6}
            stroke="#FBBF24"
            strokeWidth="1.2"
          />
          <rect
            x={cx - halfBody - 12}
            y={bodyBottomY - 13}
            width={bodyWidth + 24}
            height="3"
            rx="1"
            fill="#F59E0B"
          />
        </g>
      )}

      {/* Swooping Curved Pagoda Roof with upturned eaves */}
      <path
        d={`M${cx - halfRoof - 14} ${roofBottomY - 6}
            Q${cx - halfRoof * 0.65} ${roofBottomY + 2}, ${cx - halfBody * 0.72} ${roofTopY}
            L${cx + halfBody * 0.72} ${roofTopY}
            Q${cx + halfRoof * 0.65} ${roofBottomY + 2}, ${cx + halfRoof + 14} ${roofBottomY - 6}
            Q${cx + halfRoof * 0.52} ${roofBottomY + 8}, ${cx} ${roofBottomY + 5}
            Q${cx - halfRoof * 0.52} ${roofBottomY + 8}, ${cx - halfRoof - 14} ${roofBottomY - 6} Z`}
        fill="#991B1B"
        stroke="#450A0A"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Golden Tile Ribs */}
      <g stroke="#FDE68A" strokeOpacity="0.65" strokeWidth="1.05" strokeLinecap="round">
        {ribs.map((r, idx) => (
          <line key={idx} x1={r.xTop} y1={roofTopY + 2} x2={r.xBottom} y2={roofBottomY + 3} />
        ))}
      </g>
      {/* Curved Eave Gold Trim & Finial Tips */}
      <path
        d={`M${cx - halfRoof - 14} ${roofBottomY - 6} Q${cx} ${roofBottomY + 9} ${cx + halfRoof + 14} ${roofBottomY - 6}`}
        stroke="#FBBF24"
        strokeWidth="2.1"
        strokeLinecap="round"
        fill="none"
      />
      <circle cx={cx - halfRoof - 14} cy={roofBottomY - 7} r="2.6" fill="#FDE047" />
      <circle cx={cx + halfRoof + 14} cy={roofBottomY - 7} r="2.6" fill="#FDE047" />
    </g>
  );
}

function FlankingCourtyardTree2D({
  x,
  y,
  flip = false,
}: {
  x: number;
  y: number;
  flip?: boolean;
}) {
  return (
    <g transform={`translate(${x}, ${y}) scale(${flip ? -1 : 1}, 1)`}>
      {/* Golden ornamental courtyard boulder */}
      <path
        d="M-38 0 C-36 -26, -18 -38, -2 -28 C6 -22, 10 -10, 12 0 Z"
        fill="#D97706"
        stroke="#78350F"
        strokeWidth="1.3"
      />
      <path
        d="M-28 -2 C-26 -18, -15 -26, -5 -19 C1 -15, 4 -8, 5 -2 Z"
        fill="#F59E0B"
        fillOpacity="0.55"
      />
      {/* Sculpted crimson courtyard bonsai trunk */}
      <path
        d="M4 0 C6 -24, 2 -46, -6 -66 C-12 -82, -16 -92, -10 -106 L2 -106 C-2 -88, 6 -72, 14 -56 C20 -42, 20 -20, 22 0 Z"
        fill="#7F1D1D"
        stroke="#450A0A"
        strokeWidth="1.2"
      />
      <path d="M4 -64 C-14 -72, -30 -74, -44 -72" stroke="#7F1D1D" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M12 -74 C28 -84, 42 -86, 56 -82" stroke="#7F1D1D" strokeWidth="4" strokeLinecap="round" />
      {/* Crimson-peach blossom foliage clouds */}
      <g fill="#E11D48" stroke="#FDA4AF" strokeOpacity="0.7" strokeWidth="1">
        <ellipse cx="-42" cy="-76" rx="28" ry="12" />
        <ellipse cx="-16" cy="-104" rx="34" ry="14" />
        <ellipse cx="14" cy="-118" rx="30" ry="13" />
        <ellipse cx="44" cy="-86" rx="30" ry="13" />
        <ellipse cx="8" cy="-88" rx="38" ry="14" />
      </g>
      <g fill="#FB7185" fillOpacity="0.65">
        <ellipse cx="-44" cy="-80" rx="18" ry="6" />
        <ellipse cx="14" cy="-122" rx="20" ry="7" />
        <ellipse cx="46" cy="-90" rx="18" ry="6" />
      </g>
    </g>
  );
}

/**
 * Pure transparent-background, watermark-free 5-tier crimson & gold Pagoda ("An Lạc Tự")
 * inspired by traditional East Asian tiered temple architecture, sized boldly & harmoniously.
 */
export function HomePagodaArt() {
  return (
    <div className="relative w-full max-w-[540px] flex justify-center select-none">
      {/* Warm golden spiritual radiance behind the pagoda */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-6 rounded-full bg-[radial-gradient(circle,rgba(251,191,36,0.24)_0%,rgba(225,29,72,0.12)_55%,transparent_76%)] blur-2xl"
      />

      <svg
        viewBox="0 0 640 600"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="Ngôi chùa cổ kính năm tầng An Lạc Tự rực rỡ ánh vàng"
        className="relative z-10 w-full h-auto drop-shadow-[0_20px_36px_rgba(0,0,0,0.72)] overflow-visible"
      >
        {/* Ground Shadow under Stone Terrace */}
        <ellipse cx="320" cy="574" rx="276" ry="14" fill="#070204" fillOpacity="0.72" />

        {/* Flanking Ornamental Crimson Courtyard Trees & Amber Boulders */}
        <FlankingCourtyardTree2D x={122} y={564} />
        <FlankingCourtyardTree2D x={518} y={564} flip />

        {/* Stone Terrace Base ("Nền đá tam cấp") */}
        <rect
          x="130"
          y="534"
          width="380"
          height="34"
          rx="2"
          fill="#64748B"
          stroke="#1E293B"
          strokeWidth="1.5"
        />
        <rect x="124" y="528" width="392" height="8" rx="1.5" fill="#CBD5E1" stroke="#334155" strokeWidth="1.2" />
        {/* Stone block grid */}
        <g stroke="#334155" strokeOpacity="0.55" strokeWidth="1">
          <line x1="184" y1="536" x2="184" y2="568" />
          <line x1="238" y1="536" x2="238" y2="568" />
          <line x1="402" y1="536" x2="402" y2="568" />
          <line x1="456" y1="536" x2="456" y2="568" />
        </g>

        {/* Courtyard Crimson Railings Left & Right */}
        <g stroke="#7F1D1D" strokeWidth="1.2">
          <rect x="132" y="502" width="66" height="26" fill="none" />
          <rect x="130" y="500" width="70" height="5" fill="#DC2626" />
          <rect x="130" y="514" width="70" height="4" fill="#B91C1C" />
          <rect x="148" y="504" width="5" height="24" fill="#B91C1C" />
          <rect x="168" y="504" width="5" height="24" fill="#B91C1C" />
          <rect x="188" y="497" width="7" height="31" fill="#DC2626" />

          <rect x="442" y="502" width="66" height="26" fill="none" />
          <rect x="440" y="500" width="70" height="5" fill="#DC2626" />
          <rect x="440" y="514" width="70" height="4" fill="#B91C1C" />
          <rect x="445" y="497" width="7" height="31" fill="#DC2626" />
          <rect x="467" y="504" width="5" height="24" fill="#B91C1C" />
          <rect x="487" y="504" width="5" height="24" fill="#B91C1C" />
        </g>

        {/* Ground Floor Sanctuary Hall (Tier 1 Base) */}
        <rect
          x="198"
          y="446"
          width="244"
          height="82"
          fill="#88131B"
          stroke="#450A0A"
          strokeWidth="1.5"
        />
        {/* Golden Horizontal Plaques under Roof */}
        <rect x="218" y="449" width="52" height="14" rx="1" fill="#FDE68A" stroke="#92400E" strokeWidth="1" />
        <rect x="294" y="449" width="52" height="14" rx="1" fill="#FBBF24" stroke="#7F1D1D" strokeWidth="1.2" />
        <rect x="370" y="449" width="52" height="14" rx="1" fill="#FDE68A" stroke="#92400E" strokeWidth="1" />

        {/* Flanking Bright Shoji Sanctuary Doors */}
        <g>
          <rect x="218" y="470" width="46" height="46" fill="#FEF3C7" stroke="#7F1D1D" strokeWidth="1.5" />
          <line x1="241" y1="470" x2="241" y2="516" stroke="#991B1B" strokeWidth="1.4" />
          <line x1="218" y1="492" x2="264" y2="492" stroke="#991B1B" strokeWidth="1.2" />

          <rect x="376" y="470" width="46" height="46" fill="#FEF3C7" stroke="#7F1D1D" strokeWidth="1.5" />
          <line x1="399" y1="470" x2="399" y2="516" stroke="#991B1B" strokeWidth="1.4" />
          <line x1="376" y1="492" x2="422" y2="492" stroke="#991B1B" strokeWidth="1.2" />
        </g>

        {/* Central Double Temple Entrance Doors */}
        <rect x="284" y="468" width="72" height="60" fill="#451A1D" stroke="#F59E0B" strokeWidth="1.5" />
        <line x1="320" y1="468" x2="320" y2="528" stroke="#1E1B18" strokeWidth="2" />
        <circle cx="312" cy="498" r="2.6" fill="#FDE047" />
        <circle cx="328" cy="498" r="2.6" fill="#FDE047" />

        {/* Ground Floor Columns */}
        <rect x="198" y="446" width="11" height="82" fill="#B91C1C" />
        <rect x="271" y="446" width="10" height="82" fill="#B91C1C" />
        <rect x="359" y="446" width="10" height="82" fill="#B91C1C" />
        <rect x="431" y="446" width="11" height="82" fill="#B91C1C" />

        {/* Ground Floor Curved Roof (Bottom Main Eave) */}
        <path
          d="M150 440 Q218 450 236 404 L404 404 Q422 450 490 440 Q416 458 320 454 Q224 458 150 440 Z"
          fill="#991B1B"
          stroke="#450A0A"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <g stroke="#FDE68A" strokeOpacity="0.65" strokeWidth="1.1">
          {Array.from({ length: 24 }, (_, idx) => {
            const t = idx / 23;
            const xb = 164 + t * 312;
            const xt = 240 + t * 160;
            return <line key={idx} x1={xt} y1="406" x2={xb} y2="447" />;
          })}
        </g>
        <path
          d="M150 440 Q320 458 490 440"
          stroke="#FBBF24"
          strokeWidth="2.4"
          strokeLinecap="round"
          fill="none"
        />
        <circle cx="150" cy="439" r="3" fill="#FDE047" />
        <circle cx="490" cy="439" r="3" fill="#FDE047" />

        {/* Center Stone Staircase ("Bậc tam cấp") */}
        <path
          d="M276 528 L364 528 L376 572 L264 572 Z"
          fill="#E2E8F0"
          stroke="#334155"
          strokeWidth="1.4"
        />
        <g stroke="#64748B" strokeWidth="1.2">
          <line x1="274" y1="536" x2="366" y2="536" />
          <line x1="272" y1="544" x2="368" y2="544" />
          <line x1="270" y1="552" x2="370" y2="552" />
          <line x1="268" y1="560" x2="372" y2="560" />
          <line x1="266" y1="567" x2="374" y2="567" />
        </g>

        {/* Tiers 2 to 5 Ascending Pagoda Stories */}
        <PagodaTier y={356} roofWidth={268} bodyWidth={184} bodyHeight={52} roofHeight={42} />
        <PagodaTier y={272} roofWidth={236} bodyWidth={154} bodyHeight={46} roofHeight={38} />
        <PagodaTier y={194} roofWidth={204} bodyWidth={128} bodyHeight={44} roofHeight={36} />
        <PagodaTier y={120} roofWidth={172} bodyWidth={102} bodyHeight={40} roofHeight={34} />

        {/* Top Crowning Roof & Golden Finial Spire ("Bảo tháp đỉnh chùa") */}
        <path
          d="M222 86 Q272 94 311 48 L329 48 Q368 94 418 86 Q368 100 320 98 Q272 100 222 86 Z"
          fill="#991B1B"
          stroke="#450A0A"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <g stroke="#FDE68A" strokeOpacity="0.65" strokeWidth="1">
          {Array.from({ length: 13 }, (_, idx) => {
            const t = idx / 12;
            const xb = 234 + t * 172;
            const xt = 312 + t * 16;
            return <line key={idx} x1={xt} y1="50" x2={xb} y2="91" />;
          })}
        </g>
        <path d="M222 86 Q320 100 418 86" stroke="#FBBF24" strokeWidth="2.1" fill="none" />

        {/* Sacred Gold Pedestal & Crimson-Gold Spire Finial */}
        <rect x="309" y="42" width="22" height="9" rx="1.5" fill="#FACC15" stroke="#92400E" strokeWidth="1.2" />
        <line x1="320" y1="6" x2="320" y2="42" stroke="#DC2626" strokeWidth="3.2" strokeLinecap="round" />
        {[36, 30, 24, 18, 13].map((ry) => (
          <line
            key={ry}
            x1={320 - 8}
            y1={ry}
            x2={320 + 8}
            y2={ry}
            stroke="#FBBF24"
            strokeWidth="2"
            strokeLinecap="round"
          />
        ))}
        <circle cx="320" cy="6" r="3" fill="#FEF08A" stroke="#DC2626" strokeWidth="1" />
      </svg>
    </div>
  );
}
