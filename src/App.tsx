import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { ExternalLink, Flower2 } from 'lucide-react';
import { SpringBlossomAccent } from './components/SpringTetDecor';
import { Header } from './components/Header';
import { HomeView } from './components/HomeView';
import { CONTACTS, HandbookTab, isValidScheduleClassCode, NavSection } from './data/d25bData';
import { usePriorityStage } from './hooks/usePriorityStage';
import type { MemberProfile, PreferredScheduleClass } from './services/memberService';
import { resolveAssetUrl } from './utils/previewUtils';

const PRIORITY_UPLOADED_IMAGES = [
  '/assets/aistudio/image-default_bce97e21.png',
  '/assets/aistudio/1798041450474_4767536621047429142_g1579349219823496405_574aacda588c9cb68ba4818169f88da7_7180b811.jpg',
  '/assets/aistudio/1798041450508_4767536621047429142_g1579349219823496405_9a90128a97e38c8ba225bda354e112ea_de536af9.jpg',
  '/assets/aistudio/image_778d5b66.png',
  '/assets/aistudio/image_9c5b1192.png',
  '/assets/aistudio/image_a5077234.png',
];

const SpringPetalsOverlay = lazy(() =>
  import('./components/SpringTetDecor').then((m) => ({ default: m.SpringPetalsOverlay }))
);
const QuickTasksDrawer = lazy(() =>
  import('./components/QuickTasksDrawer').then((m) => ({ default: m.QuickTasksDrawer }))
);
const AiChatWidget = lazy(() =>
  import('./components/AiChatWidget').then((m) => ({ default: m.AiChatWidget }))
);
const MemberModal = lazy(() =>
  import('./components/MemberModal').then((m) => ({ default: m.MemberModal }))
);
const PrivacyPolicyModal = lazy(() =>
  import('./components/PrivacyPolicyModal').then((m) => ({ default: m.PrivacyPolicyModal }))
);
const TermsModal = lazy(() =>
  import('./components/TermsModal').then((m) => ({ default: m.TermsModal }))
);

const StudyView = lazy(() =>
  import('./components/StudyView').then((m) => ({ default: m.StudyView }))
);
const DeadlineView = lazy(() =>
  import('./components/DeadlineView').then((m) => ({ default: m.DeadlineView }))
);
const HandbookView = lazy(() =>
  import('./components/HandbookView').then((m) => ({ default: m.HandbookView }))
);
const LibraryView = lazy(() =>
  import('./components/LibraryView').then((m) => ({ default: m.LibraryView }))
);
const ForumView = lazy(() =>
  import('./components/ForumView').then((m) => ({ default: m.ForumView }))
);
const TempleView = lazy(() =>
  import('./components/TempleView').then((m) => ({ default: m.TempleView }))
);
const PersonalHomeView = lazy(() =>
  import('./components/PersonalHomeView').then((m) => ({ default: m.PersonalHomeView }))
);

const STORAGE_KEY = 'd25b_completed_deadlines_v1';
const BOOKMARKS_KEY = 'd25b_bookmarked_courses_v1';
const PREFERRED_CLASS_KEY = 'd25b_preferred_class_v1';
const PETALS_ENABLED_KEY = 'd25b_spring_petals_v1';

function resolveMemberLabel(
  profile: MemberProfile | null,
  fallbackEmail?: string | null,
  fallbackGoogleName?: string | null
): string {
  if (profile?.customName?.trim()) return profile.customName.trim();
  if (fallbackGoogleName?.trim()) return fallbackGoogleName.trim();
  if (profile?.email) return profile.email.split('@')[0];
  if (fallbackEmail) return fallbackEmail.split('@')[0];
  return 'Thành viên';
}

export default function App() {
  const priorityStage = usePriorityStage();
  const [activeSection, setActiveSection] = useState<NavSection>('home');
  const [selectedCourseId, setSelectedCourseId] = useState<string | undefined>(undefined);
  const [selectedHandbookTab, setSelectedHandbookTab] = useState<HandbookTab>('campus');
  const [isMemberModalOpen, setIsMemberModalOpen] = useState(false);
  const [isPrivacyModalOpen, setIsPrivacyModalOpen] = useState(false);
  const [isTermsModalOpen, setIsTermsModalOpen] = useState(false);
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [petalsEnabled, setPetalsEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(PETALS_ENABLED_KEY);
      return saved === null ? true : saved === '1';
    } catch {
      return true;
    }
  });

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [memberProfile, setMemberProfile] = useState<MemberProfile | null>(null);
  const hasHydratedCloudRef = useRef(false);

  const [completedDeadlines, setCompletedDeadlines] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [bookmarkedCourseIds, setBookmarkedCourseIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(BOOKMARKS_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [preferredClass, setPreferredClass] = useState<PreferredScheduleClass>(() => {
    try {
      const saved = localStorage.getItem(PREFERRED_CLASS_KEY);
      if (saved === 'ALL' || isValidScheduleClassCode(saved)) {
        return saved;
      }
      return 'ALL';
    } catch {
      return 'ALL';
    }
  });

  useEffect(() => {
    document.title = 'The D25B Times — Cổng thông tin Lớp D25B, Trường Dược ĐHYD TP.HCM';
    const setFavicon = (rel: string, href: string, type?: string) => {
      let link = document.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
      if (!link) {
        link = document.createElement('link');
        link.rel = rel;
        document.head.appendChild(link);
      }
      link.href = href;
      if (type) link.type = type;
    };
    setFavicon('icon', '/favicon.ico', 'image/x-icon');
    setFavicon('shortcut icon', '/favicon.ico', 'image/x-icon');
  }, []);

  useEffect(() => {
    if (priorityStage < 3) return;
    const preloaded: HTMLImageElement[] = [];
    const timers: number[] = [];
    PRIORITY_UPLOADED_IMAGES.forEach((rawPath, idx) => {
      const t = window.setTimeout(() => {
        const img = new Image();
        img.decoding = 'async';
        img.src = resolveAssetUrl(rawPath);
        preloaded.push(img);
      }, idx * 250);
      timers.push(t);
    });

    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      preloaded.length = 0;
    };
  }, [priorityStage]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(completedDeadlines));
    } catch {
      // ignore storage errors
    }
  }, [completedDeadlines]);

  useEffect(() => {
    try {
      localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(bookmarkedCourseIds));
    } catch {
      // ignore storage errors
    }
  }, [bookmarkedCourseIds]);

  useEffect(() => {
    try {
      localStorage.setItem(PREFERRED_CLASS_KEY, preferredClass);
    } catch {
      // ignore storage errors
    }
  }, [preferredClass]);

  useEffect(() => {
    try {
      localStorage.setItem(PETALS_ENABLED_KEY, petalsEnabled ? '1' : '0');
    } catch {
      // ignore storage errors
    }
  }, [petalsEnabled]);

  // Priority Stage 3 (or immediate if user opens account/profile/forum): subscribe to Firebase Auth & profile
  const shouldConnectAuth =
    priorityStage >= 3 ||
    isMemberModalOpen ||
    activeSection === 'profile' ||
    activeSection === 'forum' ||
    activeSection === 'temple';

  useEffect(() => {
    if (!shouldConnectAuth) return;
    let cancelled = false;
    let unsubscribe: (() => void) | null = null;

    void Promise.all([import('./firebase'), import('./services/memberService')]).then(
      ([{ subscribeAuthState }, { getMemberProfile }]) => {
        if (cancelled) return;
        unsubscribe = subscribeAuthState((user) => {
          setCurrentUser(user);
          if (!user) {
            setMemberProfile(null);
            hasHydratedCloudRef.current = false;
            return;
          }
          if (!user.emailVerified) {
            setMemberProfile(null);
            return;
          }
          void getMemberProfile(user.uid)
            .then((loaded) => {
              if (cancelled) return;
              setMemberProfile(loaded);
              if (loaded?.consentAccepted) {
                setConsentAccepted(true);
              }
              if (loaded && !hasHydratedCloudRef.current) {
                hasHydratedCloudRef.current = true;
                setCompletedDeadlines((prev) =>
                  Array.from(new Set([...prev, ...(loaded.completedDeadlineIds || [])])).slice(0, 150)
                );
                setBookmarkedCourseIds((prev) =>
                  Array.from(new Set([...prev, ...(loaded.bookmarkedCourseIds || [])])).slice(0, 80)
                );
                setPreferredClass((prev) =>
                  prev === 'ALL' && loaded.preferredClass ? loaded.preferredClass : prev
                );
              }
            })
            .catch(() => {
              // Handled cleanly via handleFirestoreError logs
            });
        });
      }
    );

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [shouldConnectAuth]);

  // Debounced automatic activity backup to Firestore when signed in & consented
  useEffect(() => {
    if (
      !currentUser ||
      !currentUser.emailVerified ||
      !memberProfile ||
      !memberProfile.consentAccepted
    ) {
      return;
    }

    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          const [{ getCachedDriveAccessToken }, { syncMemberActivityBackup }, { saveBackupToGoogleDrive }] =
            await Promise.all([
              import('./firebase'),
              import('./services/memberService'),
              import('./services/driveBackupService'),
            ]);

          await syncMemberActivityBackup(currentUser.uid, {
            completedDeadlineIds: completedDeadlines,
            bookmarkedCourseIds,
            preferredClass,
          });

          const driveToken = getCachedDriveAccessToken();
          if (memberProfile.autoDriveBackup && driveToken) {
            const driveRes = await saveBackupToGoogleDrive(
              driveToken,
              {
                version: 1,
                backedUpAt: new Date().toISOString(),
                completedDeadlineIds: completedDeadlines,
                bookmarkedCourseIds,
                preferredClass,
                personalHome: {
                  customName: memberProfile.customName,
                  bio: memberProfile.bio,
                  accentColor: memberProfile.accentColor,
                },
              },
              memberProfile.driveBackupFileId
            );
            if (driveRes.fileId && driveRes.fileId !== memberProfile.driveBackupFileId) {
              await syncMemberActivityBackup(currentUser.uid, {
                completedDeadlineIds: completedDeadlines,
                bookmarkedCourseIds,
                preferredClass,
                driveBackupFileId: driveRes.fileId,
              });
            }
          }
        } catch {
          // Non-blocking background sync
        }
      })();
    }, 1400);

    return () => window.clearTimeout(timer);
  }, [currentUser, memberProfile, completedDeadlines, bookmarkedCourseIds, preferredClass]);

  const handleNavigate = (
    section: NavSection,
    options?: { courseId?: string; handbookTab?: HandbookTab }
  ) => {
    setActiveSection(section);
    if (options?.courseId) {
      setSelectedCourseId(options.courseId);
    } else if (section === 'study') {
      setSelectedCourseId(undefined);
    }
    if (options?.handbookTab) {
      setSelectedHandbookTab(options.handbookTab);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleDeadline = (id: string) => {
    setCompletedDeadlines((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleBookmarkCourse = (courseId: string) => {
    setBookmarkedCourseIds((prev) =>
      prev.includes(courseId) ? prev.filter((id) => id !== courseId) : [...prev, courseId]
    );
  };

  const handleRestoreCloudActivity = (data: {
    completedDeadlineIds: string[];
    bookmarkedCourseIds: string[];
    preferredClass: PreferredScheduleClass;
  }) => {
    setCompletedDeadlines(data.completedDeadlineIds);
    setBookmarkedCourseIds(data.bookmarkedCourseIds);
    setPreferredClass(data.preferredClass);
  };

  const memberLabel = currentUser
    ? resolveMemberLabel(memberProfile, currentUser.email, currentUser.displayName)
    : null;
  const memberAvatar = memberProfile?.avatarUrl || currentUser?.photoURL || '';

  return (
    <div className="min-h-screen flex flex-col bg-[#070B14] text-slate-100 tech-grid-bg relative">
      {priorityStage >= 2 && petalsEnabled && (
        <Suspense fallback={null}>
          <SpringPetalsOverlay enabled={petalsEnabled} />
        </Suspense>
      )}
      <Header
        activeSection={activeSection}
        onNavigate={(section) => handleNavigate(section)}
        memberLabel={memberLabel}
        memberAvatar={memberAvatar}
        isMemberSignedIn={Boolean(currentUser)}
        onOpenMemberModal={() => setIsMemberModalOpen(true)}
      />

      <main className="flex-1">
        {activeSection === 'home' && (
          <HomeView
            priorityStage={priorityStage}
            onNavigate={handleNavigate}
            completedDeadlines={completedDeadlines}
            preferredClass={preferredClass}
            onChangePreferredClass={setPreferredClass}
          />
        )}

        <Suspense
          fallback={
            <div className="min-h-[50vh] flex items-center justify-center text-sm text-slate-400">
              Đang tải nội dung...
            </div>
          }
        >
          {activeSection === 'study' && (
            <StudyView
              initialCourseId={selectedCourseId}
              bookmarkedCourseIds={bookmarkedCourseIds}
              onToggleBookmarkCourse={handleToggleBookmarkCourse}
              user={currentUser}
              autoDriveBackup={Boolean(memberProfile?.autoDriveBackup)}
              onOpenMemberModal={() => setIsMemberModalOpen(true)}
            />
          )}

          {activeSection === 'deadline' && (
            <DeadlineView
              completedIds={completedDeadlines}
              onToggleComplete={handleToggleDeadline}
              preferredClass={preferredClass}
              onChangePreferredClass={setPreferredClass}
              onNavigate={handleNavigate}
            />
          )}

          {activeSection === 'handbook' && (
            <HandbookView initialTab={selectedHandbookTab} />
          )}

          {activeSection === 'library' && (
            <LibraryView
              user={currentUser}
              autoDriveBackup={Boolean(memberProfile?.autoDriveBackup)}
              onOpenMemberModal={() => setIsMemberModalOpen(true)}
            />
          )}

          {activeSection === 'forum' && (
            <ForumView
              user={currentUser}
              profile={memberProfile}
              onOpenMemberModal={() => setIsMemberModalOpen(true)}
            />
          )}

          {activeSection === 'temple' && (
            <TempleView
              memberName={memberLabel}
              memberUid={currentUser?.uid ?? null}
              memberEmail={currentUser?.email ?? null}
              memberEmailVerified={Boolean(currentUser?.emailVerified)}
              isSignedIn={Boolean(currentUser)}
              onOpenMemberModal={() => setIsMemberModalOpen(true)}
            />
          )}

          {activeSection === 'profile' && (
            <PersonalHomeView
              user={currentUser}
              profile={memberProfile}
              onProfileUpdated={setMemberProfile}
              consentAccepted={consentAccepted}
              onChangeConsent={setConsentAccepted}
              onOpenPrivacyPolicy={() => setIsPrivacyModalOpen(true)}
              onOpenMemberModal={() => setIsMemberModalOpen(true)}
              completedDeadlineIds={completedDeadlines}
              bookmarkedCourseIds={bookmarkedCourseIds}
              preferredClass={preferredClass}
              onRestoreActivity={handleRestoreCloudActivity}
              onNavigate={(section, opts) => handleNavigate(section, opts)}
            />
          )}
        </Suspense>
      </main>

      {priorityStage >= 3 && (
        <Suspense fallback={null}>
          <QuickTasksDrawer
            completedIds={completedDeadlines}
            onToggleComplete={handleToggleDeadline}
            onNavigate={handleNavigate}
            hidden={isMemberModalOpen || isPrivacyModalOpen || isTermsModalOpen}
          />
          <AiChatWidget onNavigate={handleNavigate} />
        </Suspense>
      )}

      {isMemberModalOpen && (
        <Suspense fallback={null}>
          <MemberModal
            isOpen={isMemberModalOpen}
            onClose={() => setIsMemberModalOpen(false)}
            user={currentUser}
            profile={memberProfile}
            onProfileUpdated={setMemberProfile}
            consentAccepted={consentAccepted}
            onChangeConsent={setConsentAccepted}
            onOpenPrivacyPolicy={() => setIsPrivacyModalOpen(true)}
            onOpenPersonalHome={() => {
              setIsMemberModalOpen(false);
              handleNavigate('profile');
            }}
            completedDeadlineIds={completedDeadlines}
            bookmarkedCourseIds={bookmarkedCourseIds}
            preferredClass={preferredClass}
            onRestoreActivity={handleRestoreCloudActivity}
          />
        </Suspense>
      )}

      {isPrivacyModalOpen && (
        <Suspense fallback={null}>
          <PrivacyPolicyModal
            isOpen={isPrivacyModalOpen}
            onClose={() => setIsPrivacyModalOpen(false)}
            onAcceptPolicy={() => setConsentAccepted(true)}
          />
        </Suspense>
      )}

      {isTermsModalOpen && (
        <Suspense fallback={null}>
          <TermsModal
            isOpen={isTermsModalOpen}
            onClose={() => setIsTermsModalOpen(false)}
            onAcceptTerms={() => setConsentAccepted(true)}
          />
        </Suspense>
      )}

      {/* Festive Spring & Tet Footer */}
      <footer className="relative bg-gradient-to-b from-[#130C12] to-[#070B14] mt-16">
        <div
          aria-hidden="true"
          className="h-[2px] w-full bg-gradient-to-r from-rose-600 via-amber-400 to-pink-500 opacity-85"
        />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 md:grid-cols-12 gap-8 text-sm text-slate-400">
          <div className="md:col-span-4 space-y-2">
            <div className="flex items-center gap-2">
              <SpringBlossomAccent className="w-5 h-4 shrink-0" />
              <p className="font-heading text-lg font-bold text-slate-50">The D25B Times</p>
            </div>
            <p className="text-xs leading-relaxed">
              Cổng thông tin học tập và sinh hoạt Lớp D25B — Trường Dược, Đại học Y Dược TP. Hồ Chí Minh. Thiết kế tối ưu trải nghiệm tra cứu cho sinh viên khóa D25B.
            </p>
            <p className="text-xs text-amber-300 font-medium pt-0.5">
              Chúc lớp D25B một mùa Xuân an khang, thịnh vượng &amp; gặt hái thật nhiều thành công
            </p>
            <p className="text-xs font-mono text-slate-400 pt-1">
              Lớp trưởng: {CONTACTS.classPresident.name} · Zalo {CONTACTS.classPresident.zalo}
            </p>
            <button
              type="button"
              onClick={() => setPetalsEnabled((prev) => !prev)}
              className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 hover:border-amber-400/60 bg-[#0E1525] text-xs font-medium text-slate-200 hover:text-amber-200 transition-colors cursor-pointer"
            >
              <Flower2 className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span>{petalsEnabled ? 'Tắt hoa xuân rơi' : 'Bật hoa xuân rơi'}</span>
            </button>
          </div>

          <div className="md:col-span-3 space-y-1.5 text-xs">
            <p className="font-semibold text-slate-100 uppercase tracking-wider">
              {CONTACTS.academicOffice.name}
            </p>
            <p>{CONTACTS.academicOffice.school}</p>
            <p>{CONTACTS.academicOffice.address}</p>
            <p className="font-mono text-cyan-400">{CONTACTS.academicOffice.email}</p>
          </div>

          <div className="md:col-span-3 space-y-2 text-xs">
            <a
              href="https://www.facebook.com/daranox.lab"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-semibold text-slate-100 uppercase tracking-wider hover:text-cyan-400 transition-colors group"
            >
              <span>DaraNox Lab</span>
              <ExternalLink className="w-3.5 h-3.5 text-cyan-400 group-hover:translate-x-0.5 transition-transform" />
            </a>
            <p className="text-xs leading-relaxed">
              Nghiên cứu và phát triển phần mềm tích hợp, giải pháp số hóa trải nghiệm học tập và sinh hoạt.
            </p>
            <p className="font-mono text-cyan-400 pt-0.5">
              facebook.com/daranox.lab
            </p>
          </div>

          <div className="md:col-span-2 space-y-2 text-xs">
            <p className="font-semibold text-slate-100 uppercase tracking-wider">
              Liên kết chính thức
            </p>
            <div className="flex flex-col gap-1.5">
              <a
                href={CONTACTS.academicOffice.website}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:text-cyan-400 transition-colors"
              >
                <span>Website Trường Dược (UMP SP)</span>
                <ExternalLink className="w-3 h-3" />
              </a>
              <a
                href={CONTACTS.studentPortal}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:text-cyan-400 transition-colors"
              >
                <span>Cổng thông tin Sinh viên (sv.ump.edu.vn)</span>
                <ExternalLink className="w-3 h-3" />
              </a>
              <a
                href={CONTACTS.originalSite}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:text-cyan-400 transition-colors"
              >
                <span>Phiên bản Google Sites gốc</span>
                <ExternalLink className="w-3 h-3" />
              </a>
              <button
                type="button"
                onClick={() => setIsPrivacyModalOpen(true)}
                className="text-left text-cyan-400 hover:underline transition-colors cursor-pointer"
              >
                Chính sách quyền riêng tư
              </button>
              <button
                type="button"
                onClick={() => setIsTermsModalOpen(true)}
                className="text-left text-cyan-400 hover:underline transition-colors cursor-pointer"
              >
                Điều khoản dịch vụ
              </button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
