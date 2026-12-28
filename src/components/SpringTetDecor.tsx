import { useMemo } from 'react';

interface NonLaHatProps {
  className?: string;
  title?: string;
}

/**
 * Clean flat 2D Vietnamese conical hat (Non La) emblem with woven bamboo ribs,
 * concentric stitching, crimson ribbon strap, and golden Hoa Mai flower.
 * Zero internal shadow so it merges directly onto the D25B circular logo.
 */
export function NonLaHat({ className = '', title }: NonLaHatProps) {
  return (
    <svg
      viewBox="0 0 68 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden={title ? undefined : true}
      role={title ? 'img' : undefined}
      aria-label={title}
      className={className}
    >
      {/* Flat 2D crimson silk strap ribbons hugging the brim edges */}
      <path
        d="M17.5 29.5C15.5 33.2 14.5 36 16.5 38"
        stroke="#E11D48"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        d="M50.5 29.5C52.5 33.2 53.5 36 51.5 38"
        stroke="#E11D48"
        strokeWidth="2.1"
        strokeLinecap="round"
      />

      {/* Crisp flat 2D conical palm-leaf silhouette */}
      <path
        d="M5.5 29.5L32.4 4.8C33.3 4 34.7 4 35.6 4.8L62.5 29.5C52 32.6 16 32.6 5.5 29.5Z"
        fill="#FDE68A"
        stroke="#D97706"
        strokeWidth="1.35"
        strokeLinejoin="round"
      />

      {/* Flat two-tone geometric facet without drop shadows */}
      <path
        d="M34 4.4L62.5 29.5C55 31.6 45 32.2 35.5 32.2L34 4.4Z"
        fill="#FBBF24"
        fillOpacity="0.45"
      />

      {/* Radiating bamboo ribs */}
      <g stroke="#B45309" strokeOpacity="0.45" strokeWidth="0.85">
        <line x1="34" y1="5" x2="15" y2="30.5" />
        <line x1="34" y1="5" x2="24" y2="31.5" />
        <line x1="34" y1="5" x2="34" y2="31.8" />
        <line x1="34" y1="5" x2="44" y2="31.5" />
        <line x1="34" y1="5" x2="53" y2="30.5" />
      </g>

      {/* Concentric stitching arcs */}
      <path
        d="M25.5 13C30 14.1 38 14.1 42.5 13"
        stroke="#B45309"
        strokeOpacity="0.42"
        strokeWidth="0.85"
      />
      <path
        d="M18.5 19.8C27 21.5 41 21.5 49.5 19.8"
        stroke="#B45309"
        strokeOpacity="0.42"
        strokeWidth="0.85"
      />
      <path
        d="M11.5 25.6C24 27.9 44 27.9 56.5 25.6"
        stroke="#B45309"
        strokeOpacity="0.45"
        strokeWidth="0.9"
      />

      {/* Flat crimson conical peak & brim border */}
      <path
        d="M31.6 6L34 3.8L36.4 6C35.2 6.5 32.8 6.5 31.6 6Z"
        fill="#DC2626"
      />
      <path
        d="M6.5 29.5C17 32.3 51 32.3 61.5 29.5"
        stroke="#B45309"
        strokeWidth="1.25"
        strokeLinecap="round"
      />

      {/* Flat golden Hoa Mai pinned neatly on right brim */}
      <g transform="translate(49.5 24.5)">
        <circle cx="0" cy="-2.7" r="2" fill="#F59E0B" />
        <circle cx="2.6" cy="-0.9" r="2" fill="#FBBF24" />
        <circle cx="1.6" cy="2.2" r="2" fill="#F59E0B" />
        <circle cx="-1.6" cy="2.2" r="2" fill="#FBBF24" />
        <circle cx="-2.6" cy="-0.9" r="2" fill="#F59E0B" />
        <circle cx="0" cy="0" r="1.15" fill="#DC2626" />
      </g>
    </svg>
  );
}

/**
 * Radiant 5-petal golden apricot blossom + crimson spring bud sprig for headings.
 */
export function SpringBlossomAccent({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <path d="M11 16C6 15 3 18 3.5 21C7 22 10.5 19.5 11 16Z" fill="#10B981" />
      <path d="M21 15.5C25.5 14 29 16 29 19.5C25.5 20.5 22 18.5 21 15.5Z" fill="#059669" />
      <g transform="translate(16 11.5)">
        <circle cx="0" cy="-4.6" r="3.5" fill="#FBBF24" />
        <circle cx="4.4" cy="-1.4" r="3.5" fill="#F59E0B" />
        <circle cx="2.7" cy="3.7" r="3.5" fill="#FBBF24" />
        <circle cx="-2.7" cy="3.7" r="3.5" fill="#F59E0B" />
        <circle cx="-4.4" cy="-1.4" r="3.5" fill="#FBBF24" />
        <circle cx="0" cy="0" r="2.1" fill="#FEF3C7" />
        <circle cx="0" cy="0" r="1" fill="#DC2626" />
      </g>
      <circle cx="7.5" cy="8.5" r="2.1" fill="#FB7185" />
      <circle cx="24.5" cy="9" r="1.9" fill="#F43F5E" />
    </svg>
  );
}

/**
 * Animated festive Tet fireworks burst sky accent rendered strictly in the masthead background.
 */
export function SpringFireworksBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {/* Left warm golden firework burst */}
      <svg
        viewBox="0 0 120 120"
        fill="none"
        className="spring-firework-a absolute -top-4 left-[14%] w-28 h-28 sm:w-36 sm:h-36 opacity-50"
      >
        <g stroke="#FBBF24" strokeLinecap="round" strokeWidth="1.6">
          <line x1="60" y1="12" x2="60" y2="30" />
          <line x1="60" y1="90" x2="60" y2="108" />
          <line x1="12" y1="60" x2="30" y2="60" />
          <line x1="90" y1="60" x2="108" y2="60" />
          <line x1="26" y1="26" x2="39" y2="39" />
          <line x1="81" y1="81" x2="94" y2="94" />
          <line x1="94" y1="26" x2="81" y2="39" />
          <line x1="39" y1="81" x2="26" y2="94" />
        </g>
        <g fill="#FDE68A">
          <circle cx="60" cy="8" r="2" />
          <circle cx="60" cy="112" r="2" />
          <circle cx="8" cy="60" r="2" />
          <circle cx="112" cy="60" r="2" />
          <circle cx="23" cy="23" r="1.8" />
          <circle cx="97" cy="97" r="1.8" />
          <circle cx="97" cy="23" r="1.8" />
          <circle cx="23" cy="97" r="1.8" />
        </g>
        <circle cx="60" cy="60" r="4" fill="#FB7185" fillOpacity="0.8" />
      </svg>

      {/* Center-right peach crimson starburst */}
      <svg
        viewBox="0 0 120 120"
        fill="none"
        className="spring-firework-b hidden sm:block absolute top-2 right-[28%] w-24 h-24 md:w-32 md:h-32 opacity-45"
      >
        <g stroke="#FB7185" strokeLinecap="round" strokeWidth="1.5">
          <line x1="60" y1="16" x2="60" y2="34" />
          <line x1="60" y1="86" x2="60" y2="104" />
          <line x1="16" y1="60" x2="34" y2="60" />
          <line x1="86" y1="60" x2="104" y2="60" />
          <line x1="29" y1="29" x2="41" y2="41" />
          <line x1="79" y1="79" x2="91" y2="91" />
          <line x1="91" y1="29" x2="79" y2="41" />
          <line x1="41" y1="79" x2="29" y2="91" />
        </g>
        <g fill="#FBBF24">
          <circle cx="60" cy="11" r="2" />
          <circle cx="60" cy="109" r="2" />
          <circle cx="11" cy="60" r="2" />
          <circle cx="109" cy="60" r="2" />
          <circle cx="44" cy="20" r="1.5" />
          <circle cx="76" cy="20" r="1.5" />
          <circle cx="20" cy="76" r="1.5" />
          <circle cx="100" cy="44" r="1.5" />
        </g>
        <circle cx="60" cy="60" r="3.5" fill="#FDE68A" fillOpacity="0.85" />
      </svg>
    </div>
  );
}

/**
 * Top-left Hoa Dao (Pink Peach Blossom) sprig with swaying red Tet lantern & fortune coin.
 */
export function SpringPeachBranchLeft({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 210 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M-4 14C34 22 68 28 112 18C136 12 156 6 176 3"
        stroke="#78350F"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M16 20C44 36 74 44 106 40"
        stroke="#92400E"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <g fill="#10B981" fillOpacity="0.9">
        <path d="M52 21C58 12 66 13 68 19C62 23 57 23 52 21Z" />
        <path d="M126 14C133 6 142 8 142 14C136 17 131 17 126 14Z" />
      </g>

      {/* Swaying crimson lantern on the left */}
      <line x1="36" y1="24" x2="36" y2="43" stroke="#FDE68A" strokeOpacity="0.75" strokeWidth="1.2" />
      <g transform="translate(36 55)" className="spring-lantern-sway-delayed">
        <rect x="-4.5" y="-11" width="9" height="2.8" rx="1" fill="#FBBF24" />
        <ellipse cx="0" cy="0" rx="10" ry="9.8" fill="#E11D48" />
        <ellipse cx="0" cy="0" rx="5.5" ry="9.5" stroke="#FDE68A" strokeOpacity="0.52" strokeWidth="0.9" />
        <rect x="-4" y="9" width="8" height="2.6" rx="1" fill="#FBBF24" />
        <line x1="-1.8" y1="11.8" x2="-2.2" y2="20" stroke="#FBBF24" strokeWidth="1.1" strokeLinecap="round" />
        <line x1="0" y1="11.8" x2="0" y2="22" stroke="#EF4444" strokeWidth="1.3" strokeLinecap="round" />
        <line x1="1.8" y1="11.8" x2="2.2" y2="20" stroke="#FBBF24" strokeWidth="1.1" strokeLinecap="round" />
      </g>

      {/* Pink Hoa Dao blossoms */}
      <g transform="translate(76 23)">
        <circle cx="0" cy="-5.2" r="4" fill="#FB7185" />
        <circle cx="4.9" cy="-1.6" r="4" fill="#FDA4AF" />
        <circle cx="3" cy="4.2" r="4" fill="#FB7185" />
        <circle cx="-3" cy="4.2" r="4" fill="#FDA4AF" />
        <circle cx="-4.9" cy="-1.6" r="4" fill="#FB7185" />
        <circle cx="0" cy="0" r="2.2" fill="#FDE68A" />
      </g>
      <g transform="translate(108 17)">
        <circle cx="0" cy="-4.5" r="3.4" fill="#FDA4AF" />
        <circle cx="4.3" cy="-1.4" r="3.4" fill="#FB7185" />
        <circle cx="2.7" cy="3.6" r="3.4" fill="#FDA4AF" />
        <circle cx="-2.7" cy="3.6" r="3.4" fill="#FB7185" />
        <circle cx="-4.3" cy="-1.4" r="3.4" fill="#FDA4AF" />
        <circle cx="0" cy="0" r="1.8" fill="#FBBF24" />
      </g>
      <g transform="translate(152 10)">
        <circle cx="0" cy="-4" r="3" fill="#FBBF24" />
        <circle cx="3.8" cy="-1.2" r="3" fill="#F59E0B" />
        <circle cx="2.3" cy="3.2" r="3" fill="#FBBF24" />
        <circle cx="-2.3" cy="3.2" r="3" fill="#F59E0B" />
        <circle cx="-3.8" cy="-1.2" r="3" fill="#FBBF24" />
        <circle cx="0" cy="0" r="1.6" fill="#FEF3C7" />
      </g>
      <circle cx="91" cy="39" r="2.4" fill="#FB7185" />
      <circle cx="132" cy="24" r="2.2" fill="#FCD34D" />
    </svg>
  );
}

/**
 * Sweeping Hoa Mai Vang & Hoa Dao spring branch with radiant lucky crimson lanterns
 * tucked gracefully into the top-right masthead corner.
 */
export function SpringBlossomBranchCorner({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 280 102"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      {/* Sweeping warm wood branches */}
      <path
        d="M282 10C226 22 174 34 118 25C84 20 56 9 30 4"
        stroke="#78350F"
        strokeWidth="3.6"
        strokeLinecap="round"
      />
      <path
        d="M260 22C228 38 192 50 148 47"
        stroke="#92400E"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M178 27C158 15 144 9 126 6"
        stroke="#78350F"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Fresh jade spring leaf shoots */}
      <g fill="#10B981" fillOpacity="0.9">
        <path d="M246 16C253 7 262 8 264 14C258 18 251 18 246 16Z" />
        <path d="M202 23C196 13 188 14 186 20C192 24 197 25 202 23Z" />
        <path d="M160 44C152 39 146 43 148 49C154 50 158 48 160 44Z" />
        <path d="M88 16C80 9 72 12 73 18C79 20 84 19 88 16Z" />
      </g>

      {/* Hanging cords for two vibrant Tet lanterns & golden luck knot */}
      <line x1="226" y1="24" x2="226" y2="45" stroke="#FDE68A" strokeOpacity="0.78" strokeWidth="1.2" />
      <line x1="134" y1="26" x2="134" y2="44" stroke="#FDE68A" strokeOpacity="0.78" strokeWidth="1.2" />

      {/* Right crimson-gold Tet lantern */}
      <g transform="translate(226 58)" className="spring-lantern-sway">
        <rect x="-5.5" y="-12.5" width="11" height="3.2" rx="1" fill="#FBBF24" />
        <ellipse cx="0" cy="0" rx="12.5" ry="11.5" fill="#DC2626" />
        <ellipse cx="0" cy="0" rx="7" ry="11.2" stroke="#FDE68A" strokeOpacity="0.58" strokeWidth="0.95" />
        <rect x="-5" y="10.2" width="10" height="3" rx="1" fill="#FBBF24" />
        <line x1="-2.2" y1="13.5" x2="-2.8" y2="23" stroke="#F59E0B" strokeWidth="1.2" strokeLinecap="round" />
        <line x1="0" y1="13.5" x2="0" y2="25" stroke="#EF4444" strokeWidth="1.4" strokeLinecap="round" />
        <line x1="2.2" y1="13.5" x2="2.8" y2="23" stroke="#F59E0B" strokeWidth="1.2" strokeLinecap="round" />
        <circle cx="-4" cy="-3.2" r="2.4" fill="#FCA5A5" fillOpacity="0.48" />
      </g>

      {/* Left peach-red Tet lantern */}
      <g transform="translate(134 55)" className="spring-lantern-sway-delayed">
        <rect x="-4.5" y="-10.5" width="9" height="2.7" rx="1" fill="#FBBF24" />
        <ellipse cx="0" cy="0" rx="9.5" ry="9" fill="#E11D48" />
        <ellipse cx="0" cy="0" rx="5.2" ry="8.8" stroke="#FDE68A" strokeOpacity="0.55" strokeWidth="0.9" />
        <rect x="-4" y="8" width="8" height="2.5" rx="1" fill="#FBBF24" />
        <line x1="0" y1="10.8" x2="0" y2="20" stroke="#FBBF24" strokeWidth="1.3" strokeLinecap="round" />
      </g>

      {/* Hoa Mai Vang blossoms clustered along the branch */}
      <g transform="translate(242 18)">
        <circle cx="0" cy="-6.4" r="4.8" fill="#FBBF24" />
        <circle cx="6.1" cy="-2" r="4.8" fill="#F59E0B" />
        <circle cx="3.8" cy="5.2" r="4.8" fill="#FBBF24" />
        <circle cx="-3.8" cy="5.2" r="4.8" fill="#F59E0B" />
        <circle cx="-6.1" cy="-2" r="4.8" fill="#FBBF24" />
        <circle cx="0" cy="0" r="2.8" fill="#FEF3C7" />
        <circle cx="0" cy="0" r="1.2" fill="#B45309" />
      </g>

      <g transform="translate(180 26)">
        <circle cx="0" cy="-5.8" r="4.4" fill="#FCD34D" />
        <circle cx="5.5" cy="-1.8" r="4.4" fill="#FBBF24" />
        <circle cx="3.4" cy="4.7" r="4.4" fill="#FCD34D" />
        <circle cx="-3.4" cy="4.7" r="4.4" fill="#FBBF24" />
        <circle cx="-5.5" cy="-1.8" r="4.4" fill="#FCD34D" />
        <circle cx="0" cy="0" r="2.5" fill="#FEF3C7" />
        <circle cx="0" cy="0" r="1.1" fill="#92400E" />
      </g>

      <g transform="translate(190 46)">
        <circle cx="0" cy="-4.8" r="3.6" fill="#FBBF24" />
        <circle cx="4.6" cy="-1.5" r="3.6" fill="#F59E0B" />
        <circle cx="2.8" cy="3.9" r="3.6" fill="#FBBF24" />
        <circle cx="-2.8" cy="3.9" r="3.6" fill="#F59E0B" />
        <circle cx="-4.6" cy="-1.5" r="3.6" fill="#FBBF24" />
        <circle cx="0" cy="0" r="2" fill="#FEF3C7" />
      </g>

      {/* Delicate pink Hoa Dao peach blossoms */}
      <g transform="translate(94 20)">
        <circle cx="0" cy="-4.8" r="3.7" fill="#FB7185" />
        <circle cx="4.6" cy="-1.5" r="3.7" fill="#FDA4AF" />
        <circle cx="2.8" cy="3.9" r="3.7" fill="#FB7185" />
        <circle cx="-2.8" cy="3.9" r="3.7" fill="#FDA4AF" />
        <circle cx="-4.6" cy="-1.5" r="3.7" fill="#FB7185" />
        <circle cx="0" cy="0" r="2.1" fill="#FDE68A" />
      </g>

      <g transform="translate(52 11)">
        <circle cx="0" cy="-4" r="3.1" fill="#FDA4AF" />
        <circle cx="3.8" cy="-1.2" r="3.1" fill="#FB7185" />
        <circle cx="2.3" cy="3.2" r="3.1" fill="#FDA4AF" />
        <circle cx="-2.3" cy="3.2" r="3.1" fill="#FB7185" />
        <circle cx="-3.8" cy="-1.2" r="3.1" fill="#FDA4AF" />
        <circle cx="0" cy="0" r="1.7" fill="#FDE68A" />
      </g>

      {/* Blooming golden & pink buds */}
      <circle cx="152" cy="14" r="2.7" fill="#FBBF24" />
      <circle cx="139" cy="9" r="2.4" fill="#FB7185" />
      <circle cx="212" cy="38" r="2.6" fill="#FCD34D" />
      <circle cx="71" cy="14" r="2.3" fill="#FBBF24" />
    </svg>
  );
}

const SPRING_GARLAND_NODES = [
  { x: 4, kind: 'lantern', color: '#DC2626', glow: 'rgba(220,38,38,0.85)', delay: '0s', dur: '2.8s' },
  { x: 9, kind: 'gold', color: '#FBBF24', glow: 'rgba(251,191,36,0.85)', delay: '0.4s', dur: '3.2s' },
  { x: 14, kind: 'peach', color: '#FB7185', glow: 'rgba(251,113,133,0.8)', delay: '0.9s', dur: '3.0s' },
  { x: 19, kind: 'lantern', color: '#E11D48', glow: 'rgba(225,29,72,0.85)', delay: '0.2s', dur: '2.9s' },
  { x: 24, kind: 'gold', color: '#FCD34D', glow: 'rgba(252,211,77,0.85)', delay: '1.2s', dur: '3.3s' },
  { x: 29, kind: 'jade', color: '#34D399', glow: 'rgba(52,211,153,0.7)', delay: '0.7s', dur: '3.1s' },
  { x: 34, kind: 'lantern', color: '#DC2626', glow: 'rgba(220,38,38,0.85)', delay: '0.3s', dur: '2.7s' },
  { x: 39, kind: 'gold', color: '#FBBF24', glow: 'rgba(251,191,36,0.85)', delay: '1.4s', dur: '3.4s' },
  { x: 44, kind: 'peach', color: '#FB7185', glow: 'rgba(251,113,133,0.8)', delay: '0.6s', dur: '3.0s' },
  { x: 49, kind: 'lantern', color: '#E11D48', glow: 'rgba(225,29,72,0.85)', delay: '1.1s', dur: '2.8s' },
  { x: 54, kind: 'gold', color: '#FCD34D', glow: 'rgba(252,211,77,0.85)', delay: '0.1s', dur: '3.2s' },
  { x: 59, kind: 'lantern', color: '#DC2626', glow: 'rgba(220,38,38,0.85)', delay: '0.8s', dur: '2.9s' },
  { x: 64, kind: 'jade', color: '#34D399', glow: 'rgba(52,211,153,0.7)', delay: '1.3s', dur: '3.3s' },
  { x: 69, kind: 'gold', color: '#FBBF24', glow: 'rgba(251,191,36,0.85)', delay: '0.5s', dur: '3.0s' },
  { x: 74, kind: 'lantern', color: '#E11D48', glow: 'rgba(225,29,72,0.85)', delay: '1.5s', dur: '2.8s' },
  { x: 79, kind: 'peach', color: '#FB7185', glow: 'rgba(251,113,133,0.8)', delay: '0.3s', dur: '3.1s' },
  { x: 84, kind: 'gold', color: '#FCD34D', glow: 'rgba(252,211,77,0.85)', delay: '1.0s', dur: '3.4s' },
  { x: 89, kind: 'lantern', color: '#DC2626', glow: 'rgba(220,38,38,0.85)', delay: '0.6s', dur: '2.7s' },
  { x: 94, kind: 'gold', color: '#FBBF24', glow: 'rgba(251,191,36,0.85)', delay: '1.2s', dur: '3.2s' },
];

/**
 * Lively golden scalloped Tet lantern & apricot blossom garland strip under the sticky header.
 */
export function TetLanternGarland() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none relative w-full h-4 overflow-hidden bg-gradient-to-r from-[#1E0810] via-[#1B1208] to-[#1E0810] border-t border-amber-400/25 select-none"
    >
      <svg
        viewBox="0 0 100 14"
        preserveAspectRatio="none"
        className="w-full h-full block"
      >
        <path
          d="M0 1.5 Q 12.5 9.5 25 2 T 50 2 T 75 2 T 100 2"
          fill="none"
          stroke="#D97706"
          strokeOpacity="0.65"
          strokeWidth="0.7"
        />
      </svg>
      {SPRING_GARLAND_NODES.map((node, idx) => (
        <span
          key={node.x}
          className="spring-garland-node absolute top-[2px] rounded-full"
          style={{
            left: `${node.x}%`,
            width: node.kind === 'lantern' ? '6.5px' : '4.5px',
            height: node.kind === 'lantern' ? '7.5px' : '4.5px',
            backgroundColor: node.color,
            border: node.kind === 'lantern' ? '0.8px solid #FDE68A' : undefined,
            boxShadow: `0 0 8px 1.2px ${node.glow}`,
            animationDuration: node.dur,
            animationDelay: node.delay,
            transform: `translateX(-50%) translateY(${idx % 3 === 1 ? '3px' : '1px'})`,
          }}
        />
      ))}
    </div>
  );
}

/**
 * Interactive adorable Spring Goat (Chu De Xuan Dinh Mui 2027) peeking from the right
 * screen edge, wearing a festive crimson-gold Tet scarf and waving a golden apricot twig!
 */
export function SpringGoatBuddyWidget({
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
          title="Bấm để chú Dê xuân trốn đi"
          aria-label="Bấm để chú Dê xuân trốn đi"
          className="spring-buddy-peek group pointer-events-auto relative flex items-center justify-end w-[92px] h-[98px] sm:w-[104px] sm:h-[110px] pr-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-l-2xl"
        >
          {/* Cheerful Tet greeting speech bubble */}
          <span
            aria-hidden="true"
            className="spring-greeting-bubble pointer-events-none absolute top-0 -left-24 sm:-left-28 whitespace-nowrap px-2.5 py-1 rounded-xl rounded-br-sm bg-gradient-to-r from-[#2D0A14]/95 to-[#1F120A]/95 border border-amber-400/70 text-[11px] font-semibold text-amber-200 shadow-lg"
          >
            Chào xuân D25B!
          </span>

          {/* Click hint only on hover */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-5 right-2 whitespace-nowrap px-2 py-0.5 rounded-md bg-[#0E1525]/95 border border-slate-700 text-[10px] font-medium text-slate-200 shadow opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-150"
          >
            Bấm để ẩn
          </span>

          <svg
            viewBox="0 0 96 100"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className="w-full h-full drop-shadow-[-4px_6px_12px_rgba(2,6,23,0.75)]"
          >
            {/* Waving apricot blossom twig & left hoof reaching toward user */}
            <g className="spring-arm-wave-left">
              <path
                d="M32 58L13 43M21 50L14 38"
                stroke="#92400E"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
              {/* 5-petal golden Hoa Mai on the twig */}
              <g transform="translate(13 41)">
                <circle cx="0" cy="-3.5" r="2.6" fill="#FBBF24" />
                <circle cx="3.3" cy="-1.1" r="2.6" fill="#F59E0B" />
                <circle cx="2" cy="2.8" r="2.6" fill="#FBBF24" />
                <circle cx="-2" cy="2.8" r="2.6" fill="#F59E0B" />
                <circle cx="-3.3" cy="-1.1" r="2.6" fill="#FBBF24" />
                <circle cx="0" cy="0" r="1.5" fill="#FEF3C7" />
              </g>
              {/* Little raised front arm & hoof */}
              <path
                d="M36 62C29 59 24 55 21 51"
                stroke="#FEF3C7"
                strokeWidth="6.5"
                strokeLinecap="round"
              />
              <circle cx="20.5" cy="50.5" r="3.4" fill="#92400E" />
            </g>

            {/* Plump woollen goat torso hugging right screen edge wearing crimson Tet tunic */}
            <ellipse cx="56" cy="73" rx="22" ry="20" fill="#DC2626" />
            <ellipse cx="56" cy="73" rx="22" ry="20" stroke="#FBBF24" strokeOpacity="0.45" strokeWidth="1.2" />
            {/* Gold auspicious collar & chest charm */}
            <path
              d="M36 63C44 68 65 68 74 62"
              stroke="#FBBF24"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <circle cx="49" cy="71" r="4.8" fill="#FBBF24" />
            <circle cx="49" cy="71" r="2" fill="#B91C1C" />

            {/* Curved twin golden goat horns rising proudly */}
            <path
              d="M41 25C36 16 28 11 23 14C21 15.5 23 18.5 26 17.5C30 16.5 34 20 37 27Z"
              fill="#F59E0B"
            />
            <path
              d="M58 24C63 14 72 10 77 13C79 14.5 77 17.5 74 16.8C69.5 15.8 65 19.5 62 26.5Z"
              fill="#D97706"
            />
            {/* Horn ridges */}
            <path d="M33 17.5L35 20.5M28 15L29.5 17.5" stroke="#FEF3C7" strokeOpacity="0.55" strokeWidth="1.1" strokeLinecap="round" />
            <path d="M66 16.5L64 19.5M71 14L69.5 16.5" stroke="#FEF3C7" strokeOpacity="0.5" strokeWidth="1.1" strokeLinecap="round" />

            {/* Cute floppy goat ears */}
            <ellipse
              cx="30"
              cy="34"
              rx="8.5"
              ry="4.2"
              transform="rotate(-24 30 34)"
              fill="#FEF3C7"
              stroke="#D97706"
              strokeOpacity="0.35"
              strokeWidth="1"
            />
            <ellipse
              cx="30"
              cy="34.5"
              rx="5.5"
              ry="2.2"
              transform="rotate(-24 30 34.5)"
              fill="#FDA4AF"
              fillOpacity="0.7"
            />
            <ellipse
              cx="69"
              cy="34"
              rx="8.5"
              ry="4.2"
              transform="rotate(24 69 34)"
              fill="#FDE68A"
              stroke="#D97706"
              strokeOpacity="0.35"
              strokeWidth="1"
            />
            <ellipse
              cx="69"
              cy="34.5"
              rx="5.5"
              ry="2.2"
              transform="rotate(24 69 34.5)"
              fill="#FDA4AF"
              fillOpacity="0.65"
            />

            {/* Cream-ivory goat head */}
            <ellipse cx="49" cy="40" rx="18" ry="16.5" fill="#FFFBEB" />

            {/* Fluffy forehead wool tuft + tiny lucky red flower ornament */}
            <path
              d="M39 27C41 21.5 46 21 49 24.5C52 20.5 57.5 21.5 59.5 27C55 28.5 43.5 28.5 39 27Z"
              fill="#FEF3C7"
            />

            {/* Expressive dark eyes looking toward user */}
            <circle cx="41.5" cy="37.5" r="2.6" fill="#0F172A" />
            <circle cx="42.3" cy="36.6" r="0.95" fill="#FFFFFF" />
            <circle cx="55.5" cy="37.5" r="2.6" fill="#0F172A" />
            <circle cx="56.3" cy="36.6" r="0.95" fill="#FFFFFF" />

            {/* Warm rosy cheeks */}
            <ellipse cx="35.5" cy="43" rx="3.4" ry="2" fill="#FDA4AF" fillOpacity="0.82" />
            <ellipse cx="61.5" cy="43" rx="3.4" ry="2" fill="#FDA4AF" fillOpacity="0.82" />

            {/* Soft pink muzzle & gentle Y-shaped goat nose/smile */}
            <ellipse cx="48.5" cy="47.5" rx="8.5" ry="5.8" fill="#FDE68A" fillOpacity="0.65" />
            <path d="M46.2 44.8L48.5 47.2L50.8 44.8Z" fill="#FB7185" />
            <path
              d="M44 49.2C45.5 51.4 47.8 51.2 48.5 49.5C49.2 51.2 51.5 51.4 53 49.2"
              stroke="#78350F"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Cute little white goatee beard */}
            <path
              d="M45 55.2L48.5 63.5L52 55.2Z"
              fill="#FFFBEB"
              stroke="#FDE68A"
              strokeWidth="0.9"
            />
          </svg>
        </button>
      ) : (
        <button
          type="button"
          onClick={onToggleHidden}
          title="Gọi chú Dê xuân ra chào"
          aria-label="Gọi chú Dê xuân ra chào"
          className="group pointer-events-auto relative flex items-center justify-center w-9 h-12 rounded-l-xl bg-[#1E0A12]/90 hover:bg-[#31101C] border border-r-0 border-amber-400/50 hover:border-amber-300 shadow-lg transition-all hover:w-11 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-7 right-1 whitespace-nowrap px-2 py-0.5 rounded-md bg-[#1E0A12]/95 border border-amber-400/60 text-[10px] font-medium text-amber-200 shadow-lg opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-150"
          >
            Gọi Dê ra!
          </span>
          {/* Miniature peeking goat horn, ear & bright eye from right edge */}
          <svg
            viewBox="0 0 28 40"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className="w-7 h-10 ml-auto"
          >
            <path d="M16 12C13 6 8 4 5 6C4 7.5 6 9.5 8.5 9C11 8.5 13.5 11 15 14.5Z" fill="#F59E0B" />
            <ellipse cx="10" cy="18.5" rx="5.5" ry="2.6" transform="rotate(-20 10 18.5)" fill="#FEF3C7" />
            <ellipse cx="20" cy="24" rx="11" ry="11.5" fill="#FFFBEB" />
            <circle cx="14.5" cy="21.5" r="1.8" fill="#0F172A" />
            <circle cx="15" cy="20.9" r="0.65" fill="#FFFFFF" />
            <ellipse cx="14" cy="26" rx="2.2" ry="1.2" fill="#FDA4AF" fillOpacity="0.85" />
            <path d="M18 35.5C15.5 34.5 13.5 32.5 13.5 30.5" stroke="#DC2626" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
        </button>
      )}
    </div>
  );
}

interface PetalSpec {
  id: number;
  leftPct: number;
  size: number;
  duration: number;
  delay: number;
  opacity: number;
  drift: 'a' | 'b';
  kind: 'mai' | 'dao' | 'petal-gold' | 'petal-pink' | 'sparkle';
}

/**
 * Radiant fixed overlay of drifting Hoa Mai Vang, Hoa Dao blossoms, petals, and gold spring confetti.
 * Strictly pointer-events-none and hidden under prefers-reduced-motion.
 */
export function SpringPetalsOverlay({ enabled }: { enabled: boolean }) {
  const petals = useMemo<PetalSpec[]>(() => {
    const list: PetalSpec[] = [];
    const total = 34;
    for (let i = 0; i < total; i += 1) {
      const seed = (i * 41 + 17) % 100;
      const leftPct = ((i * 19.7 + (seed % 7) * 3.3) % 98) + 1;
      const mod = i % 7;
      const kind: PetalSpec['kind'] =
        mod === 0
          ? 'mai'
          : mod === 3
            ? 'dao'
            : mod === 5
              ? 'sparkle'
              : i % 2 === 0
                ? 'petal-gold'
                : 'petal-pink';
      const isFullFlower = kind === 'mai' || kind === 'dao';
      const size = isFullFlower
        ? 13 + (i % 3) * 2.5
        : kind === 'sparkle'
          ? 6 + (i % 3) * 1.5
          : 7.5 + (i % 4) * 1.6;
      const duration = 12 + ((i * 7) % 13);
      const delay = -((i * 3.9) % duration);
      const opacity = isFullFlower ? 0.44 + (i % 3) * 0.12 : 0.36 + (i % 4) * 0.09;
      list.push({
        id: i,
        leftPct,
        size,
        duration,
        delay,
        opacity,
        drift: i % 2 === 0 ? 'a' : 'b',
        kind,
      });
    }
    return list;
  }, []);

  if (!enabled) return null;

  return (
    <div
      aria-hidden="true"
      className="spring-petals fixed inset-0 z-30 pointer-events-none overflow-hidden select-none"
    >
      {petals.map((petal) => (
        <span
          key={petal.id}
          className={petal.drift === 'a' ? 'spring-petal-a' : 'spring-petal-b'}
          style={{
            position: 'absolute',
            top: '-24px',
            left: `${petal.leftPct}%`,
            width: `${petal.size}px`,
            height: `${petal.size}px`,
            opacity: petal.opacity,
            animationDuration: `${petal.duration}s`,
            animationDelay: `${petal.delay}s`,
          }}
        >
          {petal.kind === 'mai' ? (
            <svg viewBox="0 0 24 24" fill="none" className="w-full h-full">
              <circle cx="12" cy="6.5" r="3.6" fill="#FBBF24" />
              <circle cx="17.2" cy="10.3" r="3.6" fill="#F59E0B" />
              <circle cx="15.2" cy="16.4" r="3.6" fill="#FBBF24" />
              <circle cx="8.8" cy="16.4" r="3.6" fill="#F59E0B" />
              <circle cx="6.8" cy="10.3" r="3.6" fill="#FBBF24" />
              <circle cx="12" cy="12" r="2.1" fill="#FEF3C7" />
            </svg>
          ) : petal.kind === 'dao' ? (
            <svg viewBox="0 0 24 24" fill="none" className="w-full h-full">
              <circle cx="12" cy="6.5" r="3.6" fill="#FB7185" />
              <circle cx="17.2" cy="10.3" r="3.6" fill="#FDA4AF" />
              <circle cx="15.2" cy="16.4" r="3.6" fill="#FB7185" />
              <circle cx="8.8" cy="16.4" r="3.6" fill="#FDA4AF" />
              <circle cx="6.8" cy="10.3" r="3.6" fill="#FB7185" />
              <circle cx="12" cy="12" r="2" fill="#FDE68A" />
            </svg>
          ) : petal.kind === 'sparkle' ? (
            <svg viewBox="0 0 16 16" fill="none" className="w-full h-full">
              <path
                d="M8 1L9.7 6.3L15 8L9.7 9.7L8 15L6.3 9.7L1 8L6.3 6.3Z"
                fill="#FDE68A"
              />
            </svg>
          ) : petal.kind === 'petal-gold' ? (
            <svg viewBox="0 0 16 16" fill="none" className="w-full h-full">
              <path
                d="M8 1C11.8 3.5 13.5 8.5 10.5 13.2C8.5 15 5.5 14.2 4.2 11.2C2.6 7.5 4.4 3.4 8 1Z"
                fill="#FCD34D"
              />
            </svg>
          ) : (
            <svg viewBox="0 0 16 16" fill="none" className="w-full h-full">
              <path
                d="M8 1C11.8 3.5 13.5 8.5 10.5 13.2C8.5 15 5.5 14.2 4.2 11.2C2.6 7.5 4.4 3.4 8 1Z"
                fill="#FDA4AF"
              />
            </svg>
          )}
        </span>
      ))}
    </div>
  );
}
