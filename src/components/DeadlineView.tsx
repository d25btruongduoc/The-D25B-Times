import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Circle,
  Clock,
  ExternalLink,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  DEADLINES,
  getActiveDeadlines,
  getCalendarDaysRemaining,
  getCohortForClass,
  HandbookTab,
  HK2_HOLIDAYS,
  Hk2ScheduleEvent,
  NavSection,
  SCHEDULE_CLASS_META,
  SCHEDULE_CLASS_ORDER,
  SCHEDULE_COHORTS,
  ScheduleClassCode,
  ScheduleCohortCode,
} from '../data/d25bData';
import { HK2_SCHEDULE_EVENTS } from '../data/hk2ScheduleEventsData';
import { useAppUpdates } from '../services/githubUpdatesService';
import { HoverPreviewCard } from './HoverMiniPreview';
import { KstStudentLookupCard } from './KstExamNoticeSection';

interface DeadlineViewProps {
  completedIds: string[];
  onToggleComplete: (id: string) => void;
  preferredClass?: 'ALL' | ScheduleClassCode;
  onChangePreferredClass?: (cls: 'ALL' | ScheduleClassCode) => void;
  onNavigate: (
    section: NavSection,
    options?: { handbookTab?: HandbookTab; courseId?: string }
  ) => void;
}

const COHORT_BADGE_STYLES: Record<
  ScheduleCohortCode,
  { badge: string; border: string; dot: string; text: string }
> = {
  D26: {
    badge: 'bg-emerald-400/15 text-emerald-300 border-emerald-400/40',
    border: 'border-emerald-500/30',
    dot: 'bg-emerald-400',
    text: 'text-emerald-300',
  },
  D25: {
    badge: 'bg-cyan-400/15 text-cyan-300 border-cyan-400/40',
    border: 'border-cyan-500/35',
    dot: 'bg-cyan-400',
    text: 'text-cyan-300',
  },
  D24: {
    badge: 'bg-violet-400/15 text-violet-300 border-violet-400/40',
    border: 'border-violet-500/30',
    dot: 'bg-violet-400',
    text: 'text-violet-300',
  },
  D23: {
    badge: 'bg-amber-400/15 text-amber-300 border-amber-400/40',
    border: 'border-amber-500/30',
    dot: 'bg-amber-400',
    text: 'text-amber-300',
  },
  D22: {
    badge: 'bg-rose-400/15 text-rose-300 border-rose-400/40',
    border: 'border-rose-500/30',
    dot: 'bg-rose-400',
    text: 'text-rose-300',
  },
  HD: {
    badge: 'bg-sky-400/15 text-sky-300 border-sky-400/40',
    border: 'border-sky-500/30',
    dot: 'bg-sky-400',
    text: 'text-sky-300',
  },
  CNDP: {
    badge: 'bg-fuchsia-400/15 text-fuchsia-300 border-fuchsia-400/40',
    border: 'border-fuchsia-500/30',
    dot: 'bg-fuchsia-400',
    text: 'text-fuchsia-300',
  },
};

const CLASS_STYLE_OVERRIDES: Partial<
  Record<ScheduleClassCode, { badge: string; border: string; dot: string; text: string }>
> = {
  D25A: {
    badge: 'bg-sky-400/15 text-sky-300 border-sky-400/40',
    border: 'border-sky-500/30',
    dot: 'bg-sky-400',
    text: 'text-sky-300',
  },
  D25C: {
    badge: 'bg-violet-400/15 text-violet-300 border-violet-400/40',
    border: 'border-violet-500/30',
    dot: 'bg-violet-400',
    text: 'text-violet-300',
  },
  D25D: {
    badge: 'bg-fuchsia-400/15 text-fuchsia-300 border-fuchsia-400/40',
    border: 'border-fuchsia-500/30',
    dot: 'bg-fuchsia-400',
    text: 'text-fuchsia-300',
  },
};

function getClassBadgeStyle(code: ScheduleClassCode) {
  return CLASS_STYLE_OVERRIDES[code] ?? COHORT_BADGE_STYLES[getCohortForClass(code)];
}

const KIND_BADGE: Record<
  Hk2ScheduleEvent['kind'],
  { label: string; style: string }
> = {
  theory: {
    label: 'Lý thuyết',
    style: 'bg-slate-800 text-slate-300 border-slate-700',
  },
  practice: {
    label: 'Thực hành',
    style: 'bg-emerald-400/15 text-emerald-300 border-emerald-400/30',
  },
  exam: {
    label: 'Thi / Đánh giá',
    style: 'bg-rose-400/15 text-rose-300 border-rose-400/35',
  },
  makeup: {
    label: 'Bù / Điều chỉnh',
    style: 'bg-amber-400/15 text-amber-300 border-amber-400/35',
  },
};

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function shiftDateKey(key: string, deltaDays: number): string {
  const d = parseDateKey(key);
  d.setDate(d.getDate() + deltaDays);
  return toDateKey(d);
}

function getHk2WeekNumber(key: string): number | null {
  const start = new Date(2026, 10, 16); // 2026-11-16 (Week 1 start)
  const target = parseDateKey(key);
  const diffDays = Math.floor(
    (target.getTime() - start.getTime()) / (24 * 60 * 60 * 1000)
  );
  if (diffDays < 0 || diffDays >= 31 * 7) return null;
  return Math.floor(diffDays / 7) + 1;
}

function formatViDate(d: Date): string {
  return d.toLocaleDateString('vi-VN', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

function formatViTime(d: Date): string {
  return d.toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export function DeadlineView({
  completedIds,
  onToggleComplete,
  preferredClass,
  onChangePreferredClass,
  onNavigate,
}: DeadlineViewProps) {
  const [now, setNow] = useState<Date>(() => new Date());
  const calendarRef = useRef<HTMLElement | null>(null);
  const [localClassFilter, setLocalClassFilter] = useState<'ALL' | ScheduleClassCode>(
    preferredClass ?? 'ALL'
  );
  const classFilter = preferredClass ?? localClassFilter;
  const [cohortScope, setCohortScope] = useState<ScheduleCohortCode | null>(() =>
    classFilter !== 'ALL' ? getCohortForClass(classFilter) : null
  );

  useEffect(() => {
    if (classFilter !== 'ALL') {
      setCohortScope(getCohortForClass(classFilter));
    }
  }, [classFilter]);

  const activeCohortMeta = useMemo(
    () => SCHEDULE_COHORTS.find((c) => c.code === cohortScope) ?? null,
    [cohortScope]
  );

  const setClassFilter = (next: 'ALL' | ScheduleClassCode) => {
    setLocalClassFilter(next);
    onChangePreferredClass?.(next);
  };

  const handleSelectAll = () => {
    setCohortScope(null);
    setClassFilter('ALL');
  };

  const handleSelectCohort = (code: ScheduleCohortCode) => {
    const meta = SCHEDULE_COHORTS.find((c) => c.code === code);
    if (!meta) return;
    setCohortScope(code);
    if (meta.classes.length === 1) {
      setClassFilter(meta.classes[0]);
    } else {
      setClassFilter('ALL');
    }
  };

  const [calendarInspectorTab, setCalendarInspectorTab] = useState<'day' | 'special'>('day');
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);
  const [calendarMonth, setCalendarMonth] = useState<Date>(
    () => new Date(new Date().getFullYear(), new Date().getMonth(), 1)
  );
  const [expandedDeadlineIds, setExpandedDeadlineIds] = useState<string[]>([]);
  const [expandedUpdateIds, setExpandedUpdateIds] = useState<string[]>([]);
  const [isUpdatesExpanded, setIsUpdatesExpanded] = useState(false);
  const [kstLookupOpen, setKstLookupOpen] = useState(false);

  useEffect(() => {
    if (!kstLookupOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setKstLookupOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [kstLookupOpen]);

  // Real-time clock synchronization (refreshes every 30s and on tab focus)
  useEffect(() => {
    const syncNow = () => setNow(new Date());
    const timer = window.setInterval(syncNow, 30_000);
    window.addEventListener('focus', syncNow);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', syncNow);
    };
  }, []);

  const todayKey = toDateKey(now);
  const focusedDateKey = selectedDateKey ?? todayKey;

  // Auto-prune expired deadlines & 7-day expired app updates in real time
  const activeDeadlines = useMemo(() => getActiveDeadlines(now), [now]);
  const activeUpdates = useAppUpdates(now);

  // Next upcoming deadline for the top countdown
  const nextDeadline = useMemo(() => {
    if (activeDeadlines.length === 0) return null;
    return [...activeDeadlines].sort(
      (a, b) => new Date(a.expiresAt).getTime() - new Date(b.expiresAt).getTime()
    )[0];
  }, [activeDeadlines]);

  // Schedule lookup maps (filtered by selected class, active cohort, or ALL 21 classes)
  const visibleScheduleEvents = useMemo(() => {
    if (classFilter !== 'ALL') {
      return HK2_SCHEDULE_EVENTS.filter((e) => e.classCode === classFilter);
    }
    if (activeCohortMeta) {
      const allowed = new Set(activeCohortMeta.classes);
      return HK2_SCHEDULE_EVENTS.filter((e) => allowed.has(e.classCode));
    }
    return HK2_SCHEDULE_EVENTS;
  }, [classFilter, activeCohortMeta]);

  const scheduleByDateMap = useMemo(() => {
    const map = new Map<string, Hk2ScheduleEvent[]>();
    for (const ev of visibleScheduleEvents) {
      const list = map.get(ev.date);
      if (list) list.push(ev);
      else map.set(ev.date, [ev]);
    }
    return map;
  }, [visibleScheduleEvents]);

  const holidayMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const h of HK2_HOLIDAYS) {
      map.set(h.date, h.label);
    }
    return map;
  }, []);

  const todayHolidayLabel = holidayMap.get(todayKey);

  // Events on the currently inspected calendar date, grouped clearly by class (Sáng before Chiều)
  const focusedDayEvents = useMemo(
    () => scheduleByDateMap.get(focusedDateKey) ?? [],
    [scheduleByDateMap, focusedDateKey]
  );

  const focusedDayEventsByClass = useMemo(() => {
    const groups: { classCode: ScheduleClassCode; items: Hk2ScheduleEvent[] }[] = [];
    for (const code of SCHEDULE_CLASS_ORDER) {
      const items = focusedDayEvents
        .filter((e) => e.classCode === code)
        .sort((a, b) => (a.session === b.session ? 0 : a.session === 'Sáng' ? -1 : 1));
      if (items.length > 0) groups.push({ classCode: code, items });
    }
    return groups;
  }, [focusedDayEvents]);

  const focusedDayDeadlines = useMemo(
    () => activeDeadlines.filter((d) => d.eventDate === focusedDateKey),
    [activeDeadlines, focusedDateKey]
  );

  const focusedDayUpdates = useMemo(
    () => activeUpdates.filter((u) => toDateKey(new Date(u.updatedAt)) === focusedDateKey),
    [activeUpdates, focusedDateKey]
  );

  const upcomingSpecialEvents = useMemo(() => {
    return visibleScheduleEvents.filter(
      (e) => (e.kind === 'exam' || e.kind === 'makeup') && e.date >= todayKey
    );
  }, [visibleScheduleEvents, todayKey]);

  // Calendar grid generation (Monday-first)
  const calendarDays = useMemo(() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const totalDays = new Date(year, month + 1, 0).getDate();
    const offset = (firstDay.getDay() + 6) % 7;

    const cells: { date: Date | null; key: string }[] = [];
    for (let i = 0; i < offset; i++) {
      cells.push({ date: null, key: `empty-start-${i}` });
    }
    for (let day = 1; day <= totalDays; day++) {
      const date = new Date(year, month, day);
      cells.push({ date, key: toDateKey(date) });
    }
    return cells;
  }, [calendarMonth]);

  const deadlineDateSet = useMemo(() => {
    const set = new Set<string>();
    for (const d of activeDeadlines) {
      if (d.eventDate) set.add(d.eventDate);
    }
    return set;
  }, [activeDeadlines]);

  const updateDateSet = useMemo(() => {
    const set = new Set<string>();
    for (const u of activeUpdates) {
      set.add(toDateKey(new Date(u.updatedAt)));
    }
    return set;
  }, [activeUpdates]);

  const toggleDeadlineExpand = (id: string) => {
    setExpandedDeadlineIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleUpdateExpand = (id: string) => {
    setExpandedUpdateIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const activeCompletedCount = activeDeadlines.filter((d) =>
    completedIds.includes(d.id)
  ).length;

  const shiftMonth = (delta: number) => {
    setCalendarMonth(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1)
    );
  };

  const selectDateAndSyncMonth = (key: string) => {
    setSelectedDateKey(key);
    const d = parseDateKey(key);
    setCalendarMonth(new Date(d.getFullYear(), d.getMonth(), 1));
  };

  const jumpToToday = () => {
    const fresh = new Date();
    setNow(fresh);
    setCalendarMonth(new Date(fresh.getFullYear(), fresh.getMonth(), 1));
    setSelectedDateKey(null);
  };

  const monthLabel = calendarMonth.toLocaleDateString('vi-VN', {
    month: 'long',
    year: 'numeric',
  });

  const focusedWeek = getHk2WeekNumber(focusedDateKey);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      {/* Page Header */}
      <div className="pb-6 border-b border-slate-800 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-cyan-400 font-medium">
            Đồng bộ thời gian thực · Tự động lọc tin quá hạn
          </p>
          <h1 className="mt-1.5 font-heading text-3xl sm:text-4xl font-bold text-slate-50">
            Lịch Deadline &amp; Cập nhật Hệ thống
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="bg-[#0E1525] border border-slate-800 rounded-xl px-4 py-3 flex items-center gap-3">
            <Clock className="w-5 h-5 text-cyan-400" />
            <div>
              <p className="text-xs text-slate-400 capitalize">{formatViDate(now)}</p>
              <p className="text-sm font-mono tabular-nums font-semibold text-slate-50">
                {formatViTime(now)} · Thời gian thực
              </p>
            </div>
          </div>

          <div className="bg-[#0E1525] border border-slate-800 rounded-xl px-4 py-3 flex items-center gap-3">
            <Calendar className="w-5 h-5 text-cyan-400" />
            <div>
              <p className="text-xs text-slate-400">Đầu việc còn hiệu lực</p>
              <p className="text-sm font-mono tabular-nums font-semibold text-slate-50">
                {activeCompletedCount}/{activeDeadlines.length} đã xong
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main 2-Column Workspace: Left Mini Calendar + Essential Info | Right Nhiệm vụ hệ thống */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Compact Mini Calendar & Essential Daily Details */}
        <aside ref={calendarRef} className="lg:col-span-4 lg:sticky lg:top-20 space-y-4">
          {/* Compact Monthly Calendar Card */}
          <div className="bg-[#0E1525] border border-slate-800 rounded-2xl p-4 space-y-3.5 shadow-lg">
            {/* Top summary & countdown */}
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-800">
              <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-widest text-cyan-400 font-semibold">
                  Bộ đếm lịch theo ngày
                </p>
                <p className="text-xs font-medium text-slate-300 mt-0.5 truncate">
                  {todayHolidayLabel
                    ? `Hôm nay: ${todayHolidayLabel}`
                    : `Hôm nay (${todayKey.split('-').reverse().join('/')})`}
                </p>
              </div>
              {nextDeadline && (
                <span className="px-2 py-0.5 text-[11px] font-mono font-semibold bg-amber-400/15 text-amber-300 border border-amber-400/30 rounded-md whitespace-nowrap shrink-0">
                  {(() => {
                    const diff = getCalendarDaysRemaining(nextDeadline.expiresAt, now);
                    if (diff <= 0) return 'Hôm nay';
                    return `Còn ${diff} ngày`;
                  })()}
                </span>
              )}
            </div>

            {/* Compact 2-Step Class Lookup (Cohort -> Specific Class) */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={handleSelectAll}
                  className={`px-2 py-1 text-[11px] font-medium rounded border transition-colors cursor-pointer whitespace-nowrap ${
                    classFilter === 'ALL' && !cohortScope
                      ? 'bg-cyan-400 text-slate-950 border-cyan-400 font-semibold'
                      : 'bg-[#0B1120] text-slate-300 border-slate-700 hover:border-cyan-400/50'
                  }`}
                >
                  Tất cả
                </button>
                {SCHEDULE_COHORTS.map((cohort) => {
                  const isCohortActive = cohortScope === cohort.code;
                  return (
                    <button
                      key={cohort.code}
                      type="button"
                      onClick={() => handleSelectCohort(cohort.code)}
                      className={`px-2 py-1 text-[11px] font-medium rounded border transition-colors cursor-pointer whitespace-nowrap ${
                        isCohortActive
                          ? 'bg-cyan-400 text-slate-950 border-cyan-400 font-semibold'
                          : 'bg-[#0B1120] text-slate-300 border-slate-700 hover:border-cyan-400/50'
                      }`}
                    >
                      {cohort.shortLabel}
                    </button>
                  );
                })}
              </div>

              {activeCohortMeta && activeCohortMeta.classes.length > 1 && (
                <div className="flex flex-wrap items-center gap-1 p-1.5 rounded-lg bg-[#0B1120] border border-cyan-500/25">
                  <button
                    type="button"
                    onClick={() => setClassFilter('ALL')}
                    className={`px-2 py-0.5 text-[11px] font-medium rounded border transition-colors cursor-pointer whitespace-nowrap ${
                      classFilter === 'ALL'
                        ? 'bg-cyan-400/20 text-cyan-200 border-cyan-400/50 font-semibold'
                        : 'bg-[#0E1525] text-slate-400 border-slate-800 hover:text-slate-200'
                    }`}
                  >
                    Cả {activeCohortMeta.shortLabel}
                  </button>
                  {activeCohortMeta.classes.map((clsCode) => {
                    const active = classFilter === clsCode;
                    return (
                      <button
                        key={clsCode}
                        type="button"
                        onClick={() => setClassFilter(clsCode)}
                        className={`px-2 py-0.5 text-[11px] font-medium rounded border transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-cyan-400 text-slate-950 border-cyan-400 font-semibold'
                            : 'bg-[#0E1525] text-slate-300 border-slate-700 hover:border-cyan-400/50'
                        }`}
                      >
                        {SCHEDULE_CLASS_META[clsCode].shortLabel}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Month Navigation */}
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-heading text-base font-bold text-slate-50 capitalize truncate">
                {monthLabel}
              </h2>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={jumpToToday}
                  className="px-2 py-1 text-[11px] font-medium text-cyan-300 bg-cyan-400/10 border border-cyan-500/30 hover:bg-cyan-400/20 rounded cursor-pointer"
                >
                  Hôm nay
                </button>
                <button
                  type="button"
                  onClick={() => shiftMonth(-1)}
                  aria-label="Tháng trước"
                  className="p-1 text-slate-300 bg-[#0B1120] border border-slate-800 hover:border-slate-700 rounded cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => shiftMonth(1)}
                  aria-label="Tháng sau"
                  className="p-1 text-slate-300 bg-[#0B1120] border border-slate-800 hover:border-slate-700 rounded cursor-pointer"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Mini Calendar Grid */}
            <div className="grid grid-cols-7 gap-1 text-center">
              {WEEKDAYS.map((day) => (
                <div
                  key={day}
                  className="py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500"
                >
                  {day}
                </div>
              ))}

              {calendarDays.map((cell) => {
                if (!cell.date) {
                  return <div key={cell.key} className="h-8" />;
                }
                const key = cell.key;
                const isToday = key === todayKey;
                const isSelected = key === focusedDateKey;
                const dayEvents = scheduleByDateMap.get(key) ?? [];
                const hasClass = dayEvents.length > 0;
                const hasExam = dayEvents.some((e) => e.kind === 'exam');
                const hasMakeup = dayEvents.some((e) => e.kind === 'makeup');
                const isHoliday = holidayMap.has(key);
                const hasDeadline = deadlineDateSet.has(key);
                const hasUpdate = updateDateSet.has(key);

                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setSelectedDateKey(key);
                      setCalendarInspectorTab('day');
                    }}
                    title={
                      holidayMap.get(key) ??
                      (dayEvents.length > 0 ? `${dayEvents.length} buổi học` : undefined)
                    }
                    className={`relative h-8 rounded-md text-[11px] font-mono tabular-nums transition-colors flex flex-col items-center justify-center cursor-pointer ${
                      isSelected
                        ? 'bg-cyan-400 text-slate-950 font-bold'
                        : isToday
                          ? 'bg-cyan-400/15 text-cyan-300 border border-cyan-400/60 font-bold'
                          : isHoliday
                            ? 'bg-amber-500/15 text-amber-200 border border-amber-500/30 hover:bg-amber-500/25'
                            : 'text-slate-300 hover:bg-[#131C31]'
                    }`}
                  >
                    <span className="leading-none">{cell.date.getDate()}</span>
                    {(hasClass || hasDeadline || hasUpdate) && (
                      <span className="flex items-center gap-0.5 mt-0.5">
                        {hasExam ? (
                          <span
                            className={`w-1 h-1 rounded-full ${
                              isSelected ? 'bg-slate-950' : 'bg-rose-400'
                            }`}
                          />
                        ) : hasMakeup ? (
                          <span
                            className={`w-1 h-1 rounded-full ${
                              isSelected ? 'bg-slate-950' : 'bg-amber-300'
                            }`}
                          />
                        ) : hasClass ? (
                          <span
                            className={`w-1 h-1 rounded-full ${
                              isSelected ? 'bg-slate-950' : 'bg-cyan-400'
                            }`}
                          />
                        ) : null}
                        {hasDeadline && (
                          <span
                            className={`w-1 h-1 rounded-full ${
                              isSelected ? 'bg-slate-950' : 'bg-amber-400'
                            }`}
                          />
                        )}
                        {hasUpdate && (
                          <span
                            className={`w-1 h-1 rounded-full ${
                              isSelected ? 'bg-slate-950' : 'bg-emerald-400'
                            }`}
                          />
                        )}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Compact Legend */}
            <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-slate-400">
              <span className="inline-flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                Lịch học
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
                Thi
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-300" />
                Bù / Lễ
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                Cập nhật
              </span>
            </div>
          </div>

          {/* Essential Info Below Mini Calendar */}
          <div className="bg-[#0E1525] border border-slate-800 rounded-2xl p-4 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-800">
              <div className="flex items-center gap-1 p-0.5 bg-[#0B1120] border border-slate-800 rounded-lg">
                <button
                  type="button"
                  onClick={() => setCalendarInspectorTab('day')}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded-md cursor-pointer ${
                    calendarInspectorTab === 'day'
                      ? 'bg-cyan-400 text-slate-950 font-semibold'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  Theo ngày
                </button>
                <button
                  type="button"
                  onClick={() => setCalendarInspectorTab('special')}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded-md cursor-pointer ${
                    calendarInspectorTab === 'special'
                      ? 'bg-cyan-400 text-slate-950 font-semibold'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  Thi &amp; Bù ({upcomingSpecialEvents.length})
                </button>
              </div>

              {calendarInspectorTab === 'day' && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      selectDateAndSyncMonth(shiftDateKey(focusedDateKey, -1))
                    }
                    className="px-2 py-1 text-[11px] text-slate-300 bg-[#0B1120] border border-slate-700 hover:border-cyan-400/40 rounded cursor-pointer"
                  >
                    Trước
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      selectDateAndSyncMonth(shiftDateKey(focusedDateKey, 1))
                    }
                    className="px-2 py-1 text-[11px] text-slate-300 bg-[#0B1120] border border-slate-700 hover:border-cyan-400/40 rounded cursor-pointer"
                  >
                    Sau
                  </button>
                </div>
              )}
            </div>

            {calendarInspectorTab === 'day' ? (
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[10px] uppercase tracking-widest text-cyan-400 font-semibold">
                      {focusedDateKey === todayKey ? 'Lịch hôm nay' : 'Ngày đang xem'}
                      {focusedWeek ? ` · Tuần ${focusedWeek}` : ''}
                    </p>
                    <h3 className="font-heading text-sm font-bold text-slate-50 capitalize truncate">
                      {formatViDate(parseDateKey(focusedDateKey))}
                    </h3>
                  </div>

                  {selectedDateKey && selectedDateKey !== todayKey && (
                    <button
                      type="button"
                      onClick={jumpToToday}
                      className="text-[11px] text-cyan-400 hover:underline cursor-pointer shrink-0"
                    >
                      Hôm nay
                    </button>
                  )}
                </div>

                {holidayMap.get(focusedDateKey) && (
                  <div className="p-2.5 rounded-lg bg-amber-400/10 border border-amber-400/35 text-xs text-amber-200 font-medium">
                    {holidayMap.get(focusedDateKey)} — Không có lịch học chính khóa.
                  </div>
                )}

                {focusedDayEventsByClass.length > 0 ? (
                  <div className="space-y-2.5 max-h-96 overflow-y-auto pr-0.5">
                    {focusedDayEventsByClass.map((group) => {
                      const meta = SCHEDULE_CLASS_META[group.classCode];
                      const style = getClassBadgeStyle(group.classCode);
                      return (
                        <div
                          key={group.classCode}
                          className={`rounded-lg bg-[#0B1120] border ${style.border} p-2.5 space-y-1.5`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold border rounded ${style.badge}`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
                              {meta.shortLabel}
                            </span>
                            <span className="text-[10px] font-mono text-slate-400">
                              {group.items.length} buổi
                            </span>
                          </div>

                          <div className="space-y-1.5">
                            {group.items.map((item, idx) => (
                              <div
                                key={`${item.classCode}-${item.session}-${idx}`}
                                className="px-2.5 py-1.5 rounded bg-[#0E1525] border border-slate-800/90 space-y-0.5"
                              >
                                <div className="flex items-center justify-between gap-1.5">
                                  <span className="text-[11px] font-mono font-semibold text-cyan-300">
                                    Ca {item.session}
                                  </span>
                                  <span
                                    className={`px-1.5 py-0.5 text-[10px] font-medium border rounded whitespace-nowrap ${KIND_BADGE[item.kind].style}`}
                                  >
                                    {KIND_BADGE[item.kind].label}
                                  </span>
                                </div>
                                <p className="text-xs font-bold text-slate-100 leading-snug">
                                  {item.subject}
                                </p>
                                {item.detail && (
                                  <p className="text-[11px] text-slate-400 leading-snug">
                                    {item.detail}
                                  </p>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  !holidayMap.get(focusedDateKey) && (
                    <div className="p-3 rounded-lg bg-[#0B1120] border border-slate-800 text-xs text-slate-400">
                      Không có buổi học/thi nào trong file TKB HK2 cho{' '}
                      <strong className="text-slate-200">
                        {classFilter !== 'ALL'
                          ? SCHEDULE_CLASS_META[classFilter].shortLabel
                          : activeCohortMeta
                            ? activeCohortMeta.label
                            : 'tất cả 21 lớp'}
                      </strong>{' '}
                      vào ngày này.
                    </div>
                  )
                )}

                {(focusedDayDeadlines.length > 0 || focusedDayUpdates.length > 0) && (
                  <div className="pt-2.5 border-t border-slate-800 space-y-1.5">
                    <p className="text-[10px] uppercase tracking-widest text-amber-300 font-semibold">
                      Deadline &amp; Cập nhật trùng ngày
                    </p>
                    {focusedDayDeadlines.map((dl) => (
                      <div
                        key={dl.id}
                        className="p-2.5 rounded-lg bg-amber-400/10 border border-amber-400/30 text-[11px] text-slate-200"
                      >
                        <span className="font-semibold text-amber-300">Deadline:</span>{' '}
                        {dl.title} ({dl.dueLabel})
                      </div>
                    ))}
                    {focusedDayUpdates.map((upd) => (
                      <div
                        key={upd.id}
                        className="p-2.5 rounded-lg bg-emerald-400/10 border border-emerald-400/30 text-[11px] text-slate-200"
                      >
                        <span className="font-semibold text-emerald-300">Cập nhật:</span>{' '}
                        {upd.title}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto pr-0.5">
                {upcomingSpecialEvents.length > 0 ? (
                  upcomingSpecialEvents.map((ev, idx) => {
                    const style = getClassBadgeStyle(ev.classCode);
                    return (
                      <button
                        key={`${ev.date}-${ev.classCode}-${idx}`}
                        type="button"
                        onClick={() => {
                          selectDateAndSyncMonth(ev.date);
                          setCalendarInspectorTab('day');
                        }}
                        className="w-full text-left p-2.5 rounded-lg bg-[#0B1120] border border-slate-800 hover:border-cyan-400/40 transition-colors space-y-1 cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span
                            className={`px-1.5 py-0.5 text-[10px] font-semibold border rounded ${style.badge}`}
                          >
                            {SCHEDULE_CLASS_META[ev.classCode].shortLabel}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 text-[10px] font-medium border rounded whitespace-nowrap ${KIND_BADGE[ev.kind].style}`}
                          >
                            {KIND_BADGE[ev.kind].label}
                          </span>
                        </div>
                        <p className="text-[11px] font-mono text-slate-300">
                          {ev.date.split('-').reverse().join('/')} · Tuần {ev.week} · Ca {ev.session}
                        </p>
                        <p className="text-xs font-bold text-slate-100 leading-snug">
                          {ev.subject}{' '}
                          {ev.detail && (
                            <span className="font-normal text-[11px] text-slate-400">
                              ({ev.detail})
                            </span>
                          )}
                        </p>
                      </button>
                    );
                  })
                ) : (
                  <p className="text-xs text-slate-400 p-2">
                    Không có lịch thi/bù sắp tới cho bộ lọc lớp hiện tại.
                  </p>
                )}
              </div>
            )}
          </div>
        </aside>

        {/* RIGHT COLUMN: Nhiệm vụ hệ thống (No category tabs) */}
        <section className="lg:col-span-8 min-w-0 relative overflow-hidden rounded-2xl border-2 border-cyan-400/55 bg-gradient-to-b from-[#12203A] via-[#0E1629] to-[#0A101E] p-5 sm:p-6 shadow-[0_0_50px_-14px_rgba(34,211,238,0.32)] space-y-5">
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-cyan-400 via-sky-400 to-amber-300"
          />

          <div className="flex flex-wrap items-end justify-between gap-3 pt-1">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] font-mono uppercase tracking-wider font-semibold text-cyan-300 bg-cyan-400/15 border border-cyan-400/40 rounded">
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-300" />
                  Ưu tiên theo dõi
                </span>
                <span className="text-xs font-mono text-amber-300 font-medium">
                  {activeDeadlines.length} nhiệm vụ đang mở
                </span>
              </div>
              <h2 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-white">
                Nhiệm vụ hệ thống
              </h2>
            </div>
          </div>

          <div className="bg-[#090F1E]/95 border border-cyan-500/30 rounded-xl divide-y divide-slate-800/90 overflow-hidden shadow-inner">
            {activeDeadlines.length > 0 ? (
              activeDeadlines.map((task) => {
                const isDone = completedIds.includes(task.id);
                const isOpen = expandedDeadlineIds.includes(task.id);
                const daysLeft = getCalendarDaysRemaining(task.expiresAt, now);
                const isUrgent = !isDone && daysLeft <= 3;

                return (
                  <div
                    key={task.id}
                    className={`border-l-4 transition-colors ${
                      isDone
                        ? 'border-l-emerald-500/40 bg-[#070B14]/75 opacity-80'
                        : isUrgent
                          ? 'border-l-amber-400 bg-amber-400/[0.04] hover:bg-[#131F38]/80'
                          : 'border-l-cyan-400 hover:bg-[#131F38]/75'
                    }`}
                  >
                    <div className="p-5 sm:p-6 flex flex-col gap-3.5">
                      <div className="flex items-start gap-4 min-w-0">
                        <button
                          type="button"
                          onClick={() => onToggleComplete(task.id)}
                          aria-label={
                            isDone
                              ? `Bỏ đánh dấu ${task.title}`
                              : `Đánh dấu đã xong ${task.title}`
                          }
                          className="mt-1 text-cyan-400 hover:scale-105 transition-transform shrink-0 cursor-pointer"
                        >
                          {isDone ? (
                            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                          ) : (
                            <Circle className="w-5 h-5 text-cyan-400/75" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleDeadlineExpand(task.id)}
                          className="min-w-0 flex-1 text-left cursor-pointer group"
                        >
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                            <span className="font-semibold text-cyan-300">
                              {task.category}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums text-amber-300 font-semibold">
                              {task.dueLabel}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span
                              className={`px-2 py-0.5 rounded border font-mono font-semibold ${
                                isUrgent
                                  ? 'bg-amber-400/15 text-amber-200 border-amber-400/40'
                                  : 'bg-emerald-400/10 text-emerald-300 border-emerald-400/30'
                              }`}
                            >
                              {daysLeft <= 0 ? 'Hôm nay' : `Còn ${daysLeft} ngày`}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="text-slate-300">
                              {isDone ? 'Đã hoàn thành' : task.statusLabel}
                            </span>
                          </div>
                          <h3
                            className={`mt-2 text-base sm:text-lg font-bold group-hover:text-cyan-300 transition-colors ${
                              isDone ? 'line-through text-slate-500' : 'text-white'
                            }`}
                          >
                            {task.title}
                          </h3>
                          <p className="mt-1 text-sm text-slate-200 leading-relaxed">
                            {task.summary}
                          </p>
                          <p className="mt-1.5 text-xs text-slate-400">
                            Đối tượng: {task.audience}
                          </p>
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5 pl-9">
                        {task.id === 'kst-gk-hk2-2026-2027' && (
                          <button
                            type="button"
                            onClick={() => setKstLookupOpen(true)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-md whitespace-nowrap shadow-sm cursor-pointer"
                          >
                            <Search className="w-3.5 h-3.5" />
                            <span>Tra cứu SBD / Phòng thi</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => toggleDeadlineExpand(task.id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-100 bg-[#0D162B] border border-slate-600 hover:border-cyan-400/60 hover:text-cyan-300 rounded-md whitespace-nowrap cursor-pointer"
                        >
                          <span>{isOpen ? 'Thu gọn nội dung' : 'Xem nội dung đầy đủ'}</span>
                          {isOpen ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </button>

                        {task.externalUrl && (
                          <a
                            href={task.externalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-md whitespace-nowrap shadow-sm"
                          >
                            <span>Mở cổng / Văn bản</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    </div>

                    {/* Expanded Full Content Panel */}
                    {isOpen && (
                      <div className="px-5 sm:px-6 pb-6 pt-3 pl-14 bg-[#070B14]/85 border-t border-slate-800/80 space-y-4">
                        <div className="space-y-2">
                          <p className="text-xs uppercase tracking-widest text-cyan-400 font-semibold">
                            Nội dung chi tiết từ The D25B Times
                          </p>
                          <ul className="space-y-2 text-sm text-slate-300 leading-relaxed list-disc pl-5">
                            {task.details.map((detail, idx) => (
                              <li key={idx}>{detail}</li>
                            ))}
                          </ul>
                        </div>

                        {(task.links?.length || task.actionTab) && (
                          <div className="pt-2 flex flex-wrap items-center gap-2.5">
                            {task.links?.map((link) => (
                              <HoverPreviewCard key={link.url} url={link.url} label={link.label}>
                                <a
                                  href={link.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-cyan-300 bg-cyan-400/10 border border-cyan-500/30 hover:bg-cyan-400/20 rounded-md"
                                >
                                  <span>{link.label}</span>
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                              </HoverPreviewCard>
                            ))}
                            {task.actionTab && (
                              <button
                                type="button"
                                onClick={() =>
                                  onNavigate(task.actionTab!.section, {
                                    handbookTab: task.actionTab!.handbookTab,
                                    courseId: task.actionTab!.courseId,
                                  })
                                }
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-200 bg-[#131C31] border border-slate-700 hover:border-cyan-400/50 rounded-md cursor-pointer"
                              >
                                {task.actionTab.label}
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            ) : (
              <div className="p-8 text-center space-y-2">
                <p className="text-sm font-medium text-slate-200">
                  Không có nhiệm vụ nào còn hiệu lực ở thời điểm hiện tại.
                </p>
                <p className="text-xs text-slate-400">
                  Các thông báo &amp; mốc đã quá hạn đều được lưu trữ đầy đủ trong mục Cẩm nang &amp; Học tập.
                </p>
              </div>
            )}
          </div>
        </section>
      </div>

      {kstLookupOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#04070E]/82 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="kst-lookup-modal-title"
          onClick={() => setKstLookupOpen(false)}
        >
          <div
            className="relative w-full max-w-4xl max-h-[88vh] flex flex-col rounded-2xl bg-[#0E1525] border border-amber-400/45 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between gap-3 shrink-0">
              <div>
                <h3
                  id="kst-lookup-modal-title"
                  className="font-heading text-lg font-bold text-slate-50"
                >
                  Tra cứu Tên, SBD &amp; Phòng thi — Ký sinh trùng (GK HK2 26–27)
                </h3>
                <p className="text-xs text-amber-300">
                  7h30 Chủ nhật 27/12/2026 · Giảng đường Trường Dược (41 Đinh Tiên Hoàng, P. Sài Gòn)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setKstLookupOpen(false)}
                aria-label="Đóng bảng tra cứu"
                className="p-2 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 sm:p-5 overflow-y-auto">
              <KstStudentLookupCard />
            </div>
          </div>
        </div>
      )}


      {/* 7-Day App Updates Feed */}
      <section>
        <div>
          {activeUpdates.length > 0 ? (
            <div className="bg-[#0E1525] border border-cyan-500/30 rounded-xl overflow-hidden">
              <button
                type="button"
                onClick={() => setIsUpdatesExpanded((prev) => !prev)}
                aria-expanded={isUpdatesExpanded}
                className={`w-full text-left px-5 py-4 bg-[#0B1120] hover:bg-[#131C31]/70 transition-colors flex flex-wrap items-center justify-between gap-3 cursor-pointer ${
                  isUpdatesExpanded ? 'border-b border-slate-800' : ''
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Sparkles className="w-4 h-4 text-cyan-400 shrink-0" />
                  <div className="min-w-0">
                    <h2 className="font-heading text-base sm:text-lg font-bold text-slate-50">
                      Thông báo cập nhật mới trên The D25B Times
                    </h2>
                    <p className="text-xs text-slate-400">
                      Tổng hợp những tính năng, bài giảng và thông báo mới nhất cho lớp D25B
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[11px] font-medium text-cyan-300 bg-cyan-950/60 border border-cyan-500/30 px-2.5 py-1 rounded-md">
                    {activeUpdates.length} tin mới nhất
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-300 bg-cyan-400/10 border border-cyan-500/30 px-2.5 py-1 rounded-md whitespace-nowrap">
                    <span>{isUpdatesExpanded ? 'Thu gọn' : 'Bấm để xem'}</span>
                    {isUpdatesExpanded ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </span>
                </div>
              </button>

              {isUpdatesExpanded && (
                <div className="divide-y divide-slate-800">
                  {activeUpdates.map((upd) => {
                    const isOpen = expandedUpdateIds.includes(upd.id);
                    const modDate = new Date(upd.updatedAt).toLocaleDateString('vi-VN');
                    return (
                      <div key={upd.id} className="transition-colors">
                        <button
                          type="button"
                          onClick={() => toggleUpdateExpand(upd.id)}
                          className="w-full text-left px-5 py-4 flex items-start justify-between gap-4 hover:bg-[#131C31]/70 transition-colors cursor-pointer"
                        >
                          <div className="min-w-0 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                                {upd.category}
                              </span>
                              <span className="text-slate-500">·</span>
                              <span className="text-slate-400 font-mono text-xs">
                                {modDate}
                              </span>
                              <span className="px-1.5 py-0.2 rounded text-[10px] font-semibold bg-emerald-400/10 text-emerald-300 border border-emerald-400/30">
                                Mới
                              </span>
                            </div>
                            <h3 className="text-sm sm:text-base font-bold text-slate-100">
                              {upd.title}
                            </h3>
                            <p className="text-xs sm:text-sm text-slate-300 line-clamp-2 leading-relaxed">
                              {upd.summary}
                            </p>
                          </div>
                          <span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-cyan-400 shrink-0 bg-cyan-950/40 px-2.5 py-1 rounded border border-cyan-500/20">
                            <span>{isOpen ? 'Thu gọn' : 'Xem chi tiết'}</span>
                            {isOpen ? (
                              <ChevronUp className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" />
                            )}
                          </span>
                        </button>

                        {isOpen && (
                          <div className="px-5 pb-5 pt-2 bg-[#0B1120]/70 border-t border-slate-800/70 space-y-3">
                            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                              Nội dung chi tiết:
                            </p>
                            <ul className="space-y-2 text-xs sm:text-sm text-slate-200 leading-relaxed list-disc pl-5">
                              {upd.details.map((line, i) => (
                                <li key={i}>{line}</li>
                              ))}
                            </ul>

                            {(upd.target || upd.externalUrl) && (
                              <div className="pt-2 flex flex-wrap gap-2.5">
                                {upd.target && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (upd.target!.section === 'deadline') {
                                        setCalendarInspectorTab('day');
                                        calendarRef.current?.scrollIntoView({
                                          behavior: 'smooth',
                                          block: 'start',
                                        });
                                        return;
                                      }
                                      onNavigate(upd.target!.section, {
                                        handbookTab: upd.target!.handbookTab,
                                        courseId: upd.target!.courseId,
                                      });
                                    }}
                                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg cursor-pointer transition-colors shadow-sm"
                                  >
                                    <span>{upd.target.label}</span>
                                  </button>
                                )}
                                {upd.externalUrl && (
                                  <a
                                    href={upd.externalUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-cyan-300 bg-cyan-400/10 border border-cyan-500/30 hover:bg-cyan-400/20 rounded-lg transition-colors"
                                  >
                                    <span>Xem thêm chi tiết</span>
                                    <ExternalLink className="w-3.5 h-3.5" />
                                  </a>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className="bg-[#0E1525] border border-slate-800 rounded-xl p-6 text-sm text-slate-400">
              Không có thông báo cập nhật hệ thống mới nào trong 7 ngày gần nhất.
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
