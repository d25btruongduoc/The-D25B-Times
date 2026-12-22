import { useEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Clock,
  ListTodo,
} from 'lucide-react';
import {
  DeadlineTask,
  getActiveDeadlines,
  getCalendarDaysRemaining,
  HandbookTab,
  NavSection,
} from '../data/d25bData';

interface QuickTasksDrawerProps {
  completedIds: string[];
  onToggleComplete: (id: string) => void;
  onNavigate: (
    section: NavSection,
    options?: { courseId?: string; handbookTab?: HandbookTab }
  ) => void;
  hidden?: boolean;
}

function getCountdownLabel(expiresAt: string, now: Date): { text: string; urgent: boolean } {
  const days = getCalendarDaysRemaining(expiresAt, now);
  if (days < 0) return { text: 'Sắp đóng', urgent: true };
  if (days === 0) return { text: 'Hôm nay', urgent: true };
  if (days === 1) return { text: 'Còn 1 ngày', urgent: true };
  if (days <= 3) return { text: `Còn ${days} ngày`, urgent: true };
  return { text: `Còn ${days} ngày`, urgent: false };
}

export function QuickTasksDrawer({
  completedIds,
  onToggleComplete,
  onNavigate,
  hidden = false,
}: QuickTasksDrawerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [now, setNow] = useState<Date>(() => new Date());
  const [dragOffsetY, setDragOffsetY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const dragStartYRef = useRef<number | null>(null);
  const draggedDistanceRef = useRef(0);
  const handleStartYRef = useRef<number | null>(null);
  const handleDraggedRef = useRef(false);

  // Keep remaining days & auto-pruned tasks accurate
  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(new Date());
    }, 60_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setNow(new Date());
    } else {
      setDragOffsetY(0);
      setIsDragging(false);
    }
  }, [isOpen]);

  // Close with Escape
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  const activeTasks = useMemo(() => getActiveDeadlines(now), [now]);
  const completedCount = useMemo(
    () => activeTasks.filter((t) => completedIds.includes(t.id)).length,
    [activeTasks, completedIds]
  );
  const pendingCount = activeTasks.length - completedCount;

  const handleOpenTask = (task: DeadlineTask) => {
    setIsOpen(false);
    if (task.actionTab) {
      onNavigate(task.actionTab.section, {
        courseId: task.actionTab.courseId,
        handbookTab: task.actionTab.handbookTab,
      });
    } else {
      onNavigate('deadline');
    }
  };

  // Collapsed bottom-edge handle: supports both tap/click and swipe/drag upward
  const onHandlePointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    handleStartYRef.current = e.clientY;
    handleDraggedRef.current = false;
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const onHandlePointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (handleStartYRef.current === null) return;
    const deltaY = handleStartYRef.current - e.clientY; // positive when dragged up
    if (deltaY > 26 && !handleDraggedRef.current) {
      handleDraggedRef.current = true;
      handleStartYRef.current = null;
      setIsOpen(true);
    }
  };

  const onHandlePointerUp = () => {
    handleStartYRef.current = null;
  };

  const onHandleClick = () => {
    if (handleDraggedRef.current) {
      handleDraggedRef.current = false;
      return;
    }
    setIsOpen(true);
  };

  // Expanded sheet drag-handle: supports drag-down to dismiss
  const onSheetDragStart = (e: ReactPointerEvent<HTMLDivElement>) => {
    dragStartYRef.current = e.clientY;
    draggedDistanceRef.current = 0;
    setIsDragging(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const onSheetDragMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (dragStartYRef.current === null) return;
    const delta = Math.max(0, e.clientY - dragStartYRef.current);
    draggedDistanceRef.current = delta;
    setDragOffsetY(delta);
  };

  const onSheetDragEnd = () => {
    const distance = draggedDistanceRef.current;
    dragStartYRef.current = null;
    draggedDistanceRef.current = 0;
    setIsDragging(false);
    if (distance >= 75) {
      setIsOpen(false);
    }
    setDragOffsetY(0);
  };

  if (hidden) return null;

  return (
    <>
      {/* Collapsed Bottom-Left Pull-Up Arrow Handle */}
      {!isOpen && (
        <button
          type="button"
          onPointerDown={onHandlePointerDown}
          onPointerMove={onHandlePointerMove}
          onPointerUp={onHandlePointerUp}
          onPointerCancel={onHandlePointerUp}
          onClick={onHandleClick}
          aria-expanded={isOpen}
          aria-controls="quick-tasks-drawer-panel"
          aria-label="Kéo lên để xem nhanh nhiệm vụ hệ thống"
          style={{ touchAction: 'none' }}
          className="fixed bottom-0 left-3 sm:left-6 z-40 group flex items-center gap-2 px-3.5 py-2 rounded-t-xl bg-[#0B1220]/95 backdrop-blur-md border border-b-0 border-cyan-500/45 hover:border-amber-400/70 shadow-[0_-6px_24px_rgba(2,6,23,0.7)] text-slate-100 hover:text-amber-200 transition-colors cursor-pointer"
        >
          <span className="flex items-center justify-center w-5 h-5 rounded-md bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 group-hover:text-amber-300 group-hover:border-amber-400/45 group-hover:-translate-y-0.5 transition-all">
            <ChevronUp className="w-3.5 h-3.5" />
          </span>
          <span className="text-xs font-semibold tracking-wide whitespace-nowrap">
            Nhiệm vụ
          </span>
          {activeTasks.length > 0 && (
            <span
              className={`min-w-[18px] h-[18px] px-1 inline-flex items-center justify-center rounded-full text-[10px] font-mono font-bold tabular-nums ${
                pendingCount > 0
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/40'
              }`}
            >
              {pendingCount > 0 ? pendingCount : '✓'}
            </span>
          )}
        </button>
      )}

      {/* Backdrop */}
      {isOpen && (
        <div
          aria-hidden="true"
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 z-[55] bg-slate-950/60 backdrop-blur-[2px] transition-opacity"
        />
      )}

      {/* Slide-Up Tasks Sheet */}
      {isOpen && (
        <section
          id="quick-tasks-drawer-panel"
          role="dialog"
          aria-modal="true"
          aria-label="Danh sách nhiệm vụ hệ thống"
          style={{
            transform: dragOffsetY > 0 ? `translateY(${dragOffsetY}px)` : 'translateY(0)',
            transition: isDragging ? 'none' : 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
          className="fixed inset-x-0 bottom-0 z-[56] flex justify-center px-2 sm:px-4 pointer-events-none"
        >
          <div className="pointer-events-auto tasks-sheet-enter w-full max-w-2xl rounded-t-2xl border border-b-0 border-slate-700/90 bg-[#0A101D] shadow-[0_-18px_48px_rgba(2,6,23,0.85)] overflow-hidden">
            {/* Drag Handle Bar */}
            <div
              onPointerDown={onSheetDragStart}
              onPointerMove={onSheetDragMove}
              onPointerUp={onSheetDragEnd}
              onPointerCancel={onSheetDragEnd}
              style={{ touchAction: 'none' }}
              className="flex flex-col items-center pt-2.5 pb-1 cursor-grab active:cursor-grabbing select-none"
            >
              <span className="w-10 h-1 rounded-full bg-slate-600/80" />
            </div>

            {/* Header */}
            <div className="px-4 sm:px-5 pb-3 pt-1 flex items-center justify-between gap-3 border-b border-slate-800/90">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-cyan-500/15 border border-cyan-500/35 text-cyan-300 shrink-0">
                  <ListTodo className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <h2 className="font-heading text-sm sm:text-base font-bold text-slate-50 truncate">
                    Nhiệm vụ hệ thống
                  </h2>
                  <p className="text-[11px] font-mono text-slate-400 tabular-nums">
                    {activeTasks.length === 0
                      ? 'Không có hạn chót đang mở'
                      : pendingCount > 0
                        ? `Còn ${pendingCount}/${activeTasks.length} việc cần làm`
                        : `Đã hoàn thành tất cả (${activeTasks.length}/${activeTasks.length})`}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Thu gọn bảng nhiệm vụ"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 text-xs font-medium text-slate-200 transition-colors cursor-pointer shrink-0"
              >
                <ChevronDown className="w-4 h-4" />
                <span className="hidden sm:inline">Thu gọn</span>
              </button>
            </div>

            {/* Concise Task List (no detailed descriptions) */}
            <div className="max-h-[55vh] overflow-y-auto divide-y divide-slate-800/70">
              {activeTasks.length === 0 ? (
                <div className="px-5 py-8 text-center text-sm text-slate-400">
                  Hiện tại chưa có nhiệm vụ hệ thống nào đang mở.
                </div>
              ) : (
                activeTasks.map((task) => {
                  const isDone = completedIds.includes(task.id);
                  const countdown = getCountdownLabel(task.expiresAt, now);

                  return (
                    <div
                      key={task.id}
                      className={`px-4 sm:px-5 py-3 flex items-center gap-3 transition-colors hover:bg-slate-900/70 ${
                        isDone ? 'opacity-60' : ''
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onToggleComplete(task.id)}
                        aria-label={
                          isDone
                            ? `Đánh dấu chưa xong: ${task.title}`
                            : `Đánh dấu hoàn thành: ${task.title}`
                        }
                        className="shrink-0 text-slate-400 hover:text-cyan-300 transition-colors cursor-pointer"
                      >
                        {isDone ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                        ) : (
                          <Circle className="w-5 h-5" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenTask(task)}
                        className="flex-1 min-w-0 text-left group cursor-pointer"
                      >
                        <p
                          className={`text-xs sm:text-sm font-semibold leading-snug line-clamp-2 ${
                            isDone
                              ? 'line-through text-slate-400'
                              : 'text-slate-100 group-hover:text-cyan-200'
                          }`}
                        >
                          {task.title}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] font-mono">
                          <span className="inline-flex items-center gap-1 text-slate-400">
                            <Clock className="w-3 h-3 shrink-0" />
                            <span>{task.dueLabel}</span>
                          </span>
                          {!isDone && (
                            <span
                              className={
                                countdown.urgent
                                  ? 'text-amber-300 font-semibold'
                                  : 'text-cyan-300'
                              }
                            >
                              · {countdown.text}
                            </span>
                          )}
                          {!isDone && task.statusLabel === 'Khẩn cấp' && (
                            <span className="text-rose-300 font-semibold">· Khẩn</span>
                          )}
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenTask(task)}
                        aria-label={`Mở nhiệm vụ: ${task.title}`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-200 hover:bg-slate-800/80 transition-colors shrink-0 cursor-pointer"
                      >
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer Link */}
            <div className="px-4 sm:px-5 py-2.5 border-t border-slate-800/90 bg-[#080D18] flex items-center justify-end">
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onNavigate('deadline');
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300 hover:text-cyan-200 transition-colors cursor-pointer"
              >
                <span>Mở trang Deadline đầy đủ</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
