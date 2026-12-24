import { BUILTIN_WORDS } from '../data/words';
import { BASIC_WORDS } from '../data/basicDict';
import type { AppState, DictEntry } from '../types';

const BASE_MAP: Record<string, DictEntry> = Object.fromEntries(
  BUILTIN_WORDS.map((w) => [w.word.toLowerCase(), w]),
);

const BASIC_MAP: Record<string, DictEntry> = Object.fromEntries(
  BASIC_WORDS.map((w) => [w.word.toLowerCase(), w]),
);

type EcdictStatus = 'idle' | 'loading' | 'ready' | 'error';

const ecdict: {
  status: EcdictStatus;
  map: Map<string, DictEntry>;
  forms: Map<string, string>;
  version: number;
} = { status: 'idle', map: new Map(), forms: new Map(), version: 0 };

const ecdictListeners = new Set<() => void>();
let ecdictPromise: Promise<void> | null = null;

function emitEcdict() {
  ecdict.version++;
  for (const fn of ecdictListeners) fn();
}

async function loadEcdict(): Promise<void> {
  try {
    const base = import.meta.env.BASE_URL || '/';
    const dictRes = await fetch(`${base}dict/ecdict.tsv`);
    if (!dictRes.ok) throw new Error(`dict ${dictRes.status}`);
    const text = await dictRes.text();
    for (const line of text.split('\n')) {
      if (!line) continue;
      const cells = line.split('\t');
      if (cells.length < 4) continue;
      const [word, phonetic, pos] = cells;
      const meaning = cells.slice(3).join('\t');
      if (!word || !meaning) continue;
      const key = word.toLowerCase();
      if (ecdict.map.has(key)) continue;
      ecdict.map.set(key, {
        word,
        phonetic: phonetic || undefined,
        pos: pos || undefined,
        meaning,
      });
    }
    const formsRes = await fetch(`${base}dict/ecdict-forms.tsv`);
    if (formsRes.ok) {
      const ftext = await formsRes.text();
      for (const line of ftext.split('\n')) {
        const idx = line.indexOf('\t');
        if (idx <= 0) continue;
        ecdict.forms.set(line.slice(0, idx), line.slice(idx + 1).trim());
      }
    }
    ecdict.status = 'ready';
  } catch {
    ecdict.status = 'error';
  }
  emitEcdict();
}

export function ensureEcdict(): Promise<void> {
  if (ecdict.status !== 'idle') return ecdictPromise ?? Promise.resolve();
  ecdict.status = 'loading';
  ecdictPromise = loadEcdict();
  return ecdictPromise;
}

export function subscribeEcdict(listener: () => void): () => void {
  ecdictListeners.add(listener);
  return () => ecdictListeners.delete(listener);
}

export function getEcdictVersion(): number {
  return ecdict.version;
}

export function getEcdictStatus(): EcdictStatus {
  return ecdict.status;
}

const IRREGULAR: Record<string, string> = {
  am: 'be', is: 'be', are: 'be', was: 'be', were: 'be', been: 'be', being: 'be',
  has: 'have', had: 'have', having: 'have', does: 'do', did: 'do', done: 'do', doing: 'do',
  went: 'go', gone: 'go', goes: 'go', saw: 'see', seen: 'see', took: 'take', taken: 'take',
  made: 'make', said: 'say', got: 'get', gotten: 'get', came: 'come', knew: 'know', known: 'know',
  thought: 'think', felt: 'feel', found: 'find', gave: 'give', given: 'give', left: 'leave',
  lost: 'lose', met: 'meet', paid: 'pay', ran: 'run', sat: 'sit', spoke: 'speak', spoken: 'speak',
  stood: 'stand', told: 'tell', wrote: 'write', written: 'write', ate: 'eat', eaten: 'eat',
  bought: 'buy', brought: 'bring', built: 'build', caught: 'catch', chose: 'choose',
  drove: 'drive', driven: 'drive', fell: 'fall', fallen: 'fall', flew: 'fly', flown: 'fly',
  forgot: 'forget', forgotten: 'forget', grew: 'grow', grown: 'grow', heard: 'hear',
  held: 'hold', kept: 'keep', led: 'lead', meant: 'mean', sent: 'send', sold: 'sell',
  sang: 'sing', sung: 'sing', slept: 'sleep', taught: 'teach', understood: 'understand',
  won: 'win', wore: 'wear', worn: 'wear', children: 'child', men: 'man', women: 'woman',
  better: 'good', best: 'good', worse: 'bad', worst: 'bad', less: 'little',
  halves: 'half', lives: 'life', wives: 'wife', knives: 'knife', leaves: 'leaf',
  "don't": 'do', "doesn't": 'do', "didn't": 'do', "can't": 'can', cannot: 'can',
  "couldn't": 'could', "won't": 'will', "wouldn't": 'would', "shouldn't": 'should',
  "mustn't": 'must', "mightn't": 'might', "isn't": 'be', "aren't": 'be', "wasn't": 'be',
  "weren't": 'be', "i'm": 'be', "haven't": 'have', "hasn't": 'have', "hadn't": 'have',
  "i've": 'have', "you've": 'have', "we've": 'have', "they've": 'have',
  "i'll": 'will', "you'll": 'will', "we'll": 'will', "they'll": 'will',
  "he'll": 'will', "she'll": 'will', "it'll": 'will',
};

function candidateForms(w: string): string[] {
  const out = new Set<string>();
  const add = (s: string) => {
    if (s && s.length >= 2) out.add(s);
  };
  const undouble = (s: string) => {
    const m = s.match(/([bcdfgklmnprstvz])\1$/);
    return m ? s.slice(0, -1) : s;
  };
  if (IRREGULAR[w]) add(IRREGULAR[w]);
  if (w.endsWith("'s")) add(w.slice(0, -2));
  if (w.endsWith("s'")) add(w.slice(0, -2));
  if (w.endsWith('ies')) add(w.slice(0, -3) + 'y');
  if (w.endsWith('ied')) add(w.slice(0, -3) + 'y');
  if (w.endsWith('ier')) add(w.slice(0, -3) + 'y');
  if (w.endsWith('iest')) add(w.slice(0, -4) + 'y');
  if (w.endsWith('es')) {
    add(w.slice(0, -2));
    add(w.slice(0, -1));
  }
  if (w.endsWith('s') && !w.endsWith('ss') && !w.endsWith('us')) add(w.slice(0, -1));
  if (w.endsWith('ed')) {
    const b = w.slice(0, -2);
    add(b);
    add(b + 'e');
    add(undouble(b));
  }
  if (w.endsWith('ing')) {
    const b = w.slice(0, -3);
    add(b);
    add(b + 'e');
    add(undouble(b));
  }
  if (w.endsWith('ily')) add(w.slice(0, -3) + 'y');
  if (w.endsWith('ly')) {
    const b = w.slice(0, -2);
    add(b);
    add(b + 'e');
  }
  if (w.endsWith('er')) {
    const b = w.slice(0, -2);
    add(b);
    add(b + 'e');
    add(undouble(b));
  }
  if (w.endsWith('est')) {
    const b = w.slice(0, -3);
    add(b);
    add(b + 'e');
    add(undouble(b));
  }
  out.delete(w);
  return [w, ...out];
}

function lookupEcdict(form: string): DictEntry | undefined {
  if (ecdict.map.size === 0) return undefined;
  const direct = ecdict.map.get(form);
  if (direct) return direct;
  const lemma = ecdict.forms.get(form);
  if (lemma) return ecdict.map.get(lemma);
  return undefined;
}

function lookupSingle(clean: string, userMap: Map<string, DictEntry>, state: AppState): DictEntry | undefined {
  const forms = candidateForms(clean);
  for (const f of forms) {
    const hit = BASE_MAP[f] ?? userMap.get(f);
    if (hit) return hit;
  }
  for (const f of forms) {
    const hit = BASIC_MAP[f];
    if (hit) return hit;
  }
  for (const f of forms) {
    const hit = lookupEcdict(f);
    if (hit) return hit;
  }
  for (const f of forms) {
    const v = state.vocab[f];
    if (v) return { word: v.word, phonetic: v.phonetic, pos: v.pos, meaning: v.meaning };
  }
  return undefined;
}

export function lookupWord(raw: string, state: AppState): DictEntry | undefined {
  const clean = raw.toLowerCase().replace(/[’‘`]/g, "'").replace(/^[^a-z]+|[^a-z]+$/g, '');
  if (!clean) return undefined;
  const userMap = new Map(state.userWords.map((w) => [w.word.toLowerCase(), w]));
  const direct = lookupSingle(clean, userMap, state);
  if (direct) return direct;
  if (clean.includes('-')) {
    for (const part of clean.split('-')) {
      if (!part) continue;
      const hit = lookupSingle(part, userMap, state);
      if (hit) return hit;
    }
  }
  return undefined;
}

export function isBuiltinWord(word: string): boolean {
  return !!BASE_MAP[word.toLowerCase()];
}
