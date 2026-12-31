import {
  BookOpen,
  CheckCircle2,
  HardDrive,
  Trash2,
  Volume2,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {useEffect, useState} from 'react';
import {UI_STRINGS} from '../data/i18n';
import {useOnlineStatus} from '../hooks/usePWAInstall';
import {getAllOfflineChapterList, getFullKjvStats} from '../services/bibleService';
import {clearAudioCache, listCachedAudio} from '../services/offlineDb';
import type {ChapterData, UILanguage} from '../types';

interface OfflineApkViewProps {
  uiLanguage: UILanguage;
  onOpenChapter: (bookId: string, chapter: number) => void;
}

export function OfflineApkView({uiLanguage, onOpenChapter}: OfflineApkViewProps) {
  const t = UI_STRINGS[uiLanguage];
  const isOnline = useOnlineStatus();

  const [chapters, setChapters] = useState<ChapterData[]>([]);
  const [audioCount, setAudioCount] = useState(0);
  const [kjvStats, setKjvStats] = useState<{
    ready: boolean;
    yoReady: boolean;
    books: number;
    chapters: number;
    verses: number;
    yoVerses: number;
  }>({ready: false, yoReady: false, books: 0, chapters: 0, verses: 0, yoVerses: 0});

  const refresh = async () => {
    const [chs, auds, stats] = await Promise.all([
      getAllOfflineChapterList(),
      listCachedAudio(),
      getFullKjvStats(),
    ]);
    setChapters(chs);
    setAudioCount(auds.length);
    setKjvStats(stats);
  };

  useEffect(() => {
    refresh();
  }, []);

  const handleClearAudio = async () => {
    await clearAudioCache();
    await refresh();
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 px-4 py-6 pb-32 sm:px-6 md:px-8 lg:py-10">
      <div className="flex flex-col justify-between gap-4 border-b border-hairline pb-5 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-scripture-serif text-2xl font-semibold tracking-tight text-ink sm:text-3xl lg:text-4xl">
            {t.offlineTitle}
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-ink-muted">{t.offlineSubtitle}</p>
        </div>

        <div className="flex items-center gap-2 text-xs font-medium text-ink-muted">
          {isOnline ? (
            <>
              <Wifi className="h-4 w-4 text-ochre" />
              <span>{t.onlineReady}</span>
            </>
          ) : (
            <>
              <WifiOff className="h-4 w-4 text-amber-600" />
              <span>{t.offlineReady}</span>
            </>
          )}
        </div>
      </div>

      {/* Complete Bilingual Offline Status Card */}
      <section className="overflow-hidden rounded-2xl border border-hairline bg-surface p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <img
              src="/pwa-192x192.png"
              alt="Holy Bible KJV open bible icon"
              className="h-14 w-14 shrink-0 rounded-2xl bg-[#202F4C] shadow-sm"
            />
            <div>
              <h2 className="font-scripture-serif text-xl font-semibold text-ink sm:text-2xl">
                {uiLanguage === 'yo'
                  ? 'Bíbélì KJV & Yorùbá Pípé Lọ́fẹ̀ẹ́'
                  : 'Complete KJV & Yorùbá Bibles Offline'}
              </h2>
              <p className="mt-1 text-xs text-ink-muted tabular-nums">
                {kjvStats.ready || kjvStats.yoReady
                  ? `English KJV: ${kjvStats.books} books · ${kjvStats.chapters.toLocaleString()} chapters · ${kjvStats.verses.toLocaleString()} verses`
                  : 'Loading offline Bible index…'}
              </p>
              {kjvStats.yoReady && (
                <p className="mt-0.5 text-xs text-ink-muted tabular-nums">
                  {`Yorùbá Bíbélì: ${kjvStats.books} books · ${kjvStats.chapters.toLocaleString()} chapters · ${kjvStats.yoVerses.toLocaleString()} verses`}
                </p>
              )}
            </div>
          </div>
          {(kjvStats.ready || kjvStats.yoReady) && (
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-ochre">
              <CheckCircle2 className="h-4 w-4" />
              <span>{t.cachedBadge}</span>
            </div>
          )}
        </div>
      </section>

      {/* Offline Storage Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex items-center justify-between rounded-2xl border border-hairline bg-surface p-5">
          <div>
            <p className="text-xs text-ink-muted">
              {uiLanguage === 'yo' ? 'Àwọn Orí Yorùbá & Tí A Pamọ́' : 'Bilingual & Saved Chapters'}
            </p>
            <p className="mt-1 text-3xl font-semibold text-ink tabular-nums">{chapters.length}</p>
            <p className="mt-1 text-xs text-ink-muted">{t.onlineOnlyNote}</p>
          </div>
          <HardDrive className="h-8 w-8 text-accent/70" />
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-hairline bg-surface p-5">
          <div>
            <p className="text-xs text-ink-muted">{t.cachedAudio}</p>
            <p className="mt-1 text-3xl font-semibold text-ink tabular-nums">{audioCount}</p>
            <button
              type="button"
              onClick={handleClearAudio}
              disabled={audioCount === 0}
              className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted transition-colors hover:text-ink disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {t.clearAudioCache}
            </button>
          </div>
          <Volume2 className="h-8 w-8 text-accent/70" />
        </div>
      </div>

      {/* Offline Ready Bilingual Chapters List */}
      <section className="overflow-hidden rounded-2xl border border-hairline bg-surface">
        <div className="flex items-center justify-between border-b border-hairline px-5 py-4">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-accent" />
            <h2 className="text-base font-semibold text-ink">
              {uiLanguage === 'yo' ? 'Àwọn Orí Tí Ó Wà Lọ́fẹ̀ẹ́' : 'Saved Bilingual Chapters'} (
              {chapters.length})
            </h2>
          </div>
        </div>
        <div className="grid grid-cols-1 divide-y divide-hairline sm:grid-cols-2 sm:divide-y-0">
          {chapters.map((ch) => (
            <button
              key={`${ch.bookId}:${ch.chapter}`}
              type="button"
              onClick={() => onOpenChapter(ch.bookId, ch.chapter)}
              className="flex min-h-[56px] items-center justify-between border-b border-hairline px-5 py-3 text-left transition-colors hover:bg-canvas sm:odd:border-r"
            >
              <div>
                <p className="text-sm font-medium text-ink">
                  {uiLanguage === 'yo' ? ch.yoBookName : ch.bookName} {ch.chapter}
                </p>
                <p className="text-xs text-ink-muted tabular-nums">
                  {ch.verses.length} verses · {ch.verses.some((v) => !!v.yo) ? 'EN + YO' : 'KJV'} ·{' '}
                  {t.cachedBadge}
                </p>
              </div>
              <span className="text-xs font-medium text-accent">{t.readChapter} →</span>
            </button>
          ))}
        </div>
      </section>

      <p className="pt-2 text-center text-xs text-ink-muted">
        App developed by Emmanuel tech
      </p>
    </div>
  );
}
