import type { ThemeMode } from '../types';

export type ResolvedTheme = 'light' | 'dark';
export type ThemeSource = 'light' | 'dark' | 'night' | 'system' | 'day';

export interface ThemePrefs {
  mode: ThemeMode;
  nightStart: number;
  nightEnd: number;
}

export const DEFAULT_THEME_PREFS: ThemePrefs = { mode: 'auto', nightStart: 19 * 60, nightEnd: 7 * 60 };

const STORAGE_KEY = 'engstep-theme';
const THEME_COLORS: Record<ResolvedTheme, string> = { light: '#f5f6fb', dark: '#0f131c' };

let currentTheme: ResolvedTheme = 'light';
let currentSource: ThemeSource = 'light';
const listeners = new Set<() => void>();

function isValidMinutes(v: unknown): v is number {
  return typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < 1440;
}

export function readThemeMirror(): ThemePrefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_THEME_PREFS;
    const parsed = JSON.parse(raw) as Partial<ThemePrefs> | null;
    if (!parsed || typeof parsed !== 'object') return DEFAULT_THEME_PREFS;
    const mode =
      parsed.mode === 'light' || parsed.mode === 'dark' || parsed.mode === 'auto'
        ? parsed.mode
        : DEFAULT_THEME_PREFS.mode;
    return {
      mode,
      nightStart: isValidMinutes(parsed.nightStart) ? parsed.nightStart : DEFAULT_THEME_PREFS.nightStart,
      nightEnd: isValidMinutes(parsed.nightEnd) ? parsed.nightEnd : DEFAULT_THEME_PREFS.nightEnd,
    };
  } catch {
    return DEFAULT_THEME_PREFS;
  }
}

export function writeThemeMirror(prefs: ThemePrefs): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    return;
  }
}

export function minutesOfDay(date: Date): number {
  return date.getHours() * 60 + date.getMinutes();
}

export function formatMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function parseTimeToMinutes(value: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value);
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h > 23 || m > 59) return null;
  return h * 60 + m;
}

export function inNightWindow(minutes: number, start: number, end: number): boolean {
  if (start === end) return false;
  if (start < end) return minutes >= start && minutes < end;
  return minutes >= start || minutes < end;
}

function prefersDark(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-color-scheme: dark)').matches
    : false;
}

export function resolveThemeDetail(
  mode: ThemeMode,
  nightStart: number,
  nightEnd: number,
  now: Date = new Date(),
  systemDark: boolean = prefersDark(),
): { theme: ResolvedTheme; source: ThemeSource } {
  if (mode === 'light') return { theme: 'light', source: 'light' };
  if (mode === 'dark') return { theme: 'dark', source: 'dark' };
  if (inNightWindow(minutesOfDay(now), nightStart, nightEnd)) return { theme: 'dark', source: 'night' };
  if (systemDark) return { theme: 'dark', source: 'system' };
  return { theme: 'light', source: 'day' };
}

export function applyTheme(prefs: ThemePrefs): void {
  const next = resolveThemeDetail(prefs.mode, prefs.nightStart, prefs.nightEnd);
  const changed = next.theme !== currentTheme || next.source !== currentSource;
  currentTheme = next.theme;
  currentSource = next.source;
  document.documentElement.dataset.theme = next.theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', THEME_COLORS[next.theme]);
  if (changed) listeners.forEach((cb) => cb());
}

export function syncThemePrefs(prefs: ThemePrefs): void {
  writeThemeMirror(prefs);
  applyTheme(prefs);
}

export function initTheme(): void {
  applyTheme(readThemeMirror());
}

export function subscribeTheme(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function getEffectiveTheme(): ResolvedTheme {
  return currentTheme;
}

export function getThemeSource(): ThemeSource {
  return currentSource;
}
