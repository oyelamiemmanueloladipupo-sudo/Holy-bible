import {BIBLE_BOOKS, findBookByQuery, getBookById} from '../data/books';
import {BUNDLED_CHAPTERS, getBundledChapter} from '../data/bundledChapters';
import type {ChapterData, SearchResult, Verse} from '../types';
import {getAllCachedChapters, getCachedChapter, saveCachedChapter} from './offlineDb';

type FullBibleData = Record<string, string[][]>;

const chapterMemoryCache = new Map<string, ChapterData>();
const bookEnCache = new Map<string, string[][]>();
const bookEnPromiseCache = new Map<string, Promise<string[][] | null>>();
const bookYoCache = new Map<string, string[][]>();
const bookYoPromiseCache = new Map<string, Promise<string[][] | null>>();

let fullKjvCache: FullBibleData | null = null;
let fullKjvPromise: Promise<FullBibleData | null> | null = null;
let fullYoCache: FullBibleData | null = null;
let fullYoPromise: Promise<FullBibleData | null> | null = null;

function isNativeCapacitor(): boolean {
  if (typeof window === 'undefined') return false;
  const cap = (window as {Capacitor?: {isNativePlatform?: () => boolean}}).Capacitor;
  return Boolean(cap?.isNativePlatform?.());
}

async function fetchWithTimeout(url: string, timeoutMs = 7000): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {signal: controller.signal});
  } finally {
    clearTimeout(id);
  }
}

/**
 * Loads a single book JSON file (~4–286 KB) for instant chapter opening
 * without parsing the full multi-megabyte Bible on startup.
 */
async function fetchPerBook(
  bookId: string,
  lang: 'en' | 'yo'
): Promise<string[][] | null> {
  const cache = lang === 'yo' ? bookYoCache : bookEnCache;
  const promiseCache = lang === 'yo' ? bookYoPromiseCache : bookEnPromiseCache;
  const fullCache = lang === 'yo' ? fullYoCache : fullKjvCache;
  const folder = lang === 'yo' ? 'books-yo' : 'books';

  const existing = cache.get(bookId);
  if (existing) return existing;

  const fullEntry = fullCache?.[bookId];
  if (Array.isArray(fullEntry)) {
    cache.set(bookId, fullEntry);
    return fullEntry;
  }

  const inflight = promiseCache.get(bookId);
  if (inflight) return inflight;

  const promise = (async () => {
    const candidates = [`./data/${folder}/${bookId}.json`, `/data/${folder}/${bookId}.json`];
    for (const url of candidates) {
      try {
        const res = await fetch(url);
        if (!res.ok) continue;
        const json = (await res.json()) as string[][];
        if (Array.isArray(json) && json.length > 0) {
          cache.set(bookId, json);
          return json;
        }
      } catch {
        // try next URL
      }
    }
    promiseCache.delete(bookId);
    return null;
  })();

  promiseCache.set(bookId, promise);
  return promise;
}

async function loadFullBible(lang: 'en' | 'yo'): Promise<FullBibleData | null> {
  if (lang === 'en') {
    if (fullKjvCache) return fullKjvCache;
    if (fullKjvPromise) return fullKjvPromise;
  } else {
    if (fullYoCache) return fullYoCache;
    if (fullYoPromise) return fullYoPromise;
  }

  const file = lang === 'yo' ? 'yo.json' : 'kjv.json';
  const promise = (async () => {
    const candidates = [`./data/${file}`, `/data/${file}`];
    for (const url of candidates) {
      try {
        const res = await fetch(url);
        if (!res.ok) continue;
        const json = (await res.json()) as FullBibleData;
        if (json && typeof json === 'object' && Array.isArray(json.genesis)) {
          if (lang === 'en') fullKjvCache = json;
          else fullYoCache = json;
          return json;
        }
      } catch {
        // try next path
      }
    }
    if (lang === 'en') fullKjvPromise = null;
    else fullYoPromise = null;
    return null;
  })();

  if (lang === 'en') fullKjvPromise = promise;
  else fullYoPromise = promise;
  return promise;
}

export function loadFullKjv(): Promise<FullBibleData | null> {
  return loadFullBible('en');
}

export function loadFullYo(): Promise<FullBibleData | null> {
  return loadFullBible('yo');
}

/**
 * Warm-starts both English and Yorùbá full-Bible search indexes in the background
 * only when the user visits the Search tab.
 */
export function prewarmFullKjvSearch(): void {
  if (!fullKjvCache && !fullKjvPromise) {
    loadFullKjv().catch(() => {});
  }
  if (!fullYoCache && !fullYoPromise) {
    loadFullYo().catch(() => {});
  }
}

/**
 * Merges English KJV and Yorùbá chapter arrays into a bilingual ChapterData object.
 */
function mergeBilingualChapter(
  bookId: string,
  chapter: number,
  enVerses: string[] | undefined,
  yoVerses: string[] | undefined
): ChapterData | null {
  const book = getBookById(bookId);
  if (!book) return null;
  const maxLen = Math.max(enVerses?.length || 0, yoVerses?.length || 0);
  if (maxLen === 0) return null;

  const verses: Verse[] = [];
  for (let i = 0; i < maxLen; i++) {
    verses.push({
      verse: i + 1,
      en: enVerses?.[i] || '',
      yo: yoVerses?.[i] || '',
    });
  }

  return {
    bookId: book.id,
    bookName: book.name,
    yoBookName: book.yoName,
    chapter,
    verses,
    source: 'bundled',
    updatedAt: Date.now(),
  };
}

/**
 * Synchronously retrieves a chapter if it is already in memory or the bundled bilingual set,
 * letting the UI render in 0ms with zero spinner flash.
 */
export function getInstantChapter(bookId: string, chapter: number): ChapterData | null {
  const key = `${bookId}:${chapter}`;
  const mem = chapterMemoryCache.get(key);
  if (mem) return mem;

  const bundled = getBundledChapter(bookId, chapter);
  if (bundled) {
    chapterMemoryCache.set(key, bundled);
    return bundled;
  }

  const enChapters = bookEnCache.get(bookId) || fullKjvCache?.[bookId];
  const yoChapters = bookYoCache.get(bookId) || fullYoCache?.[bookId];
  const enArr = enChapters?.[chapter - 1];
  const yoArr = yoChapters?.[chapter - 1];

  if ((Array.isArray(enArr) && enArr.length > 0) && (Array.isArray(yoArr) && yoArr.length > 0)) {
    const data = mergeBilingualChapter(bookId, chapter, enArr, yoArr);
    if (data) {
      chapterMemoryCache.set(key, data);
      return data;
    }
  }

  return null;
}

/**
 * Prefetches both English and Yorùbá JSON for the active book so Prev/Next
 * navigation is instantaneous in English, Yorùbá, and Parallel modes.
 */
export function prefetchBook(bookId: string): void {
  if (!bookEnCache.has(bookId) && !fullKjvCache?.[bookId]) {
    fetchPerBook(bookId, 'en').catch(() => {});
  }
  if (!bookYoCache.has(bookId) && !fullYoCache?.[bookId]) {
    fetchPerBook(bookId, 'yo').catch(() => {});
  }
}

export async function getFullKjvStats(): Promise<{
  ready: boolean;
  yoReady: boolean;
  books: number;
  chapters: number;
  verses: number;
  yoVerses: number;
}> {
  const [enProbe, yoProbe] = await Promise.all([
    fetchPerBook('jude', 'en'),
    fetchPerBook('jude', 'yo'),
  ]);
  const ready = Boolean(enProbe || fullKjvCache);
  const yoReady = Boolean(yoProbe || fullYoCache);
  return {
    ready,
    yoReady,
    books: ready || yoReady ? 66 : 0,
    chapters: ready || yoReady ? 1189 : 0,
    verses: ready ? 31102 : 0,
    yoVerses: yoReady ? 31087 : 0,
  };
}

// Normalize Yoruba diacritics and punctuation so "alaafia" matches "àlàáfíà" and "olodumare" matches "Olódùmarè"
export function normalizeForSearch(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\w\s:]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function loadChapter(
  bookId: string,
  chapter: number
): Promise<{data: ChapterData | null; error: string | null}> {
  const book = getBookById(bookId);
  if (!book) {
    return {data: null, error: 'Book not found.'};
  }

  const key = `${bookId}:${chapter}`;

  // 0. Instant in-memory cache hit (0ms)
  const memHit = chapterMemoryCache.get(key);
  if (memHit) {
    return {data: memHit, error: null};
  }

  // 1. Check bundled bilingual (EN + YO) Scripture library immediately (0ms, no IndexedDB wait)
  const bundled = getBundledChapter(bookId, chapter);
  if (bundled) {
    chapterMemoryCache.set(key, bundled);
    return {data: bundled, error: null};
  }

  // 2. Fast parallel load of BOTH tiny English & Yorùbá per-book JSON files
  const [enBook, yoBook, cached] = await Promise.all([
    fetchPerBook(bookId, 'en'),
    fetchPerBook(bookId, 'yo'),
    getCachedChapter(bookId, chapter),
  ]);

  const enArr = enBook?.[chapter - 1];
  const yoArr = yoBook?.[chapter - 1];

  if ((Array.isArray(enArr) && enArr.length > 0) || (Array.isArray(yoArr) && yoArr.length > 0)) {
    const merged = mergeBilingualChapter(
      bookId,
      chapter,
      enArr && enArr.length > 0 ? enArr : cached?.verses.map((v) => v.en),
      yoArr && yoArr.length > 0 ? yoArr : cached?.verses.map((v) => v.yo)
    );
    if (merged) {
      chapterMemoryCache.set(key, merged);
      return {data: merged, error: null};
    }
  }

  if (cached && cached.verses.length > 0) {
    chapterMemoryCache.set(key, cached);
    return {data: cached, error: null};
  }

  // 3. Fallback to full bundled JSONs (if per-book files weren't available)
  const [fullKjv, fullYo] = await Promise.all([loadFullKjv(), loadFullYo()]);
  const fullEnArr = fullKjv?.[book.id]?.[chapter - 1];
  const fullYoArr = fullYo?.[book.id]?.[chapter - 1];
  if (
    (Array.isArray(fullEnArr) && fullEnArr.length > 0) ||
    (Array.isArray(fullYoArr) && fullYoArr.length > 0)
  ) {
    const merged = mergeBilingualChapter(bookId, chapter, fullEnArr, fullYoArr);
    if (merged) {
      chapterMemoryCache.set(key, merged);
      return {data: merged, error: null};
    }
  }

  // 4. Direct public KJV API fallback (works both on web and inside standalone Android APK if online)
  try {
    const directRes = await fetchWithTimeout(
      `https://bible-api.com/${encodeURIComponent(`${book.name} ${chapter}`)}?translation=kjv`,
      7000
    );
    if (directRes.ok) {
      const json = (await directRes.json()) as {
        verses?: Array<{verse: number; text: string}>;
      };
      if (Array.isArray(json.verses) && json.verses.length > 0) {
        const verses: Verse[] = json.verses.map((v) => ({
          verse: Number(v.verse),
          en: String(v.text || '').replace(/\s+/g, ' ').trim(),
          yo: '',
        }));
        const chapterData: ChapterData = {
          bookId: book.id,
          bookName: book.name,
          yoBookName: book.yoName,
          chapter,
          verses,
          source: 'online',
          updatedAt: Date.now(),
        };
        chapterMemoryCache.set(key, chapterData);
        saveCachedChapter(chapterData).catch(() => {});
        return {data: chapterData, error: null};
      }
    }
  } catch {
    // proceed to server proxy fallback on web
  }

  // 5. Web-only Express proxy fallback (not present inside standalone Capacitor APK)
  if (!isNativeCapacitor()) {
    try {
      const res = await fetchWithTimeout(
        `/api/bible/chapter?book=${encodeURIComponent(book.name)}&chapter=${chapter}`,
        7000
      );
      const json = (await res.json()) as {
        verses?: Array<{verse: number; text: string}>;
        yoVerses?: Array<{verse: number; text: string}> | null;
        error?: string;
      };

      if (res.ok && Array.isArray(json.verses) && json.verses.length > 0) {
        const yoMap = new Map<number, string>();
        if (Array.isArray(json.yoVerses)) {
          json.yoVerses.forEach((v) => yoMap.set(v.verse, v.text));
        }
        const chapterData: ChapterData = {
          bookId: book.id,
          bookName: book.name,
          yoBookName: book.yoName,
          chapter,
          verses: json.verses.map((v) => ({
            verse: v.verse,
            en: v.text,
            yo: yoMap.get(v.verse) || '',
          })),
          source: 'online',
          updatedAt: Date.now(),
        };
        chapterMemoryCache.set(key, chapterData);
        saveCachedChapter(chapterData).catch(() => {});
        return {data: chapterData, error: null};
      }
    } catch {
      // fall through
    }
  }

  return {
    data: null,
    error:
      'Could not load this chapter right now. Please check your connection and try again.',
  };
}

export async function translateChapterToYoruba(
  chapterData: ChapterData
): Promise<{data: ChapterData | null; error: string | null}> {
  // First check the complete offline Yorùbá Bible so no server call is needed
  const yoBook = await fetchPerBook(chapterData.bookId, 'yo');
  const yoArr = yoBook?.[chapterData.chapter - 1];
  if (Array.isArray(yoArr) && yoArr.length > 0) {
    const updated: ChapterData = {
      ...chapterData,
      source: 'bundled',
      updatedAt: Date.now(),
      verses: chapterData.verses.map((v, idx) => ({
        ...v,
        yo: yoArr[idx] || v.yo,
      })),
    };
    chapterMemoryCache.set(`${updated.bookId}:${updated.chapter}`, updated);
    return {data: updated, error: null};
  }

  if (isNativeCapacitor()) {
    return {
      data: null,
      error:
        'Additional Yorùbá chapter translation requires the online web server. Curated Yorùbá chapters remain available offline.',
    };
  }

  try {
    const res = await fetch('/api/bible/translate-yo', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        book: chapterData.bookName,
        chapter: chapterData.chapter,
        verses: chapterData.verses.map((v) => ({verse: v.verse, text: v.en})),
      }),
    });

    const json = (await res.json()) as {
      verses?: Array<{verse: number; text: string}>;
      error?: string;
    };

    if (!res.ok || !Array.isArray(json.verses) || json.verses.length === 0) {
      return {data: null, error: json.error || 'Unable to translate to Yorùbá right now.'};
    }

    const yoMap = new Map<number, string>();
    json.verses.forEach((v) => yoMap.set(Number(v.verse), String(v.text || '').trim()));

    const updated: ChapterData = {
      ...chapterData,
      source: 'cached',
      updatedAt: Date.now(),
      verses: chapterData.verses.map((v) => ({
        ...v,
        yo: yoMap.get(v.verse) || v.yo,
      })),
    };

    chapterMemoryCache.set(`${updated.bookId}:${updated.chapter}`, updated);
    await saveCachedChapter(updated);
    return {data: updated, error: null};
  } catch {
    return {
      data: null,
      error: 'Offline: Connect to internet to download Yorùbá text for this chapter.',
    };
  }
}

export function parseReferenceJump(
  rawQuery: string
): {bookId: string; chapter: number; verse?: number} | null {
  const match = rawQuery
    .trim()
    .match(/^((?:[1-3]\s*)?[a-zA-ZọẹṣỌẸṢàáèéìíòóùúÀÁÈÉÌÍÒÓÙÚ\s]+?)\s+(\d+)(?::(\d+))?$/);
  if (!match) return null;

  const bookNamePart = match[1].trim();
  const chapterNum = Number(match[2]);
  const verseNum = match[3] ? Number(match[3]) : undefined;

  const book = findBookByQuery(bookNamePart);
  if (!book || chapterNum < 1 || chapterNum > book.chapters) return null;

  return {bookId: book.id, chapter: chapterNum, verse: verseNum};
}

export async function searchAllAvailableScripture(
  query: string,
  testamentFilter: 'ALL' | 'OT' | 'NT'
): Promise<SearchResult[]> {
  const normalizedQ = normalizeForSearch(query);
  if (!normalizedQ || normalizedQ.length < 2) return [];

  const cached = await getAllCachedChapters();
  const mergedMap = new Map<string, ChapterData>();

  for (const ch of BUNDLED_CHAPTERS) {
    mergedMap.set(`${ch.bookId}:${ch.chapter}`, ch);
  }
  for (const ch of cached) {
    const key = `${ch.bookId}:${ch.chapter}`;
    const existing = mergedMap.get(key);
    if (!existing || ch.verses.some((v) => !!v.yo)) {
      mergedMap.set(key, ch);
    }
  }

  const results: SearchResult[] = [];
  const seenKeys = new Set<string>();

  // 1. Search curated bilingual chapters first
  for (const ch of mergedMap.values()) {
    const book = getBookById(ch.bookId);
    if (!book) continue;
    if (testamentFilter !== 'ALL' && book.testament !== testamentFilter) continue;

    for (const v of ch.verses) {
      const enNorm = normalizeForSearch(v.en);
      const yoNorm = normalizeForSearch(v.yo);
      const enHit = enNorm.includes(normalizedQ);
      const yoHit = yoNorm.includes(normalizedQ);
      if (enHit || yoHit) {
        const key = `${ch.bookId}:${ch.chapter}:${v.verse}`;
        seenKeys.add(key);
        results.push({
          bookId: ch.bookId,
          bookName: ch.bookName,
          yoBookName: ch.yoBookName,
          chapter: ch.chapter,
          verse: v.verse,
          en: v.en,
          yo: v.yo,
          matchLang: enHit && yoHit ? 'both' : enHit ? 'en' : 'yo',
        });
      }
      if (results.length >= 60) return results;
    }
  }

  // 2. Search across ALL 66 English KJV & Yorùbá Bible books offline in parallel
  const [fullKjv, fullYo] = await Promise.all([loadFullKjv(), loadFullYo()]);
  if (fullKjv || fullYo) {
    const rawLower = query.trim().toLowerCase();
    for (const book of BIBLE_BOOKS) {
      if (testamentFilter !== 'ALL' && book.testament !== testamentFilter) continue;
      const enChapters = fullKjv?.[book.id];
      const yoChapters = fullYo?.[book.id];
      const maxChapters = Math.max(enChapters?.length || 0, yoChapters?.length || 0);
      for (let cIdx = 0; cIdx < maxChapters; cIdx++) {
        const enVerses = enChapters?.[cIdx];
        const yoVerses = yoChapters?.[cIdx];
        const maxVerses = Math.max(enVerses?.length || 0, yoVerses?.length || 0);
        const chNum = cIdx + 1;
        for (let vIdx = 0; vIdx < maxVerses; vIdx++) {
          const enText = enVerses?.[vIdx] || '';
          const yoText = yoVerses?.[vIdx] || '';
          const enHit =
            Boolean(enText) &&
            (enText.toLowerCase().includes(rawLower) ||
              normalizeForSearch(enText).includes(normalizedQ));
          const yoHit =
            Boolean(yoText) &&
            (yoText.toLowerCase().includes(rawLower) ||
              normalizeForSearch(yoText).includes(normalizedQ));
          if (!enHit && !yoHit) continue;
          const vNum = vIdx + 1;
          const key = `${book.id}:${chNum}:${vNum}`;
          if (seenKeys.has(key)) continue;
          seenKeys.add(key);
          results.push({
            bookId: book.id,
            bookName: book.name,
            yoBookName: book.yoName,
            chapter: chNum,
            verse: vNum,
            en: enText,
            yo: yoText,
            matchLang: enHit && yoHit ? 'both' : enHit ? 'en' : 'yo',
          });
          if (results.length >= 60) return results;
        }
      }
    }
  }

  return results;
}

export async function getAllOfflineChapterList(): Promise<ChapterData[]> {
  const cached = await getAllCachedChapters();
  const map = new Map<string, ChapterData>();
  for (const ch of BUNDLED_CHAPTERS) {
    map.set(`${ch.bookId}:${ch.chapter}`, ch);
  }
  for (const ch of cached) {
    map.set(`${ch.bookId}:${ch.chapter}`, ch);
  }
  return Array.from(map.values()).sort(
    (a, b) => a.bookName.localeCompare(b.bookName) || a.chapter - b.chapter
  );
}
