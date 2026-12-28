import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, CalendarDays } from 'lucide-react';
import {
  HK2_HOLIDAYS,
  Hk2ScheduleEvent,
  NavSection,
} from '../data/d25bData';
import { HK2_SCHEDULE_EVENTS } from '../data/hk2ScheduleEventsData';
import { SpringBlossomAccent } from './SpringTetDecor';

type CohortFilter = 'ALL' | 'D26' | 'D25' | 'D24' | 'D23' | 'D22' | 'HD' | 'CNDP';

const COHORT_OPTIONS: { id: CohortFilter; label: string }[] = [
  { id: 'ALL', label: 'Tất cả lớp' },
  { id: 'D26', label: 'D26' },
  { id: 'D25', label: 'D25' },
  { id: 'D24', label: 'D24' },
  { id: 'D23', label: 'D23' },
  { id: 'D22', label: 'D22' },
  { id: 'HD', label: 'HD' },
  { id: 'CNDP', label: 'CNDP' },
];

const WEEKDAY_VN: Record<number, string> = {
  0: 'Chủ Nhật',
  1: 'Thứ Hai',
  2: 'Thứ Ba',
  3: 'Thứ Tư',
  4: 'Thứ Năm',
  5: 'Thứ Sáu',
  6: 'Thứ Bảy',
};

function getVietnamDateParts(date: Date) {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const parts = formatter.formatToParts(date);
  const pick = (type: string) => parts.find((p) => p.type === type)?.value || '00';
  const year = pick('year');
  const month = pick('month');
  const day = pick('day');
  const hour = pick('hour') === '24' ? '00' : pick('hour');
  const minute = pick('minute');
  const dateKey = `${year}-${month}-${day}`;
  const vnMidnight = new Date(`${dateKey}T12:00:00+07:00`);
  const weekday = WEEKDAY_VN[vnMidnight.getDay()] || '';
  return {
    dateKey,
    displayDate: `${weekday}, ${day}/${month}/${year}`,
    displayTime: `${hour}:${minute}`,
  };
}

function formatDateKeyVn(dateKey: string): string {
  const [year, month, day] = dateKey.split('-');
  if (!year || !month || !day) return dateKey;
  const d = new Date(`${dateKey}T12:00:00+07:00`);
  const weekday = WEEKDAY_VN[d.getDay()] || '';
  return `${weekday}, ${day}/${month}/${year}`;
}

function matchesCohort(classCode: string, filter: CohortFilter): boolean {
  if (filter === 'ALL') return true;
  if (filter === 'CNDP') return classCode.startsWith('CNDP');
  return classCode.startsWith(filter);
}

function getKindMeta(kind: Hk2ScheduleEvent['kind']) {
  if (kind === 'exam') {
    return { label: 'Thi / KT', cls: 'text-rose-300 font-semibold' };
  }
  if (kind === 'practice') {
    return { label: 'Thực tập', cls: 'text-emerald-300 font-medium' };
  }
  return { label: 'Lý thuyết', cls: 'text-amber-300 font-medium' };
}

function sortScheduleEvents(list: Hk2ScheduleEvent[]) {
  const sessionRank = (s: string) => {
    const low = s.toLowerCase();
    if (low.includes('sáng')) return 0;
    if (low.includes('chiều')) return 1;
    return 2;
  };
  return [...list].sort((a, b) => {
    const sd = sessionRank(a.session) - sessionRank(b.session);
    if (sd !== 0) return sd;
    const cd = a.classCode.localeCompare(b.classCode, 'vi');
    if (cd !== 0) return cd;
    return a.subject.localeCompare(b.subject, 'vi');
  });
}

function formatClassListCompact(classes: string[]): string {
  const unique = [...new Set(classes)].sort((a, b) => a.localeCompare(b, 'vi'));
  if (unique.length <= 2) return unique.join(', ');
  // Collapse full 4-section cohorts like D25A, D25B, D25C, D25D -> D25A–D
  const match = unique[0].match(/^([A-Z]+\d+)A$/);
  if (match && unique.length === 4) {
    const prefix = match[1];
    if (
      unique[1] === `${prefix}B` &&
      unique[2] === `${prefix}C` &&
      unique[3] === `${prefix}D`
    ) {
      return `${prefix}A–D`;
    }
  }
  return unique.join(', ');
}

interface TodayScheduleCardProps {
  onNavigate: (section: NavSection) => void;
}

export function TodayScheduleCard({ onNavigate }: TodayScheduleCardProps) {
  const [now, setNow] = useState(() => new Date());
  const [cohortFilter, setCohortFilter] = useState<CohortFilter>('ALL');

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const vnNow = useMemo(() => getVietnamDateParts(now), [now]);

  const holidayToday = useMemo(
    () => HK2_HOLIDAYS.find((h) => h.date === vnNow.dateKey) || null,
    [vnNow.dateKey]
  );

  const scopedEvents = useMemo(
    () => HK2_SCHEDULE_EVENTS.filter((e) => matchesCohort(e.classCode, cohortFilter)),
    [cohortFilter]
  );

  const todayEvents = useMemo(
    () => sortScheduleEvents(scopedEvents.filter((e) => e.date === vnNow.dateKey)),
    [scopedEvents, vnNow.dateKey]
  );

  const nextDayData = useMemo(() => {
    if (todayEvents.length > 0) return null;
    const futureDates = scopedEvents
      .filter((e) => e.date > vnNow.dateKey)
      .map((e) => e.date);
    if (futureDates.length === 0) return null;
    const nextDate = futureDates.reduce((min, cur) => (cur < min ? cur : min));
    return {
      dateKey: nextDate,
      label: formatDateKeyVn(nextDate),
      events: sortScheduleEvents(scopedEvents.filter((e) => e.date === nextDate)),
    };
  }, [scopedEvents, todayEvents.length, vnNow.dateKey]);

  const upcomingExams = useMemo(() => {
    const exams = scopedEvents.filter((e) =>
      todayEvents.length > 0
        ? e.kind === 'exam' && e.date > vnNow.dateKey
        : e.kind === 'exam' && e.date >= vnNow.dateKey
    );
    const grouped = new Map<
      string,
      { date: string; session: string; subject: string; classes: string[] }
    >();
    for (const ev of exams) {
      const key = `${ev.date}|${ev.session}|${ev.subject}`;
      const existing = grouped.get(key);
      if (existing) {
        existing.classes.push(ev.classCode);
      } else if (grouped.size < 3) {
        grouped.set(key, {
          date: ev.date,
          session: ev.session,
          subject: ev.subject,
          classes: [ev.classCode],
        });
      }
    }
    return [...grouped.values()];
  }, [scopedEvents, todayEvents.length, vnNow.dateKey]);

  const activeRows = todayEvents.length > 0 ? todayEvents : nextDayData?.events || [];

  const uniqueClassesCount = useMemo(
    () => new Set(activeRows.map((r) => r.classCode)).size,
    [activeRows]
  );

  return (
    <div className="w-full h-full bg-gradient-to-b from-[#140D18] via-[#0E1522] to-[#0C1320] border border-amber-400/35 rounded-xl p-5 sm:p-7 flex flex-col justify-between gap-5 shadow-[0_14px_34px_-20px_rgba(245,158,11,0.32)]">
      <div className="space-y-4">
        {/* Card Header with Real-Time Vietnam Date */}
        <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-800/90">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-400 font-medium">
              <SpringBlossomAccent className="w-4 h-3.5 shrink-0" />
              <span className="text-amber-300 font-semibold">
                Lịch học &amp; thi trong ngày · Toàn bộ các lớp
              </span>
            </div>
            <h2 className="font-heading text-2xl sm:text-3xl font-bold text-slate-50 leading-tight">
              {vnNow.displayDate}
            </h2>
            <p className="text-xs font-mono tabular-nums text-slate-400">
              Thời gian thực · {vnNow.displayTime} (GMT+7)
              {holidayToday ? ` · ${holidayToday.label}` : ''}
            </p>
          </div>

          <CalendarDays className="w-5 h-5 text-amber-300 shrink-0 mt-1" aria-hidden="true" />
        </div>

        {/* Cohort Filter Strip — defaults to ALL classes */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1 p-1 bg-[#070B14] border border-slate-800 rounded-lg overflow-x-auto max-w-full">
            {COHORT_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setCohortFilter(opt.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  cohortFilter === opt.id
                    ? 'bg-amber-400 text-slate-950 font-semibold'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {activeRows.length > 0 && (
            <span className="text-[11px] font-mono tabular-nums text-slate-400 whitespace-nowrap">
              {activeRows.length} buổi · {uniqueClassesCount} lớp
            </span>
          )}
        </div>

        {/* Status Note When Today Is Free */}
        {todayEvents.length === 0 && (
          <div className="px-3.5 py-2.5 rounded-lg bg-[#091318] border border-slate-800/90 text-xs sm:text-sm text-slate-300 leading-relaxed">
            {holidayToday ? (
              <span>
                Hôm nay là <strong className="text-amber-300">{holidayToday.label}</strong> — không có lịch học.
              </span>
            ) : (
              <span>
                Hôm nay không có lịch học/thi cho{' '}
                <strong className="text-slate-100">
                  {cohortFilter === 'ALL' ? 'toàn bộ các lớp' : `khối ${cohortFilter}`}
                </strong>
                .
              </span>
            )}
            {nextDayData && (
              <span className="block mt-1 text-xs text-emerald-300 font-medium">
                Hiển thị ngày có lịch gần nhất tiếp theo: {nextDayData.label}
              </span>
            )}
          </div>
        )}

        {/* Full All-Classes Schedule Table (Scrollable with Sticky Header) */}
        {activeRows.length > 0 ? (
          <div className="overflow-auto max-h-[380px] rounded-lg border border-slate-800/90 bg-[#070B14]/70">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead className="sticky top-0 z-10 bg-[#0B121D] border-b border-slate-800 text-[11px] font-mono text-slate-400">
                <tr>
                  <th scope="col" className="py-2.5 pl-3.5 pr-2 font-medium whitespace-nowrap">
                    Buổi
                  </th>
                  <th scope="col" className="py-2.5 px-2.5 font-medium whitespace-nowrap">
                    Lớp
                  </th>
                  <th scope="col" className="py-2.5 px-2.5 font-medium">
                    Môn học
                  </th>
                  <th scope="col" className="py-2.5 pl-2 pr-3.5 font-medium text-right whitespace-nowrap">
                    Phòng / Ghi chú
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/75">
                {activeRows.map((ev, idx) => {
                  const kindMeta = getKindMeta(ev.kind);
                  return (
                    <tr
                      key={`${ev.date}-${ev.classCode}-${ev.session}-${ev.subject}-${idx}`}
                      className="hover:bg-[#111A2B]/80 transition-colors"
                    >
                      <td className="py-2.5 pl-3.5 pr-2 align-top font-mono text-xs text-slate-200 whitespace-nowrap">
                        {ev.session}
                      </td>
                      <td className="py-2.5 px-2.5 align-top font-mono text-xs font-semibold text-amber-300 whitespace-nowrap">
                        {ev.classCode}
                      </td>
                      <td className="py-2.5 px-2.5 align-top leading-snug min-w-[160px]">
                        <span className="block font-medium text-slate-100">{ev.subject}</span>
                        <span className={`text-[11px] ${kindMeta.cls}`}>{kindMeta.label}</span>
                      </td>
                      <td className="py-2.5 pl-2 pr-3.5 align-top text-right text-xs text-slate-300 whitespace-nowrap tabular-nums">
                        {ev.detail || '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-4 py-6 text-center text-xs sm:text-sm text-slate-400 rounded-lg border border-dashed border-slate-800">
            Chưa có lịch học tiếp theo trong dữ liệu HK2 cho bộ lọc này.
          </div>
        )}

        {/* Upcoming Exam Peek */}
        {upcomingExams.length > 0 && (
          <div className="pt-3 border-t border-slate-800/80 space-y-2">
            <p className="text-[11px] font-medium text-rose-300">
              Lịch thi sắp tới ({cohortFilter === 'ALL' ? 'Toàn trường' : cohortFilter})
            </p>
            <div className="space-y-1.5">
              {upcomingExams.map((ex, i) => (
                <div
                  key={`${ex.date}-${ex.session}-${ex.subject}-${i}`}
                  className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-200"
                >
                  <span className="font-medium min-w-0 truncate">
                    {ex.subject}{' '}
                    <span className="font-mono text-[11px] text-slate-400">
                      ({formatClassListCompact(ex.classes)})
                    </span>
                  </span>
                  <span className="font-mono tabular-nums text-amber-300 whitespace-nowrap">
                    {formatDateKeyVn(ex.date)} · {ex.session}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Footer Action */}
      <div className="pt-4 border-t border-slate-800/90 flex items-center justify-between gap-3">
        <span className="text-xs text-slate-400 tabular-nums">
          {todayEvents.length > 0
            ? `${todayEvents.length} buổi hôm nay · ${uniqueClassesCount} lớp`
            : nextDayData
              ? `${nextDayData.events.length} buổi ngày kế tiếp · ${uniqueClassesCount} lớp`
              : 'Học kỳ 2 · 2026–2027'}
        </span>
        <button
          type="button"
          onClick={() => onNavigate('deadline')}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-amber-300 hover:text-amber-200 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>Xem lịch đầy đủ</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
