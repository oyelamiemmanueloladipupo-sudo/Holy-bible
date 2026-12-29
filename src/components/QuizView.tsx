import {
  Award,
  BookOpen,
  Check,
  ChevronRight,
  Clock,
  Flame,
  Heart,
  RotateCcw,
  Trophy,
  X,
} from 'lucide-react';
import {useEffect, useMemo, useRef, useState} from 'react';
import {
  buildChallengeQuestions,
  DEFAULT_QUIZ_STATS,
  QUIZ_CHALLENGES,
  type QuizChallenge,
  type QuizChallengeId,
  type QuizQuestion,
  type QuizStats,
} from '../data/quizData';
import type {LanguageMode, UILanguage} from '../types';

interface QuizViewProps {
  uiLanguage: UILanguage;
  languageMode: LanguageMode;
  onOpenReading: (bookId: string, chapter: number) => void;
}

interface AnswerRecord {
  question: QuizQuestion;
  chosenIndex: number;
  correct: boolean;
}

const STATS_KEY = 'bibeli_quiz_stats_v1';

function loadStats(): QuizStats {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    return raw ? {...DEFAULT_QUIZ_STATS, ...(JSON.parse(raw) as Partial<QuizStats>)} : DEFAULT_QUIZ_STATS;
  } catch {
    return DEFAULT_QUIZ_STATS;
  }
}

export function QuizView({uiLanguage, languageMode, onOpenReading}: QuizViewProps) {
  const isYo = uiLanguage === 'yo';
  const showYoText = languageMode === 'yo' || isYo;

  const [stats, setStats] = useState<QuizStats>(loadStats);
  const [activeChallenge, setActiveChallenge] = useState<QuizChallenge | null>(null);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [streak, setStreak] = useState(0);
  const [runBestStreak, setRunBestStreak] = useState(0);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [records, setRecords] = useState<AnswerRecord[]>([]);
  const [phase, setPhase] = useState<'hub' | 'playing' | 'results'>('hub');
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STATS_KEY, JSON.stringify(stats));
    } catch {}
  }, [stats]);

  const latestRef = useRef({score, records, runBestStreak});
  latestRef.current = {score, records, runBestStreak};

  // Countdown timer for timed sprint challenge
  const hasTimer = activeChallenge?.timeLimitSeconds !== undefined;
  useEffect(() => {
    if (phase !== 'playing' || !hasTimer) return;
    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => (prev !== null ? Math.max(0, prev - 1) : null));
    }, 1000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [phase, hasTimer]);

  useEffect(() => {
    if (phase === 'playing' && hasTimer && timeLeft === 0) {
      finishRun(
        latestRef.current.score,
        latestRef.current.records,
        latestRef.current.runBestStreak
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, hasTimer, timeLeft]);

  const startChallenge = (challenge: QuizChallenge) => {
    if (timerRef.current) clearInterval(timerRef.current);
    const built = buildChallengeQuestions(challenge.id);
    setActiveChallenge(challenge);
    setQuestions(built);
    setQIndex(0);
    setSelectedIndex(null);
    setStreak(0);
    setRunBestStreak(0);
    setScore(0);
    setRecords([]);
    setLives(challenge.lives ?? null);
    setTimeLeft(challenge.timeLimitSeconds ?? null);
    setPhase('playing');
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const finishRun = (finalScore: number, finalRecords: AnswerRecord[], finalBestStreak: number) => {
    if (timerRef.current) clearInterval(timerRef.current);
    setPhase('results');

    if (!activeChallenge) return;
    const correctCount = finalRecords.filter((r) => r.correct).length;
    const xpGain = correctCount * 15 + finalBestStreak * 5;

    setStats((prev) => {
      const prevBest = prev.bestByChallenge[activeChallenge.id] ?? 0;
      return {
        totalAnswered: prev.totalAnswered + finalRecords.length,
        totalCorrect: prev.totalCorrect + correctCount,
        bestStreak: Math.max(prev.bestStreak, finalBestStreak),
        quizzesCompleted: prev.quizzesCompleted + 1,
        totalXp: prev.totalXp + xpGain,
        bestByChallenge: {
          ...prev.bestByChallenge,
          [activeChallenge.id]: Math.max(prevBest, finalScore),
        },
      };
    });
  };

  const currentQuestion = questions[qIndex];

  const handleChoose = (idx: number) => {
    if (!currentQuestion || selectedIndex !== null) return;
    setSelectedIndex(idx);

    const isCorrect = idx === currentQuestion.correctIndex;
    const nextStreak = isCorrect ? streak + 1 : 0;
    const nextBestStreak = Math.max(runBestStreak, nextStreak);
    const bonus = isCorrect && nextStreak >= 3 ? 5 : 0;
    const nextScore = isCorrect ? score + 10 + bonus : score;
    const nextLives =
      lives !== null ? (isCorrect ? lives : Math.max(0, lives - 1)) : null;

    const nextRecords = [...records, {question: currentQuestion, chosenIndex: idx, correct: isCorrect}];
    setStreak(nextStreak);
    setRunBestStreak(nextBestStreak);
    setScore(nextScore);
    setLives(nextLives);
    setRecords(nextRecords);

    // For timed sprint, auto-advance swiftly after brief feedback flash
    if (activeChallenge?.timeLimitSeconds) {
      setTimeout(() => {
        if (qIndex + 1 >= questions.length) {
          finishRun(nextScore, nextRecords, nextBestStreak);
        } else {
          setQIndex((prev) => prev + 1);
          setSelectedIndex(null);
        }
      }, 650);
    } else if (nextLives === 0) {
      setTimeout(() => finishRun(nextScore, nextRecords, nextBestStreak), 900);
    }
  };

  const handleNext = () => {
    if (lives === 0 || qIndex + 1 >= questions.length) {
      finishRun(score, records, runBestStreak);
    } else {
      setQIndex((prev) => prev + 1);
      setSelectedIndex(null);
    }
  };

  const accuracyPct = useMemo(
    () =>
      stats.totalAnswered > 0
        ? Math.round((stats.totalCorrect / stats.totalAnswered) * 100)
        : 0,
    [stats]
  );

  const badges = useMemo(
    () => [
      {
        id: 'first',
        labelEn: 'First Quiz',
        labelYo: 'Ìdánwò Àkọ́kọ́',
        unlocked: stats.quizzesCompleted >= 1,
      },
      {
        id: 'streak5',
        labelEn: '5-Streak',
        labelYo: 'Ìtẹ̀síwájú 5',
        unlocked: stats.bestStreak >= 5,
      },
      {
        id: 'scholar',
        labelEn: 'Hard Scholar',
        labelYo: 'Ọ̀mọ̀wé',
        unlocked: (stats.bestByChallenge.hard ?? 0) >= 80,
      },
      {
        id: 'sprint',
        labelEn: 'Speed Reader',
        labelYo: 'Ìyára Ọ̀rọ̀',
        unlocked: (stats.bestByChallenge.timed ?? 0) >= 80,
      },
      {
        id: 'devoted',
        labelEn: '50 Answered',
        labelYo: 'Ìbéèrè 50',
        unlocked: stats.totalAnswered >= 50,
      },
    ],
    [stats]
  );

  const typeLabel = (type: QuizQuestion['type']) => {
    if (type === 'fill') return isYo ? 'Parí Ẹsẹ' : 'Fill in the Blank';
    if (type === 'tf') return isYo ? 'Òótọ́ tàbí Irọ́' : 'True or False';
    if (type === 'quote') return isYo ? 'Ta Ni Ó Sọ ọ́?' : 'Who Said It?';
    if (type === 'ref') return isYo ? 'Ìtọ́kasí Ẹsẹ' : 'Verse Reference';
    return isYo ? 'Àṣàyàn' : 'Multiple Choice';
  };

  // --- HUB VIEW ---
  if (phase === 'hub') {
    return (
      <div className="mx-auto w-full max-w-6xl space-y-8 px-4 py-6 pb-32 sm:px-6 md:px-8 lg:py-10">
        <div className="flex flex-col justify-between gap-4 border-b border-hairline pb-5 sm:flex-row sm:items-end">
          <div>
            <h1 className="font-scripture-serif text-2xl font-semibold tracking-tight text-ink sm:text-3xl lg:text-4xl">
              {isYo ? 'Ìdánwò Bíbélì' : 'Bible Quiz & Challenges'}
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-ink-muted">
              {isYo
                ? 'Ṣàwárí ìmọ̀ rẹ pẹ̀lú onírúurú ìbéèrè Gẹ̀ẹ́sì àti Yorùbá láìsí íńtánẹ́ẹ̀tì.'
                : 'Test your Scripture knowledge offline with multiple choice, true/false, fill-in-the-blank, quotes, and verse references.'}
            </p>
          </div>
          <div className="flex items-center gap-2 text-sm text-ink tabular-nums shrink-0">
            <Trophy className="h-4 w-4 text-ochre" />
            <span className="font-semibold">{stats.totalXp}</span>
            <span className="text-ink-muted">XP</span>
          </div>
        </div>

        {/* Summary Stats Row */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          {[
            {label: isYo ? 'Ìdánwò' : 'Quizzes', value: stats.quizzesCompleted},
            {label: isYo ? 'Ìpéye' : 'Accuracy', value: `${accuracyPct}%`},
            {label: isYo ? 'Ìtẹ̀síwájú' : 'Best Streak', value: stats.bestStreak},
            {label: isYo ? 'Ìdáhùn' : 'Answered', value: stats.totalAnswered},
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-2xl border border-hairline bg-surface p-4 sm:p-5"
            >
              <p className="text-xs text-ink-muted">{item.label}</p>
              <p className="mt-1 text-2xl font-semibold text-ink tabular-nums">{item.value}</p>
            </div>
          ))}
        </div>

        {/* Challenge Grid */}
        <section className="space-y-4">
          <h2 className="text-base font-semibold text-ink">
            {isYo ? 'Yan Ìpenija Kan' : 'Choose a Challenge'}
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {QUIZ_CHALLENGES.map((ch) => {
              const best = stats.bestByChallenge[ch.id as QuizChallengeId];
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => startChallenge(ch)}
                  className="flex flex-col justify-between rounded-2xl border border-hairline bg-surface p-5 text-left transition-all hover:border-accent"
                >
                  <div>
                    <p className="text-xs text-ink-muted tabular-nums">
                      {isYo ? ch.metaYo : ch.metaEn}
                      {best !== undefined ? ` · Best ${best} pts` : ''}
                    </p>
                    <h3 className="mt-2 font-scripture-serif text-xl font-semibold text-ink">
                      {isYo ? ch.titleYo : ch.titleEn}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                      {isYo ? ch.subtitleYo : ch.subtitleEn}
                    </p>
                  </div>
                  <div className="mt-5 flex items-center justify-between border-t border-hairline pt-3 text-xs font-semibold text-accent">
                    <span>{isYo ? 'Bẹ̀rẹ̀' : 'Start challenge'}</span>
                    <ChevronRight className="h-4 w-4" />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Earned Milestones */}
        <section className="space-y-3 border-t border-hairline pt-6">
          <h2 className="text-base font-semibold text-ink">
            {isYo ? 'Àwọn Àmì Ìṣẹ́gun' : 'Milestones'}
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {badges.map((b) => (
              <div
                key={b.id}
                className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-3 text-xs ${
                  b.unlocked
                    ? 'border-accent/40 bg-ochre-soft text-ink font-medium'
                    : 'border-hairline bg-surface/50 text-ink-muted opacity-65'
                }`}
              >
                <Award className={`h-4 w-4 shrink-0 ${b.unlocked ? 'text-ochre' : ''}`} />
                <span className="truncate">{isYo ? b.labelYo : b.labelEn}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    );
  }

  // --- ACTIVE GAMEPLAY VIEW ---
  if (phase === 'playing' && currentQuestion && activeChallenge) {
    const options = showYoText ? currentQuestion.optionsYo : currentQuestion.optionsEn;
    const prompt = showYoText ? currentQuestion.promptYo : currentQuestion.promptEn;
    const explanation = showYoText
      ? currentQuestion.explanationYo
      : currentQuestion.explanationEn;
    const progressPct = activeChallenge.timeLimitSeconds
      ? (timeLeft !== null ? (timeLeft / activeChallenge.timeLimitSeconds) * 100 : 0)
      : ((qIndex + (selectedIndex !== null ? 1 : 0)) / questions.length) * 100;

    return (
      <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-6 pb-32 sm:px-6 lg:py-10">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              if (timerRef.current) clearInterval(timerRef.current);
              setPhase('hub');
            }}
            className="text-xs font-medium text-ink-muted hover:text-ink"
          >
            ← {isYo ? 'Dáwọ́ dúró' : 'Exit quiz'}
          </button>

          <div className="flex items-center gap-4 text-xs font-medium text-ink tabular-nums">
            {lives !== null && (
              <span className="flex items-center gap-1 text-red-600 dark:text-red-400">
                <Heart className="h-3.5 w-3.5 fill-current" />
                {lives}
              </span>
            )}
            {timeLeft !== null && (
              <span className="flex items-center gap-1 text-accent">
                <Clock className="h-3.5 w-3.5" />
                {timeLeft}s
              </span>
            )}
            <span className="flex items-center gap-1 text-ochre">
              <Flame className="h-3.5 w-3.5" />
              {streak}
            </span>
            <span>{score} pts</span>
          </div>
        </div>

        {/* Progress bar */}
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-subtle">
          <div
            className="h-full rounded-full bg-accent transition-[width] duration-200"
            style={{width: `${Math.max(2, Math.min(100, progressPct))}%`}}
          />
        </div>

        {/* Question Card */}
        <div className="rounded-3xl border border-hairline bg-surface p-6 sm:p-8">
          <div className="flex items-center justify-between gap-2 text-xs text-ink-muted">
            <span>
              {typeLabel(currentQuestion.type)} · {currentQuestion.category}
            </span>
            <span className="tabular-nums capitalize">
              {qIndex + 1}/{questions.length} · {currentQuestion.difficulty}
            </span>
          </div>

          <h2 className="mt-4 font-scripture-serif text-xl font-semibold leading-snug text-ink sm:text-2xl">
            {prompt}
          </h2>
          {languageMode === 'parallel' && !isYo && (
            <p className="mt-2 font-scripture-serif text-sm italic text-ink-muted">
              {currentQuestion.promptYo}
            </p>
          )}

          {/* Answer Options */}
          <div
            className={`mt-6 grid gap-3 ${
              currentQuestion.type === 'tf' ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-2'
            }`}
          >
            {options.map((opt, idx) => {
              const isPicked = selectedIndex === idx;
              const isCorrect = idx === currentQuestion.correctIndex;
              let btnStyle =
                'border-hairline bg-canvas text-ink hover:border-accent hover:bg-surface-subtle';

              if (selectedIndex !== null) {
                if (isCorrect) {
                  btnStyle =
                    'border-emerald-600 bg-emerald-50 text-emerald-950 dark:border-emerald-500 dark:bg-emerald-950/50 dark:text-emerald-100';
                } else if (isPicked && !isCorrect) {
                  btnStyle =
                    'border-rose-600 bg-rose-50 text-rose-950 dark:border-rose-500 dark:bg-rose-950/50 dark:text-rose-100';
                } else {
                  btnStyle = 'border-hairline bg-canvas/50 text-ink-muted opacity-65';
                }
              }

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={selectedIndex !== null}
                  onClick={() => handleChoose(idx)}
                  className={`flex min-h-[54px] items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-left text-sm font-medium transition-colors ${btnStyle}`}
                >
                  <span>{opt}</span>
                  {selectedIndex !== null && isCorrect && (
                    <Check className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  )}
                  {selectedIndex !== null && isPicked && !isCorrect && (
                    <X className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Feedback + Scripture link */}
          {selectedIndex !== null && !activeChallenge.timeLimitSeconds && (
            <div className="mt-6 space-y-4 border-t border-hairline pt-5">
              <div>
                <p className="text-sm font-semibold text-ink">
                  {selectedIndex === currentQuestion.correctIndex
                    ? isYo
                      ? 'Dára púpọ̀! Ìdáhùn tọ́.'
                      : 'Correct!'
                    : isYo
                      ? 'Ó ṣeun! Ìdáhùn tọ́ ni èyí tí a fà sí.'
                      : `Not quite — the correct answer is "${options[currentQuestion.correctIndex]}".`}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-ink-muted">{explanation}</p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() =>
                    onOpenReading(currentQuestion.refBookId, currentQuestion.refChapter)
                  }
                  className="inline-flex min-h-[42px] items-center gap-1.5 text-xs font-semibold text-accent hover:underline"
                >
                  <BookOpen className="h-4 w-4" />
                  {isYo ? 'Ka' : 'Read'} {currentQuestion.refLabel}
                </button>

                <button
                  type="button"
                  onClick={handleNext}
                  className="min-h-[44px] rounded-xl bg-accent px-6 text-sm font-medium text-accent-contrast transition-opacity hover:opacity-90"
                >
                  {qIndex + 1 >= questions.length || lives === 0
                    ? isYo
                      ? 'Wo Èsì'
                      : 'See Results'
                    : isYo
                      ? 'Ìbéèrè Tókàn'
                      : 'Next Question'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // --- RESULTS & REVIEW VIEW ---
  const correctCount = records.filter((r) => r.correct).length;
  const runAccuracy = records.length > 0 ? Math.round((correctCount / records.length) * 100) : 0;

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-6 pb-32 sm:px-6 lg:py-10">
      <div className="rounded-3xl border border-hairline bg-surface p-6 text-center sm:p-8">
        <Trophy className="mx-auto h-10 w-10 text-ochre" />
        <p className="mt-3 text-xs text-ink-muted">
          {activeChallenge ? (isYo ? activeChallenge.titleYo : activeChallenge.titleEn) : ''}
        </p>
        <h2 className="mt-1 font-scripture-serif text-3xl font-semibold text-ink tabular-nums">
          {score} pts
        </h2>
        <p className="mt-2 text-sm text-ink-muted tabular-nums">
          {correctCount}/{records.length} {isYo ? 'tọ́' : 'correct'} · {runAccuracy}% ·{' '}
          {isYo ? 'Ìtẹ̀síwájú' : 'Best streak'} {runBestStreak}
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {activeChallenge && (
            <button
              type="button"
              onClick={() => startChallenge(activeChallenge)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-accent px-5 text-sm font-medium text-accent-contrast"
            >
              <RotateCcw className="h-4 w-4" />
              {isYo ? 'Tún Gbìyànjú' : 'Play Again'}
            </button>
          )}
          <button
            type="button"
            onClick={() => setPhase('hub')}
            className="min-h-[44px] rounded-xl border border-hairline bg-canvas px-5 text-sm font-medium text-ink hover:border-accent"
          >
            {isYo ? 'Gbogbo Ìpenija' : 'All Challenges'}
          </button>
        </div>
      </div>

      {/* Answer Review */}
      <div className="divide-y divide-hairline overflow-hidden rounded-2xl border border-hairline bg-surface">
        <div className="px-5 py-4">
          <h3 className="text-sm font-semibold text-ink">
            {isYo ? 'Àyẹ̀wò Ìdáhùn' : 'Answer Review'}
          </h3>
        </div>
        {records.map((rec, i) => {
          const opts = showYoText ? rec.question.optionsYo : rec.question.optionsEn;
          return (
            <div key={i} className="space-y-1.5 p-5">
              <div className="flex items-start justify-between gap-3">
                <p className="font-scripture-serif text-sm font-medium text-ink">
                  {showYoText ? rec.question.promptYo : rec.question.promptEn}
                </p>
                {rec.correct ? (
                  <Check className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <X className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                )}
              </div>
              <p className="text-xs text-ink-muted">
                {rec.correct
                  ? `${isYo ? 'Ìdáhùn' : 'Answer'}: ${opts[rec.question.correctIndex]}`
                  : `${isYo ? 'Ìdáhùn rẹ' : 'Yours'}: ${opts[rec.chosenIndex]} · ${
                      isYo ? 'Tọ́' : 'Correct'
                    }: ${opts[rec.question.correctIndex]}`}
              </p>
              <button
                type="button"
                onClick={() => onOpenReading(rec.question.refBookId, rec.question.refChapter)}
                className="text-xs font-medium text-accent hover:underline"
              >
                {isYo ? 'Ka' : 'Read'} {rec.question.refLabel} →
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
