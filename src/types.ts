export type AppTab = 'read' | 'plans' | 'quiz' | 'search' | 'widgets' | 'offline';

export type LanguageMode = 'en' | 'yo' | 'parallel';
export type UILanguage = 'en' | 'yo';
export type ThemeMode = 'light' | 'sepia' | 'dark';
export type ReadingFont = 'serif' | 'sans';
export type LineSpacing = 'compact' | 'comfortable' | 'spacious';

export type VoiceId = 'Kore' | 'Charon' | 'Puck' | 'Zephyr' | 'Fenrir';

export interface VoiceOption {
  id: VoiceId;
  name: string;
  toneEn: string;
  toneYo: string;
}

export interface BibleBook {
  id: string;
  name: string;
  yoName: string;
  testament: 'OT' | 'NT';
  chapters: number;
  category: string;
  yoCategory: string;
}

export interface Verse {
  verse: number;
  en: string;
  yo: string;
}

export interface ChapterData {
  bookId: string;
  bookName: string;
  yoBookName: string;
  chapter: number;
  verses: Verse[];
  source: 'bundled' | 'cached' | 'online';
  updatedAt: number;
}

export interface Bookmark {
  id: string; // e.g., "john:3:16"
  bookId: string;
  bookName: string;
  yoBookName: string;
  chapter: number;
  verse: number;
  en: string;
  yo: string;
  createdAt: number;
}

export interface VerseHighlight {
  id: string; // "bookId:chapter:verse"
  color: 'gold' | 'indigo' | 'sage';
}

export type PlanCadence = 'daily' | 'monthly' | 'yearly';

export interface ReadingPlanDay {
  day: number;
  month?: number; // 1..12 for yearly plans
  titleEn: string;
  titleYo: string;
  readings: Array<{
    bookId: string;
    chapter: number;
  }>;
  memoryVerseEn: string;
  memoryVerseYo: string;
  memoryRef: string;
}

export interface ReadingPlan {
  id: string;
  cadence: PlanCadence;
  titleEn: string;
  titleYo: string;
  descriptionEn: string;
  descriptionYo: string;
  durationDays: number;
  days: ReadingPlanDay[];
  cover?: string;
}

export interface NotificationSettings {
  enabled: boolean;
  time: string; // "07:00"
  language: 'en' | 'yo';
  lastSentDate: string | null; // YYYY-MM-DD
}

export interface ReaderSettings {
  language: LanguageMode;
  uiLanguage: UILanguage;
  theme: ThemeMode;
  fontSize: number; // 14 - 30
  readingFont: ReadingFont;
  lineSpacing: LineSpacing;
  showVerseNumbers: boolean;
  voiceEn: VoiceId;
  voiceYo: VoiceId;
  playbackSpeed: number; // 0.75, 1, 1.25, 1.5
  notifications: NotificationSettings;
}

export interface SearchResult {
  bookId: string;
  bookName: string;
  yoBookName: string;
  chapter: number;
  verse: number;
  en: string;
  yo: string;
  matchLang: 'en' | 'yo' | 'both';
}

export type WidgetSize = 'small' | 'medium' | 'large';
export type WidgetStyle = 'slate' | 'ivory' | 'dawn' | 'gold';
