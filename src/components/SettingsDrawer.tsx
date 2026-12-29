import {Bell, Check, Volume2, X} from 'lucide-react';
import {VOICE_OPTIONS} from '../data/books';
import {UI_STRINGS} from '../data/i18n';
import type {
  LanguageMode,
  LineSpacing,
  ReaderSettings,
  ReadingFont,
  ThemeMode,
  UILanguage,
  VoiceId,
} from '../types';

interface SettingsDrawerProps {
  open: boolean;
  onClose: () => void;
  settings: ReaderSettings;
  onChange: (next: Partial<ReaderSettings>) => void;
  onRequestNotificationPermission: () => Promise<boolean>;
  onSendTestNotification: () => void;
  notificationStatus: string;
  onPreviewWelcome?: () => void;
}

export function SettingsDrawer({
  open,
  onClose,
  settings,
  onChange,
  onRequestNotificationPermission,
  onSendTestNotification,
  notificationStatus,
  onPreviewWelcome,
}: SettingsDrawerProps) {
  const t = UI_STRINGS[settings.uiLanguage];

  if (!open) return null;

  const setLanguage = (language: LanguageMode) => onChange({language});
  const setUiLanguage = (uiLanguage: UILanguage) => onChange({uiLanguage});
  const setTheme = (theme: ThemeMode) => onChange({theme});
  const setFont = (readingFont: ReadingFont) => onChange({readingFont});
  const setLineSpacing = (lineSpacing: LineSpacing) => onChange({lineSpacing});

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-xs sm:items-stretch sm:justify-end"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full flex-col overflow-hidden rounded-t-3xl border-t border-hairline bg-surface shadow-2xl sm:max-h-full sm:w-full sm:max-w-md sm:rounded-none sm:border-l sm:border-t-0"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mt-3 h-1.5 w-10 rounded-full bg-[#D7D1C5] dark:bg-[#323846] sm:hidden" />

        <div className="flex items-center justify-between border-b border-hairline px-6 py-4">
          <h2 className="text-lg font-semibold text-ink">{t.settings}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-10 w-10 items-center justify-center rounded-full text-ink-muted hover:bg-surface-subtle hover:text-ink"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-7 overflow-y-auto px-6 py-6 pb-10">
          {/* Reading Language */}
          <section className="space-y-2.5">
            <label className="block text-sm font-semibold text-ink">{t.language}</label>
            <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-surface-subtle p-1">
              {(
                [
                  {id: 'en', label: 'English'},
                  {id: 'yo', label: 'Yorùbá'},
                  {id: 'parallel', label: 'EN + YO'},
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setLanguage(item.id)}
                  className={`min-h-[40px] rounded-lg px-2 text-xs font-medium transition-colors whitespace-nowrap ${
                    settings.language === item.id
                      ? 'bg-surface text-ink shadow-xs'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </section>

          {/* App UI Language */}
          <section className="space-y-2.5">
            <label className="block text-sm font-semibold text-ink">{t.uiLanguage}</label>
            <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-surface-subtle p-1">
              {(
                [
                  {id: 'en', label: 'English UI'},
                  {id: 'yo', label: 'Èdè Yorùbá'},
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setUiLanguage(item.id)}
                  className={`min-h-[40px] rounded-lg px-3 text-xs font-medium transition-colors ${
                    settings.uiLanguage === item.id
                      ? 'bg-surface text-ink shadow-xs'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </section>

          {/* Appearance Theme */}
          <section className="space-y-2.5">
            <label className="block text-sm font-semibold text-ink">{t.theme}</label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  {id: 'light', label: t.light, swatch: 'bg-[#FAF9F6] border-[#DDD8CE] text-[#1C1917]'},
                  {id: 'sepia', label: t.sepia, swatch: 'bg-[#F4ECE0] border-[#D4C3A8] text-[#342A1E]'},
                  {id: 'dark', label: t.dark, swatch: 'bg-[#12151C] border-[#2C313D] text-[#ECEAE4]'},
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTheme(item.id)}
                  className={`flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border text-xs font-medium transition-all ${item.swatch} ${
                    settings.theme === item.id ? 'ring-2 ring-accent ring-offset-2 ring-offset-transparent' : ''
                  }`}
                >
                  {settings.theme === item.id && <Check className="h-3.5 w-3.5" />}
                  {item.label}
                </button>
              ))}
            </div>
          </section>

          {/* Font Size Slider */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <label htmlFor="font-size-slider" className="text-sm font-semibold text-ink">
                {t.fontSize}
              </label>
              <span className="text-xs font-medium text-ink-muted tabular-nums">
                {settings.fontSize}px
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs font-medium text-ink-muted">A</span>
              <input
                id="font-size-slider"
                type="range"
                min={14}
                max={30}
                step={1}
                value={settings.fontSize}
                onChange={(e) => onChange({fontSize: Number(e.target.value)})}
                className="reader-slider flex-1"
              />
              <span className="text-lg font-semibold text-ink">A</span>
            </div>
            <p
              className={`rounded-xl border border-hairline bg-canvas p-3.5 text-ink ${
                settings.readingFont === 'serif' ? 'font-scripture-serif' : 'font-scripture-sans'
              }`}
              style={{
                fontSize: `${Math.min(settings.fontSize, 22)}px`,
                lineHeight:
                  settings.lineSpacing === 'compact'
                    ? 1.45
                    : settings.lineSpacing === 'spacious'
                      ? 2.0
                      : 1.75,
              }}
            >
              {settings.language === 'yo'
                ? 'Olúwa ni olùṣọ́-àgùntàn mi; èmi kì yóò ṣe aláìní.'
                : 'The LORD is my shepherd; I shall not want.'}
            </p>
          </section>

          {/* Font style & Line spacing */}
          <section className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <span className="block text-xs font-semibold text-ink">{t.fontStyle}</span>
              <div className="grid grid-cols-2 rounded-lg bg-surface-subtle p-1">
                <button
                  type="button"
                  onClick={() => setFont('serif')}
                  className={`rounded-md py-1.5 text-xs font-scripture-serif ${
                    settings.readingFont === 'serif'
                      ? 'bg-surface font-semibold text-ink shadow-xs'
                      : 'text-ink-muted'
                  }`}
                >
                  {t.serif}
                </button>
                <button
                  type="button"
                  onClick={() => setFont('sans')}
                  className={`rounded-md py-1.5 text-xs ${
                    settings.readingFont === 'sans'
                      ? 'bg-surface font-semibold text-ink shadow-xs'
                      : 'text-ink-muted'
                  }`}
                >
                  {t.sans}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-semibold text-ink">{t.lineSpacing}</span>
              <div className="grid grid-cols-3 rounded-lg bg-surface-subtle p-1">
                {(['compact', 'comfortable', 'spacious'] as const).map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => setLineSpacing(sp)}
                    className={`rounded-md py-1.5 text-[11px] font-medium ${
                      settings.lineSpacing === sp
                        ? 'bg-surface text-ink shadow-xs'
                        : 'text-ink-muted'
                    }`}
                  >
                    {sp === 'compact' ? '1.4' : sp === 'comfortable' ? '1.7' : '2.0'}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Verse numbers toggle */}
          <section className="flex items-center justify-between border-t border-hairline pt-5">
            <span className="text-sm font-medium text-ink">{t.verseNumbers}</span>
            <button
              type="button"
              role="switch"
              aria-checked={settings.showVerseNumbers}
              onClick={() => onChange({showVerseNumbers: !settings.showVerseNumbers})}
              className={`relative h-7 w-12 rounded-full transition-colors ${
                settings.showVerseNumbers ? 'bg-accent' : 'bg-surface-subtle border border-hairline'
              }`}
            >
              <span
                className={`block h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
                  settings.showVerseNumbers ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </section>

          {/* Dual-Language Audio Voices */}
          <section className="space-y-4 border-t border-hairline pt-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-ink">
              <Volume2 className="h-4 w-4 text-accent" />
              <span>{t.audioSettings}</span>
            </div>

            <div className="space-y-3">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-ink-muted">
                  {t.voiceEn}
                </label>
                <select
                  value={settings.voiceEn}
                  onChange={(e) => onChange({voiceEn: e.target.value as VoiceId})}
                  className="w-full rounded-xl border border-hairline bg-canvas px-3 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
                >
                  {VOICE_OPTIONS.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} — {v.toneEn}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-ink-muted">
                  {t.voiceYo}
                </label>
                <select
                  value={settings.voiceYo}
                  onChange={(e) => onChange({voiceYo: e.target.value as VoiceId})}
                  className="w-full rounded-xl border border-hairline bg-canvas px-3 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
                >
                  {VOICE_OPTIONS.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} — {v.toneYo}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* Daily Verse Notifications */}
          <section className="space-y-3.5 border-t border-hairline pt-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-ink">
              <Bell className="h-4 w-4 text-accent" />
              <span>{t.notificationsTitle}</span>
            </div>
            <p className="text-xs leading-relaxed text-ink-muted">{t.notificationsSubtitle}</p>

            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-ink">{t.enableNotifications}</span>
              <button
                type="button"
                role="switch"
                aria-checked={settings.notifications.enabled}
                onClick={async () => {
                  if (!settings.notifications.enabled) {
                    const ok = await onRequestNotificationPermission();
                    if (ok) {
                      onChange({
                        notifications: {...settings.notifications, enabled: true},
                      });
                    }
                  } else {
                    onChange({
                      notifications: {...settings.notifications, enabled: false},
                    });
                  }
                }}
                className={`relative h-7 w-12 rounded-full transition-colors ${
                  settings.notifications.enabled
                    ? 'bg-accent'
                    : 'bg-surface-subtle border border-hairline'
                }`}
              >
                <span
                  className={`block h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
                    settings.notifications.enabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-muted">
                  {t.reminderTime}
                </label>
                <input
                  type="time"
                  value={settings.notifications.time}
                  onChange={(e) =>
                    onChange({
                      notifications: {...settings.notifications, time: e.target.value},
                    })
                  }
                  className="w-full rounded-xl border border-hairline bg-canvas px-3 py-2 text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-muted">
                  Language
                </label>
                <select
                  value={settings.notifications.language}
                  onChange={(e) =>
                    onChange({
                      notifications: {
                        ...settings.notifications,
                        language: e.target.value as 'en' | 'yo',
                      },
                    })
                  }
                  className="w-full rounded-xl border border-hairline bg-canvas px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
                >
                  <option value="en">English (KJV)</option>
                  <option value="yo">Yorùbá</option>
                </select>
              </div>
            </div>

            <button
              type="button"
              onClick={onSendTestNotification}
              className="w-full min-h-[44px] rounded-xl border border-hairline bg-canvas px-4 py-2 text-xs font-medium text-ink transition-colors hover:bg-surface-subtle"
            >
              {t.testNotification}
            </button>
            {notificationStatus && (
              <p className="text-xs text-ink-muted">{notificationStatus}</p>
            )}
          </section>

          <section className="space-y-3 border-t border-hairline pt-5 text-center">
            {onPreviewWelcome && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onPreviewWelcome();
                }}
                className="w-full min-h-[44px] rounded-xl border border-hairline bg-canvas px-4 py-2 text-xs font-medium text-ink transition-colors hover:bg-surface-subtle"
              >
                {settings.uiLanguage === 'yo' ? 'Wo Ojú Ìbẹ̀rẹ̀' : 'Preview Welcome Screen'}
              </button>
            )}
            <p className="text-xs text-ink-muted">App developed by Emmanuel tech</p>
          </section>
        </div>
      </div>
    </div>
  );
}
