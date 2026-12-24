import type { Card, DictEntry, Rating } from '../types';

export const DAY_MS = 24 * 60 * 60 * 1000;
export const LEARN_STEP_MS = 10 * 60 * 1000;
export const MASTERED_INTERVAL = 21;

export function createNewCard(entry: DictEntry & { source?: string }, now: number = Date.now()): Card {
  return {
    word: entry.word,
    phonetic: entry.phonetic,
    pos: entry.pos,
    meaning: entry.meaning,
    example: entry.example,
    addedAt: now,
    stage: 'new',
    due: now,
    interval: 0,
    ease: 2.5,
    reps: 0,
    lapses: 0,
    source: entry.source,
  };
}

export function schedule(card: Card, rating: Rating, now: number = Date.now()): Card {
  const next: Card = { ...card };
  if (rating === 'again') {
    next.lapses = card.lapses + 1;
    next.reps = 0;
    next.ease = Math.max(1.3, Math.round((card.ease - 0.2) * 100) / 100);
    next.interval = 0;
    next.stage = 'learning';
    next.due = now + LEARN_STEP_MS;
    return next;
  }
  if (rating === 'hard') {
    next.ease = Math.max(1.3, Math.round((card.ease - 0.05) * 100) / 100);
    next.interval = card.interval <= 0 ? 1 : Math.max(1, Math.round(card.interval * 1.2));
    next.reps = card.reps + 1;
    next.stage = 'review';
    next.due = now + next.interval * DAY_MS;
    return next;
  }
  let interval: number;
  if (card.interval <= 0 || card.reps === 0) interval = 1;
  else if (card.reps === 1) interval = 3;
  else interval = Math.max(1, Math.round(card.interval * card.ease));
  next.interval = interval;
  next.reps = card.reps + 1;
  next.stage = 'review';
  next.due = now + interval * DAY_MS;
  return next;
}

export function isDue(card: Card, now: number = Date.now()): boolean {
  return card.stage !== 'new' && card.due <= now;
}

export function isMastered(card: Card): boolean {
  return card.stage === 'review' && card.interval >= MASTERED_INTERVAL;
}

export function formatDueIn(ms: number): string {
  const mins = Math.round(ms / 60000);
  if (mins < 60) return `${Math.max(1, mins)}分钟后`;
  const hours = Math.round(ms / 3600000);
  if (hours < 24) return `${hours}小时后`;
  const days = Math.round(ms / DAY_MS);
  if (days < 30) return `${days}天后`;
  if (days < 365) return `${Math.round(days / 30)}个月后`;
  return `${Math.round((days / 365) * 10) / 10}年后`;
}

export function intervalPreview(card: Card, rating: Rating, now: number = Date.now()): string {
  const next = schedule(card, rating, now);
  const diff = next.due - now;
  if (diff <= 0) return '现在';
  return formatDueIn(diff);
}

export function cardStatus(card: Card): { label: string; tone: 'new' | 'learning' | 'review' | 'mastered' } {
  if (card.stage === 'new') return { label: '待学习', tone: 'new' };
  if (card.stage === 'learning') return { label: '学习中', tone: 'learning' };
  if (isMastered(card)) return { label: '已掌握', tone: 'mastered' };
  return { label: '复习中', tone: 'review' };
}
