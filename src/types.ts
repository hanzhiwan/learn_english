export interface Example {
  en: string;
  zh: string;
}

export interface DictEntry {
  word: string;
  phonetic?: string;
  pos?: string;
  meaning: string;
  example?: Example;
}

export type CardStage = 'new' | 'learning' | 'review';

export interface Card {
  word: string;
  phonetic?: string;
  pos?: string;
  meaning: string;
  example?: Example;
  addedAt: number;
  stage: CardStage;
  due: number;
  interval: number;
  ease: number;
  reps: number;
  lapses: number;
  source?: string;
}

export interface VocabEntry {
  word: string;
  phonetic?: string;
  pos?: string;
  meaning: string;
  context?: string;
  source: string;
  addedAt: number;
}

export interface Paragraph {
  en: string;
  zh?: string;
}

export interface UserArticle {
  id: string;
  title: string;
  titleZh?: string;
  level: number;
  paragraphs: Paragraph[];
  createdAt: number;
}

export interface AiConfig {
  baseUrl: string;
  apiKey: string;
  model: string;
}

export type ThemeMode = 'light' | 'dark' | 'auto';

export interface Settings {
  dailyMinutes: number;
  newWordsPerDay: number;
  dictationPerDay: number;
  readingPerDay: number;
  dialoguePerDay: number;
  ai: AiConfig;
  ttsVoice: string;
  autoSpeak: boolean;
  theme: ThemeMode;
  nightStart: number;
  nightEnd: number;
}

export interface DayLog {
  date: string;
  newLearned: number;
  reviews: number;
  dictationIds: string[];
  dictationCorrect: number;
  articlesRead: string[];
  dialogueCompleted: string[];
  aiTurns: number;
  studySeconds: number;
  xp: number;
  checkedIn: boolean;
}

export interface Mistake {
  itemId: string;
  wrong: number;
  lastAt: number;
}

export interface AppState {
  version: number;
  settings: Settings;
  cards: Record<string, Card>;
  vocab: Record<string, VocabEntry>;
  userWords: DictEntry[];
  userArticles: UserArticle[];
  days: Record<string, DayLog>;
  mistakes: Record<string, Mistake>;
  totalXp: number;
}

export type Rating = 'again' | 'hard' | 'good';
