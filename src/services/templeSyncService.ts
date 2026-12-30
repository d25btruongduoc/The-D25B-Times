import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
} from 'firebase/firestore';
import {
  DEFAULT_HOME_SEAT_ID,
  DEFAULT_TEMPLE_SERVER_ID,
  TEMPLE_SEATS,
  TEMPLE_SERVERS,
  TEMPLE_SERVER_CAPACITY,
  TEMPLE_SERVER_IDS,
} from '../data/templeSeats';
import {
  TEMPLE_RECONCILE_SHIELD_MS,
  type TempleCombatSkillId,
  type TempleProgressState,
} from '../data/templeData';
import type { ChibiHaloTier, DharmaNameTheme } from '../components/TempleChibiCharacter';
import {
  ensureFirebaseReady,
  getFirebaseAuth,
  handleFirestoreError,
  OperationType,
} from '../firebase';

export type TemplePresenceAction =
  | 'sit'
  | 'bow'
  | 'incense'
  | 'lotus'
  | 'ceremony'
  | 'xam'
  | 'tapMo';

export interface TempleOccupant {
  clientId: string;
  maskedIp: string;
  displayName: string;
  isSignedIn: boolean;
  serverId: string;
  seatId: string;
  robe: string;
  hair: string;
  haloTier?: ChibiHaloTier;
  nameTheme?: DharmaNameTheme;
  action?: TemplePresenceAction;
  lastSeenMs?: number;
}

export interface TempleSkillEvent {
  eventId: string;
  casterClientId: string;
  casterName: string;
  serverId: string;
  skill: TempleCombatSkillId;
  targetClientId: string;
  targetName: string;
  sanskritText: string;
  durationMs: number;
  createdAtMs: number;
}

export interface TempleServerPeaceSeal {
  serverId: string;
  casterClientId: string;
  casterName: string;
  durationMs: number;
  activatedAtMs: number;
}

export interface TempleChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  nameTheme: DharmaNameTheme;
  text: string;
  createdAtMs: number;
}

export const TEMPLE_CHAT_MAX_MESSAGES = 12;
export const TEMPLE_CHAT_MAX_LENGTH = 200;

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
const TEMPLE_LAST_SERVER_KEY = 'd25b_temple_preferred_server_v1';
const PUBLIC_IP_CACHE_KEY = 'd25b_detected_public_ip_v1';
const PUBLIC_IP_CACHE_TTL_MS = 15 * 60 * 1000;
export const TEMPLE_PRESENCE_TTL_MS = 55_000;

const VALID_SERVER_SET = new Set(TEMPLE_SERVER_IDS);
const VALID_SEAT_SET = new Set(TEMPLE_SEATS.map((s) => s.id));
const VALID_ROBE_SET = new Set([
  'khachVangLai',
  'soCo',
  'cuSi',
  'hoPhap',
  'truongBan',
  'saDi',
  'daiDuc',
  'thuongToa',
  'hoaThuong',
]);
const VALID_HAIR_SET = new Set(['monk', 'bun', 'bob']);
const VALID_HALO_SET = new Set<ChibiHaloTier>(['none', 'small', 'medium', 'rainbowLarge']);
const VALID_THEME_SET = new Set<DharmaNameTheme>([
  'default',
  'green',
  'navy',
  'brightYellow',
  'rainbow',
]);
const VALID_ACTION_SET = new Set<TemplePresenceAction>([
  'sit',
  'bow',
  'incense',
  'lotus',
  'ceremony',
  'xam',
  'tapMo',
]);

let inFlightPublicIpPromise: Promise<string | null> | null = null;

function sanitizeId(raw: string, fallback = 'dev-guest'): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80);
  return cleaned || fallback;
}

export function sanitizeServerId(serverId?: string): string {
  if (serverId && VALID_SERVER_SET.has(serverId)) return serverId;
  return DEFAULT_TEMPLE_SERVER_ID;
}

function sanitizeSeatId(seatId?: string): string {
  if (seatId && VALID_SEAT_SET.has(seatId)) return seatId;
  return DEFAULT_HOME_SEAT_ID;
}

function sanitizeRobe(robe?: string): string {
  if (robe && VALID_ROBE_SET.has(robe)) return robe;
  return 'khachVangLai';
}

function sanitizeHair(hair?: string): string {
  if (hair && VALID_HAIR_SET.has(hair)) return hair;
  return 'monk';
}

function sanitizeHaloTier(haloTier?: string): ChibiHaloTier {
  if (haloTier && VALID_HALO_SET.has(haloTier as ChibiHaloTier)) {
    return haloTier as ChibiHaloTier;
  }
  return 'none';
}

function sanitizeNameTheme(theme?: string): DharmaNameTheme {
  if (theme && VALID_THEME_SET.has(theme as DharmaNameTheme)) {
    return theme as DharmaNameTheme;
  }
  return 'default';
}

export function sanitizeTempleAction(action?: string): TemplePresenceAction {
  if (action && VALID_ACTION_SET.has(action as TemplePresenceAction)) {
    return action as TemplePresenceAction;
  }
  return 'sit';
}

export function maskIpAddress(ip: string): string {
  const trimmed = ip.trim();
  if (!trimmed) return 'Ẩn danh';
  if (trimmed.includes('.')) {
    const parts = trimmed.split('.');
    if (parts.length === 4) {
      return `${parts[0]}.${parts[1]}.***.${parts[3]}`.slice(0, 48);
    }
  }
  if (trimmed.includes(':')) {
    const parts = trimmed.split(':').filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0]}:****:${parts[parts.length - 1]}`.slice(0, 48);
    }
  }
  return (trimmed.slice(0, 8) + '***').slice(0, 48);
}

function hashStringIndex(input: string, mod: number): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash >>> 0) % Math.max(1, mod);
}

export function countOccupantsByServer(
  occupants: TempleOccupant[],
  excludeClientId?: string
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const sid of TEMPLE_SERVER_IDS) {
    counts[sid] = 0;
  }
  for (const occ of occupants) {
    if (excludeClientId && occ.clientId === excludeClientId) continue;
    const sid = sanitizeServerId(occ.serverId);
    counts[sid] = (counts[sid] || 0) + 1;
  }
  return counts;
}

export function pickAvailableSeatForVisitor(
  clientId: string,
  ipOrKey: string,
  occupants: TempleOccupant[],
  requestedSeatId?: string,
  targetServerId: string = DEFAULT_TEMPLE_SERVER_ID
): string {
  const cleanServerId = sanitizeServerId(targetServerId);
  const sameServerOthers = occupants.filter(
    (occ) => occ.clientId !== clientId && sanitizeServerId(occ.serverId) === cleanServerId
  );

  const occupied = new Set<string>();
  for (const occ of sameServerOthers) {
    if (VALID_SEAT_SET.has(occ.seatId)) {
      occupied.add(occ.seatId);
    }
  }

  if (requestedSeatId && VALID_SEAT_SET.has(requestedSeatId) && !occupied.has(requestedSeatId)) {
    return requestedSeatId;
  }

  const baseIdx = hashStringIndex(ipOrKey || clientId, TEMPLE_SEATS.length);
  const masked = maskIpAddress(ipOrKey);
  const sameMaskedCount = sameServerOthers.filter((occ) => occ.maskedIp === masked).length;
  const startIdx = (baseIdx + sameMaskedCount * 3) % TEMPLE_SEATS.length;

  for (let step = 0; step < TEMPLE_SEATS.length; step += 1) {
    const candidate = TEMPLE_SEATS[(startIdx + step) % TEMPLE_SEATS.length].id;
    if (!occupied.has(candidate)) {
      return candidate;
    }
  }
  return TEMPLE_SEATS[startIdx]?.id || DEFAULT_HOME_SEAT_ID;
}

export function pickAvailableServerAndSeat(params: {
  clientId: string;
  ipOrKey: string;
  occupants: TempleOccupant[];
  preferredServerId?: string;
  requestedSeatId?: string;
}): {
  serverId: string;
  seatId: string;
  overflowedFromServerId: string | null;
} {
  const preferredServer = sanitizeServerId(params.preferredServerId);
  const counts = countOccupantsByServer(params.occupants, params.clientId);

  if ((counts[preferredServer] || 0) < TEMPLE_SERVER_CAPACITY) {
    return {
      serverId: preferredServer,
      seatId: pickAvailableSeatForVisitor(
        params.clientId,
        params.ipOrKey,
        params.occupants,
        params.requestedSeatId,
        preferredServer
      ),
      overflowedFromServerId: null,
    };
  }

  // Preferred server is full (20/20) -> automatically spill over to first open backup server
  for (const candidateServer of TEMPLE_SERVER_IDS) {
    if ((counts[candidateServer] || 0) < TEMPLE_SERVER_CAPACITY) {
      return {
        serverId: candidateServer,
        seatId: pickAvailableSeatForVisitor(
          params.clientId,
          params.ipOrKey,
          params.occupants,
          undefined,
          candidateServer
        ),
        overflowedFromServerId: preferredServer,
      };
    }
  }

  // All 100 cushions full -> pick the least crowded server as last resort
  const leastCrowded = [...TEMPLE_SERVER_IDS].sort(
    (a, b) => (counts[a] || 0) - (counts[b] || 0)
  )[0];
  return {
    serverId: leastCrowded || DEFAULT_TEMPLE_SERVER_ID,
    seatId: pickAvailableSeatForVisitor(
      params.clientId,
      params.ipOrKey,
      params.occupants,
      params.requestedSeatId,
      leastCrowded || DEFAULT_TEMPLE_SERVER_ID
    ),
    overflowedFromServerId: leastCrowded !== preferredServer ? preferredServer : null,
  };
}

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

  const probeProvider = async (provider: {
    url: string;
    pick: (data: Record<string, unknown>) => unknown;
  }): Promise<string> => {
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => ctrl.abort(), 2000);
    try {
      const res = await fetch(provider.url, { signal: ctrl.signal, cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP error');
      const json = (await res.json()) as Record<string, unknown>;
      const candidate =
        typeof provider.pick(json) === 'string' ? String(provider.pick(json)).trim() : '';
      if (!isNonLocalIpString(candidate)) throw new Error('Non-public IP');
      return candidate;
    } finally {
      window.clearTimeout(timer);
    }
  };

  try {
    const ip = await Promise.any(providers.map((p) => probeProvider(p)));
    setCachedPublicIp(ip);
    return ip;
  } catch {
    return null;
  }
}

export async function resolveVisitorPublicIp(): Promise<string | null> {
  const cached = getCachedPublicIp();
  if (cached) return cached;
  if (inFlightPublicIpPromise) return inFlightPublicIpPromise;

  inFlightPublicIpPromise = (async () => {
    try {
      const serverCheck = await fetch('/api/client-ip', { cache: 'no-store' });
      const contentType = serverCheck.headers.get('content-type') || '';
      if (serverCheck.ok && contentType.includes('application/json')) {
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
    if (existing && /^[a-zA-Z0-9_-]{4,80}$/.test(existing.trim())) {
      return existing.trim();
    }
    const generated = sanitizeId(
      `dev-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    );
    sessionStorage.setItem(TEMPLE_SESSION_STORAGE_KEY, generated);
    return generated;
  } catch {
    return sanitizeId(`dev-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
  }
}

export function getSavedTempleServerId(): string {
  try {
    const saved = sessionStorage.getItem(TEMPLE_LAST_SERVER_KEY);
    if (saved && VALID_SERVER_SET.has(saved)) {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_TEMPLE_SERVER_ID;
}

export function saveTempleServerId(serverId: string): void {
  try {
    if (VALID_SERVER_SET.has(serverId)) {
      sessionStorage.setItem(TEMPLE_LAST_SERVER_KEY, serverId);
    }
  } catch {
    // ignore storage errors
  }
}

export function getSavedTempleSeatId(): string | undefined {
  try {
    const saved = sessionStorage.getItem(TEMPLE_LAST_SEAT_KEY);
    if (saved && VALID_SEAT_SET.has(saved)) {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return undefined;
}

export function saveTempleSeatId(seatId: string): void {
  try {
    if (VALID_SEAT_SET.has(seatId)) {
      sessionStorage.setItem(TEMPLE_LAST_SEAT_KEY, seatId);
    }
  } catch {
    // ignore storage errors
  }
}

interface FirestorePresenceDoc {
  clientId?: string;
  maskedIp?: string;
  displayName?: string;
  isSignedIn?: boolean;
  serverId?: string;
  seatId?: string;
  robe?: string;
  hair?: string;
  haloTier?: string;
  nameTheme?: string;
  action?: string;
  visibility?: string;
  lastSeen?: Timestamp | null;
}

function parseActiveFirestoreOccupants(
  docs: Array<{ id: string; data: () => FirestorePresenceDoc }>,
  nowMs: number
): TempleOccupant[] {
  const active: TempleOccupant[] = [];
  for (const snapDoc of docs) {
    const data = snapDoc.data();
    const cid = sanitizeId(data.clientId || snapDoc.id);
    // When serverTimestamp() is pending locally, lastSeen is null for ~100ms — treat as active now
    const lastSeenMs = data.lastSeen?.toMillis ? data.lastSeen.toMillis() : nowMs;
    if (nowMs - lastSeenMs > TEMPLE_PRESENCE_TTL_MS) {
      continue;
    }
    active.push({
      clientId: cid,
      maskedIp: (data.maskedIp || 'Ẩn danh').slice(0, 48),
      displayName: (data.displayName || 'Khách Vãng Lai').slice(0, 42),
      isSignedIn: Boolean(data.isSignedIn),
      serverId: sanitizeServerId(data.serverId),
      seatId: sanitizeSeatId(data.seatId),
      robe: sanitizeRobe(data.robe),
      hair: sanitizeHair(data.hair),
      haloTier: sanitizeHaloTier(data.haloTier),
      nameTheme: sanitizeNameTheme(data.nameTheme),
      action: sanitizeTempleAction(data.action),
      lastSeenMs,
    });
  }
  return active;
}

async function upsertFirestorePresence(params: {
  clientId: string;
  maskedIp: string;
  displayName: string;
  isSignedIn: boolean;
  serverId: string;
  seatId: string;
  robe: string;
  hair: string;
  haloTier: ChibiHaloTier;
  nameTheme: DharmaNameTheme;
  action?: TemplePresenceAction;
}): Promise<void> {
  const { db } = await ensureFirebaseReady();
  const cleanId = sanitizeId(params.clientId);
  const path = `temple_presence/${cleanId}`;
  try {
    await setDoc(doc(db, 'temple_presence', cleanId), {
      clientId: cleanId,
      maskedIp: (params.maskedIp || 'Ẩn danh').slice(0, 48) || 'Ẩn danh',
      displayName: params.displayName.trim().slice(0, 42) || 'Khách Vãng Lai',
      isSignedIn: Boolean(params.isSignedIn),
      serverId: sanitizeServerId(params.serverId),
      seatId: sanitizeSeatId(params.seatId),
      robe: sanitizeRobe(params.robe),
      hair: sanitizeHair(params.hair),
      haloTier: sanitizeHaloTier(params.haloTier),
      nameTheme: sanitizeNameTheme(params.nameTheme),
      action: sanitizeTempleAction(params.action),
      visibility: 'public',
      lastSeen: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function subscribeFirestoreTemplePresence(
  onOccupants: (occupants: TempleOccupant[]) => void,
  onError?: (err: unknown) => void
): Promise<(() => void) | null> {
  try {
    const { db } = await ensureFirebaseReady();
    const path = 'temple_presence';
    const q = query(
      collection(db, path),
      where('visibility', '==', 'public'),
      limit(120)
    );
    return onSnapshot(
      q,
      (snap) => {
        const list = parseActiveFirestoreOccupants(
          snap.docs as Array<{ id: string; data: () => FirestorePresenceDoc }>,
          Date.now()
        );
        onOccupants(list);
      },
      (error) => {
        if (onError) onError(error);
        else handleFirestoreError(error, OperationType.LIST, path);
      }
    );
  } catch {
    return null;
  }
}

export async function joinTemplePresence(params: {
  clientId: string;
  displayName: string;
  isSignedIn: boolean;
  requestedServerId?: string;
  requestedSeatId?: string;
  robe?: string;
  hair?: string;
  haloTier?: ChibiHaloTier;
  nameTheme?: DharmaNameTheme;
  action?: TemplePresenceAction;
}): Promise<{
  ip: string;
  maskedIp: string;
  assignedServerId: string;
  assignedSeatId: string;
  overflowedFromServerId: string | null;
  occupants: TempleOccupant[];
  mode: 'firestore' | 'server' | 'offline';
}> {
  const cleanId = sanitizeId(params.clientId);
  const preferredServerId = sanitizeServerId(params.requestedServerId || getSavedTempleServerId());
  const clientPublicIp = await resolveVisitorPublicIp();
  const displayIp = clientPublicIp || 'Không rõ IP';
  const maskedIp = clientPublicIp ? maskIpAddress(clientPublicIp) : 'Ẩn danh';
  const cleanAction = sanitizeTempleAction(params.action);

  // 1) Primary cross-machine real-time Firestore presence (shared across all servers & machines)
  try {
    const { db } = await ensureFirebaseReady();
    const path = 'temple_presence';
    let activeOccupants: TempleOccupant[] = [];
    try {
      const snap = await getDocs(
        query(collection(db, path), where('visibility', '==', 'public'), limit(120))
      );
      activeOccupants = parseActiveFirestoreOccupants(
        snap.docs as Array<{ id: string; data: () => FirestorePresenceDoc }>,
        Date.now()
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }

    const picked = pickAvailableServerAndSeat({
      clientId: cleanId,
      ipOrKey: clientPublicIp || cleanId,
      occupants: activeOccupants,
      preferredServerId,
      requestedSeatId: params.requestedSeatId,
    });

    const selfOcc: TempleOccupant = {
      clientId: cleanId,
      maskedIp,
      displayName: params.displayName.trim().slice(0, 42) || 'Khách Vãng Lai',
      isSignedIn: Boolean(params.isSignedIn),
      serverId: picked.serverId,
      seatId: picked.seatId,
      robe: sanitizeRobe(params.robe),
      hair: sanitizeHair(params.hair),
      haloTier: sanitizeHaloTier(params.haloTier),
      nameTheme: sanitizeNameTheme(params.nameTheme),
      action: cleanAction,
      lastSeenMs: Date.now(),
    };

    await upsertFirestorePresence({
      clientId: cleanId,
      maskedIp,
      displayName: selfOcc.displayName,
      isSignedIn: selfOcc.isSignedIn,
      serverId: picked.serverId,
      seatId: picked.seatId,
      robe: selfOcc.robe,
      hair: selfOcc.hair,
      haloTier: selfOcc.haloTier || 'none',
      nameTheme: selfOcc.nameTheme || 'default',
      action: cleanAction,
    });

    saveTempleServerId(picked.serverId);
    saveTempleSeatId(picked.seatId);
    const merged = [
      ...activeOccupants.filter((o) => o.clientId !== cleanId),
      selfOcc,
    ];
    return {
      ip: displayIp,
      maskedIp,
      assignedServerId: picked.serverId,
      assignedSeatId: picked.seatId,
      overflowedFromServerId: picked.overflowedFromServerId,
      occupants: merged,
      mode: 'firestore',
    };
  } catch (err) {
    // Only fall back cleanly when Firebase itself is not configured/offline
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('Missing or insufficient permissions') || msg.includes('PERMISSION_DENIED')) {
      throw err;
    }
  }

  // 2) Express server presence fallback (local dev without Firebase configured)
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (clientPublicIp) headers['X-Client-Public-IP'] = clientPublicIp;

    const res = await fetch('/api/temple/presence/join', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        ...params,
        clientId: cleanId,
        requestedServerId: preferredServerId,
        clientPublicIp,
      }),
    });
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      const data = (await res.json()) as {
        ip: string;
        maskedIp: string;
        assignedServerId?: string;
        assignedSeatId: string;
        overflowedFromServerId?: string | null;
        occupants: TempleOccupant[];
      };
      const resolvedServer = sanitizeServerId(data.assignedServerId || preferredServerId);
      saveTempleServerId(resolvedServer);
      saveTempleSeatId(data.assignedSeatId);
      return {
        ...data,
        assignedServerId: resolvedServer,
        overflowedFromServerId: data.overflowedFromServerId ?? null,
        mode: 'server',
      };
    }
  } catch {
    // Fall back to deterministic client-only seat
  }

  const fallbackSeat = sanitizeSeatId(params.requestedSeatId || getSavedTempleSeatId());
  return {
    ip: displayIp,
    maskedIp,
    assignedServerId: preferredServerId,
    assignedSeatId: fallbackSeat,
    overflowedFromServerId: null,
    occupants: [],
    mode: 'offline',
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
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('application/json')) return null;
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
  serverId?: string;
  seatId: string;
  displayName: string;
  isSignedIn: boolean;
  robe?: string;
  hair?: string;
  haloTier?: ChibiHaloTier;
  nameTheme?: DharmaNameTheme;
  action?: TemplePresenceAction;
}): Promise<{
  ok: boolean;
  error?: string;
  assignedServerId?: string;
  assignedSeatId?: string;
  occupants?: TempleOccupant[];
}> {
  const cleanId = sanitizeId(params.clientId);
  const targetServerId = sanitizeServerId(params.serverId || getSavedTempleServerId());
  const targetSeatId = sanitizeSeatId(params.seatId);
  const cleanAction = sanitizeTempleAction(params.action);
  const clientPublicIp = await resolveVisitorPublicIp();
  const maskedIp = clientPublicIp ? maskIpAddress(clientPublicIp) : 'Ẩn danh';

  // 1) Firestore seat move (collision checked strictly inside targetServerId)
  try {
    const { db } = await ensureFirebaseReady();
    const path = 'temple_presence';
    let activeOccupants: TempleOccupant[] = [];
    try {
      const snap = await getDocs(
        query(collection(db, path), where('visibility', '==', 'public'), limit(120))
      );
      activeOccupants = parseActiveFirestoreOccupants(
        snap.docs as Array<{ id: string; data: () => FirestorePresenceDoc }>,
        Date.now()
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }

    const takenByOther = activeOccupants.some(
      (o) =>
        sanitizeServerId(o.serverId) === targetServerId &&
        o.seatId === targetSeatId &&
        o.clientId !== cleanId
    );
    if (takenByOther) {
      return {
        ok: false,
        error: 'Đệm ngồi này đã có người khác ngồi. Vui lòng chọn đệm trống hoặc đổi kênh khác.',
        occupants: activeOccupants,
      };
    }

    const selfOcc: TempleOccupant = {
      clientId: cleanId,
      maskedIp,
      displayName: params.displayName.trim().slice(0, 42) || 'Khách Vãng Lai',
      isSignedIn: Boolean(params.isSignedIn),
      serverId: targetServerId,
      seatId: targetSeatId,
      robe: sanitizeRobe(params.robe),
      hair: sanitizeHair(params.hair),
      haloTier: sanitizeHaloTier(params.haloTier),
      nameTheme: sanitizeNameTheme(params.nameTheme),
      action: cleanAction,
      lastSeenMs: Date.now(),
    };

    await upsertFirestorePresence({
      clientId: cleanId,
      maskedIp,
      displayName: selfOcc.displayName,
      isSignedIn: selfOcc.isSignedIn,
      serverId: targetServerId,
      seatId: targetSeatId,
      robe: selfOcc.robe,
      hair: selfOcc.hair,
      haloTier: selfOcc.haloTier || 'none',
      nameTheme: selfOcc.nameTheme || 'default',
      action: cleanAction,
    });

    saveTempleServerId(targetServerId);
    saveTempleSeatId(targetSeatId);
    return {
      ok: true,
      assignedServerId: targetServerId,
      assignedSeatId: targetSeatId,
      occupants: [...activeOccupants.filter((o) => o.clientId !== cleanId), selfOcc],
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('Missing or insufficient permissions') || msg.includes('PERMISSION_DENIED')) {
      throw err;
    }
  }

  // 2) Express server fallback
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (clientPublicIp) headers['X-Client-Public-IP'] = clientPublicIp;

    const res = await fetch('/api/temple/presence/seat', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        ...params,
        clientId: cleanId,
        serverId: targetServerId,
        seatId: targetSeatId,
        clientPublicIp,
      }),
    });
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      saveTempleServerId(targetServerId);
      saveTempleSeatId(targetSeatId);
      return { ok: true, assignedServerId: targetServerId, assignedSeatId: targetSeatId };
    }
    const payload = (await res.json()) as {
      ok?: boolean;
      error?: string;
      assignedServerId?: string;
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
    saveTempleServerId(payload.assignedServerId || targetServerId);
    if (payload.assignedSeatId) {
      saveTempleSeatId(payload.assignedSeatId);
    }
    return {
      ok: true,
      assignedServerId: payload.assignedServerId || targetServerId,
      assignedSeatId: payload.assignedSeatId,
      occupants: payload.occupants,
    };
  } catch {
    saveTempleServerId(targetServerId);
    saveTempleSeatId(targetSeatId);
    return { ok: true, assignedServerId: targetServerId, assignedSeatId: targetSeatId };
  }
}

export async function switchTempleServer(params: {
  clientId: string;
  targetServerId: string;
  preferredSeatId?: string;
  displayName: string;
  isSignedIn: boolean;
  robe?: string;
  hair?: string;
  haloTier?: ChibiHaloTier;
  nameTheme?: DharmaNameTheme;
  action?: TemplePresenceAction;
}): Promise<{
  ok: boolean;
  error?: string;
  assignedServerId?: string;
  assignedSeatId?: string;
  occupants?: TempleOccupant[];
}> {
  const cleanId = sanitizeId(params.clientId);
  const targetServerId = sanitizeServerId(params.targetServerId);
  const cleanAction = sanitizeTempleAction(params.action);
  const clientPublicIp = await resolveVisitorPublicIp();
  const maskedIp = clientPublicIp ? maskIpAddress(clientPublicIp) : 'Ẩn danh';

  // 1) Firestore live capacity check & move
  try {
    const { db } = await ensureFirebaseReady();
    const path = 'temple_presence';
    let activeOccupants: TempleOccupant[] = [];
    try {
      const snap = await getDocs(
        query(collection(db, path), where('visibility', '==', 'public'), limit(120))
      );
      activeOccupants = parseActiveFirestoreOccupants(
        snap.docs as Array<{ id: string; data: () => FirestorePresenceDoc }>,
        Date.now()
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }

    const counts = countOccupantsByServer(activeOccupants, cleanId);
    if ((counts[targetServerId] || 0) >= TEMPLE_SERVER_CAPACITY) {
      const openAlt = TEMPLE_SERVER_IDS.find(
        (sid) => sid !== targetServerId && (counts[sid] || 0) < TEMPLE_SERVER_CAPACITY
      );
      const altName = TEMPLE_SERVERS.find((s) => s.id === openAlt)?.name;
      return {
        ok: false,
        error: openAlt && altName
          ? `Kênh này đã kín ${TEMPLE_SERVER_CAPACITY}/${TEMPLE_SERVER_CAPACITY} chỗ. Bạn có thể chọn ${altName}.`
          : 'Kênh này đã kín hết chỗ ngồi. Vui lòng chọn kênh khác.',
        occupants: activeOccupants,
      };
    }

    const assignedSeatId = pickAvailableSeatForVisitor(
      cleanId,
      clientPublicIp || cleanId,
      activeOccupants,
      params.preferredSeatId,
      targetServerId
    );

    const selfOcc: TempleOccupant = {
      clientId: cleanId,
      maskedIp,
      displayName: params.displayName.trim().slice(0, 42) || 'Khách Vãng Lai',
      isSignedIn: Boolean(params.isSignedIn),
      serverId: targetServerId,
      seatId: assignedSeatId,
      robe: sanitizeRobe(params.robe),
      hair: sanitizeHair(params.hair),
      haloTier: sanitizeHaloTier(params.haloTier),
      nameTheme: sanitizeNameTheme(params.nameTheme),
      action: cleanAction,
      lastSeenMs: Date.now(),
    };

    await upsertFirestorePresence({
      clientId: cleanId,
      maskedIp,
      displayName: selfOcc.displayName,
      isSignedIn: selfOcc.isSignedIn,
      serverId: targetServerId,
      seatId: assignedSeatId,
      robe: selfOcc.robe,
      hair: selfOcc.hair,
      haloTier: selfOcc.haloTier || 'none',
      nameTheme: selfOcc.nameTheme || 'default',
      action: cleanAction,
    });

    saveTempleServerId(targetServerId);
    saveTempleSeatId(assignedSeatId);
    return {
      ok: true,
      assignedServerId: targetServerId,
      assignedSeatId,
      occupants: [...activeOccupants.filter((o) => o.clientId !== cleanId), selfOcc],
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('Missing or insufficient permissions') || msg.includes('PERMISSION_DENIED')) {
      throw err;
    }
  }

  // 2) Express server fallback
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (clientPublicIp) headers['X-Client-Public-IP'] = clientPublicIp;

    const res = await fetch('/api/temple/presence/server', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        ...params,
        clientId: cleanId,
        targetServerId,
        clientPublicIp,
      }),
    });
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const payload = (await res.json()) as {
        ok?: boolean;
        error?: string;
        assignedServerId?: string;
        assignedSeatId?: string;
        occupants?: TempleOccupant[];
      };
      if (!res.ok) {
        return {
          ok: false,
          error: payload.error || 'Kênh này đã hết chỗ.',
          occupants: payload.occupants,
        };
      }
      const nextServer = sanitizeServerId(payload.assignedServerId || targetServerId);
      const nextSeat = sanitizeSeatId(payload.assignedSeatId || params.preferredSeatId);
      saveTempleServerId(nextServer);
      saveTempleSeatId(nextSeat);
      return {
        ok: true,
        assignedServerId: nextServer,
        assignedSeatId: nextSeat,
        occupants: payload.occupants,
      };
    }
  } catch {
    // offline fallback
  }

  const fallbackSeat = sanitizeSeatId(params.preferredSeatId);
  saveTempleServerId(targetServerId);
  saveTempleSeatId(fallbackSeat);
  return {
    ok: true,
    assignedServerId: targetServerId,
    assignedSeatId: fallbackSeat,
  };
}

export async function publishTempleAction(params: {
  clientId: string;
  serverId: string;
  seatId: string;
  displayName: string;
  isSignedIn: boolean;
  robe?: string;
  hair?: string;
  haloTier?: ChibiHaloTier;
  nameTheme?: DharmaNameTheme;
  action: TemplePresenceAction;
}): Promise<void> {
  const cleanId = sanitizeId(params.clientId);
  const cleanServerId = sanitizeServerId(params.serverId);
  const cleanSeatId = sanitizeSeatId(params.seatId);
  const cleanAction = sanitizeTempleAction(params.action);
  const cachedIp = getCachedPublicIp();
  const maskedIp = cachedIp ? maskIpAddress(cachedIp) : 'Ẩn danh';

  try {
    await upsertFirestorePresence({
      clientId: cleanId,
      maskedIp,
      displayName: params.displayName.trim().slice(0, 42) || 'Khách Vãng Lai',
      isSignedIn: Boolean(params.isSignedIn),
      serverId: cleanServerId,
      seatId: cleanSeatId,
      robe: sanitizeRobe(params.robe),
      hair: sanitizeHair(params.hair),
      haloTier: sanitizeHaloTier(params.haloTier),
      nameTheme: sanitizeNameTheme(params.nameTheme),
      action: cleanAction,
    });
    return;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('Missing or insufficient permissions') || msg.includes('PERMISSION_DENIED')) {
      throw err;
    }
  }

  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (cachedIp) headers['X-Client-Public-IP'] = cachedIp;
    await fetch('/api/temple/presence/action', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        clientId: cleanId,
        serverId: cleanServerId,
        seatId: cleanSeatId,
        displayName: params.displayName,
        isSignedIn: params.isSignedIn,
        robe: sanitizeRobe(params.robe),
        hair: sanitizeHair(params.hair),
        haloTier: sanitizeHaloTier(params.haloTier),
        nameTheme: sanitizeNameTheme(params.nameTheme),
        action: cleanAction,
        clientPublicIp: cachedIp,
      }),
    });
  } catch {
    // non-fatal action broadcast fallback
  }
}

export function leaveTemplePresence(clientId: string): void {
  const cleanId = sanitizeId(clientId);
  void ensureFirebaseReady()
    .then(({ db }) =>
      Promise.all([
        deleteDoc(doc(db, 'temple_presence', cleanId)).catch(() => undefined),
        deleteDoc(doc(db, 'temple_skill_events', cleanId)).catch(() => undefined),
      ])
    )
    .catch(() => {
      // Best-effort presence cleanup on unmount/unload
    });

  try {
    const body = JSON.stringify({ clientId: cleanId });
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

interface FirestoreSkillEventDoc {
  eventId?: string;
  casterClientId?: string;
  casterName?: string;
  serverId?: string;
  skill?: string;
  targetClientId?: string;
  targetName?: string;
  sanskritText?: string;
  durationMs?: number;
  visibility?: string;
  createdAt?: Timestamp | null;
}

interface FirestoreServerSealDoc {
  serverId?: string;
  casterClientId?: string;
  casterName?: string;
  durationMs?: number;
  visibility?: string;
  activatedAt?: Timestamp | null;
}

function sanitizeSkillId(raw?: string): TempleCombatSkillId {
  if (raw === 'splash' || raw === 'chant' || raw === 'reconcile') return raw;
  return 'splash';
}

export async function publishTempleSkillEvent(params: {
  eventId: string;
  casterClientId: string;
  casterName: string;
  serverId: string;
  skill: TempleCombatSkillId;
  targetClientId: string;
  targetName: string;
  sanskritText?: string;
  durationMs: number;
}): Promise<{ mode: 'firestore' | 'server' | 'offline' }> {
  const cleanCasterId = sanitizeId(params.casterClientId);
  const cleanEventId = sanitizeId(params.eventId, `sk-${Date.now()}`);
  const cleanServerId = sanitizeServerId(params.serverId);
  const cleanSkill = sanitizeSkillId(params.skill);
  const cleanCasterName = params.casterName.trim().slice(0, 42) || 'Phật tử D25B';
  const cleanTargetId = sanitizeId(params.targetClientId, 'all');
  const cleanTargetName = params.targetName.trim().slice(0, 42) || 'Chúng sanh';
  const cleanSanskrit = (params.sanskritText || '').trim().slice(0, 160);
  const cleanDurationMs = Math.max(5000, Math.min(35_000, Math.floor(params.durationMs)));

  // 1) Primary Firestore real-time skill + peace seal broadcast
  try {
    const { db } = await ensureFirebaseReady();
    const skillPath = `temple_skill_events/${cleanCasterId}`;
    try {
      await setDoc(doc(db, 'temple_skill_events', cleanCasterId), {
        eventId: cleanEventId,
        casterClientId: cleanCasterId,
        casterName: cleanCasterName,
        serverId: cleanServerId,
        skill: cleanSkill,
        targetClientId: cleanTargetId,
        targetName: cleanTargetName,
        sanskritText: cleanSanskrit,
        durationMs: cleanDurationMs,
        visibility: 'public',
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, skillPath);
    }

    if (cleanSkill === 'reconcile') {
      const sealPath = `temple_server_seals/${cleanServerId}`;
      try {
        await setDoc(doc(db, 'temple_server_seals', cleanServerId), {
          serverId: cleanServerId,
          casterClientId: cleanCasterId,
          casterName: cleanCasterName,
          durationMs: cleanDurationMs,
          visibility: 'public',
          activatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, sealPath);
      }
    }

    return { mode: 'firestore' };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('Missing or insufficient permissions') || msg.includes('PERMISSION_DENIED')) {
      throw err;
    }
  }

  // 2) Express server fallback
  try {
    const res = await fetch('/api/temple/skills/cast', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        eventId: cleanEventId,
        casterClientId: cleanCasterId,
        casterName: cleanCasterName,
        serverId: cleanServerId,
        skill: cleanSkill,
        targetClientId: cleanTargetId,
        targetName: cleanTargetName,
        sanskritText: cleanSanskrit,
        durationMs: cleanDurationMs,
      }),
    });
    if (res.ok) return { mode: 'server' };
  } catch {
    // non-fatal offline fallback
  }

  return { mode: 'offline' };
}

export async function subscribeFirestoreTempleSkills(params: {
  onEvents: (events: TempleSkillEvent[]) => void;
  onSeals: (seals: TempleServerPeaceSeal[]) => void;
  onError?: (err: unknown) => void;
}): Promise<(() => void) | null> {
  try {
    const { db } = await ensureFirebaseReady();
    const eventsQuery = query(
      collection(db, 'temple_skill_events'),
      where('visibility', '==', 'public'),
      limit(60)
    );
    const sealsQuery = query(
      collection(db, 'temple_server_seals'),
      where('visibility', '==', 'public'),
      limit(10)
    );

    const unsubEvents = onSnapshot(
      eventsQuery,
      (snap) => {
        const now = Date.now();
        const parsed: TempleSkillEvent[] = [];
        for (const d of snap.docs) {
          const raw = d.data() as FirestoreSkillEventDoc;
          const createdAtMs = raw.createdAt?.toMillis ? raw.createdAt.toMillis() : now;
          if (now - createdAtMs > 45_000) continue;
          parsed.push({
            eventId: sanitizeId(raw.eventId || d.id),
            casterClientId: sanitizeId(raw.casterClientId || d.id),
            casterName: (raw.casterName || 'Phật tử D25B').slice(0, 42),
            serverId: sanitizeServerId(raw.serverId),
            skill: sanitizeSkillId(raw.skill),
            targetClientId: sanitizeId(raw.targetClientId || 'all', 'all'),
            targetName: (raw.targetName || 'Chúng sanh').slice(0, 42),
            sanskritText: (raw.sanskritText || '').slice(0, 160),
            durationMs:
              typeof raw.durationMs === 'number'
                ? Math.max(5000, Math.min(35_000, Math.floor(raw.durationMs)))
                : 10_000,
            createdAtMs,
          });
        }
        params.onEvents(parsed);
      },
      (error) => {
        if (params.onError) params.onError(error);
        else handleFirestoreError(error, OperationType.LIST, 'temple_skill_events');
      }
    );

    const unsubSeals = onSnapshot(
      sealsQuery,
      (snap) => {
        const now = Date.now();
        const seals: TempleServerPeaceSeal[] = [];
        for (const d of snap.docs) {
          const raw = d.data() as FirestoreServerSealDoc;
          const activatedAtMs = raw.activatedAt?.toMillis ? raw.activatedAt.toMillis() : now;
          const durationMs =
            typeof raw.durationMs === 'number'
              ? Math.max(10_000, Math.min(35_000, Math.floor(raw.durationMs)))
              : 30_000;
          if (now - activatedAtMs >= durationMs + TEMPLE_RECONCILE_SHIELD_MS) continue;
          seals.push({
            serverId: sanitizeServerId(raw.serverId || d.id),
            casterClientId: sanitizeId(raw.casterClientId || 'unknown'),
            casterName: (raw.casterName || 'Phật tử D25B').slice(0, 42),
            durationMs,
            activatedAtMs,
          });
        }
        params.onSeals(seals);
      },
      (error) => {
        if (params.onError) params.onError(error);
        else handleFirestoreError(error, OperationType.LIST, 'temple_server_seals');
      }
    );

    return () => {
      unsubEvents();
      unsubSeals();
    };
  } catch {
    return null;
  }
}

export async function fetchTempleSkillState(): Promise<{
  events: TempleSkillEvent[];
  seals: TempleServerPeaceSeal[];
} | null> {
  try {
    const res = await fetch('/api/temple/skills/state', { cache: 'no-store' });
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('application/json')) return null;
    const data = (await res.json()) as {
      events?: TempleSkillEvent[];
      seals?: TempleServerPeaceSeal[];
    };
    return {
      events: Array.isArray(data.events) ? data.events : [],
      seals: Array.isArray(data.seals) ? data.seals : [],
    };
  } catch {
    return null;
  }
}

function sanitizeChatMessages(rawList: unknown): TempleChatMessage[] {
  if (!Array.isArray(rawList)) return [];
  const valid: TempleChatMessage[] = [];
  for (const item of rawList) {
    if (!item || typeof item !== 'object') continue;
    const r = item as Record<string, unknown>;
    const text = typeof r.text === 'string' ? r.text.trim().slice(0, TEMPLE_CHAT_MAX_LENGTH) : '';
    if (!text) continue;
    valid.push({
      id: sanitizeId(typeof r.id === 'string' ? r.id : `msg-${Date.now()}`),
      senderId: sanitizeId(typeof r.senderId === 'string' ? r.senderId : 'guest'),
      senderName:
        typeof r.senderName === 'string' && r.senderName.trim()
          ? r.senderName.trim().slice(0, 42)
          : 'Khách Vãng Lai',
      nameTheme: sanitizeNameTheme(typeof r.nameTheme === 'string' ? r.nameTheme : 'default'),
      text,
      createdAtMs:
        typeof r.createdAtMs === 'number' && Number.isFinite(r.createdAtMs) && r.createdAtMs > 0
          ? Math.floor(r.createdAtMs)
          : Date.now(),
    });
  }
  return valid.slice(-TEMPLE_CHAT_MAX_MESSAGES);
}

export async function subscribeFirestoreTempleChat(params: {
  serverId: string;
  onMessages: (messages: TempleChatMessage[]) => void;
  onError?: (err: unknown) => void;
}): Promise<(() => void) | null> {
  const cleanServerId = sanitizeServerId(params.serverId);
  try {
    const { db } = await ensureFirebaseReady();
    const path = `temple_server_chats/${cleanServerId}`;
    return onSnapshot(
      doc(db, 'temple_server_chats', cleanServerId),
      (snap) => {
        if (!snap.exists()) {
          params.onMessages([]);
          return;
        }
        const data = snap.data() as { messages?: unknown };
        params.onMessages(sanitizeChatMessages(data.messages));
      },
      (error) => {
        if (params.onError) params.onError(error);
        else handleFirestoreError(error, OperationType.GET, path);
      }
    );
  } catch {
    return null;
  }
}

export async function fetchTempleServerChat(
  serverId: string
): Promise<TempleChatMessage[] | null> {
  const cleanServerId = sanitizeServerId(serverId);
  try {
    const res = await fetch(`/api/temple/chat/${encodeURIComponent(cleanServerId)}`, {
      cache: 'no-store',
    });
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('application/json')) return null;
    const data = (await res.json()) as { messages?: unknown };
    return sanitizeChatMessages(data.messages);
  } catch {
    return null;
  }
}

export async function sendTempleChatMessage(params: {
  serverId: string;
  senderId: string;
  senderName: string;
  nameTheme: DharmaNameTheme;
  text: string;
}): Promise<{ ok: boolean; message?: TempleChatMessage; messages?: TempleChatMessage[]; mode: 'firestore' | 'server' | 'offline' }> {
  const cleanServerId = sanitizeServerId(params.serverId);
  const cleanSenderId = sanitizeId(params.senderId);
  const cleanSenderName = params.senderName.trim().slice(0, 42) || 'Khách Vãng Lai';
  const cleanTheme = sanitizeNameTheme(params.nameTheme);
  const cleanText = params.text.trim().slice(0, TEMPLE_CHAT_MAX_LENGTH);
  if (!cleanText) return { ok: false, mode: 'offline' };

  const newMsg: TempleChatMessage = {
    id: sanitizeId(`msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`),
    senderId: cleanSenderId,
    senderName: cleanSenderName,
    nameTheme: cleanTheme,
    text: cleanText,
    createdAtMs: Math.floor(Date.now()),
  };

  // 1) Primary Firestore atomic rolling window (keeps strictly latest 12 messages per server)
  try {
    const { db } = await ensureFirebaseReady();
    const ref = doc(db, 'temple_server_chats', cleanServerId);
    const path = `temple_server_chats/${cleanServerId}`;
    let savedList: TempleChatMessage[] = [newMsg];
    try {
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        const existing = snap.exists()
          ? sanitizeChatMessages((snap.data() as { messages?: unknown }).messages)
          : [];
        const nextList = [...existing, newMsg].slice(-TEMPLE_CHAT_MAX_MESSAGES);
        savedList = nextList;
        if (snap.exists()) {
          tx.update(ref, {
            messages: nextList,
            updatedAt: serverTimestamp(),
          });
        } else {
          tx.set(ref, {
            serverId: cleanServerId,
            messages: nextList,
            visibility: 'public',
            updatedAt: serverTimestamp(),
          });
        }
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
    return { ok: true, message: newMsg, messages: savedList, mode: 'firestore' };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('Missing or insufficient permissions') || msg.includes('PERMISSION_DENIED')) {
      throw err;
    }
  }

  // 2) Express server fallback
  try {
    const res = await fetch(`/api/temple/chat/${encodeURIComponent(cleanServerId)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newMsg),
    });
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      const data = (await res.json()) as { messages?: unknown };
      return {
        ok: true,
        message: newMsg,
        messages: sanitizeChatMessages(data.messages),
        mode: 'server',
      };
    }
  } catch {
    // offline fallback
  }

  return { ok: true, message: newMsg, mode: 'offline' };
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

function mergePrayerEnvelopes(
  primary: MaiPrayerEnvelope[],
  secondary: MaiPrayerEnvelope[]
): MaiPrayerEnvelope[] {
  const mergedMap = new Map<string, MaiPrayerEnvelope>();
  [...primary, ...secondary].forEach((item) => {
    if (item && item.id && !mergedMap.has(item.id)) {
      mergedMap.set(item.id, item);
    }
  });
  return Array.from(mergedMap.values())
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .slice(0, 24);
}

interface FirestoreMaiPrayerDoc {
  id?: string;
  author?: string;
  wish?: string;
  memberUid?: string;
  branchIndex?: number;
  visibility?: string;
  createdAt?: Timestamp | null;
}

export function subscribeMaiTreePrayers(
  onData: (prayers: MaiPrayerEnvelope[]) => void
): () => void {
  let active = true;
  let unsubscribeInner: (() => void) | null = null;

  void ensureFirebaseReady()
    .then(({ db }) => {
      if (!active) return;
      const path = 'temple_mai_prayers';
      const q = query(collection(db, path), where('visibility', '==', 'public'), limit(24));
      unsubscribeInner = onSnapshot(
        q,
        (snap) => {
          const remote = snap.docs.map((d) => {
            const raw = d.data() as FirestoreMaiPrayerDoc;
            const createdIso = raw.createdAt?.toDate
              ? raw.createdAt.toDate().toISOString()
              : new Date().toISOString();
            return {
              id: raw.id || d.id,
              author: (raw.author || 'Thành viên D25B').slice(0, 42),
              wish: (raw.wish || '').slice(0, 160),
              memberUid: raw.memberUid || '',
              branchIndex:
                typeof raw.branchIndex === 'number'
                  ? Math.max(0, Math.min(15, Math.floor(raw.branchIndex)))
                  : 0,
              createdAt: createdIso,
            };
          });
          const merged = mergePrayerEnvelopes(remote, loadLocalMaiTreePrayers());
          saveLocalMaiTreePrayers(merged);
          onData(merged);
        },
        (error) => {
          handleFirestoreError(error, OperationType.LIST, path);
        }
      );
    })
    .catch(() => {
      // Fall back to existing server/local sync
    });

  return () => {
    active = false;
    unsubscribeInner?.();
  };
}

export async function fetchMaiTreePrayers(): Promise<MaiPrayerEnvelope[]> {
  const local = loadLocalMaiTreePrayers();
  try {
    const { db } = await ensureFirebaseReady();
    const path = 'temple_mai_prayers';
    const snap = await getDocs(
      query(collection(db, path), where('visibility', '==', 'public'), limit(24))
    );
    const remote = snap.docs.map((d) => {
      const raw = d.data() as FirestoreMaiPrayerDoc;
      return {
        id: raw.id || d.id,
        author: (raw.author || 'Thành viên D25B').slice(0, 42),
        wish: (raw.wish || '').slice(0, 160),
        memberUid: raw.memberUid || '',
        branchIndex:
          typeof raw.branchIndex === 'number'
            ? Math.max(0, Math.min(15, Math.floor(raw.branchIndex)))
            : 0,
        createdAt: raw.createdAt?.toDate ? raw.createdAt.toDate().toISOString() : new Date().toISOString(),
      };
    });
    const merged = mergePrayerEnvelopes(remote, local);
    saveLocalMaiTreePrayers(merged);
    return merged;
  } catch {
    // Fall through to Express endpoint
  }

  try {
    const res = await fetch('/api/temple/mai-prayers', { cache: 'no-store' });
    if (!res.ok) return local;
    const data = (await res.json()) as { prayers?: MaiPrayerEnvelope[] };
    const remote = Array.isArray(data.prayers) ? data.prayers : [];
    const merged = mergePrayerEnvelopes(remote, local);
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
  const cleanUid = params.memberUid.trim();
  const cleanWish = params.wish.trim().slice(0, 160);
  if (!cleanUid || cleanWish.length < 4) return null;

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

  const prayerId = sanitizeId(`lixi-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
  let created: MaiPrayerEnvelope = {
    id: prayerId,
    author: params.author.trim().slice(0, 42) || 'Thành viên D25B',
    wish: cleanWish,
    memberUid: cleanUid.slice(0, 128),
    branchIndex,
    createdAt: new Date().toISOString(),
  };

  // 1) Sync directly to Firestore when signed-in & email verified
  try {
    const { db, auth } = await ensureFirebaseReady();
    if (auth.currentUser?.uid === cleanUid && auth.currentUser?.emailVerified) {
      const path = `temple_mai_prayers/${prayerId}`;
      try {
        await setDoc(doc(db, 'temple_mai_prayers', prayerId), {
          id: prayerId,
          author: created.author,
          wish: created.wish,
          memberUid: cleanUid,
          branchIndex,
          visibility: 'public',
          createdAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('Missing or insufficient permissions') || msg.includes('PERMISSION_DENIED')) {
      throw err;
    }
  }

  // 2) Also mirror to Express endpoint if available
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
        saveLocalMaiTreePrayers(mergePrayerEnvelopes(data.prayers, [created]));
        return created;
      }
    }
  } catch {
    // Fallback cleanly to local/Firestore sync
  }

  const next = mergePrayerEnvelopes([created], existingLocal);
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
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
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
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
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

function clampMetric(val: unknown): number {
  const n = Number(val);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(1_000_000, Math.floor(n));
}

export async function fetchMemberTempleProgress(
  uid: string
): Promise<TempleProgressState | null> {
  const cleanUid = uid.trim();
  if (!cleanUid) return null;

  let firestoreProgress: TempleProgressState | null = null;
  try {
    const { db, auth } = await ensureFirebaseReady();
    if (auth.currentUser?.uid === cleanUid && auth.currentUser?.emailVerified) {
      const path = `temple_member_progress/${cleanUid}`;
      try {
        const snap = await getDoc(doc(db, 'temple_member_progress', cleanUid));
        if (snap.exists()) {
          const d = snap.data() as Record<string, unknown>;
          firestoreProgress = {
            bows: clampMetric(d.bows),
            incense: clampMetric(d.incense),
            lotuses: clampMetric(d.lotuses),
            grandCeremonies: clampMetric(d.grandCeremonies),
            lanterns: clampMetric(d.lanterns),
            donations: clampMetric(d.donations),
            meritPoints: clampMetric(d.meritPoints),
            dharmaName: typeof d.dharmaName === 'string' ? d.dharmaName.slice(0, 28) : '',
            recentWishes: [],
          };
        }
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        if (!msg.includes('offline') && !msg.includes('unavailable')) {
          handleFirestoreError(error, OperationType.GET, path);
        }
      }
    }
  } catch {
    // Fall back to server endpoint
  }

  let serverProgress: TempleProgressState | null = null;
  try {
    const res = await fetch(
      `/api/temple/member-progress?uid=${encodeURIComponent(cleanUid)}`,
      { cache: 'no-store' }
    );
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      const data = (await res.json()) as { progress?: TempleProgressState | null };
      serverProgress = data.progress ?? null;
    }
  } catch {
    // ignore fetch error
  }

  if (firestoreProgress && serverProgress) {
    return {
      bows: Math.max(firestoreProgress.bows, serverProgress.bows),
      incense: Math.max(firestoreProgress.incense, serverProgress.incense),
      lotuses: Math.max(firestoreProgress.lotuses, serverProgress.lotuses),
      grandCeremonies: Math.max(
        firestoreProgress.grandCeremonies,
        serverProgress.grandCeremonies
      ),
      lanterns: Math.max(firestoreProgress.lanterns, serverProgress.lanterns),
      donations: Math.max(firestoreProgress.donations, serverProgress.donations),
      meritPoints: Math.max(firestoreProgress.meritPoints, serverProgress.meritPoints),
      dharmaName: firestoreProgress.dharmaName || serverProgress.dharmaName,
      recentWishes: serverProgress.recentWishes || [],
    };
  }
  return firestoreProgress ?? serverProgress;
}

export async function saveMemberTempleProgress(
  uid: string,
  progress: TempleProgressState
): Promise<boolean> {
  const cleanUid = uid.trim();
  if (!cleanUid) return false;

  let savedToFirestore = false;
  try {
    const { db } = await ensureFirebaseReady();
    const auth = getFirebaseAuth();
    if (auth.currentUser?.uid === cleanUid && auth.currentUser?.emailVerified) {
      const path = `temple_member_progress/${cleanUid}`;
      try {
        await setDoc(doc(db, 'temple_member_progress', cleanUid), {
          uid: cleanUid,
          bows: clampMetric(progress.bows),
          incense: clampMetric(progress.incense),
          lotuses: clampMetric(progress.lotuses),
          grandCeremonies: clampMetric(progress.grandCeremonies),
          lanterns: clampMetric(progress.lanterns),
          donations: clampMetric(progress.donations),
          meritPoints: clampMetric(progress.meritPoints),
          dharmaName: (progress.dharmaName || '').slice(0, 28),
          updatedAt: serverTimestamp(),
        });
        savedToFirestore = true;
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    }
  } catch {
    // ignore if Firebase is unconfigured
  }

  try {
    const res = await fetch('/api/temple/member-progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ uid: cleanUid, progress }),
    });
    return res.ok || savedToFirestore;
  } catch {
    return savedToFirestore;
  }
}

export function saveMemberTempleProgressKeepalive(
  uid: string,
  progress: TempleProgressState
): void {
  const cleanUid = uid.trim();
  if (!cleanUid) return;

  // Fire best-effort Firestore save as well as keepalive POST
  void saveMemberTempleProgress(cleanUid, progress).catch(() => undefined);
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
