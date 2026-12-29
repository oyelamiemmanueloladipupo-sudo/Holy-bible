import {Search, X} from 'lucide-react';
import {useMemo, useState} from 'react';
import {BIBLE_BOOKS} from '../data/books';
import {BUNDLED_CHAPTERS} from '../data/bundledChapters';
import {UI_STRINGS} from '../data/i18n';
import type {BibleBook, UILanguage} from '../types';

interface BookPickerModalProps {
  open: boolean;
  onClose: () => void;
  currentBookId: string;
  currentChapter: number;
  uiLanguage: UILanguage;
  cachedKeys: Set<string>;
  onSelect: (bookId: string, chapter: number) => void;
}

export function BookPickerModal({
  open,
  onClose,
  currentBookId,
  currentChapter,
  uiLanguage,
  cachedKeys,
  onSelect,
}: BookPickerModalProps) {
  const t = UI_STRINGS[uiLanguage];
  const [testament, setTestament] = useState<'OT' | 'NT'>(
    BIBLE_BOOKS.find((b) => b.id === currentBookId)?.testament || 'NT'
  );
  const [selectedBook, setSelectedBook] = useState<BibleBook | null>(
    BIBLE_BOOKS.find((b) => b.id === currentBookId) || null
  );
  const [query, setQuery] = useState('');

  const bundledKeys = useMemo(
    () => new Set(BUNDLED_CHAPTERS.map((c) => `${c.bookId}:${c.chapter}`)),
    []
  );

  const filteredBooks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return BIBLE_BOOKS.filter((b) => {
      if (!q && b.testament !== testament) return false;
      if (!q) return true;
      return b.name.toLowerCase().includes(q) || b.yoName.toLowerCase().includes(q);
    });
  }, [testament, query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[86vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-hairline bg-surface shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag handle for mobile */}
        <div className="mx-auto mt-3 h-1.5 w-10 rounded-full bg-[#D7D1C5] dark:bg-[#323846] sm:hidden" />

        <div className="flex items-center justify-between gap-4 border-b border-hairline px-5 py-4">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-semibold text-ink">
              {selectedBook
                ? uiLanguage === 'yo'
                  ? selectedBook.yoName
                  : selectedBook.name
                : t.books}
            </h2>
            <p className="text-xs text-ink-muted">
              {selectedBook
                ? `${selectedBook.chapters} ${t.chapters.toLowerCase()} · ${
                    uiLanguage === 'yo' ? selectedBook.yoCategory : selectedBook.category
                  }`
                : '66 Books · KJV & Yorùbá Bíbélì Mímọ́'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Testament switch + filter search */}
        <div className="flex flex-col gap-3 border-b border-hairline px-5 py-3 sm:flex-row sm:items-center">
          <div className="grid grid-cols-2 rounded-lg bg-surface-subtle p-1 sm:w-64 shrink-0">
            <button
              type="button"
              onClick={() => {
                setTestament('OT');
                setSelectedBook(null);
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                testament === 'OT'
                  ? 'bg-surface text-ink shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              {t.oldTestament}
            </button>
            <button
              type="button"
              onClick={() => {
                setTestament('NT');
                setSelectedBook(null);
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                testament === 'NT'
                  ? 'bg-surface text-ink shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              {t.newTestament}
            </button>
          </div>

          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setSelectedBook(null);
              }}
              placeholder={uiLanguage === 'yo' ? 'Wá ìwé Bíbélì…' : 'Filter books…'}
              className="w-full rounded-lg border border-hairline bg-canvas py-2 pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {!selectedBook ? (
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {filteredBooks.map((book) => {
                const isCurrent = book.id === currentBookId;
                return (
                  <button
                    key={book.id}
                    type="button"
                    onClick={() => setSelectedBook(book)}
                    className={`flex min-h-[48px] items-center justify-between rounded-xl px-3.5 py-2.5 text-left transition-colors ${
                      isCurrent
                        ? 'bg-ochre-soft text-ink font-semibold'
                        : 'hover:bg-surface-subtle text-ink'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium">
                        {uiLanguage === 'yo' ? book.yoName : book.name}
                      </div>
                      <div className="truncate text-xs text-ink-muted">
                        {uiLanguage === 'yo' ? book.name : book.yoName} · {book.chapters}
                      </div>
                    </div>
                    <span className="ml-2 shrink-0 text-xs text-ink-muted tabular-nums">
                      {book.testament}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div>
              <button
                type="button"
                onClick={() => setSelectedBook(null)}
                className="mb-4 text-xs font-medium text-accent hover:underline"
              >
                ← {uiLanguage === 'yo' ? 'Padà sí àwọn ìwé' : 'All books'}
              </button>
              <div className="grid grid-cols-5 gap-2 sm:grid-cols-8">
                {Array.from({length: selectedBook.chapters}, (_, i) => i + 1).map((ch) => {
                  const key = `${selectedBook.id}:${ch}`;
                  const isOfflineReady = bundledKeys.has(key) || cachedKeys.has(key);
                  const isActive =
                    selectedBook.id === currentBookId && ch === currentChapter;
                  return (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => {
                        onSelect(selectedBook.id, ch);
                        onClose();
                      }}
                      className={`relative flex h-11 items-center justify-center rounded-xl text-sm font-medium tabular-nums transition-colors ${
                        isActive
                          ? 'bg-accent text-accent-contrast'
                          : isOfflineReady
                            ? 'bg-ochre-soft text-ink hover:opacity-85'
                            : 'border border-hairline bg-canvas text-ink hover:bg-surface-subtle'
                      }`}
                    >
                      {ch}
                    </button>
                  );
                })}
              </div>
              <p className="mt-4 text-xs text-ink-muted">
                {uiLanguage === 'yo'
                  ? 'Àwọn orí tí a fi àwọ̀ wúrà ṣàmì sí wà fún kíkà láìsí íńtánẹ́ẹ̀tì. Àwọn mìíràn yóò wà pamọ́ ní kété tí o bá ṣí wọn.'
                  : 'Tinted chapters are already saved for instant offline reading. Any other chapter downloads and caches automatically when opened online.'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
