const DB_NAME = 'd25b_device_workspace_v1';
const DB_VERSION = 2;
const NOTES_STORE = 'pdf_notes';
const HANDLES_STORE = 'device_handles';
const PDF_CACHE_NAME = 'd25b-pdf-files-v1';
const CACHE_INDEX_KEY = 'd25b_pdf_cache_index_v1';
const DOWNLOAD_ATTEMPT_KEY = 'd25b_last_pdf_download_v1';
const MAX_CACHED_PDF_FILES = 4;
const MAX_CACHEABLE_PDF_BYTES = 110 * 1024 * 1024; // 110 MB max per cached PDF

export interface StoredPdfNoteRecord<T = unknown> {
  storageKey: string;
  bookId: string;
  uid: string;
  state: T;
  updatedAt: number;
}

interface PdfCacheIndexEntry {
  bookId: string;
  url: string;
  bytes: number;
  cachedAt: number;
}

export interface PdfDownloadAttempt {
  bookId: string;
  title: string;
  pdfUrl: string;
  timestamp: number;
}

function openWorkspaceDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    try {
      if (typeof indexedDB === 'undefined') {
        resolve(null);
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(NOTES_STORE)) {
          const store = db.createObjectStore(NOTES_STORE, { keyPath: 'storageKey' });
          store.createIndex('uid', 'uid', { unique: false });
          store.createIndex('bookId', 'bookId', { unique: false });
        }
        if (!db.objectStoreNames.contains(HANDLES_STORE)) {
          db.createObjectStore(HANDLES_STORE, { keyPath: 'key' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function idbGetPdfNote<T>(storageKey: string): Promise<StoredPdfNoteRecord<T> | null> {
  const db = await openWorkspaceDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(NOTES_STORE, 'readonly');
      const store = tx.objectStore(NOTES_STORE);
      const req = store.get(storageKey);
      req.onsuccess = () => resolve((req.result as StoredPdfNoteRecord<T> | undefined) || null);
      req.onerror = () => resolve(null);
      tx.oncomplete = () => db.close();
      tx.onerror = () => db.close();
    } catch {
      db.close();
      resolve(null);
    }
  });
}

export async function idbPutPdfNote<T>(record: StoredPdfNoteRecord<T>): Promise<boolean> {
  const db = await openWorkspaceDb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(NOTES_STORE, 'readwrite');
      const store = tx.objectStore(NOTES_STORE);
      store.put(record);
      tx.oncomplete = () => {
        db.close();
        resolve(true);
      };
      tx.onerror = () => {
        db.close();
        resolve(false);
      };
      tx.onabort = () => {
        db.close();
        resolve(false);
      };
    } catch {
      db.close();
      resolve(false);
    }
  });
}

export async function idbListAllPdfNotes<T>(
  uidFilter?: string | null
): Promise<StoredPdfNoteRecord<T>[]> {
  const db = await openWorkspaceDb();
  if (!db) return [];
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(NOTES_STORE, 'readonly');
      const store = tx.objectStore(NOTES_STORE);
      const req = uidFilter
        ? store.index('uid').getAll(uidFilter)
        : store.getAll();
      req.onsuccess = () => {
        const rows = (req.result as StoredPdfNoteRecord<T>[] | undefined) || [];
        resolve(rows);
      };
      req.onerror = () => resolve([]);
      tx.oncomplete = () => db.close();
      tx.onerror = () => db.close();
    } catch {
      db.close();
      resolve([]);
    }
  });
}

function readCacheIndex(): PdfCacheIndexEntry[] {
  try {
    const raw = window.localStorage.getItem(CACHE_INDEX_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function writeCacheIndex(entries: PdfCacheIndexEntry[]): void {
  try {
    window.localStorage.setItem(CACHE_INDEX_KEY, JSON.stringify(entries));
  } catch {
    // Ignore storage quota errors
  }
}

export function isLikelyPdfBuffer(buf: ArrayBuffer): boolean {
  if (!buf || buf.byteLength < 100) return false;
  const view = new Uint8Array(buf, 0, Math.min(buf.byteLength, 1024));
  for (let i = 0; i <= view.length - 5; i += 1) {
    if (
      view[i] === 0x25 && // %
      view[i + 1] === 0x50 && // P
      view[i + 2] === 0x44 && // D
      view[i + 3] === 0x46 && // F
      view[i + 4] === 0x2d // -
    ) {
      return true;
    }
  }
  return false;
}

export async function evictCachedPdf(pdfUrl: string): Promise<void> {
  try {
    if (typeof caches !== 'undefined') {
      const cache = await caches.open(PDF_CACHE_NAME);
      await cache.delete(pdfUrl).catch(() => undefined);
    }
  } catch {
    // Ignore
  }
  try {
    const next = readCacheIndex().filter((e) => e.url !== pdfUrl);
    writeCacheIndex(next);
  } catch {
    // Ignore
  }
}

export async function loadPdfArrayBufferWithDeviceCache(
  bookId: string,
  pdfUrl: string,
  onProgress?: (percent: number) => void,
  signal?: AbortSignal,
  options?: { forceRefresh?: boolean }
): Promise<{ data: ArrayBuffer; fromDeviceCache: boolean }> {
  const forceRefresh = Boolean(options?.forceRefresh);

  // 1) Try reading previously cached valid PDF directly from user's device Cache Storage
  if (!forceRefresh && typeof caches !== 'undefined') {
    try {
      const cache = await caches.open(PDF_CACHE_NAME);
      const cached = await cache.match(pdfUrl);
      if (cached && cached.ok) {
        const buf = await cached.arrayBuffer();
        if (isLikelyPdfBuffer(buf)) {
          onProgress?.(100);
          const idx = readCacheIndex().filter((e) => e.url !== pdfUrl);
          idx.push({ bookId, url: pdfUrl, bytes: buf.byteLength, cachedAt: Date.now() });
          writeCacheIndex(idx.slice(-MAX_CACHED_PDF_FILES));
          return { data: buf, fromDeviceCache: true };
        }
        // Evict corrupted or non-PDF cached payload cleanly
        await evictCachedPdf(pdfUrl);
      }
    } catch {
      // Cache API unavailable; fall through to network fetch
    }
  }

  // 2) Fetch from server proxy with streaming progress
  const res = await fetch(pdfUrl, {
    credentials: 'same-origin',
    cache: forceRefresh ? 'no-store' : 'default',
    signal,
  });

  if (!res.ok) {
    let serverMsg = '';
    try {
      const ct = (res.headers.get('content-type') || '').toLowerCase();
      if (ct.includes('application/json')) {
        const json = (await res.json()) as { error?: string };
        if (typeof json?.error === 'string') {
          serverMsg = json.error;
        }
      }
    } catch {
      // Ignore parse error
    }
    throw new Error(serverMsg ? `HTTP ${res.status}: ${serverMsg}` : `HTTP ${res.status}`);
  }

  const contentType = (res.headers.get('content-type') || 'application/pdf').toLowerCase();
  if (contentType.includes('text/html')) {
    throw new Error('Máy chủ trả về trang HTML thay vì tệp PDF');
  }

  const totalBytes = Number(
    res.headers.get('x-pdf-total-bytes') || res.headers.get('content-length') || '0'
  );
  let buffer: ArrayBuffer;

  if (res.body && typeof res.body.getReader === 'function') {
    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let received = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(value);
        received += value.byteLength;
        if (totalBytes > 0) {
          onProgress?.(Math.min(99, Math.round((received / totalBytes) * 100)));
        }
      }
    }
    const merged = new Uint8Array(received);
    let offset = 0;
    for (const chunk of chunks) {
      merged.set(chunk, offset);
      offset += chunk.byteLength;
    }
    buffer = merged.buffer;
    onProgress?.(100);
  } else {
    buffer = await res.arrayBuffer();
    onProgress?.(100);
  }

  if (!isLikelyPdfBuffer(buffer)) {
    throw new Error('Dữ liệu tải về không đúng định dạng PDF (%PDF-)');
  }

  // 3) Save valid PDF into user's local Cache Storage (bounded LRU up to MAX_CACHED_PDF_FILES)
  if (
    typeof caches !== 'undefined' &&
    buffer.byteLength > 100 &&
    buffer.byteLength <= MAX_CACHEABLE_PDF_BYTES
  ) {
    try {
      const cache = await caches.open(PDF_CACHE_NAME);
      const currentIdx = readCacheIndex().filter((e) => e.url !== pdfUrl);
      while (currentIdx.length >= MAX_CACHED_PDF_FILES) {
        const oldest = currentIdx.shift();
        if (oldest) {
          await cache.delete(oldest.url).catch(() => undefined);
        }
      }
      await cache.put(
        pdfUrl,
        new Response(buffer.slice(0), {
          status: 200,
          headers: {
            'Content-Type': 'application/pdf',
            'Content-Length': String(buffer.byteLength),
          },
        })
      );
      currentIdx.push({ bookId, url: pdfUrl, bytes: buffer.byteLength, cachedAt: Date.now() });
      writeCacheIndex(currentIdx);
    } catch {
      // Ignore quota exceeded / private mode errors
    }
  }

  return { data: buffer, fromDeviceCache: false };
}

export async function saveLocalFilePdfToDeviceCache(
  bookId: string,
  pdfUrl: string,
  file: File
): Promise<ArrayBuffer> {
  const buffer = await file.arrayBuffer();
  if (!isLikelyPdfBuffer(buffer)) {
    throw new Error('Tệp bạn chọn không đúng định dạng PDF hợp lệ.');
  }

  if (
    typeof caches !== 'undefined' &&
    buffer.byteLength > 100 &&
    buffer.byteLength <= MAX_CACHEABLE_PDF_BYTES
  ) {
    try {
      const cache = await caches.open(PDF_CACHE_NAME);
      const currentIdx = readCacheIndex().filter((e) => e.url !== pdfUrl);
      while (currentIdx.length >= MAX_CACHED_PDF_FILES) {
        const oldest = currentIdx.shift();
        if (oldest) {
          await cache.delete(oldest.url).catch(() => undefined);
        }
      }
      await cache.put(
        pdfUrl,
        new Response(buffer.slice(0), {
          status: 200,
          headers: {
            'Content-Type': 'application/pdf',
            'Content-Length': String(buffer.byteLength),
          },
        })
      );
      currentIdx.push({ bookId, url: pdfUrl, bytes: buffer.byteLength, cachedAt: Date.now() });
      writeCacheIndex(currentIdx);
    } catch {
      // Cache API unavailable; buffer still opens directly in memory
    }
  }

  return buffer;
}

export async function clearDevicePdfCache(): Promise<void> {
  try {
    if (typeof caches !== 'undefined') {
      await caches.delete(PDF_CACHE_NAME);
    }
  } catch {
    // Ignore
  }
  try {
    window.localStorage.removeItem(CACHE_INDEX_KEY);
  } catch {
    // Ignore
  }
}

export async function getDeviceStorageSummary(): Promise<{
  cachedPdfCount: number;
  cachedPdfBytes: number;
  quotaBytes: number | null;
  usedBytes: number | null;
}> {
  const idx = readCacheIndex();
  const cachedPdfCount = idx.length;
  const cachedPdfBytes = idx.reduce((acc, item) => acc + (item.bytes || 0), 0);

  let quotaBytes: number | null = null;
  let usedBytes: number | null = null;
  try {
    if (navigator.storage && typeof navigator.storage.estimate === 'function') {
      const est = await navigator.storage.estimate();
      if (typeof est.quota === 'number') quotaBytes = est.quota;
      if (typeof est.usage === 'number') usedBytes = est.usage;
    }
  } catch {
    // Ignore estimate failure
  }

  return { cachedPdfCount, cachedPdfBytes, quotaBytes, usedBytes };
}

export function recordPdfDownloadAttempt(attempt: Omit<PdfDownloadAttempt, 'timestamp'>): void {
  try {
    const record: PdfDownloadAttempt = { ...attempt, timestamp: Date.now() };
    window.localStorage.setItem(DOWNLOAD_ATTEMPT_KEY, JSON.stringify(record));
  } catch {
    // Ignore storage errors
  }
}

export function getLastPdfDownloadAttempt(): PdfDownloadAttempt | null {
  try {
    const raw = window.localStorage.getItem(DOWNLOAD_ATTEMPT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PdfDownloadAttempt>;
    if (
      typeof parsed.bookId === 'string' &&
      typeof parsed.title === 'string' &&
      typeof parsed.timestamp === 'number'
    ) {
      return {
        bookId: parsed.bookId,
        title: parsed.title,
        pdfUrl: typeof parsed.pdfUrl === 'string' ? parsed.pdfUrl : '',
        timestamp: parsed.timestamp,
      };
    }
    return null;
  } catch {
    return null;
  }
}

async function idbGetStoredHandle(key: string): Promise<FileSystemDirectoryHandle | null> {
  const db = await openWorkspaceDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(HANDLES_STORE, 'readonly');
      const req = tx.objectStore(HANDLES_STORE).get(key);
      req.onsuccess = () => {
        const res = req.result as { key: string; handle?: FileSystemDirectoryHandle } | undefined;
        resolve(res?.handle || null);
      };
      req.onerror = () => resolve(null);
      tx.oncomplete = () => db.close();
      tx.onerror = () => db.close();
    } catch {
      db.close();
      resolve(null);
    }
  });
}

async function idbPutStoredHandle(key: string, handle: FileSystemDirectoryHandle): Promise<void> {
  const db = await openWorkspaceDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(HANDLES_STORE, 'readwrite');
      tx.objectStore(HANDLES_STORE).put({ key, handle });
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

function normalizeMatchText(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/\.pdf$/i, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const STOP_MATCH_TOKENS = new Set([
  'pdf',
  'ebook',
  'slide',
  'bai',
  'giang',
  'tai',
  'lieu',
  'hoc',
  'phan',
  'va',
  'cua',
  'cho',
  'cac',
  'for',
  'in',
  'and',
  'the',
  'drive',
  'download',
  'file',
]);

function extractMatchTokens(raw: string): string[] {
  return normalizeMatchText(raw)
    .split(/\s+/)
    .filter((tok) => tok.length >= 2 && !STOP_MATCH_TOKENS.has(tok));
}

function scorePdfFilenameMatch(fileName: string, title: string, bookId: string): number {
  const nameNorm = normalizeMatchText(fileName);
  const nameTokens = new Set(extractMatchTokens(fileName));
  const targetTokens = extractMatchTokens(`${title} ${bookId.replace(/[-_]+/g, ' ')}`);

  if (targetTokens.length === 0) return 0;

  let hits = 0;
  for (const tok of targetTokens) {
    if (nameTokens.has(tok) || (tok.length >= 3 && nameNorm.includes(tok))) {
      hits += 1;
    }
  }
  return hits / targetTokens.length;
}

export async function cacheValidatedPdfBuffer(
  bookId: string,
  pdfUrl: string,
  buffer: ArrayBuffer
): Promise<void> {
  if (!isLikelyPdfBuffer(buffer)) {
    throw new Error('Dữ liệu PDF không hợp lệ.');
  }
  if (
    typeof caches !== 'undefined' &&
    buffer.byteLength > 100 &&
    buffer.byteLength <= MAX_CACHEABLE_PDF_BYTES
  ) {
    try {
      const cache = await caches.open(PDF_CACHE_NAME);
      const currentIdx = readCacheIndex().filter((e) => e.url !== pdfUrl);
      while (currentIdx.length >= MAX_CACHED_PDF_FILES) {
        const oldest = currentIdx.shift();
        if (oldest) {
          await cache.delete(oldest.url).catch(() => undefined);
        }
      }
      await cache.put(
        pdfUrl,
        new Response(buffer.slice(0), {
          status: 200,
          headers: {
            'Content-Type': 'application/pdf',
            'Content-Length': String(buffer.byteLength),
          },
        })
      );
      currentIdx.push({ bookId, url: pdfUrl, bytes: buffer.byteLength, cachedAt: Date.now() });
      writeCacheIndex(currentIdx);
    } catch {
      // Cache API unavailable; buffer still usable in memory
    }
  }
}

export async function tryFindCachedPdfForBook(
  bookId: string,
  pdfUrl: string
): Promise<ArrayBuffer | null> {
  if (typeof caches === 'undefined') return null;
  try {
    const cache = await caches.open(PDF_CACHE_NAME);
    const direct = await cache.match(pdfUrl);
    if (direct && direct.ok) {
      const buf = await direct.arrayBuffer();
      if (isLikelyPdfBuffer(buf)) return buf;
    }
    const idx = readCacheIndex();
    const matched = idx.find((e) => e.bookId === bookId);
    if (matched) {
      const byBook = await cache.match(matched.url);
      if (byBook && byBook.ok) {
        const buf = await byBook.arrayBuffer();
        if (isLikelyPdfBuffer(buf)) return buf;
      }
    }
  } catch {
    // Ignore cache errors
  }
  return null;
}

export async function autoResolveDownloadedPdfFromDevice(params: {
  bookId: string;
  title: string;
  pdfUrl: string;
  driveAccessToken?: string | null;
  driveFileId?: string | null;
}): Promise<{ buffer: ArrayBuffer; matchedFileName?: string }> {
  const { bookId, title, pdfUrl, driveAccessToken, driveFileId } = params;

  // 1) Instant resolve if already cached in browser device cache
  const cached = await tryFindCachedPdfForBook(bookId, pdfUrl);
  if (cached) {
    return { buffer: cached };
  }

  // 2) If user has a Google Drive session token & file ID, fetch the exact file directly (0% mismatch risk)
  if (driveAccessToken && driveFileId) {
    try {
      const res = await fetch(
        `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(driveFileId)}?alt=media`,
        {
          headers: { Authorization: `Bearer ${driveAccessToken}` },
        }
      );
      if (res.ok) {
        const buf = await res.arrayBuffer();
        if (isLikelyPdfBuffer(buf)) {
          await cacheValidatedPdfBuffer(bookId, pdfUrl, buf);
          return { buffer: buf, matchedFileName: `${title}.pdf` };
        }
      }
    } catch {
      // Fall through to Downloads folder scan
    }
  }

  // 3) Auto-scan the user's Downloads folder via File System Access API (no manual single-file upload!)
  const win = window as unknown as {
    showDirectoryPicker?: (opts?: {
      id?: string;
      mode?: 'read' | 'readwrite';
      startIn?: 'downloads' | 'documents' | 'desktop';
    }) => Promise<FileSystemDirectoryHandle>;
  };

  if (typeof win.showDirectoryPicker !== 'function') {
    throw new Error('AUTO_PICK_UNSUPPORTED');
  }

  let dirHandle = await idbGetStoredHandle('downloads_dir');
  if (dirHandle) {
    try {
      const h = dirHandle as FileSystemDirectoryHandle & {
        queryPermission?: (d: { mode: 'read' }) => Promise<PermissionState>;
        requestPermission?: (d: { mode: 'read' }) => Promise<PermissionState>;
      };
      let perm: PermissionState = (await h.queryPermission?.({ mode: 'read' })) || 'prompt';
      if (perm !== 'granted') {
        perm = (await h.requestPermission?.({ mode: 'read' })) || 'denied';
      }
      if (perm !== 'granted') {
        dirHandle = null;
      }
    } catch {
      dirHandle = null;
    }
  }

  if (!dirHandle) {
    dirHandle = await win.showDirectoryPicker({
      id: 'd25b-downloads',
      mode: 'read',
      startIn: 'downloads',
    });
    await idbPutStoredHandle('downloads_dir', dirHandle);
  }

  const lastAttempt = getLastPdfDownloadAttempt();
  const isFreshDownloadForThisBook =
    Boolean(lastAttempt) &&
    lastAttempt!.bookId === bookId &&
    Date.now() - lastAttempt!.timestamp <= 20 * 60 * 1000;

  interface CandidateFile {
    file: File;
    nameScore: number;
    isAfterDownloadClick: boolean;
  }

  const candidates: CandidateFile[] = [];
  const entries = (
    dirHandle as FileSystemDirectoryHandle & {
      values: () => AsyncIterable<FileSystemHandle>;
    }
  ).values();

  for await (const entry of entries) {
    if (entry.kind !== 'file' || !entry.name.toLowerCase().endsWith('.pdf')) continue;
    const fileHandle = entry as FileSystemFileHandle;
    const file = await fileHandle.getFile();
    const nameScore = scorePdfFilenameMatch(file.name, title, bookId);
    const isAfterDownloadClick =
      isFreshDownloadForThisBook &&
      file.lastModified >= (lastAttempt?.timestamp || 0) - 8000;
    candidates.push({ file, nameScore, isAfterDownloadClick });
  }

  if (candidates.length === 0) {
    throw new Error('NO_MATCHING_DOWNLOAD');
  }

  // Strictly prefer files whose name matches the current document OR that were downloaded immediately after clicking "Tải PDF" on this document
  const validCandidates = candidates.filter(
    (c) => c.nameScore >= 0.34 || (c.isAfterDownloadClick && c.nameScore >= 0.15) || c.isAfterDownloadClick
  );

  if (validCandidates.length === 0) {
    throw new Error('NO_MATCHING_DOWNLOAD');
  }

  validCandidates.sort((a, b) => {
    const scoreA = a.nameScore * 10 + (a.isAfterDownloadClick ? 6 : 0);
    const scoreB = b.nameScore * 10 + (b.isAfterDownloadClick ? 6 : 0);
    if (Math.abs(scoreB - scoreA) > 0.15) return scoreB - scoreA;
    return b.file.lastModified - a.file.lastModified;
  });

  const best = validCandidates[0];
  const buffer = await best.file.arrayBuffer();
  if (!isLikelyPdfBuffer(buffer)) {
    throw new Error('Tệp vừa tải về chưa hoàn tất hoặc không phải PDF hợp lệ.');
  }
  await cacheValidatedPdfBuffer(bookId, pdfUrl, buffer);
  return { buffer, matchedFileName: best.file.name };
}
