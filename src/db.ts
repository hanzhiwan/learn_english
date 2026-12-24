import type { AppState } from './types';

const DB_NAME = 'engstep-db';
const DB_VERSION = 1;
const STORE = 'kv';
const KEY = 'state';
const FALLBACK_KEY = 'engstep-state';

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB 不可用'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('打开数据库失败'));
  });
  dbPromise.catch(() => {
    dbPromise = null;
  });
  return dbPromise;
}

export async function loadState(): Promise<AppState | null> {
  try {
    const db = await openDb();
    return await new Promise<AppState | null>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly');
      const req = tx.objectStore(STORE).get(KEY);
      req.onsuccess = () => resolve((req.result as AppState | undefined) ?? null);
      req.onerror = () => reject(req.error ?? new Error('读取失败'));
    });
  } catch (err) {
    console.warn('IndexedDB 读取失败，尝试 localStorage 回退', err);
    try {
      const raw = localStorage.getItem(FALLBACK_KEY);
      return raw ? (JSON.parse(raw) as AppState) : null;
    } catch {
      return null;
    }
  }
}

export async function saveState(state: AppState): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(state, KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('写入失败'));
      tx.onabort = () => reject(tx.error ?? new Error('写入中止'));
    });
  } catch (err) {
    console.warn('IndexedDB 写入失败，尝试 localStorage 回退', err);
    try {
      localStorage.setItem(FALLBACK_KEY, JSON.stringify(state));
    } catch {
      // storage full or unavailable
    }
  }
}
