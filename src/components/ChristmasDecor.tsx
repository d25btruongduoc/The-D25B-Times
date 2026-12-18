import { useMemo } from 'react';

interface SantaHatProps {
  className?: string;
  title?: string;
}

/**
 * Crisp layered vector Santa hat whose fluffy brim is centered horizontally (x=6..52, center=29)
 * so it perches cleanly and symmetrically over the circular D25B crest.
 */
export function SantaHat({ className = '', title }: SantaHatProps) {
  return (
    <svg
      viewBox="0 0 64 42"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden={title ? undefined : true}
      role={title ? 'img' : undefined}
      aria-label={title}
      className={className}
    >
      {/* Soft contact shadow under brim */}
      <ellipse cx="29" cy="36.5" rx="23" ry="3.8" fill="#020617" fillOpacity="0.48" />

      {/* Main crimson velvet body rising symmetrically then curving gently right */}
      <path
        d="M8.5 31C11 13.5 22 3 34 3C43.5 3 52 9.5 55.5 20.5C56.4 23.2 54.4 25 51.8 23.8C48.2 22.1 44.5 18.8 39.8 18.6C39.2 23 43.2 27.2 48.2 30.8L8.5 31Z"
        fill="#DC2626"
      />
      {/* Deeper crimson fold shading */}
      <path
        d="M28 30.8C30.2 21.8 34.4 17.6 39.8 18.6C44.5 18.8 48.2 22.1 51.8 23.8C54.2 24.9 56 23.5 55.5 20.6C51 14 43.8 10.6 35.8 12.2C27.2 13.9 23.5 21.8 22.2 30.8H28Z"
        fill="#991B1B"
        fillOpacity="0.72"
      />
      {/* Warm velvet highlight along left crown */}
      <path
        d="M14.2 27.4C16.2 16 23.4 7.8 32.8 6.4C27.6 9.8 21.6 17.5 19.6 27.4H14.2Z"
        fill="#FCA5A5"
        fillOpacity="0.44"
      />
      {/* Delicate golden trim stitch */}
      <path
        d="M12.2 29.8C22 27.2 36.2 27.2 46.8 29.8"
        stroke="#FDE68A"
        strokeOpacity="0.38"
        strokeWidth="0.9"
        strokeLinecap="round"
      />

      {/* Fluffy white fur brim spanning evenly across x=5..53 (center=29) */}
      <path
        d="M5.5 32.4C4.8 29.4 7.8 27 11.2 27.8C13.6 25.4 18 25.2 21 27C24 24.8 29 24.8 32.2 26.8C35.2 25 39.8 25.2 42.6 27.2C45.8 25.6 49.6 26.8 51.2 29.4C53.6 30 54 33 52.2 35C50.2 37.2 46.8 37.6 44 36.4C40.8 38.4 36 38.4 32.6 36.6C29.4 38.6 24.4 38.6 21 36.6C17.6 38.4 12.8 38.2 10 36.2C7.2 36.8 5.8 34.8 5.5 32.4Z"
        fill="#F8FAFC"
      />
      {/* Soft cool-cream underside shadow on fur brim */}
      <path
        d="M9.8 35.6C12.8 37.4 17.6 37.6 21 35.8C24.4 37.8 29.4 37.8 32.6 35.8C36 37.6 40.8 37.6 44 35.6C46.8 36.8 49.8 36.4 51.8 34.4C51.6 36 47.6 37.8 44 36.4C40.8 38.4 36 38.4 32.6 36.6C29.4 38.6 24.4 38.6 21 36.6C17.6 38.4 12.8 38.2 10 36.2C9.6 36.2 9.4 35.9 9.8 35.6Z"
        fill="#CBD5E1"
        fillOpacity="0.88"
      />

      {/* Fluffy drooping pom-pom */}
      <circle cx="55.8" cy="24.2" r="5.3" fill="#F8FAFC" />
      <path
        d="M52.4 28.2C54.8 30.2 59.4 29.6 60.6 26.2C59.8 27.6 58 28.6 56 28.6C54.5 28.6 53.3 28.5 52.4 28.2Z"
        fill="#CBD5E1"
      />
      <circle cx="54" cy="22.4" r="1.4" fill="#FFFFFF" fillOpacity="0.95" />
    </svg>
  );
}

/**
 * Tiny holly leaf & crimson berry sprig for seasonal headings.
 */
export function HollyAccent({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M15 13C10 7 4 6 1.5 9.5C3.5 11.5 3.8 14.5 1.8 16.5C5.2 18.5 10.5 17.5 15 13Z"
        fill="#059669"
      />
      <path
        d="M17 13C22 7 28 6 30.5 9.5C28.5 11.5 28.2 14.5 30.2 16.5C26.8 18.5 21.5 17.5 17 13Z"
        fill="#047857"
      />
      <path d="M14.5 13C10.5 11.5 6.5 11.8 3.5 13" stroke="#6EE7B7" strokeOpacity="0.45" strokeWidth="0.9" />
      <path d="M17.5 13C21.5 11.5 25.5 11.8 28.5 13" stroke="#6EE7B7" strokeOpacity="0.35" strokeWidth="0.9" />
      <circle cx="13.8" cy="14" r="2.7" fill="#DC2626" />
      <circle cx="18.2" cy="14" r="2.7" fill="#B91C1C" />
      <circle cx="16" cy="10.8" r="2.9" fill="#EF4444" />
      <circle cx="15.1" cy="9.8" r="0.9" fill="#FECACA" />
      <circle cx="13" cy="13.2" r="0.7" fill="#FECACA" />
      <circle cx="17.5" cy="13.2" r="0.7" fill="#FCA5A5" />
    </svg>
  );
}

/**
 * Delicate pine branch garland with subtle baubles and a golden star for the masthead corner.
 */
export function PineBranchCorner({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 260 88"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      {/* Sweeping pine stems */}
      <path
        d="M262 8C212 18 168 30 118 22C86 17 60 8 38 3"
        stroke="#065F46"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <path
        d="M248 20C218 34 188 44 148 42"
        stroke="#065F46"
        strokeWidth="2.5"
        strokeLinecap="round"
      />

      {/* Pine needle clusters */}
      <g stroke="#10B981" strokeOpacity="0.6" strokeWidth="1.6" strokeLinecap="round">
        <path d="M235 12L224 2M235 12L242 1M235 12L222 22M235 12L246 23" />
        <path d="M208 18L196 6M208 18L214 5M208 18L195 29M208 18L218 31" />
        <path d="M180 23L168 10M180 23L188 9M180 23L168 35M180 23L192 37" />
        <path d="M150 25L138 12M150 25L158 11M150 25L139 38M150 25L162 38" />
        <path d="M118 22L106 10M118 22L125 8M118 22L108 34M118 22L128 35" />
        <path d="M88 16L76 5M88 16L95 3M88 16L78 27M88 16L98 26" />
        <path d="M60 9L49 1M60 9L53 19M60 9L69 18" />
        <path d="M214 33L204 44M214 33L224 44M188 41L176 52M188 41L198 53M160 42L148 52M160 42L170 54" />
      </g>

      {/* Darker pine needle depth layer */}
      <g stroke="#047857" strokeOpacity="0.85" strokeWidth="1.5" strokeLinecap="round">
        <path d="M222 15L210 8M222 15L234 7M195 21L183 14M195 21L205 13M166 25L154 18M166 25L176 17M134 24L122 16M134 24L144 15M102 19L90 12M102 19L112 11" />
      </g>

      {/* Short hanging strings so ornaments stay well above the address text */}
      <line x1="210" y1="20" x2="210" y2="48" stroke="#FDE68A" strokeOpacity="0.65" strokeWidth="1" />
      <line x1="152" y1="26" x2="152" y2="57" stroke="#FDE68A" strokeOpacity="0.65" strokeWidth="1" />
      <line x1="100" y1="18" x2="100" y2="44" stroke="#FDE68A" strokeOpacity="0.65" strokeWidth="1" />

      {/* Right crimson bauble */}
      <rect x="206.5" y="45" width="7" height="4" rx="1" fill="#FBBF24" />
      <circle cx="210" cy="57" r="9.5" fill="#DC2626" />
      <circle cx="206.8" cy="53.8" r="2.5" fill="#FCA5A5" fillOpacity="0.55" />
      <path d="M202 58C205 61 215 61 218 58" stroke="#FDE68A" strokeOpacity="0.65" strokeWidth="1.1" />

      {/* Center golden star ornament */}
      <g transform="translate(152 67)">
        <path
          d="M0 -10L2.8 -3.3L10 -2.8L4.6 1.9L6.3 8.9L0 5.1L-6.3 8.9L-4.6 1.9L-10 -2.8L-2.8 -3.3Z"
          fill="#FBBF24"
          className="christmas-bulb-slow"
        />
        <circle cx="0" cy="0" r="2.5" fill="#FEF3C7" />
      </g>

      {/* Left emerald/gold bauble */}
      <rect x="97" y="41" width="6" height="3.5" rx="1" fill="#FBBF24" />
      <circle cx="100" cy="51.5" r="7.5" fill="#059669" />
      <circle cx="97.5" cy="49" r="2.1" fill="#A7F3D0" fillOpacity="0.55" />
      <circle cx="100" cy="51.5" r="1.3" fill="#FDE68A" fillOpacity="0.7" />

      {/* Festive red berry dots tucked in pine */}
      <circle cx="174" cy="22" r="2.5" fill="#EF4444" />
      <circle cx="179" cy="25" r="2.3" fill="#DC2626" />
      <circle cx="175.5" cy="27.5" r="2.2" fill="#B91C1C" />
      <circle cx="229" cy="14" r="2.3" fill="#EF4444" />
      <circle cx="233.5" cy="16.5" r="2.1" fill="#DC2626" />
    </svg>
  );
}

const GARLAND_BULBS = [
  { x: 4, color: '#EF4444', glow: 'rgba(239,68,68,0.75)', delay: '0s', dur: '2.6s' },
  { x: 10, color: '#FBBF24', glow: 'rgba(251,191,36,0.75)', delay: '0.6s', dur: '3.1s' },
  { x: 16, color: '#10B981', glow: 'rgba(16,185,129,0.75)', delay: '1.1s', dur: '2.8s' },
  { x: 22, color: '#E0F2FE', glow: 'rgba(224,242,254,0.8)', delay: '0.3s', dur: '3.4s' },
  { x: 28, color: '#EF4444', glow: 'rgba(239,68,68,0.75)', delay: '1.5s', dur: '2.7s' },
  { x: 34, color: '#FBBF24', glow: 'rgba(251,191,36,0.75)', delay: '0.9s', dur: '3.2s' },
  { x: 40, color: '#10B981', glow: 'rgba(16,185,129,0.75)', delay: '0.2s', dur: '2.9s' },
  { x: 46, color: '#EF4444', glow: 'rgba(239,68,68,0.75)', delay: '1.3s', dur: '3.0s' },
  { x: 52, color: '#E0F2FE', glow: 'rgba(224,242,254,0.8)', delay: '0.5s', dur: '3.5s' },
  { x: 58, color: '#FBBF24', glow: 'rgba(251,191,36,0.75)', delay: '1.7s', dur: '2.6s' },
  { x: 64, color: '#10B981', glow: 'rgba(16,185,129,0.75)', delay: '0.8s', dur: '3.3s' },
  { x: 70, color: '#EF4444', glow: 'rgba(239,68,68,0.75)', delay: '0.1s', dur: '2.8s' },
  { x: 76, color: '#FBBF24', glow: 'rgba(251,191,36,0.75)', delay: '1.2s', dur: '3.1s' },
  { x: 82, color: '#E0F2FE', glow: 'rgba(224,242,254,0.8)', delay: '0.4s', dur: '2.9s' },
  { x: 88, color: '#10B981', glow: 'rgba(16,185,129,0.75)', delay: '1.6s', dur: '3.4s' },
  { x: 94, color: '#EF4444', glow: 'rgba(239,68,68,0.75)', delay: '0.7s', dur: '2.7s' },
];

/**
 * Slim scalloped Christmas fairy light strand rendered inside its own non-overlapping bottom row
 * of the sticky header so glowing bulbs never cover page text beneath (e.g. "P. Sài Gòn").
 */
export function ChristmasStringLights() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none relative w-full h-3 overflow-hidden bg-[#060B13]/95 border-t border-slate-800/50 select-none"
    >
      <svg
        viewBox="0 0 100 12"
        preserveAspectRatio="none"
        className="w-full h-full block"
      >
        <path
          d="M0 1.5 Q 12.5 8 25 2 T 50 2 T 75 2 T 100 2"
          fill="none"
          stroke="#1E293B"
          strokeWidth="0.7"
        />
      </svg>
      {GARLAND_BULBS.map((bulb, idx) => (
        <span
          key={bulb.x}
          className="christmas-bulb absolute top-[2px] rounded-full"
          style={{
            left: `${bulb.x}%`,
            width: idx % 2 === 0 ? '4.5px' : '3.8px',
            height: idx % 2 === 0 ? '5.5px' : '4.8px',
            backgroundColor: bulb.color,
            boxShadow: `0 0 6px 0.8px ${bulb.glow}`,
            animationDuration: bulb.dur,
            animationDelay: bulb.delay,
            transform: `translateX(-50%) translateY(${idx % 4 === 1 || idx % 4 === 2 ? '2px' : '0px'})`,
          }}
        />
      ))}
    </div>
  );
}

/**
 * Playful interactive snowman that automatically hops out sideways from the right screen edge
 * to wave hello near the "Trợ lí tìm kiếm" corner. Clicking it makes it duck completely away
 * behind the edge, leaving a cute tiny peeking tab to call it back anytime.
 */
export function CuteSnowmanWidget({
  isHidden,
  onToggleHidden,
}: {
  isHidden: boolean;
  onToggleHidden: () => void;
}) {
  return (
    <div className="fixed right-0 bottom-[74px] sm:bottom-[84px] z-40 flex items-center justify-end pointer-events-none select-none">
      {!isHidden ? (
        <button
          type="button"
          onClick={onToggleHidden}
          title="Bấm để người tuyết trốn đi"
          aria-label="Bấm để người tuyết trốn đi"
          className="christmas-snowman-peek group pointer-events-auto relative flex items-center justify-end w-[88px] h-[94px] sm:w-[98px] sm:h-[104px] pr-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-l-2xl"
        >
          {/* Cute greeting speech bubble appearing when snowman pops out or on hover */}
          <span
            aria-hidden="true"
            className="christmas-greeting-bubble pointer-events-none absolute top-1 -left-16 sm:-left-20 whitespace-nowrap px-2.5 py-1 rounded-xl rounded-br-sm bg-[#0E172A]/95 border border-amber-300/50 text-[11px] font-semibold text-amber-100 shadow-lg"
          >
            Chào D25B!
          </span>

          {/* Click hint only on hover */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-5 right-2 whitespace-nowrap px-2 py-0.5 rounded-md bg-[#0E172A]/95 border border-slate-700 text-[10px] font-medium text-slate-200 shadow opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-150"
          >
            Bấm để trốn
          </span>

          <svg
            viewBox="0 0 88 94"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className="w-full h-full drop-shadow-[-4px_6px_12px_rgba(2,6,23,0.7)]"
          >
            {/* Waving left twig arm reaching out toward user */}
            <path
              d="M28 54L11 40M17 46L9 35M16 46L6 45"
              stroke="#78350F"
              strokeWidth="3"
              strokeLinecap="round"
              className="christmas-arm-wave-left"
            />
            {/* Right twig arm tucked toward edge */}
            <path
              d="M66 56L81 48M75 51L82 43"
              stroke="#78350F"
              strokeWidth="2.8"
              strokeLinecap="round"
            />

            {/* Lower body snowball hugging right edge */}
            <circle cx="48" cy="67" r="22.5" fill="#F8FAFC" />
            <path
              d="M31 80C37.5 87.5 58.5 87.5 65 80C60.5 84.8 54.5 87 48 87C41.5 87 35.5 84.8 31 80Z"
              fill="#CBD5E1"
            />
            {/* Cozy coal buttons */}
            <circle cx="45" cy="64" r="2.3" fill="#1E293B" />
            <circle cx="44" cy="73" r="2.3" fill="#1E293B" />

            {/* Head snowball leaning playfully left */}
            <circle cx="45" cy="36" r="17" fill="#F8FAFC" />
            <path
              d="M32 45C36.5 50.8 53.5 50.8 58 45C54 48.6 49.6 50.2 45 50.2C40.4 50.2 36 48.6 32 45Z"
              fill="#CBD5E1"
            />

            {/* Sparkling eyes looking toward the viewer */}
            <circle cx="38" cy="33" r="2.3" fill="#0F172A" />
            <circle cx="38.7" cy="32.1" r="0.8" fill="#FFFFFF" />
            <circle cx="49.5" cy="33.5" r="2.3" fill="#0F172A" />
            <circle cx="50.2" cy="32.6" r="0.8" fill="#FFFFFF" />

            {/* Rosy winter cheeks */}
            <ellipse cx="33.5" cy="38.4" rx="3.4" ry="2.1" fill="#FDA4AF" fillOpacity="0.9" />
            <ellipse cx="54" cy="39" rx="3.4" ry="2.1" fill="#FDA4AF" fillOpacity="0.9" />

            {/* Cute carrot nose pointing cheerily left-forward */}
            <path d="M43 36.2L29.5 39.2L43 41.2Z" fill="#F97316" />
            <path d="M40.5 37.5L34 38.9" stroke="#FED7AA" strokeWidth="1" strokeLinecap="round" />

            {/* Joyful big smile */}
            <path
              d="M38.5 43.4C41.2 46.2 47.6 46.4 50.5 43.8"
              stroke="#334155"
              strokeWidth="1.7"
              strokeLinecap="round"
            />

            {/* Cozy knitted crimson scarf with tail */}
            <path
              d="M29.5 49.5C35.5 54.6 54.5 54.8 61 49.8C62.8 51.8 62.6 55.8 59.8 57.2C53 60.4 37.2 60.2 30.8 57C28 55.6 27.8 51.6 29.5 49.5Z"
              fill="#DC2626"
            />
            <path d="M35.5 56L28.5 72.5L36 74.2L42.2 57.4Z" fill="#B91C1C" />
            <path d="M34 55H56.5" stroke="#FDE68A" strokeOpacity="0.58" strokeWidth="1.3" strokeDasharray="3 3" />
            <path d="M30 69.5L36.5 71" stroke="#FDE68A" strokeOpacity="0.6" strokeWidth="1.3" />

            {/* Jaunty dark top hat with crimson ribbon & holly */}
            <g transform="rotate(-11 45 20)">
              <rect x="26" y="18.5" width="38" height="5" rx="2.5" fill="#1E293B" />
              <rect x="33" y="3" width="24" height="17.5" rx="3.2" fill="#0F172A" />
              <rect x="33" y="13.8" width="24" height="4.8" fill="#DC2626" />
              <circle cx="38" cy="16" r="2.2" fill="#EF4444" />
              <circle cx="41" cy="17" r="1.7" fill="#B91C1C" />
              <path d="M37.5 15L33 12.2L35 16.5Z" fill="#10B981" />
              <path d="M30 18.6C35 17.8 39 18.8 42.5 18.5" stroke="#F8FAFC" strokeWidth="1.7" strokeLinecap="round" />
            </g>
          </svg>
        </button>
      ) : (
        <button
          type="button"
          onClick={onToggleHidden}
          title="Gọi người tuyết nhảy ra chào"
          aria-label="Gọi người tuyết nhảy ra chào"
          className="group pointer-events-auto relative flex items-center justify-center w-9 h-12 rounded-l-xl bg-[#0E172A]/90 hover:bg-[#15223D] border border-r-0 border-slate-700/90 hover:border-amber-300/65 shadow-lg transition-all hover:w-11 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-7 right-1 whitespace-nowrap px-2 py-0.5 rounded-md bg-[#0E172A]/95 border border-amber-300/40 text-[10px] font-medium text-amber-100 shadow-lg opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-150"
          >
            Gọi mình ra!
          </span>
          {/* Tiny sideways peeking snowman eye & carrot nose from right edge */}
          <svg
            viewBox="0 0 28 40"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className="w-7 h-10 ml-auto"
          >
            <g transform="rotate(-14 18 18)">
              <rect x="8" y="8" width="20" height="3.5" rx="1.7" fill="#1E293B" />
              <rect x="13" y="0.5" width="14" height="9" rx="2" fill="#0F172A" />
              <rect x="13" y="6.2" width="14" height="2.4" fill="#DC2626" />
            </g>
            <circle cx="20" cy="23" r="11" fill="#F8FAFC" />
            <circle cx="15" cy="20.5" r="1.7" fill="#0F172A" />
            <circle cx="15.5" cy="19.9" r="0.6" fill="#FFFFFF" />
            <path d="M16 23.2L6.5 25.5L16 27Z" fill="#F97316" />
            <ellipse cx="14.5" cy="28" rx="2" ry="1.2" fill="#FDA4AF" fillOpacity="0.85" />
          </svg>
        </button>
      )}
    </div>
  );
}

interface FlakeSpec {
  id: number;
  leftPct: number;
  size: number;
  duration: number;
  delay: number;
  opacity: number;
  drift: 'a' | 'b';
  isCrystal: boolean;
}

/**
 * Gentle fixed snowfall overlay across the winter night sky.
 * Strictly pointer-events-none and hidden under prefers-reduced-motion.
 */
export function SnowfallOverlay({ enabled }: { enabled: boolean }) {
  const flakes = useMemo<FlakeSpec[]>(() => {
    const list: FlakeSpec[] = [];
    const total = 28;
    for (let i = 0; i < total; i += 1) {
      // Deterministic pseudo-random distribution so snowflakes look organic with zero flicker
      const seed = (i * 37 + 13) % 100;
      const leftPct = ((i * 19.3 + (seed % 7) * 3.1) % 98) + 1;
      const isCrystal = i % 5 === 0;
      const size = isCrystal ? 11 + (i % 4) * 2.5 : 3 + (i % 4) * 1.3;
      const duration = 12 + ((i * 7) % 14);
      const delay = -((i * 3.7) % duration);
      const opacity = isCrystal ? 0.28 + (i % 3) * 0.1 : 0.24 + (i % 4) * 0.12;
      list.push({
        id: i,
        leftPct,
        size,
        duration,
        delay,
        opacity,
        drift: i % 2 === 0 ? 'a' : 'b',
        isCrystal,
      });
    }
    return list;
  }, []);

  if (!enabled) return null;

  return (
    <div
      aria-hidden="true"
      className="christmas-snowfall fixed inset-0 z-30 pointer-events-none overflow-hidden select-none"
    >
      {flakes.map((flake) => (
        <span
          key={flake.id}
          className={flake.drift === 'a' ? 'christmas-flake-a' : 'christmas-flake-b'}
          style={{
            position: 'absolute',
            top: '-24px',
            left: `${flake.leftPct}%`,
            width: `${flake.size}px`,
            height: `${flake.size}px`,
            opacity: flake.opacity,
            animationDuration: `${flake.duration}s`,
            animationDelay: `${flake.delay}s`,
          }}
        >
          {flake.isCrystal ? (
            <svg viewBox="0 0 24 24" fill="none" className="w-full h-full text-sky-100">
              <path
                d="M12 2V22M2 12H22M4.9 4.9L19.1 19.1M19.1 4.9L4.9 19.1M12 5L9.5 3M12 5L14.5 3M12 19L9.5 21M12 19L14.5 21M5 12L3 9.5M5 12L3 14.5M19 12L21 9.5M19 12L21 14.5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          ) : (
            <span className="block w-full h-full rounded-full bg-slate-100 shadow-[0_0_6px_rgba(226,232,240,0.65)]" />
          )}
        </span>
      ))}
    </div>
  );
}
