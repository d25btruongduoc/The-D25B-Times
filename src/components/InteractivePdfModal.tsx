import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist/types/src/display/api';
import { User } from 'firebase/auth';
import {
  ArrowDown,
  ArrowUp,
  Bold,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Cloud,
  CloudOff,
  CloudUpload,
  Download,
  Eraser,
  ExternalLink,
  FilePlus2,
  FileSpreadsheet,
  GalleryHorizontal,
  GalleryVertical,
  GripHorizontal,
  HardDrive,
  Highlighter,
  Italic,
  Layers,
  Loader2,
  Lock,
  Minus,
  MousePointer2,
  Pencil,
  PenTool,
  Plus,
  Redo2,
  RotateCcw,
  RotateCw,
  StickyNote,
  Trash2,
  Type,
  Underline,
  Undo2,
  UserPlus,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  authorizeGoogleDriveReadToken,
  authorizeGoogleDriveToken,
  getCachedDriveAccessToken,
  getCachedDriveReadAccessToken,
  getPublicFirebaseApiKey,
} from '../firebase';
import { savePdfNotesBackupToGoogleDrive } from '../services/driveBackupService';
import pdfWorkerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import { FourSlotColorBar } from './CircularColorPickerPopover';
import {
  autoResolveDownloadedPdfFromDevice,
  cacheValidatedPdfBuffer,
  clearDevicePdfCache,
  evictCachedPdf,
  getDeviceStorageSummary,
  isLikelyPdfBuffer,
  loadPdfArrayBufferWithDeviceCache,
  recordPdfDownloadAttempt,
} from '../services/pdfDeviceStorage';
import {
  BlankPaperStyle,
  buildDefaultPageSlots,
  HighlightColor,
  HighlightColorKey,
  loadAllDevicePdfBookStates,
  loadPdfBookStateWithCloud,
  PageRotation,
  PdfBookAnnotationState,
  PdfHighlight,
  PdfInkStroke,
  PdfNote,
  PdfPageSlot,
  PdfTextBox,
  PenKind,
  reconcilePageSlots,
  saveLocalPdfBookState,
  savePdfBookStateToCloud,
  TextBoxFontFamily,
} from '../services/pdfNotesService';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

async function openPdfDocumentWithFallback(
  data: ArrayBuffer,
  onTaskCreated?: (task: ReturnType<typeof pdfjsLib.getDocument>) => void
): Promise<PDFDocumentProxy> {
  const tryOpen = async () => {
    const task = pdfjsLib.getDocument({
      data: new Uint8Array(data.slice(0)),
    });
    onTaskCreated?.(task);
    return task.promise;
  };

  try {
    return await tryOpen();
  } catch (firstErr) {
    const msg = firstErr instanceof Error ? firstErr.message : String(firstErr);
    const isWorkerIssue =
      /worker|fetch|import|script|network|security|csp|module/i.test(msg);
    if (!isWorkerIssue) {
      throw firstErr;
    }

    // Fallback: load PDF.js worker module inside main bundle so blocked/proxied Worker URLs never fail
    const workerMod = await import('pdfjs-dist/legacy/build/pdf.worker.min.mjs');
    (globalThis as unknown as { pdfjsWorker?: unknown }).pdfjsWorker = workerMod;
    return tryOpen();
  }
}

export interface InteractivePdfModalProps {
  isOpen: boolean;
  onClose: () => void;
  bookId: string;
  title: string;
  pdfUrl: string;
  downloadUrl: string;
  directDownloadUrl?: string;
  drivePreviewUrl?: string;
  folderUrl?: string;
  sizeLabel?: string;
  user: User | null;
  autoDriveBackup?: boolean;
  onOpenMemberModal?: () => void;
}

type ReadingFlowMode = 'horizontal' | 'vertical';
type ToolMode = 'read' | 'highlight' | 'draw' | 'text';
type DrawTool = PenKind | 'eraser';
type EraserMode = 'partial' | 'stroke';

const FLOW_MODE_STORAGE_KEY = 'd25b_pdf_flow_mode';
const TEXT_DEFAULTS_STORAGE_KEY = 'd25b_pdf_text_defaults_v1';

interface TextBoxDefaults {
  fontFamily: TextBoxFontFamily;
  fontSize: number;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  color: string;
}

const DEFAULT_TEXT_PREFS: TextBoxDefaults = {
  fontFamily: 'sans',
  fontSize: 16,
  bold: false,
  italic: false,
  underline: false,
  color: '#0f172a',
};

const TEXT_FONT_OPTIONS: { id: TextBoxFontFamily; label: string; css: string }[] = [
  { id: 'sans', label: 'Sans', css: '"Plus Jakarta Sans", "Inter", system-ui, sans-serif' },
  { id: 'serif', label: 'Serif', css: 'Georgia, "Times New Roman", serif' },
  { id: 'mono', label: 'Mono', css: '"JetBrains Mono", ui-monospace, monospace' },
];

const TEXT_SIZE_PRESETS = [12, 14, 16, 18, 20, 24, 28, 32];
const PALETTES_STORAGE_KEY = 'd25b_pdf_tool_palettes_v1';

interface ToolColorPalettes {
  draw: string[];
  text: string[];
  highlight: string[];
}

const DEFAULT_TOOL_PALETTES: ToolColorPalettes = {
  draw: ['#0f172a', '#dc2626', '#2563eb', '#16a34a'],
  text: ['#0f172a', '#dc2626', '#2563eb', '#16a34a'],
  highlight: ['#facc15', '#4ade80', '#38bdf8', '#f472b6'],
};

const PRESET_HIGHLIGHT_RGBA: Record<HighlightColorKey, string> = {
  yellow: 'rgba(250, 204, 21, 0.42)',
  green: 'rgba(74, 222, 128, 0.38)',
  blue: 'rgba(56, 189, 248, 0.36)',
  pink: 'rgba(244, 114, 182, 0.36)',
};

function resolveHighlightRgba(color: HighlightColor): string {
  if (color in PRESET_HIGHLIGHT_RGBA) {
    return PRESET_HIGHLIGHT_RGBA[color as HighlightColorKey];
  }
  const clean = color.replace('#', '');
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    const r = Number.parseInt(clean.slice(0, 2), 16);
    const g = Number.parseInt(clean.slice(2, 4), 16);
    const b = Number.parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, 0.38)`;
  }
  return PRESET_HIGHLIGHT_RGBA.yellow;
}

function extractDriveIdFromUrl(url?: string): string | null {
  if (!url) return null;
  const dMatch = url.match(/\/d\/([a-zA-Z0-9_-]+)/);
  if (dMatch) return dMatch[1];
  const idMatch = url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (idMatch) return idMatch[1];
  return null;
}

const PAPER_LABELS: Record<BlankPaperStyle, string> = {
  plain: 'Trắng',
  lined: 'Kẻ ngang',
  grid: 'Ô lưới',
};

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function itemMatchesSlot(
  item: { page: number; slotId?: string },
  slot: PdfPageSlot
): boolean {
  if (item.slotId) return item.slotId === slot.id;
  return slot.kind === 'pdf' && item.page === slot.sourcePage;
}

function formatBytesMb(bytes: number): string {
  if (bytes <= 0) return '0 MB';
  const mb = bytes / (1024 * 1024);
  return mb < 1 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${mb.toFixed(1)} MB`;
}

// Build a smooth quadratic Bézier SVG path from normalized [x0, y0, x1, y1, ...] points
function buildSmoothSvgPath(points: number[], svgHeight: number): string {
  const count = Math.floor(points.length / 2);
  if (count === 0) return '';
  const px = (i: number) => points[i * 2];
  const py = (i: number) => (points[i * 2 + 1] / 1000) * svgHeight;

  if (count === 1) {
    const x = px(0);
    const y = py(0);
    return `M ${x} ${y} L ${x + 0.1} ${y + 0.1}`;
  }

  let d = `M ${px(0)} ${py(0)}`;
  for (let i = 1; i < count - 1; i += 1) {
    const midX = (px(i) + px(i + 1)) / 2;
    const midY = (py(i) + py(i + 1)) / 2;
    d += ` Q ${px(i)} ${py(i)} ${midX} ${midY}`;
  }
  const last = count - 1;
  d += ` L ${px(last)} ${py(last)}`;
  return d;
}

function pointToSegmentDistSq(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return (px - x1) * (px - x1) + (py - y1) * (py - y1);
  let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const projX = x1 + t * dx;
  const projY = y1 + t * dy;
  return (px - projX) * (px - projX) + (py - projY) * (py - projY);
}

function strokeHitTest(
  stroke: PdfInkStroke,
  nx: number,
  ny: number,
  eraserRadius = 26
): boolean {
  const pts = stroke.points;
  const count = Math.floor(pts.length / 2);
  const effectiveRadius =
    eraserRadius + (stroke.kind === 'highlighter' ? stroke.width * 1.4 : stroke.width * 0.5);
  const rSq = effectiveRadius * effectiveRadius;

  if (count === 1) {
    const dx = nx - pts[0];
    const dy = ny - pts[1];
    return dx * dx + dy * dy <= rSq;
  }

  for (let i = 0; i < count - 1; i += 1) {
    if (
      pointToSegmentDistSq(
        nx,
        ny,
        pts[i * 2],
        pts[i * 2 + 1],
        pts[(i + 1) * 2],
        pts[(i + 1) * 2 + 1]
      ) <= rSq
    ) {
      return true;
    }
  }
  return false;
}

interface SvgPt {
  x: number;
  y: number;
}

function clipPolylineByCircle(
  poly: SvgPt[],
  cx: number,
  cy: number,
  r: number,
  strokeWidth: number,
  wasSingleDot: boolean
): SvgPt[][] {
  if (poly.length === 0) return [];
  if (poly.length === 1) {
    const dx = poly[0].x - cx;
    const dy = poly[0].y - cy;
    const dotR = r + strokeWidth * (wasSingleDot ? 0.25 : 0);
    return dx * dx + dy * dy <= dotR * dotR ? [] : [poly];
  }

  const rSq = r * r;
  const output: SvgPt[][] = [];
  let activeRun: SvgPt[] = [];

  const flushActive = () => {
    if (activeRun.length >= 2) {
      output.push(activeRun);
    }
    activeRun = [];
  };

  for (let i = 0; i < poly.length - 1; i += 1) {
    const A = poly[i];
    const B = poly[i + 1];
    const dx = B.x - A.x;
    const dy = B.y - A.y;
    const fx = A.x - cx;
    const fy = A.y - cy;
    const a = dx * dx + dy * dy;

    if (a < 1e-6) {
      if (fx * fx + fy * fy > rSq) {
        if (activeRun.length === 0) activeRun.push(A);
        activeRun.push(B);
      } else {
        flushActive();
      }
      continue;
    }

    const b = 2 * (fx * dx + fy * dy);
    const c = fx * fx + fy * fy - rSq;
    const disc = b * b - 4 * a * c;

    if (disc <= 0) {
      if (activeRun.length === 0) activeRun.push(A);
      activeRun.push(B);
      continue;
    }

    const sqrtD = Math.sqrt(disc);
    const t1 = (-b - sqrtD) / (2 * a);
    const t2 = (-b + sqrtD) / (2 * a);

    if (t2 <= 0 || t1 >= 1) {
      if (activeRun.length === 0) activeRun.push(A);
      activeRun.push(B);
    } else if (t1 <= 0 && t2 >= 1) {
      flushActive();
    } else if (t1 > 0 && t2 >= 1) {
      const pExit: SvgPt = { x: A.x + t1 * dx, y: A.y + t1 * dy };
      if (activeRun.length === 0) activeRun.push(A);
      activeRun.push(pExit);
      flushActive();
    } else if (t1 <= 0 && t2 < 1) {
      const pEnter: SvgPt = { x: A.x + t2 * dx, y: A.y + t2 * dy };
      flushActive();
      activeRun = [pEnter, B];
    } else {
      const p1: SvgPt = { x: A.x + t1 * dx, y: A.y + t1 * dy };
      const p2: SvgPt = { x: A.x + t2 * dx, y: A.y + t2 * dy };
      if (activeRun.length === 0) activeRun.push(A);
      activeRun.push(p1);
      flushActive();
      activeRun = [p2, B];
    }
  }

  flushActive();
  return output;
}

function clipStrokesByEraserSegment(
  pageStrokes: PdfInkStroke[],
  fromNx: number,
  fromNy: number,
  toNx: number,
  toNy: number,
  svgHeight: number,
  eraserSize: number
): { nextStrokes: PdfInkStroke[]; changed: boolean } {
  const safeH = Math.max(100, svgHeight);
  const fromSvg: SvgPt = { x: fromNx, y: (fromNy / 1000) * safeH };
  const toSvg: SvgPt = { x: toNx, y: (toNy / 1000) * safeH };
  const r = Math.max(2, eraserSize / 2);

  const moveDx = toSvg.x - fromSvg.x;
  const moveDy = toSvg.y - fromSvg.y;
  const moveDist = Math.hypot(moveDx, moveDy);
  const step = Math.max(2, r * 0.35);
  const steps = moveDist < 0.5 ? 0 : Math.min(36, Math.max(1, Math.ceil(moveDist / step)));

  const centers: SvgPt[] = [];
  if (steps === 0) {
    centers.push(toSvg);
  } else {
    for (let k = 0; k <= steps; k += 1) {
      const t = k / steps;
      centers.push({
        x: fromSvg.x + moveDx * t,
        y: fromSvg.y + moveDy * t,
      });
    }
  }

  const segMinX = Math.min(fromSvg.x, toSvg.x);
  const segMaxX = Math.max(fromSvg.x, toSvg.x);
  const segMinY = Math.min(fromSvg.y, toSvg.y);
  const segMaxY = Math.max(fromSvg.y, toSvg.y);

  let changed = false;
  const nextStrokes: PdfInkStroke[] = [];

  for (const stroke of pageStrokes) {
    const pts = stroke.points;
    const count = Math.floor(pts.length / 2);
    if (count === 0) continue;

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    const initialPoly: SvgPt[] = new Array(count);

    for (let i = 0; i < count; i += 1) {
      const sx = pts[i * 2];
      const sy = (pts[i * 2 + 1] / 1000) * safeH;
      initialPoly[i] = { x: sx, y: sy };
      if (sx < minX) minX = sx;
      if (sx > maxX) maxX = sx;
      if (sy < minY) minY = sy;
      if (sy > maxY) maxY = sy;
    }

    const pad = r + stroke.width * 0.5 + 2;
    if (
      maxX + pad < segMinX ||
      minX - pad > segMaxX ||
      maxY + pad < segMinY ||
      minY - pad > segMaxY
    ) {
      nextStrokes.push(stroke);
      continue;
    }

    let polys: SvgPt[][] = [initialPoly];
    const wasSingleDot = count === 1;

    for (const c of centers) {
      if (polys.length === 0) break;
      const nextPolys: SvgPt[][] = [];
      for (const poly of polys) {
        const clipped = clipPolylineByCircle(poly, c.x, c.y, r, stroke.width, wasSingleDot);
        for (const item of clipped) {
          nextPolys.push(item);
        }
      }
      polys = nextPolys;
    }

    // Check if anything actually got removed or split
    if (
      polys.length === 1 &&
      polys[0].length === initialPoly.length &&
      polys[0].every((p, idx) => p.x === initialPoly[idx].x && p.y === initialPoly[idx].y)
    ) {
      nextStrokes.push(stroke);
      continue;
    }

    changed = true;

    let pieceIndex = 0;
    for (const poly of polys) {
      const normPts: number[] = [];
      for (const p of poly) {
        const nx = Math.max(0, Math.min(1000, Math.round(p.x)));
        const ny = Math.max(0, Math.min(1000, Math.round((p.y / safeH) * 1000)));
        const len = normPts.length;
        if (len >= 2 && normPts[len - 2] === nx && normPts[len - 1] === ny) continue;
        normPts.push(nx, ny);
      }
      if (wasSingleDot) {
        if (normPts.length < 2) continue;
      } else if (normPts.length < 4) {
        continue;
      }

      nextStrokes.push({
        ...stroke,
        id: pieceIndex === 0 ? stroke.id : makeId('sk'),
        points: normPts.slice(0, 600),
      });
      pieceIndex += 1;
    }
  }

  return { nextStrokes, changed };
}

interface DraftRect {
  startX: number;
  startY: number;
  curX: number;
  curY: number;
}

interface PdfPageSurfaceProps {
  pdfDoc: PDFDocumentProxy;
  slot: PdfPageSlot;
  displayPageNumber: number;
  zoom: number;
  containerWidth: number;
  defaultAspectRatio: number;
  toolMode: ToolMode;
  drawTool: DrawTool;
  eraserMode: EraserMode;
  eraserSize: number;
  penColor: string;
  penWidth: number;
  activeColor: HighlightColor;
  textDefaults: TextBoxDefaults;
  highlights: PdfHighlight[];
  strokes: PdfInkStroke[];
  textBoxes: PdfTextBox[];
  selectedTextBoxId: string | null;
  onSelectTextBox: (id: string | null) => void;
  onAddHighlight: (highlight: PdfHighlight) => void;
  onDeleteHighlight: (id: string) => void;
  onAddStroke: (stroke: PdfInkStroke) => void;
  onBeginEraseSession: () => void;
  onDeleteStroke: (id: string) => void;
  onReplaceSlotStrokes: (slotId: string, nextSlotStrokes: PdfInkStroke[]) => void;
  onAddTextBox: (textBox: PdfTextBox) => void;
  onUpdateTextBox: (
    id: string,
    patch: Partial<PdfTextBox>,
    options?: { recordHistory?: boolean; mode?: 'text' | 'discrete' }
  ) => void;
  onCommitHistorySnapshot: () => void;
  onDeleteTextBox: (id: string) => void;
  shouldRender: boolean;
  showPageBadge?: boolean;
  onRegisterElement?: (pageNumber: number, el: HTMLDivElement | null) => void;
}

function PdfPageSurface({
  pdfDoc,
  slot,
  displayPageNumber,
  zoom,
  containerWidth,
  defaultAspectRatio,
  toolMode,
  drawTool,
  eraserMode,
  eraserSize,
  penColor,
  penWidth,
  activeColor,
  textDefaults,
  highlights,
  strokes,
  textBoxes,
  selectedTextBoxId,
  onSelectTextBox,
  onAddHighlight,
  onDeleteHighlight,
  onAddStroke,
  onBeginEraseSession,
  onDeleteStroke,
  onReplaceSlotStrokes,
  onAddTextBox,
  onUpdateTextBox,
  onCommitHistorySnapshot,
  onDeleteTextBox,
  shouldRender,
  showPageBadge = false,
  onRegisterElement,
}: PdfPageSurfaceProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const renderTaskRef = useRef<RenderTask | null>(null);
  const erasedDuringDragRef = useRef<Set<string>>(new Set());
  const eraseSessionRecordedRef = useRef(false);
  const lastErasePtRef = useRef<{ nx: number; ny: number } | null>(null);
  const strokesRef = useRef<PdfInkStroke[]>(strokes);
  strokesRef.current = strokes;
  const boxGestureRef = useRef<{
    kind: 'move' | 'resize';
    id: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
  } | null>(null);

  const [isRendering, setIsRendering] = useState(false);
  const [hasRenderedOnce, setHasRenderedOnce] = useState(false);
  const [pageSize, setPageSize] = useState<{ width: number; height: number } | null>(null);
  const [draftRect, setDraftRect] = useState<DraftRect | null>(null);
  const [draftStroke, setDraftStroke] = useState<PdfInkStroke | null>(null);
  const [isErasing, setIsErasing] = useState(false);
  const [eraserCursor, setEraserCursor] = useState<{ x: number; y: number } | null>(null);

  const setRefs = useCallback(
    (el: HTMLDivElement | null) => {
      wrapperRef.current = el;
      onRegisterElement?.(displayPageNumber, el);
    },
    [onRegisterElement, displayPageNumber]
  );

  const isRotatedQuarter = slot.rotate === 90 || slot.rotate === 270;
  const blankRatio = isRotatedQuarter
    ? 1 / Math.max(0.45, defaultAspectRatio)
    : Math.max(0.45, defaultAspectRatio);

  const estimatedWidth = Math.max(260, Math.min(containerWidth, 900) * Math.min(zoom, 1.8));
  const estimatedHeight = Math.round(
    estimatedWidth / Math.max(0.45, slot.kind === 'blank' ? blankRatio : defaultAspectRatio)
  );
  const effectiveRatio = pageSize
    ? pageSize.width / Math.max(1, pageSize.height)
    : slot.kind === 'blank'
      ? blankRatio
      : defaultAspectRatio;
  const svgHeight = Math.round(1000 / Math.max(0.35, effectiveRatio));

  useEffect(() => {
    if (slot.kind === 'blank') {
      const targetWidth = Math.floor(
        Math.min(Math.max(260, containerWidth), 760) * Math.max(0.55, zoom)
      );
      const targetHeight = Math.floor(targetWidth / Math.max(0.4, blankRatio));
      setPageSize({ width: targetWidth, height: targetHeight });
      setHasRenderedOnce(true);
      setIsRendering(false);
      return;
    }

    if (!shouldRender || !slot.sourcePage) {
      if (renderTaskRef.current) {
        renderTaskRef.current.cancel();
        renderTaskRef.current = null;
      }
      return;
    }

    let cancelled = false;

    const renderPage = async () => {
      setIsRendering(true);
      try {
        if (renderTaskRef.current) {
          renderTaskRef.current.cancel();
          renderTaskRef.current = null;
        }

        const page = await pdfDoc.getPage(slot.sourcePage!);
        if (cancelled) return;

        const targetRotation = (page.rotate + (slot.rotate || 0)) % 360;
        const baseViewport = page.getViewport({ scale: 1, rotation: targetRotation });
        const fitScale = Math.min(Math.max(260, containerWidth) / baseViewport.width, 1.5);
        const cssScale = Math.max(0.45, fitScale * zoom);
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        const cssViewport = page.getViewport({ scale: cssScale, rotation: targetRotation });
        const renderViewport = page.getViewport({
          scale: cssScale * dpr,
          rotation: targetRotation,
        });

        const canvas = canvasRef.current;
        if (!canvas) return;

        canvas.width = Math.floor(renderViewport.width);
        canvas.height = Math.floor(renderViewport.height);
        canvas.style.width = `${Math.floor(cssViewport.width)}px`;
        canvas.style.height = `${Math.floor(cssViewport.height)}px`;

        setPageSize({
          width: Math.floor(cssViewport.width),
          height: Math.floor(cssViewport.height),
        });

        const task = page.render({
          canvas,
          viewport: renderViewport,
        });
        renderTaskRef.current = task;
        await task.promise;
        renderTaskRef.current = null;
        if (!cancelled) {
          setHasRenderedOnce(true);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (!msg.includes('Rendering cancelled')) {
          console.warn('[InteractivePdfModal] Page render note:', msg);
        }
      } finally {
        if (!cancelled) {
          setIsRendering(false);
        }
      }
    };

    void renderPage();

    return () => {
      cancelled = true;
      if (renderTaskRef.current) {
        renderTaskRef.current.cancel();
        renderTaskRef.current = null;
      }
    };
  }, [
    pdfDoc,
    slot.kind,
    slot.sourcePage,
    slot.rotate,
    blankRatio,
    zoom,
    containerWidth,
    shouldRender,
  ]);

  const getNormalizedPoint = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    const el = overlayRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
    return { x, y };
  }, []);

  const eraseWholeAtPoint = useCallback(
    (nx1000: number, ny1000: number) => {
      for (let i = strokes.length - 1; i >= 0; i -= 1) {
        const s = strokes[i];
        if (erasedDuringDragRef.current.has(s.id)) continue;
        if (strokeHitTest(s, nx1000, ny1000)) {
          if (!eraseSessionRecordedRef.current) {
            eraseSessionRecordedRef.current = true;
            onBeginEraseSession();
          }
          erasedDuringDragRef.current.add(s.id);
          onDeleteStroke(s.id);
        }
      }
    },
    [strokes, onBeginEraseSession, onDeleteStroke]
  );

  const erasePartialSegment = useCallback(
    (fromNx1000: number, fromNy1000: number, toNx1000: number, toNy1000: number) => {
      const { nextStrokes, changed } = clipStrokesByEraserSegment(
        strokesRef.current,
        fromNx1000,
        fromNy1000,
        toNx1000,
        toNy1000,
        svgHeight,
        eraserSize
      );
      if (!changed) return;
      if (!eraseSessionRecordedRef.current) {
        eraseSessionRecordedRef.current = true;
        onBeginEraseSession();
      }
      strokesRef.current = nextStrokes;
      onReplaceSlotStrokes(slot.id, nextStrokes);
    },
    [svgHeight, eraserSize, slot.id, onBeginEraseSession, onReplaceSlotStrokes]
  );

  const handleOverlayPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (toolMode === 'read') return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    const pt = getNormalizedPoint(event);
    if (!pt) return;

    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);

    if (toolMode === 'highlight' || toolMode === 'text') {
      if (toolMode === 'text') {
        onSelectTextBox(null);
      }
      setDraftRect({ startX: pt.x, startY: pt.y, curX: pt.x, curY: pt.y });
      return;
    }

    if (toolMode === 'draw') {
      const nx = Math.round(pt.x * 1000);
      const ny = Math.round(pt.y * 1000);
      if (drawTool === 'eraser') {
        erasedDuringDragRef.current.clear();
        eraseSessionRecordedRef.current = false;
        setIsErasing(true);
        if (eraserMode === 'partial') {
          setEraserCursor(pt);
          lastErasePtRef.current = { nx, ny };
          erasePartialSegment(nx, ny, nx, ny);
        } else {
          eraseWholeAtPoint(nx, ny);
        }
        return;
      }

      setDraftStroke({
        id: makeId('sk'),
        page: displayPageNumber,
        slotId: slot.id,
        kind: drawTool,
        color: penColor,
        width: penWidth,
        points: [nx, ny],
        createdAt: Date.now(),
      });
    }
  };

  const handleOverlayPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (boxGestureRef.current) {
      const g = boxGestureRef.current;
      const overlayRect = overlayRef.current?.getBoundingClientRect();
      if (!overlayRect || overlayRect.width <= 0 || overlayRect.height <= 0) return;
      const dxNorm = (event.clientX - g.startClientX) / overlayRect.width;
      const dyNorm = (event.clientY - g.startClientY) / overlayRect.height;

      if (g.kind === 'move') {
        const nx = Math.max(0, Math.min(1 - g.origW, g.origX + dxNorm));
        const ny = Math.max(0, Math.min(1 - g.origH, g.origY + dyNorm));
        onUpdateTextBox(
          g.id,
          {
            x: Number(nx.toFixed(4)),
            y: Number(ny.toFixed(4)),
          },
          { recordHistory: false }
        );
      } else {
        const nw = Math.max(0.1, Math.min(1 - g.origX, g.origW + dxNorm));
        const nh = Math.max(0.04, Math.min(1 - g.origY, g.origH + dyNorm));
        onUpdateTextBox(
          g.id,
          {
            w: Number(nw.toFixed(4)),
            h: Number(nh.toFixed(4)),
          },
          { recordHistory: false }
        );
      }
      return;
    }

    if (toolMode === 'read') return;
    const pt = getNormalizedPoint(event);
    if (!pt) return;

    if (toolMode === 'draw' && drawTool === 'eraser' && eraserMode === 'partial') {
      setEraserCursor(pt);
    }

    if (draftRect) {
      setDraftRect((prev) => (prev ? { ...prev, curX: pt.x, curY: pt.y } : null));
      return;
    }

    if (isErasing) {
      const nx = Math.round(pt.x * 1000);
      const ny = Math.round(pt.y * 1000);
      if (eraserMode === 'partial') {
        const prev = lastErasePtRef.current || { nx, ny };
        erasePartialSegment(prev.nx, prev.ny, nx, ny);
        lastErasePtRef.current = { nx, ny };
      } else {
        eraseWholeAtPoint(nx, ny);
      }
      return;
    }

    if (draftStroke) {
      const nx = Math.round(pt.x * 1000);
      const ny = Math.round(pt.y * 1000);
      setDraftStroke((prev) => {
        if (!prev) return null;
        const len = prev.points.length;
        if (len >= 600) return prev;
        const lx = prev.points[len - 2];
        const ly = prev.points[len - 1];
        const distSq = (nx - lx) * (nx - lx) + (ny - ly) * (ny - ly);
        if (distSq < 14) return prev;
        return { ...prev, points: [...prev.points, nx, ny] };
      });
    }
  };

  const handleOverlayPointerUp = (event?: ReactPointerEvent<HTMLDivElement>) => {
    if (event && event.pointerType !== 'mouse') {
      setEraserCursor(null);
    }
    if (boxGestureRef.current) {
      boxGestureRef.current = null;
      return;
    }

    if (draftRect) {
      const rawX = Math.min(draftRect.startX, draftRect.curX);
      const rawY = Math.min(draftRect.startY, draftRect.curY);
      const rawW = Math.abs(draftRect.curX - draftRect.startX);
      const rawH = Math.abs(draftRect.curY - draftRect.startY);
      setDraftRect(null);

      if (toolMode === 'text') {
        const isSmallTap = rawW < 0.035 && rawH < 0.025;
        const w = isSmallTap ? 0.36 : Math.max(0.14, Math.min(0.96, rawW));
        const h = isSmallTap ? 0.085 : Math.max(0.05, Math.min(0.9, rawH));
        const x = Math.max(0.02, Math.min(1 - w - 0.01, rawX));
        const y = Math.max(0.02, Math.min(1 - h - 0.01, rawY));
        const now = Date.now();
        const created: PdfTextBox = {
          id: makeId('tb'),
          page: displayPageNumber,
          slotId: slot.id,
          x: Number(x.toFixed(4)),
          y: Number(y.toFixed(4)),
          w: Number(w.toFixed(4)),
          h: Number(h.toFixed(4)),
          text: '',
          fontFamily: textDefaults.fontFamily,
          fontSize: textDefaults.fontSize,
          bold: textDefaults.bold,
          italic: textDefaults.italic,
          underline: textDefaults.underline,
          color: textDefaults.color,
          createdAt: now,
          updatedAt: now,
        };
        onAddTextBox(created);
        onSelectTextBox(created.id);
        return;
      }

      if (rawW >= 0.015 && rawH >= 0.012) {
        onAddHighlight({
          id: makeId('hl'),
          page: displayPageNumber,
          slotId: slot.id,
          x: Number(rawX.toFixed(4)),
          y: Number(rawY.toFixed(4)),
          w: Number(rawW.toFixed(4)),
          h: Number(rawH.toFixed(4)),
          color: activeColor,
          createdAt: Date.now(),
        });
      }
      return;
    }

    if (isErasing) {
      setIsErasing(false);
      erasedDuringDragRef.current.clear();
      eraseSessionRecordedRef.current = false;
      lastErasePtRef.current = null;
      return;
    }

    if (draftStroke) {
      const finished = draftStroke;
      setDraftStroke(null);
      onAddStroke(finished);
    }
  };

  const renderStrokeSvg = (stroke: PdfInkStroke) => {
    const isHighlighter = stroke.kind === 'highlighter';
    const isDashed = stroke.kind === 'dashed';
    const renderedWidth = isHighlighter ? stroke.width * 3.6 : stroke.width;

    return (
      <path
        key={stroke.id}
        d={buildSmoothSvgPath(stroke.points, svgHeight)}
        fill="none"
        stroke={stroke.color}
        strokeWidth={renderedWidth}
        strokeLinecap={isHighlighter ? 'butt' : 'round'}
        strokeLinejoin="round"
        strokeOpacity={isHighlighter ? 0.36 : 1}
        strokeDasharray={isDashed ? `${stroke.width * 3} ${stroke.width * 2.2}` : undefined}
        style={isHighlighter ? { mixBlendMode: 'multiply' } : undefined}
      />
    );
  };

  const draftStyle = draftRect
    ? toolMode === 'text'
      ? {
          left: `${Math.min(draftRect.startX, draftRect.curX) * 100}%`,
          top: `${Math.min(draftRect.startY, draftRect.curY) * 100}%`,
          width: `${Math.max(Math.abs(draftRect.curX - draftRect.startX), 0.02) * 100}%`,
          height: `${Math.max(Math.abs(draftRect.curY - draftRect.startY), 0.02) * 100}%`,
          backgroundColor: 'rgba(56, 189, 248, 0.14)',
        }
      : {
          left: `${Math.min(draftRect.startX, draftRect.curX) * 100}%`,
          top: `${Math.min(draftRect.startY, draftRect.curY) * 100}%`,
          width: `${Math.abs(draftRect.curX - draftRect.startX) * 100}%`,
          height: `${Math.abs(draftRect.curY - draftRect.startY) * 100}%`,
          backgroundColor: resolveHighlightRgba(activeColor),
        }
    : null;

  const cursorClass =
    toolMode === 'highlight' || toolMode === 'text'
      ? 'cursor-crosshair touch-none'
      : toolMode === 'draw'
        ? drawTool === 'eraser'
          ? eraserMode === 'partial'
            ? 'cursor-none touch-none'
            : 'cursor-cell touch-none'
          : 'cursor-crosshair touch-none'
        : 'pointer-events-none';

  const displayScale = (pageSize?.width || estimatedWidth) / 720;

  return (
    <div
      ref={setRefs}
      data-page={displayPageNumber}
      style={
        slot.kind === 'blank' && pageSize
          ? { width: `${pageSize.width}px`, height: `${pageSize.height}px` }
          : !pageSize
            ? { width: `${Math.round(estimatedWidth)}px`, minHeight: `${estimatedHeight}px` }
            : undefined
      }
      className="relative inline-block bg-white rounded-md shadow-[0_14px_38px_rgba(0,0,0,0.48)] overflow-hidden select-none shrink-0"
    >
      {slot.kind === 'pdf' ? (
        <canvas ref={canvasRef} className="block" />
      ) : (
        <div
          className="w-full h-full bg-white"
          style={
            slot.paper === 'lined'
              ? {
                  backgroundImage:
                    'repeating-linear-gradient(to bottom, transparent 0px, transparent 31px, rgba(148,163,184,0.32) 31px, rgba(148,163,184,0.32) 32px)',
                  backgroundPosition: '0 24px',
                }
              : slot.paper === 'grid'
                ? {
                    backgroundImage:
                      'linear-gradient(to right, rgba(148,163,184,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.22) 1px, transparent 1px)',
                    backgroundSize: '26px 26px',
                  }
                : undefined
          }
        />
      )}

      {slot.kind === 'blank' &&
        strokes.length === 0 &&
        highlights.length === 0 &&
        textBoxes.length === 0 && (
          <div className="pointer-events-none absolute inset-x-0 top-5 text-center text-xs text-slate-400">
            Trang trống ({PAPER_LABELS[slot.paper || 'plain']}) · Chọn <strong>Viết</strong> hoặc{' '}
            <strong>Văn bản</strong> để ghi chép
          </div>
        )}

      {slot.kind === 'pdf' && !shouldRender && !hasRenderedOnce && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-100 text-slate-400 text-xs font-mono">
          Trang {displayPageNumber}
        </div>
      )}

      {/* Smooth Vector Freehand Ink Layer */}
      <svg
        viewBox={`0 0 1000 ${svgHeight}`}
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 w-full h-full"
        aria-hidden="true"
      >
        {strokes.map(renderStrokeSvg)}
        {draftStroke && renderStrokeSvg(draftStroke)}
      </svg>

      {/* Interactive Highlight, Text Box & Draw Capture Overlay */}
      <div
        ref={overlayRef}
        onPointerEnter={(e) => {
          if (toolMode === 'draw' && drawTool === 'eraser' && eraserMode === 'partial') {
            const pt = getNormalizedPoint(e);
            if (pt) setEraserCursor(pt);
          }
        }}
        onPointerLeave={() => {
          setEraserCursor(null);
        }}
        onPointerDown={handleOverlayPointerDown}
        onPointerMove={handleOverlayPointerMove}
        onPointerUp={handleOverlayPointerUp}
        onPointerCancel={handleOverlayPointerUp}
        className={`absolute inset-0 ${cursorClass}`}
      >
        {highlights.map((hl) => (
          <div
            key={hl.id}
            className={`group/hl absolute rounded-[2px] ${
              toolMode === 'read' ? 'pointer-events-auto' : 'pointer-events-none'
            }`}
            style={{
              left: `${hl.x * 100}%`,
              top: `${hl.y * 100}%`,
              width: `${hl.w * 100}%`,
              height: `${hl.h * 100}%`,
              backgroundColor: resolveHighlightRgba(hl.color),
              mixBlendMode: 'multiply',
            }}
          >
            {toolMode === 'read' && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteHighlight(hl.id);
                }}
                title="Xóa vùng tô sáng"
                aria-label="Xóa vùng tô sáng"
                className="opacity-0 group-hover/hl:opacity-100 absolute -top-2.5 -right-2.5 w-5 h-5 rounded-full bg-slate-900 text-white border border-slate-600 flex items-center justify-center shadow cursor-pointer transition-opacity"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        ))}

        {/* Editable On-Page Text Boxes */}
        {textBoxes.map((tb) => {
          const isSelected = selectedTextBoxId === tb.id;
          const fontOption =
            TEXT_FONT_OPTIONS.find((f) => f.id === tb.fontFamily) || TEXT_FONT_OPTIONS[0];
          const computedFontPx = Math.max(9, tb.fontSize * displayScale);
          const allowInteract = toolMode === 'text' || toolMode === 'read';

          return (
            <div
              key={tb.id}
              onPointerDown={(e) => {
                if (!allowInteract) return;
                e.stopPropagation();
                onSelectTextBox(tb.id);
              }}
              style={{
                left: `${tb.x * 100}%`,
                top: `${tb.y * 100}%`,
                width: `${tb.w * 100}%`,
                height: `${tb.h * 100}%`,
              }}
              className={`group/tb absolute rounded transition-colors ${
                allowInteract ? 'pointer-events-auto' : 'pointer-events-none'
              } ${
                isSelected
                  ? 'border border-cyan-500 bg-white/75 shadow-sm ring-1 ring-cyan-400/50 z-10'
                  : toolMode === 'text'
                    ? 'border border-dashed border-cyan-500/45 bg-white/35 hover:border-cyan-500'
                    : 'border border-transparent hover:border-cyan-400/40'
              }`}
            >
              {/* Move & Delete Bar */}
              {(isSelected || toolMode === 'text') && (
                <div
                  className={`absolute -top-5 left-0 flex items-center gap-1 rounded-t bg-slate-900/90 text-white px-1.5 py-0.5 text-[10px] shadow ${
                    isSelected ? 'opacity-100' : 'opacity-0 group-hover/tb:opacity-100'
                  } transition-opacity`}
                >
                  <span
                    role="button"
                    tabIndex={-1}
                    title="Kéo để di chuyển ô văn bản"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      onCommitHistorySnapshot();
                      boxGestureRef.current = {
                        kind: 'move',
                        id: tb.id,
                        startClientX: e.clientX,
                        startClientY: e.clientY,
                        origX: tb.x,
                        origY: tb.y,
                        origW: tb.w,
                        origH: tb.h,
                      };
                      overlayRef.current?.setPointerCapture(e.pointerId);
                    }}
                    className="inline-flex items-center gap-0.5 cursor-grab active:cursor-grabbing text-cyan-300"
                  >
                    <GripHorizontal className="w-3 h-3" />
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteTextBox(tb.id);
                    }}
                    title="Xóa ô văn bản"
                    aria-label="Xóa ô văn bản"
                    className="text-slate-300 hover:text-rose-400 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}

              <textarea
                data-pdf-textbox="true"
                value={tb.text}
                autoFocus={isSelected && tb.text.length === 0}
                onFocus={() => onSelectTextBox(tb.id)}
                onChange={(e) =>
                  onUpdateTextBox(
                    tb.id,
                    {
                      text: e.target.value.slice(0, 2000),
                      updatedAt: Date.now(),
                    },
                    { recordHistory: true, mode: 'text' }
                  )
                }
                placeholder={isSelected || toolMode === 'text' ? 'Nhập văn bản...' : ''}
                spellCheck={false}
                style={{
                  fontFamily: fontOption.css,
                  fontSize: `${computedFontPx}px`,
                  fontWeight: tb.bold ? 700 : 400,
                  fontStyle: tb.italic ? 'italic' : 'normal',
                  textDecoration: tb.underline ? 'underline' : 'none',
                  color: tb.color || '#0f172a',
                  lineHeight: 1.32,
                }}
                className="w-full h-full resize-none bg-transparent px-1 py-0.5 focus:outline-none overflow-hidden select-text placeholder:text-slate-400/80"
              />

              {/* Bottom-Right Resize Corner Handle */}
              {(isSelected || toolMode === 'text') && (
                <div
                  title="Kéo để đổi kích thước khung"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    onCommitHistorySnapshot();
                    boxGestureRef.current = {
                      kind: 'resize',
                      id: tb.id,
                      startClientX: e.clientX,
                      startClientY: e.clientY,
                      origX: tb.x,
                      origY: tb.y,
                      origW: tb.w,
                      origH: tb.h,
                    };
                    overlayRef.current?.setPointerCapture(e.pointerId);
                  }}
                  className={`absolute -bottom-1 -right-1 w-3 h-3 rounded-sm bg-cyan-500 border border-white cursor-nwse-resize ${
                    isSelected ? 'opacity-100' : 'opacity-0 group-hover/tb:opacity-100'
                  }`}
                />
              )}
            </div>
          );
        })}

        {draftStyle && (
          <div
            className={`absolute rounded-[2px] pointer-events-none border ${
              toolMode === 'text'
                ? 'border-dashed border-cyan-500'
                : 'border-dashed border-slate-800/40'
            }`}
            style={
              toolMode === 'text'
                ? draftStyle
                : { ...draftStyle, mixBlendMode: 'multiply' }
            }
          />
        )}

        {toolMode === 'draw' && drawTool === 'eraser' && eraserMode === 'partial' && eraserCursor && (
          <div
            aria-hidden="true"
            style={{
              left: `${eraserCursor.x * 100}%`,
              top: `${eraserCursor.y * 100}%`,
              width: `${(eraserSize / 1000) * 100}%`,
              aspectRatio: '1 / 1',
              transform: 'translate(-50%, -50%)',
            }}
            className={`pointer-events-none absolute z-30 rounded-full border-2 flex items-center justify-center ${
              isErasing
                ? 'border-rose-500 bg-rose-400/25 shadow-[0_0_0_1.5px_rgba(255,255,255,0.9)]'
                : 'border-rose-500/85 bg-white/35 shadow-[0_0_0_1.5px_rgba(15,23,42,0.45)]'
            }`}
          >
            <span className="w-1 h-1 rounded-full bg-rose-600/85" />
          </div>
        )}
      </div>

      {showPageBadge && (
        <span className="pointer-events-none absolute bottom-2 right-2 px-2 py-0.5 rounded bg-slate-900/70 text-[10px] font-mono text-slate-100">
          Tr. {displayPageNumber}
        </span>
      )}

      {isRendering && (
        <div className="absolute top-2 right-2 p-1.5 rounded-full bg-slate-900/75 text-cyan-300 pointer-events-none">
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        </div>
      )}
    </div>
  );
}

export function InteractivePdfModal({
  isOpen,
  onClose,
  bookId,
  title,
  pdfUrl,
  downloadUrl,
  directDownloadUrl,
  drivePreviewUrl,
  folderUrl,
  sizeLabel,
  user,
  autoDriveBackup = false,
  onOpenMemberModal,
}: InteractivePdfModalProps) {
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const [pdfBasePages, setPdfBasePages] = useState(0);
  const [pageSlots, setPageSlots] = useState<PdfPageSlot[]>([]);
  const [savedPageSlots, setSavedPageSlots] = useState<PdfPageSlot[] | undefined>(undefined);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageInput, setPageInput] = useState('1');
  const [zoom, setZoom] = useState(1.1);
  const [containerWidth, setContainerWidth] = useState(760);
  const [defaultAspectRatio, setDefaultAspectRatio] = useState(0.71);
  const [isLoadingDoc, setIsLoadingDoc] = useState(true);
  const [loadProgress, setLoadProgress] = useState(0);
  const [loadedFromDeviceCache, setLoadedFromDeviceCache] = useState(false);
  const [docError, setDocError] = useState<string | null>(null);
  const [docErrorDetail, setDocErrorDetail] = useState<string | null>(null);
  const [useDriveEmbed, setUseDriveEmbed] = useState(false);
  const [backendUnavailable, setBackendUnavailable] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);

  const [flowMode, setFlowMode] = useState<ReadingFlowMode>(() => {
    try {
      const saved = window.localStorage.getItem(FLOW_MODE_STORAGE_KEY);
      return saved === 'vertical' ? 'vertical' : 'horizontal';
    } catch {
      return 'horizontal';
    }
  });
  const [renderedPages, setRenderedPages] = useState<Set<number>>(() => new Set([1, 2]));

  const [toolMode, setToolMode] = useState<ToolMode>('read');
  const [drawTool, setDrawTool] = useState<DrawTool>('pen');
  const [eraserMode, setEraserMode] = useState<EraserMode>('partial');
  const [eraserSize, setEraserSize] = useState<number>(24);
  const [penWidth, setPenWidth] = useState<number>(6);
  const [toolPalettes, setToolPalettes] = useState<ToolColorPalettes>(() => {
    try {
      const raw = window.localStorage.getItem(PALETTES_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<ToolColorPalettes>;
        const validList = (arr: unknown, fallback: string[]) =>
          Array.isArray(arr) &&
          arr.length === 4 &&
          arr.every((c) => typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c))
            ? (arr as string[])
            : fallback;
        return {
          draw: validList(parsed.draw, DEFAULT_TOOL_PALETTES.draw),
          text: validList(parsed.text, DEFAULT_TOOL_PALETTES.text),
          highlight: validList(parsed.highlight, DEFAULT_TOOL_PALETTES.highlight),
        };
      }
    } catch {
      // Ignore storage failures
    }
    return DEFAULT_TOOL_PALETTES;
  });
  const [drawColorIdx, setDrawColorIdx] = useState<number>(1);
  const [textColorIdx, setTextColorIdx] = useState<number>(0);
  const [highlightColorIdx, setHighlightColorIdx] = useState<number>(0);

  const penColor = toolPalettes.draw[drawColorIdx] || toolPalettes.draw[0];
  const activeColor: HighlightColor =
    toolPalettes.highlight[highlightColorIdx] || toolPalettes.highlight[0];
  const [confirmClearPage, setConfirmClearPage] = useState(false);

  const [textDefaults, setTextDefaults] = useState<TextBoxDefaults>(() => {
    try {
      const raw = window.localStorage.getItem(TEXT_DEFAULTS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<TextBoxDefaults>;
        return {
          fontFamily:
            parsed.fontFamily === 'serif' || parsed.fontFamily === 'mono'
              ? parsed.fontFamily
              : 'sans',
          fontSize:
            typeof parsed.fontSize === 'number' && parsed.fontSize >= 10 && parsed.fontSize <= 48
              ? Math.round(parsed.fontSize)
              : 16,
          bold: Boolean(parsed.bold),
          italic: Boolean(parsed.italic),
          underline: Boolean(parsed.underline),
          color: typeof parsed.color === 'string' ? parsed.color : '#0f172a',
        };
      }
    } catch {
      // Ignore storage failures
    }
    return DEFAULT_TEXT_PREFS;
  });

  const [highlights, setHighlights] = useState<PdfHighlight[]>([]);
  const [strokes, setStrokes] = useState<PdfInkStroke[]>([]);
  const [textBoxes, setTextBoxes] = useState<PdfTextBox[]>([]);
  const [selectedTextBoxId, setSelectedTextBoxId] = useState<string | null>(null);
  const [notes, setNotes] = useState<PdfNote[]>([]);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  const [isNotesOpen, setIsNotesOpen] = useState(true);
  const [isPageManagerOpen, setIsPageManagerOpen] = useState(false);
  const [blankPaperChoice, setBlankPaperChoice] = useState<BlankPaperStyle>('lined');
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [confirmResetPages, setConfirmResetPages] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isAutoLoadingDevice, setIsAutoLoadingDevice] = useState(false);
  const [deviceAutoStatus, setDeviceAutoStatus] = useState<string | null>(null);
  const [driveSyncing, setDriveSyncing] = useState(false);
  const [driveStatusText, setDriveStatusText] = useState<string | null>(null);
  const [deviceCacheBytes, setDeviceCacheBytes] = useState<number>(0);

  const [noteScope, setNoteScope] = useState<'page' | 'all'>('page');
  const [newNoteText, setNewNoteText] = useState('');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingNoteText, setEditingNoteText] = useState('');

  const [annotationsLoaded, setAnnotationsLoaded] = useState(false);
  const [syncState, setSyncState] = useState<'idle' | 'saving' | 'saved' | 'local' | 'error'>(
    'idle'
  );

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const pageElementsRef = useRef<Map<number, HTMLDivElement>>(new Map());
  const sourceBufferRef = useRef<ArrayBuffer | null>(null);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const lastDriveSyncRef = useRef<number>(0);
  const undoStackRef = useRef<
    { highlights: PdfHighlight[]; strokes: PdfInkStroke[]; textBoxes: PdfTextBox[] }[]
  >([]);
  const redoStackRef = useRef<
    { highlights: PdfHighlight[]; strokes: PdfInkStroke[]; textBoxes: PdfTextBox[] }[]
  >([]);
  const latestAnnotationsRef = useRef<{
    highlights: PdfHighlight[];
    strokes: PdfInkStroke[];
    textBoxes: PdfTextBox[];
  }>({ highlights: [], strokes: [], textBoxes: [] });
  const textEditHistoryLockRef = useRef<{ id: string; until: number } | null>(null);
  const isVerifiedMember = Boolean(user && user.emailVerified);
  const effectiveDownloadUrl =
    backendUnavailable && directDownloadUrl ? directDownloadUrl : downloadUrl;
  const resolvedDriveFileId = useMemo(
    () => extractDriveIdFromUrl(directDownloadUrl) || extractDriveIdFromUrl(drivePreviewUrl),
    [directDownloadUrl, drivePreviewUrl]
  );

  const totalPages = pageSlots.length;
  const currentSlot = pageSlots[currentPage - 1];

  useEffect(() => {
    latestAnnotationsRef.current = { highlights, strokes, textBoxes };
  }, [highlights, strokes, textBoxes]);

  useEffect(() => {
    try {
      window.localStorage.setItem(FLOW_MODE_STORAGE_KEY, flowMode);
    } catch {
      // Ignore storage failures
    }
  }, [flowMode]);

  useEffect(() => {
    try {
      window.localStorage.setItem(TEXT_DEFAULTS_STORAGE_KEY, JSON.stringify(textDefaults));
    } catch {
      // Ignore storage failures
    }
  }, [textDefaults]);

  useEffect(() => {
    try {
      window.localStorage.setItem(PALETTES_STORAGE_KEY, JSON.stringify(toolPalettes));
    } catch {
      // Ignore storage failures
    }
  }, [toolPalettes]);

  useEffect(() => {
    setConfirmClearPage(false);
    setConfirmResetPages(false);
  }, [currentPage, toolMode, isPageManagerOpen]);

  useEffect(() => {
    if (!deviceAutoStatus) return;
    const t = window.setTimeout(() => setDeviceAutoStatus(null), 7000);
    return () => window.clearTimeout(t);
  }, [deviceAutoStatus]);

  useEffect(() => {
    if (!isOpen) return;
    const el = scrollContainerRef.current;
    if (!el) return;

    const updateWidth = () => {
      setContainerWidth(Math.max(260, el.clientWidth - 40));
    };
    updateWidth();

    const observer = new ResizeObserver(updateWidth);
    observer.observe(el);
    return () => observer.disconnect();
  }, [isOpen, isNotesOpen]);

  // Reconcile pageSlots once both PDF page count & saved page order are ready
  useEffect(() => {
    if (!pdfBasePages) return;
    const nextSlots = reconcilePageSlots(savedPageSlots, pdfBasePages);
    setPageSlots(nextSlots);
    setCurrentPage((prev) => Math.max(1, Math.min(nextSlots.length, prev)));
  }, [pdfBasePages, savedPageSlots]);

  const jumpToPage = useCallback(
    (targetPage: number) => {
      if (!totalPages) return;
      const clamped = Math.max(1, Math.min(totalPages, targetPage));
      setCurrentPage(clamped);
      if (flowMode === 'vertical') {
        const el = pageElementsRef.current.get(clamped);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      } else if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = 0;
      }
    },
    [totalPages, flowMode]
  );

  const handleRegisterPageElement = useCallback((pageNum: number, el: HTMLDivElement | null) => {
    if (el) {
      pageElementsRef.current.set(pageNum, el);
    } else {
      pageElementsRef.current.delete(pageNum);
    }
  }, []);

  useEffect(() => {
    if (!isOpen || !pdfDoc || flowMode !== 'vertical' || !totalPages) return;
    const root = scrollContainerRef.current;
    if (!root) return;

    const visibleRatios = new Map<number, number>();

    const observer = new IntersectionObserver(
      (entries) => {
        setRenderedPages((prev) => {
          const next = new Set(prev);
          let changed = false;
          for (const entry of entries) {
            const p = Number(entry.target.getAttribute('data-page'));
            if (!p) continue;
            if (entry.isIntersecting) {
              visibleRatios.set(p, entry.intersectionRatio);
              for (const adj of [p - 1, p, p + 1]) {
                if (adj >= 1 && adj <= totalPages && !next.has(adj)) {
                  next.add(adj);
                  changed = true;
                }
              }
            } else {
              visibleRatios.delete(p);
            }
          }
          return changed ? next : prev;
        });

        let bestPage = 0;
        let bestRatio = 0;
        visibleRatios.forEach((ratio, p) => {
          if (ratio > bestRatio) {
            bestRatio = ratio;
            bestPage = p;
          }
        });
        if (bestPage > 0) {
          setCurrentPage(bestPage);
        }
      },
      {
        root,
        rootMargin: '250px 0px',
        threshold: [0.05, 0.25, 0.5, 0.75],
      }
    );

    pageElementsRef.current.forEach((el) => observer.observe(el));

    return () => observer.disconnect();
  }, [isOpen, pdfDoc, flowMode, totalPages]);

  useEffect(() => {
    if (!isOpen || !pdfDoc || flowMode !== 'vertical' || !totalPages) return;
    setRenderedPages((prev) => {
      const next = new Set(prev);
      for (const adj of [currentPage - 1, currentPage, currentPage + 1]) {
        if (adj >= 1 && adj <= totalPages) next.add(adj);
      }
      return next;
    });
    const timer = window.setTimeout(() => {
      const el = pageElementsRef.current.get(currentPage);
      if (el) {
        el.scrollIntoView({ behavior: 'auto', block: 'start' });
      }
    }, 60);
    return () => window.clearTimeout(timer);
    // Intentionally run when switching flowMode or opening PDF
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flowMode, isOpen, pdfDoc]);

  const shortcutHandlersRef = useRef<{
    undo: () => void;
    redo: () => void;
    toggleFormat: (field: 'bold' | 'italic' | 'underline') => void;
    stepFontSize: (delta: number) => void;
  }>({
    undo: () => undefined,
    redo: () => undefined,
    toggleFormat: () => undefined,
    stepFontSize: () => undefined,
  });

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isSidebarNoteOrPageInput =
        target?.getAttribute('data-sidebar-note') === 'true' ||
        target?.getAttribute('data-page-input') === 'true';
      const isPdfTextBox = target?.getAttribute('data-pdf-textbox') === 'true';
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable;

      if (event.key === 'Escape') {
        if (isPageManagerOpen) {
          setIsPageManagerOpen(false);
        } else if (editingNoteId) {
          setEditingNoteId(null);
        } else {
          onClose();
        }
        return;
      }

      const mod = (event.ctrlKey || event.metaKey) && !event.altKey;
      if (mod && !isSidebarNoteOrPageInput) {
        const lowerKey = event.key.toLowerCase();
        if (lowerKey === 'z') {
          event.preventDefault();
          if (event.shiftKey) {
            shortcutHandlersRef.current.redo();
          } else {
            shortcutHandlersRef.current.undo();
          }
          return;
        }
        if (!event.shiftKey && lowerKey === 'b') {
          event.preventDefault();
          shortcutHandlersRef.current.toggleFormat('bold');
          return;
        }
        if (!event.shiftKey && lowerKey === 'u') {
          event.preventDefault();
          shortcutHandlersRef.current.toggleFormat('underline');
          return;
        }
        if (!event.shiftKey && lowerKey === 'i') {
          event.preventDefault();
          shortcutHandlersRef.current.toggleFormat('italic');
          return;
        }
        if (event.key === ']' || event.code === 'BracketRight') {
          event.preventDefault();
          shortcutHandlersRef.current.stepFontSize(2);
          return;
        }
        if (event.key === '[' || event.code === 'BracketLeft') {
          event.preventDefault();
          shortcutHandlersRef.current.stepFontSize(-2);
          return;
        }
      }

      if (isTyping || isPdfTextBox || !totalPages) return;
      if (event.key === 'ArrowRight') {
        jumpToPage(currentPage + 1);
      } else if (event.key === 'ArrowLeft') {
        jumpToPage(currentPage - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, totalPages, currentPage, editingNoteId, isPageManagerOpen, onClose, jumpToPage]);

  useEffect(() => {
    setPageInput(String(currentPage));
  }, [currentPage]);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setAnnotationsLoaded(false);

    void loadPdfBookStateWithCloud(bookId, user?.uid, user?.emailVerified).then(
      ({ state, syncedFromCloud }) => {
        if (cancelled) return;
        undoStackRef.current = [];
        redoStackRef.current = [];
        setCanUndo(false);
        setCanRedo(false);
        setHighlights(state.highlights);
        setStrokes(state.strokes);
        setTextBoxes(state.textBoxes || []);
        setNotes(state.notes);
        setSavedPageSlots(state.pages);
        if (state.lastPage > 1) {
          setCurrentPage(state.lastPage);
        }
        setSyncState(isVerifiedMember && syncedFromCloud ? 'saved' : 'local');
        setAnnotationsLoaded(true);
      }
    );

    return () => {
      cancelled = true;
    };
  }, [isOpen, bookId, user?.uid, user?.emailVerified, isVerifiedMember]);

  useEffect(() => {
    if (!isOpen || !annotationsLoaded) return;

    const snapshot: PdfBookAnnotationState = {
      highlights,
      notes,
      strokes,
      textBoxes,
      pages: pageSlots.length > 0 ? pageSlots : savedPageSlots,
      lastPage: currentPage,
      updatedAt: Date.now(),
    };
    saveLocalPdfBookState(bookId, snapshot, user?.uid);

    if (!isVerifiedMember || !user?.uid) {
      setSyncState('local');
      return;
    }

    setSyncState('saving');
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
    }
    const uid = user.uid;
    saveTimerRef.current = window.setTimeout(() => {
      void savePdfBookStateToCloud(bookId, uid, snapshot).then(async (ok) => {
        setSyncState(ok ? 'saved' : 'error');

        // Also auto-sync to user's personal Google Drive if enabled and Drive session token is active
        const driveToken = getCachedDriveAccessToken();
        const now = Date.now();
        if (autoDriveBackup && driveToken && now - lastDriveSyncRef.current >= 5000) {
          lastDriveSyncRef.current = now;
          try {
            const allBooks = await loadAllDevicePdfBookStates(uid);
            await savePdfNotesBackupToGoogleDrive(driveToken, allBooks);
          } catch {
            // Non-blocking background Drive backup
          }
        }
      });
    }, 900);

    return () => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, [
    isOpen,
    annotationsLoaded,
    bookId,
    highlights,
    notes,
    strokes,
    textBoxes,
    pageSlots,
    savedPageSlots,
    currentPage,
    isVerifiedMember,
    autoDriveBackup,
    user?.uid,
  ]);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    const abortCtrl = new AbortController();
    let activeTask: ReturnType<typeof pdfjsLib.getDocument> | null = null;
    let loadedDoc: PDFDocumentProxy | null = null;

    setIsLoadingDoc(true);
    setLoadProgress(0);
    setLoadedFromDeviceCache(false);
    setDocError(null);
    setDocErrorDetail(null);
    setUseDriveEmbed(false);
    sourceBufferRef.current = null;

    const loadDocPipeline = async () => {
      let attempt = await loadPdfArrayBufferWithDeviceCache(
        bookId,
        pdfUrl,
        (pct) => {
          if (!cancelled) setLoadProgress(pct);
        },
        abortCtrl.signal,
        { forceRefresh: reloadNonce > 0 }
      );
      if (cancelled) return;

      let doc: PDFDocumentProxy;
      try {
        doc = await openPdfDocumentWithFallback(attempt.data, (task) => {
          activeTask = task;
        });
      } catch (parseErr) {
        if (!attempt.fromDeviceCache || cancelled) {
          throw parseErr;
        }
        // Cached PDF copy may have been truncated/corrupted -> evict and re-fetch once fresh
        await evictCachedPdf(pdfUrl);
        setLoadProgress(0);
        attempt = await loadPdfArrayBufferWithDeviceCache(
          bookId,
          pdfUrl,
          (pct) => {
            if (!cancelled) setLoadProgress(pct);
          },
          abortCtrl.signal,
          { forceRefresh: true }
        );
        if (cancelled) return;
        doc = await openPdfDocumentWithFallback(attempt.data, (task) => {
          activeTask = task;
        });
      }

      if (cancelled) {
        void doc.cleanup();
        return;
      }

      sourceBufferRef.current = attempt.data;
      setLoadedFromDeviceCache(attempt.fromDeviceCache);
      void getDeviceStorageSummary().then((summary) => {
        if (!cancelled) setDeviceCacheBytes(summary.cachedPdfBytes);
      });

      loadedDoc = doc;
      try {
        const p1 = await doc.getPage(1);
        const vp = p1.getViewport({ scale: 1 });
        if (!cancelled && vp.height > 0) {
          setDefaultAspectRatio(vp.width / vp.height);
        }
      } catch {
        // Keep default A4 ratio fallback
      }
      if (cancelled) return;
      setPdfDoc(doc);
      setPdfBasePages(doc.numPages);
      setUseDriveEmbed(false);
      setIsLoadingDoc(false);
    };

    void loadDocPipeline().catch((err) => {
      if (cancelled) return;
      const detail = err instanceof Error ? err.message : String(err);
      const isStatic404 =
        /HTTP 404|HTTP 405|HTML thay vì tệp PDF/i.test(detail) &&
        !/Không tìm thấy tệp đọc trực tiếp/i.test(detail);
      if (isStatic404) {
        setBackendUnavailable(true);
      }
      console.error('[InteractivePdfModal] Load error:', err);
      if (drivePreviewUrl) {
        setUseDriveEmbed(true);
        setDocErrorDetail(detail ? detail.slice(0, 180) : null);
        setIsLoadingDoc(false);
        return;
      }
      setDocError(
        'Không thể tải tệp PDF ngay lúc này. Bạn có thể thử tải lại, nạp tệp PDF từ máy hoặc mở thư mục gốc trên Google Drive.'
      );
      setDocErrorDetail(detail ? detail.slice(0, 180) : null);
      setIsLoadingDoc(false);
    });

    return () => {
      cancelled = true;
      abortCtrl.abort();
      if (activeTask) {
        void activeTask.destroy();
      }
      if (loadedDoc) {
        void loadedDoc.cleanup();
      }
      setPdfDoc(null);
      setPdfBasePages(0);
      pageElementsRef.current.clear();
    };
  }, [isOpen, bookId, pdfUrl, reloadNonce]);

  const handleSwipeStart = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (flowMode !== 'horizontal' || toolMode !== 'read') return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    swipeStartRef.current = { x: event.clientX, y: event.clientY };
  };

  const handleSwipeEnd = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (flowMode !== 'horizontal' || toolMode !== 'read' || !swipeStartRef.current) return;
    const dx = event.clientX - swipeStartRef.current.x;
    const dy = event.clientY - swipeStartRef.current.y;
    swipeStartRef.current = null;

    if (Math.abs(dx) >= 65 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0) {
        jumpToPage(currentPage + 1);
      } else {
        jumpToPage(currentPage - 1);
      }
    }
  };

  const slotIndexMap = useMemo(() => {
    const map = new Map<string, number>();
    pageSlots.forEach((slot, idx) => {
      map.set(slot.id, idx + 1);
    });
    return map;
  }, [pageSlots]);

  const resolveNoteDisplayPage = useCallback(
    (note: PdfNote): number => {
      if (note.slotId && slotIndexMap.has(note.slotId)) {
        return slotIndexMap.get(note.slotId)!;
      }
      const origSlotId = `pdf:${note.page}`;
      if (slotIndexMap.has(origSlotId)) {
        return slotIndexMap.get(origSlotId)!;
      }
      return note.page;
    },
    [slotIndexMap]
  );

  const highlightsBySlot = useMemo(() => {
    const map = new Map<string, PdfHighlight[]>();
    for (const slot of pageSlots) {
      const list = highlights.filter((h) => itemMatchesSlot(h, slot));
      if (list.length > 0) map.set(slot.id, list);
    }
    return map;
  }, [highlights, pageSlots]);

  const strokesBySlot = useMemo(() => {
    const map = new Map<string, PdfInkStroke[]>();
    for (const slot of pageSlots) {
      const list = strokes.filter((s) => itemMatchesSlot(s, slot));
      if (list.length > 0) map.set(slot.id, list);
    }
    return map;
  }, [strokes, pageSlots]);

  const notesBySlot = useMemo(() => {
    const map = new Map<string, PdfNote[]>();
    for (const slot of pageSlots) {
      const list = notes.filter((n) => itemMatchesSlot(n, slot));
      if (list.length > 0) map.set(slot.id, list);
    }
    return map;
  }, [notes, pageSlots]);

  const textBoxesBySlot = useMemo(() => {
    const map = new Map<string, PdfTextBox[]>();
    for (const slot of pageSlots) {
      const list = textBoxes.filter((tb) => itemMatchesSlot(tb, slot));
      if (list.length > 0) map.set(slot.id, list);
    }
    return map;
  }, [textBoxes, pageSlots]);

  const pageHighlights = currentSlot ? highlightsBySlot.get(currentSlot.id) || [] : [];
  const pageStrokes = currentSlot ? strokesBySlot.get(currentSlot.id) || [] : [];
  const pageTextBoxes = currentSlot ? textBoxesBySlot.get(currentSlot.id) || [] : [];

  const selectedTextBox = useMemo(
    () => (selectedTextBoxId ? textBoxes.find((tb) => tb.id === selectedTextBoxId) || null : null),
    [textBoxes, selectedTextBoxId]
  );

  const annotatedPages = useMemo(() => {
    const pages: number[] = [];
    pageSlots.forEach((slot, idx) => {
      if (
        highlightsBySlot.has(slot.id) ||
        strokesBySlot.has(slot.id) ||
        notesBySlot.has(slot.id) ||
        textBoxesBySlot.has(slot.id)
      ) {
        pages.push(idx + 1);
      }
    });
    return pages;
  }, [pageSlots, highlightsBySlot, strokesBySlot, notesBySlot, textBoxesBySlot]);

  const visibleNotes = useMemo(() => {
    const filtered =
      noteScope === 'page' && currentSlot
        ? notes.filter((n) => itemMatchesSlot(n, currentSlot))
        : notes;
    return [...filtered].sort(
      (a, b) => resolveNoteDisplayPage(a) - resolveNoteDisplayPage(b) || b.updatedAt - a.updatedAt
    );
  }, [notes, noteScope, currentSlot, resolveNoteDisplayPage]);

  const pushHistorySnapshot = useCallback(() => {
    const snap = latestAnnotationsRef.current;
    undoStackRef.current.push({
      highlights: [...snap.highlights],
      strokes: [...snap.strokes],
      textBoxes: [...snap.textBoxes],
    });
    if (undoStackRef.current.length > 60) {
      undoStackRef.current.shift();
    }
    redoStackRef.current = [];
    setCanUndo(true);
    setCanRedo(false);
  }, []);

  const handleUndo = useCallback(() => {
    const prevSnap = undoStackRef.current.pop();
    if (!prevSnap) return;
    const current = latestAnnotationsRef.current;
    redoStackRef.current.push({
      highlights: [...current.highlights],
      strokes: [...current.strokes],
      textBoxes: [...current.textBoxes],
    });
    if (redoStackRef.current.length > 60) {
      redoStackRef.current.shift();
    }
    textEditHistoryLockRef.current = null;
    setHighlights(prevSnap.highlights);
    setStrokes(prevSnap.strokes);
    setTextBoxes(prevSnap.textBoxes);
    setSelectedTextBoxId((sel) =>
      sel && prevSnap.textBoxes.some((tb) => tb.id === sel) ? sel : null
    );
    setCanUndo(undoStackRef.current.length > 0);
    setCanRedo(true);
  }, []);

  const handleRedo = useCallback(() => {
    const nextSnap = redoStackRef.current.pop();
    if (!nextSnap) return;
    const current = latestAnnotationsRef.current;
    undoStackRef.current.push({
      highlights: [...current.highlights],
      strokes: [...current.strokes],
      textBoxes: [...current.textBoxes],
    });
    if (undoStackRef.current.length > 60) {
      undoStackRef.current.shift();
    }
    textEditHistoryLockRef.current = null;
    setHighlights(nextSnap.highlights);
    setStrokes(nextSnap.strokes);
    setTextBoxes(nextSnap.textBoxes);
    setSelectedTextBoxId((sel) =>
      sel && nextSnap.textBoxes.some((tb) => tb.id === sel) ? sel : null
    );
    setCanUndo(true);
    setCanRedo(redoStackRef.current.length > 0);
  }, []);

  const handleAddHighlight = useCallback(
    (hl: PdfHighlight) => {
      pushHistorySnapshot();
      setHighlights((prev) => [...prev.slice(-499), hl]);
    },
    [pushHistorySnapshot]
  );

  const handleDeleteHighlight = useCallback(
    (id: string) => {
      pushHistorySnapshot();
      setHighlights((prev) => prev.filter((h) => h.id !== id));
    },
    [pushHistorySnapshot]
  );

  const handleAddStroke = useCallback(
    (stroke: PdfInkStroke) => {
      pushHistorySnapshot();
      setStrokes((prev) => [...prev.slice(-599), stroke]);
    },
    [pushHistorySnapshot]
  );

  const handleBeginEraseSession = useCallback(() => {
    pushHistorySnapshot();
  }, [pushHistorySnapshot]);

  const handleDeleteStroke = useCallback((id: string) => {
    setStrokes((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const handleReplaceSlotStrokes = useCallback(
    (slotId: string, nextSlotStrokes: PdfInkStroke[]) => {
      const targetSlot = pageSlots.find((s) => s.id === slotId);
      setStrokes((prev) => {
        const kept = targetSlot
          ? prev.filter((s) => !itemMatchesSlot(s, targetSlot))
          : prev.filter((s) => s.slotId !== slotId);
        return [...kept, ...nextSlotStrokes].slice(-800);
      });
    },
    [pageSlots]
  );

  const handleAddTextBox = useCallback(
    (tb: PdfTextBox) => {
      pushHistorySnapshot();
      setTextBoxes((prev) => [...prev.slice(-299), tb]);
    },
    [pushHistorySnapshot]
  );

  const handleUpdateTextBox = useCallback(
    (
      id: string,
      patch: Partial<PdfTextBox>,
      options?: { recordHistory?: boolean; mode?: 'text' | 'discrete' }
    ) => {
      const shouldRecord = options?.recordHistory !== false;
      if (shouldRecord) {
        if (options?.mode === 'text') {
          const now = Date.now();
          const lock = textEditHistoryLockRef.current;
          if (!lock || lock.id !== id || now > lock.until) {
            pushHistorySnapshot();
          }
          textEditHistoryLockRef.current = { id, until: now + 900 };
        } else {
          pushHistorySnapshot();
        }
      }
      setTextBoxes((prev) =>
        prev.map((tb) => (tb.id === id ? { ...tb, ...patch, updatedAt: Date.now() } : tb))
      );
    },
    [pushHistorySnapshot]
  );

  const handleDeleteTextBox = useCallback(
    (id: string) => {
      pushHistorySnapshot();
      setTextBoxes((prev) => prev.filter((tb) => tb.id !== id));
      setSelectedTextBoxId((prev) => (prev === id ? null : prev));
    },
    [pushHistorySnapshot]
  );

  const handleSelectTextBox = useCallback((nextId: string | null) => {
    setSelectedTextBoxId((prevId) => {
      if (prevId && prevId !== nextId) {
        setTextBoxes((prev) =>
          prev.filter((tb) => tb.id !== prevId || tb.text.trim().length > 0)
        );
      }
      return nextId;
    });
  }, []);

  useEffect(() => {
    if (toolMode === 'draw' || toolMode === 'highlight') {
      handleSelectTextBox(null);
    }
  }, [toolMode, handleSelectTextBox]);

  const applyTextFormatChange = useCallback(
    (patch: Partial<TextBoxDefaults>) => {
      setTextDefaults((prev) => ({ ...prev, ...patch }));
      if (selectedTextBoxId) {
        handleUpdateTextBox(selectedTextBoxId, patch, { recordHistory: true, mode: 'discrete' });
      }
    },
    [selectedTextBoxId, handleUpdateTextBox]
  );

  const handleUpdatePaletteSlot = useCallback(
    (tool: keyof ToolColorPalettes, index: number, hex: string) => {
      setToolPalettes((prev) => {
        const nextList = [...prev[tool]];
        nextList[index] = hex;
        return { ...prev, [tool]: nextList };
      });
      if (tool === 'text') {
        applyTextFormatChange({ color: hex });
      }
    },
    [applyTextFormatChange]
  );

  shortcutHandlersRef.current = {
    undo: handleUndo,
    redo: handleRedo,
    toggleFormat: (field) => {
      const currentVal = selectedTextBox ? selectedTextBox[field] : textDefaults[field];
      applyTextFormatChange({ [field]: !currentVal });
    },
    stepFontSize: (delta) => {
      const currentSz = selectedTextBox ? selectedTextBox.fontSize : textDefaults.fontSize;
      applyTextFormatChange({
        fontSize: Math.max(10, Math.min(48, currentSz + delta)),
      });
    },
  };

  const handleClearPageStrokes = () => {
    if (!currentSlot) return;
    if (!confirmClearPage) {
      setConfirmClearPage(true);
      return;
    }
    pushHistorySnapshot();
    setStrokes((prev) => prev.filter((s) => !itemMatchesSlot(s, currentSlot)));
    setConfirmClearPage(false);
  };

  // --- Page Editing, Reordering & Blank Page Insertion Handlers ---
  const handleInsertBlankPageAt = (afterIndexOneBased: number, paper: BlankPaperStyle = blankPaperChoice) => {
    if (pageSlots.length >= 600) return;
    const insertIdx = Math.max(0, Math.min(pageSlots.length, afterIndexOneBased));
    const blankSlot: PdfPageSlot = {
      id: makeId('blank'),
      kind: 'blank',
      rotate: 0,
      paper,
    };
    setPageSlots((prev) => [...prev.slice(0, insertIdx), blankSlot, ...prev.slice(insertIdx)]);
    const newPageNum = insertIdx + 1;
    setCurrentPage(newPageNum);
    setRenderedPages((prev) => new Set([...prev, newPageNum]));
    if (flowMode === 'vertical') {
      window.setTimeout(() => {
        const el = pageElementsRef.current.get(newPageNum);
        el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 90);
    }
  };

  const handleMovePage = (fromIndex: number, toIndex: number) => {
    if (
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= pageSlots.length ||
      toIndex >= pageSlots.length
    ) {
      return;
    }
    const currentId = currentSlot?.id;
    setPageSlots((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      if (currentId) {
        const nextPos = next.findIndex((s) => s.id === currentId);
        if (nextPos >= 0) setCurrentPage(nextPos + 1);
      }
      return next;
    });
  };

  const handleRotatePageSlot = (slotId: string) => {
    setPageSlots((prev) =>
      prev.map((slot) => {
        if (slot.id !== slotId) return slot;
        const nextRotate = (((slot.rotate || 0) + 90) % 360) as PageRotation;
        return { ...slot, rotate: nextRotate };
      })
    );
  };

  const handleCycleBlankPaper = (slotId: string) => {
    const order: BlankPaperStyle[] = ['plain', 'lined', 'grid'];
    setPageSlots((prev) =>
      prev.map((slot) => {
        if (slot.id !== slotId || slot.kind !== 'blank') return slot;
        const idx = order.indexOf(slot.paper || 'plain');
        return { ...slot, paper: order[(idx + 1) % order.length] };
      })
    );
  };

  const handleDeletePageSlot = (index: number) => {
    if (pageSlots.length <= 1) return;
    setPageSlots((prev) => prev.filter((_, i) => i !== index));
    setCurrentPage((prev) => {
      if (prev > pageSlots.length - 1) return Math.max(1, pageSlots.length - 1);
      if (prev > index + 1) return prev - 1;
      return prev;
    });
  };

  const handleResetOriginalPages = () => {
    if (!pdfBasePages) return;
    if (!confirmResetPages) {
      setConfirmResetPages(true);
      return;
    }
    const fresh = buildDefaultPageSlots(pdfBasePages);
    setPageSlots(fresh);
    setSavedPageSlots(fresh);
    setCurrentPage(1);
    setConfirmResetPages(false);
  };

  const applyLoadedBuffer = async (buffer: ArrayBuffer) => {
    const doc = await openPdfDocumentWithFallback(buffer);
    sourceBufferRef.current = buffer;
    setLoadedFromDeviceCache(true);
    void getDeviceStorageSummary().then((summary) => {
      setDeviceCacheBytes(summary.cachedPdfBytes);
    });
    try {
      const p1 = await doc.getPage(1);
      const vp = p1.getViewport({ scale: 1 });
      if (vp.height > 0) {
        setDefaultAspectRatio(vp.width / vp.height);
      }
    } catch {
      // Keep default ratio
    }
    setPdfDoc(doc);
    setPdfBasePages(doc.numPages);
    setDocError(null);
    setDocErrorDetail(null);
    setUseDriveEmbed(false);
    setIsLoadingDoc(false);
  };

  const handleDownloadWithTracking = async (event?: React.MouseEvent<HTMLAnchorElement>) => {
    recordPdfDownloadAttempt({ bookId, title, pdfUrl });
    if (backendUnavailable || !effectiveDownloadUrl.startsWith('/')) {
      return;
    }
    event?.preventDefault();
    try {
      const res = await fetch(effectiveDownloadUrl, { credentials: 'same-origin' });
      if (!res.ok) {
        if (directDownloadUrl) {
          window.open(directDownloadUrl, '_blank', 'noopener,noreferrer');
        }
        return;
      }
      const buffer = await res.arrayBuffer();
      if (!isLikelyPdfBuffer(buffer)) {
        if (directDownloadUrl) {
          window.open(directDownloadUrl, '_blank', 'noopener,noreferrer');
        }
        return;
      }
      await cacheValidatedPdfBuffer(bookId, pdfUrl, buffer);
      void getDeviceStorageSummary().then((summary) => {
        setDeviceCacheBytes(summary.cachedPdfBytes);
      });
      const blob = new Blob([buffer], { type: 'application/pdf' });
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const safeName = title.replace(/[^\p{L}\p{N}_-]+/gu, '_').slice(0, 60) || 'Document';
      a.href = blobUrl;
      a.download = `${safeName}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 8000);
      setDeviceAutoStatus('Đã tải PDF và lưu sẵn vào bộ nhớ trình duyệt để mở ngay lập tức.');
    } catch {
      if (directDownloadUrl) {
        window.open(directDownloadUrl, '_blank', 'noopener,noreferrer');
      }
    }
  };

  const handleAutoOpenDownloadedPdf = async () => {
    if (!isVerifiedMember) {
      setDeviceAutoStatus(
        'Tính năng Chỉnh sửa chỉ áp dụng cho tài khoản thành viên đã đăng nhập & xác thực.'
      );
      onOpenMemberModal?.();
      return;
    }

    if (pdfDoc && sourceBufferRef.current && !useDriveEmbed) {
      setToolMode((prev) => (prev === 'read' ? 'draw' : prev));
      setDeviceAutoStatus('Đã chuyển sang chế độ Chỉnh sửa cho tài liệu đang mở.');
      return;
    }

    setIsAutoLoadingDevice(true);
    setDeviceAutoStatus(null);
    try {
      const result = await autoResolveDownloadedPdfFromDevice({
        bookId,
        title,
        pdfUrl,
        downloadUrl,
        driveAccessToken: getCachedDriveReadAccessToken() || getCachedDriveAccessToken(),
        driveFileId: resolvedDriveFileId,
        getDriveApiKey: getPublicFirebaseApiKey,
        requestDriveReadToken: authorizeGoogleDriveReadToken,
      });
      await applyLoadedBuffer(result.buffer);
      setToolMode('draw');
      setDeviceAutoStatus('Đã nạp trực tiếp tài liệu đang mở — sẵn sàng chỉnh sửa.');
    } catch (err) {
      const code = err instanceof Error ? err.message : String(err);
      const fbCode =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code: unknown }).code)
          : '';
      if (
        code === 'AbortError' ||
        /user aborted/i.test(code) ||
        fbCode === 'auth/popup-closed-by-user'
      ) {
        return;
      }
      if (fbCode === 'auth/popup-blocked') {
        setDeviceAutoStatus(
          'Trình duyệt đang chặn cửa sổ cấp quyền Google Drive (popup). Hãy cho phép popup rồi bấm "Chỉnh sửa" lại.'
        );
      } else if (code === 'DRIVE_API_NOT_ENABLED') {
        setDeviceAutoStatus(
          'Google Drive API chưa được bật trong Google Cloud Console của dự án Firebase nên bản tĩnh chưa tải trực tiếp được tệp.'
        );
      } else if (code === 'DIRECT_LOAD_UNAVAILABLE') {
        setDeviceAutoStatus(
          'Không thể nạp trực tiếp tệp PDF ở chế độ tĩnh hiện tại. Vui lòng thử lại hoặc mở qua máy chủ ứng dụng.'
        );
      } else {
        setDeviceAutoStatus(code || 'Chưa thể nạp trực tiếp tệp PDF đang mở để chỉnh sửa.');
      }
    } finally {
      setIsAutoLoadingDevice(false);
    }
  };

  const handleExportEditedPdf = async () => {
    if (!sourceBufferRef.current || pageSlots.length === 0) return;
    setIsExportingPdf(true);
    try {
      const { exportEditedPdfBlob } = await import('../utils/pdfExportEdited');
      const blob = await exportEditedPdfBlob({
        sourceBuffer: sourceBufferRef.current,
        pageSlots,
        highlights,
        strokes,
        textBoxes,
        defaultAspectRatio,
      });
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const safeName = title.replace(/[^\p{L}\p{N}_-]+/gu, '_').slice(0, 60) || 'D25B_Document';
      a.href = blobUrl;
      a.download = `${safeName}_Edited.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 8000);
    } catch (err) {
      console.error('[InteractivePdfModal] Export edited PDF failed:', err);
      setDriveStatusText('Không thể xuất file PDF đã chỉnh sửa.');
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleManualDriveNotesBackup = async () => {
    if (!isVerifiedMember || !user) return;
    setDriveSyncing(true);
    setDriveStatusText(null);
    try {
      let token = getCachedDriveAccessToken();
      if (!token) {
        token = await authorizeGoogleDriveToken();
      }
      const allBooks = await loadAllDevicePdfBookStates(user.uid);
      const res = await savePdfNotesBackupToGoogleDrive(token, allBooks);
      lastDriveSyncRef.current = Date.now();
      setDriveStatusText(`Đã sao lưu ${res.bookCount} bộ ghi chú lên Google Drive của bạn.`);
    } catch (err) {
      setDriveStatusText(
        err instanceof Error ? err.message : 'Chưa thể sao lưu ghi chú lên Google Drive.'
      );
    } finally {
      setDriveSyncing(false);
    }
  };

  const handleClearDeviceCache = async () => {
    await clearDevicePdfCache();
    setDeviceCacheBytes(0);
    setLoadedFromDeviceCache(false);
    setDriveStatusText('Đã xóa bộ nhớ đệm file PDF trên máy (ghi chú vẫn được giữ nguyên).');
  };

  const handleAddNote = (event: FormEvent) => {
    event.preventDefault();
    const cleaned = newNoteText.trim();
    if (!cleaned || !currentSlot) return;
    const now = Date.now();
    setNotes((prev) => [
      ...prev.slice(-199),
      {
        id: makeId('nt'),
        page: currentPage,
        slotId: currentSlot.id,
        text: cleaned.slice(0, 2000),
        createdAt: now,
        updatedAt: now,
      },
    ]);
    setNewNoteText('');
  };

  const handleSaveNoteEdit = (noteId: string) => {
    const cleaned = editingNoteText.trim();
    if (!cleaned) return;
    setNotes((prev) =>
      prev.map((n) =>
        n.id === noteId ? { ...n, text: cleaned.slice(0, 2000), updatedAt: Date.now() } : n
      )
    );
    setEditingNoteId(null);
    setEditingNoteText('');
  };

  const handleDeleteNote = (noteId: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== noteId));
    if (editingNoteId === noteId) {
      setEditingNoteId(null);
    }
  };

  const handleJumpPageSubmit = (event: FormEvent) => {
    event.preventDefault();
    const parsed = Number.parseInt(pageInput, 10);
    if (!Number.isFinite(parsed) || !totalPages) {
      setPageInput(String(currentPage));
      return;
    }
    jumpToPage(parsed);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[80] flex flex-col bg-[#070B14]/98 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`Đọc sách: ${title}`}
    >
      {/* Top Toolbar */}
      <header className="shrink-0 border-b border-slate-800 bg-[#0B1120] px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <BookOpen className="w-4 h-4 text-cyan-400 shrink-0" />
          <div className="min-w-0">
            <h2 className="font-heading text-sm font-bold text-slate-50 truncate">{title}</h2>
            <div className="flex items-center gap-2 text-[11px] font-mono flex-wrap">
              {syncState === 'saving' && (
                <span className="inline-flex items-center gap-1 text-amber-300">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  Đang lưu...
                </span>
              )}
              {syncState === 'saved' && (
                <span className="inline-flex items-center gap-1 text-emerald-400">
                  <Cloud className="w-3 h-3" />
                  Đã đồng bộ đám mây
                </span>
              )}
              {syncState === 'error' && (
                <span className="inline-flex items-center gap-1 text-amber-300">
                  <CloudOff className="w-3 h-3" />
                  Đã lưu trên máy
                </span>
              )}
              {syncState === 'local' && (
                <span className="inline-flex items-center gap-1 text-slate-400">
                  <HardDrive className="w-3 h-3" />
                  Lưu trên máy (IndexedDB)
                </span>
              )}
              {loadedFromDeviceCache && (
                <span className="text-cyan-400">· Mở từ bộ nhớ máy</span>
              )}
            </div>
          </div>
        </div>

        {/* Reading, Flow Mode, Highlight, Viết & Page Editing Tools */}
        <div className="flex flex-wrap items-center gap-1.5">
          {/* Flow mode switcher */}
          <div
            className="inline-flex items-center p-0.5 rounded-lg bg-[#070B14] border border-slate-800"
            role="group"
            aria-label="Chế độ lật trang"
          >
            <button
              type="button"
              onClick={() => setFlowMode('horizontal')}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                flowMode === 'horizontal'
                  ? 'bg-slate-200 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
              title="Lướt ngang qua từng trang"
            >
              <GalleryHorizontal className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">Lướt ngang</span>
            </button>
            <button
              type="button"
              onClick={() => setFlowMode('vertical')}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                flowMode === 'vertical'
                  ? 'bg-slate-200 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
              title="Cuộn dọc liên tục"
            >
              <GalleryVertical className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">Cuộn dọc</span>
            </button>
          </div>

          {/* Primary Interaction Mode */}
          <div className="inline-flex items-center p-0.5 rounded-lg bg-[#070B14] border border-slate-800">
            <button
              type="button"
              onClick={() => setToolMode('read')}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                toolMode === 'read'
                  ? 'bg-cyan-400 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
              title="Chế độ đọc & cuộn"
            >
              <MousePointer2 className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Đọc</span>
            </button>
            <button
              type="button"
              onClick={() => setToolMode('highlight')}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                toolMode === 'highlight'
                  ? 'bg-yellow-300 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
              title="Kéo vẽ vùng tô sáng chữ nhật"
            >
              <Highlighter className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Tô vùng</span>
            </button>
            <button
              type="button"
              onClick={() => setToolMode('draw')}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                toolMode === 'draw'
                  ? 'bg-emerald-400 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
              title="Viết / vẽ trực tiếp bằng bút lên trang PDF"
            >
              <PenTool className="w-3.5 h-3.5" />
              <span>Viết</span>
            </button>
            <button
              type="button"
              onClick={() => setToolMode('text')}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                toolMode === 'text'
                  ? 'bg-sky-400 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
              title="Chọn vùng trên trang để nhập văn bản tùy chỉnh font, cỡ chữ, B/I/U"
            >
              <Type className="w-3.5 h-3.5" />
              <span>Văn bản</span>
            </button>
          </div>

          {toolMode === 'highlight' && (
            <div className="inline-flex items-center gap-1.5">
              <FourSlotColorBar
                colors={toolPalettes.highlight}
                activeIndex={highlightColorIdx}
                activeColor={activeColor}
                onSelectSlot={(idx) => setHighlightColorIdx(idx)}
                onUpdateSlotColor={(idx, hex) => handleUpdatePaletteSlot('highlight', idx, hex)}
                labelPrefix="Tô vùng"
              />
              <div className="inline-flex items-center p-0.5 rounded-lg bg-[#070B14] border border-slate-800">
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={!canUndo}
                  title="Hoàn tác"
                  aria-label="Hoàn tác"
                  className="p-1 rounded-md text-slate-300 hover:text-white disabled:opacity-35 cursor-pointer"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleRedo}
                  disabled={!canRedo}
                  title="Làm lại"
                  aria-label="Làm lại"
                  className="p-1 rounded-md text-slate-300 hover:text-white disabled:opacity-35 cursor-pointer"
                >
                  <Redo2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Insert blank page & Page Manager */}
          {!isLoadingDoc && !docError && totalPages > 0 && (
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => handleInsertBlankPageAt(currentPage)}
                title={`Chèn 1 trang trống sau trang ${currentPage}`}
                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-[#070B14] border border-slate-800 hover:border-emerald-400/60 text-xs font-medium text-slate-200 hover:text-emerald-300 transition-colors cursor-pointer"
              >
                <FilePlus2 className="w-3.5 h-3.5" />
                <span className="hidden lg:inline">+ Trang trống</span>
              </button>

              <button
                type="button"
                onClick={() => setIsPageManagerOpen((prev) => !prev)}
                title="Chỉnh sửa, xoay & sắp xếp lại thứ tự trang"
                className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                  isPageManagerOpen
                    ? 'bg-cyan-400/20 border-cyan-400 text-cyan-200'
                    : 'bg-[#070B14] border-slate-800 hover:border-cyan-400/50 text-slate-200 hover:text-cyan-300'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sửa trang</span>
              </button>
            </div>
          )}

          {/* Page Navigation */}
          <form
            onSubmit={handleJumpPageSubmit}
            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-lg bg-[#070B14] border border-slate-800 text-xs font-mono"
          >
            <button
              type="button"
              onClick={() => jumpToPage(currentPage - 1)}
              disabled={currentPage <= 1}
              className="p-1 text-slate-300 hover:text-cyan-300 disabled:opacity-35 cursor-pointer"
              aria-label="Trang trước"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <input
              data-page-input="true"
              type="text"
              inputMode="numeric"
              value={pageInput}
              onChange={(e) => setPageInput(e.target.value.replace(/\D/g, ''))}
              onBlur={handleJumpPageSubmit}
              aria-label="Số trang hiện tại"
              className="w-10 text-center bg-transparent text-slate-100 focus:outline-none focus:ring-1 focus:ring-cyan-400 rounded"
            />
            <span className="text-slate-500">/ {totalPages || '—'}</span>
            <button
              type="button"
              onClick={() => jumpToPage(currentPage + 1)}
              disabled={!totalPages || currentPage >= totalPages}
              className="p-1 text-slate-300 hover:text-cyan-300 disabled:opacity-35 cursor-pointer"
              aria-label="Trang sau"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </form>

          {/* Zoom */}
          <div className="hidden sm:inline-flex items-center gap-0.5 px-1 py-0.5 rounded-lg bg-[#070B14] border border-slate-800 text-xs font-mono">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.7, Number((z - 0.15).toFixed(2))))}
              className="p-1 text-slate-300 hover:text-cyan-300 cursor-pointer"
              aria-label="Thu nhỏ"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="px-1 text-slate-300 min-w-[40px] text-center">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2.1, Number((z + 0.15).toFixed(2))))}
              className="p-1 text-slate-300 hover:text-cyan-300 cursor-pointer"
              aria-label="Phóng to"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsNotesOpen((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
              isNotesOpen
                ? 'bg-cyan-400/15 border-cyan-400/50 text-cyan-200'
                : 'bg-[#070B14] border-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            <StickyNote className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Ghi chú</span>
            <span className="px-1.5 py-0.2 rounded bg-slate-800 text-[10px] font-mono text-slate-200">
              {notes.length + strokes.length + textBoxes.length}
            </span>
          </button>

          <button
            type="button"
            disabled={isAutoLoadingDevice}
            onClick={() => void handleAutoOpenDownloadedPdf()}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#070B14] border text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 ${
              !isVerifiedMember
                ? 'border-amber-400/35 text-amber-200 hover:border-amber-300'
                : 'border-slate-800 hover:border-emerald-400/50 text-slate-200 hover:text-emerald-300'
            }`}
            title={
              isVerifiedMember
                ? 'Nạp trực tiếp tệp đang mở để bắt đầu chỉnh sửa'
                : 'Chỉ tài khoản thành viên mới có thể Chỉnh sửa — bấm để đăng nhập'
            }
          >
            {isAutoLoadingDevice ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : !isVerifiedMember ? (
              <Lock className="w-3.5 h-3.5 text-amber-300" />
            ) : (
              <Pencil className="w-3.5 h-3.5" />
            )}
            <span className="hidden sm:inline">Chỉnh sửa</span>
          </button>

          <a
            href={effectiveDownloadUrl}
            target={backendUnavailable && directDownloadUrl ? '_blank' : undefined}
            rel={backendUnavailable && directDownloadUrl ? 'noopener noreferrer' : undefined}
            download={backendUnavailable && directDownloadUrl ? undefined : true}
            onClick={(e) => void handleDownloadWithTracking(e)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#070B14] border border-slate-800 hover:border-cyan-400/50 text-xs font-medium text-slate-200 hover:text-cyan-300 transition-colors"
            title="Tải file PDF gốc về máy"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Tải PDF</span>
          </a>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng trình đọc"
            title="Đóng (Esc)"
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-red-500/20 hover:bg-red-500/35 border border-red-400/30 text-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Secondary Text Formatting Bar (shown in Văn bản mode or when a text box is selected) */}
      {(toolMode === 'text' || selectedTextBox !== null) && (() => {
        const activeStyle = selectedTextBox || textDefaults;
        return (
          <div className="shrink-0 border-b border-sky-500/35 bg-[#091522] px-3 sm:px-4 py-1.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {/* Default / Selected Font Family */}
              <div
                className="inline-flex items-center p-0.5 rounded-lg bg-[#070B14] border border-slate-800 text-xs"
                role="group"
                aria-label="Chọn font chữ"
              >
                {TEXT_FONT_OPTIONS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => applyTextFormatChange({ fontFamily: f.id })}
                    style={{ fontFamily: f.css }}
                    className={`px-2 py-1 rounded-md cursor-pointer transition-colors ${
                      activeStyle.fontFamily === f.id
                        ? 'bg-sky-400 text-slate-950 font-semibold'
                        : 'text-slate-300 hover:text-white'
                    }`}
                    title={`Font mặc định / đang chọn: ${f.label}`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {/* Font Size Controls */}
              <div className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-lg bg-[#070B14] border border-slate-800 text-xs font-mono">
                <button
                  type="button"
                  onClick={() =>
                    applyTextFormatChange({
                      fontSize: Math.max(10, activeStyle.fontSize - 2),
                    })
                  }
                  aria-label="Giảm cỡ chữ"
                  className="p-1 text-slate-300 hover:text-sky-300 cursor-pointer"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <select
                  aria-label="Cỡ chữ"
                  value={activeStyle.fontSize}
                  onChange={(e) =>
                    applyTextFormatChange({ fontSize: Number(e.target.value) || 16 })
                  }
                  className="bg-transparent text-slate-100 text-xs font-mono focus:outline-none cursor-pointer px-1"
                >
                  {!TEXT_SIZE_PRESETS.includes(activeStyle.fontSize) && (
                    <option value={activeStyle.fontSize} className="bg-[#0B1120]">
                      {activeStyle.fontSize}px
                    </option>
                  )}
                  {TEXT_SIZE_PRESETS.map((sz) => (
                    <option key={sz} value={sz} className="bg-[#0B1120]">
                      {sz}px
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() =>
                    applyTextFormatChange({
                      fontSize: Math.min(48, activeStyle.fontSize + 2),
                    })
                  }
                  aria-label="Tăng cỡ chữ"
                  className="p-1 text-slate-300 hover:text-sky-300 cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>

              {/* Bold / Italic / Underline */}
              <div className="inline-flex items-center p-0.5 rounded-lg bg-[#070B14] border border-slate-800">
                <button
                  type="button"
                  onClick={() => applyTextFormatChange({ bold: !activeStyle.bold })}
                  aria-pressed={activeStyle.bold}
                  title="Đậm (Bold)"
                  aria-label="Đậm"
                  className={`p-1.5 rounded-md cursor-pointer transition-colors ${
                    activeStyle.bold
                      ? 'bg-sky-400 text-slate-950 font-bold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Bold className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => applyTextFormatChange({ italic: !activeStyle.italic })}
                  aria-pressed={activeStyle.italic}
                  title="Nghiêng (Italic)"
                  aria-label="Nghiêng"
                  className={`p-1.5 rounded-md cursor-pointer transition-colors ${
                    activeStyle.italic
                      ? 'bg-sky-400 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Italic className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => applyTextFormatChange({ underline: !activeStyle.underline })}
                  aria-pressed={activeStyle.underline}
                  title="Gạch chân (Underline)"
                  aria-label="Gạch chân"
                  className={`p-1.5 rounded-md cursor-pointer transition-colors ${
                    activeStyle.underline
                      ? 'bg-sky-400 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Underline className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* 4-Slot Customizable Text Colors + Circular Color Wheel */}
              <FourSlotColorBar
                colors={toolPalettes.text}
                activeIndex={textColorIdx}
                activeColor={activeStyle.color}
                onSelectSlot={(idx) => {
                  setTextColorIdx(idx);
                  const chosen = toolPalettes.text[idx];
                  if (chosen) applyTextFormatChange({ color: chosen });
                }}
                onUpdateSlotColor={(idx, hex) => handleUpdatePaletteSlot('text', idx, hex)}
                labelPrefix="Chữ"
              />

              {/* Undo / Redo for Text */}
              <div className="inline-flex items-center p-0.5 rounded-lg bg-[#070B14] border border-slate-800">
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={!canUndo}
                  title="Hoàn tác"
                  aria-label="Hoàn tác"
                  className="p-1.5 rounded-md text-slate-300 hover:text-white disabled:opacity-35 cursor-pointer"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleRedo}
                  disabled={!canRedo}
                  title="Làm lại"
                  aria-label="Làm lại"
                  className="p-1.5 rounded-md text-slate-300 hover:text-white disabled:opacity-35 cursor-pointer"
                >
                  <Redo2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs">
              <span className="hidden md:inline font-mono text-[11px] text-slate-400">
                {selectedTextBox
                  ? 'Đang chỉnh ô chữ · Sửa xong bấm ra ngoài hoặc nhập tiếp'
                  : `Kéo chọn vùng trên trang để chèn ô văn bản (${pageTextBoxes.length} ô trên trang)`}
              </span>
              {selectedTextBox && (
                <button
                  type="button"
                  onClick={() => handleDeleteTextBox(selectedTextBox.id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#070B14] border border-slate-800 hover:border-red-400/50 text-red-300 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Xóa ô</span>
                </button>
              )}
            </div>
          </div>
        );
      })()}

      {/* Secondary Pen Bar (only shown in Viết Draw Mode) */}
      {toolMode === 'draw' && (
        <div className="shrink-0 border-b border-emerald-500/30 bg-[#0A161A] px-3 sm:px-4 py-1.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {/* Pen Kinds */}
            <div className="inline-flex items-center p-0.5 rounded-lg bg-[#070B14] border border-slate-800">
              {(
                [
                  { id: 'pen', label: 'Bút mực', icon: PenTool },
                  { id: 'highlighter', label: 'Dạ quang', icon: Highlighter },
                  { id: 'dashed', label: 'Nét đứt', icon: Minus },
                  { id: 'eraser', label: 'Tẩy', icon: Eraser },
                ] as const
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setDrawTool(id)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    drawTool === id
                      ? id === 'eraser'
                        ? 'bg-rose-400 text-slate-950 font-semibold'
                        : 'bg-emerald-400 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            {/* 4-Slot Customizable Pen Colors + Circular Color Wheel + Free Brush Size Slider */}
            {drawTool !== 'eraser' ? (
              <>
                <FourSlotColorBar
                  colors={toolPalettes.draw}
                  activeIndex={drawColorIdx}
                  activeColor={penColor}
                  onSelectSlot={(idx) => setDrawColorIdx(idx)}
                  onUpdateSlotColor={(idx, hex) => handleUpdatePaletteSlot('draw', idx, hex)}
                  labelPrefix="Bút"
                />

                <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[#070B14] border border-slate-800">
                  <span
                    className="w-5 h-5 rounded flex items-center justify-center shrink-0"
                    title={`Kích cỡ cọ: ${penWidth}px`}
                  >
                    <span
                      className="rounded-full block transition-all"
                      style={{
                        width: `${Math.max(3, Math.min(18, penWidth))}px`,
                        height: `${Math.max(3, Math.min(18, penWidth))}px`,
                        backgroundColor: penColor === '#0f172a' ? '#e2e8f0' : penColor,
                      }}
                    />
                  </span>
                  <input
                    type="range"
                    min={1}
                    max={30}
                    step={1}
                    value={penWidth}
                    onChange={(e) => setPenWidth(Number(e.target.value))}
                    aria-label="Kích cỡ cọ"
                    className="w-24 sm:w-28 h-1.5 rounded-lg bg-slate-800 accent-emerald-400 cursor-pointer"
                  />
                  <span className="text-[11px] font-mono text-slate-300 min-w-[30px] text-right">
                    {penWidth}px
                  </span>
                </div>
              </>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center p-0.5 rounded-lg bg-[#070B14] border border-slate-800">
                  {(
                    [
                      { id: 'partial', label: 'Tẩy từng phần' },
                      { id: 'stroke', label: 'Tẩy toàn phần' },
                    ] as const
                  ).map(({ id, label }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setEraserMode(id)}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                        eraserMode === id
                          ? 'bg-rose-400 text-slate-950 font-semibold'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {eraserMode === 'partial' && (
                  <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[#070B14] border border-slate-800">
                    <span
                      className="w-5 h-5 rounded flex items-center justify-center shrink-0"
                      title={`Kích thước vùng tẩy: ${eraserSize}px`}
                    >
                      <span
                        className="rounded-full block border-2 border-rose-400 bg-rose-400/20 transition-all"
                        style={{
                          width: `${Math.max(6, Math.min(20, Math.round(eraserSize * 0.25)))}px`,
                          height: `${Math.max(6, Math.min(20, Math.round(eraserSize * 0.25)))}px`,
                        }}
                      />
                    </span>
                    <input
                      type="range"
                      min={6}
                      max={80}
                      step={1}
                      value={eraserSize}
                      onChange={(e) => setEraserSize(Number(e.target.value))}
                      aria-label="Kích thước vùng tẩy"
                      className="w-24 sm:w-28 h-1.5 rounded-lg bg-slate-800 accent-rose-400 cursor-pointer"
                    />
                    <span className="text-[11px] font-mono text-slate-300 min-w-[30px] text-right">
                      {eraserSize}px
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5 text-xs">
            <span className="hidden md:inline font-mono text-[11px] text-slate-400 mr-1">
              {pageStrokes.length} nét trên trang {currentPage}
            </span>
            <button
              type="button"
              onClick={handleUndo}
              disabled={!canUndo}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#070B14] border border-slate-800 hover:border-slate-600 text-slate-200 disabled:opacity-35 cursor-pointer"
              title="Hoàn tác"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>Hoàn tác</span>
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={!canRedo}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#070B14] border border-slate-800 hover:border-slate-600 text-slate-200 disabled:opacity-35 cursor-pointer"
              title="Làm lại"
            >
              <Redo2 className="w-3.5 h-3.5" />
              <span>Làm lại</span>
            </button>
            <button
              type="button"
              onClick={handleClearPageStrokes}
              disabled={pageStrokes.length === 0}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border disabled:opacity-35 cursor-pointer transition-colors ${
                confirmClearPage
                  ? 'bg-red-500 border-red-400 text-white font-semibold'
                  : 'bg-[#070B14] border-slate-800 hover:border-red-400/50 text-red-300'
              }`}
              title="Xóa toàn bộ nét vẽ trên trang này"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{confirmClearPage ? 'Bấm lần nữa để xóa' : 'Xóa trang'}</span>
            </button>
          </div>
        </div>
      )}

      {deviceAutoStatus && (
        <div className="shrink-0 border-b border-cyan-500/30 bg-[#081A24] px-4 py-1.5 flex items-center justify-between gap-2 text-xs text-cyan-100">
          <span>{deviceAutoStatus}</span>
          <button
            type="button"
            onClick={() => setDeviceAutoStatus(null)}
            className="text-slate-400 hover:text-white cursor-pointer"
            aria-label="Đóng thông báo"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Split Workspace */}
      <div className="relative flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
        {/* PDF Canvas Viewer */}
        <div
          ref={scrollContainerRef}
          onPointerDown={handleSwipeStart}
          onPointerUp={handleSwipeEnd}
          onPointerCancel={() => {
            swipeStartRef.current = null;
          }}
          className="relative flex-1 min-w-0 min-h-0 overflow-auto bg-[#0F172A] p-3 sm:p-5 flex flex-col items-center"
        >
          {isLoadingDoc && (
            <div className="my-auto flex flex-col items-center justify-center gap-3 text-center text-slate-300 px-6 py-12">
              <Loader2 className="w-8 h-8 animate-spin text-cyan-400" />
              <div className="space-y-1">
                <p className="text-sm font-semibold">
                  Đang mở sách... {loadProgress > 0 ? `${loadProgress}%` : ''}
                </p>
                <p className="text-xs text-slate-400">
                  {sizeLabel
                    ? `Lần đầu tải ${sizeLabel} từ Google Drive; những lần sau sẽ mở trực tiếp từ bộ nhớ máy.`
                    : 'Đang nạp tệp vào bộ nhớ đệm thiết bị để lần sau mở tức thì.'}
                </p>
              </div>
              {loadProgress > 0 && (
                <div className="w-56 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-cyan-400 transition-all duration-150"
                    style={{ width: `${loadProgress}%` }}
                  />
                </div>
              )}
            </div>
          )}

          {!isLoadingDoc && useDriveEmbed && drivePreviewUrl && (
            <div className="w-full h-full flex flex-col gap-3 max-w-5xl">
              <div className="shrink-0 rounded-xl border border-cyan-500/30 bg-[#0B1120] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="text-slate-300 leading-relaxed max-w-2xl">
                  <span className="font-semibold text-cyan-300">Chỉnh sửa trực tiếp (Thành viên): </span>
                  <span>
                    Tài khoản thành viên đã xác thực có thể bấm{' '}
                    <strong className="text-emerald-300">Chỉnh sửa</strong> để nạp trực tiếp tệp đang mở và dùng đầy đủ bút Viết, Tô vùng, Văn bản, Sửa trang &amp; Xuất PDF.
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <a
                    href={effectiveDownloadUrl}
                    target={backendUnavailable && directDownloadUrl ? '_blank' : undefined}
                    rel={backendUnavailable && directDownloadUrl ? 'noopener noreferrer' : undefined}
                    download={backendUnavailable && directDownloadUrl ? undefined : true}
                    onClick={(e) => void handleDownloadWithTracking(e)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Tải PDF
                  </a>
                  <button
                    type="button"
                    disabled={isAutoLoadingDevice}
                    onClick={() => void handleAutoOpenDownloadedPdf()}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-semibold cursor-pointer disabled:opacity-50 ${
                      !isVerifiedMember
                        ? 'border-amber-400/50 bg-amber-400/15 hover:bg-amber-400/25 text-amber-200'
                        : 'border-emerald-400/50 bg-emerald-400/15 hover:bg-emerald-400/25 text-emerald-200'
                    }`}
                  >
                    {isAutoLoadingDevice ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : !isVerifiedMember ? (
                      <Lock className="w-3.5 h-3.5" />
                    ) : (
                      <Pencil className="w-3.5 h-3.5" />
                    )}
                    Chỉnh sửa
                  </button>
                  <button
                    type="button"
                    onClick={() => setReloadNonce((n) => n + 1)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-700 text-slate-300 hover:text-cyan-300 cursor-pointer"
                    title="Thử kết nối lại bản tương tác"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                    Thử lại
                  </button>
                </div>
              </div>
              <iframe
                src={drivePreviewUrl}
                title={`Xem trực tiếp ${title}`}
                allow="autoplay"
                className="w-full flex-1 min-h-[72vh] rounded-xl border border-slate-800 bg-white shadow-2xl"
              />
            </div>
          )}

          {!isLoadingDoc && !useDriveEmbed && docError && (
            <div className="my-auto max-w-md rounded-2xl border border-slate-700 bg-[#0B1120] p-6 text-center space-y-4">
              <p className="text-sm text-slate-200 leading-relaxed">{docError}</p>
              {docErrorDetail && (
                <p className="text-[11px] font-mono text-slate-400 break-words">
                  Chi tiết: {docErrorDetail}
                </p>
              )}
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setReloadNonce((n) => n + 1)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-cyan-400/50 bg-cyan-400/10 hover:bg-cyan-400/20 text-cyan-200 text-xs font-semibold cursor-pointer"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  Thử tải lại
                </button>
                <button
                  type="button"
                  disabled={isAutoLoadingDevice}
                  onClick={() => void handleAutoOpenDownloadedPdf()}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border text-xs font-semibold cursor-pointer disabled:opacity-50 ${
                    !isVerifiedMember
                      ? 'border-amber-400/50 bg-amber-400/15 hover:bg-amber-400/25 text-amber-200'
                      : 'border-emerald-400/50 bg-emerald-400/15 hover:bg-emerald-400/25 text-emerald-200'
                  }`}
                >
                  {isAutoLoadingDevice ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : !isVerifiedMember ? (
                    <Lock className="w-3.5 h-3.5" />
                  ) : (
                    <Pencil className="w-3.5 h-3.5" />
                  )}
                  Chỉnh sửa
                </button>
                <a
                  href={effectiveDownloadUrl}
                  target={backendUnavailable && directDownloadUrl ? '_blank' : undefined}
                  rel={backendUnavailable && directDownloadUrl ? 'noopener noreferrer' : undefined}
                  download={backendUnavailable && directDownloadUrl ? undefined : true}
                  onClick={(e) => void handleDownloadWithTracking(e)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-bold"
                >
                  <Download className="w-3.5 h-3.5" />
                  Tải PDF
                </a>
                {folderUrl && (
                  <a
                    href={folderUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-700 text-slate-200 hover:text-cyan-300 text-xs font-medium"
                  >
                    <span>Mở thư mục Drive</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          )}

          {!isLoadingDoc && !docError && pdfDoc && currentSlot && flowMode === 'horizontal' && (
            <div className="relative flex items-center justify-center gap-2 sm:gap-4 w-full my-auto">
              <button
                type="button"
                onClick={() => jumpToPage(currentPage - 1)}
                disabled={currentPage <= 1}
                aria-label="Lướt về trang trước"
                className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-full bg-slate-900/75 hover:bg-slate-800 border border-slate-700/80 text-slate-200 hover:text-cyan-300 disabled:opacity-25 cursor-pointer shrink-0 transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              <PdfPageSurface
                pdfDoc={pdfDoc}
                slot={currentSlot}
                displayPageNumber={currentPage}
                zoom={zoom}
                containerWidth={Math.max(260, containerWidth - 96)}
                defaultAspectRatio={defaultAspectRatio}
                toolMode={toolMode}
                drawTool={drawTool}
                eraserMode={eraserMode}
                eraserSize={eraserSize}
                penColor={penColor}
                penWidth={penWidth}
                activeColor={activeColor}
                textDefaults={textDefaults}
                highlights={pageHighlights}
                strokes={pageStrokes}
                textBoxes={pageTextBoxes}
                selectedTextBoxId={selectedTextBoxId}
                onSelectTextBox={handleSelectTextBox}
                onAddHighlight={handleAddHighlight}
                onDeleteHighlight={handleDeleteHighlight}
                onAddStroke={handleAddStroke}
                onBeginEraseSession={handleBeginEraseSession}
                onDeleteStroke={handleDeleteStroke}
                onReplaceSlotStrokes={handleReplaceSlotStrokes}
                onAddTextBox={handleAddTextBox}
                onUpdateTextBox={handleUpdateTextBox}
                onCommitHistorySnapshot={pushHistorySnapshot}
                onDeleteTextBox={handleDeleteTextBox}
                shouldRender
              />

              <button
                type="button"
                onClick={() => jumpToPage(currentPage + 1)}
                disabled={currentPage >= totalPages}
                aria-label="Lướt sang trang sau"
                className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-full bg-slate-900/75 hover:bg-slate-800 border border-slate-700/80 text-slate-200 hover:text-cyan-300 disabled:opacity-25 cursor-pointer shrink-0 transition-colors"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          )}

          {!isLoadingDoc && !docError && pdfDoc && flowMode === 'vertical' && (
            <div className="flex flex-col items-center gap-4 pb-8">
              {pageSlots.map((slot, idx) => {
                const pg = idx + 1;
                return (
                  <PdfPageSurface
                    key={slot.id}
                    pdfDoc={pdfDoc}
                    slot={slot}
                    displayPageNumber={pg}
                    zoom={zoom}
                    containerWidth={containerWidth}
                    defaultAspectRatio={defaultAspectRatio}
                    toolMode={toolMode}
                    drawTool={drawTool}
                    eraserMode={eraserMode}
                    eraserSize={eraserSize}
                    penColor={penColor}
                    penWidth={penWidth}
                    activeColor={activeColor}
                    textDefaults={textDefaults}
                    highlights={highlightsBySlot.get(slot.id) || []}
                    strokes={strokesBySlot.get(slot.id) || []}
                    textBoxes={textBoxesBySlot.get(slot.id) || []}
                    selectedTextBoxId={selectedTextBoxId}
                    onSelectTextBox={handleSelectTextBox}
                    onAddHighlight={handleAddHighlight}
                    onDeleteHighlight={handleDeleteHighlight}
                    onAddStroke={handleAddStroke}
                    onBeginEraseSession={handleBeginEraseSession}
                    onDeleteStroke={handleDeleteStroke}
                    onReplaceSlotStrokes={handleReplaceSlotStrokes}
                    onAddTextBox={handleAddTextBox}
                    onUpdateTextBox={handleUpdateTextBox}
                    onCommitHistorySnapshot={pushHistorySnapshot}
                    onDeleteTextBox={handleDeleteTextBox}
                    shouldRender={renderedPages.has(pg) || Math.abs(pg - currentPage) <= 1}
                    showPageBadge
                    onRegisterElement={handleRegisterPageElement}
                  />
                );
              })}
            </div>
          )}

          {!isLoadingDoc && !docError && pdfDoc && flowMode === 'horizontal' && (
            <p className="mt-3 text-[11px] font-mono text-slate-500 text-center">
              Lướt ngang hoặc dùng phím ← / → để chuyển trang · Chọn <strong>Viết</strong> ở thanh trên để viết/vẽ trực tiếp bằng bút.
            </p>
          )}
        </div>

        {/* Page Organizer & Editor Drawer */}
        {isPageManagerOpen && !isLoadingDoc && !docError && (
          <div className="absolute inset-0 z-30 bg-[#070B14]/88 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
            <div className="w-full max-w-4xl max-h-full rounded-2xl border border-slate-700 bg-[#0B1120] shadow-2xl flex flex-col overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-heading text-sm sm:text-base font-bold text-slate-50">
                    Chỉnh sửa, thêm trang trống &amp; sắp xếp trang ({pageSlots.length} trang)
                  </h3>
                  <p className="text-xs text-slate-400">
                    Kéo thả thẻ trang hoặc dùng nút mũi tên để đổi thứ tự; xoay trang, thêm giấy trắng/kẻ ngang/ô lưới hoặc xuất PDF mới.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsPageManagerOpen(false)}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                  aria-label="Đóng trình sửa trang"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Action Controls Bar */}
              <div className="px-4 py-2.5 border-b border-slate-800/80 bg-[#070B14] flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center p-0.5 rounded-lg bg-[#0B1120] border border-slate-800 text-xs">
                    {(['plain', 'lined', 'grid'] as BlankPaperStyle[]).map((styleKey) => (
                      <button
                        key={styleKey}
                        type="button"
                        onClick={() => setBlankPaperChoice(styleKey)}
                        className={`px-2 py-1 rounded-md cursor-pointer transition-colors ${
                          blankPaperChoice === styleKey
                            ? 'bg-emerald-400 text-slate-950 font-semibold'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {PAPER_LABELS[styleKey]}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleInsertBlankPageAt(currentPage, blankPaperChoice)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-bold cursor-pointer"
                  >
                    <FilePlus2 className="w-3.5 h-3.5" />
                    <span>+ Chèn trang sau tr. {currentPage}</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={isExportingPdf || !sourceBufferRef.current}
                    onClick={() => void handleExportEditedPdf()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-400 hover:bg-cyan-300 disabled:opacity-45 text-slate-950 text-xs font-bold cursor-pointer"
                  >
                    {isExportingPdf ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Download className="w-3.5 h-3.5" />
                    )}
                    <span>{isExportingPdf ? 'Đang tạo PDF...' : 'Xuất PDF đã sửa'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleResetOriginalPages}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                      confirmResetPages
                        ? 'bg-amber-400 border-amber-300 text-slate-950 font-bold'
                        : 'bg-[#0B1120] border-slate-700 hover:border-amber-400/50 text-slate-200'
                    }`}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{confirmResetPages ? 'Bấm lần nữa xác nhận' : 'Khôi phục trang gốc'}</span>
                  </button>
                </div>
              </div>

              {/* Pages Grid */}
              <div className="flex-1 overflow-y-auto p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {pageSlots.map((slot, idx) => {
                  const displayPg = idx + 1;
                  const inkCount = strokesBySlot.get(slot.id)?.length || 0;
                  const hlCount = highlightsBySlot.get(slot.id)?.length || 0;
                  const tbCount = textBoxesBySlot.get(slot.id)?.length || 0;
                  const ntCount = notesBySlot.get(slot.id)?.length || 0;
                  const isCurrent = displayPg === currentPage;

                  return (
                    <div
                      key={slot.id}
                      draggable
                      onDragStart={() => setDragIndex(idx)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => {
                        if (dragIndex !== null && dragIndex !== idx) {
                          handleMovePage(dragIndex, idx);
                        }
                        setDragIndex(null);
                      }}
                      onDragEnd={() => setDragIndex(null)}
                      className={`rounded-xl border p-3 flex flex-col justify-between gap-2.5 transition-colors ${
                        isCurrent
                          ? 'border-cyan-400 bg-cyan-400/10'
                          : 'border-slate-800 bg-[#070B14] hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            jumpToPage(displayPg);
                            setIsPageManagerOpen(false);
                          }}
                          className="text-left min-w-0 cursor-pointer"
                        >
                          <p className="text-xs font-bold text-slate-100">
                            Trang {displayPg}{' '}
                            {slot.rotate ? (
                              <span className="text-cyan-300 font-mono">· {slot.rotate}°</span>
                            ) : null}
                          </p>
                          <p className="text-[11px] text-slate-400 truncate">
                            {slot.kind === 'pdf'
                              ? `Gốc PDF tr. ${slot.sourcePage}`
                              : `Trang trống · ${PAPER_LABELS[slot.paper || 'plain']}`}
                          </p>
                        </button>

                        {(inkCount > 0 || hlCount > 0 || tbCount > 0 || ntCount > 0) && (
                          <span className="text-[10px] font-mono text-emerald-300 shrink-0">
                            {inkCount > 0 ? `${inkCount} nét ` : ''}
                            {tbCount > 0 ? `${tbCount} chữ ` : ''}
                            {ntCount > 0 ? `· ${ntCount} note` : ''}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-1 pt-1 border-t border-slate-800/80">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => handleMovePage(idx, idx - 1)}
                            title="Đưa lên trước"
                            aria-label="Đưa trang lên trước"
                            className="p-1.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === pageSlots.length - 1}
                            onClick={() => handleMovePage(idx, idx + 1)}
                            title="Đưa ra sau"
                            aria-label="Đưa trang ra sau"
                            className="p-1.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRotatePageSlot(slot.id)}
                            title="Xoay 90°"
                            aria-label="Xoay trang 90 độ"
                            className="p-1.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-cyan-300 cursor-pointer"
                          >
                            <RotateCw className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleInsertBlankPageAt(displayPg, blankPaperChoice)}
                            title="Thêm trang trống sau trang này"
                            aria-label="Thêm trang trống sau trang này"
                            className="p-1.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-800 text-emerald-300 cursor-pointer"
                          >
                            <FilePlus2 className="w-3.5 h-3.5" />
                          </button>
                          {slot.kind === 'blank' && (
                            <button
                              type="button"
                              onClick={() => handleCycleBlankPaper(slot.id)}
                              title="Đổi nền giấy (Trắng / Kẻ ngang / Ô lưới)"
                              className="px-1.5 py-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[10px] font-medium text-slate-200 cursor-pointer"
                            >
                              <FileSpreadsheet className="w-3 h-3 inline mr-1" />
                              {PAPER_LABELS[slot.paper || 'plain']}
                            </button>
                          )}
                        </div>

                        <button
                          type="button"
                          disabled={pageSlots.length <= 1}
                          onClick={() => handleDeletePageSlot(idx)}
                          title="Xóa trang khỏi bản đọc"
                          aria-label="Xóa trang"
                          className="p-1.5 rounded bg-slate-900 hover:bg-red-500/20 border border-slate-800 text-slate-400 hover:text-red-300 disabled:opacity-30 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Footer Cache Management Bar */}
              <div className="px-4 py-2.5 border-t border-slate-800 bg-[#070B14] flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                <span>
                  Bộ nhớ đệm PDF trên máy: <strong className="text-slate-200">{formatBytesMb(deviceCacheBytes)}</strong>
                </span>
                {deviceCacheBytes > 0 && (
                  <button
                    type="button"
                    onClick={() => void handleClearDeviceCache()}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-700 hover:border-red-400/50 text-slate-200 hover:text-red-300 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Xóa cache PDF trên máy</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Notes & Progress Sidebar */}
        {isNotesOpen && (
          <aside className="shrink-0 w-full lg:w-80 max-h-[40vh] lg:max-h-none border-t lg:border-t-0 lg:border-l border-slate-800 bg-[#0B1120] flex flex-col">
            <div className="px-3.5 py-2.5 border-b border-slate-800 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
                  Ghi chú &amp; Tiến trình
                </span>
                <div className="inline-flex rounded-md bg-[#070B14] border border-slate-800 p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setNoteScope('page')}
                    className={`px-2 py-0.5 rounded cursor-pointer ${
                      noteScope === 'page'
                        ? 'bg-cyan-400 text-slate-950 font-semibold'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Trang {currentPage}
                  </button>
                  <button
                    type="button"
                    onClick={() => setNoteScope('all')}
                    className={`px-2 py-0.5 rounded cursor-pointer ${
                      noteScope === 'all'
                        ? 'bg-cyan-400 text-slate-950 font-semibold'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Tất cả ({notes.length})
                  </button>
                </div>
              </div>

              {!isVerifiedMember ? (
                <div className="rounded-lg border border-amber-400/35 bg-amber-500/10 px-2.5 py-2 text-[11px] text-amber-100 flex items-center justify-between gap-2">
                  <span className="leading-snug">
                    {user
                      ? 'Xác minh email để đồng bộ tiến trình lên đám mây.'
                      : 'Đăng nhập thành viên để tự động lưu note, nét viết & thứ tự trang.'}
                  </span>
                  {onOpenMemberModal && (
                    <button
                      type="button"
                      onClick={onOpenMemberModal}
                      className="inline-flex items-center gap-1 shrink-0 px-2 py-1 rounded bg-amber-300 hover:bg-amber-200 text-slate-950 font-semibold cursor-pointer"
                    >
                      <UserPlus className="w-3 h-3" />
                      <span>Mở</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#070B14] px-2.5 py-1.5 text-[11px]">
                  <span className="text-slate-300 truncate">
                    {driveStatusText || 'Sao lưu toàn bộ note sang Drive cá nhân'}
                  </span>
                  <button
                    type="button"
                    disabled={driveSyncing}
                    onClick={() => void handleManualDriveNotesBackup()}
                    className="inline-flex items-center gap-1 shrink-0 px-2 py-1 rounded bg-emerald-400/15 hover:bg-emerald-400/25 border border-emerald-400/40 text-emerald-200 font-semibold cursor-pointer disabled:opacity-50"
                  >
                    {driveSyncing ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <CloudUpload className="w-3 h-3" />
                    )}
                    <span>Drive</span>
                  </button>
                </div>
              )}

              <form onSubmit={handleAddNote} className="space-y-1.5">
                <textarea
                  data-sidebar-note="true"
                  value={newNoteText}
                  onChange={(e) => setNewNoteText(e.target.value)}
                  rows={2}
                  maxLength={2000}
                  placeholder={`Ghi chú nhanh trang ${currentPage}...`}
                  className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400 resize-none"
                />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono text-slate-500">
                    {pageHighlights.length} vùng · {pageStrokes.length} nét · {pageTextBoxes.length} chữ
                  </span>
                  <button
                    type="submit"
                    disabled={!newNoteText.trim()}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-cyan-400 hover:bg-cyan-300 disabled:opacity-40 text-xs font-bold text-slate-950 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Thêm
                  </button>
                </div>
              </form>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
              {toolMode === 'draw' && (
                <p className="text-[11px] text-emerald-200/90 bg-emerald-400/10 border border-emerald-400/25 rounded-lg px-2.5 py-1.5">
                  {drawTool === 'eraser'
                    ? eraserMode === 'partial'
                      ? 'Đang bật Tẩy từng phần: di chuyển vùng tròn để xóa chi tiết nét vẽ.'
                      : 'Đang bật Tẩy toàn phần: chạm hoặc kéo qua nét vẽ muốn xóa.'
                    : 'Đang bật chế độ Viết: viết/vẽ trực tiếp bằng chuột, ngón tay hoặc bút cảm ứng — tiến trình tự động lưu.'}
                </p>
              )}

              {visibleNotes.length === 0 ? (
                <div className="text-center py-6 px-3 text-xs text-slate-500 space-y-1">
                  <StickyNote className="w-5 h-5 mx-auto opacity-40" />
                  <p>
                    {noteScope === 'page'
                      ? `Chưa có ghi chú chữ ở trang ${currentPage}.`
                      : 'Chưa có ghi chú chữ nào.'}
                  </p>
                </div>
              ) : (
                visibleNotes.map((note) => {
                  const displayPg = resolveNoteDisplayPage(note);
                  return (
                    <div
                      key={note.id}
                      className="rounded-lg border border-slate-800 bg-[#070B14] p-2.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => jumpToPage(displayPg)}
                          className="text-[11px] font-mono font-semibold text-cyan-400 hover:text-cyan-300 cursor-pointer"
                        >
                          Trang {displayPg}
                        </button>
                        <div className="flex items-center gap-1">
                          {editingNoteId !== note.id && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingNoteId(note.id);
                                setEditingNoteText(note.text);
                              }}
                              className="text-[11px] text-slate-400 hover:text-cyan-300 px-1 cursor-pointer"
                            >
                              Sửa
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteNote(note.id)}
                            aria-label="Xóa ghi chú"
                            className="p-0.5 text-slate-500 hover:text-red-400 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {editingNoteId === note.id ? (
                        <div className="space-y-1.5">
                          <textarea
                            data-sidebar-note="true"
                            value={editingNoteText}
                            onChange={(e) => setEditingNoteText(e.target.value)}
                            rows={3}
                            maxLength={2000}
                            className="w-full rounded border border-cyan-500/50 bg-[#0B1120] px-2 py-1 text-xs text-slate-100 focus:outline-none resize-none"
                          />
                          <div className="flex justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setEditingNoteId(null)}
                              className="px-2 py-0.5 rounded text-[11px] text-slate-400 hover:text-white cursor-pointer"
                            >
                              Hủy
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSaveNoteEdit(note.id)}
                              className="px-2 py-0.5 rounded bg-cyan-400 text-[11px] font-bold text-slate-950 cursor-pointer"
                            >
                              Lưu
                            </button>
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs text-slate-200 whitespace-pre-wrap leading-relaxed break-words">
                          {note.text}
                        </p>
                      )}
                    </div>
                  );
                })
              )}

              {/* Quick page jump chips for all pages with notes, highlights, or ink drawings */}
              {annotatedPages.length > 0 && (
                <div className="pt-2 border-t border-slate-800/80 space-y-1.5">
                  <span className="block text-[11px] font-mono text-slate-400">
                    Trang đã ghi chú / vẽ ({annotatedPages.length})
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {annotatedPages.map((pg) => {
                      const slot = pageSlots[pg - 1];
                      const hasInk = slot ? (strokesBySlot.get(slot.id)?.length || 0) > 0 : false;
                      const hasText = slot ? (textBoxesBySlot.get(slot.id)?.length || 0) > 0 : false;
                      const hasHl = slot ? (highlightsBySlot.get(slot.id)?.length || 0) > 0 : false;
                      return (
                        <button
                          key={slot?.id || pg}
                          type="button"
                          onClick={() => jumpToPage(pg)}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono border cursor-pointer transition-colors ${
                            pg === currentPage
                              ? 'bg-emerald-400 text-slate-950 border-emerald-400 font-bold'
                              : 'bg-[#070B14] text-slate-300 border-slate-700 hover:border-emerald-400/60'
                          }`}
                        >
                          <span>Tr.{pg}</span>
                          {hasInk && (
                            <span
                              className="w-1.5 h-1.5 rounded-full bg-current opacity-80"
                              title="Có nét viết"
                            />
                          )}
                          {!hasInk && hasText && (
                            <span
                              className="w-1.5 h-1.5 rounded-full bg-sky-400"
                              title="Có ô văn bản"
                            />
                          )}
                          {!hasInk && !hasText && hasHl && (
                            <span
                              className="w-1.5 h-1.5 rounded-full bg-yellow-300"
                              title="Có highlight"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
