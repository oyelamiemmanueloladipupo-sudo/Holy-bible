import {GoogleGenAI} from '@google/genai';
import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({limit: '2mb'}));

// Allow Capacitor Android WebView and cross-origin API calls for /api/tts
app.use('/api', (req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    res.sendStatus(204);
    return;
  }
  next();
});

// Shared Gemini client for text/translation tasks
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Dedicated audioAi client using v1beta for gemini-3.8-flash-lite-tts
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// In-memory chapter & translation caches for fast repeat access
const kjvCache = new Map<string, {verse: number; text: string}[]>();
const yorubaCache = new Map<string, {verse: number; text: string}[]>();

const ALLOWED_VOICES = new Set(['Kore', 'Charon', 'Puck', 'Zephyr', 'Fenrir']);

app.get('/api/health', (_req, res) => {
  res.json({ok: true});
});

// Fetch a real KJV chapter from public-domain bible-api.com
app.get('/api/bible/chapter', async (req, res) => {
  const book = String(req.query.book || '').trim();
  const chapter = Number(req.query.chapter || 0);

  if (!book || !Number.isInteger(chapter) || chapter < 1 || chapter > 150) {
    res.status(400).json({error: 'Please provide a valid book name and chapter number.'});
    return;
  }

  const cacheKey = `${book.toLowerCase()}:${chapter}`;
  if (kjvCache.has(cacheKey)) {
    res.json({
      book,
      chapter,
      translation: 'KJV',
      verses: kjvCache.get(cacheKey),
      yoVerses: yorubaCache.get(cacheKey) || null,
    });
    return;
  }

  try {
    const query = encodeURIComponent(`${book} ${chapter}`);
    const response = await fetch(`https://bible-api.com/${query}?translation=kjv`, {
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      res.status(response.status === 404 ? 404 : 502).json({
        error: `Could not fetch ${book} chapter ${chapter} right now.`,
      });
      return;
    }

    const data = (await response.json()) as {
      verses?: Array<{verse: number; text: string}>;
    };

    if (!Array.isArray(data.verses) || data.verses.length === 0) {
      res.status(404).json({error: 'No verses returned for that chapter.'});
      return;
    }

    const cleaned = data.verses.map((v) => ({
      verse: Number(v.verse),
      text: String(v.text || '')
        .replace(/\s+/g, ' ')
        .trim(),
    }));

    kjvCache.set(cacheKey, cleaned);

    res.json({
      book,
      chapter,
      translation: 'KJV',
      verses: cleaned,
      yoVerses: yorubaCache.get(cacheKey) || null,
    });
  } catch {
    res.status(503).json({
      error: 'Unable to reach scripture server. You can continue reading offline cached chapters.',
    });
  }
});

// Translate a chapter's KJV verses into faithful Yorùbá (Bíbélì Mímọ́ register)
app.post('/api/bible/translate-yo', async (req, res) => {
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({error: 'Yorùbá translation service is not configured.'});
    return;
  }

  const {book, chapter, verses} = req.body as {
    book?: string;
    chapter?: number;
    verses?: Array<{verse: number; text: string}>;
  };

  if (!book || !chapter || !Array.isArray(verses) || verses.length === 0) {
    res.status(400).json({error: 'Missing chapter verses to translate.'});
    return;
  }

  const cacheKey = `${book.toLowerCase()}:${chapter}`;
  if (yorubaCache.has(cacheKey)) {
    res.json({verses: yorubaCache.get(cacheKey)});
    return;
  }

  try {
    const trimmed = verses.slice(0, 120).map((v) => ({
      verse: Number(v.verse),
      text: String(v.text || '').slice(0, 600),
    }));

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'You are a careful Scripture scholar fluent in classical King James English and standard Yorùbá (Bíbélì Mímọ́ literary style). Translate each verse accurately into natural, reverent Yorùbá with proper tone marks and underdots (ẹ, ọ, ṣ, á, à, é, è, í, ì, ó, ò, ú, ù). Preserve exact verse numbers. Do not add commentary or footnotes.',
      input: `Translate ${book} chapter ${chapter} from KJV English to Yorùbá (Bíbélì Mímọ́ style):\n${JSON.stringify(trimmed)}`,
      store: false,
      generation_config: {
        thinking_level: 'low',
      },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              verse: {type: 'integer'},
              text: {type: 'string'},
            },
            required: ['verse', 'text'],
          },
        },
      },
    });

    const raw = interaction.output_text?.trim() || '[]';
    const parsed = JSON.parse(raw) as Array<{verse: number; text: string}>;
    if (!Array.isArray(parsed) || parsed.length === 0) {
      res.status(502).json({error: 'Translation returned empty result.'});
      return;
    }

    yorubaCache.set(cacheKey, parsed);
    res.json({verses: parsed});
  } catch (err) {
    console.error('Yoruba translation error:', err);
    res.status(502).json({error: 'Could not translate this chapter to Yorùbá right now.'});
  }
});

// Bounded in-memory TTS cache for instant repeat playback across sessions
const ttsCache = new Map<string, {audioBase64: string; mimeType: string}>();
const MAX_TTS_CACHE_ENTRIES = 80;
let ttsCooldownUntil = 0;

function isRateLimitError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as {status?: number; code?: string; message?: string; body?: string};
  if (e.status === 429 || e.code === 'too_many_requests') return true;
  const text = `${e.message || ''} ${e.body || ''}`.toLowerCase();
  return text.includes('429') || text.includes('rate limit') || text.includes('too_many_requests');
}

// High-quality audio narration for English & Yorùbá chapters/verses using gemini-3.8-flash-lite-tts
app.post('/api/tts', async (req, res) => {
  if (!process.env.GEMINI_API_KEY) {
    res.json({fallback: true, reason: 'unavailable'});
    return;
  }

  const {text, language, voice} = req.body as {
    text?: string;
    language?: 'en' | 'yo';
    voice?: string;
  };

  const cleanText = String(text || '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 2800);

  if (!cleanText) {
    res.status(400).json({error: 'No scripture text provided for audio narration.'});
    return;
  }

  const chosenLang = language === 'yo' ? 'yo' : 'en';
  const chosenVoice = voice && ALLOWED_VOICES.has(voice) ? voice : 'Kore';
  const cacheKey = `${chosenLang}:${chosenVoice}:${cleanText}`;

  const cached = ttsCache.get(cacheKey);
  if (cached) {
    res.json({
      audioBase64: cached.audioBase64,
      mimeType: cached.mimeType,
      voice: chosenVoice,
      language: chosenLang,
      cached: true,
    });
    return;
  }

  // Short-circuit immediately during rate-limit cooldown so clients fall back to device voice in <5ms
  if (Date.now() < ttsCooldownUntil) {
    res.json({
      fallback: true,
      reason: 'quota',
      retryAfterMs: ttsCooldownUntil - Date.now(),
    });
    return;
  }

  const stylePrompt =
    chosenLang === 'yo'
      ? 'Reverent Yorùbá Bible narrator, clear tones, natural pacing.'
      : 'Reverent KJV Bible narrator, warm tone, clear pacing.';

  try {
    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.8-flash-lite-tts',
      input: [
        {
          type: 'text',
          text: cleanText,
          annotations: [
            {
              type: 'speech_metadata',
              style: stylePrompt,
            },
          ],
        },
      ],
      response_format: {type: 'audio'},
      generation_config: {
        speech_config: [
          {
            language: chosenLang === 'yo' ? 'yo-NG' : 'en-US',
            voice: chosenVoice,
          },
        ],
      },
      store: false,
    });

    const audio = interaction.output_audio;
    if (!audio?.data) {
      res.json({fallback: true, reason: 'empty'});
      return;
    }

    const mimeType = audio.mime_type || 'audio/wav';
    if (ttsCache.size >= MAX_TTS_CACHE_ENTRIES) {
      const oldestKey = ttsCache.keys().next().value;
      if (oldestKey) ttsCache.delete(oldestKey);
    }
    ttsCache.set(cacheKey, {audioBase64: audio.data, mimeType});

    res.json({
      audioBase64: audio.data,
      mimeType,
      voice: chosenVoice,
      language: chosenLang,
    });
  } catch (err) {
    if (isRateLimitError(err)) {
      const cooldownMs = 15 * 60 * 1000;
      ttsCooldownUntil = Date.now() + cooldownMs;
      res.json({
        fallback: true,
        reason: 'quota',
        retryAfterMs: cooldownMs,
      });
      return;
    }
    console.warn('TTS unavailable, falling back to device voice.');
    res.json({
      fallback: true,
      reason: 'error',
    });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Holy Bible KJV server listening on http://localhost:${PORT}`);
  });
}

startServer();
