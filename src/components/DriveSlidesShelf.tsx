import { useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileText,
  FolderOpen,
} from 'lucide-react';
import { SlidePdfItem, SlideTopicGroup } from '../data/gpslSlidesData';

export interface DriveSlidesShelfProps {
  groups: SlideTopicGroup[];
  heading?: string;
  onOpenSlide: (slide: SlidePdfItem) => void;
}

function SlideThumbCard({
  slide,
  onOpen,
  priority = false,
}: {
  slide: SlidePdfItem;
  onOpen: (slide: SlidePdfItem) => void;
  priority?: boolean;
}) {
  const [thumbStage, setThumbStage] = useState<'proxy' | 'drive' | 'failed'>('proxy');
  const thumbSrc =
    thumbStage === 'proxy'
      ? `/api/drive-thumb/${slide.id}`
      : `https://drive.google.com/thumbnail?id=${encodeURIComponent(slide.fileId)}&sz=w480`;

  return (
    <button
      type="button"
      onClick={() => onOpen(slide)}
      className="group flex flex-col text-left rounded-xl border border-slate-800 hover:border-cyan-400/70 bg-gradient-to-b from-[#0E1525] to-[#0B1120] p-2 shadow-[0_6px_18px_rgba(0,0,0,0.32)] hover:shadow-[0_12px_28px_rgba(34,211,238,0.14)] transition-all duration-200 hover:-translate-y-0.5 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
    >
      <div className="relative w-full aspect-[4/3] overflow-hidden rounded-lg border border-white/10 bg-white flex items-center justify-center">
        {thumbStage !== 'failed' ? (
          <img
            src={thumbSrc}
            alt={slide.title}
            loading={priority ? 'eager' : 'lazy'}
            decoding={priority ? 'sync' : 'async'}
            fetchPriority={priority ? 'high' : 'auto'}
            onError={() => setThumbStage((prev) => (prev === 'proxy' ? 'drive' : 'failed'))}
            className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="w-full h-full bg-slate-100 flex flex-col items-center justify-center gap-1 text-slate-400">
            <FileText className="w-7 h-7" />
            <span className="text-[10px] font-mono">PDF Slide</span>
          </div>
        )}

        <div className="opacity-0 group-hover:opacity-100 absolute inset-0 bg-slate-950/35 backdrop-blur-[1px] flex items-center justify-center transition-opacity">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-cyan-400 text-slate-950 text-[11px] font-bold shadow">
            <BookOpen className="w-3 h-3" />
            Đọc ngay
          </span>
        </div>
      </div>

      <div className="pt-2 px-0.5 flex-1 flex flex-col justify-between gap-1">
        <span className="text-xs font-semibold text-slate-100 group-hover:text-cyan-300 leading-snug line-clamp-2 transition-colors">
          {slide.title}
        </span>
        <span className="inline-flex items-center justify-between gap-1 text-[10px] font-mono text-slate-400">
          <span className="inline-flex items-center gap-1 text-cyan-300/85">
            <BookOpen className="w-2.5 h-2.5" />
            Đọc trực tiếp
          </span>
          <span>{slide.sizeLabel}</span>
        </span>
      </div>
    </button>
  );
}

export function DriveSlidesShelf({
  groups,
  heading = 'Slide bài giảng theo chuyên đề',
  onOpenSlide,
}: DriveSlidesShelfProps) {
  const totalSlides = groups.reduce((acc, g) => acc + g.slides.length, 0);
  const [selectedTopic, setSelectedTopic] = useState<number | 'all'>('all');
  const [collapsedTopics, setCollapsedTopics] = useState<Set<number>>(() => new Set());

  const visibleGroups =
    selectedTopic === 'all' ? groups : groups.filter((g) => g.number === selectedTopic);

  const toggleTopic = (num: number) => {
    setCollapsedTopics((prev) => {
      const next = new Set(prev);
      if (next.has(num)) {
        next.delete(num);
      } else {
        next.add(num);
      }
      return next;
    });
  };

  const allExpanded = visibleGroups.every((g) => !collapsedTopics.has(g.number));

  const handleToggleAll = () => {
    if (allExpanded) {
      setCollapsedTopics(new Set(groups.map((g) => g.number)));
    } else {
      setCollapsedTopics(new Set());
    }
  };

  return (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs uppercase tracking-widest text-cyan-400 font-semibold">
          {heading} ({totalSlides})
        </h3>
        <button
          type="button"
          onClick={handleToggleAll}
          className="text-[11px] font-mono text-slate-400 hover:text-cyan-300 transition-colors cursor-pointer"
        >
          {allExpanded ? 'Thu gọn tất cả' : 'Mở tất cả'}
        </button>
      </div>

      {/* Topic quick filter strip */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setSelectedTopic('all')}
          className={`px-2.5 py-1 rounded-lg text-[11px] font-mono border transition-colors cursor-pointer ${
            selectedTopic === 'all'
              ? 'bg-cyan-400 text-slate-950 border-cyan-400 font-bold'
              : 'bg-[#0B1120] text-slate-300 border-slate-800 hover:border-cyan-400/50'
          }`}
        >
          Tất cả
        </button>
        {groups.map((g) => (
          <button
            key={g.number}
            type="button"
            onClick={() => {
              setSelectedTopic(g.number);
              setCollapsedTopics((prev) => {
                if (!prev.has(g.number)) return prev;
                const next = new Set(prev);
                next.delete(g.number);
                return next;
              });
            }}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-mono border transition-colors cursor-pointer ${
              selectedTopic === g.number
                ? 'bg-cyan-400 text-slate-950 border-cyan-400 font-bold'
                : g.slides.length === 0
                  ? 'bg-[#0B1120]/50 text-slate-500 border-slate-800/70 hover:border-slate-700'
                  : 'bg-[#0B1120] text-slate-300 border-slate-800 hover:border-cyan-400/50'
            }`}
            title={g.title}
          >
            {g.number}
            <span className="ml-1 opacity-70">({g.slides.length})</span>
          </button>
        ))}
      </div>

      {/* Topic sections */}
      <div className="space-y-3">
        {(() => {
          let renderedSlideCount = 0;
          return visibleGroups.map((group) => {
            const isCollapsed = collapsedTopics.has(group.number);

            return (
              <div
                key={group.number}
                className="rounded-xl border border-slate-800/90 bg-[#0B1120]/80 overflow-hidden"
              >
                <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 bg-[#0E1525]/90">
                  <button
                    type="button"
                    onClick={() => toggleTopic(group.number)}
                    className="flex-1 flex items-center gap-2 text-left min-w-0 cursor-pointer"
                  >
                    {isCollapsed ? (
                      <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                    ) : (
                      <ChevronUp className="w-4 h-4 text-cyan-400 shrink-0" />
                    )}
                    <span className="text-sm font-semibold text-slate-100 truncate">
                      {group.title}
                    </span>
                    <span className="text-[11px] font-mono text-slate-400 shrink-0">
                      ({group.slides.length} slide)
                    </span>
                  </button>

                  <a
                    href={group.folderUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={`Mở thư mục Drive ${group.title}`}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-mono text-slate-400 hover:text-cyan-300 hover:bg-slate-800/60 transition-colors shrink-0"
                  >
                    <FolderOpen className="w-3 h-3" />
                    <span className="hidden sm:inline">Thư mục</span>
                    <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                </div>

                {!isCollapsed && (
                  <div className="p-3">
                    {group.slides.length === 0 ? (
                      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 rounded-lg border border-dashed border-slate-800 text-xs text-slate-500">
                        <span>Chưa có file slide trong thư mục Google Drive này.</span>
                        <a
                          href={group.folderUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-cyan-400 hover:text-cyan-300 font-medium"
                        >
                          <span>Kiểm tra Drive</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                        {group.slides.map((slide) => {
                          const isPriority = renderedSlideCount < 8;
                          renderedSlideCount += 1;
                          return (
                            <SlideThumbCard
                              key={slide.id}
                              slide={slide}
                              onOpen={onOpenSlide}
                              priority={isPriority}
                            />
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          });
        })()}
      </div>
    </div>
  );
}
