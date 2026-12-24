import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { getDayLog, useStore } from '../store';
import { LISTENING_ITEMS, LISTENING_SETS, type ListeningItem } from '../data/listening';
import { compareSentences, type DiffResult } from '../lib/text';
import { speak } from '../lib/tts';
import { Icon } from '../components/Icon';
import { SpeakerButton } from '../components/SpeakerButton';

type Phase = 'home' | 'session' | 'summary';
type Origin =
  | { kind: 'daily' }
  | { kind: 'set'; setId: string }
  | { kind: 'mistakes' }
  | { kind: 'wrong'; items: ListeningItem[] };

interface Session {
  title: string;
  items: ListeningItem[];
}

interface Result {
  item: ListeningItem;
  input: string;
  diff: DiffResult;
}

const SPEEDS = [0.7, 0.85, 1.0];
const MAX_MISTAKE_REVIEW = 20;

export function DictationPage() {
  const { state, recordDictation, toast } = useStore();
  const [phase, setPhase] = useState<Phase>('home');
  const [origin, setOrigin] = useState<Origin | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [index, setIndex] = useState(0);
  const [input, setInput] = useState('');
  const [checked, setChecked] = useState<Result | null>(null);
  const [results, setResults] = useState<Result[]>([]);
  const [rate, setRate] = useState(0.85);
  const rateRef = useRef(rate);
  rateRef.current = rate;
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const day = getDayLog(state);
  const target = state.settings.dictationPerDay;
  const todayIds = useMemo(() => new Set(day.dictationIds), [day.dictationIds]);

  const mistakeItems = useMemo(() => {
    const map = new Map(LISTENING_ITEMS.map((i) => [i.id, i] as const));
    return Object.values(state.mistakes)
      .sort((a, b) => b.lastAt - a.lastAt)
      .map((m) => map.get(m.itemId))
      .filter((x): x is ListeningItem => !!x);
  }, [state.mistakes]);

  const mistakeItemsRef = useRef(mistakeItems);
  mistakeItemsRef.current = mistakeItems;

  const runOrigin = (next: Origin) => {
    let items: ListeningItem[] = [];
    let title = '听写练习';
    if (next.kind === 'daily') {
      const doneIds = new Set(getDayLog(state).dictationIds);
      const remaining = LISTENING_ITEMS.filter((i) => !doneIds.has(i.id));
      const shortfall = target - doneIds.size;
      const need = shortfall > 0 ? shortfall : target;
      items = remaining.length > 0 ? remaining.slice(0, need) : LISTENING_ITEMS.slice(0, target);
      title = '今日听写';
    } else if (next.kind === 'set') {
      const set = LISTENING_SETS.find((s) => s.id === next.setId);
      items = LISTENING_ITEMS.filter((i) => i.setId === next.setId);
      title = set ? set.name : '分组练习';
    } else if (next.kind === 'mistakes') {
      items = mistakeItemsRef.current.slice(0, MAX_MISTAKE_REVIEW);
      title = '错句重练';
    } else {
      items = next.items;
      title = '错句重练';
    }
    if (items.length === 0) {
      toast('没有可以练习的句子');
      return;
    }
    setOrigin(next);
    setSession({ title, items });
    setIndex(0);
    setInput('');
    setChecked(null);
    setResults([]);
    setPhase('session');
  };

  const currentItem = session?.items[index] ?? null;

  useEffect(() => {
    if (phase !== 'session' || !session || checked) return;
    const item = session.items[index];
    if (inputRef.current) inputRef.current.focus();
    if (item && state.settings.autoSpeak) {
      speak(item.en, { rate: rateRef.current, voiceName: state.settings.ttsVoice });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, session, index, checked]);

  const replay = () => {
    if (!currentItem) return;
    speak(currentItem.en, { rate, voiceName: state.settings.ttsVoice });
  };

  const submit = () => {
    if (!currentItem || checked) return;
    if (!input.trim()) {
      toast('先写下你听到的内容，再提交核对');
      return;
    }
    const diff = compareSentences(input, currentItem.en);
    recordDictation(currentItem.id, diff.exact);
    const res: Result = { item: currentItem, input, diff };
    setChecked(res);
    setResults((prev) => [...prev, res]);
  };

  const next = () => {
    if (!session) return;
    if (index + 1 >= session.items.length) {
      setPhase('summary');
      return;
    }
    setIndex((i) => i + 1);
    setInput('');
    setChecked(null);
  };

  const onInputKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== 'Enter') return;
    if (e.shiftKey || e.nativeEvent.isComposing) return;
    e.preventDefault();
    if (checked) next();
    else submit();
  };

  const doneToday = day.dictationIds.length;
  const pct = target > 0 ? Math.min(100, Math.round((doneToday / target) * 100)) : 0;

  const wrongResults = results.filter((r) => !r.diff.exact);
  const correctCount = results.length - wrongResults.length;

  return (
    <div className="page">
      {phase === 'home' && (
        <>
          <div className="page-head">
            <div>
              <h1>听写精听</h1>
              <p className="page-sub">听一句写一句，逐词比对，听懂每一个细节。全部为美式发音。</p>
            </div>
          </div>

          <div className="grid-2 dict-home">
            <section className="card dict-today">
              <div className="card-head">
                <h2>今日听写</h2>
                <span className={`pill ${doneToday >= target ? 'green' : 'blue'}`}>
                  {doneToday}/{target} 句
                </span>
              </div>
              <p className="muted">
                每天精听 {target} 句，覆盖校园、生活、职场、旅行、科技五个场景。写错的句子会自动进入错句本。
              </p>
              <div className="bar">
                <i style={{ width: `${pct}%` }} />
              </div>
              <div className="dict-today-meta muted">
                今日累计听对 {day.dictationCorrect} 句{day.dictationCorrect > 0 && doneToday > 0 && `，一次听对率 ${Math.round((day.dictationCorrect / doneToday) * 100)}%`}
              </div>
              <button type="button" className="btn btn-primary btn-lg" onClick={() => runOrigin({ kind: 'daily' })}>
                <Icon name="headphones" size={18} />
                {doneToday >= target ? '再练一组听写' : doneToday > 0 ? '继续今日听写' : '开始今日听写'}
              </button>
            </section>

            <section className="card">
              <div className="card-head">
                <h2>错句重练</h2>
                <span className={`pill ${mistakeItems.length > 0 ? 'amber' : 'gray'}`}>{mistakeItems.length} 句</span>
              </div>
              {mistakeItems.length === 0 ? (
                <p className="muted">还没有错句记录。听写中出错的句子会收集在这里，方便集中重练。</p>
              ) : (
                <>
                  <p className="muted">最近出错的句子，听写正确后会自动移出错句本：</p>
                  <ul className="mistake-list">
                    {mistakeItems.slice(0, 5).map((item) => (
                      <li key={item.id}>{item.en}</li>
                    ))}
                    {mistakeItems.length > 5 && <li className="muted">…以及另外 {mistakeItems.length - 5} 句</li>}
                  </ul>
                  <button type="button" className="btn btn-soft" onClick={() => runOrigin({ kind: 'mistakes' })}>
                    <Icon name="refresh" size={15} />
                    重练错句
                  </button>
                </>
              )}
            </section>
          </div>

          <h2 className="section-title">按场景练习</h2>
          <div className="set-grid">
            {LISTENING_SETS.map((set) => {
              const items = LISTENING_ITEMS.filter((i) => i.setId === set.id);
              const doneCount = items.filter((i) => todayIds.has(i.id)).length;
              return (
                <section key={set.id} className="card set-card">
                  <div className="set-head">
                    <div>
                      <h3>{set.name}</h3>
                      <span className="muted">{set.nameEn}</span>
                    </div>
                    <span className="pill blue">{items.length} 句</span>
                  </div>
                  <div className="set-meta muted">
                    {doneCount > 0 ? `今日已练 ${doneCount} 句` : '今日尚未练习'}
                  </div>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => runOrigin({ kind: 'set', setId: set.id })}
                  >
                    练习本组
                    <Icon name="arrowRight" size={14} />
                  </button>
                </section>
              );
            })}
          </div>
        </>
      )}

      {phase === 'session' && session && currentItem && (
        <div className="dict-session">
          <div className="study-top">
            <button type="button" className="back-link" onClick={() => setPhase('home')}>
              <Icon name="arrowLeft" size={16} />
              退出练习
            </button>
            <div className="study-top-title">{session.title}</div>
            <div className="study-top-right">
              第 {index + 1} / {session.items.length} 句
            </div>
          </div>
          <div className="bar study-bar">
            <i style={{ width: `${(index / session.items.length) * 100}%` }} />
          </div>

          <div className="card dict-card">
            <div className="dict-player">
              <button type="button" className="btn btn-primary btn-lg" onClick={replay}>
                <Icon name="volume" size={18} />
                播放句子
              </button>
              <div className="speed-chips">
                <span className="muted">语速</span>
                {SPEEDS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    className={`chip${rate === s ? ' active' : ''}`}
                    onClick={() => setRate(s)}
                  >
                    {s}x
                  </button>
                ))}
              </div>
            </div>
            <p className="dict-tip muted">可以反复播放。听不清时先降语速，写完按 Enter 提交核对。</p>

            <textarea
              ref={inputRef}
              className="textarea dict-input"
              rows={3}
              placeholder="在这里写下你听到的句子，按 Enter 提交…"
              value={input}
              readOnly={!!checked}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onInputKey}
            />

            {!checked ? (
              <div className="dict-submit">
                <button type="button" className="btn btn-primary" onClick={submit} disabled={!input.trim()}>
                  提交并核对
                </button>
              </div>
            ) : (
              <div className="dict-result">
                {checked.diff.exact ? (
                  <div className="banner success">
                    <Icon name="checkCircle" size={20} />
                    <div className="dict-banner-body">
                      <b>完全正确！</b>
                      <div className="dict-answer">
                        <span>{checked.item.en}</span>
                        <SpeakerButton text={checked.item.en} size={15} />
                      </div>
                      <div className="muted">{checked.item.zh}</div>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="diff-panel">
                      <div className="diff-block">
                        <div className="diff-label">你的答案</div>
                        <div className="diff-tokens">
                          {checked.diff.userTokens.length === 0 ? (
                            <span className="muted">（未作答）</span>
                          ) : (
                            checked.diff.userTokens.map((t, i) => (
                              <span key={i} className={`tok ${checked.diff.userMatched[i] ? 'ok' : 'bad'}`}>
                                {t}
                              </span>
                            ))
                          )}
                        </div>
                      </div>
                      <div className="diff-block">
                        <div className="diff-label">
                          参考答案
                          <SpeakerButton text={checked.item.en} size={15} />
                        </div>
                        <div className="diff-tokens">
                          {checked.diff.answerTokens.map((t, i) => (
                            <span key={i} className={`tok ${checked.diff.answerMatched[i] ? 'ok' : 'miss'}`}>
                              {t}
                            </span>
                          ))}
                        </div>
                        <div className="muted dict-zh">{checked.item.zh}</div>
                      </div>
                    </div>
                    <div className="diff-legend muted">
                      <span className="tok ok">正确</span>
                      <span className="tok bad">多写 / 写错</span>
                      <span className="tok miss">漏写 / 写错</span>
                    </div>
                  </>
                )}
                <div className="dict-result-actions">
                  <button type="button" className="btn btn-outline" onClick={replay}>
                    <Icon name="refresh" size={15} />
                    再听一遍
                  </button>
                  <button type="button" className="btn btn-primary" onClick={next}>
                    {index + 1 >= session.items.length ? '查看总结' : '下一句'}
                    <Icon name="arrowRight" size={15} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {phase === 'summary' && session && (
        <div className="study-done card">
          <div className="done-icon">
            <Icon name="checkCircle" size={34} />
          </div>
          <h2>{session.title}完成</h2>
          <p className="muted">
            共 {results.length} 句，一次听对 {correctCount} 句
            {results.length > 0 && `，正确率 ${Math.round((correctCount / results.length) * 100)}%`}。
          </p>
          <div className="done-grid">
            <div>
              <b>{results.length}</b>
              <span>练习句数</span>
            </div>
            <div>
              <b>{correctCount}</b>
              <span>一次听对</span>
            </div>
            <div>
              <b>{wrongResults.length}</b>
              <span>需要重练</span>
            </div>
          </div>

          {wrongResults.length > 0 && (
            <ul className="summary-wrong-list">
              {wrongResults.map((r, i) => (
                <li key={`${r.item.id}-${i}`}>
                  <div className="sw-answer">
                    <SpeakerButton text={r.item.en} size={14} />
                    <span>{r.item.en}</span>
                  </div>
                  <div className="sw-user muted">你的答案：{r.input.trim() || '（未作答）'}</div>
                </li>
              ))}
            </ul>
          )}

          <div className="done-actions">
            {wrongResults.length > 0 && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() =>
                  runOrigin({
                    kind: 'wrong',
                    items: Array.from(new Map(wrongResults.map((r) => [r.item.id, r.item])).values()),
                  })
                }
              >
                <Icon name="refresh" size={15} />
                重练错句
              </button>
            )}
            {origin && (
              <button type="button" className="btn btn-outline" onClick={() => runOrigin(origin)}>
                {origin.kind === 'set'
                  ? '再练一遍本组'
                  : origin.kind === 'daily'
                    ? day.dictationIds.length >= target
                      ? '再练一组'
                      : '继续今日听写'
                    : '再练一遍'}
              </button>
            )}
            <button type="button" className="btn btn-ghost" onClick={() => setPhase('home')}>
              返回听写首页
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
