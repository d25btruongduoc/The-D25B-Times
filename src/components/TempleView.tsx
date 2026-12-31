import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Award,
  BookOpen,
  Check,
  ChevronDown,
  Coins,
  Copy,
  Crosshair,
  Droplets,
  Flame,
  Flower,
  Lock,
  LogIn,
  Music,
  ScrollText,
  ShieldBan,
  ShieldCheck,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { IChingHexagram } from '../data/ichingData';
import {
  ALTAR_GLOWS,
  AMBIENT_COMPANIONS,
  DEFAULT_HOME_SEAT_ID,
  DEFAULT_TEMPLE_SERVER_ID,
  getNextTempleRank,
  getRankAuraTheme,
  getRankByRobe,
  getRawMeritRank,
  getTempleRank,
  loadTempleState,
  MERIT_BANK_INFO,
  saveTempleState,
  TEMPLE_ASSETS,
  TEMPLE_CHANT_PENALTY,
  TEMPLE_CHANTS,
  TEMPLE_COMBAT_SKILLS,
  TEMPLE_POINTS,
  TEMPLE_RANKS,
  TEMPLE_RECONCILE_SHIELD_MS,
  TEMPLE_RECONCILE_SHIELD_VALUE,
  TEMPLE_SANSKRIT_CHANTS,
  TEMPLE_SEATS,
  TEMPLE_SERVERS,
  TEMPLE_SERVER_CAPACITY,
  TEMPLE_SPLASH_PENALTY,
  TEMPLE_STAGE_HEIGHT,
  TEMPLE_STAGE_WIDTH,
  type RankAuraTheme,
  type TempleCombatSkillId,
  type TempleProgressState,
  type TempleRankDefinition,
  type TempleSeat,
  type TempleServerInfo,
  type TempleWishRecord,
  WISH_PRESETS,
} from '../data/templeData';
import {
  BrownFloorCushion2D,
  ChibiHairStyle,
  ChibiHaloTier,
  ChibiPose,
  ChibiRobeVariant,
  DharmaNameplate,
  DharmaNameTheme,
  TempleChibiCharacter,
} from './TempleChibiCharacter';
import { getSavedIChingHexagram, TetFortuneModal } from './TetFortuneBox';
import {
  changeTempleSeat,
  countOccupantsByServer,
  fetchMemberTempleProgress,
  fetchTempleSkillState,
  getCachedPublicIp,
  getOrCreateTempleClientId,
  getSavedTempleSeatId,
  getSavedTempleServerId,
  joinTemplePresence,
  leaveTemplePresence,
  packagePrayerToMaiTree,
  pickAvailableSeatForVisitor,
  pickAvailableServerAndSeat,
  publishTempleAction,
  publishTempleSkillEvent,
  sanitizeTempleAction,
  saveMemberTempleProgress,
  saveMemberTempleProgressKeepalive,
  subscribeFirestoreTemplePresence,
  subscribeFirestoreTempleSkills,
  switchTempleServer,
  TEMPLE_PRESENCE_TTL_MS,
  type TempleOccupant,
  type TemplePresenceAction,
  type TempleServerPeaceSeal,
  type TempleSkillEvent,
} from '../services/templeSyncService';
import { playTempleSkillSfx } from '../utils/templeSkillAudio';
import { TempleChatBox } from './TempleChatBox';

const SPECIAL_MERIT_GRANT_EMAIL = 'nmhuy.pharma@gmail.com';
const SPECIAL_MERIT_GRANT_TARGET = 10_000;
const SPECIAL_MERIT_GRANT_FLAG = 'd25b_temple_grant_nmhuy_10000_v1';

interface TempleViewProps {
  memberName?: string | null;
  memberUid?: string | null;
  memberEmail?: string | null;
  memberEmailVerified?: boolean;
  isSignedIn?: boolean;
  onOpenMemberModal?: () => void;
}

type SfxKey = keyof typeof TEMPLE_ASSETS.sfx;

interface FloatingLantern {
  id: string;
  x: number;
  y: number;
  wish: string;
  author: string;
}

interface FlyingLotus {
  id: string;
  x: number;
  y: number;
  delayMs: number;
}

interface FallingPetal {
  id: string;
  leftPct: number;
  delayMs: number;
  dx: number;
  sizePx: number;
}

interface SmokePuff {
  id: string;
  dx: number;
  sizePx: number;
  delayMs: number;
}

interface DevoteeVisualState {
  x: number;
  y: number;
  pose: ChibiPose;
  facing: 'up' | 'down';
  walkStep: number;
  xamStep: number;
  aura: boolean;
  onCenserMat: boolean;
  pourDir?: 'left' | 'right';
  label?: string;
}

interface SkillTargetCandidate {
  clientId: string;
  name: string;
  x: number;
  y: number;
  isCompanion: boolean;
}

function getPerspectiveScale(y: number): number {
  const ratio = Math.max(0.4, (y - 592) / (870 - 592));
  return Math.pow(ratio, 0.52);
}

function getSeatById(seatId: string): TempleSeat {
  return (
    TEMPLE_SEATS.find((s) => s.id === seatId) ||
    TEMPLE_SEATS.find((s) => s.id === DEFAULT_HOME_SEAT_ID) ||
    TEMPLE_SEATS[0]
  );
}

function getServerById(serverId: string): TempleServerInfo {
  return (
    TEMPLE_SERVERS.find((s) => s.id === serverId) ||
    TEMPLE_SERVERS.find((s) => s.id === DEFAULT_TEMPLE_SERVER_ID) ||
    TEMPLE_SERVERS[0]
  );
}

const VALID_ROBES = new Set<string>([
  'khachVangLai',
  'soCo',
  'cuSi',
  'hoPhap',
  'truongBan',
  'saDi',
  'daiDuc',
  'thuongToa',
  'hoaThuong',
  'playerGrey',
  'lamBlue',
  'ochre',
  'slateBlue',
]);

function isValidRobe(val: string): val is ChibiRobeVariant {
  return VALID_ROBES.has(val);
}

function isValidHair(val: string): val is ChibiHairStyle {
  return val === 'monk' || val === 'bun' || val === 'bob';
}

function isValidHaloTier(val?: string): val is ChibiHaloTier {
  return val === 'none' || val === 'small' || val === 'medium' || val === 'rainbowLarge';
}

function isValidNameTheme(val?: string): val is DharmaNameTheme {
  return (
    val === 'default' ||
    val === 'green' ||
    val === 'navy' ||
    val === 'brightYellow' ||
    val === 'rainbow'
  );
}

function formatWishTime(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return 'Hôm nay';
    return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return 'Hôm nay';
  }
}

const LAST_MEMBER_UID_KEY = 'd25b_temple_last_uid_v1';

function mergeTempleProgress(
  remote: TempleProgressState,
  local: TempleProgressState,
  sameUser: boolean
): TempleProgressState {
  if (!sameUser) return remote;
  const wishMap = new Map<string, TempleWishRecord>();
  [...remote.recentWishes, ...local.recentWishes].forEach((item) => {
    if (item && item.id && !wishMap.has(item.id)) {
      wishMap.set(item.id, item);
    }
  });
  const mergedWishes = Array.from(wishMap.values())
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .slice(0, 15);

  return {
    bows: Math.max(remote.bows, local.bows),
    incense: Math.max(remote.incense, local.incense),
    lotuses: Math.max(remote.lotuses, local.lotuses),
    grandCeremonies: Math.max(remote.grandCeremonies, local.grandCeremonies),
    lanterns: Math.max(remote.lanterns, local.lanterns),
    donations: Math.max(remote.donations, local.donations),
    meritPoints: Math.max(remote.meritPoints, local.meritPoints),
    dharmaName: remote.dharmaName.trim() || local.dharmaName.trim(),
    recentWishes: mergedWishes.length > 0 ? mergedWishes : remote.recentWishes,
  };
}

function RankUpLightAura({ theme }: { theme: RankAuraTheme }) {
  const orbBg = theme.isRainbow
    ? 'radial-gradient(circle, rgba(255,255,255,0.92) 0%, rgba(253,224,71,0.72) 24%, rgba(244,114,182,0.58) 46%, rgba(56,189,248,0.45) 64%, transparent 76%)'
    : `radial-gradient(circle, #FFFFFFE6 0%, ${theme.primary}B8 32%, ${theme.secondary}66 56%, transparent 76%)`;

  const beamBg = theme.isRainbow
    ? 'linear-gradient(to top, rgba(253,224,71,0.68), rgba(244,114,182,0.42), rgba(56,189,248,0.28), transparent)'
    : `linear-gradient(to top, ${theme.primary}B3, ${theme.secondary}4D, transparent)`;

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible">
      <div
        style={{
          left: '50%',
          bottom: '6%',
          width: '132%',
          height: '185%',
          background: beamBg,
          filter: 'blur(7px)',
        }}
        className="absolute rounded-full temple-rankup-beam"
      />
      <div
        style={{
          left: '50%',
          top: '54%',
          width: '175%',
          height: '155%',
          background: orbBg,
          filter: 'blur(5px)',
        }}
        className="absolute rounded-full temple-rankup-aura"
      />
      <div
        style={{
          left: '50%',
          top: '56%',
          width: '136%',
          height: '118%',
          border: `2.5px solid ${theme.ring}`,
          boxShadow: `0 0 16px ${theme.primary}`,
        }}
        className="absolute rounded-full temple-rankup-ring"
      />
    </div>
  );
}

export function TempleView({
  memberName,
  memberUid,
  memberEmail,
  memberEmailVerified = false,
  isSignedIn = false,
  onOpenMemberModal,
}: TempleViewProps) {
  const clientId = useMemo(() => getOrCreateTempleClientId(), []);
  const initialServerId = useMemo(() => getSavedTempleServerId(), []);
  const initialSeat = useMemo(
    () => getSeatById(getSavedTempleSeatId() || DEFAULT_HOME_SEAT_ID),
    []
  );

  const [progress, setProgress] = useState<TempleProgressState>(() => loadTempleState());
  const [sfxEnabled, setSfxEnabled] = useState(true);
  const [activeTrackId, setActiveTrackId] = useState<'none' | 'music1' | 'music2'>('none');
  const [isBusy, setIsBusy] = useState(false);

  const [currentServerId, setCurrentServerId] = useState<string>(initialServerId);
  const [currentSeatId, setCurrentSeatId] = useState<string>(initialSeat.id);
  const [isSwitchingServer, setIsSwitchingServer] = useState(false);
  const [isServerMenuOpen, setIsServerMenuOpen] = useState(false);
  const serverMenuRef = useRef<HTMLDivElement | null>(null);
  const [clientIp, setClientIp] = useState<string>(() => getCachedPublicIp() || 'Đang dò IP...');
  const [occupants, setOccupants] = useState<TempleOccupant[]>([]);
  const [syncTransportMode, setSyncTransportMode] = useState<
    'pending' | 'firestore' | 'server' | 'offline'
  >('pending');

  const [pendingCombatSkill, setPendingCombatSkill] = useState<TempleCombatSkillId | null>(null);
  const [wetUntilByTarget, setWetUntilByTarget] = useState<Record<string, number>>({});
  const [splashBurstByTarget, setSplashBurstByTarget] = useState<Record<string, number>>({});
  const [stunUntilByTarget, setStunUntilByTarget] = useState<Record<string, number>>({});
  const [chantBubbleByCaster, setChantBubbleByCaster] = useState<
    Record<string, { text: string; key: string }>
  >({});
  const [chantPulseByTarget, setChantPulseByTarget] = useState<Record<string, number>>({});
  const [reconcileWaveActive, setReconcileWaveActive] = useState<{
    casterName: string;
    key: string;
  } | null>(null);
  const [serverPeaceSeals, setServerPeaceSeals] = useState<TempleServerPeaceSeal[]>([]);
  const [consumedShieldKeys, setConsumedShieldKeys] = useState<string[]>([]);
  const [shieldBlockBurstByTarget, setShieldBlockBurstByTarget] = useState<
    Record<string, { blocked: number; until: number }>
  >({});
  const [skillClockNow, setSkillClockNow] = useState<number>(() => Date.now());

  const [devotee, setDevotee] = useState<DevoteeVisualState>({
    x: initialSeat.x,
    y: initialSeat.y,
    pose: 'sit',
    facing: 'up',
    walkStep: 0,
    xamStep: 0,
    aura: false,
    onCenserMat: false,
  });
  const [remoteVisuals, setRemoteVisuals] = useState<Record<string, DevoteeVisualState>>({});
  const [localRankUpFx, setLocalRankUpFx] = useState<{ theme: RankAuraTheme; label: string } | null>(
    null
  );
  const [remoteRankUpFx, setRemoteRankUpFx] = useState<
    Record<string, { theme: RankAuraTheme; label: string }>
  >({});
  const [remoteMorphHold, setRemoteMorphHold] = useState<
    Record<
      string,
      { robe: ChibiRobeVariant; haloTier: ChibiHaloTier; nameTheme: DharmaNameTheme }
    >
  >({});

  const [companionsBowing, setCompanionsBowing] = useState(false);
  const [remoteCeremonyActive, setRemoteCeremonyActive] = useState(false);
  const [ceremonyAutoBowPose, setCeremonyAutoBowPose] = useState<ChibiPose>('sit');
  const [haloActive, setHaloActive] = useState(false);
  const [raysActive, setRaysActive] = useState(false);
  const [pillarActive, setPillarActive] = useState(false);
  const [toastText, setToastText] = useState<string | null>(null);
  const [chantText, setChantText] = useState<string | null>(null);

  const [isFortuneOpen, setIsFortuneOpen] = useState(false);
  const [isMeritBoxOpen, setIsMeritBoxOpen] = useState(false);
  const [isRanksModalOpen, setIsRanksModalOpen] = useState(false);
  const [copiedStk, setCopiedStk] = useState(false);
  const [latestHexagram, setLatestHexagram] = useState<IChingHexagram | null>(() =>
    getSavedIChingHexagram()
  );

  const [lanterns, setLanterns] = useState<FloatingLantern[]>([]);
  const [flyingLotuses, setFlyingLotuses] = useState<FlyingLotus[]>([]);
  const [petals, setPetals] = useState<FallingPetal[]>([]);
  const [smokePuffs, setSmokePuffs] = useState<SmokePuff[]>([]);

  const [prayerAuthor, setPrayerAuthor] = useState(() => memberName?.trim() || 'Phật tử D25B');
  const [prayerText, setPrayerText] = useState('');
  const [prayerError, setPrayerError] = useState<string | null>(null);

  const musicAudioRef = useRef<HTMLAudioElement | null>(null);
  const devoteePosRef = useRef<{ x: number; y: number }>({
    x: initialSeat.x,
    y: initialSeat.y,
  });
  const remoteVisualPosRef = useRef<Record<string, { x: number; y: number }>>({});
  const remoteCeremonyTokensRef = useRef<Map<string, number>>(new Map());
  const remotePrevStateRef = useRef<
    Record<
      string,
      {
        seatId: string;
        action: TemplePresenceAction;
        robe: string;
        haloTier: ChibiHaloTier;
        nameTheme: DharmaNameTheme;
        token: number;
        rankToken: number;
      }
    >
  >({});
  const currentServerIdRef = useRef<string>(initialServerId);
  const currentSeatIdRef = useRef<string>(initialSeat.id);
  const currentActionRef = useRef<TemplePresenceAction>('sit');
  const isBusyRef = useRef<boolean>(false);
  const mountedRef = useRef(true);
  const timeoutsRef = useRef<number[]>([]);
  const intervalsRef = useRef<number[]>([]);
  const syncedUidRef = useRef<string | null>(null);
  const isHydratingRemoteRef = useRef<boolean>(false);
  const dirtySyncUidRef = useRef<string | null>(null);
  const progressRef = useRef<TempleProgressState>(progress);
  const processedSkillEventsRef = useRef<Set<string>>(new Set());
  const optimisticSealRef = useRef<TempleServerPeaceSeal | null>(null);
  const consumedShieldKeysRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    progressRef.current = progress;
  }, [progress]);

  useEffect(() => {
    currentServerIdRef.current = currentServerId;
  }, [currentServerId]);

  useEffect(() => {
    currentSeatIdRef.current = currentSeatId;
  }, [currentSeatId]);

  useEffect(() => {
    isBusyRef.current = isBusy;
  }, [isBusy]);

  const registerTimeout = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timeoutsRef.current.push(id);
    return id;
  }, []);

  const sleep = useCallback(
    (ms: number) =>
      new Promise<void>((resolve) => {
        registerTimeout(resolve, ms);
      }),
    [registerTimeout]
  );

  useEffect(() => {
    if (memberName?.trim() && (prayerAuthor === 'Phật tử D25B' || !prayerAuthor.trim())) {
      setPrayerAuthor(memberName.trim());
    }
  }, [memberName, prayerAuthor]);

  // Hydrate and auto-sync temple progress for signed-in D25B members
  useEffect(() => {
    if (!isSignedIn || !memberUid) {
      syncedUidRef.current = null;
      return;
    }
    const cleanUid = memberUid.trim();
    if (!cleanUid || syncedUidRef.current === cleanUid) return;

    let active = true;
    isHydratingRemoteRef.current = true;
    void fetchMemberTempleProgress(cleanUid).then((remote) => {
      if (!active || !mountedRef.current) return;
      let prevUid: string | null = null;
      try {
        prevUid = localStorage.getItem(LAST_MEMBER_UID_KEY);
        localStorage.setItem(LAST_MEMBER_UID_KEY, cleanUid);
      } catch {
        // ignore storage errors
      }

      const currentLocal = progressRef.current;
      let resolvedPoints = currentLocal.meritPoints;
      let nextState: TempleProgressState = currentLocal;
      let shouldPersistRemote = false;

      if (remote) {
        const sameUser = !prevUid || prevUid === cleanUid;
        const merged = mergeTempleProgress(remote, currentLocal, sameUser);
        resolvedPoints = merged.meritPoints;
        nextState = merged;
        shouldPersistRemote = sameUser && JSON.stringify(merged) !== JSON.stringify(remote);
      } else {
        shouldPersistRemote = true;
      }

      // One-time merit grant requested by app admin for verified nmhuy.pharma@gmail.com
      const normalizedEmail = (memberEmail || '').trim().toLowerCase();
      if (normalizedEmail === SPECIAL_MERIT_GRANT_EMAIL && memberEmailVerified) {
        let alreadyGranted = false;
        try {
          alreadyGranted = localStorage.getItem(SPECIAL_MERIT_GRANT_FLAG) === '1';
        } catch {
          alreadyGranted = false;
        }
        if (!alreadyGranted) {
          if (nextState.meritPoints < SPECIAL_MERIT_GRANT_TARGET) {
            nextState = {
              ...nextState,
              meritPoints: SPECIAL_MERIT_GRANT_TARGET,
            };
            resolvedPoints = SPECIAL_MERIT_GRANT_TARGET;
            shouldPersistRemote = true;
          }
          try {
            localStorage.setItem(SPECIAL_MERIT_GRANT_FLAG, '1');
          } catch {
            // ignore storage errors
          }
        }
      }

      if (remote || resolvedPoints !== currentLocal.meritPoints) {
        setProgress(nextState);
        saveTempleState(nextState);
      }
      if (shouldPersistRemote) {
        void saveMemberTempleProgress(cleanUid, nextState);
      }

      const hydratedRank = getTempleRank(resolvedPoints, true);
      prevRankRef.current = hydratedRank;
      setDisplayedRank(hydratedRank);
      syncedUidRef.current = cleanUid;
      isHydratingRemoteRef.current = false;
    });

    return () => {
      active = false;
    };
  }, [isSignedIn, memberUid, memberEmail, memberEmailVerified]);

  useEffect(() => {
    saveTempleState(progress);
    if (!isSignedIn || !memberUid) return;
    const cleanUid = memberUid.trim();
    if (!cleanUid || isHydratingRemoteRef.current || syncedUidRef.current !== cleanUid) {
      return;
    }
    dirtySyncUidRef.current = cleanUid;
    const timer = window.setTimeout(() => {
      dirtySyncUidRef.current = null;
      void saveMemberTempleProgress(cleanUid, progress);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [progress, isSignedIn, memberUid]);

  useEffect(() => {
    const flushDirty = () => {
      const uid = dirtySyncUidRef.current;
      if (uid) {
        dirtySyncUidRef.current = null;
        saveMemberTempleProgressKeepalive(uid, progressRef.current);
      }
    };
    window.addEventListener('beforeunload', flushDirty);
    return () => {
      window.removeEventListener('beforeunload', flushDirty);
      flushDirty();
    };
  }, []);

  const currentRank = useMemo(
    () => getTempleRank(progress.meritPoints, isSignedIn),
    [progress.meritPoints, isSignedIn]
  );

  const [displayedRank, setDisplayedRank] = useState<TempleRankDefinition>(currentRank);
  const prevRankRef = useRef<TempleRankDefinition>(currentRank);
  const rankFxTimersRef = useRef<number[]>([]);

  const canGrandCeremony = currentRank.level >= 6;

  const rawMeritRank = useMemo(
    () => getRawMeritRank(progress.meritPoints),
    [progress.meritPoints]
  );

  const nextRank = useMemo(
    () => getNextTempleRank(progress.meritPoints, isSignedIn),
    [progress.meritPoints, isSignedIn]
  );

  const loginGateBlocked = !isSignedIn && rawMeritRank.requiresLogin;

  const effectiveDharmaName = useMemo(() => {
    const custom = progress.dharmaName.trim();
    if (custom) return custom.slice(0, 28);
    if (memberName?.trim()) return memberName.trim().slice(0, 28);
    if (prayerAuthor.trim() && prayerAuthor.trim() !== 'Phật tử D25B') {
      return prayerAuthor.trim().slice(0, 28);
    }
    return currentRank.label;
  }, [progress.dharmaName, memberName, prayerAuthor, currentRank.label]);

  const presenceMetaRef = useRef({
    displayName: effectiveDharmaName,
    isSignedIn,
    robe: currentRank.robe,
    haloTier: currentRank.haloTier,
    nameTheme: currentRank.nameTheme,
  });
  presenceMetaRef.current = {
    displayName: effectiveDharmaName,
    isSignedIn,
    robe: currentRank.robe,
    haloTier: currentRank.haloTier,
    nameTheme: currentRank.nameTheme,
  };
  const triggerPresenceSyncRef = useRef<(() => void) | null>(null);

  const broadcastAction = useCallback(
    (nextAction: TemplePresenceAction) => {
      currentActionRef.current = nextAction;
      const meta = presenceMetaRef.current;
      void publishTempleAction({
        clientId,
        serverId: currentServerIdRef.current,
        seatId: currentSeatIdRef.current,
        displayName: meta.displayName,
        isSignedIn: meta.isSignedIn,
        robe: meta.robe,
        hair: 'monk',
        haloTier: meta.haloTier,
        nameTheme: meta.nameTheme,
        action: nextAction,
      }).catch(() => {
        // Non-fatal action sync
      });
    },
    [clientId]
  );

  // Automatic machine IP detection, real-time cross-machine Firestore onSnapshot presence & adaptive heartbeat
  useEffect(() => {
    let active = true;
    let firstJoin = true;
    let unsubscribeFirestore: (() => void) | null = null;
    let heartbeatTimer: number | null = null;
    let resolvingCollision = false;

    const applyAssignedLocation = (serverId: string, seatId: string) => {
      if (serverId && serverId !== currentServerIdRef.current) {
        setCurrentServerId(serverId);
        currentServerIdRef.current = serverId;
      }
      if (!seatId || seatId === currentSeatIdRef.current) return;
      setCurrentSeatId(seatId);
      currentSeatIdRef.current = seatId;
      if (!isBusyRef.current) {
        const seat = getSeatById(seatId);
        devoteePosRef.current = { x: seat.x, y: seat.y };
        setDevotee((prev) => ({
          ...prev,
          x: seat.x,
          y: seat.y,
          pose: 'sit',
          facing: 'up',
          onCenserMat: false,
        }));
      }
    };

    const syncPresence = async (): Promise<'firestore' | 'server' | 'offline'> => {
      const meta = presenceMetaRef.current;
      const wasFirstJoin = firstJoin;
      const res = await joinTemplePresence({
        clientId,
        displayName: meta.displayName,
        isSignedIn: meta.isSignedIn,
        requestedServerId: currentServerIdRef.current,
        requestedSeatId: wasFirstJoin ? getSavedTempleSeatId() : currentSeatIdRef.current,
        robe: meta.robe,
        hair: 'monk',
        haloTier: meta.haloTier,
        nameTheme: meta.nameTheme,
        action: currentActionRef.current,
      });
      if (!active || !mountedRef.current) return res.mode;

      setClientIp(res.ip);
      setOccupants((prev) => {
        if (res.mode === 'firestore' && prev.length > res.occupants.length) {
          return prev;
        }
        return res.occupants;
      });
      applyAssignedLocation(res.assignedServerId, res.assignedSeatId);
      if (wasFirstJoin && res.overflowedFromServerId) {
        const fromInfo = getServerById(res.overflowedFromServerId);
        const toInfo = getServerById(res.assignedServerId);
        showToast(
          `🪷 ${fromInfo.name} đã kín ${TEMPLE_SERVER_CAPACITY}/${TEMPLE_SERVER_CAPACITY} chỗ — đã tự động chuyển bạn sang ${toInfo.name}.`,
          4600
        );
      }
      firstJoin = false;
      return res.mode;
    };

    triggerPresenceSyncRef.current = () => {
      void syncPresence();
    };

    void (async () => {
      const mode = await syncPresence();
      if (!active || !mountedRef.current) return;
      setSyncTransportMode(mode);

      if (mode === 'firestore') {
        unsubscribeFirestore = await subscribeFirestoreTemplePresence((liveList) => {
          if (!active || !mountedRef.current) return;
          setOccupants(liveList);

          // Resolve rare simultaneous millisecond cushion collision deterministically within same server
          const collidingOther = liveList.find(
            (o) =>
              o.clientId !== clientId &&
              o.serverId === currentServerIdRef.current &&
              o.seatId === currentSeatIdRef.current &&
              o.clientId < clientId
          );
          if (collidingOther && !resolvingCollision) {
            resolvingCollision = true;
            const picked = pickAvailableServerAndSeat({
              clientId,
              ipOrKey: clientId,
              occupants: liveList,
              preferredServerId: currentServerIdRef.current,
            });
            const meta = presenceMetaRef.current;

            const movePromise =
              picked.serverId !== currentServerIdRef.current
                ? switchTempleServer({
                    clientId,
                    targetServerId: picked.serverId,
                    preferredSeatId: picked.seatId,
                    displayName: meta.displayName,
                    isSignedIn: meta.isSignedIn,
                    robe: meta.robe,
                    hair: 'monk',
                    haloTier: meta.haloTier,
                    nameTheme: meta.nameTheme,
                  })
                : changeTempleSeat({
                    clientId,
                    serverId: picked.serverId,
                    seatId: picked.seatId,
                    displayName: meta.displayName,
                    isSignedIn: meta.isSignedIn,
                    robe: meta.robe,
                    hair: 'monk',
                    haloTier: meta.haloTier,
                    nameTheme: meta.nameTheme,
                  });

            void movePromise
              .then((moved) => {
                if (active && mountedRef.current && moved.ok && moved.assignedSeatId) {
                  applyAssignedLocation(
                    moved.assignedServerId || picked.serverId,
                    moved.assignedSeatId
                  );
                  if (picked.overflowedFromServerId) {
                    const toInfo = getServerById(moved.assignedServerId || picked.serverId);
                    showToast(`🪷 Kênh cũ vừa kín chỗ — đã chuyển bạn sang ${toInfo.name}.`, 4200);
                  }
                }
              })
              .finally(() => {
                resolvingCollision = false;
              });
          }
        });
      }

      if (!active || !mountedRef.current) {
        unsubscribeFirestore?.();
        return;
      }

      const hbMs = mode === 'firestore' ? 20_000 : 10_000;
      heartbeatTimer = window.setInterval(() => {
        if (typeof document !== 'undefined' && document.hidden) return;
        void syncPresence();
      }, hbMs);
    })();

    // Client-side TTL pruning every 10s (zero extra Firestore reads)
    const pruneTimer = window.setInterval(() => {
      const now = Date.now();
      setOccupants((prev) =>
        prev.filter(
          (o) =>
            o.clientId === clientId ||
            typeof o.lastSeenMs !== 'number' ||
            now - o.lastSeenMs <= TEMPLE_PRESENCE_TTL_MS
        )
      );
    }, 10_000);

    const handleLeave = () => {
      leaveTemplePresence(clientId);
    };
    window.addEventListener('beforeunload', handleLeave);
    window.addEventListener('pagehide', handleLeave);

    return () => {
      active = false;
      triggerPresenceSyncRef.current = null;
      if (heartbeatTimer !== null) window.clearInterval(heartbeatTimer);
      window.clearInterval(pruneTimer);
      unsubscribeFirestore?.();
      window.removeEventListener('beforeunload', handleLeave);
      window.removeEventListener('pagehide', handleLeave);
      leaveTemplePresence(clientId);
    };
  }, [clientId]);

  const didMountMetaSyncRef = useRef(false);

  // Debounced refresh of appearance/nameplate (>= 1.2s to conserve Firestore writes while typing Dharma name)
  useEffect(() => {
    if (!didMountMetaSyncRef.current) {
      didMountMetaSyncRef.current = true;
      return;
    }
    const timer = window.setTimeout(() => {
      triggerPresenceSyncRef.current?.();
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [
    isSignedIn,
    effectiveDharmaName,
    currentRank.robe,
    currentRank.haloTier,
    currentRank.nameTheme,
  ]);

  // Background meditative music lifecycle
  useEffect(() => {
    if (musicAudioRef.current) {
      musicAudioRef.current.pause();
      musicAudioRef.current.src = '';
      musicAudioRef.current = null;
    }

    if (activeTrackId === 'none') return;

    const track = TEMPLE_ASSETS.music.find((m) => m.id === activeTrackId);
    if (!track) return;

    const audio = new Audio(track.src);
    audio.loop = true;
    audio.volume = 0.28;
    musicAudioRef.current = audio;
    void audio.play().catch(() => {
      // Safe fallback on browser autoplay block
    });

    return () => {
      audio.pause();
      audio.src = '';
    };
  }, [activeTrackId]);

  // Ambient incense smoke loop
  useEffect(() => {
    const spawnAmbientSmoke = () => {
      const id = `amb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setSmokePuffs((prev) => [
        ...prev.slice(-14),
        {
          id,
          dx: (Math.random() - 0.5) * 26,
          sizePx: 18 + Math.random() * 14,
          delayMs: 0,
        },
      ]);
      registerTimeout(() => {
        if (!mountedRef.current) return;
        setSmokePuffs((prev) => prev.filter((p) => p.id !== id));
      }, 3500);
    };

    spawnAmbientSmoke();
    const intervalId = window.setInterval(spawnAmbientSmoke, 1100);
    intervalsRef.current.push(intervalId);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [registerTimeout]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      timeoutsRef.current.forEach((id) => window.clearTimeout(id));
      intervalsRef.current.forEach((id) => window.clearInterval(id));
      if (musicAudioRef.current) {
        musicAudioRef.current.pause();
        musicAudioRef.current.src = '';
      }
    };
  }, []);

  const playSfx = useCallback(
    (key: SfxKey, volume = 0.65) => {
      if (!sfxEnabled) return;
      try {
        const audio = new Audio(TEMPLE_ASSETS.sfx[key]);
        audio.volume = Math.max(0, Math.min(1, volume));
        void audio.play().catch(() => {
          // Ignore sound blocked before interaction
        });
      } catch {
        // Ignore audio errors
      }
    },
    [sfxEnabled]
  );

  const showToast = useCallback(
    (msg: string, ms = 3400) => {
      setToastText(msg);
      registerTimeout(() => {
        if (mountedRef.current) {
          setToastText((curr) => (curr === msg ? null : curr));
        }
      }, ms);
    },
    [registerTimeout]
  );

  const burstSmoke = useCallback(
    (count = 8) => {
      const created: SmokePuff[] = Array.from({ length: count }, (_, idx) => ({
        id: `smoke-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
        dx: (Math.random() - 0.5) * 38,
        sizePx: 22 + Math.random() * 18,
        delayMs: idx * 140,
      }));
      setSmokePuffs((prev) => [...prev.slice(-18), ...created]);
      registerTimeout(() => {
        if (!mountedRef.current) return;
        const ids = new Set(created.map((c) => c.id));
        setSmokePuffs((prev) => prev.filter((p) => !ids.has(p.id)));
      }, 4200);
    },
    [registerTimeout]
  );

  const launchPetals = useCallback(
    (count = 18) => {
      const created: FallingPetal[] = Array.from({ length: count }, (_, idx) => ({
        id: `petal-${Date.now()}-${idx}`,
        leftPct: 12 + Math.random() * 76,
        delayMs: Math.round(Math.random() * 1600),
        dx: Math.round((Math.random() - 0.5) * 90),
        sizePx: Math.round(14 + Math.random() * 12),
      }));
      setPetals((prev) => [...prev.slice(-24), ...created]);
      registerTimeout(() => {
        if (!mountedRef.current) return;
        const ids = new Set(created.map((p) => p.id));
        setPetals((prev) => prev.filter((p) => !ids.has(p.id)));
      }, 6400);
    },
    [registerTimeout]
  );

  const launchLotuses = useCallback(
    (count = 4, originX: number, originY: number) => {
      const created: FlyingLotus[] = Array.from({ length: count }, (_, idx) => ({
        id: `lotus-${Date.now()}-${idx}`,
        x: originX + (Math.random() - 0.5) * 76,
        y: originY,
        delayMs: idx * 240,
      }));
      setFlyingLotuses((prev) => [...prev.slice(-10), ...created]);
      registerTimeout(() => {
        if (!mountedRef.current) return;
        const ids = new Set(created.map((l) => l.id));
        setFlyingLotuses((prev) => prev.filter((l) => !ids.has(l.id)));
      }, 3600);
    },
    [registerTimeout]
  );

  // Rank-up luminous aura & visual transformation sequence when advancing to a higher rank
  useEffect(() => {
    const prevRank = prevRankRef.current;
    if (isHydratingRemoteRef.current) {
      prevRankRef.current = currentRank;
      setDisplayedRank(currentRank);
      return;
    }

    if (currentRank.level > prevRank.level) {
      prevRankRef.current = currentRank;
      rankFxTimersRef.current.forEach((id) => window.clearTimeout(id));
      rankFxTimersRef.current = [];

      const theme = getRankAuraTheme(currentRank.robe);
      setLocalRankUpFx({ theme, label: currentRank.label });
      playSfx('chuongLon', 0.72);
      launchPetals(16);
      showToast(`🌟 Đạo hạnh tăng tiến · Thăng cấp ${currentRank.label}!`, 4400);

      const morphTimer = window.setTimeout(() => {
        if (mountedRef.current) {
          setDisplayedRank(currentRank);
        }
      }, 480);

      const clearTimer = window.setTimeout(() => {
        if (mountedRef.current) {
          setLocalRankUpFx(null);
        }
      }, 2650);

      rankFxTimersRef.current = [morphTimer, clearTimer];
      return;
    }

    prevRankRef.current = currentRank;
    if (currentRank.id !== displayedRank.id && !localRankUpFx) {
      setDisplayedRank(currentRank);
    }
  }, [currentRank, displayedRank.id, localRankUpFx, launchPetals, playSfx, showToast]);

  useEffect(() => {
    return () => {
      rankFxTimersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  // Stand up & walk smoothly (NO lotus under feet when standing/walking)
  const walkDevotee = useCallback(
    async (
      toX: number,
      toY: number,
      direction: 'up' | 'down',
      steps = 9,
      movePose: ChibiPose = 'walk',
      pourDir?: 'left' | 'right'
    ) => {
      const startX: number = devoteePosRef.current.x;
      const startY: number = devoteePosRef.current.y;

      setDevotee((prev) => ({
        ...prev,
        pose: movePose === 'bucketCarry' ? 'bucketCarry' : 'stand',
        facing: direction,
        onCenserMat: false,
        pourDir: pourDir ?? prev.pourDir,
      }));
      await sleep(100);

      for (let i = 1; i <= steps; i++) {
        if (!mountedRef.current) return;
        const t = i / steps;
        const nextX = startX + (toX - startX) * t;
        const nextY = startY + (toY - startY) * t;
        devoteePosRef.current = { x: nextX, y: nextY };
        setDevotee((prev) => ({
          ...prev,
          x: nextX,
          y: nextY,
          pose: movePose,
          facing: direction,
          walkStep: i,
          onCenserMat: false,
          pourDir: pourDir ?? prev.pourDir,
        }));
        await sleep(80);
      }

      devoteePosRef.current = { x: toX, y: toY };
    },
    [sleep]
  );

  // Prostration cycle (onCenserMat=true means bowing straight on red rug WITHOUT lotus)
  const performBowSequence = useCallback(
    async (times: number, withWoodenFish = true, onCenserMat = false) => {
      const steps: { pose: ChibiPose; duration: number; hit?: boolean }[] = [
        { pose: 'sit', duration: 130 },
        { pose: 'bowRaise', duration: 230 },
        { pose: 'bowMid', duration: 175 },
        { pose: 'bowDeep', duration: 350, hit: true },
        { pose: 'bowMid', duration: 185 },
        { pose: 'sit', duration: 210 },
      ];

      for (let round = 0; round < times; round++) {
        for (const step of steps) {
          if (!mountedRef.current) return;
          if (step.hit && withWoodenFish) {
            playSfx('mo', 0.62);
          }
          setDevotee((prev) => ({
            ...prev,
            pose: step.pose,
            facing: 'up',
            aura: true,
            onCenserMat,
          }));
          await sleep(step.duration);
        }
      }
    },
    [playSfx, sleep]
  );

  // Click any empty brown cushion to change seats freely within current server
  const handleSelectSeat = async (seat: TempleSeat) => {
    if (isBusy || isSwitchingServer) return;
    if (seat.id === currentSeatId) return;

    const occupiedByOther = occupants.some(
      (occ) =>
        occ.serverId === currentServerIdRef.current &&
        occ.seatId === seat.id &&
        occ.clientId !== clientId
    );
    if (occupiedByOther) {
      showToast('🪑 Đệm ngồi này đang có Phật tử khác ngồi. Vui lòng chọn đệm trống.');
      return;
    }

      setIsBusy(true);
    currentActionRef.current = 'sit';
    try {
      const moveRes = await changeTempleSeat({
        clientId,
        serverId: currentServerIdRef.current,
        seatId: seat.id,
        displayName: effectiveDharmaName,
        isSignedIn,
        robe: currentRank.robe,
        hair: 'monk',
        haloTier: currentRank.haloTier,
        nameTheme: currentRank.nameTheme,
        action: 'sit',
      });

      if (!mountedRef.current) return;

      if (!moveRes.ok) {
        if (moveRes.occupants) setOccupants(moveRes.occupants);
        showToast(moveRes.error || 'Chỗ ngồi vừa được người khác chọn.');
        return;
      }

      if (moveRes.occupants) setOccupants(moveRes.occupants);
      setCurrentSeatId(seat.id);
      currentSeatIdRef.current = seat.id;

      const direction = seat.y < devoteePosRef.current.y ? 'up' : 'down';
      await walkDevotee(seat.x, seat.y, direction, 8);
      if (!mountedRef.current) return;

      setDevotee({
        x: seat.x,
        y: seat.y,
        pose: 'sit',
        facing: 'up',
        walkStep: 0,
        xamStep: 0,
        aura: false,
        onCenserMat: false,
      });
      showToast(`🪑 Đã chuyển sang ${seat.label}`);
    } finally {
      if (mountedRef.current) setIsBusy(false);
    }
  };

  useEffect(() => {
    if (!isServerMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (serverMenuRef.current && !serverMenuRef.current.contains(e.target as Node)) {
        setIsServerMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsServerMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [isServerMenuOpen]);

  // Switch between Chính Điện (Kênh 1) and backup servers (Kênh 2–5)
  const handleSwitchServer = async (targetServer: TempleServerInfo) => {
    setIsServerMenuOpen(false);
    setPendingCombatSkill(null);
    if (isBusy || isSwitchingServer || targetServer.id === currentServerId) return;

    setIsSwitchingServer(true);
    currentActionRef.current = 'sit';
    try {
      const res = await switchTempleServer({
        clientId,
        targetServerId: targetServer.id,
        preferredSeatId: currentSeatIdRef.current,
        displayName: effectiveDharmaName,
        isSignedIn,
        robe: currentRank.robe,
        hair: 'monk',
        haloTier: currentRank.haloTier,
        nameTheme: currentRank.nameTheme,
        action: 'sit',
      });

      if (!mountedRef.current) return;

      if (res.occupants) setOccupants(res.occupants);
      if (!res.ok || !res.assignedSeatId) {
        showToast(res.error || 'Kênh này đã kín hết chỗ ngồi. Vui lòng chọn kênh khác.');
        return;
      }

      const nextServer = res.assignedServerId || targetServer.id;
      const nextSeat = getSeatById(res.assignedSeatId);
      setCurrentServerId(nextServer);
      currentServerIdRef.current = nextServer;
      setCurrentSeatId(nextSeat.id);
      currentSeatIdRef.current = nextSeat.id;
      devoteePosRef.current = { x: nextSeat.x, y: nextSeat.y };
      remoteCeremonyTokensRef.current.clear();
      setRemoteCeremonyActive(false);
      setReconcileWaveActive(null);
      setDevotee({
        x: nextSeat.x,
        y: nextSeat.y,
        pose: 'sit',
        facing: 'up',
        walkStep: 0,
        xamStep: 0,
        aura: false,
        onCenserMat: false,
      });
      showToast(`🏯 Đã chuyển sang ${targetServer.name} (${nextSeat.label})`);
    } finally {
      if (mountedRef.current) setIsSwitchingServer(false);
    }
  };

  // Action 1: Lạy Phật (3 lạy) — walks up to censer WITHOUT lotus underneath!
  const handleBowBuddha = async () => {
    if (actionsBlockedReason) {
      showToast(actionsBlockedReason);
      return;
    }
    if (isBusy) return;
    setIsBusy(true);
    setPendingCombatSkill(null);
    broadcastAction('bow');
    const seat = getSeatById(currentSeatIdRef.current);
    try {
      await walkDevotee(TEMPLE_POINTS.bow.x, TEMPLE_POINTS.bow.y, 'up', 7);
      playSfx('chuong', 0.6);
      setDevotee((prev) => ({
        ...prev,
        pose: 'sit',
        facing: 'up',
        aura: true,
        onCenserMat: true,
        label: 'Thành tâm lễ Phật',
      }));
      await performBowSequence(3, true, true);
      if (!mountedRef.current) return;

      setProgress((prev) => ({
        ...prev,
        bows: prev.bows + 3,
        meritPoints: prev.meritPoints + 3,
      }));
      showToast('🙏 Nam mô A Di Đà Phật · Đã thành tâm lạy 3 lạy');

      await walkDevotee(seat.x, seat.y, 'down', 7);
      if (mountedRef.current) {
        setDevotee({
          x: seat.x,
          y: seat.y,
          pose: 'sit',
          facing: 'up',
          walkStep: 0,
          xamStep: 0,
          aura: false,
          onCenserMat: false,
        });
      }
    } finally {
      if (mountedRef.current) {
        broadcastAction('sit');
        setIsBusy(false);
      }
    }
  };

  // Action 2: Dâng hương (Đứng cầm nhang, không có đoá sen)
  const handleOfferIncense = async () => {
    if (actionsBlockedReason) {
      showToast(actionsBlockedReason);
      return;
    }
    if (isBusy) return;
    setIsBusy(true);
    setPendingCombatSkill(null);
    broadcastAction('incense');
    const seat = getSeatById(currentSeatIdRef.current);
    try {
      await walkDevotee(TEMPLE_POINTS.offer.x, TEMPLE_POINTS.offer.y, 'up', 9);
      if (!mountedRef.current) return;

      setDevotee((prev) => ({
        ...prev,
        pose: 'stand',
        facing: 'up',
        aura: true,
        onCenserMat: true,
        label: 'Kính dâng hương',
      }));
      await sleep(220);

      playSfx('chuong', 0.72);
      setDevotee((prev) => ({ ...prev, pose: 'incensePrep', onCenserMat: true }));
      await sleep(420);

      setDevotee((prev) => ({ ...prev, pose: 'incenseOffer', onCenserMat: true }));
      burstSmoke(10);
      await sleep(580);

      setDevotee((prev) => ({ ...prev, pose: 'incensePrep', onCenserMat: true }));
      await sleep(320);

      setDevotee((prev) => ({ ...prev, pose: 'stand', onCenserMat: true }));
      await sleep(220);

      if (!mountedRef.current) return;
      setProgress((prev) => ({
        ...prev,
        incense: prev.incense + 1,
        meritPoints: prev.meritPoints + 2,
      }));
      showToast('🕯️ Đã kính dâng nén hương thơm trước Tam Bảo');

      await walkDevotee(seat.x, seat.y, 'down', 9);
      if (mountedRef.current) {
        setDevotee({
          x: seat.x,
          y: seat.y,
          pose: 'sit',
          facing: 'up',
          walkStep: 0,
          xamStep: 0,
          aura: false,
          onCenserMat: false,
        });
      }
    } finally {
      if (mountedRef.current) {
        broadcastAction('sit');
        setIsBusy(false);
      }
    }
  };

  // Action 3: Dâng sen
  const handleOfferLotus = async () => {
    if (actionsBlockedReason) {
      showToast(actionsBlockedReason);
      return;
    }
    if (isBusy) return;
    setIsBusy(true);
    setPendingCombatSkill(null);
    broadcastAction('lotus');
    const seat = getSeatById(currentSeatIdRef.current);
    try {
      setPillarActive(true);
      setHaloActive(true);
      playSfx('sen', 0.72);
      launchLotuses(5, seat.x, seat.y - 115);
      launchPetals(16);
      setDevotee((prev) => ({
        ...prev,
        pose: 'bowRaise',
        facing: 'up',
        aura: true,
        onCenserMat: false,
        label: 'Dâng đóa sen lành',
      }));
      await sleep(460);
      await performBowSequence(1, false, false);
      if (!mountedRef.current) return;

      setProgress((prev) => ({
        ...prev,
        lotuses: prev.lotuses + 1,
        meritPoints: prev.meritPoints + 5,
      }));
      showToast('🪷 Hoa sen thanh tịnh đã kính dâng lên Phật đài');
      await sleep(850);
      if (mountedRef.current) {
        setPillarActive(false);
        setHaloActive(false);
        setDevotee((prev) => ({
          ...prev,
          pose: 'sit',
          facing: 'up',
          aura: false,
          onCenserMat: false,
          label: undefined,
        }));
      }
    } finally {
      if (mountedRef.current) {
        broadcastAction('sit');
        setIsBusy(false);
      }
    }
  };

  // Action 4: Đại lễ cầu an — locked below Sa-di rank (level >= 6)
  const handleGrandCeremony = async () => {
    if (actionsBlockedReason) {
      showToast(actionsBlockedReason);
      return;
    }
    if (isBusy || !canGrandCeremony) return;
    setIsBusy(true);
    setPendingCombatSkill(null);
    broadcastAction('ceremony');
    const seat = getSeatById(currentSeatIdRef.current);
    try {
      playSfx('chuongLon', 0.78);
      setHaloActive(true);
      setRaysActive(true);
      setCompanionsBowing(true);
      burstSmoke(12);
      launchLotuses(7, TEMPLE_POINTS.bow.x, TEMPLE_POINTS.bow.y - 110);
      launchPetals(28);
      await walkDevotee(TEMPLE_POINTS.bow.x, TEMPLE_POINTS.bow.y, 'up', 7);
      setDevotee((prev) => ({
        ...prev,
        pose: 'sit',
        facing: 'up',
        aura: true,
        onCenserMat: true,
        label: 'Đại lễ cầu an',
      }));
      await performBowSequence(3, true, true);
      if (!mountedRef.current) return;

      setProgress((prev) => ({
        ...prev,
        bows: prev.bows + 3,
        grandCeremonies: prev.grandCeremonies + 1,
        meritPoints: prev.meritPoints + 12,
      }));
      showToast('✨ Đại lễ cầu an · Nguyện phúc lành lan khắp muôn nơi', 4200);
      await walkDevotee(seat.x, seat.y, 'down', 7);
      if (mountedRef.current) {
        setCompanionsBowing(false);
        setHaloActive(false);
        setRaysActive(false);
        setDevotee({
          x: seat.x,
          y: seat.y,
          pose: 'sit',
          facing: 'up',
          walkStep: 0,
          xamStep: 0,
          aura: false,
          onCenserMat: false,
        });
      }
    } finally {
      if (mountedRef.current) {
        broadcastAction('sit');
        setIsBusy(false);
      }
    }
  };

  // Utility: Gõ mõ tịnh tâm
  const handleTapMo = () => {
    if (actionsBlockedReason) {
      showToast(actionsBlockedReason);
      return;
    }
    playSfx('mo', 0.7);
    if (!isBusy) {
      broadcastAction('tapMo');
    }
    setDevotee((prev) => ({
      ...prev,
      pose: 'bowRaise',
      facing: 'up',
      aura: true,
      label: 'Nam mô A Di Đà Phật',
    }));
    setProgress((prev) => ({
      ...prev,
      meritPoints: prev.meritPoints + 1,
    }));
    registerTimeout(() => {
      if (!mountedRef.current) return;
      setDevotee((prev) => ({
        ...prev,
        pose: 'sit',
        aura: false,
        label: undefined,
      }));
      if (!isBusyRef.current && currentActionRef.current === 'tapMo') {
        broadcastAction('sit');
      }
    }, 600);
  };

  // Utility: Nghe Thời Kinh
  const handlePlayChant = () => {
    if (actionsBlockedReason) {
      showToast(actionsBlockedReason);
      return;
    }
    const nextVerse =
      TEMPLE_CHANTS[Math.floor(Math.random() * TEMPLE_CHANTS.length)];
    setChantText(nextVerse);
    playSfx('chuong', 0.55);
    let beats = 0;
    const beatTimer = window.setInterval(() => {
      if (!mountedRef.current || beats >= 6) {
        window.clearInterval(beatTimer);
        return;
      }
      beats += 1;
      playSfx('mo', 0.42);
    }, 1150);
    intervalsRef.current.push(beatTimer);

    registerTimeout(() => {
      if (mountedRef.current) {
        setChantText((curr) => (curr === nextVerse ? null : curr));
      }
    }, 9500);
  };

  // Animate temple character holding & shaking Kinh Dịch cylinder when Fortune Modal shakes
  const handleFortuneShakeStart = useCallback(() => {
    if (actionsBlockedReasonRef.current) {
      showToast(actionsBlockedReasonRef.current);
      return;
    }
    let step = 0;
    broadcastAction('xam');
    setDevotee((prev) => ({
      ...prev,
      pose: 'xam',
      facing: 'up',
      xamStep: 0,
      aura: true,
      onCenserMat: false,
      label: 'Đang xóc quẻ Kinh Dịch',
    }));
    const timer = window.setInterval(() => {
      if (!mountedRef.current || step >= 8) {
        window.clearInterval(timer);
        return;
      }
      step += 1;
      if (step % 2 === 1) playSfx('mo', 0.38);
      setDevotee((prev) => ({
        ...prev,
        pose: 'xam',
        xamStep: step,
      }));
    }, 180);
    intervalsRef.current.push(timer);
  }, [broadcastAction, playSfx, showToast]);

  const handleFortuneDrawn = useCallback(
    (hex: IChingHexagram) => {
      playSfx('chuong', 0.72);
      setLatestHexagram(hex);
      setProgress((prev) => ({
        ...prev,
        meritPoints: prev.meritPoints + 1,
      }));
      setDevotee((prev) => ({
        ...prev,
        pose: 'sit',
        facing: 'up',
        aura: false,
        onCenserMat: false,
        label: undefined,
      }));
      broadcastAction('sit');
      showToast(`🎋 Quẻ Kinh Dịch #${String(hex.number).padStart(2, '0')} · ${hex.name} (${hex.grade})`);
    },
    [broadcastAction, playSfx, showToast]
  );

  useEffect(() => {
    if (!isFortuneOpen && currentActionRef.current === 'xam') {
      broadcastAction('sit');
      setDevotee((prev) =>
        prev.pose === 'xam'
          ? { ...prev, pose: 'sit', facing: 'up', aura: false, label: undefined }
          : prev
      );
    }
  }, [isFortuneOpen, broadcastAction]);

  // Prayer / Wish Lantern submission (+ automatic Mai Tree Lì Xì packaging when signed in)
  const handleSendPrayer = async (e: FormEvent) => {
    e.preventDefault();
    const cleanedWish = prayerText.trim();
    const cleanedAuthor = prayerAuthor.trim() || 'Phật tử D25B';

    if (cleanedWish.length < 4) {
      setPrayerError('Vui lòng nhập lời cầu nguyện ngắn (ít nhất 4 ký tự).');
      return;
    }
    setPrayerError(null);

    const record: TempleWishRecord = {
      id: `wish-${Date.now()}`,
      author: cleanedAuthor.slice(0, 42),
      wish: cleanedWish.slice(0, 120),
      createdAt: new Date().toISOString(),
      ritual: 'cau',
    };

    const lantern: FloatingLantern = {
      id: record.id,
      x: 540 + (Math.random() - 0.5) * 260,
      y: TEMPLE_POINTS.bow.y - 60,
      wish: record.wish,
      author: record.author,
    };

    setLanterns((prev) => [...prev.slice(-5), lantern]);
    registerTimeout(() => {
      if (!mountedRef.current) return;
      setLanterns((prev) => prev.filter((l) => l.id !== lantern.id));
    }, 7400);

    setProgress((prev) => ({
      ...prev,
      lanterns: prev.lanterns + 1,
      meritPoints: prev.meritPoints + 3,
      recentWishes: [record, ...prev.recentWishes].slice(0, 15),
    }));

    setPrayerText('');
    playSfx('sen', 0.65);

    if (isSignedIn && memberUid) {
      const packaged = await packagePrayerToMaiTree({
        author: record.author,
        wish: record.wish,
        memberUid,
      });
      if (mountedRef.current && packaged) {
        showToast(
          `🧧 Đã gói lời cầu nguyện của ${record.author} thành bao lì xì treo lên Cây Mai Trang chủ!`,
          4400
        );
      } else if (mountedRef.current) {
        showToast(`🏮 Đèn hoa đăng của ${record.author} đang bay lên trước Phật đài`);
      }
    } else {
      showToast(`🏮 Đèn hoa đăng của ${record.author} đang bay lên trước Phật đài`);
    }

    if (!isBusy) {
      setIsBusy(true);
      await performBowSequence(1, false, false);
      if (mountedRef.current) {
        setDevotee((prev) => ({
          ...prev,
          pose: 'sit',
          facing: 'up',
          aura: false,
          onCenserMat: false,
        }));
        setIsBusy(false);
      }
    }
  };

  const handleCopyStk = () => {
    try {
      void navigator.clipboard.writeText(MERIT_BANK_INFO.accountNumber);
      setCopiedStk(true);
      registerTimeout(() => {
        if (mountedRef.current) setCopiedStk(false);
      }, 2400);
    } catch {
      // ignore clipboard errors
    }
  };

  const serverCounts = useMemo(() => {
    const counts = countOccupantsByServer(occupants);
    if (!occupants.some((o) => o.clientId === clientId)) {
      counts[currentServerId] = (counts[currentServerId] || 0) + 1;
    }
    return counts;
  }, [occupants, clientId, currentServerId]);

  const sameServerOccupants = useMemo(
    () => occupants.filter((o) => o.serverId === currentServerId),
    [occupants, currentServerId]
  );

  const otherOccupants = useMemo(
    () => sameServerOccupants.filter((o) => o.clientId !== clientId),
    [sameServerOccupants, clientId]
  );

  // Active combat status derivations (wet, stunned, Hoà Giải peace seal)
  const activePeaceSeal = useMemo(() => {
    const now = skillClockNow;
    const fromState = serverPeaceSeals.find(
      (s) => s.serverId === currentServerId && now - s.activatedAtMs < s.durationMs
    );
    if (fromState) return fromState;
    const opt = optimisticSealRef.current;
    if (opt && opt.serverId === currentServerId && now - opt.activatedAtMs < opt.durationMs) {
      return opt;
    }
    return null;
  }, [serverPeaceSeals, currentServerId, skillClockNow]);

  // Post-Hoà Giải 10-second 5 Công Đức protective shield derived from completed seals
  const activeShieldByCaster = useMemo(() => {
    const now = skillClockNow;
    const consumedSet = new Set(consumedShieldKeys);
    const map: Record<
      string,
      { key: string; casterName: string; remainingSec: number; value: number }
    > = {};
    const candidates: TempleServerPeaceSeal[] = [...serverPeaceSeals];
    const opt = optimisticSealRef.current;
    if (
      opt &&
      !candidates.some(
        (s) =>
          s.serverId === opt.serverId &&
          s.casterClientId === opt.casterClientId &&
          s.activatedAtMs === opt.activatedAtMs
      )
    ) {
      candidates.push(opt);
    }
    for (const s of candidates) {
      if (s.serverId !== currentServerId) continue;
      const shieldStart = s.activatedAtMs + s.durationMs;
      const shieldEnd = shieldStart + TEMPLE_RECONCILE_SHIELD_MS;
      if (now < shieldStart || now >= shieldEnd) continue;
      const key = `${s.serverId}:${s.casterClientId}:${s.activatedAtMs}`;
      if (consumedSet.has(key)) continue;
      const remainingSec = Math.ceil((shieldEnd - now) / 1000);
      const prev = map[s.casterClientId];
      if (!prev || remainingSec > prev.remainingSec) {
        map[s.casterClientId] = {
          key,
          casterName: s.casterName,
          remainingSec,
          value: TEMPLE_RECONCILE_SHIELD_VALUE,
        };
      }
    }
    return map;
  }, [serverPeaceSeals, currentServerId, skillClockNow, consumedShieldKeys]);

  const activeShieldByCasterRef = useRef(activeShieldByCaster);
  activeShieldByCasterRef.current = activeShieldByCaster;

  const localShield = activeShieldByCaster[clientId] || null;
  const primaryActiveShield = useMemo(() => {
    if (localShield) return { casterClientId: clientId, ...localShield };
    const entries = Object.entries(activeShieldByCaster);
    if (entries.length === 0) return null;
    entries.sort((a, b) => b[1].remainingSec - a[1].remainingSec);
    return { casterClientId: entries[0][0], ...entries[0][1] };
  }, [activeShieldByCaster, clientId, localShield]);

  const localStunRemainingSec = useMemo(() => {
    const until = stunUntilByTarget[clientId] || 0;
    return until > skillClockNow ? Math.ceil((until - skillClockNow) / 1000) : 0;
  }, [stunUntilByTarget, clientId, skillClockNow]);

  const localWetRemainingSec = useMemo(() => {
    const until = wetUntilByTarget[clientId] || 0;
    return until > skillClockNow ? Math.ceil((until - skillClockNow) / 1000) : 0;
  }, [wetUntilByTarget, clientId, skillClockNow]);

  const sealRemainingSec = useMemo(() => {
    if (!activePeaceSeal) return 0;
    const rem = activePeaceSeal.activatedAtMs + activePeaceSeal.durationMs - skillClockNow;
    return rem > 0 ? Math.ceil(rem / 1000) : 0;
  }, [activePeaceSeal, skillClockNow]);

  const isLockedByReconcile = Boolean(
    activePeaceSeal && sealRemainingSec > 0 && activePeaceSeal.casterClientId !== clientId
  );

  const isStunnedLocal = localStunRemainingSec > 0;

  const actionsBlockedReason = useMemo(() => {
    if (isStunnedLocal) {
      return `💫 Bạn đang bị choáng bởi chú Kim Cô (còn ${localStunRemainingSec}s) — chưa thể hành động.`;
    }
    if (isLockedByReconcile && activePeaceSeal) {
      return `🕊️ ${activePeaceSeal.casterName} đang phát động Hoà Giải (còn ${sealRemainingSec}s) — tạm khoá mọi kĩ năng & nghi lễ.`;
    }
    return null;
  }, [isStunnedLocal, localStunRemainingSec, isLockedByReconcile, activePeaceSeal, sealRemainingSec]);

  const actionsBlockedReasonRef = useRef<string | null>(null);
  actionsBlockedReasonRef.current = actionsBlockedReason;

  // Target candidates: all other online visitors in current server + sanctuary companions (for solo testing)
  const skillTargetCandidates = useMemo<SkillTargetCandidate[]>(() => {
    const remoteTargets: SkillTargetCandidate[] = otherOccupants.map((occ) => {
      const seat = getSeatById(occ.seatId);
      const vis = remoteVisuals[occ.clientId];
      return {
        clientId: occ.clientId,
        name: occ.displayName,
        x: vis?.x ?? seat.x,
        y: vis?.y ?? seat.y,
        isCompanion: false,
      };
    });
    const companionTargets: SkillTargetCandidate[] = AMBIENT_COMPANIONS.map((c) => ({
      clientId: c.id,
      name: c.label,
      x: c.x,
      y: c.y,
      isCompanion: true,
    }));
    return [...remoteTargets, ...companionTargets];
  }, [otherOccupants, remoteVisuals]);

  const skillTargetCandidatesRef = useRef<SkillTargetCandidate[]>(skillTargetCandidates);
  skillTargetCandidatesRef.current = skillTargetCandidates;

  const otherOccupantsRef = useRef<TempleOccupant[]>(otherOccupants);
  otherOccupantsRef.current = otherOccupants;

  // 1-second ticker only while any combat timer / effect / post-seal shield is active
  useEffect(() => {
    const now = Date.now();
    const hasAnyTimer =
      Object.values(wetUntilByTarget).some((t) => t > now) ||
      Object.values(stunUntilByTarget).some((t) => t > now) ||
      Object.values(splashBurstByTarget).some((t) => t > now) ||
      Object.values(chantPulseByTarget).some((t) => t > now) ||
      Object.values(shieldBlockBurstByTarget).some((b) => b.until > now) ||
      serverPeaceSeals.some(
        (s) => now - s.activatedAtMs < s.durationMs + TEMPLE_RECONCILE_SHIELD_MS
      ) ||
      Boolean(
        optimisticSealRef.current &&
          now - optimisticSealRef.current.activatedAtMs <
            optimisticSealRef.current.durationMs + TEMPLE_RECONCILE_SHIELD_MS
      );

    if (!hasAnyTimer) return;
    setSkillClockNow(now);
    const id = window.setInterval(() => {
      const tick = Date.now();
      setSkillClockNow(tick);
      setWetUntilByTarget((prev) => {
        let changed = false;
        const next: Record<string, number> = {};
        for (const [k, v] of Object.entries(prev)) {
          if (v > tick) next[k] = v;
          else changed = true;
        }
        return changed ? next : prev;
      });
      setStunUntilByTarget((prev) => {
        let changed = false;
        const next: Record<string, number> = {};
        for (const [k, v] of Object.entries(prev)) {
          if (v > tick) next[k] = v;
          else changed = true;
        }
        return changed ? next : prev;
      });
      setShieldBlockBurstByTarget((prev) => {
        let changed = false;
        const next: Record<string, { blocked: number; until: number }> = {};
        for (const [k, v] of Object.entries(prev)) {
          if (v.until > tick) next[k] = v;
          else changed = true;
        }
        return changed ? next : prev;
      });
      setServerPeaceSeals((prev) => {
        const filtered = prev.filter(
          (s) => tick - s.activatedAtMs < s.durationMs + TEMPLE_RECONCILE_SHIELD_MS
        );
        return filtered.length === prev.length ? prev : filtered;
      });
      if (
        optimisticSealRef.current &&
        tick - optimisticSealRef.current.activatedAtMs >=
          optimisticSealRef.current.durationMs + TEMPLE_RECONCILE_SHIELD_MS
      ) {
        optimisticSealRef.current = null;
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [
    wetUntilByTarget,
    stunUntilByTarget,
    splashBurstByTarget,
    chantPulseByTarget,
    shieldBlockBurstByTarget,
    serverPeaceSeals,
  ]);

  // Helper to resolve target position & name for local or remote animations
  const resolveTargetInfo = useCallback(
    (targetId: string, fallbackName?: string): SkillTargetCandidate | null => {
      if (targetId === clientId) {
        return {
          clientId,
          name: effectiveDharmaName,
          x: devoteePosRef.current.x,
          y: devoteePosRef.current.y,
          isCompanion: false,
        };
      }
      const found = skillTargetCandidatesRef.current.find((t) => t.clientId === targetId);
      if (found) return found;
      const comp = AMBIENT_COMPANIONS.find((c) => c.id === targetId);
      if (comp) {
        return { clientId: comp.id, name: comp.label, x: comp.x, y: comp.y, isCompanion: true };
      }
      if (fallbackName) {
        return {
          clientId: targetId,
          name: fallbackName,
          x: TEMPLE_POINTS.bow.x,
          y: TEMPLE_POINTS.bow.y,
          isCompanion: false,
        };
      }
      return null;
    },
    [clientId, effectiveDharmaName]
  );

  const triggerSplashEffectsOnTarget = useCallback(
    (targetId: string, durationMs: number, eventCreatedAtMs = Date.now()) => {
      const burstUntil = Date.now() + 950;
      const wetUntil = eventCreatedAtMs + durationMs;
      setSplashBurstByTarget((prev) => ({ ...prev, [targetId]: burstUntil }));
      setWetUntilByTarget((prev) => ({ ...prev, [targetId]: wetUntil }));
      setSkillClockNow(Date.now());
      registerTimeout(() => {
        if (!mountedRef.current) return;
        setSplashBurstByTarget((prev) => {
          if (prev[targetId] !== burstUntil) return prev;
          const next = { ...prev };
          delete next[targetId];
          return next;
        });
      }, 980);
    },
    [registerTimeout]
  );

  const triggerStunEffectsOnTarget = useCallback(
    (targetId: string, durationMs: number, eventCreatedAtMs = Date.now()) => {
      const stunUntil = eventCreatedAtMs + durationMs;
      const pulseUntil = Date.now() + 2600;
      setStunUntilByTarget((prev) => ({ ...prev, [targetId]: stunUntil }));
      setChantPulseByTarget((prev) => ({ ...prev, [targetId]: pulseUntil }));
      setSkillClockNow(Date.now());
      if (targetId === clientId) {
        setPendingCombatSkill(null);
      }
      registerTimeout(() => {
        if (!mountedRef.current) return;
        setChantPulseByTarget((prev) => {
          if (prev[targetId] !== pulseUntil) return prev;
          const next = { ...prev };
          delete next[targetId];
          return next;
        });
      }, 2700);
    },
    [clientId, registerTimeout]
  );

  const showCasterChantBubble = useCallback(
    (casterId: string, text: string, key: string) => {
      setChantBubbleByCaster((prev) => ({ ...prev, [casterId]: { text, key } }));
      registerTimeout(() => {
        if (!mountedRef.current) return;
        setChantBubbleByCaster((prev) => {
          if (prev[casterId]?.key !== key) return prev;
          const next = { ...prev };
          delete next[casterId];
          return next;
        });
      }, 3450);
    },
    [registerTimeout]
  );

  const triggerReconcileWave = useCallback(
    (casterName: string, key: string) => {
      setReconcileWaveActive({ casterName, key });
      registerTimeout(() => {
        if (!mountedRef.current) return;
        setReconcileWaveActive((curr) => (curr?.key === key ? null : curr));
      }, 2500);
    },
    [registerTimeout]
  );

  // Checks if target has an active post-Hoà Giải 5 CĐ protective shield, consumes it once,
  // plays parry burst/SFX, and deducts remaining Công Đức when the local player is the target.
  const applyIncomingMeritHit = useCallback(
    (targetId: string, rawPenalty: number): { blocked: number; netLoss: number } => {
      const shield = activeShieldByCasterRef.current[targetId];
      let blocked = 0;
      if (shield && !consumedShieldKeysRef.current.has(shield.key)) {
        consumedShieldKeysRef.current.add(shield.key);
        setConsumedShieldKeys((prev) =>
          prev.includes(shield.key) ? prev : [...prev, shield.key]
        );
        blocked = Math.min(shield.value, rawPenalty);
        const until = Date.now() + 1150;
        setShieldBlockBurstByTarget((prev) => ({
          ...prev,
          [targetId]: { blocked, until },
        }));
        setSkillClockNow(Date.now());
        playTempleSkillSfx('shieldBlock', sfxEnabled);
        registerTimeout(() => {
          if (!mountedRef.current) return;
          setShieldBlockBurstByTarget((prev) => {
            if (prev[targetId]?.until !== until) return prev;
            const next = { ...prev };
            delete next[targetId];
            return next;
          });
        }, 1200);
      }

      const netLoss = Math.max(0, rawPenalty - blocked);
      if (targetId === clientId && netLoss > 0) {
        setProgress((prev) => ({
          ...prev,
          meritPoints: Math.max(0, prev.meritPoints - netLoss),
        }));
      }
      return { blocked, netLoss };
    },
    [clientId, registerTimeout, sfxEnabled]
  );

  // Remote combat skill animation runner triggered by Firestore/Express skill events
  const playIncomingRemoteSkill = useCallback(
    (ev: TempleSkillEvent) => {
      if (ev.casterClientId === clientId) return;
      if (ev.serverId !== currentServerIdRef.current) return;
      const now = Date.now();
      if (now - ev.createdAtMs > ev.durationMs + 4000) return;

      const patchRem = (
        cid: string,
        updater: (curr: DevoteeVisualState) => DevoteeVisualState
      ) => {
        setRemoteVisuals((prev) => {
          const base =
            prev[cid] ||
            ({
              x: remoteVisualPosRef.current[cid]?.x ?? TEMPLE_SEATS[0].x,
              y: remoteVisualPosRef.current[cid]?.y ?? TEMPLE_SEATS[0].y,
              pose: 'sit',
              facing: 'up',
              walkStep: 0,
              xamStep: 0,
              aura: false,
              onCenserMat: false,
            } satisfies DevoteeVisualState);
          return { ...prev, [cid]: updater(base) };
        });
      };

      const walkRem = async (
        cid: string,
        token: number,
        toX: number,
        toY: number,
        direction: 'up' | 'down',
        steps: number,
        movePose: ChibiPose,
        pourDir?: 'left' | 'right'
      ) => {
        const start = remoteVisualPosRef.current[cid] || { x: toX, y: toY };
        patchRem(cid, (curr) => ({
          ...curr,
          pose: movePose === 'bucketCarry' ? 'bucketCarry' : 'stand',
          facing: direction,
          onCenserMat: false,
          pourDir: pourDir ?? curr.pourDir,
        }));
        await sleep(90);
        for (let i = 1; i <= steps; i += 1) {
          if (!mountedRef.current || remotePrevStateRef.current[cid]?.token !== token) return;
          const t = i / steps;
          const nx = start.x + (toX - start.x) * t;
          const ny = start.y + (toY - start.y) * t;
          remoteVisualPosRef.current[cid] = { x: nx, y: ny };
          patchRem(cid, (curr) => ({
            ...curr,
            x: nx,
            y: ny,
            pose: movePose,
            facing: direction,
            walkStep: i,
            onCenserMat: false,
            pourDir: pourDir ?? curr.pourDir,
          }));
          await sleep(75);
        }
        if (mountedRef.current && remotePrevStateRef.current[cid]?.token === token) {
          remoteVisualPosRef.current[cid] = { x: toX, y: toY };
        }
      };

      const entry = remotePrevStateRef.current[ev.casterClientId];
      const homeSeatId =
        entry?.seatId ||
        otherOccupantsRef.current.find((o) => o.clientId === ev.casterClientId)?.seatId ||
        DEFAULT_HOME_SEAT_ID;
      const homeSeat = getSeatById(homeSeatId);

      if (ev.skill === 'reconcile') {
        playTempleSkillSfx('reconcile', sfxEnabled);
        triggerReconcileWave(ev.casterName, ev.eventId);
        launchPetals(20);
        setPendingCombatSkill(null);
        showToast(
          `🕊️ ${ev.casterName} đã phát động Hoà Giải — tạm khoá mọi kĩ năng & nghi lễ trong 30 giây (sau đó nhận giáp 5 CĐ trong 10s)!`,
          4800
        );
        if (entry) {
          entry.token += 1;
          const token = entry.token;
          void (async () => {
            patchRem(ev.casterClientId, (curr) => ({
              ...curr,
              pose: 'reconcile',
              facing: 'down',
              aura: true,
              onCenserMat: false,
            }));
            await sleep(2600);
            if (!mountedRef.current || remotePrevStateRef.current[ev.casterClientId]?.token !== token) {
              return;
            }
            patchRem(ev.casterClientId, (curr) => ({
              ...curr,
              x: homeSeat.x,
              y: homeSeat.y,
              pose: 'sit',
              facing: 'up',
              aura: false,
              onCenserMat: false,
            }));
          })();
        }
        return;
      }

      if (ev.skill === 'splash') {
        const target = resolveTargetInfo(ev.targetClientId, ev.targetName);
        if (!target) return;
        const startX = remoteVisualPosRef.current[ev.casterClientId]?.x ?? homeSeat.x;
        const pourDir: 'left' | 'right' = startX <= target.x ? 'right' : 'left';
        const standX = Math.max(130, Math.min(950, target.x + (pourDir === 'right' ? -52 : 52)));
        const standY = Math.max(850, Math.min(1320, target.y + 14));

        const showSplashOutcomeToast = (blocked: number, netLoss: number) => {
          if (ev.targetClientId === clientId) {
            if (blocked > 0 && netLoss === 0) {
              showToast(
                `🛡️ Giáp bảo hộ đã chặn giúp ${blocked} Công Đức từ Tạt nước của ${ev.casterName}!`,
                4200
              );
            } else if (blocked > 0) {
              showToast(
                `🛡️ Giáp chặn ${blocked} CĐ · Bị ${ev.casterName} tạt nước (-${netLoss} Công Đức)!`,
                4200
              );
            } else {
              showToast(
                `💦 ${ev.casterName} đã tạt cả xô nước lên đầu bạn (-${netLoss} Công Đức)!`,
                4000
              );
            }
          } else if (blocked > 0) {
            showToast(
              `🛡️ Giáp bảo hộ của ${ev.targetName} đã chặn ${blocked} CĐ từ Tạt nước của ${ev.casterName}!`,
              4000
            );
          } else {
            showToast(
              `💦 ${ev.casterName} đã tạt xô nước lên ${ev.targetName} (-${netLoss} Công Đức)!`,
              3600
            );
          }
        };

        if (!entry) {
          playTempleSkillSfx('splash', sfxEnabled);
          triggerSplashEffectsOnTarget(ev.targetClientId, ev.durationMs, ev.createdAtMs);
          const { blocked, netLoss } = applyIncomingMeritHit(
            ev.targetClientId,
            TEMPLE_SPLASH_PENALTY
          );
          showSplashOutcomeToast(blocked, netLoss);
          return;
        }

        entry.token += 1;
        const token = entry.token;
        void (async () => {
          const goDir: 'up' | 'down' =
            standY < (remoteVisualPosRef.current[ev.casterClientId]?.y ?? homeSeat.y)
              ? 'up'
              : 'down';
          await walkRem(
            ev.casterClientId,
            token,
            standX,
            standY,
            goDir,
            8,
            'bucketCarry',
            pourDir
          );
          if (!mountedRef.current || remotePrevStateRef.current[ev.casterClientId]?.token !== token) {
            return;
          }
          patchRem(ev.casterClientId, (curr) => ({
            ...curr,
            pose: 'bucketPour',
            facing: 'down',
            pourDir,
            aura: false,
            onCenserMat: true,
          }));
          playTempleSkillSfx('splash', sfxEnabled);
          triggerSplashEffectsOnTarget(ev.targetClientId, ev.durationMs, ev.createdAtMs);
          const { blocked, netLoss } = applyIncomingMeritHit(
            ev.targetClientId,
            TEMPLE_SPLASH_PENALTY
          );
          showSplashOutcomeToast(blocked, netLoss);
          await sleep(850);
          if (!mountedRef.current || remotePrevStateRef.current[ev.casterClientId]?.token !== token) {
            return;
          }
          const latestSeat = getSeatById(remotePrevStateRef.current[ev.casterClientId]?.seatId || homeSeat.id);
          await walkRem(
            ev.casterClientId,
            token,
            latestSeat.x,
            latestSeat.y,
            latestSeat.y > standY ? 'down' : 'up',
            8,
            'walk'
          );
          if (!mountedRef.current || remotePrevStateRef.current[ev.casterClientId]?.token !== token) {
            return;
          }
          patchRem(ev.casterClientId, () => ({
            x: latestSeat.x,
            y: latestSeat.y,
            pose: 'sit',
            facing: 'up',
            walkStep: 0,
            xamStep: 0,
            aura: false,
            onCenserMat: false,
          }));
        })();
        return;
      }

      if (ev.skill === 'chant') {
        const mantra = ev.sanskritText || TEMPLE_SANSKRIT_CHANTS[0];
        const showChantOutcomeToast = (blocked: number, netLoss: number) => {
          if (ev.targetClientId === clientId) {
            if (blocked > 0) {
              showToast(
                `🛡️ Giáp bảo hộ chặn ${blocked} CĐ · ${ev.casterName} niệm chú Kim Cô khiến bạn choáng 10s (-${netLoss} Công Đức)!`,
                4400
              );
            } else {
              showToast(
                `💫 ${ev.casterName} niệm chú Kim Cô khiến bạn choáng 10 giây (-${netLoss} Công Đức)!`,
                4200
              );
            }
          } else if (blocked > 0) {
            showToast(
              `🛡️ Giáp của ${ev.targetName} chặn ${blocked} CĐ từ Niệm chú của ${ev.casterName} (-${netLoss} CĐ, choáng 10s)!`,
              4200
            );
          } else {
            showToast(
              `📿 ${ev.casterName} niệm chú lên ${ev.targetName} (-${netLoss} CĐ, choáng 10s)!`,
              4000
            );
          }
        };

        if (entry) {
          entry.token += 1;
          const token = entry.token;
          void (async () => {
            patchRem(ev.casterClientId, (curr) => ({
              ...curr,
              pose: 'chant',
              facing: 'down',
              aura: true,
              xamStep: 0,
              onCenserMat: false,
            }));
            showCasterChantBubble(ev.casterClientId, mantra, ev.eventId);
            playTempleSkillSfx('chant', sfxEnabled);
            await sleep(420);
            if (mountedRef.current) {
              triggerStunEffectsOnTarget(ev.targetClientId, ev.durationMs, ev.createdAtMs);
              const { blocked, netLoss } = applyIncomingMeritHit(
                ev.targetClientId,
                TEMPLE_CHANT_PENALTY
              );
              showChantOutcomeToast(blocked, netLoss);
            }
            for (let s = 1; s <= 12; s += 1) {
              if (!mountedRef.current || remotePrevStateRef.current[ev.casterClientId]?.token !== token) {
                return;
              }
              patchRem(ev.casterClientId, (curr) => ({ ...curr, xamStep: s }));
              await sleep(220);
            }
            patchRem(ev.casterClientId, (curr) => ({
              ...curr,
              x: homeSeat.x,
              y: homeSeat.y,
              pose: 'sit',
              facing: 'up',
              aura: false,
              xamStep: 0,
              onCenserMat: false,
            }));
          })();
        } else {
          playTempleSkillSfx('chant', sfxEnabled);
          triggerStunEffectsOnTarget(ev.targetClientId, ev.durationMs, ev.createdAtMs);
          const { blocked, netLoss } = applyIncomingMeritHit(
            ev.targetClientId,
            TEMPLE_CHANT_PENALTY
          );
          showChantOutcomeToast(blocked, netLoss);
        }
      }
    },
    [
      applyIncomingMeritHit,
      clientId,
      launchPetals,
      resolveTargetInfo,
      sfxEnabled,
      showCasterChantBubble,
      showToast,
      sleep,
      triggerReconcileWave,
      triggerSplashEffectsOnTarget,
      triggerStunEffectsOnTarget,
    ]
  );

  const playIncomingRemoteSkillRef = useRef(playIncomingRemoteSkill);
  playIncomingRemoteSkillRef.current = playIncomingRemoteSkill;

  // Real-time subscription to Firestore combat skill events & server peace seals (+ Express polling fallback)
  useEffect(() => {
    if (syncTransportMode === 'pending') return;
    let active = true;
    let unsubFirestore: (() => void) | null = null;
    let pollTimer: number | null = null;

    const ingestEvents = (events: TempleSkillEvent[]) => {
      for (const ev of events) {
        if (!ev.eventId || processedSkillEventsRef.current.has(ev.eventId)) continue;
        processedSkillEventsRef.current.add(ev.eventId);
        if (processedSkillEventsRef.current.size > 200) {
          const oldest = processedSkillEventsRef.current.values().next().value;
          if (oldest) processedSkillEventsRef.current.delete(oldest);
        }
        playIncomingRemoteSkillRef.current(ev);
      }
    };

    const ingestSeals = (seals: TempleServerPeaceSeal[]) => {
      const now = Date.now();
      const valid = seals.filter(
        (s) => now - s.activatedAtMs < s.durationMs + TEMPLE_RECONCILE_SHIELD_MS
      );
      setServerPeaceSeals(valid);
      if (valid.length > 0) setSkillClockNow(now);
    };

    if (syncTransportMode === 'firestore') {
      void subscribeFirestoreTempleSkills({
        onEvents: (evList) => {
          if (!active || !mountedRef.current) return;
          ingestEvents(evList);
        },
        onSeals: (sealList) => {
          if (!active || !mountedRef.current) return;
          ingestSeals(sealList);
        },
      }).then((fn) => {
        if (!active) fn?.();
        else unsubFirestore = fn;
      });
    } else if (syncTransportMode === 'server') {
      let backoffMs = 5000;
      let stopped = false;
      const scheduleNext = (delayMs: number) => {
        if (stopped || !active || !mountedRef.current) return;
        pollTimer = window.setTimeout(() => {
          void poll();
        }, delayMs);
      };
      const poll = async () => {
        if (stopped || !active || !mountedRef.current) return;
        if (typeof document !== 'undefined' && document.hidden) {
          scheduleNext(8000);
          return;
        }
        const res = await fetchTempleSkillState();
        if (stopped || !active || !mountedRef.current) return;
        if (!res) {
          backoffMs = Math.min(20_000, backoffMs * 2);
          scheduleNext(backoffMs);
          return;
        }
        backoffMs = 5000;
        ingestEvents(res.events);
        ingestSeals(res.seals);
        scheduleNext(backoffMs);
      };
      void poll();
      return () => {
        stopped = true;
        active = false;
        unsubFirestore?.();
        if (pollTimer !== null) window.clearTimeout(pollTimer);
      };
    }

    return () => {
      active = false;
      unsubFirestore?.();
      if (pollTimer !== null) window.clearTimeout(pollTimer);
    };
  }, [syncTransportMode]);

  // Execute one of the 3 combat skills locally + broadcast to all clients in same server
  const handleExecuteCombatSkill = useCallback(
    async (skillId: TempleCombatSkillId, target?: SkillTargetCandidate) => {
      const def = TEMPLE_COMBAT_SKILLS.find((s) => s.id === skillId);
      if (!def) return;

      if (actionsBlockedReason) {
        showToast(actionsBlockedReason);
        setPendingCombatSkill(null);
        return;
      }
      if (isBusy) return;
      if (progressRef.current.meritPoints < def.cost) {
        showToast(
          `Chưa đủ Công Đức để dùng "${def.name}" (cần ${def.cost} Công Đức).`
        );
        return;
      }
      if (def.requiresTarget && !target) {
        setPendingCombatSkill(skillId);
        return;
      }

      setPendingCombatSkill(null);
      setIsBusy(true);

      const eventId = `sk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      processedSkillEventsRef.current.add(eventId);
      const now = Date.now();
      const homeSeat = getSeatById(currentSeatIdRef.current);
      const sanskritText =
        skillId === 'chant'
          ? TEMPLE_SANSKRIT_CHANTS[Math.floor(Math.random() * TEMPLE_SANSKRIT_CHANTS.length)]
          : '';

      // Deduct merit cost immediately
      setProgress((prev) => ({
        ...prev,
        meritPoints: Math.max(0, prev.meritPoints - def.cost),
      }));

      // Broadcast event to other devices (non-blocking)
      void publishTempleSkillEvent({
        eventId,
        casterClientId: clientId,
        casterName: effectiveDharmaName,
        serverId: currentServerIdRef.current,
        skill: skillId,
        targetClientId: target ? target.clientId : 'all',
        targetName: target ? target.name : 'Toàn server',
        sanskritText,
        durationMs: def.durationMs,
      }).catch(() => {
        // Ignore broadcast errors in offline/fallback modes
      });

      try {
        if (skillId === 'splash' && target) {
          const startX = devoteePosRef.current.x;
          const startY = devoteePosRef.current.y;
          const pourDir: 'left' | 'right' = startX <= target.x ? 'right' : 'left';
          const standX = Math.max(130, Math.min(950, target.x + (pourDir === 'right' ? -52 : 52)));
          const standY = Math.max(850, Math.min(1320, target.y + 14));
          const goDir: 'up' | 'down' = standY < startY ? 'up' : 'down';

          setDevotee((prev) => ({
            ...prev,
            label: `Tạt nước ${target.name}`,
          }));
          await walkDevotee(standX, standY, goDir, 8, 'bucketCarry', pourDir);
          if (!mountedRef.current) return;

          setDevotee((prev) => ({
            ...prev,
            pose: 'bucketPour',
            facing: 'down',
            pourDir,
            onCenserMat: true,
            label: 'Ào... Ướt rồi!',
          }));
          playTempleSkillSfx('splash', sfxEnabled);
          triggerSplashEffectsOnTarget(target.clientId, def.durationMs, now);
          const splashHit = applyIncomingMeritHit(target.clientId, TEMPLE_SPLASH_PENALTY);
          showToast(
            splashHit.blocked > 0
              ? `🛡️ Giáp bảo hộ của ${target.name} đã chặn ${splashHit.blocked} CĐ từ Tạt nước (-${def.cost} Công Đức)!`
              : `💦 Đã tạt xô nước lên đầu ${target.name} (mục tiêu -${TEMPLE_SPLASH_PENALTY} CĐ · bạn -${def.cost} CĐ)!`,
            4000
          );
          await sleep(880);
          if (!mountedRef.current) return;

          const latestSeat = getSeatById(currentSeatIdRef.current);
          await walkDevotee(
            latestSeat.x,
            latestSeat.y,
            latestSeat.y > standY ? 'down' : 'up',
            8,
            'walk'
          );
          if (mountedRef.current) {
            setDevotee({
              x: latestSeat.x,
              y: latestSeat.y,
              pose: 'sit',
              facing: 'up',
              walkStep: 0,
              xamStep: 0,
              aura: false,
              onCenserMat: false,
            });
          }
          return;
        }

        if (skillId === 'chant' && target) {
          setDevotee((prev) => ({
            ...prev,
            pose: 'chant',
            facing: 'down',
            aura: true,
            xamStep: 0,
            onCenserMat: false,
            label: `Niệm chú: ${target.name}`,
          }));
          showCasterChantBubble(clientId, sanskritText, eventId);
          playTempleSkillSfx('chant', sfxEnabled);
          await sleep(420);
          if (mountedRef.current) {
            triggerStunEffectsOnTarget(target.clientId, def.durationMs, now);
            const chantHit = applyIncomingMeritHit(target.clientId, TEMPLE_CHANT_PENALTY);
            showToast(
              chantHit.blocked > 0
                ? `🛡️ Giáp của ${target.name} chặn ${chantHit.blocked} CĐ · bị -${chantHit.netLoss} CĐ & choáng 10s!`
                : `📿 Đang niệm chú Kim Cô lên ${target.name} (mục tiêu -${TEMPLE_CHANT_PENALTY} CĐ, choáng 10s · bạn -${def.cost} CĐ)!`,
              4200
            );
          }
          for (let s = 1; s <= 12; s += 1) {
            if (!mountedRef.current) return;
            setDevotee((prev) => ({ ...prev, xamStep: s }));
            await sleep(220);
          }
          if (mountedRef.current) {
            setDevotee({
              x: homeSeat.x,
              y: homeSeat.y,
              pose: 'sit',
              facing: 'up',
              walkStep: 0,
              xamStep: 0,
              aura: false,
              onCenserMat: false,
            });
          }
          return;
        }

        if (skillId === 'reconcile') {
          const seal: TempleServerPeaceSeal = {
            serverId: currentServerIdRef.current,
            casterClientId: clientId,
            casterName: effectiveDharmaName,
            durationMs: def.durationMs,
            activatedAtMs: now,
          };
          optimisticSealRef.current = seal;
          setServerPeaceSeals((prev) => [
            ...prev.filter((s) => s.serverId !== seal.serverId),
            seal,
          ]);
          setSkillClockNow(now);

          setDevotee((prev) => ({
            ...prev,
            pose: 'reconcile',
            facing: 'down',
            aura: true,
            onCenserMat: false,
            label: 'Hoà Giải Toàn Server',
          }));
          playTempleSkillSfx('reconcile', sfxEnabled);
          triggerReconcileWave(effectiveDharmaName, eventId);
          launchPetals(24);
          showToast(
            `🕊️ Hoà Giải kích hoạt! Khoá toàn server 30s — sau đó bạn nhận Giáp bảo hộ ${TEMPLE_RECONCILE_SHIELD_VALUE} CĐ trong 10s (-${def.cost} CĐ).`,
            5000
          );
          await sleep(2500);
          if (mountedRef.current) {
            setDevotee({
              x: homeSeat.x,
              y: homeSeat.y,
              pose: 'sit',
              facing: 'up',
              walkStep: 0,
              xamStep: 0,
              aura: false,
              onCenserMat: false,
            });
          }
        }
      } finally {
        if (mountedRef.current) setIsBusy(false);
      }
    },
    [
      actionsBlockedReason,
      applyIncomingMeritHit,
      clientId,
      effectiveDharmaName,
      isBusy,
      launchPetals,
      sfxEnabled,
      showCasterChantBubble,
      showToast,
      sleep,
      triggerReconcileWave,
      triggerSplashEffectsOnTarget,
      triggerStunEffectsOnTarget,
      walkDevotee,
    ]
  );

  const handleSelectCombatSkill = (skillId: TempleCombatSkillId) => {
    const def = TEMPLE_COMBAT_SKILLS.find((s) => s.id === skillId);
    if (!def) return;
    if (actionsBlockedReason) {
      showToast(actionsBlockedReason);
      return;
    }
    if (isBusy) return;
    if (progress.meritPoints < def.cost) {
      showToast(`Chưa đủ Công Đức để dùng "${def.name}" (cần ${def.cost} Công Đức).`);
      return;
    }
    if (def.requiresTarget) {
      setPendingCombatSkill((prev) => (prev === skillId ? null : skillId));
    } else {
      void handleExecuteCombatSkill(skillId);
    }
  };

  // Drive identical walking & ritual animations for other online visitors in the same server
  useEffect(() => {
    const activeIds = new Set(otherOccupants.map((o) => o.clientId));
    const staleIds: string[] = [];
    for (const prevId of Object.keys(remotePrevStateRef.current)) {
      if (!activeIds.has(prevId)) {
        remotePrevStateRef.current[prevId].token += 1;
        remotePrevStateRef.current[prevId].rankToken += 1;
        remoteCeremonyTokensRef.current.delete(prevId);
        delete remotePrevStateRef.current[prevId];
        delete remoteVisualPosRef.current[prevId];
        staleIds.push(prevId);
      }
    }
    if (staleIds.length > 0) {
      setRemoteCeremonyActive(remoteCeremonyTokensRef.current.size > 0);
      setRemoteVisuals((prev) => {
        const next = { ...prev };
        let changed = false;
        for (const sid of staleIds) {
          if (sid in next) {
            delete next[sid];
            changed = true;
          }
        }
        return changed ? next : prev;
      });
      setRemoteRankUpFx((prev) => {
        const next = { ...prev };
        let changed = false;
        for (const sid of staleIds) {
          if (sid in next) {
            delete next[sid];
            changed = true;
          }
        }
        return changed ? next : prev;
      });
      setRemoteMorphHold((prev) => {
        const next = { ...prev };
        let changed = false;
        for (const sid of staleIds) {
          if (sid in next) {
            delete next[sid];
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    }

    const isCancelled = (cid: string, token: number) =>
      !mountedRef.current || remotePrevStateRef.current[cid]?.token !== token;

    const patchRemote = (
      cid: string,
      updater: (curr: DevoteeVisualState) => DevoteeVisualState
    ) => {
      setRemoteVisuals((prev) => {
        const base =
          prev[cid] ||
          ({
            x: remoteVisualPosRef.current[cid]?.x ?? TEMPLE_SEATS[0].x,
            y: remoteVisualPosRef.current[cid]?.y ?? TEMPLE_SEATS[0].y,
            pose: 'sit',
            facing: 'up',
            walkStep: 0,
            xamStep: 0,
            aura: false,
            onCenserMat: false,
          } satisfies DevoteeVisualState);
        return { ...prev, [cid]: updater(base) };
      });
    };

    const walkRemote = async (
      cid: string,
      token: number,
      toX: number,
      toY: number,
      direction: 'up' | 'down',
      steps = 8
    ) => {
      const start = remoteVisualPosRef.current[cid] || { x: toX, y: toY };
      patchRemote(cid, (curr) => ({
        ...curr,
        pose: 'stand',
        facing: direction,
        onCenserMat: false,
      }));
      await sleep(90);

      for (let i = 1; i <= steps; i += 1) {
        if (isCancelled(cid, token)) return;
        const t = i / steps;
        const nextX = start.x + (toX - start.x) * t;
        const nextY = start.y + (toY - start.y) * t;
        remoteVisualPosRef.current[cid] = { x: nextX, y: nextY };
        patchRemote(cid, (curr) => ({
          ...curr,
          x: nextX,
          y: nextY,
          pose: 'walk',
          facing: direction,
          walkStep: i,
          onCenserMat: false,
        }));
        await sleep(80);
      }

      if (!isCancelled(cid, token)) {
        remoteVisualPosRef.current[cid] = { x: toX, y: toY };
      }
    };

    const performRemoteBow = async (
      cid: string,
      token: number,
      times: number,
      onCenserMat: boolean
    ) => {
      const steps: { pose: ChibiPose; duration: number }[] = [
        { pose: 'sit', duration: 130 },
        { pose: 'bowRaise', duration: 230 },
        { pose: 'bowMid', duration: 175 },
        { pose: 'bowDeep', duration: 350 },
        { pose: 'bowMid', duration: 185 },
        { pose: 'sit', duration: 210 },
      ];
      for (let round = 0; round < times; round += 1) {
        for (const step of steps) {
          if (isCancelled(cid, token)) return;
          patchRemote(cid, (curr) => ({
            ...curr,
            pose: step.pose,
            facing: 'up',
            aura: true,
            onCenserMat,
          }));
          await sleep(step.duration);
        }
      }
    };

    const settleRemoteAtSeat = (cid: string, seatId: string) => {
      const seat = getSeatById(seatId);
      remoteVisualPosRef.current[cid] = { x: seat.x, y: seat.y };
      patchRemote(cid, () => ({
        x: seat.x,
        y: seat.y,
        pose: 'sit',
        facing: 'up',
        walkStep: 0,
        xamStep: 0,
        aura: false,
        onCenserMat: false,
      }));
    };

    const runRemoteSeatWalk = (cid: string, seatId: string) => {
      const entry = remotePrevStateRef.current[cid];
      if (!entry) return;
      entry.token += 1;
      const token = entry.token;
      const dest = getSeatById(seatId);
      const startY = remoteVisualPosRef.current[cid]?.y ?? dest.y;
      const direction: 'up' | 'down' = dest.y < startY ? 'up' : 'down';

      void (async () => {
        await walkRemote(cid, token, dest.x, dest.y, direction, 8);
        if (!isCancelled(cid, token)) {
          settleRemoteAtSeat(cid, seatId);
        }
      })();
    };

    const runRemoteRitual = (
      cid: string,
      seatId: string,
      action: TemplePresenceAction,
      displayName?: string
    ) => {
      const entry = remotePrevStateRef.current[cid];
      if (!entry) return;
      entry.token += 1;
      const token = entry.token;
      const homeSeat = getSeatById(seatId);

      // Cancel any previous ceremony light FX owned by this caster if they switch action
      if (action !== 'ceremony' && remoteCeremonyTokensRef.current.delete(cid)) {
        setRemoteCeremonyActive(remoteCeremonyTokensRef.current.size > 0);
      }

      void (async () => {
        if (action === 'bow') {
          await walkRemote(cid, token, TEMPLE_POINTS.bow.x, TEMPLE_POINTS.bow.y, 'up', 7);
          if (isCancelled(cid, token)) return;
          patchRemote(cid, (curr) => ({
            ...curr,
            pose: 'sit',
            facing: 'up',
            aura: true,
            onCenserMat: true,
          }));
          await performRemoteBow(cid, token, 3, true);
          if (isCancelled(cid, token)) return;
          const latestSeat = getSeatById(remotePrevStateRef.current[cid]?.seatId || homeSeat.id);
          await walkRemote(cid, token, latestSeat.x, latestSeat.y, 'down', 7);
          if (!isCancelled(cid, token)) settleRemoteAtSeat(cid, latestSeat.id);
          return;
        }

        if (action === 'ceremony') {
          // Shared Đại Lễ Cầu An light FX for everyone in the same server — NO bell sound for viewers
          remoteCeremonyTokensRef.current.set(cid, token);
          setRemoteCeremonyActive(true);
          burstSmoke(12);
          launchLotuses(7, TEMPLE_POINTS.bow.x, TEMPLE_POINTS.bow.y - 110);
          launchPetals(28);
          if (displayName) {
            showToast(`✨ ${displayName} đang phát động Đại Lễ Cầu An · Mọi người cùng lạy tại chỗ`, 4200);
          }
          try {
            await walkRemote(cid, token, TEMPLE_POINTS.bow.x, TEMPLE_POINTS.bow.y, 'up', 7);
            if (isCancelled(cid, token)) return;
            patchRemote(cid, (curr) => ({
              ...curr,
              pose: 'sit',
              facing: 'up',
              aura: true,
              onCenserMat: true,
            }));
            await performRemoteBow(cid, token, 3, true);
            if (isCancelled(cid, token)) return;
            const latestSeat = getSeatById(remotePrevStateRef.current[cid]?.seatId || homeSeat.id);
            await walkRemote(cid, token, latestSeat.x, latestSeat.y, 'down', 7);
            if (!isCancelled(cid, token)) settleRemoteAtSeat(cid, latestSeat.id);
          } finally {
            if (remoteCeremonyTokensRef.current.get(cid) === token) {
              remoteCeremonyTokensRef.current.delete(cid);
              if (mountedRef.current) {
                setRemoteCeremonyActive(remoteCeremonyTokensRef.current.size > 0);
              }
            }
          }
          return;
        }

        if (action === 'incense') {
          await walkRemote(cid, token, TEMPLE_POINTS.offer.x, TEMPLE_POINTS.offer.y, 'up', 9);
          if (isCancelled(cid, token)) return;
          patchRemote(cid, (curr) => ({ ...curr, pose: 'stand', facing: 'up', aura: true, onCenserMat: true }));
          await sleep(220);
          if (isCancelled(cid, token)) return;
          patchRemote(cid, (curr) => ({ ...curr, pose: 'incensePrep', onCenserMat: true }));
          await sleep(420);
          if (isCancelled(cid, token)) return;
          patchRemote(cid, (curr) => ({ ...curr, pose: 'incenseOffer', onCenserMat: true }));
          await sleep(580);
          if (isCancelled(cid, token)) return;
          patchRemote(cid, (curr) => ({ ...curr, pose: 'incensePrep', onCenserMat: true }));
          await sleep(320);
          if (isCancelled(cid, token)) return;
          patchRemote(cid, (curr) => ({ ...curr, pose: 'stand', onCenserMat: true }));
          await sleep(220);
          if (isCancelled(cid, token)) return;
          const latestSeat = getSeatById(remotePrevStateRef.current[cid]?.seatId || homeSeat.id);
          await walkRemote(cid, token, latestSeat.x, latestSeat.y, 'down', 9);
          if (!isCancelled(cid, token)) settleRemoteAtSeat(cid, latestSeat.id);
          return;
        }

        if (action === 'lotus') {
          patchRemote(cid, (curr) => ({
            ...curr,
            x: homeSeat.x,
            y: homeSeat.y,
            pose: 'bowRaise',
            facing: 'up',
            aura: true,
            onCenserMat: false,
          }));
          await sleep(460);
          await performRemoteBow(cid, token, 1, false);
          if (isCancelled(cid, token)) return;
          await sleep(850);
          if (!isCancelled(cid, token)) settleRemoteAtSeat(cid, homeSeat.id);
          return;
        }

        if (action === 'tapMo') {
          patchRemote(cid, (curr) => ({
            ...curr,
            x: homeSeat.x,
            y: homeSeat.y,
            pose: 'bowRaise',
            facing: 'up',
            aura: true,
            onCenserMat: false,
          }));
          await sleep(600);
          if (!isCancelled(cid, token)) settleRemoteAtSeat(cid, homeSeat.id);
          return;
        }

        if (action === 'xam') {
          for (let step = 0; step <= 60; step += 1) {
            if (isCancelled(cid, token)) return;
            patchRemote(cid, (curr) => ({
              ...curr,
              x: homeSeat.x,
              y: homeSeat.y,
              pose: 'xam',
              facing: 'up',
              xamStep: step,
              aura: true,
              onCenserMat: false,
            }));
            await sleep(180);
          }
          if (!isCancelled(cid, token)) settleRemoteAtSeat(cid, homeSeat.id);
        }
      })();
    };

    const runRemoteRankUp = (
      cid: string,
      oldOutfit: { robe: ChibiRobeVariant; haloTier: ChibiHaloTier; nameTheme: DharmaNameTheme },
      newRobe: string
    ) => {
      const entry = remotePrevStateRef.current[cid];
      if (!entry) return;
      entry.rankToken += 1;
      const rToken = entry.rankToken;
      const newRankDef = getRankByRobe(newRobe);
      const theme = getRankAuraTheme(newRobe);
      const label = newRankDef?.label || 'Phẩm trật mới';

      setRemoteMorphHold((prev) => ({ ...prev, [cid]: oldOutfit }));
      setRemoteRankUpFx((prev) => ({ ...prev, [cid]: { theme, label } }));

      registerTimeout(() => {
        if (!mountedRef.current || remotePrevStateRef.current[cid]?.rankToken !== rToken) return;
        setRemoteMorphHold((prev) => {
          if (!(cid in prev)) return prev;
          const next = { ...prev };
          delete next[cid];
          return next;
        });
      }, 480);

      registerTimeout(() => {
        if (!mountedRef.current || remotePrevStateRef.current[cid]?.rankToken !== rToken) return;
        setRemoteRankUpFx((prev) => {
          if (!(cid in prev)) return prev;
          const next = { ...prev };
          delete next[cid];
          return next;
        });
      }, 2650);
    };

    for (const occ of otherOccupants) {
      const cid = occ.clientId;
      const nextAction = sanitizeTempleAction(occ.action);
      const nextSeatId = occ.seatId;
      const nextRobe: ChibiRobeVariant = isValidRobe(occ.robe) ? occ.robe : 'khachVangLai';
      const nextHaloTier: ChibiHaloTier = isValidHaloTier(occ.haloTier) ? occ.haloTier : 'none';
      const nextNameTheme: DharmaNameTheme = isValidNameTheme(occ.nameTheme)
        ? occ.nameTheme
        : 'default';
      const prevEntry = remotePrevStateRef.current[cid];

      if (!prevEntry) {
        const seat = getSeatById(nextSeatId);
        remoteVisualPosRef.current[cid] = { x: seat.x, y: seat.y };
        remotePrevStateRef.current[cid] = {
          seatId: nextSeatId,
          action: nextAction,
          robe: nextRobe,
          haloTier: nextHaloTier,
          nameTheme: nextNameTheme,
          token: 0,
          rankToken: 0,
        };
        settleRemoteAtSeat(cid, nextSeatId);
        if (nextAction !== 'sit') {
          runRemoteRitual(cid, nextSeatId, nextAction, occ.displayName);
        }
        continue;
      }

      const prevRankLvl = getRankByRobe(prevEntry.robe)?.level ?? 1;
      const nextRankLvl = getRankByRobe(nextRobe)?.level ?? 1;
      if (nextRankLvl > prevRankLvl) {
        const oldRobeVariant: ChibiRobeVariant = isValidRobe(prevEntry.robe)
          ? prevEntry.robe
          : 'khachVangLai';
        runRemoteRankUp(
          cid,
          {
            robe: oldRobeVariant,
            haloTier: prevEntry.haloTier,
            nameTheme: prevEntry.nameTheme,
          },
          nextRobe
        );
      }
      prevEntry.robe = nextRobe;
      prevEntry.haloTier = nextHaloTier;
      prevEntry.nameTheme = nextNameTheme;

      const seatChanged = prevEntry.seatId !== nextSeatId;
      const actionChanged = prevEntry.action !== nextAction;
      if (!seatChanged && !actionChanged) continue;

      const previousAction = prevEntry.action;
      prevEntry.seatId = nextSeatId;
      prevEntry.action = nextAction;

      if (actionChanged && nextAction !== 'sit') {
        runRemoteRitual(cid, nextSeatId, nextAction, occ.displayName);
      } else if (seatChanged && nextAction === 'sit') {
        runRemoteSeatWalk(cid, nextSeatId);
      } else if (actionChanged && nextAction === 'sit') {
        if (previousAction === 'xam' || previousAction === 'tapMo') {
          prevEntry.token += 1;
          settleRemoteAtSeat(cid, nextSeatId);
        }
        // For walk/censer rituals ('bow', 'incense', 'lotus', 'ceremony'), let the active walk-back complete naturally
      }
    }
  }, [otherOccupants, registerTimeout, sleep, burstSmoke, launchLotuses, launchPetals, showToast]);

  // Smooth synchronized in-place bowing cycle for non-casters during Đại Lễ Cầu An
  useEffect(() => {
    if (!companionsBowing && !remoteCeremonyActive) {
      setCeremonyAutoBowPose('sit');
      return;
    }
    let cancelled = false;
    const steps: Array<{ pose: ChibiPose; duration: number }> = [
      { pose: 'bowRaise', duration: 190 },
      { pose: 'bowMid', duration: 180 },
      { pose: 'bowDeep', duration: 360 },
      { pose: 'bowMid', duration: 190 },
      { pose: 'sit', duration: 240 },
    ];
    void (async () => {
      let idx = 0;
      while (!cancelled && mountedRef.current) {
        const step = steps[idx % steps.length];
        setCeremonyAutoBowPose(step.pose);
        idx += 1;
        await sleep(step.duration);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [companionsBowing, remoteCeremonyActive, sleep]);

  const currentServerInfo = useMemo(() => getServerById(currentServerId), [currentServerId]);
  const currentServerOccupantCount = Math.max(1, sameServerOccupants.length);
  const totalTempleOccupantCount = Math.max(currentServerOccupantCount, occupants.length);
  const currentSeat = useMemo(() => getSeatById(currentSeatId), [currentSeatId]);

  const devoteeScale = getPerspectiveScale(devotee.y);
  const devoteeWidthPct = (124 / TEMPLE_STAGE_WIDTH) * 100 * devoteeScale;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      {/* Header Bar */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-amber-400/35">
        <div className="flex items-start gap-4">
          <img
            src={TEMPLE_ASSETS.avatarText}
            alt="Biểu tượng An Lạc Tự"
            referrerPolicy="no-referrer"
            className="w-14 h-14 sm:w-16 sm:h-16 rounded-full object-cover border-2 border-amber-400/70 shrink-0 shadow-[0_0_24px_rgba(251,191,36,0.28)]"
          />
          <div>
            <p className="text-xs uppercase tracking-widest text-amber-300 font-semibold">
              An Lạc Tự · Không gian Chùa Ảo D25B
            </p>
            <h1 className="mt-1 font-heading text-2xl sm:text-4xl font-bold text-slate-50">
              Đi chùa online — Lạy Phật &amp; Cầu nguyện
            </h1>
          </div>
        </div>

        {/* Audio Quick Toggles */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSfxEnabled((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              sfxEnabled
                ? 'bg-[#2A100A] border-amber-400/60 text-amber-200 hover:bg-[#3A170E]'
                : 'bg-[#0E1525] border-slate-700 text-slate-400 hover:text-slate-200'
            }`}
          >
            {sfxEnabled ? (
              <Volume2 className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>{sfxEnabled ? 'Chuông mõ: Bật' : 'Chuông mõ: Tắt'}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              setActiveTrackId((prev) =>
                prev === 'none' ? 'music1' : prev === 'music1' ? 'music2' : 'none'
              )
            }
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              activeTrackId !== 'none'
                ? 'bg-amber-500/15 border-amber-400 text-amber-200'
                : 'bg-[#0E1525] border-slate-700 text-slate-300 hover:border-amber-400/50 hover:text-amber-200'
            }`}
          >
            <Music className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span>
              {activeTrackId === 'none'
                ? 'Bật nhạc thiền'
                : activeTrackId === 'music1'
                  ? 'Nhạc: Thiền trà'
                  : 'Nhạc: Chuông chiều'}
            </span>
          </button>
        </div>
      </header>

      {/* Main 2-Column Sanctuary Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* LEFT COLUMN: Visual Interactive Sanctuary Stage + IP Seating Strip */}
        <section
          aria-label="Chánh điện An Lạc Tự"
          className="lg:col-span-6 w-full flex flex-col items-center gap-3"
        >
          <div className="relative w-full max-w-[540px] aspect-[1080/1480] rounded-xl overflow-hidden border-2 border-amber-400/65 bg-[#200805] shadow-[0_24px_60px_-18px_rgba(245,158,11,0.35)] select-none">
            {/* Sanctuary Background */}
            <img
              src={TEMPLE_ASSETS.bg}
              alt="Chánh điện An Lạc Tự với tượng Phật vàng trang nghiêm"
              referrerPolicy="no-referrer"
              className="absolute inset-x-0 top-0 w-full h-auto max-w-none pointer-events-none"
            />

            {/* Top HUD Overlay */}
            <div className="pointer-events-none absolute inset-x-3 top-3 z-20 flex items-start justify-between gap-2">
              <div className="px-3 py-2 rounded-md bg-gradient-to-b from-[#7D1610]/95 to-[#440905]/95 border border-amber-400/80 shadow-lg">
                <p className="font-heading text-xs sm:text-sm font-bold tracking-wider text-amber-200 uppercase">
                  An Lạc Tự · {currentServerInfo.shortLabel}
                </p>
                <p className="text-[10px] sm:text-[11px] italic text-amber-100/90">
                  {currentServerInfo.isBackup ? currentServerInfo.subtitle : 'Tâm an · vạn sự lành'}
                </p>
              </div>

              <div className="px-3 py-2 rounded-md bg-[#2A0B06]/88 border border-amber-400/65 text-right shadow-lg backdrop-blur-xs">
                <p className="text-[11px] sm:text-xs font-semibold text-amber-200 tabular-nums">
                  {progress.bows} lạy · {progress.incense} hương · {progress.lanterns} đèn
                </p>
                <p className="text-[10px] sm:text-[11px] text-amber-100/90 tabular-nums">
                  Phẩm trật: {currentRank.label} ({progress.meritPoints} công đức)
                </p>
              </div>
            </div>

            {/* Grand Ceremony Sunrays & Halo around Buddha Focus (shared visually across same server) */}
            {(raysActive || remoteCeremonyActive) && (
              <img
                src={TEMPLE_ASSETS.fx.rays}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                style={{
                  left: `${(TEMPLE_POINTS.focus.x / TEMPLE_STAGE_WIDTH) * 100}%`,
                  top: '0%',
                  width: '74%',
                }}
                className="pointer-events-none absolute z-[3] h-auto temple-rays-aura"
              />
            )}

            {(haloActive || remoteCeremonyActive) && (
              <img
                src={TEMPLE_ASSETS.fx.halo}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                style={{
                  left: `${(TEMPLE_POINTS.focus.x / TEMPLE_STAGE_WIDTH) * 100}%`,
                  top: `${(TEMPLE_POINTS.focus.y / TEMPLE_STAGE_HEIGHT) * 100}%`,
                  width: '62%',
                }}
                className="pointer-events-none absolute z-[4] aspect-square object-contain temple-halo-aura"
              />
            )}

            {/* Altar Candle Glows */}
            {ALTAR_GLOWS.map((g, idx) => (
              <span
                key={idx}
                aria-hidden="true"
                style={{
                  left: `${(g.x / TEMPLE_STAGE_WIDTH) * 100}%`,
                  top: `${(g.y / TEMPLE_STAGE_HEIGHT) * 100}%`,
                  width: '4.5%',
                  height: '3.2%',
                }}
                className="pointer-events-none absolute z-[5] rounded-full bg-[radial-gradient(circle,rgba(255,244,190,0.95)_0%,rgba(255,180,60,0.5)_50%,transparent_75%)] temple-candle-glow"
              />
            ))}

            {/* Incense Censer Rising Smoke */}
            <div
              aria-hidden="true"
              style={{
                left: `${(TEMPLE_POINTS.censerMouth.x / TEMPLE_STAGE_WIDTH) * 100}%`,
                top: `${(TEMPLE_POINTS.censerMouth.y / TEMPLE_STAGE_HEIGHT) * 100}%`,
              }}
              className="pointer-events-none absolute z-[12]"
            >
              {smokePuffs.map((puff) => (
                <span
                  key={puff.id}
                  style={
                    {
                      width: `${puff.sizePx}px`,
                      height: `${puff.sizePx}px`,
                      marginLeft: `-${puff.sizePx / 2}px`,
                      marginTop: `-${puff.sizePx / 2}px`,
                      animationDelay: `${puff.delayMs}ms`,
                      '--smoke-dx': `${puff.dx}px`,
                    } as React.CSSProperties
                  }
                  className="absolute rounded-full bg-[radial-gradient(circle,rgba(255,248,230,0.55)_0%,rgba(235,220,195,0.2)_55%,transparent_75%)] blur-[2px] temple-smoke-puff"
                />
              ))}
            </div>

            {/* Interactive Perspective Brown Floor Cushions ("Đệm ngồi màu đà", avoiding pillars & red carpet) */}
            {TEMPLE_SEATS.map((seat) => {
              const s = getPerspectiveScale(seat.y);
              const cushionWidthPct = (114 / TEMPLE_STAGE_WIDTH) * 100 * s;
              const isMine = seat.id === currentSeatId;
              const occupant = otherOccupants.find((o) => o.seatId === seat.id);
              const disabled = isBusy || Boolean(occupant);

              return (
                <button
                  key={seat.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => void handleSelectSeat(seat)}
                  title={
                    occupant
                      ? `${occupant.displayName} (IP ${occupant.maskedIp}) đang ngồi ở đây`
                      : isMine
                        ? `${seat.label} · Vị trí hiện tại của bạn`
                        : `Nhấn để ngồi vào ${seat.label}`
                  }
                  style={{
                    left: `${(seat.x / TEMPLE_STAGE_WIDTH) * 100}%`,
                    top: `${(seat.y / TEMPLE_STAGE_HEIGHT) * 100}%`,
                    width: `${cushionWidthPct}%`,
                    transform: 'translate(-50%, -78%)',
                  }}
                  className={`group absolute z-[7] transition-transform duration-150 focus:outline-none ${
                    occupant
                      ? 'cursor-not-allowed'
                      : isMine
                        ? 'cursor-default'
                        : 'cursor-pointer hover:scale-110 focus-visible:ring-2 focus-visible:ring-amber-300 rounded-md'
                  }`}
                >
                  <BrownFloorCushion2D
                    highlighted={isMine}
                    className="w-full h-auto block group-hover:brightness-110 transition-all"
                  />
                </button>
              );
            })}

            {/* Interactive Thùng Công Đức Wooden Merit Box Fixture on Right Sanctuary Floor */}
            <button
              type="button"
              onClick={() => setIsMeritBoxOpen(true)}
              title="Mở Thùng Công Đức (Quét QR gieo duyên)"
              aria-label="Mở Thùng Công Đức"
              className="group absolute bottom-4 right-3 z-[20] flex flex-col items-center gap-0.5 px-2.5 py-2 rounded-xl border border-amber-400/75 bg-gradient-to-b from-[#6C140C]/95 to-[#3D0906]/95 hover:from-[#861910] hover:to-[#4B0C08] shadow-[0_10px_24px_rgba(0,0,0,0.75)] transition-transform hover:-translate-y-0.5 cursor-pointer"
            >
              <Coins className="w-5 h-5 text-amber-300 group-hover:scale-110 transition-transform" />
              <span className="text-[10px] font-bold tracking-wide text-amber-200 whitespace-nowrap">
                Thùng Công Đức
              </span>
            </button>

            {/* Unified Y-Depth-Sorted Sanctuary Character Layer (back-to-front perspective: smaller y behind, larger y in front) */}
            <div className="pointer-events-none absolute inset-0 z-[10]">
              {/* Ambient Temple Companions on Back Sanctuary Cushions (Also targetable for solo combat skill testing!) */}
              {AMBIENT_COMPANIONS.map((comp) => {
                const s = getPerspectiveScale(comp.y);
                const wPct = (92 / TEMPLE_STAGE_WIDTH) * 100 * s * comp.scale;
                const isCompWet = (wetUntilByTarget[comp.id] || 0) > skillClockNow;
                const isCompSplash = (splashBurstByTarget[comp.id] || 0) > skillClockNow;
                const isCompStunned = (stunUntilByTarget[comp.id] || 0) > skillClockNow;
                const isCompPulse = (chantPulseByTarget[comp.id] || 0) > skillClockNow;
                const compStunLeft = isCompStunned
                  ? Math.ceil(((stunUntilByTarget[comp.id] || 0) - skillClockNow) / 1000)
                  : 0;
                const compTargetMode = pendingCombatSkill !== null;
                return (
                  <div
                    key={comp.id}
                    style={{
                      left: `${(comp.x / TEMPLE_STAGE_WIDTH) * 100}%`,
                      top: `${(comp.y / TEMPLE_STAGE_HEIGHT) * 100}%`,
                      width: `${wPct}%`,
                      transform: 'translate(-50%, -100%)',
                      zIndex: Math.round(comp.y * 10),
                    }}
                    className="pointer-events-none absolute"
                  >
                    {isCompPulse && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute left-1/2 top-1/2 w-[140%] aspect-square rounded-full border-2 border-amber-300/85 temple-chant-ring"
                      />
                    )}
                    {compTargetMode && (
                      <button
                        type="button"
                        onClick={() =>
                          void handleExecuteCombatSkill(pendingCombatSkill, {
                            clientId: comp.id,
                            name: comp.label,
                            x: comp.x,
                            y: comp.y,
                            isCompanion: true,
                          })
                        }
                        title={`Chọn ${comp.label} làm mục tiêu`}
                        className="pointer-events-auto group/tgt absolute left-1/2 top-1/2 w-[124%] h-[112%] -translate-x-1/2 -translate-y-1/2 z-30 rounded-full cursor-pointer focus:outline-none"
                      >
                        <span
                          aria-hidden="true"
                          className="absolute left-1/2 top-1/2 w-full h-full rounded-full border-2 border-dashed border-amber-300 bg-amber-400/12 group-hover/tgt:bg-amber-400/28 temple-target-pulse"
                        />
                        <span className="absolute -bottom-3 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-amber-500 text-slate-950 text-[9px] font-bold whitespace-nowrap shadow">
                          Chọn
                        </span>
                      </button>
                    )}
                    <div className="absolute -top-4 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-0.5 pointer-events-none">
                      {isCompStunned && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/95 text-slate-950 text-[8px] font-bold whitespace-nowrap shadow">
                          💫 Choáng {compStunLeft}s
                        </span>
                      )}
                      <DharmaNameplate
                        name={comp.label}
                        theme={comp.nameTheme}
                        className="scale-90 origin-bottom max-w-[116px]"
                      />
                    </div>
                    <TempleChibiCharacter
                      pose={
                        (companionsBowing || remoteCeremonyActive) && !isCompStunned
                          ? ceremonyAutoBowPose
                          : 'sit'
                      }
                      robe={comp.robe}
                      hair={comp.hair}
                      haloTier={comp.haloTier}
                      seatBase="cushion"
                      isWet={isCompWet}
                      splashBurst={isCompSplash}
                      isStunned={isCompStunned}
                      isReconciled={Boolean(activePeaceSeal && sealRemainingSec > 0)}
                      className="w-full h-auto block"
                    />
                  </div>
                );
              })}

              {/* Other Simultaneous Online Visitors — Y-sorted with pink lotus & live actions */}
              {otherOccupants.map((occ) => {
                const seat = getSeatById(occ.seatId);
                const vis = remoteVisuals[occ.clientId] || {
                  x: seat.x,
                  y: seat.y,
                  pose: 'sit' as ChibiPose,
                  facing: 'up' as const,
                  walkStep: 0,
                  xamStep: 0,
                  aura: false,
                  onCenserMat: false,
                };
                const s = getPerspectiveScale(vis.y);
                const wPct = (124 / TEMPLE_STAGE_WIDTH) * 100 * s;
                const holdOutfit = remoteMorphHold[occ.clientId];
                const robeVariant = holdOutfit
                  ? holdOutfit.robe
                  : isValidRobe(occ.robe)
                    ? occ.robe
                    : 'khachVangLai';
                const hairStyle = isValidHair(occ.hair) ? occ.hair : 'monk';
                const occHaloTier = holdOutfit
                  ? holdOutfit.haloTier
                  : isValidHaloTier(occ.haloTier)
                    ? occ.haloTier
                    : 'none';
                const occTheme = holdOutfit
                  ? holdOutfit.nameTheme
                  : isValidNameTheme(occ.nameTheme)
                    ? occ.nameTheme
                    : 'default';
                const rankFx = remoteRankUpFx[occ.clientId];
                const isOccWet = (wetUntilByTarget[occ.clientId] || 0) > skillClockNow;
                const isOccSplash = (splashBurstByTarget[occ.clientId] || 0) > skillClockNow;
                const isOccStunned = (stunUntilByTarget[occ.clientId] || 0) > skillClockNow;
                const effectivePose =
                  (companionsBowing || remoteCeremonyActive) &&
                  vis.pose === 'sit' &&
                  !vis.onCenserMat &&
                  !isOccStunned
                    ? ceremonyAutoBowPose
                    : vis.pose;
                const isOccPulse = (chantPulseByTarget[occ.clientId] || 0) > skillClockNow;
                const occStunLeft = isOccStunned
                  ? Math.ceil(((stunUntilByTarget[occ.clientId] || 0) - skillClockNow) / 1000)
                  : 0;
                const occBubble = chantBubbleByCaster[occ.clientId];
                const isOccSealed = Boolean(
                  activePeaceSeal &&
                    sealRemainingSec > 0 &&
                    activePeaceSeal.casterClientId !== occ.clientId
                );
                const occShield = activeShieldByCaster[occ.clientId] || null;
                const occShieldBurst = shieldBlockBurstByTarget[occ.clientId];
                const isOccShieldBurst = Boolean(occShieldBurst && occShieldBurst.until > skillClockNow);
                const occTargetMode = pendingCombatSkill !== null;
                return (
                  <div
                    key={occ.clientId}
                    style={{
                      left: `${(vis.x / TEMPLE_STAGE_WIDTH) * 100}%`,
                      top: `${(vis.y / TEMPLE_STAGE_HEIGHT) * 100}%`,
                      width: `${wPct}%`,
                      transform: 'translate(-50%, -100%)',
                      zIndex:
                        Math.round(vis.y * 10) +
                        (vis.onCenserMat || vis.pose === 'walk' || vis.pose === 'bucketCarry' ? 2 : 0),
                    }}
                    className="pointer-events-none absolute group"
                  >
                    {rankFx && <RankUpLightAura theme={rankFx.theme} />}
                    {isOccPulse && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute left-1/2 top-1/2 w-[140%] aspect-square rounded-full border-2 border-amber-300/85 temple-chant-ring"
                      />
                    )}
                    {isOccShieldBurst && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute left-1/2 top-1/2 w-[135%] aspect-square rounded-full border-4 border-yellow-300/95 temple-shield-block"
                      />
                    )}
                    {vis.aura && (
                      <img
                        src={TEMPLE_ASSETS.fx.sparkle}
                        alt=""
                        aria-hidden="true"
                        referrerPolicy="no-referrer"
                        className="absolute -inset-3 w-[calc(100%+24px)] h-[calc(100%+24px)] object-contain opacity-85 animate-pulse"
                      />
                    )}
                    {occTargetMode && (
                      <button
                        type="button"
                        onClick={() =>
                          void handleExecuteCombatSkill(pendingCombatSkill, {
                            clientId: occ.clientId,
                            name: occ.displayName,
                            x: vis.x,
                            y: vis.y,
                            isCompanion: false,
                          })
                        }
                        title={`Chọn ${occ.displayName} làm mục tiêu`}
                        className="pointer-events-auto group/tgt absolute left-1/2 top-1/2 w-[124%] h-[112%] -translate-x-1/2 -translate-y-1/2 z-30 rounded-full cursor-pointer focus:outline-none"
                      >
                        <span
                          aria-hidden="true"
                          className="absolute left-1/2 top-1/2 w-full h-full rounded-full border-2 border-dashed border-amber-300 bg-amber-400/12 group-hover/tgt:bg-amber-400/28 temple-target-pulse"
                        />
                        <span className="absolute -bottom-3 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px] font-bold whitespace-nowrap shadow">
                          Chọn
                        </span>
                      </button>
                    )}
                    {occBubble && (
                      <div
                        key={occBubble.key}
                        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 z-30 w-44 rounded-lg border-2 border-amber-300 bg-[#FFF8E7] px-2.5 py-1.5 text-center text-[#5C1A0C] shadow-xl temple-chant-bubble"
                      >
                        <p className="text-[10px] font-bold leading-snug tracking-wide">
                          {occBubble.text}
                        </p>
                      </div>
                    )}
                    <div className="absolute -top-6 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-0.5 pointer-events-none">
                      {rankFx ? (
                        <span
                          style={{
                            borderColor: rankFx.theme.ring,
                            color: rankFx.theme.labelText,
                          }}
                          className="px-2 py-0.5 rounded bg-[#2B0A05]/92 border text-[9px] font-bold whitespace-nowrap shadow-lg"
                        >
                          ✨ Thăng cấp: {rankFx.label}
                        </span>
                      ) : isOccShieldBurst && occShieldBurst ? (
                        <span className="px-1.5 py-0.5 rounded bg-yellow-400 text-slate-950 text-[9px] font-bold whitespace-nowrap shadow">
                          🛡️ Chặn -{occShieldBurst.blocked} CĐ
                        </span>
                      ) : isOccStunned ? (
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/95 text-slate-950 text-[9px] font-bold whitespace-nowrap shadow">
                          💫 Choáng {occStunLeft}s
                        </span>
                      ) : occShield ? (
                        <span className="px-1.5 py-0.5 rounded bg-yellow-400/95 border border-yellow-100 text-slate-950 text-[9px] font-bold whitespace-nowrap shadow">
                          🛡️ Giáp {occShield.value} CĐ · {occShield.remainingSec}s
                        </span>
                      ) : null}
                      <DharmaNameplate name={occ.displayName} theme={occTheme} />
                    </div>
                    <div
                      style={
                        rankFx
                          ? ({ '--rank-glow-primary': rankFx.theme.primary } as React.CSSProperties)
                          : undefined
                      }
                      className={rankFx ? 'temple-rankup-morph' : undefined}
                    >
                      <TempleChibiCharacter
                        pose={effectivePose}
                        facing={vis.facing}
                        walkStep={vis.walkStep}
                        xamStep={vis.xamStep}
                        robe={robeVariant}
                        hair={hairStyle}
                        haloTier={occHaloTier}
                        seatBase={vis.onCenserMat ? 'none' : 'lotus'}
                        showHalo={vis.aura || Boolean(rankFx)}
                        showMarker={false}
                        pourDir={vis.pourDir}
                        isWet={isOccWet}
                        splashBurst={isOccSplash}
                        isStunned={isOccStunned}
                        isReconciled={isOccSealed}
                        hasShield={Boolean(occShield)}
                        className="w-full h-auto block drop-shadow-[0_6px_12px_rgba(0,0,0,0.5)]"
                      />
                    </div>
                  </div>
                );
              })}

              {/* Golden Light Pillar FX behind Devotee */}
              {pillarActive && (
                <div
                  aria-hidden="true"
                  style={{
                    left: `${(devotee.x / TEMPLE_STAGE_WIDTH) * 100}%`,
                    bottom: `${100 - (devotee.y / TEMPLE_STAGE_HEIGHT) * 100}%`,
                    width: '18%',
                    height: '58%',
                    zIndex: Math.round(devotee.y * 10) - 1,
                  }}
                  className="pointer-events-none absolute bg-gradient-to-t from-amber-300/45 via-amber-200/20 to-transparent blur-xs temple-pillar-fx"
                />
              )}

              {/* User's 2D Chibi Devotee Character (Y-sorted cleanly with all others, green triangle visible ONLY locally) */}
              {(() => {
                const isLocalSplash = (splashBurstByTarget[clientId] || 0) > skillClockNow;
                const isLocalPulse = (chantPulseByTarget[clientId] || 0) > skillClockNow;
                const localBubble = chantBubbleByCaster[clientId];
                const localShieldBurst = shieldBlockBurstByTarget[clientId];
                const isLocalShieldBurst = Boolean(
                  localShieldBurst && localShieldBurst.until > skillClockNow
                );
                const isLocalAutoBowing =
                  remoteCeremonyActive &&
                  !isBusy &&
                  !isStunnedLocal &&
                  !devotee.onCenserMat &&
                  devotee.pose === 'sit';
                const localDisplayPose = isLocalAutoBowing ? ceremonyAutoBowPose : devotee.pose;
                return (
                  <div
                    style={{
                      left: `${(devotee.x / TEMPLE_STAGE_WIDTH) * 100}%`,
                      top: `${(devotee.y / TEMPLE_STAGE_HEIGHT) * 100}%`,
                      width: `${devoteeWidthPct}%`,
                      transform: 'translate(-50%, -100%)',
                      zIndex:
                        Math.round(devotee.y * 10) +
                        (devotee.onCenserMat ||
                        devotee.pose === 'walk' ||
                        devotee.pose === 'bucketCarry'
                          ? 2
                          : 1),
                    }}
                    className="pointer-events-none absolute"
                  >
                    {localRankUpFx && <RankUpLightAura theme={localRankUpFx.theme} />}
                    {isLocalPulse && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute left-1/2 top-1/2 w-[140%] aspect-square rounded-full border-2 border-amber-300/85 temple-chant-ring"
                      />
                    )}
                    {isLocalShieldBurst && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute left-1/2 top-1/2 w-[135%] aspect-square rounded-full border-4 border-yellow-300/95 temple-shield-block"
                      />
                    )}
                    {devotee.aura && (
                      <img
                        src={TEMPLE_ASSETS.fx.sparkle}
                        alt=""
                        aria-hidden="true"
                        referrerPolicy="no-referrer"
                        className="absolute -inset-3 w-[calc(100%+24px)] h-[calc(100%+24px)] object-contain opacity-85 animate-pulse"
                      />
                    )}
                    {localBubble && (
                      <div
                        key={localBubble.key}
                        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 z-30 w-44 rounded-lg border-2 border-amber-300 bg-[#FFF8E7] px-2.5 py-1.5 text-center text-[#5C1A0C] shadow-xl temple-chant-bubble"
                      >
                        <p className="text-[10px] font-bold leading-snug tracking-wide">
                          {localBubble.text}
                        </p>
                      </div>
                    )}

                    <div className="absolute -top-6 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-0.5 pointer-events-none">
                      {localRankUpFx ? (
                        <span
                          style={{
                            borderColor: localRankUpFx.theme.ring,
                            color: localRankUpFx.theme.labelText,
                          }}
                          className="px-2 py-0.5 rounded bg-[#2B0A05]/95 border text-[9px] font-bold whitespace-nowrap shadow-lg"
                        >
                          ✨ Thăng cấp: {localRankUpFx.label}
                        </span>
                      ) : isLocalShieldBurst && localShieldBurst ? (
                        <span className="px-2 py-0.5 rounded bg-yellow-400 text-slate-950 text-[9px] font-bold whitespace-nowrap shadow">
                          🛡️ Chặn -{localShieldBurst.blocked} CĐ
                        </span>
                      ) : isStunnedLocal ? (
                        <span className="px-2 py-0.5 rounded bg-amber-500/95 text-slate-950 text-[9px] font-bold whitespace-nowrap shadow">
                          💫 Choáng {localStunRemainingSec}s
                        </span>
                      ) : localShield ? (
                        <span className="px-2 py-0.5 rounded bg-yellow-400/95 border border-yellow-100 text-slate-950 text-[9px] font-bold whitespace-nowrap shadow">
                          🛡️ Giáp {localShield.value} CĐ · {localShield.remainingSec}s
                        </span>
                      ) : devotee.label ? (
                        <span className="px-2 py-0.5 rounded bg-[#2B0A05]/90 border border-amber-400/70 text-[9px] font-semibold text-amber-200 whitespace-nowrap shadow">
                          {devotee.label}
                        </span>
                      ) : null}
                      <DharmaNameplate
                        name={effectiveDharmaName}
                        theme={displayedRank.nameTheme}
                        rankLabel={displayedRank.label}
                      />
                    </div>

                    <div
                      style={
                        localRankUpFx
                          ? ({
                              '--rank-glow-primary': localRankUpFx.theme.primary,
                            } as React.CSSProperties)
                          : undefined
                      }
                      className={localRankUpFx ? 'temple-rankup-morph' : undefined}
                    >
                      <TempleChibiCharacter
                        pose={localDisplayPose}
                        facing={devotee.facing}
                        walkStep={devotee.walkStep}
                        xamStep={devotee.xamStep}
                        robe={displayedRank.robe}
                        hair="monk"
                        haloTier={displayedRank.haloTier}
                        seatBase={devotee.onCenserMat ? 'none' : 'lotus'}
                        showHalo={devotee.aura || Boolean(localRankUpFx)}
                        showMarker
                        pourDir={devotee.pourDir}
                        isWet={localWetRemainingSec > 0}
                        splashBurst={isLocalSplash}
                        isStunned={isStunnedLocal}
                        isReconciled={isLockedByReconcile}
                        hasShield={Boolean(localShield)}
                        className="w-full h-auto block drop-shadow-[0_6px_12px_rgba(0,0,0,0.55)]"
                      />
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Flying Offered Lotus Blossoms */}
            {flyingLotuses.map((lotus) => (
              <img
                key={lotus.id}
                src={TEMPLE_ASSETS.fx.lotus}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                style={{
                  left: `${(lotus.x / TEMPLE_STAGE_WIDTH) * 100}%`,
                  top: `${(lotus.y / TEMPLE_STAGE_HEIGHT) * 100}%`,
                  width: '8.5%',
                  animationDelay: `${lotus.delayMs}ms`,
                }}
                className="pointer-events-none absolute z-[16] h-auto temple-lotus-fly drop-shadow-[0_0_12px_rgba(251,191,36,0.9)]"
              />
            ))}

            {/* Falling Lotus Petals */}
            {petals.map((petal) => (
              <img
                key={petal.id}
                src={TEMPLE_ASSETS.fx.petal}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                style={
                  {
                    left: `${petal.leftPct}%`,
                    top: '-6%',
                    width: `${petal.sizePx}px`,
                    animationDelay: `${petal.delayMs}ms`,
                    '--petal-dx': `${petal.dx}px`,
                  } as React.CSSProperties
                }
                className="pointer-events-none absolute z-[17] h-auto temple-petal-fall"
              />
            ))}

            {/* Rising Wish Lanterns */}
            {lanterns.map((lantern) => (
              <div
                key={lantern.id}
                style={{
                  left: `${Math.max(22, Math.min(78, (lantern.x / TEMPLE_STAGE_WIDTH) * 100))}%`,
                  top: `${(lantern.y / TEMPLE_STAGE_HEIGHT) * 100}%`,
                }}
                className="pointer-events-none absolute z-[18] w-44 text-center temple-lantern-rise"
              >
                <div className="relative w-11 h-9 mx-auto">
                  <span
                    aria-hidden="true"
                    className="absolute left-1/2 -top-2.5 w-2.5 h-4 -translate-x-1/2 rounded-full bg-amber-300 blur-[1px]"
                  />
                  <img
                    src={TEMPLE_ASSETS.fx.lotus}
                    alt="Đèn hoa đăng"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain drop-shadow-[0_0_14px_rgba(251,191,36,0.95)]"
                  />
                </div>
                <p className="mt-1 px-2 py-0.5 rounded bg-[#2B0905]/85 border border-amber-400/50 text-[11px] leading-snug italic text-amber-100 shadow-lg line-clamp-2">
                  &ldquo;{lantern.wish}&rdquo;
                </p>
                <p className="text-[10px] font-semibold text-amber-300 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                  — {lantern.author}
                </p>
              </div>
            ))}

            {/* Chanting Scroll Overlay (Thời Kinh) */}
            {chantText && (
              <div className="absolute inset-x-5 top-1/2 -translate-y-1/2 z-[22] rounded-md bg-gradient-to-b from-[#F8EED6] to-[#E6D1A3] text-[#4F1007] border-2 border-[#7D1610] px-5 py-4 shadow-2xl text-center">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[10px] uppercase tracking-[0.25em] font-bold text-[#7D1610]">
                    Thời Kinh
                  </span>
                  <button
                    type="button"
                    onClick={() => setChantText(null)}
                    className="text-[11px] font-semibold text-[#7D1610] hover:underline cursor-pointer"
                  >
                    Đóng
                  </button>
                </div>
                <p className="text-xs sm:text-sm italic leading-relaxed font-medium">
                  {chantText}
                </p>
              </div>
            )}

            {/* Hoà Giải Golden-Jade Sanctuary Wave Burst */}
            {reconcileWaveActive && (
              <div
                key={reconcileWaveActive.key}
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-1/2 z-[19] w-[72%] aspect-square rounded-full border-4 border-amber-300/85 bg-[radial-gradient(circle,rgba(254,240,138,0.34)_0%,rgba(52,211,153,0.22)_46%,transparent_72%)] temple-reconcile-wave"
              />
            )}

            {/* Active Hoà Giải Peace Seal Banner (or Post-Seal 10s Shield Banner) */}
            {activePeaceSeal && sealRemainingSec > 0 ? (
              <div className="pointer-events-none absolute inset-x-3 top-18 z-[20] flex justify-center">
                <div className="px-3 py-1 rounded-md border border-emerald-300/70 bg-[#0B2219]/92 text-[11px] font-semibold text-emerald-100 shadow-lg flex items-center gap-1.5 backdrop-blur-xs">
                  <ShieldBan className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span>
                    Hoà Giải · {activePeaceSeal.casterName} · Còn{' '}
                    <strong className="font-mono text-amber-300 tabular-nums">
                      {sealRemainingSec}s
                    </strong>
                    {activePeaceSeal.casterClientId === clientId ? ' (Miễn trừ bạn)' : ''}
                  </span>
                </div>
              </div>
            ) : primaryActiveShield ? (
              <div className="pointer-events-none absolute inset-x-3 top-18 z-[20] flex justify-center">
                <div className="px-3 py-1 rounded-md border border-yellow-300/85 bg-[#2A2007]/92 text-[11px] font-semibold text-yellow-100 shadow-lg flex items-center gap-1.5 backdrop-blur-xs">
                  <ShieldCheck className="w-3.5 h-3.5 text-yellow-300 shrink-0" />
                  <span>
                    Giáp bảo hộ · {primaryActiveShield.casterName} ·{' '}
                    <strong className="font-mono text-yellow-300 tabular-nums">
                      {primaryActiveShield.value} CĐ
                    </strong>{' '}
                    · Còn{' '}
                    <strong className="font-mono text-yellow-300 tabular-nums">
                      {primaryActiveShield.remainingSec}s
                    </strong>
                  </span>
                </div>
              </div>
            ) : null}

            {/* Bottom Stage Blessing Toast */}
            {toastText && (
              <div className="pointer-events-none absolute inset-x-4 bottom-4 z-[21] flex justify-center">
                <div className="px-3.5 py-2 rounded-lg bg-[#2B0905]/92 border border-amber-400/75 text-xs sm:text-sm font-medium text-amber-100 text-center shadow-xl">
                  {toastText}
                </div>
              </div>
            )}
          </div>

          {/* Compact IP, Seat & Click-to-Switch Server Bar */}
          <div className="w-full max-w-[540px] rounded-xl border border-amber-400/30 bg-[#140C10] px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs">
            <div className="space-y-0.5 min-w-0">
              <p className="text-amber-200 font-medium truncate">
                {currentSeat.label} · IP:{' '}
                <span className="font-mono text-amber-300">{clientIp}</span>
              </p>
              <p className="text-[11px] text-slate-400 truncate">
                Nhấn đệm trống trong điện để đổi chỗ · Tổng {totalTempleOccupantCount} người
              </p>
            </div>

            <div ref={serverMenuRef} className="relative shrink-0">
              <button
                type="button"
                disabled={isBusy || isSwitchingServer}
                onClick={() => setIsServerMenuOpen((prev) => !prev)}
                aria-expanded={isServerMenuOpen}
                aria-haspopup="listbox"
                title="Nhấn để chọn hoặc đổi kênh / server dự phòng"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-amber-400/45 bg-[#241216] hover:bg-amber-500/15 hover:border-amber-400 text-amber-200 font-medium whitespace-nowrap cursor-pointer transition-colors disabled:opacity-60"
              >
                <Users className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span className="text-[11px] font-semibold">
                  {currentServerInfo.shortLabel}
                </span>
                <span className="font-mono text-[11px] tabular-nums text-amber-300">
                  ({currentServerOccupantCount}/{TEMPLE_SERVER_CAPACITY})
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-amber-300 transition-transform ${
                    isServerMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {isServerMenuOpen && (
                <div
                  role="listbox"
                  aria-label="Chọn kênh server Chùa"
                  className="absolute bottom-full right-0 mb-2 w-60 rounded-xl border border-amber-400/55 bg-[#190B0E]/98 shadow-2xl p-1.5 z-30 space-y-1 backdrop-blur-md"
                >
                  <p className="px-2 py-1 text-[10px] uppercase tracking-wider text-amber-300/80 font-semibold border-b border-amber-400/15">
                    Chọn kênh / Server dự phòng
                  </p>
                  {TEMPLE_SERVERS.map((srv) => {
                    const count = serverCounts[srv.id] || 0;
                    const isActive = srv.id === currentServerId;
                    const isFull = count >= TEMPLE_SERVER_CAPACITY;
                    const disabled = isBusy || isSwitchingServer || (!isActive && isFull);

                    return (
                      <button
                        key={srv.id}
                        type="button"
                        role="option"
                        aria-selected={isActive}
                        disabled={disabled}
                        onClick={() => void handleSwitchServer(srv)}
                        className={`w-full px-2.5 py-1.5 rounded-lg flex items-center justify-between gap-2 text-left transition-colors ${
                          isActive
                            ? 'bg-amber-500/20 text-amber-100 cursor-default'
                            : isFull
                              ? 'text-rose-300/70 cursor-not-allowed'
                              : 'text-slate-200 hover:bg-amber-500/15 hover:text-amber-100 cursor-pointer'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold truncate">{srv.name}</p>
                          <p className="text-[10px] text-slate-400 truncate">
                            {isFull && !isActive ? 'Đã kín chỗ' : srv.subtitle}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span
                            className={`font-mono text-[11px] tabular-nums ${
                              isFull
                                ? 'text-rose-300'
                                : isActive
                                  ? 'text-amber-300 font-bold'
                                  : 'text-slate-300'
                            }`}
                          >
                            {count}/{TEMPLE_SERVER_CAPACITY}
                          </span>
                          {isActive && <Check className="w-3.5 h-3.5 text-amber-300" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Compact Per-Server Temple Chat Box (open to signed-in & guests, max 12 latest messages) */}
          <TempleChatBox
            serverId={currentServerId}
            serverName={currentServerInfo.name}
            clientId={clientId}
            dharmaName={effectiveDharmaName}
            nameTheme={displayedRank.nameTheme}
            syncTransportMode={syncTransportMode}
          />
        </section>

        {/* RIGHT COLUMN: Controls, Prayer Form & Devotee Log */}
        <section className="lg:col-span-6 space-y-6">
          {/* Card 1: Phẩm trật Công đức, Pháp danh & Hành lễ trước Tam Bảo */}
          <div className="rounded-xl border border-amber-400/35 bg-gradient-to-b from-[#1B0D12] to-[#0D1320] p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3 border-b border-amber-400/20">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-heading text-lg sm:text-xl font-bold text-slate-50">
                    Hành lễ trước Tam Bảo
                  </h2>
                  <button
                    type="button"
                    onClick={() => setIsRanksModalOpen(true)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-amber-400/45 bg-amber-400/10 hover:bg-amber-400/20 text-[11px] font-semibold text-amber-200 whitespace-nowrap cursor-pointer transition-colors"
                  >
                    <Award className="w-3 h-3 shrink-0" />
                    <span>Bảng 9 phẩm trật</span>
                  </button>
                </div>
                <p className="text-xs text-slate-300">
                  Cấp bậc:{' '}
                  <strong className="text-amber-200">
                    {currentRank.level}. {currentRank.label}
                  </strong>{' '}
                  · {currentRank.robeNote}
                </p>
                {nextRank && (
                  <p className="text-[11px] text-slate-400 font-mono tabular-nums">
                    Mục tiêu kế tiếp: {nextRank.label} (từ {nextRank.minScore.toLocaleString('vi-VN')} công đức
                    {nextRank.requiresLogin && !isSignedIn ? ' · Cần đăng nhập' : ''})
                  </p>
                )}
              </div>
              <div className="text-left sm:text-right shrink-0">
                <span className="text-xs font-mono tabular-nums text-amber-300 font-bold">
                  {progress.meritPoints.toLocaleString('vi-VN')} công đức
                </span>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Hành lễ, cầu nguyện &amp; công đức
                </p>
              </div>
            </div>

            {loginGateBlocked && (
              <div className="rounded-lg border border-amber-400/45 bg-[#2A1113]/90 px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
                <p className="text-amber-100 leading-relaxed flex items-start gap-2">
                  <Lock className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                  <span>
                    Điểm công đức đã đạt ngưỡng <strong className="text-amber-300">{rawMeritRank.label}</strong> ({rawMeritRank.rangeLabel}), nhưng cấp bậc từ <strong>Sa-di</strong> trở lên yêu cầu đăng nhập thành viên The D25B Times.
                  </span>
                </p>
                {onOpenMemberModal && (
                  <button
                    type="button"
                    onClick={onOpenMemberModal}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-400/20 hover:bg-amber-400/30 border border-amber-400/60 text-amber-200 font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                  >
                    <LogIn className="w-3.5 h-3.5 shrink-0" />
                    <span>Đăng nhập mở khóa</span>
                  </button>
                )}
              </div>
            )}

            {/* Inline Dharma Name Editor ("Tên pháp danh nhỏ trên đầu của model") */}
            <div className="rounded-lg border border-slate-800 bg-[#0B101D]/90 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex-1 min-w-0">
                <label
                  htmlFor="temple-dharma-name"
                  className="block text-[11px] font-semibold text-amber-200 mb-1"
                >
                  Pháp danh hiển thị trên đầu nhân vật
                </label>
                <input
                  id="temple-dharma-name"
                  type="text"
                  maxLength={28}
                  value={progress.dharmaName}
                  onChange={(e) =>
                    setProgress((prev) => ({
                      ...prev,
                      dharmaName: e.target.value,
                    }))
                  }
                  placeholder={memberName?.trim() || currentRank.label}
                  className="w-full px-2.5 py-1.5 rounded-md border border-slate-700 bg-[#070B14] text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                />
              </div>
              <div className="shrink-0 flex flex-col items-start sm:items-end gap-1">
                <span className="text-[10px] uppercase tracking-wider text-slate-400">
                  Hiển thị hiện tại
                </span>
                <DharmaNameplate
                  name={effectiveDharmaName}
                  theme={currentRank.nameTheme}
                  rankLabel={currentRank.label}
                />
              </div>
            </div>

            {/* Active Lock & Shield Alerts (Choáng / Hoà Giải / Giáp bảo hộ) */}
            {(isStunnedLocal ||
              isLockedByReconcile ||
              localWetRemainingSec > 0 ||
              Boolean(localShield)) && (
              <div className="rounded-lg border border-amber-400/45 bg-[#2A1113]/90 px-3.5 py-2.5 space-y-1 text-xs">
                {localShield && (
                  <p className="text-yellow-200 font-semibold flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-yellow-300 shrink-0" />
                    <span>
                      Giáp bảo hộ Hoà Giải: chắn{' '}
                      <strong className="font-mono text-yellow-300 tabular-nums">
                        {localShield.value} CĐ
                      </strong>{' '}
                      · Còn{' '}
                      <strong className="font-mono tabular-nums">{localShield.remainingSec}s</strong>
                    </span>
                  </p>
                )}
                {isStunnedLocal && (
                  <p className="text-amber-200 font-semibold flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    <span>
                      Đang bị choáng bởi chú Kim Cô · Còn{' '}
                      <strong className="font-mono tabular-nums">{localStunRemainingSec}s</strong>
                    </span>
                  </p>
                )}
                {isLockedByReconcile && activePeaceSeal && (
                  <p className="text-emerald-200 font-semibold flex items-center gap-1.5">
                    <ShieldBan className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                    <span>
                      {activePeaceSeal.casterName} đang Hoà Giải · Tạm khoá mọi chiêu &amp; nghi lễ còn{' '}
                      <strong className="font-mono tabular-nums">{sealRemainingSec}s</strong>
                    </span>
                  </p>
                )}
                {localWetRemainingSec > 0 && (
                  <p className="text-sky-200 flex items-center gap-1.5">
                    <Droplets className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                    <span>
                      Bạn đang ướt nước · Khô sau{' '}
                      <strong className="font-mono tabular-nums">{localWetRemainingSec}s</strong>
                    </span>
                  </p>
                )}
              </div>
            )}

            {/* Primary 4 Ritual Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                disabled={isBusy || Boolean(actionsBlockedReason)}
                onClick={() => void handleBowBuddha()}
                className="flex items-center gap-3 px-4 py-3 rounded-xl border border-amber-400/45 bg-[#2A100D]/80 hover:bg-[#3A1611] hover:border-amber-300 disabled:opacity-50 disabled:cursor-not-allowed text-left transition-colors cursor-pointer"
              >
                <img
                  src={TEMPLE_ASSETS.fx.bell}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="w-9 h-9 object-contain shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-amber-100 whitespace-nowrap">
                    Lạy Phật (3 lạy)
                  </p>
                  <p className="text-xs text-slate-300 truncate">
                    Bước lên trước lư hương thành tâm lạy
                  </p>
                </div>
              </button>

              <button
                type="button"
                disabled={isBusy || Boolean(actionsBlockedReason)}
                onClick={() => void handleOfferIncense()}
                className="flex items-center gap-3 px-4 py-3 rounded-xl border border-amber-400/45 bg-[#2A100D]/80 hover:bg-[#3A1611] hover:border-amber-300 disabled:opacity-50 disabled:cursor-not-allowed text-left transition-colors cursor-pointer"
              >
                <img
                  src={TEMPLE_ASSETS.fx.incense}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="w-9 h-9 object-contain shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-amber-100 whitespace-nowrap">
                    Dâng hương
                  </p>
                  <p className="text-xs text-slate-300 truncate">
                    Đứng dậy cầm 3 nén nhang vái
                  </p>
                </div>
              </button>

              <button
                type="button"
                disabled={isBusy || Boolean(actionsBlockedReason)}
                onClick={() => void handleOfferLotus()}
                className="flex items-center gap-3 px-4 py-3 rounded-xl border border-amber-400/45 bg-[#2A100D]/80 hover:bg-[#3A1611] hover:border-amber-300 disabled:opacity-50 disabled:cursor-not-allowed text-left transition-colors cursor-pointer"
              >
                <img
                  src={TEMPLE_ASSETS.fx.lotus}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="w-9 h-9 object-contain shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-amber-100 whitespace-nowrap">
                    Dâng sen
                  </p>
                  <p className="text-xs text-slate-300 truncate">
                    Kính dâng hoa sen &amp; mưa cánh sen
                  </p>
                </div>
              </button>

              <button
                type="button"
                disabled={isBusy || !canGrandCeremony || Boolean(actionsBlockedReason)}
                onClick={() => void handleGrandCeremony()}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl border text-left transition-colors ${
                  canGrandCeremony && !actionsBlockedReason
                    ? 'border-amber-300/60 bg-gradient-to-r from-[#5A120D] to-[#3B1707] hover:from-[#70160F] hover:to-[#4B1D09] disabled:opacity-55 cursor-pointer'
                    : 'border-slate-700/80 bg-[#181016]/85 opacity-60 cursor-not-allowed'
                }`}
              >
                <div className="relative shrink-0">
                  <img
                    src={TEMPLE_ASSETS.fx.fxHalo}
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    className={`w-9 h-9 object-contain shrink-0 ${canGrandCeremony ? '' : 'grayscale opacity-50'}`}
                  />
                  {!canGrandCeremony && (
                    <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-slate-900 border border-amber-400/60 flex items-center justify-center">
                      <Lock className="w-2.5 h-2.5 text-amber-300" />
                    </span>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-amber-200 whitespace-nowrap flex items-center gap-1.5">
                    <span>Đại lễ cầu an</span>
                  </p>
                  <p className="text-xs text-amber-100/80 truncate">
                    {canGrandCeremony
                      ? 'Chuông lớn, hào quang & cả điện cùng lạy'
                      : 'Mở khóa từ cấp Sa-di'}
                  </p>
                </div>
              </button>
            </div>

            {/* Secondary Serene Actions */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                disabled={Boolean(actionsBlockedReason)}
                onClick={handleTapMo}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-700 bg-[#0E1525] hover:border-amber-400/60 text-xs font-semibold text-slate-200 hover:text-amber-200 whitespace-nowrap shrink-0 cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <img
                  src={TEMPLE_ASSETS.fx.mo}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="w-4 h-4 object-contain"
                />
                <span>Gõ mõ tịnh tâm</span>
              </button>

              <button
                type="button"
                disabled={Boolean(actionsBlockedReason)}
                onClick={handlePlayChant}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-700 bg-[#0E1525] hover:border-amber-400/60 text-xs font-semibold text-slate-200 hover:text-amber-200 whitespace-nowrap shrink-0 cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <BookOpen className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span>Nghe Thời Kinh</span>
              </button>

              <button
                type="button"
                disabled={Boolean(actionsBlockedReason)}
                onClick={() => {
                  if (actionsBlockedReason) {
                    showToast(actionsBlockedReason);
                    return;
                  }
                  setIsFortuneOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-amber-400/45 bg-[#2A100D]/80 hover:border-amber-300 text-xs font-semibold text-amber-200 whitespace-nowrap shrink-0 cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ScrollText className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span>Xóc quẻ Kinh Dịch</span>
              </button>

              <button
                type="button"
                onClick={() => setIsMeritBoxOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-rose-400/55 bg-gradient-to-r from-[#5E1110] to-[#3B1708] hover:brightness-110 text-xs font-bold text-amber-200 whitespace-nowrap shrink-0 cursor-pointer transition-all shadow"
              >
                <Coins className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span>Thùng Công Đức (QR)</span>
              </button>
            </div>

            {latestHexagram && (
              <div className="rounded-lg border border-amber-400/25 bg-[#120C10] px-3.5 py-2.5 flex items-center justify-between gap-3">
                <p className="text-xs text-slate-300 truncate">
                  <strong className="text-amber-300">
                    Quẻ #{String(latestHexagram.number).padStart(2, '0')} · {latestHexagram.name} ({latestHexagram.grade}):
                  </strong>{' '}
                  {latestHexagram.verdict}
                </p>
                <button
                  type="button"
                  onClick={() => setIsFortuneOpen(true)}
                  className="text-xs font-semibold text-amber-300 hover:text-amber-200 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Xem quẻ
                </button>
              </div>
            )}
          </div>

          {/* Card 1B: Kĩ năng đối kháng trong Chùa */}
          <div className="rounded-xl border border-amber-400/35 bg-gradient-to-b from-[#170C12] to-[#0B111E] p-5 sm:p-6 space-y-4">
            <div className="flex items-start justify-between gap-3 pb-2.5 border-b border-amber-400/20">
              <div>
                <h2 className="font-heading text-base sm:text-lg font-bold text-slate-50 flex items-center gap-2">
                  <Crosshair className="w-4 h-4 text-amber-300 shrink-0" />
                  <span>Kĩ năng đối kháng trong Chùa</span>
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Dùng điểm Công Đức để tương tác cùng đạo hữu trong {currentServerInfo.name}.
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums text-amber-300 font-bold shrink-0">
                {progress.meritPoints.toLocaleString('vi-VN')} CĐ
              </span>
            </div>

            <div className="space-y-2.5">
              {TEMPLE_COMBAT_SKILLS.map((skill) => {
                const isSelected = pendingCombatSkill === skill.id;
                const canAfford = progress.meritPoints >= skill.cost;
                const blocked = Boolean(actionsBlockedReason) || isBusy || !canAfford;
                const IconComp =
                  skill.id === 'splash'
                    ? Droplets
                    : skill.id === 'chant'
                      ? Sparkles
                      : ShieldBan;
                const iconTone =
                  skill.id === 'splash'
                    ? 'text-sky-300'
                    : skill.id === 'chant'
                      ? 'text-amber-300'
                      : 'text-emerald-300';
                const btnBorder = isSelected
                  ? 'border-amber-300 bg-amber-500/20'
                  : skill.id === 'splash'
                    ? 'border-sky-400/35 bg-[#0E1A2A]/85 hover:border-sky-300/70'
                    : skill.id === 'chant'
                      ? 'border-amber-400/40 bg-[#26140D]/85 hover:border-amber-300/80'
                      : 'border-emerald-400/35 bg-[#0C201B]/85 hover:border-emerald-300/70';

                return (
                  <div
                    key={skill.id}
                    className={`rounded-xl border p-3 transition-colors ${btnBorder}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <button
                        type="button"
                        disabled={blocked}
                        onClick={() => handleSelectCombatSkill(skill.id)}
                        className="flex items-start gap-2.5 text-left flex-1 min-w-0 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed"
                      >
                        <span className="mt-0.5 w-8 h-8 rounded-lg bg-slate-950/65 border border-white/10 flex items-center justify-center shrink-0">
                          <IconComp className={`w-4 h-4 ${iconTone}`} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-slate-50">{skill.name}</span>
                            <span className="text-[11px] font-mono font-semibold text-amber-300 tabular-nums">
                              -{skill.cost} Công Đức
                            </span>
                          </div>
                          <p className="mt-0.5 text-[11px] text-slate-300 leading-relaxed">
                            {skill.shortHint}
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        disabled={blocked}
                        onClick={() => handleSelectCombatSkill(skill.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors disabled:opacity-45 disabled:cursor-not-allowed ${
                          isSelected
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-white/10 hover:bg-amber-400/25 text-amber-200 border border-amber-400/35'
                        }`}
                      >
                        {isSelected ? 'Đang chọn' : skill.requiresTarget ? 'Chọn người' : 'Phát động'}
                      </button>
                    </div>

                    {isSelected && (
                      <div className="mt-3 pt-2.5 border-t border-amber-400/25 space-y-2">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="text-amber-200 font-semibold">
                            Chọn mục tiêu trực tiếp trong Chánh điện hoặc bấm tên bên dưới:
                          </span>
                          <button
                            type="button"
                            onClick={() => setPendingCombatSkill(null)}
                            className="text-slate-400 hover:text-slate-200 underline cursor-pointer shrink-0"
                          >
                            Huỷ
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {skillTargetCandidates.map((cand) => (
                            <button
                              key={cand.clientId}
                              type="button"
                              onClick={() => void handleExecuteCombatSkill(skill.id, cand)}
                              className="px-2.5 py-1 rounded-md border border-amber-400/45 bg-[#2A1310] hover:bg-amber-400 hover:text-slate-950 text-[11px] font-semibold text-amber-100 transition-colors cursor-pointer"
                            >
                              {cand.name}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Card 2: Gửi lời cầu nguyện & Thả đèn hoa đăng / Treo Lì Xì Cây Mai */}
          <form
            onSubmit={handleSendPrayer}
            className="rounded-xl border border-amber-400/35 bg-gradient-to-b from-[#170C14] to-[#0D1320] p-5 sm:p-6 space-y-4"
          >
            <div>
              <h2 className="font-heading text-lg sm:text-xl font-bold text-slate-50">
                Gửi lời cầu nguyện &amp; Thả đèn hoa đăng
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {isSignedIn
                  ? 'Bạn đã đăng nhập thành viên: lời cầu nguyện sẽ tự động được gói thành bao lì xì treo lên Cây Mai tại Trang chủ.'
                  : 'Lời nguyện chân thành sẽ hóa thành ngọn đèn sen bay lên trước Phật đài.'}
              </p>
            </div>

            {!isSignedIn && onOpenMemberModal && (
              <div className="rounded-lg border border-amber-400/35 bg-[#261113]/85 px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
                <p className="text-amber-100/90 leading-relaxed">
                  Đăng nhập thành viên để lời cầu nguyện tự động đóng gói thành phong bao lì xì treo lên Cây Mai đầu xuân ở Trang chủ.
                </p>
                <button
                  type="button"
                  onClick={onOpenMemberModal}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-400/20 hover:bg-amber-400/30 border border-amber-400/50 text-amber-200 font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                >
                  <LogIn className="w-3.5 h-3.5 shrink-0" />
                  <span>Đăng nhập</span>
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-5">
                <label
                  htmlFor="temple-author"
                  className="block text-xs font-medium text-slate-300 mb-1"
                >
                  Tên người cầu nguyện
                </label>
                <input
                  id="temple-author"
                  type="text"
                  maxLength={42}
                  value={prayerAuthor}
                  onChange={(e) => setPrayerAuthor(e.target.value)}
                  placeholder="Phật tử D25B"
                  className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-[#0B101D] text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                />
              </div>
              <div className="sm:col-span-7 flex items-end">
                <p className="text-xs text-slate-400 leading-relaxed">
                  Gợi ý nhanh bên dưới hoặc tự viết điều bạn đang mong cầu cho bản thân, gia đình &amp; lớp D25B.
                </p>
              </div>
            </div>

            <div>
              <label
                htmlFor="temple-wish"
                className="block text-xs font-medium text-slate-300 mb-1"
              >
                Lời cầu nguyện
              </label>
              <textarea
                id="temple-wish"
                rows={2}
                maxLength={120}
                value={prayerText}
                onChange={(e) => {
                  setPrayerText(e.target.value);
                  if (prayerError) setPrayerError(null);
                }}
                placeholder="Ví dụ: Nguyện cầu thi cử hanh thông, cha mẹ mạnh khỏe bình an..."
                className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-[#0B101D] text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400 resize-none"
              />
              {prayerError && (
                <p className="mt-1 text-xs text-rose-400">{prayerError}</p>
              )}
            </div>

            {/* Preset Suggestions */}
            <div className="flex flex-wrap gap-1.5">
              {WISH_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setPrayerText(preset);
                    setPrayerError(null);
                  }}
                  className="px-2.5 py-1 rounded-md border border-slate-700/90 bg-[#0E1525] hover:border-amber-400/60 text-[11px] text-slate-300 hover:text-amber-200 transition-colors cursor-pointer"
                >
                  {preset}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <span className="text-xs font-mono tabular-nums text-slate-400">
                {prayerText.length}/120 ký tự
              </span>
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-gradient-to-r from-rose-600 via-amber-500 to-amber-400 text-slate-950 font-bold text-sm hover:brightness-110 transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-lg"
              >
                <Flower className="w-4 h-4 shrink-0" />
                <span>
                  {isSignedIn ? 'Gửi & treo Lì xì Cây Mai' : 'Thả đèn cầu nguyện'}
                </span>
              </button>
            </div>
          </form>

          {/* Card 3: Sổ Cầu Nguyện Gần Đây */}
          <div className="rounded-xl border border-slate-800 bg-[#0D1320] p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-heading text-base sm:text-lg font-bold text-slate-50 flex items-center gap-2">
                <Flame className="w-4 h-4 text-amber-300 shrink-0" />
                <span>Sổ cầu nguyện gần đây</span>
              </h2>
              <span className="text-xs font-mono tabular-nums text-slate-400">
                {progress.recentWishes.length} lời nguyện
              </span>
            </div>

            <ul className="divide-y divide-slate-800/80 max-h-60 overflow-y-auto pr-1">
              {progress.recentWishes.map((item) => (
                <li key={item.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                  <p className="text-sm text-slate-200 leading-relaxed">
                    &ldquo;{item.wish}&rdquo;
                  </p>
                  <p className="text-xs text-slate-400">
                    <span className="font-medium text-amber-300">{item.author}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="font-mono tabular-nums">
                      {formatWishTime(item.createdAt)}
                    </span>
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      {/* Shared Kinh Dich Fortune Shaker Modal */}
      <TetFortuneModal
        isOpen={isFortuneOpen}
        onClose={() => setIsFortuneOpen(false)}
        subtitle="Xin quẻ Kinh Dịch tại An Lạc Tự"
        title="Xóc quẻ Kinh Dịch"
        onShakeStart={handleFortuneShakeStart}
        onDrawn={handleFortuneDrawn}
      />

      {/* Thùng Công Đức — Vietcombank QR Donation Modal */}
      {isMeritBoxOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="merit-box-title"
            onClick={() => setIsMeritBoxOpen(false)}
          >
            <div
              className="relative w-full max-w-md rounded-2xl border-2 border-amber-400/75 bg-gradient-to-b from-[#4C0D12] via-[#1C0A10] to-[#0E1320] p-6 shadow-[0_24px_60px_rgba(0,0,0,0.88)] gift-modal-enter max-h-[92vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setIsMeritBoxOpen(false)}
                aria-label="Đóng Thùng Công Đức"
                className="absolute right-4 top-4 p-1.5 rounded-lg text-amber-200/80 hover:text-amber-100 hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <p className="text-xs uppercase tracking-widest text-amber-300 font-semibold flex items-center gap-1.5">
                <Coins className="w-3.5 h-3.5 shrink-0" />
                <span>Thùng Công Đức · An Lạc Tự D25B</span>
              </p>
              <h3
                id="merit-box-title"
                className="mt-1 font-heading text-xl font-bold text-slate-50"
              >
                Gieo duyên công đức tùy tâm
              </h3>
              <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                Quét mã QR ngân hàng bên dưới để đóng góp quỹ lớp &amp; duy trì không gian The D25B Times. Mọi đóng góp đều hoàn toàn tùy hỷ!
              </p>

              <div className="mt-4 rounded-xl border border-amber-400/45 bg-slate-950/85 p-3.5 flex flex-col items-center">
                <img
                  src={MERIT_BANK_INFO.qrSrc}
                  alt={`Mã QR Vietcombank ${MERIT_BANK_INFO.accountName} - ${MERIT_BANK_INFO.accountNumber}`}
                  className="w-full max-w-[270px] rounded-xl object-contain shadow-lg"
                />

                <div className="mt-3 w-full rounded-lg border border-slate-800 bg-[#0B101D] px-3.5 py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] text-amber-300 font-semibold">
                      {MERIT_BANK_INFO.bankName} · {MERIT_BANK_INFO.accountName}
                    </p>
                    <p className="font-mono text-sm font-bold text-slate-50 tabular-nums">
                      {MERIT_BANK_INFO.accountNumber}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyStk}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-amber-400/50 bg-amber-400/15 hover:bg-amber-400/25 text-xs font-semibold text-amber-200 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                  >
                    {copiedStk ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-300" />
                        <span>Đã chép</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Chép STK</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => setIsMeritBoxOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-700 text-xs font-semibold text-slate-300 hover:text-slate-100 hover:bg-white/5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* 9-Tier Buddhist Rank System Modal */}
      {isRanksModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="temple-ranks-title"
            onClick={() => setIsRanksModalOpen(false)}
          >
            <div
              className="relative w-full max-w-2xl rounded-2xl border-2 border-amber-400/70 bg-gradient-to-b from-[#2B0C10] via-[#130C16] to-[#0B101D] p-6 shadow-[0_24px_60px_rgba(0,0,0,0.88)] gift-modal-enter max-h-[88vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setIsRanksModalOpen(false)}
                aria-label="Đóng bảng phẩm trật"
                className="absolute right-4 top-4 p-1.5 rounded-lg text-amber-200/80 hover:text-amber-100 hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <p className="text-xs uppercase tracking-widest text-amber-300 font-semibold">
                Hệ thống Tu tập &amp; Phẩm trật An Lạc Tự
              </p>
              <h3
                id="temple-ranks-title"
                className="mt-1 font-heading text-xl font-bold text-slate-50"
              >
                9 Cấp Bậc Công Đức &amp; Trang Phục Hào Quang
              </h3>
              <p className="mt-1 text-xs text-slate-300">
                Công đức hiện tại của bạn:{' '}
                <strong className="font-mono text-amber-300">
                  {progress.meritPoints.toLocaleString('vi-VN')}
                </strong>{' '}
                · Cấp đang hiển thị:{' '}
                <strong className="text-amber-200">{currentRank.label}</strong>
              </p>

              <div className="mt-4 space-y-2.5">
                {TEMPLE_RANKS.map((rank) => {
                  const isActive = rank.id === currentRank.id;
                  const unlocked =
                    progress.meritPoints >= rank.minScore &&
                    (!rank.requiresLogin || isSignedIn);
                  return (
                    <div
                      key={rank.id}
                      className={`rounded-xl border p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
                        isActive
                          ? 'border-amber-400 bg-amber-400/12'
                          : unlocked
                            ? 'border-slate-700/80 bg-[#0D1424]/80'
                            : 'border-slate-800 bg-[#090D18]/75 opacity-85'
                      }`}
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-mono text-amber-300 font-bold">
                            #{rank.level}
                          </span>
                          <DharmaNameplate name={rank.label} theme={rank.nameTheme} />
                          <span className="text-xs font-mono tabular-nums text-slate-300">
                            {rank.rangeLabel} công đức
                          </span>
                          {rank.requiresLogin && (
                            <span className="px-1.5 py-0.5 rounded bg-rose-500/15 border border-rose-400/40 text-[10px] font-medium text-rose-200">
                              Cần đăng nhập D25B Times
                            </span>
                          )}
                          {isActive && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-[10px] font-semibold text-emerald-200">
                              Đang mang
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-300">{rank.robeNote}</p>
                      </div>

                      <div className="shrink-0 w-10 h-11">
                        <TempleChibiCharacter
                          pose="sit"
                          robe={rank.robe}
                          hair="monk"
                          haloTier={rank.haloTier}
                          seatBase="none"
                          className="w-full h-full"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
