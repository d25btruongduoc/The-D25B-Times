import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Palette, X } from 'lucide-react';

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function hsvToHex(h: number, s: number, v: number): string {
  const hue = ((h % 360) + 360) % 360;
  const sat = clamp(s, 0, 1);
  const val = clamp(v, 0, 1);

  const c = val * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = val - c;

  let r = 0;
  let g = 0;
  let b = 0;
  if (hue < 60) {
    r = c;
    g = x;
  } else if (hue < 120) {
    r = x;
    g = c;
  } else if (hue < 180) {
    g = c;
    b = x;
  } else if (hue < 240) {
    g = x;
    b = c;
  } else if (hue < 300) {
    r = x;
    b = c;
  } else {
    r = c;
    b = x;
  }

  const toHex = (num: number) =>
    Math.round((num + m) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function hexToHsv(hex: string): { h: number; s: number; v: number } {
  const clean = hex.replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    return { h: 0, s: 1, v: 0.9 };
  }
  const r = Number.parseInt(clean.slice(0, 2), 16) / 255;
  const g = Number.parseInt(clean.slice(2, 4), 16) / 255;
  const b = Number.parseInt(clean.slice(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;

  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }

  const s = max === 0 ? 0 : d / max;
  return { h, s, v: max };
}

export interface FourSlotColorBarProps {
  colors: string[];
  activeIndex: number;
  activeColor: string;
  onSelectSlot: (index: number) => void;
  onUpdateSlotColor: (index: number, hex: string) => void;
  labelPrefix?: string;
  swatchSizeClass?: string;
}

const WHEEL_SIZE = 152;
const WHEEL_RADIUS = WHEEL_SIZE / 2;

export function FourSlotColorBar({
  colors,
  activeIndex,
  activeColor,
  onSelectSlot,
  onUpdateSlotColor,
  labelPrefix = 'Màu',
  swatchSizeClass = 'w-4 h-4',
}: FourSlotColorBarProps) {
  const [wheelOpen, setWheelOpen] = useState(false);
  const [hsv, setHsv] = useState(() => hexToHsv(activeColor));
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const draggingRef = useRef(false);

  useEffect(() => {
    setHsv(hexToHsv(activeColor));
  }, [activeColor]);

  // Close popover when clicking outside or pressing Escape
  useEffect(() => {
    if (!wheelOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setWheelOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setWheelOpen(false);
      }
    };
    window.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKey);
    };
  }, [wheelOpen]);

  // Draw crisp circular color wheel whenever wheel opens or brightness (v) changes
  useEffect(() => {
    if (!wheelOpen) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = ctx.createImageData(WHEEL_SIZE, WHEEL_SIZE);
    const data = img.data;
    const v = clamp(hsv.v, 0.08, 1);

    for (let y = 0; y < WHEEL_SIZE; y += 1) {
      for (let x = 0; x < WHEEL_SIZE; x += 1) {
        const dx = x - WHEEL_RADIUS + 0.5;
        const dy = y - WHEEL_RADIUS + 0.5;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const idx = (y * WHEEL_SIZE + x) * 4;

        if (dist > WHEEL_RADIUS) {
          data[idx + 3] = 0;
          continue;
        }

        const sat = clamp(dist / WHEEL_RADIUS, 0, 1);
        let angle = (Math.atan2(dy, dx) * 180) / Math.PI;
        if (angle < 0) angle += 360;

        const c = v * sat;
        const xVal = c * (1 - Math.abs(((angle / 60) % 2) - 1));
        const m = v - c;

        let r = 0;
        let g = 0;
        let b = 0;
        if (angle < 60) {
          r = c;
          g = xVal;
        } else if (angle < 120) {
          r = xVal;
          g = c;
        } else if (angle < 180) {
          g = c;
          b = xVal;
        } else if (angle < 240) {
          g = xVal;
          b = c;
        } else if (angle < 300) {
          r = xVal;
          b = c;
        } else {
          r = c;
          b = xVal;
        }

        // Smooth edge anti-aliasing
        const alpha = dist > WHEEL_RADIUS - 1 ? clamp(WHEEL_RADIUS - dist + 1, 0, 1) : 1;
        data[idx] = Math.round((r + m) * 255);
        data[idx + 1] = Math.round((g + m) * 255);
        data[idx + 2] = Math.round((b + m) * 255);
        data[idx + 3] = Math.round(alpha * 255);
      }
    }

    ctx.putImageData(img, 0, 0);
  }, [wheelOpen, hsv.v]);

  const pickAtClientPoint = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dx = clientX - (rect.left + rect.width / 2);
    const dy = clientY - (rect.top + rect.height / 2);
    const radius = rect.width / 2;
    const dist = Math.min(radius, Math.sqrt(dx * dx + dy * dy));
    let angle = (Math.atan2(dy, dx) * 180) / Math.PI;
    if (angle < 0) angle += 360;
    const sat = clamp(dist / Math.max(1, radius), 0, 1);
    const nextHsv = { h: angle, s: sat, v: clamp(hsv.v, 0.05, 1) };
    setHsv(nextHsv);
    const hex = hsvToHex(nextHsv.h, nextHsv.s, nextHsv.v);
    onUpdateSlotColor(activeIndex, hex);
  };

  const handleWheelPointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    e.stopPropagation();
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    pickAtClientPoint(e.clientX, e.clientY);
  };

  const handleWheelPointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!draggingRef.current) return;
    pickAtClientPoint(e.clientX, e.clientY);
  };

  const handleWheelPointerUp = () => {
    draggingRef.current = false;
  };

  const rad = (hsv.h * Math.PI) / 180;
  const thumbX = WHEEL_RADIUS + Math.cos(rad) * (hsv.s * (WHEEL_RADIUS - 3));
  const thumbY = WHEEL_RADIUS + Math.sin(rad) * (hsv.s * (WHEEL_RADIUS - 3));
  const brightHex = hsvToHex(hsv.h, hsv.s, 1);

  return (
    <div ref={containerRef} className="relative inline-flex items-center">
      <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[#070B14] border border-slate-800">
        {colors.slice(0, 4).map((hex, idx) => {
          const isSelected = idx === activeIndex;
          return (
            <button
              key={`slot-${idx}`}
              type="button"
              onClick={() => {
                if (isSelected) {
                  setWheelOpen((prev) => !prev);
                } else {
                  onSelectSlot(idx);
                }
              }}
              title={`${labelPrefix} ô ${idx + 1} (${hex}) — bấm lại để mở bảng màu tròn`}
              aria-label={`${labelPrefix} ô ${idx + 1}`}
              style={{ backgroundColor: hex }}
              className={`${swatchSizeClass} rounded-full cursor-pointer transition-transform border border-white/30 ${
                isSelected
                  ? 'ring-2 ring-white ring-offset-1 ring-offset-[#070B14] scale-115'
                  : 'opacity-80 hover:opacity-100 hover:scale-105'
              }`}
            />
          );
        })}

        <span className="h-3.5 w-px bg-slate-800 mx-0.5" aria-hidden="true" />

        <button
          type="button"
          onClick={() => setWheelOpen((prev) => !prev)}
          title="Mở bảng màu dạng tròn để đổi màu ô đang chọn"
          aria-label="Mở bảng màu dạng tròn"
          className={`w-5 h-5 rounded-full flex items-center justify-center cursor-pointer transition-transform border ${
            wheelOpen
              ? 'ring-2 ring-cyan-400 border-white scale-110'
              : 'border-white/35 hover:scale-110'
          }`}
          style={{
            background:
              'conic-gradient(from 0deg, #ff3b30, #ffcc00, #34c759, #00c7be, #007aff, #af52de, #ff2d55, #ff3b30)',
          }}
        >
          <span className="w-2 h-2 rounded-full bg-[#070B14]/85 flex items-center justify-center">
            <Palette className="w-1.5 h-1.5 text-white opacity-0" />
          </span>
        </button>
      </div>

      {wheelOpen && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute top-full left-0 mt-2 z-50 w-52 rounded-xl border border-slate-700 bg-[#0B1120] p-3 shadow-[0_18px_42px_rgba(0,0,0,0.65)] space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-slate-200">
              Chọn màu tự do (Ô {activeIndex + 1})
            </span>
            <button
              type="button"
              onClick={() => setWheelOpen(false)}
              className="p-0.5 rounded text-slate-400 hover:text-white cursor-pointer"
              aria-label="Đóng bảng màu"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="relative mx-auto" style={{ width: WHEEL_SIZE, height: WHEEL_SIZE }}>
            <canvas
              ref={canvasRef}
              width={WHEEL_SIZE}
              height={WHEEL_SIZE}
              onPointerDown={handleWheelPointerDown}
              onPointerMove={handleWheelPointerMove}
              onPointerUp={handleWheelPointerUp}
              onPointerCancel={handleWheelPointerUp}
              className="rounded-full cursor-crosshair touch-none shadow-inner border border-slate-700/70"
            />
            <span
              className="pointer-events-none absolute w-3.5 h-3.5 -ml-[7px] -mt-[7px] rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.7)]"
              style={{
                left: `${thumbX}px`,
                top: `${thumbY}px`,
                backgroundColor: activeColor,
              }}
            />
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
              <span>Độ sáng</span>
              <span>{Math.round(hsv.v * 100)}%</span>
            </div>
            <input
              type="range"
              min={8}
              max={100}
              value={Math.round(hsv.v * 100)}
              onChange={(e) => {
                const nextV = clamp(Number(e.target.value) / 100, 0.08, 1);
                const nextHsv = { ...hsv, v: nextV };
                setHsv(nextHsv);
                onUpdateSlotColor(activeIndex, hsvToHex(nextHsv.h, nextHsv.s, nextHsv.v));
              }}
              aria-label="Độ sáng màu"
              style={{
                background: `linear-gradient(to right, #000000, ${brightHex})`,
              }}
              className="w-full h-2 rounded-full appearance-none cursor-pointer accent-cyan-400 border border-slate-700"
            />
          </div>

          <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-800">
            <div className="flex items-center gap-1.5">
              <span
                className="w-5 h-5 rounded-md border border-white/25 shrink-0"
                style={{ backgroundColor: activeColor }}
              />
              <code className="text-[11px] font-mono text-slate-200 uppercase">
                {activeColor}
              </code>
            </div>
            <button
              type="button"
              onClick={() => setWheelOpen(false)}
              className="px-2 py-0.5 rounded bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-[11px] font-bold cursor-pointer"
            >
              Xong
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
