import {
  Bookmark as BookmarkIcon,
  BookOpen,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  HardDrive,
  Highlighter,
  LayoutGrid,
  Loader2,
  Moon,
  Search,
  SlidersHorizontal,
  Sun,
  Trophy,
  Volume2,
  WifiOff,
} from 'lucide-react';
import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {AudioPlayerBar} from './components/AudioPlayerBar';
import {BookPickerModal} from './components/BookPickerModal';
import {OfflineApkView} from './components/OfflineApkView';
import {PlansView} from './components/PlansView';
import {QuizView} from './components/QuizView';
import {SearchView} from './components/SearchView';
import {SettingsDrawer} from './components/SettingsDrawer';
import {WelcomeScreen} from './components/WelcomeScreen';
import {WidgetsView} from './components/WidgetsView';
import {getBookById} from './data/books';
import {getDailyVerse} from './data/bundledChapters';
import {UI_STRINGS} from './data/i18n';
import {useOnlineStatus} from './hooks/usePWAInstall';
import {
  canOpenNativeVoiceSettings,
  fetchOrGetAudioStreamPlan,
  openAndroidTtsSettings,
  prewarmSpeechEngine,
  speakWithNativeOrDevice,
  stopDeviceSpeech,
} from './services/audioService';
import {
  getAllOfflineChapterList,
  getInstantChapter,
  loadChapter,
  prefetchBook,
  prewarmFullKjvSearch,
  translateChapterToYoruba,
} from './services/bibleService';
import type {
  AppTab,
  Bookmark,
  ChapterData,
  LanguageMode,
  ReaderSettings,
  ThemeMode,
  Verse,
  VoiceId,
} from './types';

const DEFAULT_SETTINGS: ReaderSettings = {
  language: 'parallel',
  uiLanguage: 'en',
  theme: 'light',
  fontSize: 19,
  readingFont: 'serif',
  lineSpacing: 'comfortable',
  showVerseNumbers: true,
  voiceEn: 'Kore',
  voiceYo: 'Kore',
  playbackSpeed: 1,
  notifications: {
    enabled: false,
    time: '07:00',
    language: 'en',
    lastSentDate: null,
  },
};

function loadJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function readStorageString(key: string, fallback: string): string {
  try {
    return localStorage.getItem(key) || fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const isOnline = useOnlineStatus();

  const [tab, setTab] = useState<AppTab>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const t = params.get('tab');
      if (t === 'plans' || t === 'quiz' || t === 'search' || t === 'widgets' || t === 'offline')
        return t;
    } catch {
      // ignore
    }
    return 'read';
  });

  const [settings, setSettings] = useState<ReaderSettings>(() => ({
    ...DEFAULT_SETTINGS,
    ...loadJsonStorage<Partial<ReaderSettings>>('bibeli_settings', {}),
  }));

  const [bookId, setBookId] = useState<string>(() =>
    readStorageString('bibeli_last_book', 'psalms')
  );
  const [chapterNum, setChapterNum] = useState<number>(() => {
    const parsed = Number(readStorageString('bibeli_last_chapter', '23'));
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 23;
  });
  const [chapterData, setChapterData] = useState<ChapterData | null>(() => {
    const savedBook = readStorageString('bibeli_last_book', 'psalms');
    const savedCh = Number(readStorageString('bibeli_last_chapter', '23'));
    return getInstantChapter(savedBook, Number.isFinite(savedCh) && savedCh > 0 ? savedCh : 23);
  });
  const [isLoadingChapter, setIsLoadingChapter] = useState(false);
  const [chapterError, setChapterError] = useState<string | null>(null);
  const [isTranslatingYo, setIsTranslatingYo] = useState(false);
  const [focusVerse, setFocusVerse] = useState<number | null>(null);
  const [activeVerseAction, setActiveVerseAction] = useState<number | null>(null);
  const [copiedVerseNum, setCopiedVerseNum] = useState<number | null>(null);

  const [bookmarks, setBookmarks] = useState<Bookmark[]>(() =>
    loadJsonStorage<Bookmark[]>('bibeli_bookmarks', [])
  );
  const [highlights, setHighlights] = useState<Record<string, boolean>>(() =>
    loadJsonStorage<Record<string, boolean>>('bibeli_highlights', {})
  );
  const [planCompleted, setPlanCompleted] = useState<Record<string, number[]>>(() =>
    loadJsonStorage<Record<string, number[]>>('bibeli_plans', {})
  );
  const [cachedKeys, setCachedKeys] = useState<Set<string>>(new Set());

  const [showBookPicker, setShowBookPicker] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showBookmarksPanel, setShowBookmarksPanel] = useState(false);
  const [showWelcome, setShowWelcome] = useState(() => {
    try {
      return !sessionStorage.getItem('kjv_welcome_seen');
    } catch {
      return true;
    }
  });
  const [notificationStatus, setNotificationStatus] = useState('');

  // Audio player state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const blobUrlRef = useRef<string | null>(null);
  const sleepTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const playTokenRef = useRef(0);
  const [playerVisible, setPlayerVisible] = useState(false);
  const [audioTitle, setAudioTitle] = useState('');
  const [audioLang, setAudioLang] = useState<'en' | 'yo'>('en');
  const [isAudioLoading, setIsAudioLoading] = useState(false);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [audioProgress, setAudioProgress] = useState(0);
  const [audioSourceLabel, setAudioSourceLabel] = useState('Studio Voice');
  const [sleepMinutes, setSleepMinutes] = useState<number | null>(null);
  const [usingFallbackSpeech, setUsingFallbackSpeech] = useState(false);
  const [missingYorubaPack, setMissingYorubaPack] = useState(false);

  const t = UI_STRINGS[settings.uiLanguage];
  const dailyVerse = useMemo(() => getDailyVerse(), []);
  const currentBook = getBookById(bookId);

  // Persist settings
  useEffect(() => {
    try {
      localStorage.setItem('bibeli_settings', JSON.stringify(settings));
      localStorage.setItem('bibeli_theme', settings.theme);
    } catch {
      // ignore
    }
    const root = document.documentElement;
    root.classList.remove('dark', 'sepia');
    if (settings.theme === 'dark') root.classList.add('dark');
    if (settings.theme === 'sepia') root.classList.add('sepia');
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem('bibeli_bookmarks', JSON.stringify(bookmarks));
    } catch {}
  }, [bookmarks]);

  useEffect(() => {
    try {
      localStorage.setItem('bibeli_highlights', JSON.stringify(highlights));
    } catch {}
  }, [highlights]);

  useEffect(() => {
    try {
      localStorage.setItem('bibeli_plans', JSON.stringify(planCompleted));
    } catch {}
  }, [planCompleted]);

  // Load cached chapter index
  const refreshCachedKeys = useCallback(async () => {
    const all = await getAllOfflineChapterList();
    setCachedKeys(new Set(all.map((c) => `${c.bookId}:${c.chapter}`)));
  }, []);

  useEffect(() => {
    refreshCachedKeys();
  }, [refreshCachedKeys]);

  // Load active chapter
  const openChapter = useCallback(
    async (targetBookId: string, targetChapter: number, verseToFocus?: number) => {
      setBookId(targetBookId);
      setChapterNum(targetChapter);
      setTab('read');
      setActiveVerseAction(null);
      setChapterError(null);
      setFocusVerse(verseToFocus ?? null);

      try {
        localStorage.setItem('bibeli_last_book', targetBookId);
        localStorage.setItem('bibeli_last_chapter', String(targetChapter));
      } catch {}

      const instant = getInstantChapter(targetBookId, targetChapter);
      if (instant) {
        setChapterData(instant);
        setIsLoadingChapter(false);
        // Silently prefetch entire book so Prev/Next inside this book is instantaneous
        prefetchBook(targetBookId);
        if (verseToFocus) {
          setTimeout(() => {
            const el = document.getElementById(`verse-${verseToFocus}`);
            if (el) el.scrollIntoView({behavior: 'smooth', block: 'center'});
          }, 80);
        } else {
          window.scrollTo({top: 0, behavior: 'auto'});
        }
        return instant;
      }

      setIsLoadingChapter(true);
      const {data, error} = await loadChapter(targetBookId, targetChapter);
      setChapterData(data);
      setChapterError(error);
      setIsLoadingChapter(false);
      refreshCachedKeys();
      prefetchBook(targetBookId);

      if (verseToFocus) {
        setTimeout(() => {
          const el = document.getElementById(`verse-${verseToFocus}`);
          if (el) el.scrollIntoView({behavior: 'smooth', block: 'center'});
        }, 80);
      } else {
        window.scrollTo({top: 0, behavior: 'auto'});
      }
      return data;
    },
    [refreshCachedKeys]
  );

  useEffect(() => {
    prewarmSpeechEngine();
    prefetchBook(bookId);
    openChapter(bookId, chapterNum);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Pre-warm full Bible search index only when the user opens the Search tab
  useEffect(() => {
    if (tab === 'search') {
      prewarmFullKjvSearch();
    }
  }, [tab]);

  // Update settings helper
  const updateSettings = (partial: Partial<ReaderSettings>) => {
    setSettings((prev) => ({...prev, ...partial}));
  };

  // Cycle theme quickly
  const cycleTheme = () => {
    const order: ThemeMode[] = ['light', 'sepia', 'dark'];
    const idx = order.indexOf(settings.theme);
    updateSettings({theme: order[(idx + 1) % order.length]});
  };

  // Navigate previous/next chapter
  const goPrevChapter = async (): Promise<ChapterData | null> => {
    if (!currentBook || chapterNum <= 1) return null;
    return openChapter(bookId, chapterNum - 1);
  };
  const goNextChapter = async (): Promise<ChapterData | null> => {
    if (!currentBook || chapterNum >= currentBook.chapters) return null;
    return openChapter(bookId, chapterNum + 1);
  };

  // Translate current chapter to Yorùbá on demand
  const handleTranslateYo = async () => {
    if (!chapterData || isTranslatingYo) return;
    setIsTranslatingYo(true);
    const {data, error} = await translateChapterToYoruba(chapterData);
    setIsTranslatingYo(false);
    if (data) {
      setChapterData(data);
      setChapterError(null);
      refreshCachedKeys();
    } else if (error) {
      setChapterError(error);
    }
  };

  // Audio playback cleanup helper
  const stopAudio = useCallback(() => {
    playTokenRef.current += 1;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }
    stopDeviceSpeech();
    setIsAudioLoading(false);
    setIsAudioPlaying(false);
    setUsingFallbackSpeech(false);
    setAudioProgress(0);
  }, []);

  // Play text in chosen language & voice with fast progressive start
  const playScriptureAudio = useCallback(
    async (opts: {
      text: string;
      lang: 'en' | 'yo';
      title: string;
      cacheBookId: string;
      cacheChapter: number;
      voiceOverride?: VoiceId;
    }) => {
      stopAudio();
      const token = playTokenRef.current;
      setPlayerVisible(true);
      setAudioTitle(opts.title);
      setAudioLang(opts.lang);
      setIsAudioLoading(true);
      setAudioProgress(0);

      const chosenVoice =
        opts.voiceOverride || (opts.lang === 'yo' ? settings.voiceYo : settings.voiceEn);

      const plan = await fetchOrGetAudioStreamPlan({
        bookId: opts.cacheBookId,
        chapter: opts.cacheChapter,
        language: opts.lang,
        voice: chosenVoice,
        text: opts.text,
      });

      if (token !== playTokenRef.current) return;
      setIsAudioLoading(false);

      if (plan.firstResult.url) {
        if (!audioRef.current) {
          try {
            audioRef.current = new Audio();
          } catch {
            audioRef.current = null;
          }
        }
        const audio = audioRef.current;
        if (!audio) {
          setAudioSourceLabel('Device voice');
          setUsingFallbackSpeech(true);
          setIsAudioPlaying(true);
          await speakWithNativeOrDevice({
            text: opts.text,
            language: opts.lang,
            rate: settings.playbackSpeed,
            onSource: (label) => {
              if (token === playTokenRef.current) setAudioSourceLabel(label);
            },
            onProgress: (pct) => {
              if (token === playTokenRef.current) setAudioProgress(pct);
            },
            onEnd: () => {
              if (token === playTokenRef.current) setIsAudioPlaying(false);
            },
            onMissingYorubaPack: (missing) => {
              if (token === playTokenRef.current) setMissingYorubaPack(missing);
            },
          });
          return;
        }
        const totalChunks = plan.chunks.length;
        let nextPrefetch: Promise<{
          url: string | null;
          source: 'cache' | 'server' | 'fallback';
        }> | null = null;

        const playChunk = async (
          index: number,
          readyResult: {url: string | null; source: 'cache' | 'server' | 'fallback'}
        ) => {
          if (token !== playTokenRef.current) return;

          if (!readyResult.url) {
            // Fall back seamlessly to native/device voice for the remaining text
            const remaining = plan.chunks.slice(index).join(' ');
            if (!remaining.trim()) {
              setIsAudioPlaying(false);
              setAudioProgress(100);
              return;
            }
            setUsingFallbackSpeech(true);
            setIsAudioPlaying(true);
            await speakWithNativeOrDevice({
              text: remaining,
              language: opts.lang,
              rate: settings.playbackSpeed,
              onSource: (label) => {
                if (token === playTokenRef.current) setAudioSourceLabel(label);
              },
              onProgress: (pct) => {
                if (token === playTokenRef.current) {
                  const base = (index / totalChunks) * 100;
                  setAudioProgress(base + (pct / 100) * (100 - base));
                }
              },
              onEnd: () => {
                if (token === playTokenRef.current) setIsAudioPlaying(false);
              },
            });
            return;
          }

          if (blobUrlRef.current) {
            URL.revokeObjectURL(blobUrlRef.current);
          }
          blobUrlRef.current = readyResult.url;
          setAudioSourceLabel(readyResult.source === 'cache' ? 'Offline audio' : 'HD Voice');
          audio.src = readyResult.url;
          audio.playbackRate = settings.playbackSpeed;

          // Prefetch the next chunk in the background while the current chunk plays
          if (index + 1 < totalChunks) {
            nextPrefetch = plan.fetchChunk(index + 1);
          } else {
            nextPrefetch = null;
          }

          audio.ontimeupdate = () => {
            if (audio.duration > 0) {
              const chunkPct = audio.currentTime / audio.duration;
              setAudioProgress(((index + chunkPct) / totalChunks) * 100);
            }
          };
          audio.onended = async () => {
            if (token !== playTokenRef.current) return;
            if (index + 1 < totalChunks) {
              const upcoming = nextPrefetch
                ? await nextPrefetch
                : await plan.fetchChunk(index + 1);
              playChunk(index + 1, upcoming);
            } else {
              setIsAudioPlaying(false);
              setAudioProgress(100);
            }
          };

          try {
            await audio.play();
            if (token === playTokenRef.current) {
              setIsAudioPlaying(true);
            }
          } catch {
            if (token === playTokenRef.current) {
              // Fall back to device speech if autoplay/HTMLAudio fails
              playChunk(index, {url: null, source: 'fallback'});
            }
          }
        };

        await playChunk(0, plan.firstResult);
        return;
      }

      if (token !== playTokenRef.current) return;
      setAudioSourceLabel('Device voice');
      setUsingFallbackSpeech(true);
      setIsAudioPlaying(true);
      const started = await speakWithNativeOrDevice({
        text: opts.text,
        language: opts.lang,
        rate: settings.playbackSpeed,
        onSource: (label) => {
          if (token === playTokenRef.current) setAudioSourceLabel(label);
        },
        onProgress: (pct) => {
          if (token === playTokenRef.current) setAudioProgress(pct);
        },
        onEnd: () => {
          if (token === playTokenRef.current) setIsAudioPlaying(false);
        },
        onMissingYorubaPack: (missing) => {
          if (token === playTokenRef.current) setMissingYorubaPack(missing);
        },
      });
      if (!started && token === playTokenRef.current) {
        setIsAudioPlaying(false);
      }
    },
    [settings.playbackSpeed, settings.voiceEn, settings.voiceYo, stopAudio]
  );

  // Sync speed changes live
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = settings.playbackSpeed;
    }
  }, [settings.playbackSpeed]);

  // Sleep timer
  useEffect(() => {
    if (sleepTimerRef.current) clearTimeout(sleepTimerRef.current);
    if (sleepMinutes && isAudioPlaying) {
      sleepTimerRef.current = setTimeout(() => {
        stopAudio();
        setSleepMinutes(null);
      }, sleepMinutes * 60 * 1000);
    }
    return () => {
      if (sleepTimerRef.current) clearTimeout(sleepTimerRef.current);
    };
  }, [sleepMinutes, isAudioPlaying, stopAudio]);

  const handlePlayCurrentChapter = (
    langOverride?: 'en' | 'yo',
    voiceOverride?: VoiceId,
    chapterOverride?: ChapterData | null
  ) => {
    const activeChapter = chapterOverride || chapterData;
    if (!activeChapter) return;
    const targetLang: 'en' | 'yo' =
      langOverride || (settings.language === 'yo' ? 'yo' : 'en');
    const title =
      targetLang === 'yo'
        ? `${activeChapter.yoBookName} ${activeChapter.chapter}`
        : `${activeChapter.bookName} ${activeChapter.chapter}`;
    const hasYo = activeChapter.verses.some((v) => v.yo.trim().length > 0);
    const effectiveLang = targetLang === 'yo' && !hasYo ? 'en' : targetLang;

    const text = activeChapter.verses
      .map((v) => (effectiveLang === 'yo' ? v.yo : v.en))
      .filter(Boolean)
      .join(' ');

    playScriptureAudio({
      text: `${title}. ${text}`,
      lang: effectiveLang,
      title,
      cacheBookId: activeChapter.bookId,
      cacheChapter: activeChapter.chapter,
      voiceOverride,
    });
  };

  const handleAudioPlayToggle = () => {
    if (usingFallbackSpeech) {
      if (isAudioPlaying) {
        stopDeviceSpeech();
        setIsAudioPlaying(false);
      } else {
        handlePlayCurrentChapter(audioLang);
      }
      return;
    }
    const audio = audioRef.current;
    if (!audio || !audio.src) {
      handlePlayCurrentChapter(audioLang);
      return;
    }
    if (isAudioPlaying) {
      audio.pause();
      setIsAudioPlaying(false);
    } else {
      audio.play().then(() => setIsAudioPlaying(true)).catch(() => {});
    }
  };

  // Notifications API
  const requestNotificationPermission = async (): Promise<boolean> => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotificationStatus('Notifications are not supported in this browser.');
      return false;
    }
    const result = await Notification.requestPermission();
    if (result === 'granted') {
      setNotificationStatus('Daily verse reminders are enabled.');
      return true;
    }
    setNotificationStatus('Notification permission was declined.');
    return false;
  };

  const sendVerseNotification = useCallback(
    async (langOverride?: 'en' | 'yo') => {
      const lang = langOverride || settings.notifications.language;
      const v = getDailyVerse();
      const title =
        lang === 'yo'
          ? `${v.yoBookName} ${v.chapter}:${v.verse}`
          : `${v.bookName} ${v.chapter}:${v.verse}`;
      const body = lang === 'yo' ? v.yo : v.en;

      if (typeof window === 'undefined' || !('Notification' in window)) {
        setNotificationStatus('Notifications are not supported on this device.');
        return;
      }

      if (Notification.permission !== 'granted') {
        const ok = await requestNotificationPermission();
        if (!ok) return;
      }

      try {
        if ('serviceWorker' in navigator) {
          const reg = await navigator.serviceWorker.ready;
          await reg.showNotification(`Holy Bible KJV · ${title}`, {
            body,
            icon: '/pwa-192x192.png',
            badge: '/pwa-192x192.png',
          });
        } else {
          new Notification(`Holy Bible KJV · ${title}`, {body, icon: '/pwa-192x192.png'});
        }
        setNotificationStatus(`Sent: ${title}`);
      } catch {
        setNotificationStatus(`Daily Verse ready: ${title}`);
      }
    },
    [settings.notifications.language]
  );

  // Foreground daily reminder checker (fires once per day at chosen time)
  useEffect(() => {
    if (!settings.notifications.enabled) return;
    const interval = setInterval(() => {
      const now = new Date();
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const today = now.toISOString().slice(0, 10);
      if (
        hhmm === settings.notifications.time &&
        settings.notifications.lastSentDate !== today
      ) {
        sendVerseNotification();
        setSettings((prev) => ({
          ...prev,
          notifications: {...prev.notifications, lastSentDate: today},
        }));
      }
    }, 30000);
    return () => clearInterval(interval);
  }, [settings.notifications, sendVerseNotification]);

  // Verse interaction helpers
  const toggleBookmark = (v: Verse) => {
    if (!chapterData) return;
    const id = `${chapterData.bookId}:${chapterData.chapter}:${v.verse}`;
    setBookmarks((prev) => {
      const exists = prev.some((b) => b.id === id);
      if (exists) return prev.filter((b) => b.id !== id);
      return [
        {
          id,
          bookId: chapterData.bookId,
          bookName: chapterData.bookName,
          yoBookName: chapterData.yoBookName,
          chapter: chapterData.chapter,
          verse: v.verse,
          en: v.en,
          yo: v.yo,
          createdAt: Date.now(),
        },
        ...prev,
      ];
    });
  };

  const toggleHighlight = (v: Verse) => {
    if (!chapterData) return;
    const id = `${chapterData.bookId}:${chapterData.chapter}:${v.verse}`;
    setHighlights((prev) => ({...prev, [id]: !prev[id]}));
  };

  const copyVerse = async (v: Verse) => {
    if (!chapterData) return;
    const text =
      settings.language === 'yo' && v.yo
        ? `"${v.yo}" — ${chapterData.yoBookName} ${chapterData.chapter}:${v.verse}`
        : settings.language === 'en' || !v.yo
          ? `"${v.en}" — ${chapterData.bookName} ${chapterData.chapter}:${v.verse}`
          : `"${v.en}"\n"${v.yo}"\n— ${chapterData.bookName} ${chapterData.chapter}:${v.verse}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedVerseNum(v.verse);
      setTimeout(() => setCopiedVerseNum(null), 1600);
    } catch {}
  };

  // Reading plan progress helpers
  const togglePlanDay = (planId: string, day: number) => {
    setPlanCompleted((prev) => {
      const curr = prev[planId] || [];
      const next = curr.includes(day) ? curr.filter((d) => d !== day) : [...curr, day];
      return {...prev, [planId]: next};
    });
  };

  const completedPlanDaysTotal = useMemo(
    () => Object.values(planCompleted).reduce((acc, arr) => acc + arr.length, 0),
    [planCompleted]
  );

  const chapterHasYoruba = chapterData?.verses.some((v) => v.yo.trim().length > 0) ?? false;

  const lineHeightVal =
    settings.lineSpacing === 'compact'
      ? 1.5
      : settings.lineSpacing === 'spacious'
        ? 2.05
        : 1.78;

  const navItems: Array<{id: AppTab; label: string; icon: typeof BookOpen}> = [
    {id: 'read', label: t.navRead, icon: BookOpen},
    {id: 'plans', label: t.navPlans, icon: Calendar},
    {id: 'quiz', label: t.navQuiz, icon: Trophy},
    {id: 'search', label: t.navSearch, icon: Search},
    {id: 'widgets', label: t.navWidgets, icon: LayoutGrid},
    {id: 'offline', label: t.navOffline, icon: HardDrive},
  ];

  const activeVoice = audioLang === 'yo' ? settings.voiceYo : settings.voiceEn;

  return (
    <div className="flex min-h-[100dvh] flex-col bg-canvas text-ink">
      {showWelcome && (
        <WelcomeScreen
          onDismiss={() => {
            setShowWelcome(false);
            try {
              sessionStorage.setItem('kjv_welcome_seen', '1');
            } catch {}
          }}
        />
      )}

      {/* Top Bar Contract: Single row, 3 zones (wordmark — 5 nav links — 1 primary action) */}
      <header className="sticky top-0 z-30 border-b border-hairline bg-surface/92 backdrop-blur-md">
        <div className="mx-auto flex h-[54px] max-w-6xl items-center justify-between gap-4 px-3.5 sm:gap-8 sm:px-6 md:px-8 lg:h-[62px]">
          <button
            type="button"
            onClick={() => setTab('read')}
            className="flex items-center gap-2 font-scripture-serif text-lg font-bold tracking-tight text-ink whitespace-nowrap shrink-0"
          >
            {t.brand}
          </button>

          <nav className="hidden items-center gap-6 md:flex">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`border-b-2 py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                  tab === item.id
                    ? 'border-accent text-ink'
                    : 'border-transparent text-ink-muted hover:text-ink'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowSettings(true)}
              aria-label={t.settings}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-hairline bg-canvas text-ink-muted transition-colors hover:border-accent hover:text-ink"
            >
              <SlidersHorizontal className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {tab === 'read' && (
          <div className="mx-auto w-full max-w-5xl px-3.5 pb-36 pt-4 sm:px-6 md:px-8 lg:py-8">
            {/* Serene Daily Verse Hero Banner */}
            <section className="relative mb-6 overflow-hidden rounded-2xl border border-hairline bg-[#202F4C] sm:mb-7 sm:rounded-3xl">
              <img
                src="/src/assets/images/hero_daily_devotional_1798186172302.jpg"
                alt="Open Bible in quiet morning window light"
                referrerPolicy="no-referrer"
                className="h-44 w-full object-cover sm:h-56 md:h-64"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/82 via-black/48 to-black/18" />
              <div className="absolute inset-0 flex flex-col justify-end p-5 text-white sm:p-7">
                <p className="text-xs font-medium text-[#F0D59A]">
                  {t.verseOfDay} ·{' '}
                  {settings.language === 'yo'
                    ? `${dailyVerse.yoBookName} ${dailyVerse.chapter}:${dailyVerse.verse}`
                    : `${dailyVerse.bookName} ${dailyVerse.chapter}:${dailyVerse.verse}`}
                </p>
                <p className="mt-1.5 max-w-2xl font-scripture-serif text-lg font-medium leading-snug sm:text-xl text-balance">
                  “{settings.language === 'yo' ? dailyVerse.yo : dailyVerse.en}”
                </p>
                {settings.language === 'parallel' && (
                  <p className="mt-1 max-w-2xl font-scripture-serif text-xs italic text-white/80 sm:text-sm line-clamp-2">
                    {dailyVerse.yo}
                  </p>
                )}
                <div className="mt-3.5 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      openChapter(dailyVerse.bookId, dailyVerse.chapter, dailyVerse.verse)
                    }
                    className="min-h-[36px] rounded-lg bg-white/95 px-3.5 text-xs font-semibold text-[#1C1917] transition-colors hover:bg-white whitespace-nowrap"
                  >
                    {t.readChapter}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      playScriptureAudio({
                        text: settings.language === 'yo' ? dailyVerse.yo : dailyVerse.en,
                        lang: settings.language === 'yo' ? 'yo' : 'en',
                        title: `${dailyVerse.bookName} ${dailyVerse.chapter}:${dailyVerse.verse}`,
                        cacheBookId: dailyVerse.bookId,
                        cacheChapter: dailyVerse.chapter,
                      })
                    }
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-white/18 px-3.5 text-xs font-medium text-white backdrop-blur-xs transition-colors hover:bg-white/28 whitespace-nowrap"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    {t.listenChapter}
                  </button>
                </div>
              </div>
            </section>

            {/* Reader Toolbar (Book selector, Language switch, Theme, Listen, Settings) */}
            <div className="mb-6 flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-4">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowBookPicker(true)}
                  className="flex min-h-[44px] items-center gap-2 rounded-xl border border-hairline bg-surface px-3.5 text-sm font-semibold text-ink transition-colors hover:border-accent whitespace-nowrap sm:px-4"
                >
                  <span>
                    {currentBook
                      ? settings.uiLanguage === 'yo'
                        ? currentBook.yoName
                        : currentBook.name
                      : bookId}{' '}
                    {chapterNum}
                  </span>
                  <ChevronDown className="h-4 w-4 text-ink-muted" />
                </button>

                {/* Quick EN / YO / Both segmented switcher */}
                <div className="flex rounded-xl bg-surface-subtle p-0.5">
                  {(['en', 'yo', 'parallel'] as LanguageMode[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => updateSettings({language: mode})}
                      className={`min-h-[36px] rounded-lg px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                        settings.language === mode
                          ? 'bg-surface text-ink shadow-xs'
                          : 'text-ink-muted hover:text-ink'
                      }`}
                    >
                      {mode === 'en' ? 'EN' : mode === 'yo' ? 'YO' : 'EN/YO'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handlePlayCurrentChapter()}
                  className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-hairline bg-surface px-3 text-xs font-medium text-ink transition-colors hover:border-accent hover:text-accent whitespace-nowrap"
                >
                  <Volume2 className="h-4 w-4" />
                  <span className="hidden sm:inline">{t.listenChapter}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowBookmarksPanel((p) => !p)}
                  aria-label={t.bookmarks}
                  className={`flex h-10 w-10 items-center justify-center rounded-xl border transition-colors ${
                    showBookmarksPanel
                      ? 'border-accent bg-ochre-soft text-ink'
                      : 'border-hairline bg-surface text-ink-muted hover:text-ink'
                  }`}
                >
                  <BookmarkIcon className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={cycleTheme}
                  aria-label={t.theme}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-hairline bg-surface text-ink-muted transition-colors hover:text-ink"
                >
                  {settings.theme === 'dark' ? (
                    <Sun className="h-4 w-4" />
                  ) : (
                    <Moon className="h-4 w-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setShowSettings(true)}
                  aria-label={t.settings}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-hairline bg-surface text-ink-muted transition-colors hover:text-ink"
                >
                  <SlidersHorizontal className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Bookmarks quick panel */}
            {showBookmarksPanel && (
              <section className="mb-6 rounded-2xl border border-hairline bg-surface p-5">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-ink">
                    {t.bookmarks} ({bookmarks.length})
                  </h2>
                  <button
                    type="button"
                    onClick={() => setShowBookmarksPanel(false)}
                    className="text-xs text-ink-muted hover:text-ink"
                  >
                    Close
                  </button>
                </div>
                {bookmarks.length === 0 ? (
                  <p className="text-sm text-ink-muted">{t.noBookmarks}</p>
                ) : (
                  <div className="divide-y divide-hairline">
                    {bookmarks.map((bm) => (
                      <button
                        key={bm.id}
                        type="button"
                        onClick={() => {
                          setShowBookmarksPanel(false);
                          openChapter(bm.bookId, bm.chapter, bm.verse);
                        }}
                        className="block w-full py-3 text-left hover:opacity-80"
                      >
                        <p className="text-xs font-semibold text-accent">
                          {settings.uiLanguage === 'yo' ? bm.yoBookName : bm.bookName} {bm.chapter}:
                          {bm.verse}
                        </p>
                        <p className="mt-0.5 line-clamp-2 font-scripture-serif text-sm text-ink">
                          {settings.language === 'yo' && bm.yo ? bm.yo : bm.en}
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* Scripture Chapter Content */}
            <article className="mx-auto w-full max-w-[72ch]">
              {isLoadingChapter ? (
                <div className="flex flex-col items-center justify-center py-20 text-ink-muted">
                  <Loader2 className="h-6 w-6 animate-spin text-accent" />
                  <p className="mt-3 text-sm">{t.loadingChapter}</p>
                </div>
              ) : chapterError && !chapterData ? (
                <div className="rounded-2xl border border-hairline bg-surface p-8 text-center">
                  <WifiOff className="mx-auto h-7 w-7 text-ink-muted" />
                  <p className="mt-3 text-sm text-ink">{chapterError}</p>
                  <button
                    type="button"
                    onClick={() => openChapter('psalms', 23)}
                    className="mt-5 min-h-[42px] rounded-xl bg-accent px-5 text-xs font-medium text-accent-contrast"
                  >
                    Open Psalm 23 (Offline)
                  </button>
                </div>
              ) : chapterData ? (
                <>
                  <header className="mb-8 text-center">
                    <p className="text-xs text-ink-muted">
                      {settings.language === 'yo'
                        ? 'Bíbélì Mímọ́'
                        : settings.language === 'parallel'
                          ? 'King James Version · Bíbélì Mímọ́'
                          : 'King James Version'}
                    </p>
                    <h1 className="mt-1 font-scripture-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                      {settings.language === 'yo' ? chapterData.yoBookName : chapterData.bookName}{' '}
                      <span className="tabular-nums">{chapterData.chapter}</span>
                    </h1>
                    {settings.language === 'parallel' && (
                      <p className="mt-1 font-scripture-serif text-base italic text-ink-muted">
                        {chapterData.yoBookName} {chapterData.chapter}
                      </p>
                    )}
                    <p className="mt-2 text-xs text-ink-muted">
                      {chapterData.verses.length} verses ·{' '}
                      {chapterData.source === 'online' ? 'Saved offline now' : t.cachedBadge}
                    </p>
                  </header>

                  {/* Offer on-demand Yorùbá translation if an online-fetched chapter doesn't have YO yet */}
                  {(settings.language === 'yo' || settings.language === 'parallel') &&
                    !chapterHasYoruba && (
                      <div className="mb-6 flex flex-col items-center justify-between gap-3 rounded-2xl border border-hairline bg-surface p-4 sm:flex-row">
                        <p className="text-xs text-ink-muted">
                          Yorùbá text for this chapter has not been cached yet.
                        </p>
                        <button
                          type="button"
                          onClick={handleTranslateYo}
                          disabled={isTranslatingYo}
                          className="inline-flex min-h-[38px] items-center gap-2 rounded-xl bg-accent px-4 text-xs font-medium text-accent-contrast disabled:opacity-70 whitespace-nowrap"
                        >
                          {isTranslatingYo && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                          {isTranslatingYo ? t.translatingYo : t.translateYo}
                        </button>
                      </div>
                    )}

                  {/* Verses */}
                  <div className="space-y-4">
                    {chapterData.verses.map((v) => {
                      const vKey = `${chapterData.bookId}:${chapterData.chapter}:${v.verse}`;
                      const isHighlighted = !!highlights[vKey];
                      const isBookmarked = bookmarks.some((b) => b.id === vKey);
                      const isFocused = focusVerse === v.verse;
                      const isSelected = activeVerseAction === v.verse;

                      return (
                        <div
                          key={v.verse}
                          id={`verse-${v.verse}`}
                          onClick={() =>
                            setActiveVerseAction((prev) => (prev === v.verse ? null : v.verse))
                          }
                          className={`group cursor-pointer rounded-2xl px-3.5 py-2.5 transition-colors ${
                            isHighlighted || isFocused
                              ? 'verse-active-bg'
                              : isSelected
                                ? 'bg-surface-subtle/80'
                                : 'hover:bg-surface-subtle/45'
                          }`}
                        >
                          <div
                            className={
                              settings.readingFont === 'serif'
                                ? 'font-scripture-serif'
                                : 'font-scripture-sans'
                            }
                            style={{fontSize: `${settings.fontSize}px`, lineHeight: lineHeightVal}}
                          >
                            {(settings.language === 'en' ||
                              settings.language === 'parallel' ||
                              !v.yo) && (
                              <p className="text-ink">
                                {settings.showVerseNumbers && (
                                  <sup className="mr-2 font-sans text-xs font-semibold text-ochre tabular-nums">
                                    {v.verse}
                                  </sup>
                                )}
                                {v.en}
                                {isBookmarked && (
                                  <BookmarkIcon className="ml-2 inline-block h-3.5 w-3.5 fill-current text-ochre" />
                                )}
                              </p>
                            )}

                            {(settings.language === 'yo' || settings.language === 'parallel') &&
                              v.yo && (
                                <p
                                  className={
                                    settings.language === 'parallel'
                                      ? 'mt-1.5 text-[0.92em] italic text-ink-muted'
                                      : 'text-ink'
                                  }
                                >
                                  {settings.language === 'yo' && settings.showVerseNumbers && (
                                    <sup className="mr-2 font-sans text-xs font-semibold text-ochre tabular-nums">
                                      {v.verse}
                                    </sup>
                                  )}
                                  {v.yo}
                                </p>
                              )}
                          </div>

                          {/* Verse inline action strip on tap */}
                          {isSelected && (
                            <div
                              className="mt-3 flex flex-wrap items-center gap-2 border-t border-hairline/70 pt-2.5"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                onClick={() => toggleHighlight(v)}
                                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-surface px-3 text-xs font-medium text-ink shadow-xs hover:text-accent"
                              >
                                <Highlighter className="h-3.5 w-3.5" />
                                {isHighlighted ? 'Unhighlight' : 'Highlight'}
                              </button>
                              <button
                                type="button"
                                onClick={() => toggleBookmark(v)}
                                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-surface px-3 text-xs font-medium text-ink shadow-xs hover:text-accent"
                              >
                                <BookmarkIcon className="h-3.5 w-3.5" />
                                {isBookmarked ? 'Saved' : 'Bookmark'}
                              </button>
                              <button
                                type="button"
                                onClick={() => copyVerse(v)}
                                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-surface px-3 text-xs font-medium text-ink shadow-xs hover:text-accent"
                              >
                                {copiedVerseNum === v.verse ? (
                                  <Check className="h-3.5 w-3.5 text-ochre" />
                                ) : (
                                  <Copy className="h-3.5 w-3.5" />
                                )}
                                {copiedVerseNum === v.verse ? t.copied : 'Copy'}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  playScriptureAudio({
                                    text:
                                      settings.language === 'yo' && v.yo ? v.yo : v.en,
                                    lang: settings.language === 'yo' && v.yo ? 'yo' : 'en',
                                    title: `${chapterData.bookName} ${chapterData.chapter}:${v.verse}`,
                                    cacheBookId: chapterData.bookId,
                                    cacheChapter: chapterData.chapter,
                                  })
                                }
                                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-surface px-3 text-xs font-medium text-ink shadow-xs hover:text-accent"
                              >
                                <Volume2 className="h-3.5 w-3.5" />
                                {t.listenChapter}
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Chapter prev / next navigation */}
                  <div className="mt-12 flex items-center justify-between border-t border-hairline pt-6">
                    <button
                      type="button"
                      onClick={goPrevChapter}
                      disabled={chapterNum <= 1}
                      className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-hairline bg-surface px-4 text-sm font-medium text-ink transition-colors hover:border-accent disabled:opacity-35"
                    >
                      <ChevronLeft className="h-4 w-4" />
                      {t.prevChapter}
                    </button>
                    <button
                      type="button"
                      onClick={goNextChapter}
                      disabled={!currentBook || chapterNum >= currentBook.chapters}
                      className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-hairline bg-surface px-4 text-sm font-medium text-ink transition-colors hover:border-accent disabled:opacity-35"
                    >
                      {t.nextChapter}
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </>
              ) : null}
            </article>
          </div>
        )}

        {tab === 'plans' && (
          <PlansView
            uiLanguage={settings.uiLanguage}
            completedMap={planCompleted}
            streakDays={completedPlanDaysTotal > 0 ? Math.min(completedPlanDaysTotal, 7) : 1}
            onToggleDay={togglePlanDay}
            onOpenReading={(b, c) => openChapter(b, c)}
          />
        )}

        {tab === 'quiz' && (
          <QuizView
            uiLanguage={settings.uiLanguage}
            languageMode={settings.language}
            onOpenReading={(b, c) => openChapter(b, c)}
          />
        )}

        {tab === 'search' && (
          <SearchView
            uiLanguage={settings.uiLanguage}
            languageMode={settings.language}
            onJumpToVerse={(b, c, v) => openChapter(b, c, v)}
          />
        )}

        {tab === 'widgets' && (
          <WidgetsView
            uiLanguage={settings.uiLanguage}
            completedPlanDaysTotal={completedPlanDaysTotal}
            onPlayVerse={(text, lang, ref) =>
              playScriptureAudio({
                text,
                lang,
                title: ref,
                cacheBookId: 'widget',
                cacheChapter: 1,
              })
            }
            onOpenChapter={(b, c) => openChapter(b, c)}
          />
        )}

        {tab === 'offline' && (
          <OfflineApkView
            uiLanguage={settings.uiLanguage}
            onOpenChapter={(b, c) => openChapter(b, c)}
          />
        )}
      </main>

      {/* Non-intrusive Offline Connectivity Toast */}
      {!isOnline && (
        <div className="fixed left-4 top-[62px] z-40 flex items-center gap-2 rounded-xl bg-amber-600 px-3 py-1.5 text-xs font-medium text-white shadow-md md:top-[70px]">
          <WifiOff className="h-3.5 w-3.5" />
          <span>{t.offlineReady}</span>
        </div>
      )}

      {/* Floating Audio Narration Player */}
      <AudioPlayerBar
        visible={playerVisible}
        title={audioTitle}
        audioLang={audioLang}
        onAudioLangChange={(lang) => {
          setAudioLang(lang);
          handlePlayCurrentChapter(lang);
        }}
        voice={activeVoice}
        onVoiceChange={(voice) => {
          if (audioLang === 'yo') updateSettings({voiceYo: voice});
          else updateSettings({voiceEn: voice});
          handlePlayCurrentChapter(audioLang, voice);
        }}
        isPlaying={isAudioPlaying}
        isLoading={isAudioLoading}
        speed={settings.playbackSpeed}
        onSpeedChange={(playbackSpeed) => updateSettings({playbackSpeed})}
        sleepMinutes={sleepMinutes}
        onSleepChange={setSleepMinutes}
        audioSourceLabel={audioSourceLabel}
        onPlayToggle={handleAudioPlayToggle}
        onPrev={() => {
          goPrevChapter().then((nextData) => {
            if (nextData) handlePlayCurrentChapter(audioLang, undefined, nextData);
          });
        }}
        onNext={() => {
          goNextChapter().then((nextData) => {
            if (nextData) handlePlayCurrentChapter(audioLang, undefined, nextData);
          });
        }}
        onClose={() => {
          stopAudio();
          setPlayerVisible(false);
        }}
        uiLanguage={settings.uiLanguage}
        progressPct={audioProgress}
        showYorubaPackButton={
          audioLang === 'yo' && missingYorubaPack && canOpenNativeVoiceSettings()
        }
        onInstallYorubaVoice={() => {
          openAndroidTtsSettings().catch(() => {});
        }}
      />

      {/* Mobile Bottom Thumb Navigation (<= 64px height) */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-hairline bg-surface/95 pb-safe backdrop-blur-md md:hidden">
        <div className="grid h-16 grid-cols-6 items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 px-0.5 text-[10px] font-medium transition-colors ${
                  active ? 'text-accent font-semibold' : 'text-ink-muted'
                }`}
              >
                <Icon className="h-[19px] w-[19px]" />
                <span className="max-w-[56px] truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modals & Drawers */}
      <BookPickerModal
        open={showBookPicker}
        onClose={() => setShowBookPicker(false)}
        currentBookId={bookId}
        currentChapter={chapterNum}
        uiLanguage={settings.uiLanguage}
        cachedKeys={cachedKeys}
        onSelect={(b, c) => openChapter(b, c)}
      />

      <SettingsDrawer
        open={showSettings}
        onClose={() => setShowSettings(false)}
        settings={settings}
        onChange={updateSettings}
        onRequestNotificationPermission={requestNotificationPermission}
        onSendTestNotification={() => sendVerseNotification()}
        notificationStatus={notificationStatus}
        onPreviewWelcome={() => setShowWelcome(true)}
      />
    </div>
  );
}
