import type {VoiceId} from '../types';
import {getCachedAudio, saveCachedAudio} from './offlineDb';

interface NativeTTSPlugin {
  speak(options: {
    text: string;
    lang?: string;
    rate?: number;
    pitch?: number;
    volume?: number;
    category?: string;
  }): Promise<void>;
  stop(): Promise<void>;
  getSupportedLanguages?: () => Promise<{languages: string[]}>;
  openInstall?: () => Promise<void>;
}

interface CapacitorGlobal {
  isNativePlatform?: () => boolean;
  Plugins?: {
    TextToSpeech?: NativeTTSPlugin;
  };
}

interface AudioClip {
  audioBase64: string;
  mimeType: string;
}

const memoryAudioCache = new Map<string, AudioClip>();
const MAX_MEMORY_CLIPS = 40;

let activeSpeechRunId = 0;
let activeFetchAbort: AbortController | null = null;
let cachedWebVoices: SpeechSynthesisVoice[] = [];
let supportedNativeLangs: string[] | null = null;
let nativeYorubaUnavailable = false;
let voicesPrewarmed = false;
let serverTtsCooldownUntil = 0;

// Optional API base URL so standalone Capacitor APK builds can use neural Yorùbá/English TTS when online
const API_BASE = (() => {
  try {
    const envUrl = (import.meta as {env?: Record<string, string | undefined>}).env
      ?.VITE_API_BASE_URL;
    return envUrl ? envUrl.replace(/\/+$/, '') : '';
  } catch {
    return '';
  }
})();

export function isNativeCapacitor(): boolean {
  if (typeof window === 'undefined') return false;
  const cap = (window as {Capacitor?: CapacitorGlobal}).Capacitor;
  return Boolean(cap?.isNativePlatform?.());
}

function getNativeTTS(): NativeTTSPlugin | null {
  if (typeof window === 'undefined') return null;
  const cap = (window as {Capacitor?: CapacitorGlobal}).Capacitor;
  const plugin = cap?.Plugins?.TextToSpeech;
  if (plugin && typeof plugin.speak === 'function' && typeof plugin.stop === 'function') {
    return plugin;
  }
  return null;
}

/**
 * Queries installed Android TTS languages once and caches the list so Yorùbá and English
 * pick the best voice immediately without trial-and-error delays or crashes.
 */
async function getNativeSupportedLanguages(): Promise<string[]> {
  if (supportedNativeLangs !== null) return supportedNativeLangs;
  const nativeTTS = getNativeTTS();
  if (!nativeTTS || typeof nativeTTS.getSupportedLanguages !== 'function') {
    supportedNativeLangs = [];
    return supportedNativeLangs;
  }
  try {
    const res = await nativeTTS.getSupportedLanguages();
    supportedNativeLangs = Array.isArray(res?.languages)
      ? res.languages.map((l) => String(l).trim()).filter(Boolean)
      : [];
  } catch {
    supportedNativeLangs = [];
  }
  return supportedNativeLangs;
}

/**
 * Opens Android's built-in Text-to-Speech voice data installer so users can download
 * the free Yorùbá voice pack if their phone doesn't have it yet.
 */
export async function openAndroidTtsSettings(): Promise<boolean> {
  const nativeTTS = getNativeTTS();
  if (!nativeTTS || typeof nativeTTS.openInstall !== 'function') return false;
  try {
    await nativeTTS.openInstall();
    // Reset cached language detection so next playback picks up newly downloaded voices
    supportedNativeLangs = null;
    nativeYorubaUnavailable = false;
    return true;
  } catch {
    return false;
  }
}

export function canOpenNativeVoiceSettings(): boolean {
  const nativeTTS = getNativeTTS();
  return Boolean(nativeTTS && typeof nativeTTS.openInstall === 'function');
}

/**
 * Converts Yorùbá diacritics into smooth English-readable phonetics ONLY when falling back
 * to an English-only Android/browser TTS engine (never used when true Yorùbá TTS is active).
 */
export function yorubaToPhoneticSpeech(text: string): string {
  return text
    .normalize('NFC')
    .replace(/Ṣ/g, 'Sh')
    .replace(/ṣ/g, 'sh')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/["“”]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Pre-warms browser/WebView and native Android TTS voices on app startup so the first
 * tap on Listen (English or Yorùbá) starts right away.
 */
export function prewarmSpeechEngine() {
  if (voicesPrewarmed || typeof window === 'undefined') return;
  voicesPrewarmed = true;

  if (isNativeCapacitor()) {
    getNativeSupportedLanguages().catch(() => {});
  }

  if (!('speechSynthesis' in window)) return;
  try {
    const initial = window.speechSynthesis.getVoices();
    if (initial.length > 0) cachedWebVoices = initial;
    window.speechSynthesis.addEventListener('voiceschanged', () => {
      try {
        const updated = window.speechSynthesis.getVoices();
        if (updated.length > 0) cachedWebVoices = updated;
      } catch {
        // ignore
      }
    });
  } catch {
    // ignore
  }
}

export function buildAudioKey(
  bookId: string,
  chapter: number,
  language: 'en' | 'yo',
  voice: VoiceId
): string {
  return `${bookId}:${chapter}:${language}:${voice}`;
}

function rememberClip(key: string, clip: AudioClip) {
  if (memoryAudioCache.size >= MAX_MEMORY_CLIPS) {
    const oldest = memoryAudioCache.keys().next().value;
    if (oldest) memoryAudioCache.delete(oldest);
  }
  memoryAudioCache.set(key, clip);
}

async function getClipFromCaches(key: string): Promise<AudioClip | null> {
  const mem = memoryAudioCache.get(key);
  if (mem) return mem;

  try {
    const cached = await getCachedAudio(key);
    if (cached?.audioBase64) {
      const clip = {
        audioBase64: cached.audioBase64,
        mimeType: cached.mimeType || 'audio/wav',
      };
      rememberClip(key, clip);
      return clip;
    }
  } catch {
    // ignore
  }
  return null;
}

function resolveTtsEndpoint(): string | null {
  if (API_BASE) return `${API_BASE}/api/tts`;
  if (isNativeCapacitor()) return null;
  return '/api/tts';
}

async function fetchServerTtsChunk(params: {
  key: string;
  bookId: string;
  chapter: number;
  language: 'en' | 'yo';
  voice: VoiceId;
  text: string;
  signal?: AbortSignal;
}): Promise<{url: string | null; source: 'cache' | 'server' | 'fallback'}> {
  const cached = await getClipFromCaches(params.key);
  if (cached) {
    const url = base64ToBlobUrl(cached.audioBase64, cached.mimeType);
    if (url) return {url, source: 'cache'};
  }

  const endpoint = resolveTtsEndpoint();
  if (!endpoint || Date.now() < serverTtsCooldownUntil) {
    return {url: null, source: 'fallback'};
  }

  try {
    const timeoutController = new AbortController();
    const timeoutId = setTimeout(() => timeoutController.abort(), 9000);
    const onParentAbort = () => timeoutController.abort();
    params.signal?.addEventListener('abort', onParentAbort, {once: true});

    let res: Response;
    try {
      res = await fetch(endpoint, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          text: params.text,
          language: params.language,
          voice: params.voice,
        }),
        signal: timeoutController.signal,
      });
    } finally {
      clearTimeout(timeoutId);
      params.signal?.removeEventListener('abort', onParentAbort);
    }

    if (res.status === 429) {
      serverTtsCooldownUntil = Date.now() + 15 * 60 * 1000;
      return {url: null, source: 'fallback'};
    }
    if (!res.ok) return {url: null, source: 'fallback'};

    const json = (await res.json()) as {
      audioBase64?: string;
      mimeType?: string;
      fallback?: boolean;
      retryAfterMs?: number;
      reason?: string;
    };

    if (json.fallback) {
      if (json.reason === 'quota') {
        serverTtsCooldownUntil = Date.now() + (json.retryAfterMs || 15 * 60 * 1000);
      }
      return {url: null, source: 'fallback'};
    }

    if (!json.audioBase64) {
      return {url: null, source: 'fallback'};
    }

    const clip: AudioClip = {
      audioBase64: json.audioBase64,
      mimeType: json.mimeType || 'audio/wav',
    };
    const url = base64ToBlobUrl(clip.audioBase64, clip.mimeType);
    if (!url) return {url: null, source: 'fallback'};

    rememberClip(params.key, clip);
    saveCachedAudio({
      key: params.key,
      bookId: params.bookId,
      chapter: params.chapter,
      language: params.language,
      voice: params.voice,
      audioBase64: clip.audioBase64,
      mimeType: clip.mimeType,
      savedAt: Date.now(),
    }).catch(() => {});

    return {url, source: 'server'};
  } catch {
    return {url: null, source: 'fallback'};
  }
}

/**
 * Splits text so the opening chunk is short for ultra-fast time-to-first-word,
 * followed by larger smooth chunks for uninterrupted narration.
 */
function splitTextProgressive(
  text: string,
  firstChunkMax: number,
  restChunkMax: number
): string[] {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  if (cleaned.length <= firstChunkMax) return [cleaned];

  const sentences = cleaned.match(/[^.!?;:]+[.!?;:]*/g) || [cleaned];
  const chunks: string[] = [];
  let current = '';

  const limit = () => (chunks.length === 0 ? firstChunkMax : restChunkMax);

  for (const part of sentences) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    if ((current + ' ' + trimmed).trim().length <= limit()) {
      current = (current + ' ' + trimmed).trim();
    } else {
      if (current) chunks.push(current);
      if (trimmed.length <= limit()) {
        current = trimmed;
      } else {
        const words = trimmed.split(' ');
        let buf = '';
        for (const w of words) {
          if ((buf + ' ' + w).trim().length <= limit()) {
            buf = (buf + ' ' + w).trim();
          } else {
            if (buf) chunks.push(buf);
            buf = w;
          }
        }
        current = buf;
      }
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

export function base64ToBlobUrl(base64: string, mimeType: string): string | null {
  try {
    const cleanB64 = base64.includes(',') ? base64.split(',')[1] : base64;
    const byteChars = atob(cleanB64.trim());
    const len = byteChars.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = byteChars.charCodeAt(i);
    }
    return URL.createObjectURL(new Blob([bytes], {type: mimeType || 'audio/wav'}));
  } catch {
    return null;
  }
}

/**
 * Progressive audio loader: fetches a small opening chunk first so playback starts
 * rapidly, and prefetches the next chunk in the background while the current chunk plays.
 */
export async function fetchOrGetAudioStreamPlan(params: {
  bookId: string;
  chapter: number;
  language: 'en' | 'yo';
  voice: VoiceId;
  text: string;
}): Promise<{
  chunks: string[];
  firstResult: {url: string | null; source: 'cache' | 'server' | 'fallback'};
  fetchChunk: (
    index: number,
    signal?: AbortSignal
  ) => Promise<{url: string | null; source: 'cache' | 'server' | 'fallback'}>;
}> {
  if (activeFetchAbort) {
    activeFetchAbort.abort();
  }
  const abortController = new AbortController();
  activeFetchAbort = abortController;

  const baseKey = buildAudioKey(params.bookId, params.chapter, params.language, params.voice);

  const cachedFull = await getClipFromCaches(baseKey);
  if (cachedFull) {
    const url = base64ToBlobUrl(cachedFull.audioBase64, cachedFull.mimeType);
    if (url) {
      return {
        chunks: [params.text],
        firstResult: {url, source: 'cache'},
        fetchChunk: async () => ({url: null, source: 'fallback'}),
      };
    }
  }

  if (!resolveTtsEndpoint() || Date.now() < serverTtsCooldownUntil) {
    return {
      chunks: [params.text],
      firstResult: {url: null, source: 'fallback'},
      fetchChunk: async () => ({url: null, source: 'fallback'}),
    };
  }

  // Send a single request per chapter/verse (up to 2,800 chars) to conserve daily TTS quota;
  // device/Android TTS handles progressive chunking locally for unlimited instant playback.
  const chunks = [params.text.slice(0, 2800)];
  const fetchChunk = (
    index: number,
    signal?: AbortSignal
  ): Promise<{url: string | null; source: 'cache' | 'server' | 'fallback'}> => {
    const chunkText = chunks[index];
    if (!chunkText) return Promise.resolve({url: null, source: 'fallback'});
    return fetchServerTtsChunk({
      key: baseKey,
      bookId: params.bookId,
      chapter: params.chapter,
      language: params.language,
      voice: params.voice,
      text: chunkText,
      signal: signal || abortController.signal,
    });
  };

  const firstResult = await fetchChunk(0, abortController.signal);
  return {chunks, firstResult, fetchChunk};
}

function findBestLangTag(supported: string[], targets: string[]): string | null {
  const lowerMap = new Map<string, string>();
  for (const tag of supported) {
    lowerMap.set(tag.toLowerCase().replace('_', '-'), tag);
  }
  for (const t of targets) {
    const exact = lowerMap.get(t.toLowerCase());
    if (exact) return exact;
  }
  for (const t of targets) {
    const prefix = t.toLowerCase().split('-')[0];
    for (const [norm, orig] of lowerMap.entries()) {
      if (norm.startsWith(prefix + '-')) return orig;
    }
  }
  return null;
}

async function getVoicesFast(timeoutMs = 150): Promise<SpeechSynthesisVoice[]> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  if (cachedWebVoices.length > 0) return cachedWebVoices;
  try {
    const existing = window.speechSynthesis.getVoices();
    if (existing.length > 0) {
      cachedWebVoices = existing;
      return existing;
    }
  } catch {
    return [];
  }

  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      try {
        window.speechSynthesis.removeEventListener('voiceschanged', finish);
        const voices = window.speechSynthesis.getVoices();
        if (voices.length > 0) cachedWebVoices = voices;
        resolve(voices);
      } catch {
        resolve([]);
      }
    };
    try {
      window.speechSynthesis.addEventListener('voiceschanged', finish);
      setTimeout(finish, timeoutMs);
    } catch {
      resolve([]);
    }
  });
}

export async function speakWithNativeOrDevice(opts: {
  text: string;
  language: 'en' | 'yo';
  rate: number;
  onProgress?: (pct: number) => void;
  onEnd?: () => void;
  onSource?: (label: string) => void;
  onMissingYorubaPack?: (missing: boolean) => void;
}): Promise<boolean> {
  const runId = ++activeSpeechRunId;
  stopSpeechEnginesOnly();

  const chunks = splitTextProgressive(opts.text, 110, 260);
  if (chunks.length === 0) {
    opts.onEnd?.();
    return false;
  }

  const clampedRate = Math.max(0.5, Math.min(2.0, opts.rate || 1.0));

  // Path A: Native Android TTS via @capacitor-community/text-to-speech inside APK
  const nativeTTS = getNativeTTS();
  if (nativeTTS) {
    const supported = await getNativeSupportedLanguages();
    if (runId !== activeSpeechRunId) return false;

    const nativeYoTag =
      !nativeYorubaUnavailable && supported.length > 0
        ? findBestLangTag(supported, ['yo-NG', 'yo'])
        : !nativeYorubaUnavailable
          ? 'yo-NG'
          : null;

    const nativeEnNgTag = supported.length > 0 ? findBestLangTag(supported, ['en-NG']) : null;
    const nativeEnTag =
      (supported.length > 0
        ? findBestLangTag(supported, ['en-GB', 'en-US', 'en'])
        : 'en-GB') || 'en-US';

    let activeLang =
      opts.language === 'yo'
        ? nativeYoTag || nativeEnNgTag || nativeEnTag
        : nativeEnTag;
    let usingPhoneticFallback = opts.language === 'yo' && !nativeYoTag;

    opts.onMissingYorubaPack?.(usingPhoneticFallback);
    opts.onSource?.(
      opts.language === 'yo'
        ? usingPhoneticFallback
          ? nativeEnNgTag
            ? 'Android NG voice (YO)'
            : 'Android voice (YO fallback)'
          : 'Android Yorùbá voice'
        : 'Android voice'
    );

    (async () => {
      for (let i = 0; i < chunks.length; i++) {
        if (runId !== activeSpeechRunId) return;
        const spokenText = usingPhoneticFallback
          ? yorubaToPhoneticSpeech(chunks[i])
          : chunks[i];
        try {
          await nativeTTS.speak({
            text: spokenText,
            lang: activeLang,
            rate: clampedRate,
            pitch: 1.0,
            volume: 1.0,
            category: 'playback',
          });
        } catch {
          if (runId !== activeSpeechRunId) return;
          if (opts.language === 'yo' && activeLang.toLowerCase().startsWith('yo')) {
            nativeYorubaUnavailable = true;
            usingPhoneticFallback = true;
            activeLang = nativeEnNgTag || nativeEnTag;
            opts.onMissingYorubaPack?.(true);
            opts.onSource?.(
              nativeEnNgTag ? 'Android NG voice (YO)' : 'Android voice (YO fallback)'
            );
          } else if (activeLang !== 'en-US') {
            activeLang = 'en-US';
          } else {
            if (i === 0) {
              opts.onSource?.('Voice unavailable on device');
              opts.onEnd?.();
              return;
            }
            continue;
          }

          try {
            await nativeTTS.speak({
              text: usingPhoneticFallback
                ? yorubaToPhoneticSpeech(chunks[i])
                : chunks[i],
              lang: activeLang,
              rate: clampedRate,
              pitch: 1.0,
              volume: 1.0,
              category: 'playback',
            });
          } catch {
            if (i === 0 && runId === activeSpeechRunId) {
              opts.onSource?.('Voice unavailable on device');
              opts.onEnd?.();
              return;
            }
          }
        }
        if (runId !== activeSpeechRunId) return;
        opts.onProgress?.(((i + 1) / chunks.length) * 100);
      }
      if (runId === activeSpeechRunId) {
        opts.onEnd?.();
      }
    })();

    return true;
  }

  // Path B: Web / WebView window.speechSynthesis (pre-warmed + snappy chunking)
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    opts.onSource?.('Voice unavailable on device');
    opts.onEnd?.();
    return false;
  }

  const voices = await getVoicesFast(150);
  if (runId !== activeSpeechRunId) return false;

  const yorubaVoice = voices.find((v) => v.lang.toLowerCase().startsWith('yo'));
  const enNgVoice = voices.find((v) => v.lang.toLowerCase().replace('_', '-').startsWith('en-ng'));
  const enVoice =
    voices.find((v) => v.lang.toLowerCase().startsWith('en-gb')) ||
    voices.find((v) => v.lang.toLowerCase().startsWith('en-us')) ||
    voices.find((v) => v.lang.toLowerCase().startsWith('en')) ||
    voices[0];

  const preferredVoice =
    opts.language === 'yo' ? yorubaVoice || enNgVoice || enVoice : enVoice;
  const usingPhoneticFallback = opts.language === 'yo' && !yorubaVoice;

  opts.onMissingYorubaPack?.(false);
  opts.onSource?.(
    opts.language === 'yo'
      ? yorubaVoice
        ? 'Device Yorùbá voice'
        : enNgVoice
          ? 'Device NG voice (YO)'
          : 'Device voice (YO)'
      : 'Device voice'
  );

  const speakChunk = (index: number, useExplicitVoice: boolean) => {
    if (runId !== activeSpeechRunId) return;
    if (index >= chunks.length) {
      opts.onProgress?.(100);
      opts.onEnd?.();
      return;
    }

    try {
      const utterance = new SpeechSynthesisUtterance(
        usingPhoneticFallback ? yorubaToPhoneticSpeech(chunks[index]) : chunks[index]
      );
      utterance.lang =
        opts.language === 'yo' && yorubaVoice
          ? 'yo-NG'
          : preferredVoice?.lang || 'en-GB';
      utterance.rate = clampedRate;
      if (useExplicitVoice && preferredVoice) {
        utterance.voice = preferredVoice;
      }

      utterance.onend = () => {
        if (runId !== activeSpeechRunId) return;
        opts.onProgress?.(((index + 1) / chunks.length) * 100);
        speakChunk(index + 1, useExplicitVoice);
      };

      utterance.onerror = () => {
        if (runId !== activeSpeechRunId) return;
        if (useExplicitVoice && preferredVoice) {
          speakChunk(index, false);
        } else {
          opts.onProgress?.(((index + 1) / chunks.length) * 100);
          speakChunk(index + 1, false);
        }
      };

      window.speechSynthesis.speak(utterance);
    } catch {
      opts.onSource?.('Voice unavailable on device');
      opts.onEnd?.();
    }
  };

  speakChunk(0, Boolean(preferredVoice));
  return true;
}

function stopSpeechEnginesOnly() {
  const nativeTTS = getNativeTTS();
  if (nativeTTS) {
    nativeTTS.stop().catch(() => {});
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

export function stopDeviceSpeech() {
  activeSpeechRunId++;
  if (activeFetchAbort) {
    activeFetchAbort.abort();
    activeFetchAbort = null;
  }
  stopSpeechEnginesOnly();
}
