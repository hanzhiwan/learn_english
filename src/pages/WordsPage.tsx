import { useMemo, useState, type ChangeEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useStore } from '../store';
import { Icon } from '../components/Icon';
import { SpeakerButton } from '../components/SpeakerButton';
import { BUILTIN_WORDS } from '../data/words';
import { cardStatus, formatDueIn } from '../lib/srs';
import { computeDailyTasks, pendingNewCards } from '../lib/daily';
import { parseWordList } from '../lib/text';
import type { DictEntry } from '../types';

type Tab = 'plan' | 'library' | 'import';
type Filter = 'all' | 'new' | 'learning' | 'review' | 'mastered';

const TONE_CLASS: Record<string, string> = {
  new: 'blue',
  learning: 'amber',
  review: 'teal',
  mastered: 'green',
};

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: '全部' },
  { key: 'new', label: '待学习' },
  { key: 'learning', label: '学习中' },
  { key: 'review', label: '复习中' },
  { key: 'mastered', label: '已掌握' },
];

export function WordsPage() {
  const { state, addToDeck, removeCard, importWords } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab: Tab =
    searchParams.get('tab') === 'library' ? 'library' : searchParams.get('tab') === 'import' ? 'import' : 'plan';
  const setTab = (next: Tab) => {
    setSearchParams(next === 'plan' ? {} : { tab: next }, { replace: true });
  };
  const [planQuery, setPlanQuery] = useState('');
  const [planFilter, setPlanFilter] = useState<Filter>('all');
  const [libQuery, setLibQuery] = useState('');
  const [importText, setImportText] = useState('');
  const [importResult, setImportResult] = useState<{ ok: boolean; message: string; badLines: string[] } | null>(null);

  const tasks = useMemo(() => computeDailyTasks(state), [state]);
  const pendingNew = useMemo(() => pendingNewCards(state), [state]);

  const cards = useMemo(() => {
    const rank: Record<string, number> = { new: 0, learning: 1, review: 2, mastered: 3 };
    return Object.values(state.cards).sort((a, b) => {
      const diff = rank[cardStatus(a).tone] - rank[cardStatus(b).tone];
      return diff !== 0 ? diff : a.due - b.due;
    });
  }, [state.cards]);

  const filteredCards = useMemo(() => {
    const q = planQuery.trim().toLowerCase();
    return cards.filter((c) => {
      if (planFilter !== 'all' && cardStatus(c).tone !== planFilter) return false;
      if (!q) return true;
      return c.word.toLowerCase().includes(q) || c.meaning.toLowerCase().includes(q);
    });
  }, [cards, planQuery, planFilter]);

  const allWords = useMemo(() => {
    const list: { entry: DictEntry; custom: boolean }[] = [
      ...state.userWords.map((entry) => ({ entry, custom: true })),
      ...BUILTIN_WORDS.map((entry) => ({ entry, custom: false })),
    ];
    return list;
  }, [state.userWords]);

  const filteredLib = useMemo(() => {
    const q = libQuery.trim().toLowerCase();
    if (!q) return allWords;
    return allWords.filter((w) => w.entry.word.toLowerCase().includes(q) || w.entry.meaning.toLowerCase().includes(q));
  }, [allWords, libQuery]);

  const now = Date.now();

  const handleRemove = (word: string) => {
    if (!window.confirm(`确定把「${word}」移出学习计划吗？学习进度也会一并清除。`)) return;
    removeCard(word);
  };

  const handleImport = () => {
    const parsed = parseWordList(importText);
    const badLines = parsed.errors.filter((e) => e !== '__empty__');
    if (parsed.errors.includes('__empty__') || parsed.items.length === 0) {
      setImportResult({
        ok: false,
        message: '没有解析出有效的单词，请先粘贴或上传词表，并检查格式。',
        badLines,
      });
      return;
    }
    const res = importWords(
      parsed.items.map((it) => ({ word: it.word, phonetic: it.phonetic, pos: it.pos, meaning: it.meaning })),
    );
    const parts: string[] = [`成功导入 ${res.added} 个新词`];
    if (res.skipped > 0) parts.push(`跳过 ${res.skipped} 个已存在的词`);
    if (badLines.length > 0) parts.push(`${badLines.length} 行无法识别`);
    let message = parts.join('，') + '。';
    if (res.added > 0) message += '阅读文章时点这些词就会显示你导入的释义；它们也存入了「词库浏览」，可以按需加入学习计划。';
    setImportResult({ ok: res.added > 0, message, badLines });
    if (res.added > 0) setImportText('');
  };

  const onFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    file.text().then((text) => {
      setImportText(text);
      setImportResult(null);
    });
    e.target.value = '';
  };

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>单词卡片</h1>
          <p className="page-sub">间隔重复记忆：认识的多隔几天再见，不认识的很快重新出现。</p>
        </div>
      </div>

      <section className="card word-summary">
        <div className="ws-stats">
          <div className="ws-stat">
            <span className="ws-num">
              {tasks.newWords.done}
              <i>/{tasks.newWords.target}</i>
            </span>
            <span className="ws-label">今日新词</span>
          </div>
          <div className="ws-stat">
            <span className="ws-num">{tasks.dueCount}</span>
            <span className="ws-label">到期复习</span>
          </div>
          <div className="ws-stat">
            <span className="ws-num">{pendingNew.length}</span>
            <span className="ws-label">计划待学</span>
          </div>
          <div className="ws-stat">
            <span className="ws-num">{cards.length}</span>
            <span className="ws-label">计划总词数</span>
          </div>
        </div>
        <div className="ws-actions">
          <Link to="/words/study?mode=auto" className="btn btn-primary">
            <Icon name="play" size={15} />
            开始今日学习
          </Link>
          <Link to="/words/study?mode=review" className="btn btn-outline">
            只复习到期
          </Link>
          <Link to="/words/study?mode=new" className="btn btn-outline">
            只学新词
          </Link>
        </div>
      </section>

      <div className="tabs">
        <button type="button" className={`tab${tab === 'plan' ? ' active' : ''}`} onClick={() => setTab('plan')}>
          学习计划 <span>{cards.length}</span>
        </button>
        <button type="button" className={`tab${tab === 'library' ? ' active' : ''}`} onClick={() => setTab('library')}>
          词库浏览 <span>{allWords.length}</span>
        </button>
        <button type="button" className={`tab${tab === 'import' ? ' active' : ''}`} onClick={() => setTab('import')}>
          导入词表
        </button>
      </div>

      {tab === 'plan' && (
        <section className="card">
          <div className="toolbar">
            <div className="search-box">
              <Icon name="search" size={16} />
              <input
                type="text"
                placeholder="搜索计划中的单词或释义…"
                value={planQuery}
                onChange={(e) => setPlanQuery(e.target.value)}
              />
            </div>
            <div className="chip-row">
              {FILTERS.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  className={`chip${planFilter === f.key ? ' active' : ''}`}
                  onClick={() => setPlanFilter(f.key)}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {cards.length === 0 ? (
            <div className="empty-block">
              <Icon name="cards" size={30} />
              <h3>学习计划里还没有单词</h3>
              <p className="muted">直接开始学习，系统会自动从词库中抽取新词；也可以在「词库浏览」里挑选单词加入计划。</p>
              <div className="done-actions">
                <Link to="/words/study?mode=auto" className="btn btn-primary">
                  开始今日学习
                </Link>
                <button type="button" className="btn btn-outline" onClick={() => setTab('library')}>
                  去词库挑选
                </button>
              </div>
            </div>
          ) : filteredCards.length === 0 ? (
            <div className="empty-block">
              <p className="muted">没有符合筛选条件的单词。</p>
            </div>
          ) : (
            <ul className="word-list">
              {filteredCards.map((c) => {
                const status = cardStatus(c);
                return (
                  <li key={c.word} className="word-row">
                    <div className="word-main">
                      <div className="word-line">
                        <span className="word-text">{c.word}</span>
                        {c.phonetic && <span className="word-phonetic">{c.phonetic}</span>}
                        <SpeakerButton text={c.word} size={15} />
                        <span className={`pill ${TONE_CLASS[status.tone]}`}>{status.label}</span>
                        {c.source === 'import' && <span className="pill gray">自定义</span>}
                      </div>
                      <div className="word-meaning">
                        {c.pos && <span className="pos">{c.pos}</span>}
                        {c.meaning}
                      </div>
                      <div className="word-meta">
                        {c.stage === 'new'
                          ? '加入计划后等待学习'
                          : c.due <= now
                            ? '现在已经到期，可以复习'
                            : `下次复习：${formatDueIn(c.due - now)}`}
                        {c.stage === 'review' && ` · 当前间隔 ${c.interval} 天 · 难度系数 ${c.ease.toFixed(2)}`}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="icon-btn danger"
                      title="移出学习计划"
                      onClick={() => handleRemove(c.word)}
                    >
                      <Icon name="trash" size={16} />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}

      {tab === 'library' && (
        <section className="card">
          <div className="toolbar">
            <div className="search-box">
              <Icon name="search" size={16} />
              <input
                type="text"
                placeholder="搜索词库单词或释义…"
                value={libQuery}
                onChange={(e) => setLibQuery(e.target.value)}
              />
            </div>
            <span className="muted toolbar-note">
              共 {allWords.length} 词（内置 {BUILTIN_WORDS.length} · 自定义 {state.userWords.length}）
            </span>
          </div>
          {filteredLib.length === 0 ? (
            <div className="empty-block">
              <p className="muted">没有找到匹配的单词。</p>
            </div>
          ) : (
            <ul className="word-list">
              {filteredLib.map(({ entry, custom }) => {
                const key = entry.word.toLowerCase();
                const inPlan = !!state.cards[key];
                return (
                  <li key={`${custom ? 'u' : 'b'}-${key}`} className="word-row compact">
                    <div className="word-main">
                      <div className="word-line">
                        <span className="word-text">{entry.word}</span>
                        {entry.phonetic && <span className="word-phonetic">{entry.phonetic}</span>}
                        <SpeakerButton text={entry.word} size={15} />
                        {custom && <span className="pill indigo">自定义</span>}
                      </div>
                      <div className="word-meaning">
                        {entry.pos && <span className="pos">{entry.pos}</span>}
                        {entry.meaning}
                      </div>
                    </div>
                    {inPlan ? (
                      <span className="pill green">已在计划</span>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-soft btn-sm"
                        onClick={() => addToDeck(entry, custom ? 'import' : 'builtin')}
                      >
                        <Icon name="plus" size={14} />
                        加入计划
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}

      {tab === 'import' && (
        <section className="card import-card">
          <h2 className="card-title">导入自己的词表 / 单词解析</h2>
          <p className="muted">
            导入的单词会进入「词库浏览」，并且<strong>优先用于阅读文章时的点词查义</strong>，也可以按需加入学习计划。支持粘贴或上传
            .txt / .csv / .json 文件。
          </p>
          <div className="import-formats">
            <div>
              <span className="import-format-name">文本 / CSV</span>
              <span className="muted">每行一个单词：</span>
              <code>word,释义</code>、<code>word&lt;Tab&gt;释义</code>、<code>word /音标/ 词性 释义</code>
            </div>
            <div>
              <span className="import-format-name">JSON</span>
              <span className="muted">对象数组或词-释义映射：</span>
              <code>{'[{"word":"apple","phonetic":"/ˈæpl/","pos":"n.","meaning":"苹果"}]'}</code> 或{' '}
              <code>{'{"apple":"苹果"}'}</code>
            </div>
          </div>
          <div className="import-grid">
            <label className="file-pick">
              <Icon name="upload" size={16} />
              选择 .txt / .csv / .json 文件
              <input type="file" accept=".txt,.csv,.json,text/plain,text/csv,application/json" onChange={onFile} />
            </label>
            <span className="muted">或直接粘贴到下方文本框</span>
          </div>
          <textarea
            className="textarea"
            rows={10}
            placeholder={'abandon /əˈbændən/ v. 放弃；抛弃\nability,能力\nbenefit\tn. 好处；v. 有益于\n{"serendipity": "意外发现珍奇事物的运气"}'}
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
          />
          <div className="import-actions">
            <button type="button" className="btn btn-primary" onClick={handleImport} disabled={!importText.trim()}>
              <Icon name="upload" size={15} />
              解析并导入
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                setImportText('');
                setImportResult(null);
              }}
            >
              清空
            </button>
          </div>
          {importResult && (
            <div className={`import-result ${importResult.ok ? 'ok' : 'bad'}`}>
              <div>{importResult.message}</div>
              {importResult.badLines.length > 0 && (
                <div className="import-bad">
                  无法识别的行：
                  <code>{importResult.badLines.slice(0, 6).join(' | ')}</code>
                  {importResult.badLines.length > 6 && ` 等 ${importResult.badLines.length} 行`}
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
