import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'scripts', '.cache', 'ecdict.csv');
const OUT_DIR = path.join(ROOT, 'public', 'dict');
const OUT_DICT = path.join(OUT_DIR, 'ecdict.tsv');
const OUT_FORMS = path.join(OUT_DIR, 'ecdict-forms.tsv');
const LICENSE_SRC = path.join(ROOT, 'scripts', '.cache', 'ECDICT-LICENSE.txt');
const LICENSE_OUT = path.join(OUT_DIR, 'LICENSE-ECDICT.txt');
// Source: ECDICT (https://github.com/skywind3000/ECDICT, MIT), 2022 snapshot
// distributed in npm package ecdict@0.0.4 (https://www.npmjs.com/package/ecdict).
// The tarball was verified against the npm registry sha512/shasum before extraction.
const EXPECTED_BLOB_SHA = 'ec19285744cc24443727dc9cdf75be66a28ca489';
const EXPECTED_SIZE = 65936699;
const EXPECTED_HEADER = 'word,phonetic,definition,translation,pos,collins,oxford,tag,bnc,frq,exchange,detail,audio';

const BOOL = new Set(process.argv.slice(2));
const SCAN_ONLY = BOOL.has('--scan');
const STATS_ONLY = BOOL.has('--stats');

function gitBlobSha(buf) {
  return crypto.createHash('sha1').update(`blob ${buf.length}\0`).update(buf).digest('hex');
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n') {
      row.push(field);
      field = '';
      rows.push(row);
      row = [];
    } else if (ch === '\r') {
      // skip
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

const SUSPICIOUS = [
  ['html-tag', /<\s*\/?\s*(?:script|iframe|object|embed|svg|img|link|meta|style|form|input|base|body|html)\b/i],
  ['js-scheme', /(?:javascript|vbscript|data)\s*:\s*(?:text\/html|application|[\w+/]*;)/i],
  ['event-handler', /\bon(?:error|load|click|mouseover|mouseenter|focus|blur|submit|change|input|keydown|keyup)\s*=/i],
  ['eval', /\beval\s*\(/i],
  ['dom-api', /\b(?:document\.(?:cookie|write|location|createElement)|window\.location|innerHTML|outerHTML|XMLHttpRequest)\b/i],
  ['shell', /\b(?:child_process|powershell|cmd\.exe|os\.system|subprocess|base64_decode|\/bin\/(?:sh|bash)|rm\s+-rf)\b/i],
  ['src-attr', /\b(?:src|href)\s*=\s*["']?\s*(?:javascript|data|http)/i],
  ['template-inject', /\{\{.*?\}\}|\$\{.*?\}/],
];
const BIDI_RE = /[\u202a-\u202e\u2066-\u2069]/;
const CONTROL_RE = /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/;
const LONG_FIELD = 4000;

function scanText(text) {
  const findings = [];
  const add = (type, sample) => {
    findings.push({ type, sample: sample.slice(0, 120).replace(/\s+/g, ' ') });
  };
  const nulCount = (text.match(/\x00/g) || []).length;
  if (nulCount) add(`nul-bytes x${nulCount}`, 'binary NUL present');
  for (const [name, re] of SUSPICIOUS) {
    const g = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g');
    let m;
    let count = 0;
    while ((m = g.exec(text))) {
      count++;
      if (count <= 3) add(`${name} x?`, `@${m.index}: ${text.slice(Math.max(0, m.index - 40), m.index + 80)}`);
      if (count > 50) break;
    }
    if (count) findings.push({ type: `${name}-total`, sample: `matches=${count}` });
  }
  const ctrl = text.match(new RegExp(CONTROL_RE.source, 'g'));
  if (ctrl) {
    const set = [...new Set(ctrl.map((c) => c.charCodeAt(0).toString(16)))];
    findings.push({ type: `control-chars x${ctrl.length}`, sample: `code points: ${set.join(',')}` });
  }
  const bidi = text.match(new RegExp(BIDI_RE.source, 'g'));
  if (bidi) findings.push({ type: `bidi-overrides x${bidi.length}`, sample: 'bidi control chars present' });
  return findings;
}

function scanLongFields(rows, header) {
  const long = [];
  const formula = { count: 0, samples: [] };
  const controlFields = { count: 0, samples: [] };
  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    for (let c = 0; c < row.length; c++) {
      const v = row[c];
      if (v.length > LONG_FIELD) long.push({ row: r, col: header[c] ?? c, len: v.length, sample: v.slice(0, 80) });
      const t = v.trim();
      if (c === 3 || c === 2) {
        if (/^[=+@]/.test(t) || /^-\s*[A-Z0-9]/.test(t)) {
          formula.count++;
          if (formula.samples.length < 3) formula.samples.push(`row ${r} [${v.slice(0, 60)}]`);
        }
      }
      if (CONTROL_RE.test(v)) {
        controlFields.count++;
        if (controlFields.samples.length < 3) controlFields.samples.push(`row ${r} col ${header[c] ?? c}: ${JSON.stringify(v.slice(0, 60))}`);
      }
    }
  }
  return { long, formula, controlFields };
}

function main() {
  if (!fs.existsSync(SRC)) {
    console.error('missing source csv:', SRC);
    process.exit(1);
  }
  const buf = fs.readFileSync(SRC);
  console.log(`source: ${SRC}`);
  console.log(`size: ${buf.length} (expected ${EXPECTED_SIZE}) => ${buf.length === EXPECTED_SIZE ? 'OK' : 'MISMATCH'}`);
  const sha = gitBlobSha(buf);
  console.log(`git blob sha1: ${sha} (expected ${EXPECTED_BLOB_SHA}) => ${sha === EXPECTED_BLOB_SHA ? 'OK' : 'MISMATCH'}`);
  if (buf.length !== EXPECTED_SIZE || sha !== EXPECTED_BLOB_SHA) {
    console.error('integrity check failed: refusing to process');
    process.exit(2);
  }
  const text = buf.toString('utf8');
  const roundTrip = Buffer.from(text, 'utf8').length;
  console.log(`utf8 decode valid: ${roundTrip === buf.length}`);

  console.log('\n== text-level security scan ==');
  const findings = scanText(text);
  if (findings.length === 0) console.log('no suspicious patterns found');
  for (const f of findings) console.log(`- [${f.type}] ${f.sample}`);

  const t0 = Date.now();
  const rows = parseCsv(text);
  console.log(`\nparsed rows: ${rows.length} in ${Date.now() - t0}ms`);
  const header = rows[0];
  console.log('header:', header.join(','));
  if (header.join(',') !== EXPECTED_HEADER) {
    console.error('unexpected header');
    process.exit(3);
  }
  if (rows.length < 500000) {
    console.error('unexpectedly few rows');
    process.exit(3);
  }
  console.log('\n== field-level security scan ==');
  const fsScan = scanLongFields(rows, header);
  console.log(`long fields (>${LONG_FIELD} chars): ${fsScan.long.length}`);
  for (const f of fsScan.long.slice(0, 5)) console.log(`  row ${f.row} col ${f.col} len=${f.len} ${f.sample}`);
  console.log(`formula-like translation/definition fields: ${fsScan.formula.count}`);
  for (const s of fsScan.formula.samples) console.log(`  ${s}`);
  console.log(`fields with control chars: ${fsScan.controlFields.count}`);
  for (const s of fsScan.controlFields.samples) console.log(`  ${s}`);

  if (SCAN_ONLY) {
    console.log('\nscan-only mode, exiting');
    return;
  }

  // column indices
  const I = Object.fromEntries(header.map((h, i) => [h, i]));
  const stats = {
    total: rows.length - 1,
    wordOk: 0,
    lowerWord: 0,
    transNonEmpty: 0,
    tags: {},
    examUnion: 0,
    bncFrq: {},
    union: 0,
  };
  const EXAM = ['zk', 'gk', 'cet4', 'cet6', 'ky', 'toefl', 'ielts', 'gre'];
  const BNC_CUTS = [5000, 10000, 15000, 20000, 25000, 30000];
  const WORD_RE = /^[A-Za-z][A-Za-z'-]*$/;
  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    if (row.length <= I.frq) continue;
    const word = row[I.word];
    const translation = row[I.translation];
    if (!WORD_RE.test(word)) continue;
    stats.wordOk++;
    if (word === word.toLowerCase()) stats.lowerWord++;
    if (translation && translation.trim()) stats.transNonEmpty++;
    const tags = (row[I.tag] || '').split(/\s+/).filter(Boolean);
    for (const t of tags) stats.tags[t] = (stats.tags[t] || 0) + 1;
    const isExam = tags.some((t) => EXAM.includes(t));
    if (isExam) stats.examUnion++;
    const bnc = Number(row[I.bnc]) || 0;
    const frq = Number(row[I.frq]) || 0;
    const rank = Math.min(bnc || Infinity, frq || Infinity);
    for (const cut of BNC_CUTS) {
      if (rank <= cut) stats.bncFrq[cut] = (stats.bncFrq[cut] || 0) + 1;
    }
    const hasCjk = /[\u4e00-\u9fff]/.test(translation);
    if (isExam || (rank <= 20000 && hasCjk)) stats.union++;
  }
  console.log('\n== selection stats ==');
  console.log(JSON.stringify(stats, null, 2));

  if (STATS_ONLY) return;

  const get = (row, name) => row[I[name]] ?? '';
  const POS_LEAD_RE = /^((?:(?:n|v|vt|vi|adj|adv|a|ad|prep|conj|pron|num|art|int|interj|aux|abbr|pl|pref|suf)\.\s*)+)/i;
  const CLEAN_RE = /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g;

  function cleanTranslation(trans) {
    const lines = trans
      .split(/\r?\n|\\r\\n|\\n|\\r/)
      .map((l) => l.replace(/\t/g, ' ').replace(/\s+/g, ' ').trim())
      .filter(Boolean)
      .filter((l) => !/^\[网络\]/.test(l))
      .filter((l) => !/^[=+@]/.test(l))
      .filter((l) => !/<\s*\/?\s*[a-z]/i.test(l));
    const kept = [];
    let len = 0;
    for (const l of lines) {
      if (kept.length >= 4) break;
      if (len + l.length > 160 && kept.length > 0) break;
      kept.push(l);
      len += l.length;
    }
    return kept;
  }

  function cleanPhonetic(ph) {
    let p = (ph || '').trim().replace(CLEAN_RE, '');
    if (!p) return '';
    p = p
      .replace(/^\/+|\/+$/g, '')
      .replace(/\u04d9/g, '\u0259')
      .replace(/:/g, '\u02d0')
      .replace(/'/g, '\u02c8')
      .replace(/,/g, '\u02cc');
    if (p.length > 60) return '';
    return `/${p}/`;
  }

  function pickRank(row) {
    const bnc = Number(get(row, 'bnc')) || 0;
    const frq = Number(get(row, 'frq')) || 0;
    return Math.min(bnc || Infinity, frq || Infinity);
  }

  const selected = [];
  const selectedWords = new Set();
  const variantRows = new Map();
  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    if (row.length <= I.frq) continue;
    const word = get(row, 'word');
    const translation = get(row, 'translation');
    if (!WORD_RE.test(word)) continue;
    if (!/[\u4e00-\u9fff]/.test(translation)) continue;
    if (/[<>]/.test(word)) continue;
    const tags = get(row, 'tag').split(/\s+/).filter(Boolean);
    const isExam = tags.some((t) => EXAM.includes(t));
    const rank = pickRank(row);
    const isCommon = rank <= 25000;
    const isCapitalized = word !== word.toLowerCase();
    if (isCapitalized && !isExam && rank > 8000) continue;
    if (!isExam && !isCommon) continue;
    const exchange = get(row, 'exchange');
    const cleanTrans = cleanTranslation(translation);
    if (cleanTrans.length === 0) continue;
    if (exchange.split('/').some((p) => p.startsWith('0:'))) {
      variantRows.set(word.toLowerCase(), exchange);
      continue;
    }
    const phonetic = cleanPhonetic(get(row, 'phonetic'));
    let pos = '';
    let meaningLines = cleanTrans;
    const first = cleanTrans[0];
    const m = first.match(POS_LEAD_RE);
    if (m) {
      const candidate = m[1].trim().replace(/\s*\.\s*/g, '. ');
      const rest = first.slice(m[1].length).trim();
      if (rest) {
        pos = candidate.trim();
        meaningLines = [rest, ...cleanTrans.slice(1)];
      }
    }
    let meaning = meaningLines
      .join('；')
      .replace(/\t/g, ' ')
      .replace(CLEAN_RE, '')
      .replace(/\s+/g, ' ')
      .replace(/<<\s*/g, '《')
      .replace(/\s*>>/g, '》')
      .replace(/</g, '〈')
      .replace(/>/g, '〉')
      .replace(/,\s*/g, '，')
      .replace(/;\s*/g, '；')
      .replace(/；+/g, '；')
      .trim();
    if (!meaning) continue;
    if (meaning.length > 200) meaning = meaning.slice(0, 200) + '…';
    if (/<\s*\/?\s*[a-z]/i.test(meaning)) continue;
    selected.push({ word, phonetic, pos, meaning, rank, exchange });
    selectedWords.add(word.toLowerCase());
  }

  // lemma forms from kept entries' exchange: p(past) d(done) i(ing) 3(third) r(comp) t(super) s(plural)
  const forms = new Map();
  const FORM_KEYS = new Set(['p', 'd', 'i', '3', 'r', 't', 's']);
  for (const e of selected) {
    for (const part of e.exchange.split('/')) {
      const idx = part.indexOf(':');
      if (idx <= 0) continue;
      const k = part.slice(0, idx);
      if (!FORM_KEYS.has(k)) continue;
      const v = part.slice(idx + 1).trim();
      if (!/^[A-Za-z]{2,}$/.test(v)) continue;
      const lc = v.toLowerCase();
      if (lc === e.word.toLowerCase()) continue;
      if (selectedWords.has(lc)) continue;
      if (!forms.has(lc)) forms.set(lc, e.word.toLowerCase());
    }
  }

  selected.sort((a, b) => a.rank - b.rank || a.word.localeCompare(b.word));
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const dictLines = selected.map((e) => `${e.word}\t${e.phonetic}\t${e.pos}\t${e.meaning}`);
  fs.writeFileSync(OUT_DICT, dictLines.join('\n') + '\n', 'utf8');
  const formLines = [...forms.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([f, l]) => `${f}\t${l}`);
  fs.writeFileSync(OUT_FORMS, formLines.join('\n') + '\n', 'utf8');
  if (fs.existsSync(LICENSE_SRC)) fs.copyFileSync(LICENSE_SRC, LICENSE_OUT);

  console.log('\n== build result ==');
  console.log(`dict entries: ${selected.length} -> ${OUT_DICT} (${(fs.statSync(OUT_DICT).size / 1024).toFixed(1)} KiB)`);
  console.log(`lemma forms: ${forms.size} (variant rows seen: ${variantRows.size}) -> ${OUT_FORMS} (${(fs.statSync(OUT_FORMS).size / 1024).toFixed(1)} KiB)`);
  console.log('samples:');
  for (const e of selected.slice(0, 5)) console.log(`  ${e.word} | ${e.phonetic} | ${e.pos} | ${e.meaning.slice(0, 60)}`);
  for (const w of ['quokka', 'eucalyptus', 'zephyr', 'campsite', 'soften', 'arise', 'study']) {
    const hit = selected.find((e) => e.word.toLowerCase() === w);
    console.log(`  check ${w}: ${hit ? `${hit.phonetic} ${hit.pos} ${hit.meaning.slice(0, 50)}` : 'MISS'}`);
  }
}

main();
