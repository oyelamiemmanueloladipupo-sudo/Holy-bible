import {BookOpen, Check, ChevronRight, Flame} from 'lucide-react';
import {useMemo, useState} from 'react';
import {getBookById} from '../data/books';
import {UI_STRINGS} from '../data/i18n';
import {
  READING_PLANS,
  YEARLY_MONTH_NAMES_EN,
  YEARLY_MONTH_NAMES_YO,
} from '../data/readingPlans';
import type {PlanCadence, UILanguage} from '../types';

interface PlansViewProps {
  uiLanguage: UILanguage;
  completedMap: Record<string, number[]>;
  streakDays: number;
  onToggleDay: (planId: string, day: number) => void;
  onOpenReading: (bookId: string, chapter: number) => void;
}

export function PlansView({
  uiLanguage,
  completedMap,
  streakDays,
  onToggleDay,
  onOpenReading,
}: PlansViewProps) {
  const t = UI_STRINGS[uiLanguage];
  const [cadence, setCadence] = useState<PlanCadence>('daily');
  const [selectedPlanIds, setSelectedPlanIds] = useState<Record<PlanCadence, string>>({
    daily: 'foundations-7',
    monthly: 'monthly-psalms-proverbs',
    yearly: 'yearly-whole-bible',
  });
  const [activeMonth, setActiveMonth] = useState<number>(() => new Date().getMonth() + 1);

  const plansInCadence = useMemo(
    () => READING_PLANS.filter((p) => p.cadence === cadence),
    [cadence]
  );

  const activePlan =
    plansInCadence.find((p) => p.id === selectedPlanIds[cadence]) || plansInCadence[0];

  const doneDays = completedMap[activePlan.id] || [];
  const pct = Math.round((doneDays.length / activePlan.durationDays) * 100);

  const visibleDays = useMemo(() => {
    if (activePlan.cadence !== 'yearly') return activePlan.days;
    return activePlan.days.filter((d) => d.month === activeMonth);
  }, [activePlan, activeMonth]);

  const monthNames = uiLanguage === 'yo' ? YEARLY_MONTH_NAMES_YO : YEARLY_MONTH_NAMES_EN;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 pb-32 sm:px-6 md:px-8 lg:py-10">
      {/* Header & Streak */}
      <div className="flex flex-col justify-between gap-4 border-b border-hairline pb-5 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-scripture-serif text-2xl font-semibold tracking-tight text-ink sm:text-3xl lg:text-4xl">
            {t.readingPlansTitle}
          </h1>
          <p className="mt-1.5 max-w-xl text-sm text-ink-muted">{t.readingPlansSubtitle}</p>
        </div>
        <div className="flex items-center gap-2 text-sm text-ink tabular-nums shrink-0">
          <Flame className="h-4 w-4 text-ochre" />
          <span className="font-semibold">{streakDays}</span>
          <span className="text-ink-muted">{t.streak}</span>
        </div>
      </div>

      {/* Daily / Monthly / Yearly Segmented Tabs */}
      <div className="flex w-full max-w-md rounded-2xl bg-surface-subtle p-1">
        {(
          [
            {id: 'daily', labelEn: 'Daily', labelYo: 'Ojoojúmọ́'},
            {id: 'monthly', labelEn: 'Monthly', labelYo: 'Oṣooṣù'},
            {id: 'yearly', labelEn: 'Yearly', labelYo: 'Ọdọọdún'},
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setCadence(tab.id)}
            className={`min-h-[42px] flex-1 rounded-xl px-3 text-sm font-medium transition-colors whitespace-nowrap ${
              cadence === tab.id
                ? 'bg-surface text-ink shadow-xs'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            {uiLanguage === 'yo' ? tab.labelYo : tab.labelEn}
          </button>
        ))}
      </div>

      {/* Plan selector grid (responsive for Android phones & tablets) */}
      {plansInCadence.length > 1 && (
        <div
          className={`grid grid-cols-1 gap-4 ${
            plansInCadence.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3'
          }`}
        >
          {plansInCadence.map((plan) => {
            const completed = (completedMap[plan.id] || []).length;
            const isSelected = plan.id === activePlan.id;
            return (
              <button
                key={plan.id}
                type="button"
                onClick={() =>
                  setSelectedPlanIds((prev) => ({...prev, [cadence]: plan.id}))
                }
                className={`flex flex-col items-start rounded-2xl border p-5 text-left transition-all ${
                  isSelected
                    ? 'border-accent bg-surface shadow-xs'
                    : 'border-hairline bg-surface/60 hover:bg-surface'
                }`}
              >
                <span className="text-xs text-ink-muted tabular-nums">
                  {plan.durationDays} {t.day}s · {completed}/{plan.durationDays}{' '}
                  {t.completed.toLowerCase()}
                </span>
                <h2 className="mt-2 font-scripture-serif text-xl font-semibold text-ink">
                  {uiLanguage === 'yo' ? plan.titleYo : plan.titleEn}
                </h2>
                <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-ink-muted">
                  {uiLanguage === 'yo' ? plan.descriptionYo : plan.descriptionEn}
                </p>
                <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-surface-subtle">
                  <div
                    className="h-full rounded-full bg-accent transition-[width] duration-200"
                    style={{width: `${(completed / plan.durationDays) * 100}%`}}
                  />
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Yearly Month Filter Scroller */}
      {activePlan.cadence === 'yearly' && (
        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {monthNames.map((label, idx) => {
            const mNum = idx + 1;
            const daysInMonth = activePlan.days.filter((d) => d.month === mNum);
            const doneInMonth = daysInMonth.filter((d) => doneDays.includes(d.day)).length;
            const isActive = activeMonth === mNum;
            return (
              <button
                key={mNum}
                type="button"
                onClick={() => setActiveMonth(mNum)}
                className={`shrink-0 rounded-xl border px-3.5 py-2 text-left transition-colors whitespace-nowrap min-h-[44px] ${
                  isActive
                    ? 'border-accent bg-accent text-accent-contrast'
                    : 'border-hairline bg-surface text-ink hover:border-accent'
                }`}
              >
                <div className="text-xs font-semibold">{label.split(' · ')[0]}</div>
                <div
                  className={`text-[11px] tabular-nums ${
                    isActive ? 'text-accent-contrast/80' : 'text-ink-muted'
                  }`}
                >
                  {doneInMonth}/{daysInMonth.length}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Active Plan Split */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left editorial summary */}
        <div className="flex flex-col justify-between overflow-hidden rounded-2xl border border-hairline bg-surface lg:sticky lg:top-[82px] lg:col-span-4">
          <div className="relative h-48 w-full overflow-hidden bg-surface-subtle sm:h-56 lg:h-60">
            {activePlan.cover ? (
              <img
                src={activePlan.cover}
                alt={activePlan.titleEn}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#202F4C] to-[#4A5E7A] text-white/90">
                <BookOpen className="h-10 w-10" />
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
            <div className="absolute bottom-4 left-4 right-4 text-white">
              <p className="text-xs text-white/80 tabular-nums">
                {pct}% {t.completed}
              </p>
              <h3 className="mt-0.5 font-scripture-serif text-xl font-semibold">
                {uiLanguage === 'yo' ? activePlan.titleYo : activePlan.titleEn}
              </h3>
            </div>
          </div>

          <div className="p-5">
            <p className="text-sm leading-relaxed text-ink-muted">
              {uiLanguage === 'yo' ? activePlan.descriptionYo : activePlan.descriptionEn}
            </p>
            <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
              <div
                className="h-full rounded-full bg-accent transition-[width] duration-200"
                style={{width: `${pct}%`}}
              />
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-hairline pt-4 text-xs text-ink-muted tabular-nums">
              <span>
                {doneDays.length} / {activePlan.durationDays} {t.day}s
              </span>
              <span className="capitalize">{activePlan.cadence}</span>
            </div>
          </div>
        </div>

        {/* Right day-by-day checklist */}
        <div className="divide-y divide-hairline overflow-hidden rounded-2xl border border-hairline bg-surface lg:col-span-8">
          {visibleDays.map((dayItem) => {
            const isDone = doneDays.includes(dayItem.day);
            const firstReading = dayItem.readings[0];
            const book = getBookById(firstReading.bookId);
            const bookLabel = book
              ? uiLanguage === 'yo'
                ? `${book.yoName} ${firstReading.chapter}`
                : `${book.name} ${firstReading.chapter}`
              : `${firstReading.bookId} ${firstReading.chapter}`;

            return (
              <div
                key={dayItem.day}
                className="flex flex-col gap-3 p-4 transition-colors hover:bg-canvas/60 sm:flex-row sm:items-center sm:justify-between sm:p-5"
              >
                <div className="flex min-w-0 items-start gap-3.5">
                  <button
                    type="button"
                    onClick={() => onToggleDay(activePlan.id, dayItem.day)}
                    aria-label={isDone ? t.completed : t.markComplete}
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors ${
                      isDone
                        ? 'border-accent bg-accent text-accent-contrast'
                        : 'border-hairline bg-canvas text-transparent hover:border-accent'
                    }`}
                  >
                    <Check className="h-4 w-4" />
                  </button>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ink-muted tabular-nums">
                      <span>
                        {t.day} {dayItem.day}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {dayItem.readings.length > 1
                          ? `${dayItem.readings.length} chapters`
                          : bookLabel}
                      </span>
                    </div>
                    <h4
                      className={`mt-0.5 text-base font-semibold ${
                        isDone ? 'text-ink-muted line-through' : 'text-ink'
                      }`}
                    >
                      {uiLanguage === 'yo' ? dayItem.titleYo : dayItem.titleEn}
                    </h4>
                    <p className="mt-1 font-scripture-serif text-sm italic text-ink-muted">
                      “{uiLanguage === 'yo' ? dayItem.memoryVerseYo : dayItem.memoryVerseEn}”
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenReading(firstReading.bookId, firstReading.chapter)}
                  className="ml-11 inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1 rounded-xl border border-hairline bg-canvas px-4 py-2 text-xs font-medium text-ink transition-colors hover:border-accent hover:text-accent sm:ml-0 whitespace-nowrap"
                >
                  {t.readChapter}
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
