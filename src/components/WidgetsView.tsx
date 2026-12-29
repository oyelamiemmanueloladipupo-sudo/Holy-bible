import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Play,
  Smartphone,
} from 'lucide-react';
import {useState} from 'react';
import {DAILY_VERSES} from '../data/bundledChapters';
import {UI_STRINGS} from '../data/i18n';
import {exportWidgetToPng} from '../services/widgetCanvas';
import type {UILanguage, WidgetSize, WidgetStyle} from '../types';

interface WidgetsViewProps {
  uiLanguage: UILanguage;
  completedPlanDaysTotal: number;
  onPlayVerse: (text: string, lang: 'en' | 'yo', ref: string) => void;
  onOpenChapter: (bookId: string, chapter: number) => void;
}

export function WidgetsView({
  uiLanguage,
  completedPlanDaysTotal,
  onPlayVerse,
  onOpenChapter,
}: WidgetsViewProps) {
  const t = UI_STRINGS[uiLanguage];
  const [verseIdx, setVerseIdx] = useState(0);
  const [size, setSize] = useState<WidgetSize>('medium');
  const [style, setStyle] = useState<WidgetStyle>('dawn');
  const [lang, setLang] = useState<'en' | 'yo' | 'parallel'>('parallel');
  const [copied, setCopied] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const verse = DAILY_VERSES[verseIdx];
  const reference =
    lang === 'yo'
      ? `${verse.yoBookName} ${verse.chapter}:${verse.verse}`
      : `${verse.bookName} ${verse.chapter}:${verse.verse}`;

  const handleCopy = async () => {
    const payload =
      lang === 'en'
        ? `"${verse.en}" — ${reference}`
        : lang === 'yo'
          ? `"${verse.yo}" — ${reference}`
          : `"${verse.en}"\n"${verse.yo}"\n— ${verse.bookName} ${verse.chapter}:${verse.verse}`;
    try {
      await navigator.clipboard.writeText(payload);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleExport = () => {
    exportWidgetToPng({
      size,
      style,
      language: lang,
      reference,
      enText: verse.en,
      yoText: verse.yo,
      planProgressLabel: `${completedPlanDaysTotal} reading days completed`,
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2200);
  };

  const styleClasses: Record<WidgetStyle, string> = {
    slate: 'bg-gradient-to-br from-[#161B26] to-[#242E42] text-[#FAF9F6]',
    ivory: 'bg-[#FAF8F3] text-[#1C1917] border border-[#E5DEC9]',
    dawn: 'bg-gradient-to-b from-[#1E2D45] via-[#46556B] to-[#B08A58] text-[#FAF9F6]',
    gold: 'bg-gradient-to-br from-[#2A2318] to-[#523F21] text-[#FAF9F6]',
  };

  const accentText: Record<WidgetStyle, string> = {
    slate: 'text-[#D4AF6A]',
    ivory: 'text-[#263B59]',
    dawn: 'text-[#F0D59A]',
    gold: 'text-[#EBD08A]',
  };

  const mutedText: Record<WidgetStyle, string> = {
    slate: 'text-white/70',
    ivory: 'text-[#6B655D]',
    dawn: 'text-white/80',
    gold: 'text-white/75',
  };

  const sizeFrame: Record<WidgetSize, string> = {
    small: 'w-[250px] min-h-[250px]',
    medium: 'w-full max-w-[420px] min-h-[205px]',
    large: 'w-full max-w-[420px] min-h-[300px]',
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 px-4 py-6 pb-32 sm:px-6 md:px-8 lg:py-10">
      <div className="border-b border-hairline pb-5">
        <h1 className="font-scripture-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          {t.widgetsTitle}
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-ink-muted">{t.widgetsSubtitle}</p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Live Android Home Screen Preview */}
        <div className="flex flex-col items-center justify-center rounded-3xl border border-hairline bg-surface-subtle/60 p-6 sm:p-10 lg:col-span-7">
          <div className="mb-4 flex w-full max-w-[420px] items-center justify-between text-xs text-ink-muted">
            <span className="flex items-center gap-1.5">
              <Smartphone className="h-3.5 w-3.5" />
              Android Home Screen Preview
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Previous verse"
                onClick={() =>
                  setVerseIdx((prev) => (prev - 1 + DAILY_VERSES.length) % DAILY_VERSES.length)
                }
                className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-surface"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="tabular-nums">
                {verseIdx + 1}/{DAILY_VERSES.length}
              </span>
              <button
                type="button"
                aria-label="Next verse"
                onClick={() => setVerseIdx((prev) => (prev + 1) % DAILY_VERSES.length)}
                className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-surface"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Live Widget Card */}
          <div
            className={`flex flex-col justify-between rounded-[28px] p-6 shadow-xl transition-all ${styleClasses[style]} ${sizeFrame[size]}`}
          >
            <div>
              <p className={`text-[11px] font-semibold tracking-wider uppercase ${accentText[style]}`}>
                Holy Bible KJV · {t.verseOfDay}
              </p>

              {(lang === 'en' || lang === 'parallel') && (
                <p
                  className={`mt-3 font-scripture-serif font-medium leading-snug ${
                    size === 'small' ? 'text-base' : 'text-lg'
                  }`}
                >
                  “{verse.en}”
                </p>
              )}
              {(lang === 'yo' || lang === 'parallel') && (
                <p
                  className={`mt-2 font-scripture-serif leading-snug ${
                    lang === 'parallel' ? `text-sm italic ${mutedText[style]}` : size === 'small' ? 'text-base' : 'text-lg'
                  }`}
                >
                  {lang === 'yo' ? `“${verse.yo}”` : verse.yo}
                </p>
              )}
            </div>

            <div className="mt-5 flex items-center justify-between gap-2 pt-3 border-t border-current/12">
              <button
                type="button"
                onClick={() => onOpenChapter(verse.bookId, verse.chapter)}
                className={`text-xs font-semibold hover:underline ${accentText[style]}`}
              >
                {reference}
              </button>

              <button
                type="button"
                onClick={() =>
                  onPlayVerse(
                    lang === 'yo' ? verse.yo : verse.en,
                    lang === 'yo' ? 'yo' : 'en',
                    reference
                  )
                }
                aria-label="Listen to verse"
                className={`flex h-8 w-8 items-center justify-center rounded-full ${
                  style === 'ivory'
                    ? 'bg-[#263B59] text-white'
                    : 'bg-white/15 text-white hover:bg-white/25'
                }`}
              >
                <Play className="h-3.5 w-3.5 translate-x-0.5 fill-current" />
              </button>
            </div>

            {size === 'large' && (
              <p className={`mt-2 text-[11px] tabular-nums ${mutedText[style]}`}>
                {completedPlanDaysTotal} {uiLanguage === 'yo' ? 'ọjọ́ kíkà tí o parí' : 'plan days completed'}
              </p>
            )}
          </div>

          {/* Subtle mock Android app dock beneath preview for spatial realism */}
          <div className="mt-7 flex items-center gap-4 opacity-50">
            {[0, 1, 2, 3].map((dot) => (
              <div key={dot} className="h-10 w-10 rounded-xl bg-ink/15" />
            ))}
          </div>
        </div>

        {/* Customization Controls */}
        <div className="space-y-6 lg:col-span-5">
          <div className="space-y-2.5">
            <span className="block text-sm font-semibold text-ink">Widget Size</span>
            <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-surface-subtle p-1">
              {(
                [
                  {id: 'small', label: '2×2'},
                  {id: 'medium', label: '4×2'},
                  {id: 'large', label: '4×3'},
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSize(item.id)}
                  className={`min-h-[40px] rounded-lg text-xs font-medium transition-colors ${
                    size === item.id ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            <span className="block text-sm font-semibold text-ink">Language</span>
            <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-surface-subtle p-1">
              {(
                [
                  {id: 'en', label: 'English'},
                  {id: 'yo', label: 'Yorùbá'},
                  {id: 'parallel', label: 'Both'},
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setLang(item.id)}
                  className={`min-h-[40px] rounded-lg text-xs font-medium transition-colors ${
                    lang === item.id ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            <span className="block text-sm font-semibold text-ink">Widget Surface</span>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  {id: 'dawn', label: 'Dawn Indigo', swatch: 'bg-gradient-to-r from-[#1E2D45] to-[#B08A58]'},
                  {id: 'slate', label: 'Night Slate', swatch: 'bg-[#1B2230]'},
                  {id: 'ivory', label: 'Warm Ivory', swatch: 'bg-[#FAF8F3] border border-[#DDD5C2]'},
                  {id: 'gold', label: 'Antique Bronze', swatch: 'bg-gradient-to-r from-[#2A2318] to-[#523F21]'},
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setStyle(item.id)}
                  className={`flex min-h-[46px] items-center gap-2.5 rounded-xl border px-3 py-2 text-xs font-medium transition-all ${
                    style === item.id
                      ? 'border-accent bg-surface text-ink'
                      : 'border-hairline bg-surface/60 text-ink-muted hover:text-ink'
                  }`}
                >
                  <span className={`h-5 w-5 shrink-0 rounded-full ${item.swatch}`} />
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2.5 pt-2 sm:flex-row">
            <button
              type="button"
              onClick={handleExport}
              className="flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-accent px-4 text-sm font-medium text-accent-contrast transition-colors whitespace-nowrap"
            >
              {savedNotice ? <Check className="h-4 w-4" /> : <Download className="h-4 w-4" />}
              {savedNotice ? 'Saved PNG' : t.downloadWidgetPng}
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-hairline bg-surface px-4 text-sm font-medium text-ink transition-colors hover:bg-surface-subtle whitespace-nowrap"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? t.copied : t.copyVerse}
            </button>
          </div>

          <p className="border-t border-hairline pt-4 text-xs leading-relaxed text-ink-muted">
            {uiLanguage === 'yo'
              ? 'Fi PNG yìí sí Android Photo Widget rẹ tàbí ojú ìbòjú títì. Tí o bá kọ́ APK pẹ̀lú Android Studio, o lè lo Jetpack Glance fún wíjẹ́tì alájọṣe.'
              : 'Save this high-resolution card directly to any Android photo widget or lock screen. When packaging the APK with Bubblewrap or Android Studio, pair this design with Jetpack Glance for live daily rotation.'}
          </p>
        </div>
      </div>
    </div>
  );
}
