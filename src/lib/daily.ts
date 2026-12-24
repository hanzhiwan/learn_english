import type { AppState, Card, DayLog } from '../types';
import { addDays, dateKey } from './date';

export function emptyDay(date: string): DayLog {
  return {
    date,
    newLearned: 0,
    reviews: 0,
    dictationIds: [],
    dictationCorrect: 0,
    articlesRead: [],
    dialogueCompleted: [],
    aiTurns: 0,
    studySeconds: 0,
    xp: 0,
    checkedIn: false,
  };
}

export function dueCards(state: AppState, now: number = Date.now()): Card[] {
  return Object.values(state.cards)
    .filter((c) => c.stage !== 'new' && c.due <= now)
    .sort((a, b) => a.due - b.due);
}

export function pendingNewCards(state: AppState): Card[] {
  return Object.values(state.cards)
    .filter((c) => c.stage === 'new')
    .sort((a, b) => a.addedAt - b.addedAt);
}

export interface TaskProgress {
  done: number;
  target: number;
  complete: boolean;
}

export interface DailyTasks {
  newWords: TaskProgress;
  reviews: TaskProgress & { remaining: number };
  dictation: TaskProgress;
  reading: TaskProgress;
  dialogue: TaskProgress;
  allDone: boolean;
  completedCount: number;
  totalTasks: number;
  minutes: number;
  targetMinutes: number;
  dueCount: number;
}

function progress(done: number, target: number): TaskProgress {
  const t = Math.max(1, target);
  return { done: Math.min(done, t), target: t, complete: done >= t };
}

export function computeDailyTasks(state: AppState, now: number = Date.now()): DailyTasks {
  const s = state.settings;
  const date = dateKey(new Date(now));
  const day = state.days[date] ?? emptyDay(date);
  const due = dueCards(state, now);

  const newWords = progress(day.newLearned, s.newWordsPerDay);
  const reviews: TaskProgress & { remaining: number } = {
    done: due.length === 0 ? 1 : 0,
    target: 1,
    complete: due.length === 0,
    remaining: due.length,
  };
  const dictation = progress(day.dictationIds.length, s.dictationPerDay);
  const reading = progress(day.articlesRead.length, s.readingPerDay);
  const dialogue = progress(day.dialogueCompleted.length, s.dialoguePerDay);

  const list = [newWords, reviews, dictation, reading, dialogue];
  const completedCount = list.filter((t) => t.complete).length;

  return {
    newWords,
    reviews,
    dictation,
    reading,
    dialogue,
    allDone: completedCount === list.length,
    completedCount,
    totalTasks: list.length,
    minutes: Math.floor(day.studySeconds / 60),
    targetMinutes: s.dailyMinutes,
    dueCount: due.length,
  };
}

export function streakDays(state: AppState, now: Date = new Date()): number {
  let count = 0;
  let cursor = new Date(now);
  if (!state.days[dateKey(cursor)]?.checkedIn) cursor = addDays(cursor, -1);
  while (state.days[dateKey(cursor)]?.checkedIn) {
    count++;
    cursor = addDays(cursor, -1);
  }
  return count;
}

export function totalCheckinDays(state: AppState): number {
  return Object.values(state.days).filter((d) => d.checkedIn).length;
}

export const XP_PER_LEVEL = 200;

export function levelInfo(totalXp: number): { level: number; into: number; need: number; pct: number } {
  const level = Math.floor(totalXp / XP_PER_LEVEL) + 1;
  const into = totalXp % XP_PER_LEVEL;
  return { level, into, need: XP_PER_LEVEL, pct: Math.round((into / XP_PER_LEVEL) * 100) };
}
