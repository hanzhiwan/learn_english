import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../store';
import { dateKey, formatDateCn } from '../lib/date';
import { Icon } from '../components/Icon';
import { SpeakerButton } from '../components/SpeakerButton';

export function VocabPage() {
  const { state, addToDeck, removeVocab, toast } = useStore();
  const [query, setQuery] = useState('');

  const list = useMemo(
    () => Object.values(state.vocab).sort((a, b) => b.addedAt - a.addedAt),
    [state.vocab],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter((v) => v.word.toLowerCase().includes(q) || v.meaning.toLowerCase().includes(q));
  }, [list, query]);

  const addAll = () => {
    let added = 0;
    for (const v of list) {
      if (state.cards[v.word.toLowerCase()]) continue;
      const ok = addToDeck(
        { word: v.word, phonetic: v.phonetic, pos: v.pos, meaning: v.meaning },
        'vocab',
      );
      if (ok) added++;
    }
    toast(added > 0 ? `已把 ${added} 个生词加入学习计划` : '生词本里的单词都已经在学习计划中了');
  };

  const handleRemove = (word: string) => {
    if (!window.confirm(`确定把「${word}」从生词本中删除吗？`)) return;
    removeVocab(word);
  };

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>生词本</h1>
          <p className="page-sub">阅读时收藏的单词都在这里，记下原句语境，随时加入学习计划做成卡片复习。</p>
        </div>
        <div className="head-actions">
          <span className="pill blue">共 {list.length} 词</span>
          <button type="button" className="btn btn-primary" onClick={addAll} disabled={list.length === 0}>
            <Icon name="plus" size={15} />
            全部加入学习计划
          </button>
        </div>
      </div>

      <section className="card">
        {list.length === 0 ? (
          <div className="empty-block">
            <Icon name="bookmark" size={30} />
            <h3>生词本还是空的</h3>
            <p className="muted">
              去「阅读理解」里点开任意一篇文章，点击不认识的单词，就可以把它和原句一起收藏到这里。
            </p>
            <div className="done-actions">
              <Link to="/reading" className="btn btn-primary">
                去阅读文章
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="toolbar">
              <div className="search-box">
                <Icon name="search" size={16} />
                <input
                  type="text"
                  placeholder="搜索生词或释义…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
            </div>
            {filtered.length === 0 ? (
              <div className="empty-block">
                <p className="muted">没有找到匹配的生词。</p>
              </div>
            ) : (
              <ul className="vocab-list">
                {filtered.map((v) => {
                  const inPlan = !!state.cards[v.word.toLowerCase()];
                  return (
                    <li key={v.word} className="vocab-row">
                      <div className="vocab-main">
                        <div className="word-line">
                          <span className="word-text">{v.word}</span>
                          {v.phonetic && <span className="word-phonetic">{v.phonetic}</span>}
                          <SpeakerButton text={v.word} size={15} />
                        </div>
                        <div className="vocab-meaning">
                          {v.pos && <span className="pos">{v.pos}</span>}
                          {v.meaning}
                        </div>
                        {v.context && <blockquote className="vocab-context">{v.context}</blockquote>}
                        <div className="word-meta">
                          来自《{v.source}》 · {formatDateCn(dateKey(new Date(v.addedAt)))}
                        </div>
                      </div>
                      <div className="vocab-actions">
                        {inPlan ? (
                          <span className="pill green">已在计划</span>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-soft btn-sm"
                            onClick={() =>
                              addToDeck(
                                { word: v.word, phonetic: v.phonetic, pos: v.pos, meaning: v.meaning },
                                'vocab',
                              )
                            }
                          >
                            <Icon name="plus" size={14} />
                            加入计划
                          </button>
                        )}
                        <button
                          type="button"
                          className="icon-btn danger"
                          title="从生词本删除"
                          onClick={() => handleRemove(v.word)}
                        >
                          <Icon name="trash" size={16} />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        )}
      </section>
    </div>
  );
}
