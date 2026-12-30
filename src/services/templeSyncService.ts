import { DEFAULT_HOME_SEAT_ID, TEMPLE_SEATS } from '../data/templeSeats';
import type { TempleProgressState } from '../data/templeData';
import type { ChibiHaloTier, DharmaNameTheme } from '../components/TempleChibiCharacter';

export interface TempleOccupant {
  clientId: string;
  maskedIp: string;
  displayName: string;
  isSignedIn: boolean;
  seatId: string;
  robe: string;
  hair: string;
  haloTier?: ChibiHaloTier;
  nameTheme?: DharmaNameTheme;
}

export interface MaiPrayerEnvelope {
  id: string;
  author: string;
  wish: string;
  memberUid: string;
  branchIndex: number;
  createdAt: string;
}

export const MAI_TREE_UPDATED_EVENT = 'd25b-mai-tree-updated';
const MAI_PRAYERS_STORAGE_KEY = 'd25b_mai_tree_prayers_v1';
const TEMPLE_SESSION_STORAGE_KEY = 'd25b_temple_client_id_v1';
const TEMPLE_LAST_SEAT_KEY = 'd25b_temple_preferred_seat_v1';
const PUBLIC_IP_CACHE_KEY = 'd25b_detected_public_ip_v1';
const PUBLIC_IP_CACHE_TTL_MS = 15 * 60 * 1000;

let inFlightPublicIpPromise: Promise<string | null> | null = null;

function isNonLocalIpString(ip: string): boolean {
  const s = ip.trim().toLowerCase();
  if (!s || s === '127.0.0.1' || s === '::1' || s === 'localhost') return false;
  if (s.startsWith('10.') || s.startsWith('192.168.') || s.startsWith('169.254.')) return false;
  if (s.startsWith('172.')) {
    const second = Number(s.split('.')[1]);
    if (second >= 16 && second <= 31) return false;
  }
  if (s.startsWith('fc') || s.startsWith('fd') || s.startsWith('fe80:')) return false;
  return /^[0-9a-f:.]{7,45}$/i.test(s);
}

export function getCachedPublicIp(): string | null {
  try {
    const raw = sessionStorage.getItem(PUBLIC_IP_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { ip?: string; ts?: number };
    if (
      parsed.ip &&
      typeof parsed.ts === 'number' &&
      Date.now() - parsed.ts < PUBLIC_IP_CACHE_TTL_MS &&
      isNonLocalIpString(parsed.ip)
    ) {
      return parsed.ip;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function setCachedPublicIp(ip: string): void {
  if (!isNonLocalIpString(ip)) return;
  try {
    sessionStorage.setItem(PUBLIC_IP_CACHE_KEY, JSON.stringify({ ip, ts: Date.now() }));
  } catch {
    // ignore storage errors
  }
}

async function queryExternalPublicIp(): Promise<string | null> {
  const providers: Array<{ url: string; pick: (data: Record<string, unknown>) => unknown }> = [
    { url: 'https://api4.ipify.org?format=json', pick: (d) => d.ip },
    { url: 'https://api.ipify.org?format=json', pick: (d) => d.ip },
    { url: 'https://api.bigdatacloud.net/data/client-ip', pick: (d) => d.ipString },
    { url: 'https://ipwho.is/?fields=ip,success', pick: (d) => d.ip },
  ];

  for (const provider of providers) {
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => ctrl.abort(), 2400);
    try {
      const res = await fetch(provider.url, { signal: ctrl.signal, cache: 'no-store' });
      window.clearTimeout(timer);
      if (!res.ok) continue;
      const json = (await res.json()) as Record<string, unknown>;
      const candidate = typeof provider.pick(json) === 'string' ? String(provider.pick(json)).trim() : '';
      if (isNonLocalIpString(candidate)) {
        setCachedPublicIp(candidate);
        return candidate;
      }
    } catch {
      window.clearTimeout(timer);
    }
  }
  return null;
}

export async function resolveVisitorPublicIp(): Promise<string | null> {
  const cached = getCachedPublicIp();
  if (cached) return cached;
  if (inFlightPublicIpPromise) return inFlightPublicIpPromise;

  inFlightPublicIpPromise = (async () => {
    try {
      // First check if our own backend already sees a non-loopback public IP from Cloud Run/CDN headers
      const serverCheck = await fetch('/api/client-ip', { cache: 'no-store' });
      if (serverCheck.ok) {
        const info = (await serverCheck.json()) as { ip?: string; isPublic?: boolean };
        if (info.ip && info.isPublic && isNonLocalIpString(info.ip)) {
          setCachedPublicIp(info.ip);
          return info.ip;
        }
      }
    } catch {
      // ignore and fall through to browser IP echo lookup
    }

    return queryExternalPublicIp();
  })().finally(() => {
    inFlightPublicIpPromise = null;
  });

  return inFlightPublicIpPromise;
}

export function getOrCreateTempleClientId(): string {
  try {
    const existing = sessionStorage.getItem(TEMPLE_SESSION_STORAGE_KEY);
    if (existing && existing.trim()) return existing;
    const generated = `dev-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    sessionStorage.setItem(TEMPLE_SESSION_STORAGE_KEY, generated);
    return generated;
  } catch {
    return `dev-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  }
}

export function getSavedTempleSeatId(): string | undefined {
  try {
    const saved = sessionStorage.getItem(TEMPLE_LAST_SEAT_KEY);
    if (saved && TEMPLE_SEATS.some((s) => s.id === saved)) {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return undefined;
}

export function saveTempleSeatId(seatId: string): void {
  try {
    sessionStorage.setItem(TEMPLE_LAST_SEAT_KEY, seatId);
  } catch {
    // ignore storage errors
  }
}

export async function joinTemplePresence(params: {
  clientId: string;
  displayName: string;
  isSignedIn: boolean;
  requestedSeatId?: string;
  robe?: string;
  hair?: string;
  haloTier?: ChibiHaloTier;
  nameTheme?: DharmaNameTheme;
}): Promise<{
  ip: string;
  maskedIp: string;
  assignedSeatId: string;
  occupants: TempleOccupant[];
}> {
  const clientPublicIp = await resolveVisitorPublicIp();
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (clientPublicIp) headers['X-Client-Public-IP'] = clientPublicIp;

    const res = await fetch('/api/temple/presence/join', {
      method: 'POST',
      headers,
      body: JSON.stringify({ ...params, clientPublicIp }),
    });
    if (res.ok) {
      const data = (await res.json()) as {
        ip: string;
        maskedIp: string;
        assignedSeatId: string;
        occupants: TempleOccupant[];
      };
      saveTempleSeatId(data.assignedSeatId);
      return data;
    }
  } catch {
    // Fall back to deterministic client-only seat
  }
  const fallbackSeat = params.requestedSeatId || getSavedTempleSeatId() || DEFAULT_HOME_SEAT_ID;
  const fallbackIp = clientPublicIp || 'Không rõ IP';
  return {
    ip: fallbackIp,
    maskedIp: fallbackIp,
    assignedSeatId: fallbackSeat,
    occupants: [],
  };
}

export async function fetchTemplePresence(): Promise<{
  ip: string;
  maskedIp: string;
  occupants: TempleOccupant[];
} | null> {
  const clientPublicIp = getCachedPublicIp();
  try {
    const res = await fetch('/api/temple/presence', {
      cache: 'no-store',
      headers: clientPublicIp ? { 'X-Client-Public-IP': clientPublicIp } : undefined,
    });
    if (!res.ok) return null;
    return (await res.json()) as {
      ip: string;
      maskedIp: string;
      occupants: TempleOccupant[];
    };
  } catch {
    return null;
  }
}

export async function changeTempleSeat(params: {
  clientId: string;
  seatId: string;
  displayName: string;
  isSignedIn: boolean;
  robe?: string;
  hair?: string;
  haloTier?: ChibiHaloTier;
  nameTheme?: DharmaNameTheme;
}): Promise<{
  ok: boolean;
  error?: string;
  assignedSeatId?: string;
  occupants?: TempleOccupant[];
}> {
  const clientPublicIp = await resolveVisitorPublicIp();
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (clientPublicIp) headers['X-Client-Public-IP'] = clientPublicIp;

    const res = await fetch('/api/temple/presence/seat', {
      method: 'POST',
      headers,
      body: JSON.stringify({ ...params, clientPublicIp }),
    });
    const payload = (await res.json()) as {
      ok?: boolean;
      error?: string;
      assignedSeatId?: string;
      occupants?: TempleOccupant[];
    };
    if (!res.ok) {
      return {
        ok: false,
        error: payload.error || 'Chỗ ngồi đang có người khác sử dụng.',
        occupants: payload.occupants,
      };
    }
    if (payload.assignedSeatId) {
      saveTempleSeatId(payload.assignedSeatId);
    }
    return {
      ok: true,
      assignedSeatId: payload.assignedSeatId,
      occupants: payload.occupants,
    };
  } catch {
    saveTempleSeatId(params.seatId);
    return { ok: true, assignedSeatId: params.seatId };
  }
}

export function leaveTemplePresence(clientId: string): void {
  try {
    const body = JSON.stringify({ clientId });
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([body], { type: 'application/json' });
      navigator.sendBeacon('/api/temple/presence/leave', blob);
      return;
    }
    void fetch('/api/temple/presence/leave', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
    });
  } catch {
    // ignore beacon errors
  }
}

export function loadLocalMaiTreePrayers(): MaiPrayerEnvelope[] {
  try {
    const raw = localStorage.getItem(MAI_PRAYERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, 24);
  } catch {
    return [];
  }
}

function saveLocalMaiTreePrayers(items: MaiPrayerEnvelope[]): void {
  try {
    localStorage.setItem(MAI_PRAYERS_STORAGE_KEY, JSON.stringify(items.slice(0, 24)));
    window.dispatchEvent(new CustomEvent(MAI_TREE_UPDATED_EVENT));
  } catch {
    // ignore quota errors
  }
}

export async function fetchMaiTreePrayers(): Promise<MaiPrayerEnvelope[]> {
  const local = loadLocalMaiTreePrayers();
  try {
    const res = await fetch('/api/temple/mai-prayers', { cache: 'no-store' });
    if (!res.ok) return local;
    const data = (await res.json()) as { prayers?: MaiPrayerEnvelope[] };
    const remote = Array.isArray(data.prayers) ? data.prayers : [];
    const mergedMap = new Map<string, MaiPrayerEnvelope>();
    [...remote, ...local].forEach((item) => {
      if (item && item.id && !mergedMap.has(item.id)) {
        mergedMap.set(item.id, item);
      }
    });
    const merged = Array.from(mergedMap.values())
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      .slice(0, 24);
    saveLocalMaiTreePrayers(merged);
    return merged;
  } catch {
    return local;
  }
}

/**
 * Automatically packages a signed-in member's prayer into a red Lucky Money Envelope
 * ("phong bao lì xì có dây đỏ") hung on the Home Mai Tree.
 */
export async function packagePrayerToMaiTree(params: {
  author: string;
  wish: string;
  memberUid: string;
}): Promise<MaiPrayerEnvelope | null> {
  if (!params.memberUid.trim()) return null;

  const existingLocal = loadLocalMaiTreePrayers();
  const usedBranches = new Set(existingLocal.map((e) => e.branchIndex));
  let branchIndex = existingLocal.length % 16;
  for (let i = 0; i < 16; i += 1) {
    const idx = (existingLocal.length + i) % 16;
    if (!usedBranches.has(idx)) {
      branchIndex = idx;
      break;
    }
  }

  let created: MaiPrayerEnvelope = {
    id: `lixi-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    author: params.author.trim() || 'Thành viên D25B',
    wish: params.wish.trim().slice(0, 160),
    memberUid: params.memberUid.trim(),
    branchIndex,
    createdAt: new Date().toISOString(),
  };

  try {
    const res = await fetch('/api/temple/mai-prayers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        author: created.author,
        wish: created.wish,
        memberUid: created.memberUid,
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as {
        envelope?: MaiPrayerEnvelope;
        prayers?: MaiPrayerEnvelope[];
      };
      if (data.envelope) created = data.envelope;
      if (Array.isArray(data.prayers)) {
        saveLocalMaiTreePrayers(data.prayers);
        return created;
      }
    }
  } catch {
    // Fallback cleanly to local sync
  }

  const next = [created, ...existingLocal.filter((e) => e.id !== created.id)].slice(0, 24);
  saveLocalMaiTreePrayers(next);
  return created;
}

export interface FortuneCooldownStatus {
  canShake: boolean;
  nextAllowedAt: number | null;
  remainingMs: number;
  lastHexagramNumber: number | null;
}

export interface FortuneDrawResult extends FortuneCooldownStatus {
  ok: boolean;
  hexagramNumber: number | null;
}

const FORTUNE_COOLDOWN_MS = 12 * 60 * 60 * 1000;
const FORTUNE_COOLDOWN_STORAGE_KEY = 'd25b_fortune_cooldown_v1';

function readLocalFortuneCooldown(): FortuneCooldownStatus {
  try {
    const raw = localStorage.getItem(FORTUNE_COOLDOWN_STORAGE_KEY);
    if (!raw) {
      return {
        canShake: true,
        nextAllowedAt: null,
        remainingMs: 0,
        lastHexagramNumber: null,
      };
    }
    const parsed = JSON.parse(raw) as {
      nextAllowedAt?: number;
      hexagramNumber?: number | null;
    };
    const nextAllowedAt = Number(parsed.nextAllowedAt) || 0;
    const now = Date.now();
    const remainingMs = nextAllowedAt > now ? nextAllowedAt - now : 0;
    return {
      canShake: remainingMs === 0,
      nextAllowedAt: remainingMs > 0 ? nextAllowedAt : null,
      remainingMs,
      lastHexagramNumber:
        typeof parsed.hexagramNumber === 'number' ? parsed.hexagramNumber : null,
    };
  } catch {
    return {
      canShake: true,
      nextAllowedAt: null,
      remainingMs: 0,
      lastHexagramNumber: null,
    };
  }
}

function writeLocalFortuneCooldown(nextAllowedAt: number, hexagramNumber: number | null): void {
  try {
    localStorage.setItem(
      FORTUNE_COOLDOWN_STORAGE_KEY,
      JSON.stringify({ nextAllowedAt, hexagramNumber })
    );
  } catch {
    // ignore storage errors
  }
}

export async function fetchFortuneStatus(): Promise<FortuneCooldownStatus> {
  const clientPublicIp = await resolveVisitorPublicIp();
  try {
    const res = await fetch('/api/temple/fortune/status', {
      cache: 'no-store',
      headers: clientPublicIp ? { 'X-Client-Public-IP': clientPublicIp } : undefined,
    });
    if (res.ok) {
      const data = (await res.json()) as Partial<FortuneCooldownStatus>;
      const nextAllowedAt =
        typeof data.nextAllowedAt === 'number' ? data.nextAllowedAt : null;
      const remainingMs =
        typeof data.remainingMs === 'number' ? Math.max(0, data.remainingMs) : 0;
      const lastHexagramNumber =
        typeof data.lastHexagramNumber === 'number' ? data.lastHexagramNumber : null;
      if (nextAllowedAt && remainingMs > 0) {
        writeLocalFortuneCooldown(nextAllowedAt, lastHexagramNumber);
      } else {
        try {
          localStorage.removeItem(FORTUNE_COOLDOWN_STORAGE_KEY);
        } catch {
          // ignore
        }
      }
      return {
        canShake: remainingMs === 0,
        nextAllowedAt: remainingMs > 0 ? nextAllowedAt : null,
        remainingMs,
        lastHexagramNumber,
      };
    }
  } catch {
    // fallback to local cooldown record
  }
  return readLocalFortuneCooldown();
}

export async function drawFortuneByIp(excludeNumber?: number): Promise<FortuneDrawResult> {
  const clientPublicIp = await resolveVisitorPublicIp();
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (clientPublicIp) headers['X-Client-Public-IP'] = clientPublicIp;

    const res = await fetch('/api/temple/fortune/draw', {
      method: 'POST',
      headers,
      body: JSON.stringify({ excludeNumber, clientPublicIp }),
    });
    const data = (await res.json()) as Partial<FortuneDrawResult>;
    const nextAllowedAt =
      typeof data.nextAllowedAt === 'number' ? data.nextAllowedAt : null;
    const remainingMs =
      typeof data.remainingMs === 'number' ? Math.max(0, data.remainingMs) : 0;
    const hexagramNumber =
      typeof data.hexagramNumber === 'number'
        ? data.hexagramNumber
        : typeof data.lastHexagramNumber === 'number'
          ? data.lastHexagramNumber
          : null;

    if (nextAllowedAt) {
      writeLocalFortuneCooldown(nextAllowedAt, hexagramNumber);
    }

    if (res.status === 429) {
      return {
        ok: false,
        canShake: false,
        nextAllowedAt,
        remainingMs,
        lastHexagramNumber:
          typeof data.lastHexagramNumber === 'number' ? data.lastHexagramNumber : null,
        hexagramNumber: null,
      };
    }

    if (res.ok && hexagramNumber !== null) {
      return {
        ok: true,
        canShake: false,
        nextAllowedAt,
        remainingMs,
        lastHexagramNumber: hexagramNumber,
        hexagramNumber,
      };
    }
  } catch {
    // Offline fallback respecting local cooldown
  }

  const local = readLocalFortuneCooldown();
  if (!local.canShake) {
    return {
      ok: false,
      canShake: false,
      nextAllowedAt: local.nextAllowedAt,
      remainingMs: local.remainingMs,
      lastHexagramNumber: local.lastHexagramNumber,
      hexagramNumber: null,
    };
  }

  let pool = Array.from({ length: 64 }, (_, i) => i + 1);
  if (typeof excludeNumber === 'number') {
    pool = pool.filter((n) => n !== excludeNumber);
  }
  const picked = pool[Math.floor(Math.random() * pool.length)];
  const nextAllowedAt = Date.now() + FORTUNE_COOLDOWN_MS;
  writeLocalFortuneCooldown(nextAllowedAt, picked);
  return {
    ok: true,
    canShake: false,
    nextAllowedAt,
    remainingMs: FORTUNE_COOLDOWN_MS,
    lastHexagramNumber: picked,
    hexagramNumber: picked,
  };
}

export async function fetchMemberTempleProgress(
  uid: string
): Promise<TempleProgressState | null> {
  const cleanUid = uid.trim();
  if (!cleanUid) return null;
  try {
    const res = await fetch(
      `/api/temple/member-progress?uid=${encodeURIComponent(cleanUid)}`,
      { cache: 'no-store' }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { progress?: TempleProgressState | null };
    return data.progress ?? null;
  } catch {
    return null;
  }
}

export async function saveMemberTempleProgress(
  uid: string,
  progress: TempleProgressState
): Promise<boolean> {
  const cleanUid = uid.trim();
  if (!cleanUid) return false;
  try {
    const res = await fetch('/api/temple/member-progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ uid: cleanUid, progress }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export function saveMemberTempleProgressKeepalive(
  uid: string,
  progress: TempleProgressState
): void {
  const cleanUid = uid.trim();
  if (!cleanUid) return;
  try {
    void fetch('/api/temple/member-progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ uid: cleanUid, progress }),
      keepalive: true,
    });
  } catch {
    // ignore keepalive errors
  }
}
