import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getDayLog, useStore } from '../store';
import { BUILTIN_WORDS } from '../data/words';
import { dueCards, pendingNewCards } from '../lib/daily';
import { createNewCard, intervalPreview, schedule } from '../lib/srs';
import { speak } from '../lib/tts';
import type { AppState, Card, DictEntry, Rating } from '../types';
import { Icon } from '../components/Icon';
import { SpeakerButton } from '../components/SpeakerButton';

type Mode = 'auto' | 'new' | 'review';

interface StudyItem {
  entry: DictEntry;
  card: Card;
  isNew: boolean;
}

const MODE_TITLE: Record<Mode, string> = {
  auto: '今日单词学习',
  new: '学习新词',
  review: '复习到期单词',
};

function cardToEntry(card: Card): DictEntry {
  return { word: card.word, phonetic: card.phonetic, pos: card.pos, meaning: card.meaning, example: card.example };
}

function buildQueue(mode: Mode, state: AppState, bonusNew: boolean): StudyItem[] {
  const now = Date.now();
  const due: StudyItem[] = dueCards(state, now).map((c) => ({ entry: cardToEntry(c), card: c, isNew: false }));
  if (mode === 'review') return due;

  const day = getDayLog(state);
  const remainingTarget = Math.max(0, state.settings.newWordsPerDay - day.newLearned);
  const quota = bonusNew ? 5 : remainingTarget;
  if (quota <= 0) return mode === 'auto' ? due : [];

  const pinned: StudyItem[] = pendingNewCards(state).map((c) => ({ entry: cardToEntry(c), card: c, isNew: true }));
  const pinnedKeys = new Set(pinned.map((p) => p.entry.word.toLowerCase()));
  const fresh: StudyItem[] = [];
  const sources: DictEntry[] = [...state.userWords, ...BUILTIN_WORDS];
  for (const w of sources) {
    const key = w.word.toLowerCase();
    if (state.cards[key] || pinnedKeys.has(key)) continue;
    fresh.push({ entry: w, card: createNewCard(w, now), isNew: true });
  }
  const newItems = [...pinned, ...fresh].slice(0, quota);
  return mode === 'new' ? newItems : [...newItems, ...due];
}

const EMPTY_STATS = { done: 0, newCount: 0, reviewCount: 0, again: 0, hard: 0, good: 0 };

export function WordStudyPage() {
  const { state, applyRating, toast } = useStore();
  const [params] = useSearchParams();
  const modeParam = params.get('mode');
  const mode: Mode = modeParam === 'new' ? 'new' : modeParam === 'review' ? 'review' : 'auto';

  const [queue, setQueue] = useState<StudyItem[]>(() => buildQueue(mode, state, false));
  const [revealed, setRevealed] = useState(false);
  const [stats, setStats] = useState(EMPTY_STATS);

  const current = queue[0] ?? null;
  const currentRef = useRef(current);
  currentRef.current = current;
  const revealedRef = useRef(revealed);
  revealedRef.current = revealed;

  const rate = useCallback(
    (rating: Rating) => {
      const item = currentRef.current;
      if (!item) return;
      applyRating(item.entry, rating);
      const nextCard = schedule(item.card, rating, Date.now());
      setQueue((prev) => {
        if (prev.length === 0) return prev;
        const [head, ...rest] = prev;
        if (rating === 'again') return [...rest, { entry: head.entry, card: nextCard, isNew: false }];
        return rest;
      });
      setStats((s) => ({
        done: s.done + 1,
        newCount: s.newCount + (item.isNew ? 1 : 0),
        reviewCount: s.reviewCount + (item.isNew ? 0 : 1),
        again: s.again + (rating === 'again' ? 1 : 0),
        hard: s.hard + (rating === 'hard' ? 1 : 0),
        good: s.good + (rating === 'good' ? 1 : 0),
      }));
      setRevealed(false);
    },
    [applyRating],
  );

  const rateRef = useRef(rate);
  rateRef.current = rate;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (!currentRef.current) return;
      if (e.key === ' ' || e.code === 'Space') {
        e.preventDefault();
        if (!revealedRef.current) setRevealed(true);
        return;
      }
      if (revealedRef.current) {
        if (e.key === '1') {
          e.preventDefault();
          rateRef.current('again');
        } else if (e.key === '2') {
          e.preventDefault();
          rateRef.current('hard');
        } else if (e.key === '3') {
          e.preventDefault();
          rateRef.current('good');
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const currentWord = current?.entry.word;
  const currentIsNew = current?.isNew;
  const showRound = stats.done;
  useEffect(() => {
    if (!currentWord || !currentIsNew) return;
    if (state.settings.autoSpeak) speak(currentWord, { voiceName: state.settings.ttsVoice });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentWord, currentIsNew, showRound]);

  const remainingNewCandidates = (): StudyItem[] => buildQueue('new', state, true);
  const canBonus = remainingNewCandidates().length > 0;

  const startBonus = () => {
    const items = buildQueue('new', state, true);
    if (items.length === 0) {
      toast('词库里没有更多新词可以学了，去「词库管理」导入自己的词表吧');
      return;
    }
    setQueue(items);
    setStats(EMPTY_STATS);
    setRevealed(false);
  };

  const done = stats.done;
  const remaining = queue.length;
  const pct = done + remaining > 0 ? Math.round((done / (done + remaining)) * 100) : 100;

  const libraryExhausted = (): boolean => {
    const sources: DictEntry[] = [...state.userWords, ...BUILTIN_WORDS];
    return sources.every((w) => !!state.cards[w.word.toLowerCase()]);
  };

  return (
    <div className="page study-page">
      <div className="study-top">
        <Link to="/words" className="back-link">
          <Icon name="arrowLeft" size={16} />
          单词卡片
        </Link>
        <div className="study-top-title">{MODE_TITLE[mode]}</div>
        <div className="study-top-right">
          {current ? `已完成 ${done} · 剩余 ${remaining}` : done > 0 ? '本组完成' : ''}
        </div>
      </div>
      <div className="bar study-bar">
        <i style={{ width: `${pct}%` }} />
      </div>

      {current && (
        <div className="study-stage">
          <div className="study-meta">
            <span className={`pill ${current.isNew ? 'blue' : 'teal'}`}>{current.isNew ? '新词' : '复习'}</span>
            {current.card.stage === 'learning' && <span className="pill amber">刚答错 · 重新巩固</span>}
          </div>
          <div className="study-card card">
            <div className="study-word-row">
              <h1 className="study-word">{current.entry.word}</h1>
              <SpeakerButton text={current.entry.word} size={24} className="icon-btn-lg" />
            </div>
            {current.entry.phonetic && <div className="study-phonetic">{current.entry.phonetic}</div>}
            {revealed ? (
              <>
                <div className="study-divider" />
                <div className="study-meaning">
                  {current.entry.pos && <span className="pos">{current.entry.pos}</span>}
                  {current.entry.meaning}
                </div>
                {current.entry.example && (
                  <div className="study-example">
                    <div className="study-example-en">
                      <span>{current.entry.example.en}</span>
                      <SpeakerButton text={current.entry.example.en} size={15} />
                    </div>
                    <div className="study-example-zh">{current.entry.example.zh}</div>
                  </div>
                )}
              </>
            ) : (
              <button type="button" className="btn btn-primary btn-lg reveal-btn" onClick={() => setRevealed(true)}>
                显示释义
                <kbd>空格</kbd>
              </button>
            )}
          </div>

          {revealed ? (
            <div className="rate-row">
              <button type="button" className="rate-btn again" onClick={() => rate('again')}>
                <span className="rate-label">不认识</span>
                <span className="rate-sub">
                  {intervalPreview(current.card, 'again')} · 键 1
                </span>
              </button>
              <button type="button" className="rate-btn hard" onClick={() => rate('hard')}>
                <span className="rate-label">模糊</span>
                <span className="rate-sub">
                  {intervalPreview(current.card, 'hard')} · 键 2
                </span>
              </button>
              <button type="button" className="rate-btn good" onClick={() => rate('good')}>
                <span className="rate-label">认识</span>
                <span className="rate-sub">
                  {intervalPreview(current.card, 'good')} · 键 3
                </span>
              </button>
            </div>
          ) : (
            <p className="study-hint">先在心里回忆它的意思，再显示释义 · 也可以按空格键</p>
          )}
        </div>
      )}

      {!current && done > 0 && (
        <div className="study-done card">
          <div className="done-icon">
            <Icon name="checkCircle" size={34} />
          </div>
          <h2>本组学习完成</h2>
          <p className="muted">干得不错，记忆就是这样一点点积累起来的。</p>
          <div className="done-grid">
            <div>
              <b>{stats.newCount}</b>
              <span>新学单词</span>
            </div>
            <div>
              <b>{stats.reviewCount}</b>
              <span>复习次数</span>
            </div>
            <div>
              <b>{stats.good}</b>
              <span>认识</span>
            </div>
            <div>
              <b>{stats.hard}</b>
              <span>模糊</span>
            </div>
            <div>
              <b>{stats.again}</b>
              <span>不认识</span>
            </div>
          </div>
          <div className="done-actions">
            {canBonus && (
              <button type="button" className="btn btn-primary" onClick={startBonus}>
                <Icon name="plus" size={15} />
                再加练 5 个新词
              </button>
            )}
            <Link to="/words" className="btn btn-outline">
              返回单词卡片
            </Link>
            <Link to="/" className="btn btn-ghost">
              回到今日学习
            </Link>
          </div>
        </div>
      )}

      {!current && done === 0 && (
        <div className="study-done card">
          <div className="done-icon sky">
            <Icon name={mode === 'review' ? 'checkCircle' : libraryExhausted() ? 'book' : 'sparkles'} size={34} />
          </div>
          {mode === 'review' && (
            <>
              <h2>没有到期需要复习的单词</h2>
              <p className="muted">当前没有到期的复习卡片，去学点新词，或者休息一下吧。</p>
              <div className="done-actions">
                <Link to="/words/study?mode=new" className="btn btn-primary">
                  去学新词
                </Link>
                <Link to="/words" className="btn btn-outline">
                  返回单词卡片
                </Link>
              </div>
            </>
          )}
          {mode === 'new' && libraryExhausted() && (
            <>
              <h2>词库里的单词都学完啦</h2>
              <p className="muted">内置词库和自定义词表里的单词都已经进入你的学习计划。可以去「导入词表」添加新单词。</p>
              <div className="done-actions">
                <Link to="/words" className="btn btn-primary">
                  去导入词表
                </Link>
                <Link to="/" className="btn btn-outline">
                  回到今日学习
                </Link>
              </div>
            </>
          )}
          {mode === 'new' && !libraryExhausted() && (
            <>
              <h2>今日新词目标已完成</h2>
              <p className="muted">今天的新词额度已经学完，想多学一点可以继续加练 5 个新词，或者去复习到期单词。</p>
              <div className="done-actions">
                <button type="button" className="btn btn-primary" onClick={startBonus}>
                  <Icon name="plus" size={15} />
                  加练 5 个新词
                </button>
                <Link to="/words/study?mode=review" className="btn btn-outline">
                  去复习
                </Link>
                <Link to="/words" className="btn btn-ghost">
                  返回单词卡片
                </Link>
              </div>
            </>
          )}
          {mode === 'auto' && (
            <>
              <h2>今日单词任务已完成</h2>
              <p className="muted">没有到期的复习，也没有剩余的新词额度。可以加练新词，或者明天再来。</p>
              <div className="done-actions">
                {!libraryExhausted() && (
                  <button type="button" className="btn btn-primary" onClick={startBonus}>
                    <Icon name="plus" size={15} />
                    加练 5 个新词
                  </button>
                )}
                <Link to="/words" className="btn btn-outline">
                  返回单词卡片
                </Link>
                <Link to="/" className="btn btn-ghost">
                  回到今日学习
                </Link>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
