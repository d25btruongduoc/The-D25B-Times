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
  Minus,
  MousePointer2,
  PenTool,
  Plus,
  RotateCcw,
  RotateCw,
  StickyNote,
  Trash2,
  Type,
  Underline,
  Undo2,
  Upload,
  UserPlus,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  authorizeGoogleDriveToken,
  getCachedDriveAccessToken,
} from '../firebase';
import { savePdfNotesBackupToGoogleDrive } from '../services/driveBackupService';
import pdfWorkerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import {
  clearDevicePdfCache,
  evictCachedPdf,
  getDeviceStorageSummary,
  loadPdfArrayBufferWithDeviceCache,
  saveLocalFilePdfToDeviceCache,
} from '../services/pdfDeviceStorage';
import {
  BlankPaperStyle,
  buildDefaultPageSlots,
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

const HIGHLIGHT_COLORS: Record<
  HighlightColorKey,
  { label: string; bg: string; swatch: string; border: string }
> = {
  yellow: {
    label: 'Vàng',
    bg: 'rgba(250, 204, 21, 0.42)',
    swatch: 'bg-yellow-300',
    border: 'border-yellow-500/80',
  },
  green: {
    label: 'Xanh lá',
    bg: 'rgba(74, 222, 128, 0.38)',
    swatch: 'bg-emerald-400',
    border: 'border-emerald-500/80',
  },
  blue: {
    label: 'Xanh dương',
    bg: 'rgba(56, 189, 248, 0.36)',
    swatch: 'bg-sky-400',
    border: 'border-sky-500/80',
  },
  pink: {
    label: 'Hồng',
    bg: 'rgba(244, 114, 182, 0.36)',
    swatch: 'bg-pink-400',
    border: 'border-pink-500/80',
  },
};

const PEN_COLORS: { hex: string; label: string }[] = [
  { hex: '#0f172a', label: 'Đen' },
  { hex: '#dc2626', label: 'Đỏ' },
  { hex: '#2563eb', label: 'Xanh dương' },
  { hex: '#16a34a', label: 'Xanh lá' },
  { hex: '#facc15', label: 'Vàng' },
  { hex: '#ea580c', label: 'Cam' },
  { hex: '#9333ea', label: 'Tím' },
  { hex: '#ec4899', label: 'Hồng' },
];

const PEN_WIDTHS: { value: number; label: string; dotPx: number }[] = [
  { value: 3, label: 'Mảnh', dotPx: 6 },
  { value: 6, label: 'Vừa', dotPx: 10 },
  { value: 11, label: 'Đậm', dotPx: 14 },
];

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
  penColor: string;
  penWidth: number;
  activeColor: HighlightColorKey;
  textDefaults: TextBoxDefaults;
  highlights: PdfHighlight[];
  strokes: PdfInkStroke[];
  textBoxes: PdfTextBox[];
  selectedTextBoxId: string | null;
  onSelectTextBox: (id: string | null) => void;
  onAddHighlight: (highlight: PdfHighlight) => void;
  onDeleteHighlight: (id: string) => void;
  onAddStroke: (stroke: PdfInkStroke) => void;
  onDeleteStroke: (id: string) => void;
  onAddTextBox: (textBox: PdfTextBox) => void;
  onUpdateTextBox: (id: string, patch: Partial<PdfTextBox>) => void;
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
  onDeleteStroke,
  onAddTextBox,
  onUpdateTextBox,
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

  const eraseAtPoint = useCallback(
    (nx1000: number, ny1000: number) => {
      for (let i = strokes.length - 1; i >= 0; i -= 1) {
        const s = strokes[i];
        if (erasedDuringDragRef.current.has(s.id)) continue;
        if (strokeHitTest(s, nx1000, ny1000)) {
          erasedDuringDragRef.current.add(s.id);
          onDeleteStroke(s.id);
        }
      }
    },
    [strokes, onDeleteStroke]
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
        setIsErasing(true);
        eraseAtPoint(nx, ny);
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
        onUpdateTextBox(g.id, {
          x: Number(nx.toFixed(4)),
          y: Number(ny.toFixed(4)),
        });
      } else {
        const nw = Math.max(0.1, Math.min(1 - g.origX, g.origW + dxNorm));
        const nh = Math.max(0.04, Math.min(1 - g.origY, g.origH + dyNorm));
        onUpdateTextBox(g.id, {
          w: Number(nw.toFixed(4)),
          h: Number(nh.toFixed(4)),
        });
      }
      return;
    }

    if (toolMode === 'read') return;
    const pt = getNormalizedPoint(event);
    if (!pt) return;

    if (draftRect) {
      setDraftRect((prev) => (prev ? { ...prev, curX: pt.x, curY: pt.y } : null));
      return;
    }

    if (isErasing) {
      eraseAtPoint(Math.round(pt.x * 1000), Math.round(pt.y * 1000));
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

  const handleOverlayPointerUp = () => {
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
          backgroundColor: HIGHLIGHT_COLORS[activeColor].bg,
        }
    : null;

  const cursorClass =
    toolMode === 'highlight' || toolMode === 'text'
      ? 'cursor-crosshair touch-none'
      : toolMode === 'draw'
        ? drawTool === 'eraser'
          ? 'cursor-cell touch-none'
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
              backgroundColor: HIGHLIGHT_COLORS[hl.color].bg,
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
                value={tb.text}
                autoFocus={isSelected && tb.text.length === 0}
                onFocus={() => onSelectTextBox(tb.id)}
                onChange={(e) =>
                  onUpdateTextBox(tb.id, {
                    text: e.target.value.slice(0, 2000),
                    updatedAt: Date.now(),
                  })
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
  const [penColor, setPenColor] = useState<string>('#dc2626');
  const [penWidth, setPenWidth] = useState<number>(6);
  const [activeColor, setActiveColor] = useState<HighlightColorKey>('yellow');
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

  const [isNotesOpen, setIsNotesOpen] = useState(true);
  const [isPageManagerOpen, setIsPageManagerOpen] = useState(false);
  const [blankPaperChoice, setBlankPaperChoice] = useState<BlankPaperStyle>('lined');
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [confirmResetPages, setConfirmResetPages] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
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
  const localFileInputRef = useRef<HTMLInputElement | null>(null);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const lastDriveSyncRef = useRef<number>(0);
  const isVerifiedMember = Boolean(user && user.emailVerified);
  const effectiveDownloadUrl =
    backendUnavailable && directDownloadUrl ? directDownloadUrl : downloadUrl;

  const totalPages = pageSlots.length;
  const currentSlot = pageSlots[currentPage - 1];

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
    setConfirmClearPage(false);
    setConfirmResetPages(false);
  }, [currentPage, toolMode, isPageManagerOpen]);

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

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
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
      if (isTyping || !totalPages) return;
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

  const handleAddHighlight = useCallback((hl: PdfHighlight) => {
    setHighlights((prev) => [...prev.slice(-499), hl]);
  }, []);

  const handleDeleteHighlight = useCallback((id: string) => {
    setHighlights((prev) => prev.filter((h) => h.id !== id));
  }, []);

  const handleAddStroke = useCallback((stroke: PdfInkStroke) => {
    setStrokes((prev) => [...prev.slice(-599), stroke]);
  }, []);

  const handleDeleteStroke = useCallback((id: string) => {
    setStrokes((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const handleAddTextBox = useCallback((tb: PdfTextBox) => {
    setTextBoxes((prev) => [...prev.slice(-299), tb]);
  }, []);

  const handleUpdateTextBox = useCallback((id: string, patch: Partial<PdfTextBox>) => {
    setTextBoxes((prev) =>
      prev.map((tb) => (tb.id === id ? { ...tb, ...patch, updatedAt: Date.now() } : tb))
    );
  }, []);

  const handleDeleteTextBox = useCallback((id: string) => {
    setTextBoxes((prev) => prev.filter((tb) => tb.id !== id));
    setSelectedTextBoxId((prev) => (prev === id ? null : prev));
  }, []);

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

  const applyTextFormatChange = (patch: Partial<TextBoxDefaults>) => {
    setTextDefaults((prev) => ({ ...prev, ...patch }));
    if (selectedTextBoxId) {
      handleUpdateTextBox(selectedTextBoxId, patch);
    }
  };

  const handleUndoHighlight = () => {
    if (!currentSlot) return;
    setHighlights((prev) => {
      for (let i = prev.length - 1; i >= 0; i -= 1) {
        if (itemMatchesSlot(prev[i], currentSlot)) {
          return [...prev.slice(0, i), ...prev.slice(i + 1)];
        }
      }
      return prev;
    });
  };

  const handleUndoStroke = () => {
    if (!currentSlot) return;
    setStrokes((prev) => {
      for (let i = prev.length - 1; i >= 0; i -= 1) {
        if (itemMatchesSlot(prev[i], currentSlot)) {
          return [...prev.slice(0, i), ...prev.slice(i + 1)];
        }
      }
      return prev;
    });
  };

  const handleClearPageStrokes = () => {
    if (!currentSlot) return;
    if (!confirmClearPage) {
      setConfirmClearPage(true);
      return;
    }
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

  const handleImportLocalPdfFile = async (file: File | undefined | null) => {
    if (!file) return;
    setIsLoadingDoc(true);
    setDocError(null);
    setDocErrorDetail(null);
    setUseDriveEmbed(false);
    try {
      const buffer = await saveLocalFilePdfToDeviceCache(bookId, pdfUrl, file);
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
      setIsLoadingDoc(false);
    } catch (err) {
      const detail = err instanceof Error ? err.message : String(err);
      setDocError('Không thể đọc tệp PDF bạn vừa chọn.');
      setDocErrorDetail(detail ? detail.slice(0, 180) : null);
      setIsLoadingDoc(false);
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
            <div className="inline-flex items-center gap-1 px-1.5 py-1 rounded-lg bg-[#070B14] border border-slate-800">
              {(Object.keys(HIGHLIGHT_COLORS) as HighlightColorKey[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveColor(key)}
                  title={`Màu ${HIGHLIGHT_COLORS[key].label}`}
                  aria-label={`Chọn màu highlight ${HIGHLIGHT_COLORS[key].label}`}
                  className={`w-4 h-4 rounded-full cursor-pointer transition-transform ${HIGHLIGHT_COLORS[key].swatch} ${
                    activeColor === key
                      ? 'ring-2 ring-white ring-offset-1 ring-offset-[#070B14] scale-110'
                      : 'opacity-70 hover:opacity-100'
                  }`}
                />
              ))}
              <button
                type="button"
                onClick={handleUndoHighlight}
                disabled={pageHighlights.length === 0}
                title="Hoàn tác vùng tô sáng gần nhất"
                className="ml-0.5 p-0.5 text-slate-300 hover:text-white disabled:opacity-35 cursor-pointer"
              >
                <Undo2 className="w-3.5 h-3.5" />
              </button>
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

          <input
            ref={localFileInputRef}
            type="file"
            accept="application/pdf,.pdf"
            className="hidden"
            onChange={(e) => {
              const chosen = e.target.files?.[0];
              e.target.value = '';
              void handleImportLocalPdfFile(chosen);
            }}
          />

          <button
            type="button"
            onClick={() => localFileInputRef.current?.click()}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#070B14] border border-slate-800 hover:border-emerald-400/50 text-xs font-medium text-slate-200 hover:text-emerald-300 transition-colors cursor-pointer"
            title="Mở tệp PDF có sẵn trên máy và lưu vào bộ nhớ trình đọc"
          >
            <Upload className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Mở từ máy</span>
          </button>

          <a
            href={effectiveDownloadUrl}
            target={backendUnavailable && directDownloadUrl ? '_blank' : undefined}
            rel={backendUnavailable && directDownloadUrl ? 'noopener noreferrer' : undefined}
            download={backendUnavailable && directDownloadUrl ? undefined : true}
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

              {/* Text Color Swatches */}
              <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[#070B14] border border-slate-800">
                {PEN_COLORS.map((c) => (
                  <button
                    key={`tb-col-${c.hex}`}
                    type="button"
                    onClick={() => applyTextFormatChange({ color: c.hex })}
                    title={`Màu chữ ${c.label}`}
                    aria-label={`Chọn màu chữ ${c.label}`}
                    style={{ backgroundColor: c.hex }}
                    className={`w-4 h-4 rounded-full cursor-pointer transition-transform border border-white/25 ${
                      activeStyle.color === c.hex
                        ? 'ring-2 ring-white ring-offset-1 ring-offset-[#070B14] scale-115'
                        : 'opacity-80 hover:opacity-100'
                    }`}
                  />
                ))}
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

            {/* 8 Pen Colors */}
            {drawTool !== 'eraser' && (
              <>
                <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[#070B14] border border-slate-800">
                  {PEN_COLORS.map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() => setPenColor(c.hex)}
                      title={`Màu ${c.label}`}
                      aria-label={`Chọn màu bút ${c.label}`}
                      style={{ backgroundColor: c.hex }}
                      className={`w-4 h-4 rounded-full cursor-pointer transition-transform border border-white/25 ${
                        penColor === c.hex
                          ? 'ring-2 ring-white ring-offset-1 ring-offset-[#070B14] scale-115'
                          : 'opacity-80 hover:opacity-100'
                      }`}
                    />
                  ))}
                </div>

                {/* 3 Stroke Widths */}
                <div className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#070B14] border border-slate-800">
                  {PEN_WIDTHS.map((w) => (
                    <button
                      key={w.value}
                      type="button"
                      onClick={() => setPenWidth(w.value)}
                      title={`Cỡ nét: ${w.label}`}
                      aria-label={`Chọn cỡ nét ${w.label}`}
                      className={`w-6 h-6 rounded-md flex items-center justify-center cursor-pointer transition-colors ${
                        penWidth === w.value
                          ? 'bg-emerald-400/20 ring-1 ring-emerald-400'
                          : 'hover:bg-slate-800'
                      }`}
                    >
                      <span
                        className="rounded-full block"
                        style={{
                          width: `${w.dotPx}px`,
                          height: `${w.dotPx}px`,
                          backgroundColor: penColor === '#0f172a' ? '#e2e8f0' : penColor,
                        }}
                      />
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="hidden md:inline font-mono text-[11px] text-slate-400">
              {pageStrokes.length} nét trên trang {currentPage}
            </span>
            <button
              type="button"
              onClick={handleUndoStroke}
              disabled={pageStrokes.length === 0}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#070B14] border border-slate-800 hover:border-slate-600 text-slate-200 disabled:opacity-35 cursor-pointer"
              title="Hoàn tác nét gần nhất trên trang này"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>Hoàn tác</span>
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
                  <span className="font-semibold text-cyan-300">Nạp PDF từ máy một lần: </span>
                  <span>
                    Để dùng đầy đủ bút Viết, Tô vùng, Văn bản, Sửa trang và Xuất PDF trên bản tĩnh, bạn bấm{' '}
                    <strong className="text-cyan-200">Tải PDF</strong> rồi chọn tệp vừa tải qua nút{' '}
                    <strong className="text-emerald-300">Nạp PDF từ máy</strong>; hệ thống tự lưu vào bộ nhớ trình duyệt để những lần sau mở lại trực tiếp ngay lập tức.
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <a
                    href={effectiveDownloadUrl}
                    target={backendUnavailable && directDownloadUrl ? '_blank' : undefined}
                    rel={backendUnavailable && directDownloadUrl ? 'noopener noreferrer' : undefined}
                    download={backendUnavailable && directDownloadUrl ? undefined : true}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Tải PDF
                  </a>
                  <button
                    type="button"
                    onClick={() => localFileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-400/50 bg-emerald-400/15 hover:bg-emerald-400/25 text-emerald-200 font-semibold cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Nạp PDF từ máy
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
                  onClick={() => localFileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-emerald-400/50 bg-emerald-400/15 hover:bg-emerald-400/25 text-emerald-200 text-xs font-semibold cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Nạp PDF từ máy
                </button>
                <a
                  href={effectiveDownloadUrl}
                  target={backendUnavailable && directDownloadUrl ? '_blank' : undefined}
                  rel={backendUnavailable && directDownloadUrl ? 'noopener noreferrer' : undefined}
                  download={backendUnavailable && directDownloadUrl ? undefined : true}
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
                onDeleteStroke={handleDeleteStroke}
                onAddTextBox={handleAddTextBox}
                onUpdateTextBox={handleUpdateTextBox}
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
                    onDeleteStroke={handleDeleteStroke}
                    onAddTextBox={handleAddTextBox}
                    onUpdateTextBox={handleUpdateTextBox}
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
                    ? 'Đang bật Tẩy: chạm hoặc kéo qua nét vẽ muốn xóa.'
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
