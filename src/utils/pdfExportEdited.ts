import { degrees, LineCapStyle, PDFDocument, rgb } from 'pdf-lib';
import type {
  HighlightColorKey,
  PdfHighlight,
  PdfInkStroke,
  PdfPageSlot,
  PdfTextBox,
  TextBoxFontFamily,
} from '../services/pdfNotesService';

const HIGHLIGHT_RGB: Record<HighlightColorKey, [number, number, number]> = {
  yellow: [0.98, 0.8, 0.08],
  green: [0.29, 0.87, 0.5],
  blue: [0.22, 0.74, 0.97],
  pink: [0.96, 0.45, 0.71],
};

function hexToRgbTuple(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [0.06, 0.09, 0.16];
  const r = Number.parseInt(clean.slice(0, 2), 16) / 255;
  const g = Number.parseInt(clean.slice(2, 4), 16) / 255;
  const b = Number.parseInt(clean.slice(4, 6), 16) / 255;
  return [
    Number.isFinite(r) ? r : 0.06,
    Number.isFinite(g) ? g : 0.09,
    Number.isFinite(b) ? b : 0.16,
  ];
}

function belongsToSlot(
  item: { page: number; slotId?: string },
  slot: PdfPageSlot
): boolean {
  if (item.slotId) return item.slotId === slot.id;
  return slot.kind === 'pdf' && item.page === slot.sourcePage;
}

const FONT_STACK: Record<TextBoxFontFamily, string> = {
  sans: '"Plus Jakarta Sans", "Inter", system-ui, -apple-system, sans-serif',
  serif: 'Georgia, "Times New Roman", Times, serif',
  mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace',
};

function wrapLine(
  ctx: CanvasRenderingContext2D,
  line: string,
  maxWidth: number
): string[] {
  if (!line) return [''];
  const words = line.split(/(\s+)/);
  const lines: string[] = [];
  let current = '';

  for (const token of words) {
    const candidate = current + token;
    if (ctx.measureText(candidate).width <= maxWidth || current.length === 0) {
      if (ctx.measureText(candidate).width > maxWidth && token.length > 1) {
        // Hard-wrap overly long unbroken token
        for (const ch of token) {
          if (ctx.measureText(current + ch).width > maxWidth && current.length > 0) {
            lines.push(current);
            current = ch;
          } else {
            current += ch;
          }
        }
      } else {
        current = candidate;
      }
    } else {
      lines.push(current.trimEnd());
      current = token.trimStart();
    }
  }
  if (current.length > 0) lines.push(current);
  return lines.length > 0 ? lines : [''];
}

async function renderTextBoxPngBytes(
  tb: PdfTextBox,
  boxWidthPt: number,
  boxHeightPt: number,
  pageWidthPt: number
): Promise<Uint8Array | null> {
  if (!tb.text.trim()) return null;
  const scale = 2.5;
  const pxW = Math.max(24, Math.ceil(boxWidthPt * scale));
  const pxH = Math.max(18, Math.ceil(boxHeightPt * scale));

  const canvas = document.createElement('canvas');
  canvas.width = pxW;
  canvas.height = pxH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.scale(scale, scale);

  const fontPx = Math.max(6, tb.fontSize * (pageWidthPt / 720));
  const fontPrefix = `${tb.italic ? 'italic ' : ''}${tb.bold ? '700 ' : '400 '}`;
  ctx.font = `${fontPrefix}${fontPx}px ${FONT_STACK[tb.fontFamily] || FONT_STACK.sans}`;
  ctx.fillStyle = tb.color || '#0f172a';
  ctx.textBaseline = 'top';

  const padX = Math.max(3, fontPx * 0.28);
  const padY = Math.max(2, fontPx * 0.22);
  const maxTextW = Math.max(10, boxWidthPt - padX * 2);
  const lineHeight = fontPx * 1.32;

  const paragraphs = tb.text.split(/\r?\n/);
  const wrappedLines: string[] = [];
  for (const para of paragraphs) {
    wrappedLines.push(...wrapLine(ctx, para, maxTextW));
  }

  let y = padY;
  for (const line of wrappedLines) {
    if (y + fontPx * 0.8 > boxHeightPt + 4) break;
    ctx.fillText(line, padX, y);
    if (tb.underline && line.trim().length > 0) {
      const measuredW = Math.min(maxTextW, ctx.measureText(line).width);
      const underlineY = y + fontPx * 1.05;
      ctx.save();
      ctx.strokeStyle = tb.color || '#0f172a';
      ctx.lineWidth = Math.max(0.7, fontPx * 0.075);
      ctx.beginPath();
      ctx.moveTo(padX, underlineY);
      ctx.lineTo(padX + measuredW, underlineY);
      ctx.stroke();
      ctx.restore();
    }
    y += lineHeight;
  }

  const dataUrl = canvas.toDataURL('image/png');
  const base64 = dataUrl.split(',')[1];
  if (!base64) return null;
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

export async function exportEditedPdfBlob(params: {
  sourceBuffer: ArrayBuffer;
  pageSlots: PdfPageSlot[];
  highlights: PdfHighlight[];
  strokes: PdfInkStroke[];
  textBoxes?: PdfTextBox[];
  defaultAspectRatio: number;
}): Promise<Blob> {
  const srcDoc = await PDFDocument.load(params.sourceBuffer, { ignoreEncryption: true });
  const outDoc = await PDFDocument.create();

  // Base blank page dimensions matching PDF page 1 aspect ratio (or A4 fallback)
  let baseWidth = 595.28;
  let baseHeight = 841.89;
  if (srcDoc.getPageCount() > 0) {
    const firstSize = srcDoc.getPage(0).getSize();
    if (firstSize.width > 50 && firstSize.height > 50) {
      baseWidth = firstSize.width;
      baseHeight = firstSize.height;
    }
  } else if (params.defaultAspectRatio > 0.35) {
    baseHeight = Math.round(baseWidth / params.defaultAspectRatio);
  }

  for (const slot of params.pageSlots) {
    let targetPage;
    if (slot.kind === 'pdf' && slot.sourcePage && slot.sourcePage <= srcDoc.getPageCount()) {
      const [copied] = await outDoc.copyPages(srcDoc, [slot.sourcePage - 1]);
      if (slot.rotate) {
        const currentAngle = copied.getRotation().angle;
        copied.setRotation(degrees((currentAngle + slot.rotate) % 360));
      }
      targetPage = outDoc.addPage(copied);
    } else {
      const swap = slot.rotate === 90 || slot.rotate === 270;
      const w = swap ? baseHeight : baseWidth;
      const h = swap ? baseWidth : baseHeight;
      targetPage = outDoc.addPage([w, h]);

      // Subtle paper pattern on blank note pages
      if (slot.paper === 'lined') {
        const spacing = 24;
        for (let y = h - 48; y >= 32; y -= spacing) {
          targetPage.drawLine({
            start: { x: 28, y },
            end: { x: w - 28, y },
            thickness: 0.6,
            color: rgb(0.84, 0.88, 0.94),
          });
        }
      } else if (slot.paper === 'grid') {
        const spacing = 22;
        for (let x = 24; x <= w - 24; x += spacing) {
          targetPage.drawLine({
            start: { x, y: 24 },
            end: { x, y: h - 24 },
            thickness: 0.45,
            color: rgb(0.87, 0.9, 0.95),
          });
        }
        for (let y = h - 24; y >= 24; y -= spacing) {
          targetPage.drawLine({
            start: { x: 24, y },
            end: { x: w - 24, y },
            thickness: 0.45,
            color: rgb(0.87, 0.9, 0.95),
          });
        }
      }
    }

    const { width: pw, height: ph } = targetPage.getSize();

    // Draw rectangular highlights (PDF coordinates start from bottom-left)
    for (const hl of params.highlights) {
      if (!belongsToSlot(hl, slot)) continue;
      const [r, g, b] =
        hl.color in HIGHLIGHT_RGB
          ? HIGHLIGHT_RGB[hl.color as HighlightColorKey]
          : hexToRgbTuple(hl.color);
      const rectW = Math.max(1, hl.w * pw);
      const rectH = Math.max(1, hl.h * ph);
      const rectX = hl.x * pw;
      const rectY = ph - (hl.y + hl.h) * ph;
      targetPage.drawRectangle({
        x: rectX,
        y: rectY,
        width: rectW,
        height: rectH,
        color: rgb(r, g, b),
        opacity: 0.35,
      });
    }

    // Draw freehand "Viết" strokes in PDF coordinate space
    for (const sk of params.strokes) {
      if (!belongsToSlot(sk, slot)) continue;
      const [r, g, b] = hexToRgbTuple(sk.color);
      const isHi = sk.kind === 'highlighter';
      const isDash = sk.kind === 'dashed';
      const strokeThickness = ((isHi ? sk.width * 3.6 : sk.width) / 1000) * pw;
      const count = Math.floor(sk.points.length / 2);
      if (count <= 0) continue;

      if (count === 1) {
        const cx = (sk.points[0] / 1000) * pw;
        const cy = ph - (sk.points[1] / 1000) * ph;
        targetPage.drawCircle({
          x: cx,
          y: cy,
          size: Math.max(0.8, strokeThickness / 2),
          color: rgb(r, g, b),
          opacity: isHi ? 0.36 : 1,
        });
        continue;
      }

      for (let i = 0; i < count - 1; i += 1) {
        const x1 = (sk.points[i * 2] / 1000) * pw;
        const y1 = ph - (sk.points[i * 2 + 1] / 1000) * ph;
        const x2 = (sk.points[(i + 1) * 2] / 1000) * pw;
        const y2 = ph - (sk.points[(i + 1) * 2 + 1] / 1000) * ph;
        targetPage.drawLine({
          start: { x: x1, y: y1 },
          end: { x: x2, y: y2 },
          thickness: Math.max(0.75, strokeThickness),
          color: rgb(r, g, b),
          opacity: isHi ? 0.34 : 1,
          lineCap: isHi ? LineCapStyle.Butt : LineCapStyle.Round,
          dashArray: isDash ? [strokeThickness * 2.6, strokeThickness * 1.8] : undefined,
        });
      }
    }

    // Draw "Nhập văn bản" text boxes via crisp PNG overlay so Vietnamese Unicode & rich styles work 100%
    if (params.textBoxes && params.textBoxes.length > 0) {
      for (const tb of params.textBoxes) {
        if (!belongsToSlot(tb, slot) || !tb.text.trim()) continue;
        const boxW = Math.max(12, tb.w * pw);
        const boxH = Math.max(10, tb.h * ph);
        const pngBytes = await renderTextBoxPngBytes(tb, boxW, boxH, pw);
        if (!pngBytes) continue;
        const embedded = await outDoc.embedPng(pngBytes);
        targetPage.drawImage(embedded, {
          x: tb.x * pw,
          y: ph - (tb.y + tb.h) * ph,
          width: boxW,
          height: boxH,
        });
      }
    }
  }

  const savedBytes = await outDoc.save();
  const ab = new ArrayBuffer(savedBytes.byteLength);
  new Uint8Array(ab).set(savedBytes);
  return new Blob([ab], { type: 'application/pdf' });
}
