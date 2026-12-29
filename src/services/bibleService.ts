import {findBookByQuery, getBookById} from '../data/books';
import {BUNDLED_CHAPTERS, getBundledChapter} from '../data/bundledChapters';
import type {ChapterData, SearchResult, Verse} from '../types';
import {getAllCachedChapters, getCachedChapter, saveCachedChapter} from './offlineDb';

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

  // 1. Check IndexedDB cached version first (may include upgraded Yorùbá translation)
  const cached = await getCachedChapter(bookId, chapter);
  if (cached && cached.verses.length > 0) {
    // If bundled version exists and cached is missing Yorùbá, prefer bundled
    const bundled = getBundledChapter(bookId, chapter);
    if (bundled && cached.verses.every((v) => !v.yo)) {
      return {data: bundled, error: null};
    }
    return {data: cached, error: null};
  }

  // 2. Check bundled offline Scripture library
  const bundled = getBundledChapter(bookId, chapter);
  if (bundled) {
    return {data: bundled, error: null};
  }

  // 3. Attempt online fetch via Express proxy
  try {
    const res = await fetch(
      `/api/bible/chapter?book=${encodeURIComponent(book.name)}&chapter=${chapter}`
    );
    const json = (await res.json()) as {
      verses?: Array<{verse: number; text: string}>;
      yoVerses?: Array<{verse: number; text: string}> | null;
      error?: string;
    };

    if (!res.ok || !Array.isArray(json.verses) || json.verses.length === 0) {
      return {
        data: null,
        error: json.error || 'Could not load this chapter while offline.',
      };
    }

    const yoMap = new Map<number, string>();
    if (Array.isArray(json.yoVerses)) {
      json.yoVerses.forEach((v) => yoMap.set(v.verse, v.text));
    }

    const verses: Verse[] = json.verses.map((v) => ({
      verse: v.verse,
      en: v.text,
      yo: yoMap.get(v.verse) || '',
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

    await saveCachedChapter(chapterData);
    return {data: chapterData, error: null};
  } catch {
    return {
      data: null,
      error:
        'You are offline and this chapter is not cached yet. Connect once to download it for offline reading.',
    };
  }
}

export async function translateChapterToYoruba(
  chapterData: ChapterData
): Promise<{data: ChapterData | null; error: string | null}> {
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

    await saveCachedChapter(updated);
    return {data: updated, error: null};
  } catch {
    return {data: null, error: 'Offline: Connect to internet to download Yorùbá text for this chapter.'};
  }
}

export function parseReferenceJump(
  rawQuery: string
): {bookId: string; chapter: number; verse?: number} | null {
  const match = rawQuery.trim().match(/^((?:[1-3]\s*)?[a-zA-ZọẹṣỌẸṢàáèéìíòóùúÀÁÈÉÌÍÒÓÙÚ\s]+?)\s+(\d+)(?::(\d+))?$/);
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
  return Array.from(map.values()).sort((a, b) => a.bookName.localeCompare(b.bookName) || a.chapter - b.chapter);
}
