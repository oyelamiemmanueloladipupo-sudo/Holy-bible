import type {VoiceId} from '../types';
import {getCachedAudio, saveCachedAudio} from './offlineDb';

export function buildAudioKey(
  bookId: string,
  chapter: number,
  language: 'en' | 'yo',
  voice: VoiceId
): string {
  return `${bookId}:${chapter}:${language}:${voice}`;
}

export async function fetchOrGetAudioBlobUrl(params: {
  bookId: string;
  chapter: number;
  language: 'en' | 'yo';
  voice: VoiceId;
  text: string;
  forceSaveOffline?: boolean;
}): Promise<{
  url: string | null;
  source: 'cache' | 'server' | 'fallback';
  error?: string;
}> {
  const key = buildAudioKey(params.bookId, params.chapter, params.language, params.voice);

  // 1. Check IndexedDB offline audio cache first
  const cached = await getCachedAudio(key);
  if (cached?.audioBase64) {
    return {
      url: base64ToBlobUrl(cached.audioBase64, cached.mimeType || 'audio/wav'),
      source: 'cache',
    };
  }

  // 2. Request high-quality bilingual TTS from server-side Gemini 3.8 Flash Lite TTS
  try {
    const res = await fetch('/api/tts', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        text: params.text,
        language: params.language,
        voice: params.voice,
      }),
    });

    const json = (await res.json()) as {
      audioBase64?: string;
      mimeType?: string;
      error?: string;
    };

    if (!res.ok || !json.audioBase64) {
      return {
        url: null,
        source: 'fallback',
        error: json.error || 'Using device voice.',
      };
    }

    const mimeType = json.mimeType || 'audio/wav';

    // Always cache synthesized chapter audio automatically for offline playback
    await saveCachedAudio({
      key,
      bookId: params.bookId,
      chapter: params.chapter,
      language: params.language,
      voice: params.voice,
      audioBase64: json.audioBase64,
      mimeType,
      savedAt: Date.now(),
    });

    return {
      url: base64ToBlobUrl(json.audioBase64, mimeType),
      source: 'server',
    };
  } catch {
    return {
      url: null,
      source: 'fallback',
      error: 'Offline — using device speech engine.',
    };
  }
}

export function base64ToBlobUrl(base64: string, mimeType: string): string {
  const byteChars = atob(base64);
  const byteNums = new Array(byteChars.length);
  for (let i = 0; i < byteChars.length; i++) {
    byteNums[i] = byteChars.charCodeAt(i);
  }
  const blob = new Blob([new Uint8Array(byteNums)], {type: mimeType});
  return URL.createObjectURL(blob);
}

export function speakWithDeviceFallback(
  text: string,
  language: 'en' | 'yo',
  rate: number,
  onEnd?: () => void
): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = language === 'yo' ? 'yo-NG' : 'en-GB';
  utterance.rate = rate;

  const voices = window.speechSynthesis.getVoices();
  const matching =
    voices.find((v) =>
      language === 'yo'
        ? v.lang.toLowerCase().startsWith('yo')
        : v.lang.toLowerCase().startsWith('en')
    ) || voices[0];
  if (matching) {
    utterance.voice = matching;
  }

  utterance.onend = () => {
    if (onEnd) onEnd();
  };
  utterance.onerror = () => {
    if (onEnd) onEnd();
  };

  window.speechSynthesis.speak(utterance);
  return true;
}

export function stopDeviceSpeech() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}
