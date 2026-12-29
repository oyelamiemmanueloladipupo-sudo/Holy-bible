import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileCode2,
  HardDrive,
  Smartphone,
  Trash2,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {useEffect, useState} from 'react';
import {UI_STRINGS} from '../data/i18n';
import {useOnlineStatus, usePWAInstall} from '../hooks/usePWAInstall';
import {
  downloadTextFile,
  generateApkBuildGuide,
  generateGithubActionsApkWorkflow,
  generateTwaManifest,
} from '../services/apkBuilder';
import {getAllOfflineChapterList} from '../services/bibleService';
import {clearAudioCache, listCachedAudio} from '../services/offlineDb';
import type {ChapterData, UILanguage} from '../types';

interface OfflineApkViewProps {
  uiLanguage: UILanguage;
  onOpenChapter: (bookId: string, chapter: number) => void;
}

export function OfflineApkView({uiLanguage, onOpenChapter}: OfflineApkViewProps) {
  const t = UI_STRINGS[uiLanguage];
  const isOnline = useOnlineStatus();
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();

  const [chapters, setChapters] = useState<ChapterData[]>([]);
  const [audioCount, setAudioCount] = useState(0);
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [showIosGuide, setShowIosGuide] = useState(false);

  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://holybiblekjv.app';

  const bubblewrapCmd = `npm install -g @bubblewrap/cli && bubblewrap init --manifest ${origin}/manifest.webmanifest && bubblewrap build`;

  const refresh = async () => {
    const [chs, auds] = await Promise.all([
      getAllOfflineChapterList(),
      listCachedAudio(),
    ]);
    setChapters(chs);
    setAudioCount(auds.length);
  };

  useEffect(() => {
    refresh();
  }, []);

  const handleClearAudio = async () => {
    await clearAudioCache();
    await refresh();
  };

  const handleDownloadTwa = () => {
    const json = JSON.stringify(generateTwaManifest(origin), null, 2);
    downloadTextFile('twa-manifest.json', json, 'application/json');
  };

  const handleDownloadWorkflow = () => {
    downloadTextFile(
      'build-android-apk.yml',
      generateGithubActionsApkWorkflow(origin),
      'text/yaml'
    );
  };

  const handleDownloadGuide = () => {
    downloadTextFile('ANDROID_APK_GUIDE.md', generateApkBuildGuide(origin), 'text/markdown');
  };

  const handleCopyCmd = async () => {
    try {
      await navigator.clipboard.writeText(bubblewrapCmd);
      setCopiedCmd(true);
      setTimeout(() => setCopiedCmd(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(origin);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 1800);
    } catch {
      // ignore
    }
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

      {/* Install & Android APK Packaging Card */}
      <section className="overflow-hidden rounded-2xl border border-hairline bg-surface">
        <div className="grid grid-cols-1 gap-6 p-5 sm:p-6 lg:grid-cols-12 lg:p-8">
          <div className="flex flex-col justify-between space-y-5 lg:col-span-7">
            <div>
              <div className="flex items-center gap-3.5">
                <img
                  src="/pwa-192x192.png"
                  alt="Holy Bible KJV open bible icon"
                  className="h-14 w-14 rounded-2xl bg-[#202F4C] shadow-sm shrink-0"
                />
                <div className="min-w-0">
                  <h2 className="font-scripture-serif text-2xl font-semibold text-ink">
                    Holy Bible KJV — Android APK
                  </h2>
                  <p className="truncate text-xs text-ink-muted">
                    com.emmanueltech.holybiblekjv · PWA & TWA Ready
                  </p>
                </div>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-ink-muted">
                This web environment does not include the Android SDK compiler, so it cannot output
                a binary <code className="font-mono text-xs text-ink">.apk</code> file directly. Use
                the live URL and ready-made build kit below to install instantly on Android or
                generate your signed <strong className="font-semibold text-ink">Holy Bible KJV</strong>{' '}
                <code className="font-mono text-xs text-ink">.apk</code> in under 2 minutes with zero
                coding.
              </p>

              {/* Copyable App URL for PWABuilder */}
              <div className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-hairline bg-canvas px-3.5 py-2.5">
                <code className="truncate font-mono text-xs text-ink">{origin}</code>
                <button
                  type="button"
                  onClick={handleCopyUrl}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-surface-subtle px-2.5 py-1.5 text-xs font-medium text-ink hover:text-accent"
                >
                  {copiedUrl ? <Check className="h-3.5 w-3.5 text-ochre" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedUrl ? 'Copied' : 'Copy URL'}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              {!isInstalled && isInstallable && (
                <button
                  type="button"
                  onClick={install}
                  className="flex min-h-[44px] items-center gap-2 rounded-xl bg-accent px-5 text-sm font-medium text-accent-contrast whitespace-nowrap"
                >
                  <Smartphone className="h-4 w-4" />
                  Install on This Device
                </button>
              )}

              {!isInstalled && isIOS && (
                <button
                  type="button"
                  onClick={() => setShowIosGuide(true)}
                  className="flex min-h-[44px] items-center gap-2 rounded-xl bg-accent px-5 text-sm font-medium text-accent-contrast whitespace-nowrap"
                >
                  <Smartphone className="h-4 w-4" />
                  Add to Home Screen (iOS)
                </button>
              )}

              <button
                type="button"
                onClick={handleDownloadTwa}
                className="flex min-h-[44px] items-center gap-2 rounded-xl border border-hairline bg-canvas px-4 text-xs font-medium text-ink transition-colors hover:border-accent whitespace-nowrap"
              >
                <FileCode2 className="h-4 w-4 text-accent" />
                {t.downloadTwa}
              </button>

              <button
                type="button"
                onClick={handleDownloadWorkflow}
                className="flex min-h-[44px] items-center gap-2 rounded-xl border border-hairline bg-canvas px-4 text-xs font-medium text-ink transition-colors hover:border-accent whitespace-nowrap"
              >
                <FileCode2 className="h-4 w-4 text-accent" />
                Download GitHub APK Workflow
              </button>

              <button
                type="button"
                onClick={handleDownloadGuide}
                className="flex min-h-[44px] items-center gap-2 rounded-xl border border-hairline bg-canvas px-4 text-xs font-medium text-ink transition-colors hover:border-accent whitespace-nowrap"
              >
                <Download className="h-4 w-4 text-accent" />
                {t.downloadGuide}
              </button>
            </div>
          </div>

          {/* Step-by-step APK box */}
          <div className="flex flex-col justify-between rounded-2xl bg-surface-subtle p-5 lg:col-span-5">
            <div className="space-y-3 text-sm">
              <p className="font-semibold text-ink">3 Ways to Get Holy Bible KJV APK</p>
              <ol className="list-decimal space-y-2.5 pl-4 text-xs leading-relaxed text-ink-muted">
                <li>
                  <strong className="text-ink">Fastest (PWABuilder):</strong> Publish your app,
                  copy the public HTTPS URL above, open{' '}
                  <a
                    href="https://www.pwabuilder.com"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-0.5 font-medium text-accent hover:underline"
                  >
                    pwabuilder.com <ExternalLink className="h-3 w-3" />
                  </a>
                  , and choose <strong className="text-ink">Android → Download APK</strong>.
                </li>
                <li>
                  <strong className="text-ink">GitHub Actions Cloud Build:</strong> Download{' '}
                  <span className="font-mono text-[11px] text-ink">twa-manifest.json</span> and{' '}
                  <span className="font-mono text-[11px] text-ink">build-android-apk.yml</span> to
                  build a signed APK automatically in the cloud.
                </li>
                <li>
                  <strong className="text-ink">Bubblewrap CLI:</strong> Run the command below on
                  your computer:
                </li>
              </ol>
            </div>

            <div className="mt-4">
              <div className="flex items-center justify-between gap-2 rounded-xl border border-hairline bg-surface px-3 py-2.5">
                <code className="truncate font-mono text-[11px] text-ink">{bubblewrapCmd}</code>
                <button
                  type="button"
                  onClick={handleCopyCmd}
                  aria-label="Copy command"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-subtle hover:text-ink"
                >
                  {copiedCmd ? <Check className="h-4 w-4 text-ochre" /> : <Copy className="h-4 w-4" />}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Offline Storage Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex items-center justify-between rounded-2xl border border-hairline bg-surface p-5">
          <div>
            <p className="text-xs text-ink-muted">{t.cachedChapters}</p>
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
          <Smartphone className="h-8 w-8 text-accent/70" />
        </div>
      </div>

      {/* Offline Ready Chapters List */}
      <section className="overflow-hidden rounded-2xl border border-hairline bg-surface">
        <div className="border-b border-hairline px-5 py-4">
          <h2 className="text-base font-semibold text-ink">
            {t.cachedChapters} ({chapters.length})
          </h2>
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

      {/* iOS Guide Modal */}
      {showIosGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setShowIosGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-hairline bg-surface p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-semibold text-ink">Install on iPhone / iPad</h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              1. Tap the <strong className="text-ink">Share</strong> button in Safari.
              <br />
              2. Scroll down and select <strong className="text-ink">Add to Home Screen</strong>.
            </p>
            <button
              type="button"
              onClick={() => setShowIosGuide(false)}
              className="mt-5 w-full min-h-[44px] rounded-xl bg-accent text-sm font-medium text-accent-contrast"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
