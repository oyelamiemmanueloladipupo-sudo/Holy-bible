import {
  Clock,
  Loader2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  X,
} from 'lucide-react';
import {VOICE_OPTIONS} from '../data/books';
import {UI_STRINGS} from '../data/i18n';
import type {UILanguage, VoiceId} from '../types';

interface AudioPlayerBarProps {
  visible: boolean;
  title: string;
  audioLang: 'en' | 'yo';
  onAudioLangChange: (lang: 'en' | 'yo') => void;
  voice: VoiceId;
  onVoiceChange: (voice: VoiceId) => void;
  isPlaying: boolean;
  isLoading: boolean;
  speed: number;
  onSpeedChange: (speed: number) => void;
  sleepMinutes: number | null;
  onSleepChange: (mins: number | null) => void;
  audioSourceLabel: string;
  onPlayToggle: () => void;
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
  uiLanguage: UILanguage;
  progressPct: number;
  showYorubaPackButton?: boolean;
  onInstallYorubaVoice?: () => void;
}

export function AudioPlayerBar({
  visible,
  title,
  audioLang,
  onAudioLangChange,
  voice,
  onVoiceChange,
  isPlaying,
  isLoading,
  speed,
  onSpeedChange,
  sleepMinutes,
  onSleepChange,
  audioSourceLabel,
  onPlayToggle,
  onPrev,
  onNext,
  onClose,
  uiLanguage,
  progressPct,
  showYorubaPackButton,
  onInstallYorubaVoice,
}: AudioPlayerBarProps) {
  if (!visible) return null;
  const t = UI_STRINGS[uiLanguage];

  const cycleSpeed = () => {
    const options = [0.75, 1, 1.25, 1.5];
    const idx = options.indexOf(speed);
    onSpeedChange(options[(idx + 1) % options.length]);
  };

  const cycleSleep = () => {
    const options: Array<number | null> = [null, 15, 30, 45];
    const idx = options.indexOf(sleepMinutes);
    onSleepChange(options[(idx + 1) % options.length]);
  };

  return (
    <div className="fixed bottom-[68px] left-0 right-0 z-40 px-2.5 pb-1.5 sm:px-4 md:bottom-5 md:left-auto md:right-6 md:w-[420px] md:px-0">
      <div className="overflow-hidden rounded-2xl border border-hairline bg-surface/95 shadow-xl backdrop-blur-md">
        {/* Progress bar */}
        <div className="h-1 w-full bg-surface-subtle">
          <div
            className="h-full bg-accent transition-[width] duration-200"
            style={{width: `${Math.max(0, Math.min(100, progressPct))}%`}}
          />
        </div>

        <div className="p-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <Volume2 className="h-3.5 w-3.5 shrink-0 text-accent" />
                <p className="truncate text-sm font-semibold text-ink">{title}</p>
              </div>
              <p className="truncate text-[11px] text-ink-muted">
                {audioLang === 'yo' ? 'Yorùbá' : 'English'} · {voice} · {audioSourceLabel}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close audio player"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-surface-subtle hover:text-ink"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3 flex items-center justify-between gap-2">
            {/* Language toggle */}
            <div className="flex rounded-lg bg-surface-subtle p-0.5">
              <button
                type="button"
                onClick={() => onAudioLangChange('en')}
                className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                  audioLang === 'en' ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => onAudioLangChange('yo')}
                className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                  audioLang === 'yo' ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted'
                }`}
              >
                YO
              </button>
            </div>

            {/* Playback Controls */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onPrev}
                aria-label={t.prevChapter}
                className="flex h-9 w-9 items-center justify-center rounded-full text-ink hover:bg-surface-subtle"
              >
                <SkipBack className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onPlayToggle}
                disabled={isLoading}
                aria-label={isPlaying ? t.pauseAudio : t.listenChapter}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-accent text-accent-contrast shadow-sm transition-transform active:scale-95 disabled:opacity-70"
              >
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : isPlaying ? (
                  <Pause className="h-4 w-4 fill-current" />
                ) : (
                  <Play className="h-4 w-4 translate-x-0.5 fill-current" />
                )}
              </button>
              <button
                type="button"
                onClick={onNext}
                aria-label={t.nextChapter}
                className="flex h-9 w-9 items-center justify-center rounded-full text-ink hover:bg-surface-subtle"
              >
                <SkipForward className="h-4 w-4" />
              </button>
            </div>

            {/* Speed & Sleep */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={cycleSpeed}
                className="rounded-lg bg-surface-subtle px-2 py-1.5 text-[11px] font-semibold text-ink tabular-nums hover:opacity-85"
                title={t.speed}
              >
                {speed}x
              </button>
              <button
                type="button"
                onClick={cycleSleep}
                className={`flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-medium tabular-nums ${
                  sleepMinutes
                    ? 'bg-ochre-soft text-ochre'
                    : 'bg-surface-subtle text-ink-muted hover:text-ink'
                }`}
                title={t.sleepTimer}
              >
                <Clock className="h-3 w-3" />
                {sleepMinutes ? `${sleepMinutes}m` : ''}
              </button>
            </div>
          </div>

          {/* Voice picker row */}
          <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {VOICE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onVoiceChange(opt.id)}
                className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                  voice === opt.id
                    ? 'bg-ochre-soft text-ink font-semibold'
                    : 'text-ink-muted hover:bg-surface-subtle hover:text-ink'
                }`}
              >
                {opt.name}
              </button>
            ))}
          </div>

          {showYorubaPackButton && onInstallYorubaVoice && (
            <button
              type="button"
              onClick={onInstallYorubaVoice}
              className="mt-2 w-full rounded-lg bg-surface-subtle px-2.5 py-1.5 text-center text-[11px] font-medium text-accent transition-colors hover:opacity-90"
            >
              {uiLanguage === 'yo'
                ? 'Gba ohùn Yorùbá ọ̀fẹ́ lórí Android →'
                : 'Download free Android Yorùbá voice pack →'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
