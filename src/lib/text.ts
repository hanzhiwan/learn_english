export function tokenize(text: string): string[] {
  return text.match(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g) ?? [];
}

export function countWords(text: string): number {
  return tokenize(text).length;
}

export function normalizeForCompare(s: string): string {
  return s
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/[^a-z0-9'\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface DiffResult {
  exact: boolean;
  userTokens: string[];
  answerTokens: string[];
  userMatched: boolean[];
  answerMatched: boolean[];
}

export function compareSentences(userInput: string, answer: string): DiffResult {
  const userTokens = normalizeForCompare(userInput).split(' ').filter(Boolean);
  const answerTokens = normalizeForCompare(answer).split(' ').filter(Boolean);
  const n = userTokens.length;
  const m = answerTokens.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = userTokens[i] === answerTokens[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const userMatched = new Array<boolean>(n).fill(false);
  const answerMatched = new Array<boolean>(m).fill(false);
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (userTokens[i] === answerTokens[j]) {
      userMatched[i] = true;
      answerMatched[j] = true;
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      i++;
    } else {
      j++;
    }
  }
  const exact = userTokens.length === answerTokens.length && userTokens.every((t, idx) => t === answerTokens[idx]);
  return { exact, userTokens, answerTokens, userMatched, answerMatched };
}

export interface ParsedWord {
  word: string;
  meaning: string;
  phonetic?: string;
  pos?: string;
}

const POS_RE = /\b(?:n|v|vt|vi|adj|adv|prep|conj|pron|num|art|int|phr|abbr)\.\s*/gi;
const POS_PREFIX_RE = /^(?:(?:n|v|vt|vi|adj|adv|prep|conj|pron|num|art|int|phr|abbr)\.\s*)+/i;
const POS_ONLY_RE = /^(?:(?:n|v|vt|vi|adj|adv|prep|conj|pron|num|art|int|phr|abbr)\.\s*)+$/i;
const WORD_OK_RE = /^[A-Za-z][A-Za-z' -]*$/;

const JSON_WORD_KEYS = ['word', 'en', 'term', '单词', '英文'];
const JSON_MEANING_KEYS = ['meaning', 'translation', 'definition', 'def', 'zh', 'chinese', '释义', '解释', '中文', '意思'];
const JSON_PHONETIC_KEYS = ['phonetic', 'ipa', 'pron', 'pronunciation', '音标', '读音'];
const JSON_POS_KEYS = ['pos', 'partOfSpeech', 'part_of_speech', '词性'];

function splitLeadingPos(s: string): { pos?: string; meaning: string } {
  const m = s.match(POS_PREFIX_RE);
  if (!m) return { meaning: s };
  const rest = s.slice(m[0].length).trim();
  if (!rest) return { meaning: s };
  return { pos: m[0].trim(), meaning: rest };
}

function pickField(obj: Record<string, unknown>, keys: string[]): string {
  for (const k of keys) {
    const v = obj[k];
    if (typeof v === 'string' && v.trim()) return v.trim();
  }
  return '';
}

function tryParseJsonWordList(text: string): ParsedWord[] | null {
  if (!text.startsWith('[') && !text.startsWith('{')) return null;
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  let rows: unknown[] = [];
  if (Array.isArray(data)) {
    rows = data;
  } else if (data && typeof data === 'object') {
    const obj = data as Record<string, unknown>;
    const listKey = ['words', 'entries', 'items', 'list', 'data'].find((k) => Array.isArray(obj[k]));
    if (listKey) rows = obj[listKey] as unknown[];
    else if (pickField(obj, JSON_WORD_KEYS)) rows = [obj];
    else rows = Object.entries(obj);
  }
  if (rows.length === 0) return null;

  const items: ParsedWord[] = [];
  const seen = new Set<string>();
  for (const row of rows) {
    let word = '';
    let meaning = '';
    let phonetic = '';
    let pos = '';
    if (typeof row === 'string') {
      const idx = row.search(/[\u4e00-\u9fff]/);
      if (idx <= 0) continue;
      word = row.slice(0, idx).trim();
      meaning = row.slice(idx).trim();
    } else if (Array.isArray(row)) {
      if (row.length < 2 || typeof row[0] !== 'string') continue;
      word = row[0].trim();
      const v = row[1];
      if (typeof v === 'string') {
        meaning = v.trim();
      } else if (v && typeof v === 'object') {
        const val = v as Record<string, unknown>;
        meaning = pickField(val, JSON_MEANING_KEYS);
        phonetic = pickField(val, JSON_PHONETIC_KEYS);
        pos = pickField(val, JSON_POS_KEYS);
      }
    } else if (row && typeof row === 'object') {
      const obj = row as Record<string, unknown>;
      word = pickField(obj, JSON_WORD_KEYS);
      meaning = pickField(obj, JSON_MEANING_KEYS);
      phonetic = pickField(obj, JSON_PHONETIC_KEYS);
      pos = pickField(obj, JSON_POS_KEYS);
    } else {
      continue;
    }
    if (!word || !meaning || !WORD_OK_RE.test(word)) continue;
    const key = word.toLowerCase();
    if (seen.has(key)) continue;
    let finalPos = pos.replace(/\s+/g, ' ').trim();
    let finalMeaning = meaning.replace(/\s+/g, ' ').trim();
    if (!finalPos) {
      const split = splitLeadingPos(finalMeaning);
      finalPos = split.pos ?? '';
      finalMeaning = split.meaning;
    }
    if (!finalMeaning) continue;
    if (finalPos && !finalPos.endsWith('.')) finalPos += '.';
    let finalPhonetic = phonetic.trim();
    if (finalPhonetic && !/^\/.*\/$/.test(finalPhonetic) && !/^\[.*\]$/.test(finalPhonetic)) {
      finalPhonetic = `/${finalPhonetic.replace(/^\/+|\/+$/g, '')}/`;
    }
    seen.add(key);
    items.push({
      word,
      meaning: finalMeaning,
      phonetic: finalPhonetic || undefined,
      pos: finalPos || undefined,
    });
  }
  return items.length > 0 ? items : null;
}

export function parseWordList(text: string): { items: ParsedWord[]; errors: string[] } {
  const jsonItems = tryParseJsonWordList(text.trim());
  if (jsonItems) return { items: jsonItems, errors: [] };

  const items: ParsedWord[] = [];
  const errors: string[] = [];
  const seen = new Set<string>();
  const lines = text.split(/\r?\n/);
  let firstContentSeen = false;

  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    firstContentSeen = true;
    if (/^word\b/i.test(line) && /(meaning|translation|释义|中文|音标)/i.test(line)) continue;

    let head = '';
    let tail = '';
    let cellPhonetic = '';
    let cellPos = '';
    const cells = line.split('\t').map((s) => s.trim()).filter(Boolean);
    if (cells.length >= 2) {
      head = cells[0];
      const parts: string[] = [];
      for (const c of cells.slice(1)) {
        if (!cellPhonetic && (/^\/[^/]+\/$/.test(c) || /^\[[^\]]+\]$/.test(c))) {
          cellPhonetic = c;
          continue;
        }
        if (!cellPos && POS_ONLY_RE.test(c)) {
          cellPos = c;
          continue;
        }
        parts.push(c);
      }
      tail = parts.join(' ');
    } else {
      const cnIdx = line.search(/[\u4e00-\u9fff]/);
      if (cnIdx > 0) {
        head = line.slice(0, cnIdx);
        tail = line.slice(cnIdx);
      } else {
        const m = line.match(/^([A-Za-z][A-Za-z' -]*?)\s*(?:[-–—:=：]|,|，)\s*(.+)$/);
        if (!m) {
          errors.push(line);
          continue;
        }
        head = m[1];
        tail = m[2];
      }
    }

    const phoneticMatch = head.match(/\/[^/]+\/|\[[^\]]+\]/);
    const phonetic = phoneticMatch ? phoneticMatch[0] : cellPhonetic || undefined;
    const headNoPhonetic = head.replace(/\/[^/]+\/|\[[^\]]+\]/g, ' ');
    const headPos = headNoPhonetic.match(POS_RE) ?? [];
    const word = headNoPhonetic.replace(POS_RE, ' ').replace(/[^A-Za-z' -]/g, ' ').replace(/\s+/g, ' ').trim();
    let pos = cellPos || headPos.join('').trim();
    let rest = tail.trim();
    if (!pos) {
      const split = splitLeadingPos(rest);
      pos = split.pos ?? '';
      rest = split.meaning;
    }
    const meaning = rest.replace(/\s+/g, ' ').trim();

    if (!word || !WORD_OK_RE.test(word) || !meaning) {
      errors.push(line);
      continue;
    }
    const key = word.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    items.push({ word, phonetic, pos: pos || undefined, meaning });
  }

  if (!firstContentSeen) errors.push('__empty__');
  return { items, errors };
}

export function splitSentences(text: string): string[] {
  const parts = text.match(/[^.!?]+[.!?]+["'”’)]*|[^.!?]+$/g) ?? [text];
  return parts.map((s) => s.trim()).filter(Boolean);
}
