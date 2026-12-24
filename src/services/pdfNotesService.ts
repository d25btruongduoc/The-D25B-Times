import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { ensureFirebaseReady } from '../firebase';
import {
  idbGetPdfNote,
  idbListAllPdfNotes,
  idbPutPdfNote,
} from './pdfDeviceStorage';

export type HighlightColorKey = 'yellow' | 'green' | 'blue' | 'pink';
export type HighlightColor = HighlightColorKey | string;
export type PenKind = 'pen' | 'highlighter' | 'dashed';
export type TextBoxFontFamily = 'sans' | 'serif' | 'mono';
export type BlankPaperStyle = 'plain' | 'lined' | 'grid';
export type PageRotation = 0 | 90 | 180 | 270;

export interface PdfPageSlot {
  id: string; // 'pdf:1' .. 'pdf:N' or 'blank_<ts>_<rand>'
  kind: 'pdf' | 'blank';
  sourcePage?: number; // 1-based original PDF page for kind === 'pdf'
  rotate?: PageRotation;
  paper?: BlankPaperStyle;
}

export interface PdfHighlight {
  id: string;
  page: number; // display page >= 1 (or legacy PDF page)
  slotId?: string;
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  w: number; // normalized 0..1
  h: number; // normalized 0..1
  color: HighlightColor;
  createdAt: number;
}

export interface PdfInkStroke {
  id: string;
  page: number;
  slotId?: string;
  kind: PenKind;
  color: string; // hex color from curated palette
  width: number; // base width in 0..1000 SVG space
  // Flattened normalized integer coordinates [x0, y0, x1, y1, ...] in 0..1000
  points: number[];
  createdAt: number;
}

export interface PdfTextBox {
  id: string;
  page: number;
  slotId?: string;
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  w: number; // normalized 0..1
  h: number; // normalized 0..1
  text: string;
  fontFamily: TextBoxFontFamily;
  fontSize: number; // 10..48
  bold: boolean;
  italic: boolean;
  underline: boolean;
  color: string;
  createdAt: number;
  updatedAt: number;
}

export interface PdfNote {
  id: string;
  page: number;
  slotId?: string;
  text: string;
  createdAt: number;
  updatedAt: number;
}

export interface PdfBookAnnotationState {
  highlights: PdfHighlight[];
  notes: PdfNote[];
  strokes: PdfInkStroke[];
  textBoxes: PdfTextBox[];
  pages?: PdfPageSlot[];
  lastPage: number;
  updatedAt?: number;
}

const DEFAULT_STATE: PdfBookAnnotationState = {
  highlights: [],
  notes: [],
  strokes: [],
  textBoxes: [],
  pages: undefined,
  lastPage: 1,
  updatedAt: 0,
};

const VALID_PEN_KINDS = new Set<PenKind>(['pen', 'highlighter', 'dashed']);
const VALID_FONT_FAMILIES = new Set<TextBoxFontFamily>(['sans', 'serif', 'mono']);
const VALID_PAPERS = new Set<BlankPaperStyle>(['plain', 'lined', 'grid']);
const VALID_ROTATIONS = new Set<number>([0, 90, 180, 270]);
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const LOCAL_PREFIX = 'd25b_pdf_notes_';

function getLocalKey(bookId: string, uid?: string | null): string {
  return `${LOCAL_PREFIX}${uid || 'guest'}_${bookId}`;
}

function safeParseHighlights(raw: unknown): PdfHighlight[] {
  try {
    const arr = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!Array.isArray(arr)) return [];
    return arr
      .filter(
        (item): item is PdfHighlight =>
          Boolean(item) &&
          typeof item.id === 'string' &&
          typeof item.page === 'number' &&
          item.page >= 1 &&
          typeof item.x === 'number' &&
          typeof item.y === 'number' &&
          typeof item.w === 'number' &&
          typeof item.h === 'number' &&
          typeof item.color === 'string' &&
          (['yellow', 'green', 'blue', 'pink'].includes(item.color) ||
            HEX_COLOR_RE.test(item.color))
      )
      .map((item) => ({
        ...item,
        slotId: typeof item.slotId === 'string' ? item.slotId.slice(0, 80) : undefined,
      }))
      .slice(-500);
  } catch {
    return [];
  }
}

function safeParseNotes(raw: unknown): PdfNote[] {
  try {
    const arr = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!Array.isArray(arr)) return [];
    return arr
      .filter(
        (item): item is PdfNote =>
          Boolean(item) &&
          typeof item.id === 'string' &&
          typeof item.page === 'number' &&
          item.page >= 1 &&
          typeof item.text === 'string' &&
          item.text.trim().length > 0
      )
      .map((item) => ({
        ...item,
        slotId: typeof item.slotId === 'string' ? item.slotId.slice(0, 80) : undefined,
        text: item.text.slice(0, 2000),
        createdAt: typeof item.createdAt === 'number' ? item.createdAt : Date.now(),
        updatedAt: typeof item.updatedAt === 'number' ? item.updatedAt : Date.now(),
      }))
      .slice(-200);
  } catch {
    return [];
  }
}

function safeParseStrokes(raw: unknown): PdfInkStroke[] {
  try {
    const arr = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!Array.isArray(arr)) return [];
    return arr
      .filter(
        (item): item is PdfInkStroke =>
          Boolean(item) &&
          typeof item.id === 'string' &&
          typeof item.page === 'number' &&
          item.page >= 1 &&
          VALID_PEN_KINDS.has(item.kind) &&
          typeof item.color === 'string' &&
          HEX_COLOR_RE.test(item.color) &&
          typeof item.width === 'number' &&
          item.width > 0 &&
          item.width <= 80 &&
          Array.isArray(item.points) &&
          item.points.length >= 2 &&
          item.points.length % 2 === 0
      )
      .map((item) => ({
        id: item.id,
        page: Math.floor(item.page),
        slotId: typeof item.slotId === 'string' ? item.slotId.slice(0, 80) : undefined,
        kind: item.kind,
        color: item.color,
        width: Number(item.width.toFixed(1)),
        points: item.points
          .slice(0, 600)
          .map((n) =>
            typeof n === 'number' && Number.isFinite(n)
              ? Math.max(0, Math.min(1000, Math.round(n)))
              : 0
          ),
        createdAt: typeof item.createdAt === 'number' ? item.createdAt : Date.now(),
      }))
      .slice(-600);
  } catch {
    return [];
  }
}

function safeParseTextBoxes(raw: unknown): PdfTextBox[] {
  try {
    const arr = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!Array.isArray(arr)) return [];
    return arr
      .filter(
        (item): item is PdfTextBox =>
          Boolean(item) &&
          typeof item.id === 'string' &&
          typeof item.page === 'number' &&
          item.page >= 1 &&
          typeof item.x === 'number' &&
          typeof item.y === 'number' &&
          typeof item.w === 'number' &&
          typeof item.h === 'number' &&
          typeof item.text === 'string'
      )
      .map((item) => ({
        id: item.id,
        page: Math.floor(item.page),
        slotId: typeof item.slotId === 'string' ? item.slotId.slice(0, 80) : undefined,
        x: Math.max(0, Math.min(0.96, Number(item.x))),
        y: Math.max(0, Math.min(0.96, Number(item.y))),
        w: Math.max(0.06, Math.min(1, Number(item.w))),
        h: Math.max(0.03, Math.min(1, Number(item.h))),
        text: item.text.slice(0, 2000),
        fontFamily: VALID_FONT_FAMILIES.has(item.fontFamily) ? item.fontFamily : 'sans',
        fontSize:
          typeof item.fontSize === 'number' && Number.isFinite(item.fontSize)
            ? Math.max(10, Math.min(48, Math.round(item.fontSize)))
            : 16,
        bold: Boolean(item.bold),
        italic: Boolean(item.italic),
        underline: Boolean(item.underline),
        color: typeof item.color === 'string' && HEX_COLOR_RE.test(item.color) ? item.color : '#0f172a',
        createdAt: typeof item.createdAt === 'number' ? item.createdAt : Date.now(),
        updatedAt: typeof item.updatedAt === 'number' ? item.updatedAt : Date.now(),
      }))
      .slice(-300);
  } catch {
    return [];
  }
}

export function safeParsePageSlots(raw: unknown): PdfPageSlot[] | undefined {
  try {
    if (!raw) return undefined;
    const arr = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!Array.isArray(arr) || arr.length === 0) return undefined;

    const cleaned: PdfPageSlot[] = [];
    for (const item of arr.slice(0, 600)) {
      if (!item || typeof item.id !== 'string') continue;
      if (item.kind === 'pdf') {
        const sp = Number(item.sourcePage);
        if (!Number.isFinite(sp) || sp < 1) continue;
        cleaned.push({
          id: item.id.slice(0, 80),
          kind: 'pdf',
          sourcePage: Math.floor(sp),
          rotate: VALID_ROTATIONS.has(item.rotate) ? (item.rotate as PageRotation) : 0,
        });
      } else if (item.kind === 'blank') {
        cleaned.push({
          id: item.id.slice(0, 80),
          kind: 'blank',
          rotate: VALID_ROTATIONS.has(item.rotate) ? (item.rotate as PageRotation) : 0,
          paper: VALID_PAPERS.has(item.paper) ? (item.paper as BlankPaperStyle) : 'plain',
        });
      }
    }
    return cleaned.length > 0 ? cleaned : undefined;
  } catch {
    return undefined;
  }
}

export function buildDefaultPageSlots(numPdfPages: number): PdfPageSlot[] {
  if (numPdfPages <= 0) return [];
  return Array.from({ length: numPdfPages }, (_, idx) => ({
    id: `pdf:${idx + 1}`,
    kind: 'pdf',
    sourcePage: idx + 1,
    rotate: 0,
  }));
}

export function reconcilePageSlots(
  saved: PdfPageSlot[] | undefined,
  numPdfPages: number
): PdfPageSlot[] {
  if (numPdfPages <= 0) return [];
  if (!saved || saved.length === 0) {
    return buildDefaultPageSlots(numPdfPages);
  }
  const filtered = saved.filter(
    (slot) =>
      slot.kind === 'blank' ||
      (slot.kind === 'pdf' &&
        typeof slot.sourcePage === 'number' &&
        slot.sourcePage >= 1 &&
        slot.sourcePage <= numPdfPages)
  );
  return filtered.length > 0 ? filtered : buildDefaultPageSlots(numPdfPages);
}

function sanitizeAnnotationState(raw: Partial<PdfBookAnnotationState>): PdfBookAnnotationState {
  return {
    highlights: safeParseHighlights(raw.highlights),
    notes: safeParseNotes(raw.notes),
    strokes: safeParseStrokes(raw.strokes),
    textBoxes: safeParseTextBoxes(raw.textBoxes),
    pages: safeParsePageSlots(raw.pages),
    lastPage: typeof raw.lastPage === 'number' && raw.lastPage >= 1 ? Math.floor(raw.lastPage) : 1,
    updatedAt: typeof raw.updatedAt === 'number' ? raw.updatedAt : 0,
  };
}

function boundStrokesJson(strokes: PdfInkStroke[], maxChars = 390000): string {
  let list = strokes.slice(-600);
  let serialized = JSON.stringify(list);
  while (serialized.length > maxChars && list.length > 0) {
    list = list.slice(Math.max(1, Math.floor(list.length * 0.15)));
    serialized = JSON.stringify(list);
  }
  return serialized;
}

function boundTextBoxesJson(textBoxes: PdfTextBox[], maxChars = 115000): string {
  let list = textBoxes.filter((tb) => tb.text.trim().length > 0).slice(-300);
  let serialized = JSON.stringify(list);
  while (serialized.length > maxChars && list.length > 0) {
    list = list.slice(Math.max(1, Math.floor(list.length * 0.15)));
    serialized = JSON.stringify(list);
  }
  return serialized;
}

function boundPagesJson(pages: PdfPageSlot[] | undefined, maxChars = 39000): string {
  if (!pages || pages.length === 0) return '';
  let list = pages.slice(0, 600);
  let serialized = JSON.stringify(list);
  while (serialized.length > maxChars && list.length > 1) {
    list = list.slice(0, Math.floor(list.length * 0.85));
    serialized = JSON.stringify(list);
  }
  return serialized;
}

export function loadLocalPdfBookState(
  bookId: string,
  uid?: string | null
): PdfBookAnnotationState {
  try {
    const raw = window.localStorage.getItem(getLocalKey(bookId, uid));
    if (!raw) {
      if (uid) {
        const guestRaw = window.localStorage.getItem(getLocalKey(bookId, null));
        if (guestRaw) {
          return sanitizeAnnotationState(JSON.parse(guestRaw) as Partial<PdfBookAnnotationState>);
        }
      }
      return { ...DEFAULT_STATE };
    }
    return sanitizeAnnotationState(JSON.parse(raw) as Partial<PdfBookAnnotationState>);
  } catch {
    return { ...DEFAULT_STATE };
  }
}

export function saveLocalPdfBookState(
  bookId: string,
  state: PdfBookAnnotationState,
  uid?: string | null
): void {
  const stamped: PdfBookAnnotationState = {
    ...state,
    updatedAt: state.updatedAt || Date.now(),
  };
  const key = getLocalKey(bookId, uid);

  // Persist asynchronously in large-capacity IndexedDB on user's device
  void idbPutPdfNote({
    storageKey: key,
    bookId,
    uid: uid || 'guest',
    state: stamped,
    updatedAt: stamped.updatedAt || Date.now(),
  });

  // Keep lightweight mirror in localStorage only when small (< 80 KB) so browser 5MB quota never chokes
  try {
    const serialized = JSON.stringify(stamped);
    if (serialized.length <= 80000) {
      window.localStorage.setItem(key, serialized);
    } else {
      window.localStorage.removeItem(key);
    }
  } catch {
    // IndexedDB already holds the full data safely
  }
}

export async function loadDevicePdfBookState(
  bookId: string,
  uid?: string | null
): Promise<PdfBookAnnotationState> {
  const key = getLocalKey(bookId, uid);
  const idbRecord = await idbGetPdfNote<Partial<PdfBookAnnotationState>>(key);
  if (idbRecord?.state) {
    return sanitizeAnnotationState(idbRecord.state);
  }
  if (uid) {
    const guestIdb = await idbGetPdfNote<Partial<PdfBookAnnotationState>>(
      getLocalKey(bookId, null)
    );
    if (guestIdb?.state) {
      return sanitizeAnnotationState(guestIdb.state);
    }
  }
  // Fallback / automatic migration from older localStorage entries
  const local = loadLocalPdfBookState(bookId, uid);
  if (
    local.highlights.length > 0 ||
    local.notes.length > 0 ||
    local.strokes.length > 0 ||
    local.textBoxes.length > 0 ||
    (local.pages && local.pages.length > 0) ||
    local.lastPage > 1
  ) {
    void idbPutPdfNote({
      storageKey: key,
      bookId,
      uid: uid || 'guest',
      state: local,
      updatedAt: local.updatedAt || Date.now(),
    });
  }
  return local;
}

export async function loadAllDevicePdfBookStates(
  uid?: string | null
): Promise<Record<string, PdfBookAnnotationState>> {
  const map: Record<string, PdfBookAnnotationState> = {};

  // 1) Read from localStorage (older or small entries)
  try {
    const prefix = `${LOCAL_PREFIX}${uid || 'guest'}_`;
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith(prefix)) {
        const bookId = k.slice(prefix.length);
        const raw = window.localStorage.getItem(k);
        if (raw) {
          map[bookId] = sanitizeAnnotationState(JSON.parse(raw) as Partial<PdfBookAnnotationState>);
        }
      }
    }
  } catch {
    // Ignore localStorage scan issues
  }

  // 2) Merge IndexedDB entries (newer / larger capacity)
  const idbRecords = await idbListAllPdfNotes<Partial<PdfBookAnnotationState>>(uid || 'guest');
  for (const rec of idbRecords) {
    if (!rec.bookId || !rec.state) continue;
    const clean = sanitizeAnnotationState(rec.state);
    const prev = map[rec.bookId];
    if (!prev || (clean.updatedAt || 0) >= (prev.updatedAt || 0)) {
      map[rec.bookId] = clean;
    }
  }

  return map;
}

export async function importAllDevicePdfBookStates(
  records: Record<string, Partial<PdfBookAnnotationState>>,
  uid?: string | null
): Promise<number> {
  let count = 0;
  for (const [bookId, incomingRaw] of Object.entries(records)) {
    if (!bookId || !incomingRaw) continue;
    const incoming = sanitizeAnnotationState(incomingRaw);
    const existing = await loadDevicePdfBookState(bookId, uid);
    const merged: PdfBookAnnotationState = {
      highlights: mergeById(incoming.highlights, existing.highlights).slice(-500),
      notes: mergeById(incoming.notes, existing.notes).slice(-200),
      strokes: mergeById(incoming.strokes, existing.strokes).slice(-600),
      textBoxes: mergeById(incoming.textBoxes, existing.textBoxes).slice(-300),
      pages:
        incoming.pages && (incoming.updatedAt || 0) >= (existing.updatedAt || 0)
          ? incoming.pages
          : existing.pages || incoming.pages,
      lastPage: Math.max(incoming.lastPage, existing.lastPage),
      updatedAt: Math.max(incoming.updatedAt || 0, existing.updatedAt || 0, Date.now()),
    };
    saveLocalPdfBookState(bookId, merged, uid);
    count += 1;
  }
  return count;
}

function mergeById<T extends { id: string }>(primary: T[], secondary: T[]): T[] {
  const seen = new Map<string, T>();
  for (const item of secondary) seen.set(item.id, item);
  for (const item of primary) seen.set(item.id, item);
  return Array.from(seen.values());
}

export async function loadPdfBookStateWithCloud(
  bookId: string,
  uid?: string | null,
  emailVerified?: boolean
): Promise<{ state: PdfBookAnnotationState; syncedFromCloud: boolean }> {
  const local = await loadDevicePdfBookState(bookId, uid);
  if (!uid || !emailVerified) {
    return { state: local, syncedFromCloud: false };
  }

  try {
    const { db } = await ensureFirebaseReady();
    const ref = doc(db, 'members', uid, 'pdf_notes', bookId);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      return { state: local, syncedFromCloud: true };
    }
    const data = snap.data();
    const cloudHighlights = safeParseHighlights(data.highlightsJson);
    const cloudNotes = safeParseNotes(data.notesJson);
    const cloudStrokes = safeParseStrokes(data.strokesJson);
    const cloudTextBoxes = safeParseTextBoxes(data.textBoxesJson);
    const cloudPages = safeParsePageSlots(data.pagesJson);
    const cloudLastPage =
      typeof data.lastPage === 'number' && data.lastPage >= 1 ? Math.floor(data.lastPage) : 1;
    const cloudUpdatedAt =
      typeof data.updatedAt?.toMillis === 'function' ? data.updatedAt.toMillis() : 0;

    const merged: PdfBookAnnotationState = {
      highlights: mergeById(cloudHighlights, local.highlights).slice(-500),
      notes: mergeById(cloudNotes, local.notes).slice(-200),
      strokes: mergeById(cloudStrokes, local.strokes).slice(-600),
      textBoxes: mergeById(cloudTextBoxes, local.textBoxes).slice(-300),
      pages:
        cloudPages && cloudPages.length > 0 && (!local.pages || cloudUpdatedAt >= (local.updatedAt || 0))
          ? cloudPages
          : local.pages || cloudPages,
      lastPage: Math.max(cloudLastPage, local.lastPage),
      updatedAt: Math.max(cloudUpdatedAt, local.updatedAt || 0),
    };
    saveLocalPdfBookState(bookId, merged, uid);
    return { state: merged, syncedFromCloud: true };
  } catch (err) {
    console.warn('[pdfNotesService] Cloud load skipped:', err instanceof Error ? err.message : err);
    return { state: local, syncedFromCloud: false };
  }
}

export async function savePdfBookStateToCloud(
  bookId: string,
  uid: string,
  state: PdfBookAnnotationState
): Promise<boolean> {
  try {
    const { db } = await ensureFirebaseReady();
    const ref = doc(db, 'members', uid, 'pdf_notes', bookId);
    const highlightsJson = JSON.stringify(state.highlights.slice(-500)).slice(0, 120000);
    const notesJson = JSON.stringify(state.notes.slice(-200)).slice(0, 80000);
    const strokesJson = boundStrokesJson(state.strokes, 390000);
    const textBoxesJson = boundTextBoxesJson(state.textBoxes, 115000);
    const pagesJson = boundPagesJson(state.pages, 39000);
    const lastPage = Math.max(1, Math.min(5000, Math.floor(state.lastPage || 1)));

    const existing = await getDoc(ref);
    const writeWithPayload = async (includeTextBoxes: boolean) => {
      if (!existing.exists()) {
        await setDoc(ref, {
          uid,
          bookId,
          highlightsJson,
          notesJson,
          strokesJson,
          ...(includeTextBoxes ? { textBoxesJson } : {}),
          ...(pagesJson ? { pagesJson } : {}),
          lastPage,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(ref, {
          highlightsJson,
          notesJson,
          strokesJson,
          ...(includeTextBoxes ? { textBoxesJson } : {}),
          ...(pagesJson ? { pagesJson } : { pagesJson: '' }),
          lastPage,
          updatedAt: serverTimestamp(),
        });
      }
    };

    try {
      await writeWithPayload(true);
    } catch (primaryErr) {
      // Compatibility fallback if live deployed Firestore rules haven't added textBoxesJson yet
      await writeWithPayload(false);
      console.warn(
        '[pdfNotesService] Synced legacy cloud fields without textBoxesJson:',
        primaryErr instanceof Error ? primaryErr.message : primaryErr
      );
    }
    return true;
  } catch (err) {
    console.warn('[pdfNotesService] Cloud save skipped:', err instanceof Error ? err.message : err);
    return false;
  }
}
