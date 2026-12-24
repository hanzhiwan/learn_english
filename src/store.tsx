import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { AiConfig, AppState, DayLog, DictEntry, Rating, Settings, UserArticle, VocabEntry } from './types';
import { BUILTIN_WORDS } from './data/words';
import { loadState, saveState } from './db';
import { computeDailyTasks, emptyDay } from './lib/daily';
import { dateKey } from './lib/date';
import { createNewCard, schedule } from './lib/srs';
import { DEFAULT_THEME_PREFS, applyTheme, syncThemePrefs } from './lib/theme';

export function createDefaultState(): AppState {
  return {
    version: 1,
    settings: {
      dailyMinutes: 45,
      newWordsPerDay: 15,
      dictationPerDay: 6,
      readingPerDay: 1,
      dialoguePerDay: 1,
      ai: { baseUrl: 'https://api.deepseek.com', apiKey: '', model: 'deepseek-chat' },
      ttsVoice: '',
      autoSpeak: true,
      theme: DEFAULT_THEME_PREFS.mode,
      nightStart: DEFAULT_THEME_PREFS.nightStart,
      nightEnd: DEFAULT_THEME_PREFS.nightEnd,
    },
    cards: {},
    vocab: {},
    userWords: [],
    userArticles: [],
    days: {},
    mistakes: {},
    totalXp: 0,
  };
}

export type SettingsPatch = Partial<Omit<Settings, 'ai'>> & { ai?: Partial<AiConfig> };

export interface NewVocab {
  word: string;
  phonetic?: string;
  pos?: string;
  meaning: string;
  context?: string;
  source: string;
}

export interface StoreValue {
  state: AppState;
  loaded: boolean;
  toastMsg: string | null;
  toast: (msg: string) => void;
  updateSettings: (patch: SettingsPatch) => void;
  applyRating: (entry: DictEntry, rating: Rating) => void;
  addToDeck: (entry: DictEntry, source?: string) => boolean;
  removeCard: (word: string) => void;
  addVocab: (entry: NewVocab) => boolean;
  removeVocab: (word: string) => void;
  importWords: (entries: DictEntry[]) => { added: number; skipped: number };
  addArticle: (title: string, text: string) => UserArticle | null;
  removeArticle: (id: string) => void;
  recordDictation: (itemId: string, correct: boolean) => void;
  markArticleRead: (articleId: string) => boolean;
  markDialogueDone: (scenarioId: string) => boolean;
  addAiTurn: () => void;
  addStudySeconds: (sec: number) => void;
  replaceState: (next: AppState) => void;
  resetAll: () => void;
}

const StoreContext = createContext<StoreValue | null>(null);

const BUILTIN_KEYS = new Set(BUILTIN_WORDS.map((w) => w.word.toLowerCase()));

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(createDefaultState);
  const [loaded, setLoaded] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;
  const toastTimer = useRef<number | null>(null);

  const toast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastMsg(null), 2800);
  }, []);

  useEffect(() => {
    let alive = true;
    loadState()
      .then((saved) => {
        if (!alive) return;
        const base = createDefaultState();
        if (saved && saved.version === 1) {
          setState({
            ...base,
            ...saved,
            settings: { ...base.settings, ...saved.settings, ai: { ...base.settings.ai, ...saved.settings?.ai } },
            cards: saved.cards ?? {},
            vocab: saved.vocab ?? {},
            userWords: saved.userWords ?? [],
            userArticles: saved.userArticles ?? [],
            days: saved.days ?? {},
            mistakes: saved.mistakes ?? {},
            totalXp: saved.totalXp ?? 0,
          });
        }
        setLoaded(true);
      })
      .catch(() => {
        if (alive) setLoaded(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!loaded) return;
    const timer = window.setTimeout(() => {
      void saveState(state);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [state, loaded]);

  const themeMode = state.settings.theme;
  const nightStart = state.settings.nightStart;
  const nightEnd = state.settings.nightEnd;

  useEffect(() => {
    if (!loaded) return;
    const prefs = { mode: themeMode, nightStart, nightEnd };
    syncThemePrefs(prefs);
    const refresh = () => applyTheme(prefs);
    const timer = window.setInterval(refresh, 30000);
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    media.addEventListener('change', refresh);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearInterval(timer);
      media.removeEventListener('change', refresh);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [loaded, themeMode, nightStart, nightEnd]);

  useEffect(() => {
    if (!loaded) return;
    const flush = () => {
      void saveState(stateRef.current);
    };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [loaded]);

  useEffect(() => {
    if (!loaded) return;
    const key = dateKey();
    const tasks = computeDailyTasks(state, Date.now());
    const day = state.days[key];
    if (tasks.allDone && !day?.checkedIn) {
      setState((prev) => {
        const d0 = prev.days[key] ?? emptyDay(key);
        if (d0.checkedIn) return prev;
        const d1: DayLog = { ...d0, checkedIn: true, xp: d0.xp + 20 };
        return { ...prev, days: { ...prev.days, [key]: d1 }, totalXp: prev.totalXp + 20 };
      });
      toast('今日任务全部完成，打卡成功！+20 XP');
    }
  }, [state, loaded, toast]);

  const updateSettings = useCallback((patch: SettingsPatch) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...patch,
        ai: patch.ai ? { ...prev.settings.ai, ...patch.ai } : prev.settings.ai,
      },
    }));
  }, []);

  const applyRating = useCallback((entry: DictEntry, rating: Rating) => {
    const now = Date.now();
    const key = entry.word.toLowerCase();
    setState((prev) => {
      const existing = prev.cards[key];
      const isReview = !!existing && existing.stage !== 'new';
      const base = isReview ? existing : createNewCard(entry, now);
      const updated = schedule(base, rating, now);
      const date = dateKey(new Date(now));
      const day = prev.days[date] ?? emptyDay(date);
      const gainedXp = isReview ? 2 : 4;
      const nextDay: DayLog = {
        ...day,
        newLearned: isReview ? day.newLearned : day.newLearned + 1,
        reviews: isReview ? day.reviews + 1 : day.reviews,
        xp: day.xp + gainedXp,
      };
      return {
        ...prev,
        cards: { ...prev.cards, [key]: updated },
        days: { ...prev.days, [date]: nextDay },
        totalXp: prev.totalXp + gainedXp,
      };
    });
  }, []);

  const addToDeck = useCallback((entry: DictEntry, source = 'manual'): boolean => {
    const key = entry.word.toLowerCase();
    if (stateRef.current.cards[key]) return false;
    const card = createNewCard({ ...entry, source }, Date.now());
    setState((prev) => (prev.cards[key] ? prev : { ...prev, cards: { ...prev.cards, [key]: card } }));
    return true;
  }, []);

  const removeCard = useCallback((word: string) => {
    const key = word.toLowerCase();
    setState((prev) => {
      if (!prev.cards[key]) return prev;
      const cards = { ...prev.cards };
      delete cards[key];
      return { ...prev, cards };
    });
  }, []);

  const addVocab = useCallback((entry: NewVocab): boolean => {
    const key = entry.word.toLowerCase();
    if (stateRef.current.vocab[key]) return false;
    const v: VocabEntry = { ...entry, word: entry.word.toLowerCase(), addedAt: Date.now() };
    setState((prev) => (prev.vocab[key] ? prev : { ...prev, vocab: { ...prev.vocab, [key]: v } }));
    return true;
  }, []);

  const removeVocab = useCallback((word: string) => {
    const key = word.toLowerCase();
    setState((prev) => {
      if (!prev.vocab[key]) return prev;
      const vocab = { ...prev.vocab };
      delete vocab[key];
      return { ...prev, vocab };
    });
  }, []);

  const importWords = useCallback((entries: DictEntry[]): { added: number; skipped: number } => {
    const cur = stateRef.current;
    const seen = new Set<string>([
      ...BUILTIN_KEYS,
      ...cur.userWords.map((w) => w.word.toLowerCase()),
      ...Object.keys(cur.cards),
    ]);
    const fresh: DictEntry[] = [];
    let skipped = 0;
    for (const e of entries) {
      const key = e.word.trim().toLowerCase();
      if (!key || seen.has(key)) {
        skipped++;
        continue;
      }
      seen.add(key);
      fresh.push({
        word: e.word.trim(),
        phonetic: e.phonetic?.trim() || undefined,
        pos: e.pos?.trim() || undefined,
        meaning: e.meaning.trim(),
      });
    }
    if (fresh.length > 0) {
      setState((prev) => ({ ...prev, userWords: [...prev.userWords, ...fresh] }));
    }
    return { added: fresh.length, skipped };
  }, []);

  const addArticle = useCallback((title: string, text: string): UserArticle | null => {
    const paragraphs = text
      .split(/\n+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .map((en) => ({ en }));
    if (paragraphs.length === 0) return null;
    const article: UserArticle = {
      id: `u-${Date.now().toString(36)}`,
      title: title.trim() || '未命名文章',
      level: 2,
      paragraphs,
      createdAt: Date.now(),
    };
    setState((prev) => ({ ...prev, userArticles: [article, ...prev.userArticles] }));
    return article;
  }, []);

  const removeArticle = useCallback((id: string) => {
    setState((prev) => ({ ...prev, userArticles: prev.userArticles.filter((a) => a.id !== id) }));
  }, []);

  const recordDictation = useCallback((itemId: string, correct: boolean) => {
    const now = Date.now();
    const date = dateKey(new Date(now));
    setState((prev) => {
      const day = prev.days[date] ?? emptyDay(date);
      const firstTime = !day.dictationIds.includes(itemId);
      const gainedXp = firstTime ? (correct ? 5 : 3) : 0;
      const nextDay: DayLog = {
        ...day,
        dictationIds: firstTime ? [...day.dictationIds, itemId] : day.dictationIds,
        dictationCorrect: day.dictationCorrect + (firstTime && correct ? 1 : 0),
        xp: day.xp + gainedXp,
      };
      let mistakes = prev.mistakes;
      if (correct) {
        if (mistakes[itemId]) {
          const copy = { ...mistakes };
          delete copy[itemId];
          mistakes = copy;
        }
      } else {
        const old = mistakes[itemId];
        mistakes = { ...mistakes, [itemId]: { itemId, wrong: (old?.wrong ?? 0) + 1, lastAt: now } };
      }
      return { ...prev, days: { ...prev.days, [date]: nextDay }, mistakes, totalXp: prev.totalXp + gainedXp };
    });
  }, []);

  const markArticleRead = useCallback((articleId: string): boolean => {
    const now = Date.now();
    const date = dateKey(new Date(now));
    const curDay = stateRef.current.days[date] ?? emptyDay(date);
    if (curDay.articlesRead.includes(articleId)) return false;
    setState((prev) => {
      const day = prev.days[date] ?? emptyDay(date);
      if (day.articlesRead.includes(articleId)) return prev;
      const nextDay: DayLog = {
        ...day,
        articlesRead: [...day.articlesRead, articleId],
        xp: day.xp + 12,
      };
      return { ...prev, days: { ...prev.days, [date]: nextDay }, totalXp: prev.totalXp + 12 };
    });
    return true;
  }, []);

  const markDialogueDone = useCallback((scenarioId: string): boolean => {
    const date = dateKey();
    const curDay = stateRef.current.days[date] ?? emptyDay(date);
    if (curDay.dialogueCompleted.includes(scenarioId)) return false;
    setState((prev) => {
      const day = prev.days[date] ?? emptyDay(date);
      if (day.dialogueCompleted.includes(scenarioId)) return prev;
      const nextDay: DayLog = {
        ...day,
        dialogueCompleted: [...day.dialogueCompleted, scenarioId],
        xp: day.xp + 15,
      };
      return { ...prev, days: { ...prev.days, [date]: nextDay }, totalXp: prev.totalXp + 15 };
    });
    return true;
  }, []);

  const addAiTurn = useCallback(() => {
    const date = dateKey();
    setState((prev) => {
      const day = prev.days[date] ?? emptyDay(date);
      const n = day.aiTurns + 1;
      const gainedXp = n <= 10 ? 2 : 0;
      const nextDay: DayLog = { ...day, aiTurns: n, xp: day.xp + gainedXp };
      return { ...prev, days: { ...prev.days, [date]: nextDay }, totalXp: prev.totalXp + gainedXp };
    });
  }, []);

  const addStudySeconds = useCallback((sec: number) => {
    const date = dateKey();
    setState((prev) => {
      const day = prev.days[date] ?? emptyDay(date);
      return { ...prev, days: { ...prev.days, [date]: { ...day, studySeconds: day.studySeconds + sec } } };
    });
  }, []);

  const replaceState = useCallback((next: AppState) => {
    const base = createDefaultState();
    setState({
      ...base,
      ...next,
      settings: { ...base.settings, ...next.settings, ai: { ...base.settings.ai, ...next.settings?.ai } },
      cards: next.cards ?? {},
      vocab: next.vocab ?? {},
      userWords: next.userWords ?? [],
      userArticles: next.userArticles ?? [],
      days: next.days ?? {},
      mistakes: next.mistakes ?? {},
      totalXp: next.totalXp ?? 0,
      version: 1,
    });
  }, []);

  const resetAll = useCallback(() => {
    setState(createDefaultState());
  }, []);

  const value = useMemo<StoreValue>(
    () => ({
      state,
      loaded,
      toastMsg,
      toast,
      updateSettings,
      applyRating,
      addToDeck,
      removeCard,
      addVocab,
      removeVocab,
      importWords,
      addArticle,
      removeArticle,
      recordDictation,
      markArticleRead,
      markDialogueDone,
      addAiTurn,
      addStudySeconds,
      replaceState,
      resetAll,
    }),
    [
      state,
      loaded,
      toastMsg,
      toast,
      updateSettings,
      applyRating,
      addToDeck,
      removeCard,
      addVocab,
      removeVocab,
      importWords,
      addArticle,
      removeArticle,
      recordDictation,
      markArticleRead,
      markDialogueDone,
      addAiTurn,
      addStudySeconds,
      replaceState,
      resetAll,
    ],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}

export function getDayLog(state: AppState, date: string = dateKey()): DayLog {
  return state.days[date] ?? emptyDay(date);
}
