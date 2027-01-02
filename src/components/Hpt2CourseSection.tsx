import { useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  FileText,
  GraduationCap,
  Mail,
  MapPin,
  Phone,
  UserCheck,
} from 'lucide-react';
import {
  HPT2_SLIDE_GROUPS,
  HPT2_SYLLABUS_META,
  HPT2_SYLLABUS_PDF,
  HPT2_SYLLABUS_TOPICS,
  Hpt2PdfItem,
} from '../data/hpt2SlidesData';
import { resolveAssetUrl } from '../utils/previewUtils';
import type { ActiveReaderConfig } from './StudyView';

interface Hpt2CourseSectionProps {
  onOpenReader: (cfg: ActiveReaderConfig) => void;
}

function buildReaderConfig(item: Hpt2PdfItem): ActiveReaderConfig {
  const resolved = resolveAssetUrl(item.url);
  return {
    bookId: item.id,
    title: item.title,
    pdfUrl: resolved,
    downloadUrl: resolved,
    directDownloadUrl: resolved,
    folderUrl: resolved,
    sizeLabel: `${item.pagesLabel} · ${item.sizeLabel}`,
  };
}

function Hpt2SlideThumbCard({
  slide,
  onOpen,
  priority = false,
}: {
  slide: Hpt2PdfItem;
  onOpen: (slide: Hpt2PdfItem) => void;
  priority?: boolean;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const thumbSrc = resolveAssetUrl(slide.thumbnailUrl);

  return (
    <button
      type="button"
      onClick={() => onOpen(slide)}
      title={`${slide.title} — ${slide.author} (${slide.pagesLabel})`}
      className="group flex flex-col text-left rounded-xl border border-slate-800 hover:border-cyan-400/70 bg-gradient-to-b from-[#0E1525] to-[#0B1120] p-2 shadow-[0_6px_18px_rgba(0,0,0,0.32)] hover:shadow-[0_12px_28px_rgba(34,211,238,0.14)] transition-all duration-200 hover:-translate-y-0.5 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
    >
      <div className="relative w-full aspect-[4/3] overflow-hidden rounded-lg border border-white/10 bg-white flex items-center justify-center">
        {!imgFailed ? (
          <img
            src={thumbSrc}
            alt={slide.title}
            loading={priority ? 'eager' : 'lazy'}
            decoding={priority ? 'sync' : 'async'}
            fetchPriority={priority ? 'high' : 'auto'}
            onError={() => setImgFailed(true)}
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

export function Hpt2CourseSection({ onOpenReader }: Hpt2CourseSectionProps) {
  const [showSyllabusDetails, setShowSyllabusDetails] = useState(false);
  const [selectedTopic, setSelectedTopic] = useState<number | 'all'>('all');
  const [collapsedTopics, setCollapsedTopics] = useState<Set<number>>(() => new Set());
  const [syllabusThumbFailed, setSyllabusThumbFailed] = useState(false);

  const totalSlides = HPT2_SLIDE_GROUPS.reduce((sum, g) => sum + g.slides.length, 0);
  const visibleGroups =
    selectedTopic === 'all'
      ? HPT2_SLIDE_GROUPS
      : HPT2_SLIDE_GROUPS.filter((g) => g.number === selectedTopic);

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
      setCollapsedTopics(new Set(HPT2_SLIDE_GROUPS.map((g) => g.number)));
    } else {
      setCollapsedTopics(new Set());
    }
  };

  const syllabusUrl = resolveAssetUrl(HPT2_SYLLABUS_PDF.url);
  const syllabusThumb = resolveAssetUrl(HPT2_SYLLABUS_PDF.thumbnailUrl);

  return (
    <div className="space-y-6">
      {/* 1. Đề Cương Chi Tiết Học Phần */}
      <div className="rounded-xl border border-slate-800 bg-[#0B1120] p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row gap-4 sm:items-start">
          {/* Portrait Cover Preview of Đề cương */}
          <button
            type="button"
            onClick={() => onOpenReader(buildReaderConfig(HPT2_SYLLABUS_PDF))}
            className="group relative w-32 sm:w-36 shrink-0 aspect-[3/4] rounded-lg overflow-hidden border border-white/15 bg-white shadow-[0_8px_22px_rgba(0,0,0,0.4)] hover:border-cyan-400/75 transition-all cursor-pointer self-center sm:self-start"
            title="Bấm để đọc Đề cương chi tiết"
          >
            {!syllabusThumbFailed ? (
              <img
                src={syllabusThumb}
                alt={HPT2_SYLLABUS_PDF.title}
                onError={() => setSyllabusThumbFailed(true)}
                className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]"
              />
            ) : (
              <div className="w-full h-full bg-slate-100 flex flex-col items-center justify-center gap-1 text-slate-500">
                <FileText className="w-8 h-8" />
                <span className="text-[11px] font-mono">Đề cương PDF</span>
              </div>
            )}
            <div className="opacity-0 group-hover:opacity-100 absolute inset-0 bg-slate-950/35 backdrop-blur-[1px] flex items-center justify-center transition-opacity">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-cyan-400 text-slate-950 text-[11px] font-bold shadow">
                <BookOpen className="w-3 h-3" />
                Đọc ngay
              </span>
            </div>
          </button>

          {/* Info & Actions */}
          <div className="flex-1 min-w-0 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] font-mono font-bold uppercase tracking-wider bg-cyan-400 text-slate-950 rounded">
                <FileText className="w-3 h-3" />
                <span>Đề cương chi tiết</span>
              </span>
              <span className="text-[11px] font-mono text-slate-300">
                Mã HP: <strong className="text-cyan-300">{HPT2_SYLLABUS_META.courseCode}</strong>
              </span>
              <span className="text-[11px] font-mono text-slate-400">
                · {HPT2_SYLLABUS_PDF.pagesLabel} · {HPT2_SYLLABUS_PDF.sizeLabel}
              </span>
            </div>

            <div>
              <h3 className="font-heading text-lg sm:text-xl font-bold text-slate-50">
                {HPT2_SYLLABUS_PDF.title}
              </h3>
              <p className="mt-1 text-xs sm:text-sm text-slate-300 leading-relaxed">
                {HPT2_SYLLABUS_META.description}
              </p>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
              <div className="rounded-lg bg-[#070B14] border border-slate-800 px-3 py-2">
                <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400">Số tín chỉ</p>
                <p className="mt-0.5 text-xs font-semibold text-slate-100">2 TC (2 LT · 0 TH)</p>
              </div>
              <div className="rounded-lg bg-[#070B14] border border-slate-800 px-3 py-2">
                <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400">Số tiết</p>
                <p className="mt-0.5 text-xs font-semibold text-slate-100">
                  {HPT2_SYLLABUS_META.theoryHours} LT · {HPT2_SYLLABUS_META.selfStudyHours} tự học
                </p>
              </div>
              <div className="rounded-lg bg-[#070B14] border border-slate-800 px-3 py-2">
                <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400">Đánh giá LT</p>
                <p className="mt-0.5 text-xs font-semibold text-cyan-300">30% GK · 35% TN · 35% Viết</p>
              </div>
              <div className="rounded-lg bg-[#070B14] border border-slate-800 px-3 py-2">
                <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400">Phụ trách</p>
                <p className="mt-0.5 text-xs font-semibold text-slate-100 truncate" title={HPT2_SYLLABUS_META.contact.coordinator}>
                  {HPT2_SYLLABUS_META.contact.coordinator}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => onOpenReader(buildReaderConfig(HPT2_SYLLABUS_PDF))}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs sm:text-sm font-bold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <BookOpen className="w-4 h-4" />
                <span>Đọc Đề cương</span>
              </button>
              <a
                href={syllabusUrl}
                download={HPT2_SYLLABUS_PDF.downloadName}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-mono font-medium text-cyan-200 hover:text-white bg-[#070B14] hover:bg-[#131C31] border border-cyan-500/35 rounded-lg transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Tải PDF</span>
              </a>
              <a
                href={syllabusUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Mở đề cương trong tab mới"
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-mono text-slate-300 hover:text-cyan-300 bg-[#070B14] hover:bg-[#131C31] border border-slate-700 rounded-lg transition-colors whitespace-nowrap"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Tab mới</span>
              </a>
            </div>
          </div>
        </div>

        {/* Toggleable Detailed Syllabus Breakdown */}
        <div className="pt-2 border-t border-slate-800/80">
          <button
            type="button"
            onClick={() => setShowSyllabusDetails((prev) => !prev)}
            className="w-full flex items-center justify-between gap-2 py-1 text-left text-xs font-mono font-medium text-cyan-300 hover:text-cyan-200 transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-1.5">
              <GraduationCap className="w-3.5 h-3.5" />
              <span>
                {showSyllabusDetails
                  ? 'Ẩn tóm tắt chi tiết Đề cương (Phân bổ tiết, Đánh giá, CLO, Giáo trình)'
                  : 'Xem tóm tắt chi tiết Đề cương (Phân bổ tiết, Đánh giá, CLO, Giáo trình)'}
              </span>
            </span>
            {showSyllabusDetails ? (
              <ChevronUp className="w-4 h-4 shrink-0" />
            ) : (
              <ChevronDown className="w-4 h-4 shrink-0" />
            )}
          </button>

          {showSyllabusDetails && (
            <div className="mt-3 space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                <div className="rounded-lg bg-[#070B14] border border-slate-800 p-3.5 space-y-2.5">
                  <h4 className="text-xs font-mono uppercase tracking-wider text-cyan-400 font-semibold">
                    Phương pháp đánh giá (100%)
                  </h4>
                  <div className="divide-y divide-slate-800/80">
                    {HPT2_SYLLABUS_META.assessments.map((a) => (
                      <div
                        key={`${a.component}-${a.method}`}
                        className="py-2 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-medium text-slate-100">{a.component}</p>
                          <p className="text-slate-400">
                            {a.method} · {a.clo}
                          </p>
                        </div>
                        <span className="font-mono font-bold text-cyan-300 shrink-0">
                          {a.weight}
                        </span>
                      </div>
                    ))}
                  </div>
                  <p className="text-[11px] text-amber-300/95 bg-amber-500/10 border border-amber-500/25 rounded px-2.5 py-1.5">
                    {HPT2_SYLLABUS_META.attendanceRule}
                  </p>
                </div>

                <div className="rounded-lg bg-[#070B14] border border-slate-800 p-3.5 space-y-2.5">
                  <h4 className="text-xs font-mono uppercase tracking-wider text-cyan-400 font-semibold">
                    Chuẩn đầu ra học phần (CLO)
                  </h4>
                  <ul className="space-y-2">
                    {HPT2_SYLLABUS_META.clos.map((clo) => (
                      <li key={clo.code} className="text-xs text-slate-200 leading-relaxed flex gap-2">
                        <span className="font-mono font-bold text-cyan-300 shrink-0">
                          {clo.code}
                        </span>
                        <span>{clo.description}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="pt-2 border-t border-slate-800/80 text-xs text-slate-300">
                    <span className="text-slate-400">Học phần tiên quyết / học trước / song hành:</span>{' '}
                    <strong className="text-slate-100">{HPT2_SYLLABUS_META.prerequisite}</strong>
                  </div>
                </div>
              </div>

              <div className="rounded-lg bg-[#070B14] border border-slate-800 overflow-hidden">
                <div className="px-3.5 py-2.5 border-b border-slate-800 flex items-center justify-between gap-2">
                  <h4 className="text-xs font-mono uppercase tracking-wider text-cyan-400 font-semibold">
                    Nội dung giảng dạy &amp; Phân bổ tiết (10 chuyên đề)
                  </h4>
                  <span className="text-[11px] font-mono text-slate-400">
                    Tổng: 30 LT / 70 tự học
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#0E1525] text-slate-400 font-mono text-[11px]">
                        <th className="py-2 px-3 w-10">#</th>
                        <th className="py-2 px-3">Nội dung</th>
                        <th className="py-2 px-3 text-right whitespace-nowrap">Lên lớp</th>
                        <th className="py-2 px-3 text-right whitespace-nowrap">Tự học</th>
                        <th className="py-2 px-3 whitespace-nowrap">CĐR</th>
                        <th className="py-2 px-3 whitespace-nowrap">Đánh giá</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70 text-slate-200">
                      {HPT2_SYLLABUS_TOPICS.map((topic, idx) => (
                        <tr key={topic.title} className="hover:bg-[#0E1525]/60">
                          <td className="py-2 px-3 font-mono text-cyan-400">
                            {String(idx + 1).padStart(2, '0')}
                          </td>
                          <td className="py-2 px-3 font-medium">{topic.title}</td>
                          <td className="py-2 px-3 text-right font-mono">{topic.classHours}</td>
                          <td className="py-2 px-3 text-right font-mono text-slate-400">
                            {topic.selfStudyHours}
                          </td>
                          <td className="py-2 px-3 font-mono text-[11px] text-slate-300">
                            {topic.clo}
                          </td>
                          <td className="py-2 px-3 text-[11px] text-slate-400 whitespace-nowrap">
                            {topic.assessment}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
                <div className="lg:col-span-7 rounded-lg bg-[#070B14] border border-slate-800 p-3.5 space-y-2.5 text-xs">
                  <h4 className="font-mono uppercase tracking-wider text-cyan-400 font-semibold">
                    Giáo trình &amp; Tài liệu tham khảo
                  </h4>
                  <p className="text-slate-100 leading-relaxed">
                    <span className="text-cyan-300 font-semibold">Giáo trình chính:</span>{' '}
                    {HPT2_SYLLABUS_META.primaryTextbook}
                  </p>
                  <ul className="space-y-1 text-slate-300 list-disc pl-4 leading-relaxed">
                    {HPT2_SYLLABUS_META.references.map((ref) => (
                      <li key={ref}>{ref}</li>
                    ))}
                  </ul>
                  <p className="pt-1 text-[11px] text-slate-400 leading-relaxed">
                    <strong className="text-slate-300">Phần mềm &amp; Dược điển:</strong>{' '}
                    {HPT2_SYLLABUS_META.softwareAndPharmacopoeia.join(' · ')}
                  </p>
                </div>

                <div className="lg:col-span-5 rounded-lg bg-[#070B14] border border-slate-800 p-3.5 space-y-2 text-xs">
                  <h4 className="font-mono uppercase tracking-wider text-cyan-400 font-semibold">
                    Phụ trách học phần
                  </h4>
                  <p className="text-slate-200 flex items-start gap-2">
                    <UserCheck className="w-3.5 h-3.5 text-cyan-400 mt-0.5 shrink-0" />
                    <span>
                      <strong className="text-slate-100">{HPT2_SYLLABUS_META.contact.coordinator}</strong>
                      <span className="block text-slate-400">{HPT2_SYLLABUS_META.contact.department}</span>
                    </span>
                  </p>
                  <p className="text-slate-300 flex items-start gap-2">
                    <MapPin className="w-3.5 h-3.5 text-cyan-400 mt-0.5 shrink-0" />
                    <span>{HPT2_SYLLABUS_META.contact.address}</span>
                  </p>
                  <p className="text-slate-300 flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    <a
                      href={`tel:${HPT2_SYLLABUS_META.contact.phone}`}
                      className="font-mono hover:text-cyan-300 transition-colors"
                    >
                      {HPT2_SYLLABUS_META.contact.phone}
                    </a>
                  </p>
                  <p className="text-slate-300 flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    <a
                      href={`mailto:${HPT2_SYLLABUS_META.contact.email}`}
                      className="font-mono text-cyan-300 hover:text-cyan-200 underline break-all"
                    >
                      {HPT2_SYLLABUS_META.contact.email}
                    </a>
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 2. Slide bài giảng theo chuyên đề (match DriveSlidesShelf 1:1) */}
      <div className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs uppercase tracking-widest text-cyan-400 font-semibold">
            Slide bài giảng theo chuyên đề ({totalSlides})
          </h3>
          <button
            type="button"
            onClick={handleToggleAll}
            className="text-[11px] font-mono text-slate-400 hover:text-cyan-300 transition-colors cursor-pointer"
          >
            {allExpanded ? 'Thu gọn tất cả' : 'Mở tất cả'}
          </button>
        </div>

        {/* Topic quick filter strip — identical to DriveSlidesShelf */}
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
          {HPT2_SLIDE_GROUPS.map((g) => (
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
                  : 'bg-[#0B1120] text-slate-300 border-slate-800 hover:border-cyan-400/50'
              }`}
              title={g.title}
            >
              {g.number}
              <span className="ml-1 opacity-70">({g.slides.length})</span>
            </button>
          ))}
        </div>

        {/* Topic sections — identical visual layout to DriveSlidesShelf */}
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
                  </div>

                  {!isCollapsed && (
                    <div className="p-3">
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                        {group.slides.map((slide) => {
                          const isPriority = renderedSlideCount < 8;
                          renderedSlideCount += 1;
                          return (
                            <Hpt2SlideThumbCard
                              key={slide.id}
                              slide={slide}
                              onOpen={(s) => onOpenReader(buildReaderConfig(s))}
                              priority={isPriority}
                            />
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            });
          })()}
        </div>
      </div>
    </div>
  );
}
