import {ArrowRight, Search, X} from 'lucide-react';
import {useEffect, useMemo, useState} from 'react';
import {getBookById} from '../data/books';
import {UI_STRINGS} from '../data/i18n';
import {parseReferenceJump, searchAllAvailableScripture} from '../services/bibleService';
import type {LanguageMode, SearchResult, UILanguage} from '../types';

interface SearchViewProps {
  uiLanguage: UILanguage;
  languageMode: LanguageMode;
  onJumpToVerse: (bookId: string, chapter: number, verse?: number) => void;
}

const SUGGESTIONS_EN = ['shepherd', 'peace', 'love', 'strength', 'light', 'John 3:16'];
const SUGGESTIONS_YO = ['àlàáfíà', 'ìfẹ́', 'olùṣọ́', 'agbára', 'ìmọ́lẹ̀', 'Jòhánù 3:16'];

export function SearchView({uiLanguage, languageMode, onJumpToVerse}: SearchViewProps) {
  const t = UI_STRINGS[uiLanguage];
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'ALL' | 'OT' | 'NT'>('ALL');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const refJump = useMemo(() => parseReferenceJump(query), [query]);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      return;
    }
    let cancelled = false;
    setIsSearching(true);
    const timer = setTimeout(async () => {
      const found = await searchAllAvailableScripture(trimmed, filter);
      if (!cancelled) {
        setResults(found);
        setIsSearching(false);
      }
    }, 120);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, filter]);

  const refBook = refJump ? getBookById(refJump.bookId) : undefined;
  const suggestions = uiLanguage === 'yo' ? SUGGESTIONS_YO : SUGGESTIONS_EN;

  const renderHighlighted = (text: string, q: string) => {
    const trimmed = q.trim();
    if (!trimmed || trimmed.length < 2) return text;
    try {
      const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const parts = text.split(new RegExp(`(${escaped})`, 'gi'));
      return parts.map((part, i) =>
        part.toLowerCase() === trimmed.toLowerCase() ? (
          <mark
            key={i}
            className="rounded bg-ochre-soft px-0.5 text-ink font-medium"
          >
            {part}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        )
      );
    } catch {
      return text;
    }
  };

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 pb-32 sm:px-6 md:px-8 lg:py-10">
      <div className="border-b border-hairline pb-5">
        <h1 className="font-scripture-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          {t.navSearch}
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          {uiLanguage === 'yo'
            ? 'Wá ọ̀rọ̀ ní Gẹ̀ẹ́sì àti Yorùbá láìsí íńtánẹ́ẹ̀tì.'
            : 'Instant offline search across English KJV and Yorùbá Scripture.'}
        </p>
      </div>

      {/* Search bar + Testament filter */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-muted" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            autoFocus
            className="w-full min-h-[52px] rounded-2xl border border-hairline bg-surface pl-12 pr-12 text-base text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-ink-muted hover:bg-surface-subtle hover:text-ink"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex rounded-xl bg-surface-subtle p-1">
            {(
              [
                {id: 'ALL', label: t.allTestaments},
                {id: 'OT', label: t.oldTestament},
                {id: 'NT', label: t.newTestament},
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  filter === tab.id ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {query.trim().length >= 2 && !isSearching && (
            <span className="text-xs text-ink-muted tabular-nums">
              {results.length} {t.resultsFound}
            </span>
          )}
        </div>
      </div>

      {/* Direct Reference Jump */}
      {refJump && refBook && (
        <button
          type="button"
          onClick={() => onJumpToVerse(refJump.bookId, refJump.chapter, refJump.verse)}
          className="flex w-full items-center justify-between rounded-2xl border border-accent/40 bg-ochre-soft px-5 py-4 text-left transition-colors hover:border-accent"
        >
          <div>
            <p className="text-xs text-ink-muted">
              {uiLanguage === 'yo' ? 'Lọ tààrà sí ìtọ́kasí' : 'Jump directly to passage'}
            </p>
            <p className="mt-0.5 font-scripture-serif text-lg font-semibold text-ink">
              {uiLanguage === 'yo' ? refBook.yoName : refBook.name} {refJump.chapter}
              {refJump.verse ? `:${refJump.verse}` : ''}
            </p>
          </div>
          <ArrowRight className="h-5 w-5 text-accent" />
        </button>
      )}

      {/* Empty state / Quick suggestions */}
      {query.trim().length < 2 ? (
        <div className="space-y-4 pt-4">
          <p className="text-sm text-ink-muted">{t.searchEmpty}</p>
          <div className="flex flex-wrap gap-2">
            {suggestions.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setQuery(s)}
                className="min-h-[38px] rounded-xl border border-hairline bg-surface px-3.5 py-1.5 text-sm text-ink transition-colors hover:border-accent hover:text-accent"
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      ) : results.length === 0 && !isSearching && !refJump ? (
        <div className="rounded-2xl border border-hairline bg-surface p-8 text-center">
          <p className="text-sm text-ink-muted">{t.searchNoResults}</p>
        </div>
      ) : (
        <div className="divide-y divide-hairline overflow-hidden rounded-2xl border border-hairline bg-surface">
          {results.map((r) => (
            <button
              key={`${r.bookId}:${r.chapter}:${r.verse}`}
              type="button"
              onClick={() => onJumpToVerse(r.bookId, r.chapter, r.verse)}
              className="block w-full p-5 text-left transition-colors hover:bg-canvas"
            >
              <div className="flex items-center justify-between gap-2 text-xs text-ink-muted">
                <span className="font-semibold text-accent">
                  {uiLanguage === 'yo' ? r.yoBookName : r.bookName} {r.chapter}:{r.verse}
                </span>
                <span>
                  {r.matchLang === 'both' ? 'EN · YO' : r.matchLang === 'yo' ? 'Yorùbá' : 'KJV'}
                </span>
              </div>
              {(languageMode === 'en' || languageMode === 'parallel' || r.matchLang === 'en') && (
                <p className="mt-1.5 font-scripture-serif text-base leading-relaxed text-ink">
                  {renderHighlighted(r.en, query)}
                </p>
              )}
              {(languageMode === 'yo' || languageMode === 'parallel' || r.matchLang === 'yo') &&
                r.yo && (
                  <p className="mt-1 font-scripture-serif text-sm italic leading-relaxed text-ink-muted">
                    {renderHighlighted(r.yo, query)}
                  </p>
                )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
