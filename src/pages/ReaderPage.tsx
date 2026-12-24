import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent, MouseEvent as ReactMouseEvent, TouchEvent as ReactTouchEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getDayLog, useStore } from '../store';
import { BUILTIN_ARTICLES, LEVEL_LABELS } from '../data/articles';
import { ensureEcdict, getEcdictStatus, getEcdictVersion, lookupWord, subscribeEcdict } from '../lib/dict';
import { splitSentences } from '../lib/text';
import { explainWord, isAiReady } from '../lib/ai';
import { Icon } from '../components/Icon';
import { SpeakerButton } from '../components/SpeakerButton';

interface Selection {
  key: string;
  word: string;
  context: string;
}

const LEVEL_CLASS: Record<number, string> = { 1: 'green', 2: 'blue', 3: 'amber' };
const WORD_SPLIT_RE = /([A-Za-z]+(?:['’-][A-Za-z]+)*)/g;

export function ReaderPage() {
  const { articleId } = useParams();
  const { state, addVocab, markArticleRead, toast } = useStore();

  const builtin = BUILTIN_ARTICLES.find((a) => a.id === articleId);
  const user = state.userArticles.find((a) => a.id === articleId);
  const article = builtin ?? user;
  const topic = builtin ? builtin.topic : '自定义文章';
  const levelLabel = article ? (LEVEL_LABELS[article.level] ?? `等级 ${article.level}`) : '';
  const hasZh = !!article && article.paragraphs.some((p) => !!p.zh);

  const [showZh, setShowZh] = useState(false);
  const [selected, setSelected] = useState<Selection | null>(null);
  const [manualMeaning, setManualMeaning] = useState('');
  const [aiText, setAiText] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  const selectedRef = useRef<Selection | null>(selected);
  selectedRef.current = selected;
  const lookupRef = useRef<HTMLElement | null>(null);
  const dragRef = useRef<{ startY: number; delta: number } | null>(null);
  const pointerDownRef = useRef<{ x: number; y: number } | null>(null);
  const lastPointerTypeRef = useRef('mouse');

  useSyncExternalStore(subscribeEcdict, getEcdictVersion);
  const ecdictStatus = getEcdictStatus();
  const ecdictPending = ecdictStatus === 'idle' || ecdictStatus === 'loading';

  useEffect(() => {
    void ensureEcdict();
  }, []);

  useEffect(() => {
    setSelected(null);
    setShowZh(false);
    setManualMeaning('');
    setAiText(null);
    setAiError(null);
    setAiLoading(false);
  }, [articleId]);

  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelected(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected]);

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      const type = e.pointerType || 'mouse';
      lastPointerTypeRef.current = type;
      pointerDownRef.current = { x: e.clientX, y: e.clientY };
      if (type !== 'mouse' || !selectedRef.current) return;
      const target = e.target instanceof Element ? e.target : null;
      if (!target) return;
      if (target.closest('.lookup-panel') || target.closest('.rd-word')) return;
      if (target.closest('button, a, input, textarea, select, label')) return;
      setSelected(null);
    };
    const onSelectionChange = () => {
      if (lastPointerTypeRef.current !== 'mouse' || !selectedRef.current) return;
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || !sel.toString().trim()) return;
      setSelected(null);
    };
    const onContextMenu = (e: MouseEvent) => {
      if (lastPointerTypeRef.current !== 'mouse' || !selectedRef.current) return;
      const target = e.target instanceof Element ? e.target : null;
      if (target?.closest('.lookup-panel')) return;
      setSelected(null);
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('selectionchange', onSelectionChange);
    document.addEventListener('contextmenu', onContextMenu);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('selectionchange', onSelectionChange);
      document.removeEventListener('contextmenu', onContextMenu);
    };
  }, []);

  const aiReady = isAiReady(state.settings.ai);
  const day = getDayLog(state);
  const readToday = !!article && day.articlesRead.includes(article.id);

  if (!article) {
    return (
      <div className="page">
        <div className="study-done card">
          <div className="done-icon sky">
            <Icon name="book" size={34} />
          </div>
          <h2>没有找到这篇文章</h2>
          <p className="muted">它可能已经被删除了，回到文章列表重新选择一篇吧。</p>
          <div className="done-actions">
            <Link to="/reading" className="btn btn-primary">
              返回阅读理解
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const entry = selected ? lookupWord(selected.word, state) : undefined;
  const vocabWord = entry ? entry.word.toLowerCase() : selected ? selected.word.toLowerCase() : '';
  const inVocab = !!vocabWord && !!state.vocab[vocabWord];
  const cleanWord = selected ? selected.word.replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, '') : '';
  const selectedClean = selected
    ? selected.word
        .toLowerCase()
        .replace(/[’‘`]/g, "'")
        .replace(/^[^a-z]+|[^a-z]+$/g, '')
    : '';
  const showLemma = !!entry && !selectedClean.includes('-') && entry.word.toLowerCase() !== selectedClean;
  const canAdd = !!entry || manualMeaning.trim().length > 0 || !!(aiText && aiText.trim());

  const selectWord = (word: string, key: string, context: string) => {
    setSelected({ key, word, context });
    setManualMeaning('');
    setAiText(null);
    setAiError(null);
    setAiLoading(false);
    window.requestAnimationFrame(() => {
      const panel = lookupRef.current;
      if (!panel || getComputedStyle(panel).position !== 'fixed') return;
      const active = document.querySelector('.rd-word.active');
      if (!active) return;
      const sheetTop = window.innerHeight - panel.offsetHeight;
      const topbar = document.querySelector('.mobile-topbar');
      const topbarVisible = topbar && getComputedStyle(topbar).display !== 'none';
      const topLimit = (topbarVisible ? topbar.getBoundingClientRect().bottom : 0) + 12;
      const rect = active.getBoundingClientRect();
      if (rect.top < topLimit || rect.bottom > sheetTop - 16) {
        const anchor = topLimit + Math.max(24, (sheetTop - topLimit) * 0.38);
        window.scrollBy({ top: rect.top - anchor, behavior: 'smooth' });
      }
    });
  };

  const handleWordClick = (e: ReactMouseEvent<HTMLSpanElement>, word: string, key: string, context: string) => {
    const down = pointerDownRef.current;
    if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 4) return;
    const sel = window.getSelection();
    if (sel && !sel.isCollapsed && sel.toString().trim()) return;
    if (selectedRef.current?.key === key) {
      if (lastPointerTypeRef.current === 'mouse') setSelected(null);
      else selectWord(word, key, context);
      return;
    }
    selectWord(word, key, context);
  };

  const handleWordKeyDown = (e: ReactKeyboardEvent<HTMLSpanElement>, word: string, key: string, context: string) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    if (selectedRef.current?.key === key) {
      setSelected(null);
      return;
    }
    selectWord(word, key, context);
  };

  const closeLookup = () => {
    setSelected(null);
  };

  const clearSheetDrag = () => {
    dragRef.current = null;
    const panel = lookupRef.current;
    if (panel) {
      panel.style.transition = '';
      panel.style.transform = '';
    }
  };

  const handleSheetTouchStart = (e: ReactTouchEvent) => {
    dragRef.current = { startY: e.touches[0].clientY, delta: 0 };
    const panel = lookupRef.current;
    if (panel) panel.style.transition = 'none';
  };

  const handleSheetTouchMove = (e: ReactTouchEvent) => {
    const drag = dragRef.current;
    const panel = lookupRef.current;
    if (!drag || !panel) return;
    drag.delta = Math.max(0, e.touches[0].clientY - drag.startY);
    panel.style.transform = `translateY(${drag.delta}px)`;
  };

  const handleSheetTouchEnd = () => {
    const drag = dragRef.current;
    const shouldClose = !!drag && drag.delta > 70;
    clearSheetDrag();
    if (shouldClose) setSelected(null);
  };

  const handleAiExplain = async () => {
    if (!selected) return;
    const selKey = selected.key;
    const word = selected.word;
    const context = selected.context;
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await explainWord(state.settings.ai, word, context);
      if (selectedRef.current?.key === selKey) {
        setAiText(res);
        setAiLoading(false);
      }
    } catch (err) {
      if (selectedRef.current?.key === selKey) {
        setAiError(err instanceof Error ? err.message : 'AI 解释失败，请稍后再试');
        setAiLoading(false);
      }
    }
  };

  const handleAdd = () => {
    if (!selected) return;
    if (inVocab) {
      toast(`「${vocabWord}」已经在生词本里了`);
      return;
    }
    const wordToAdd = entry && !selectedClean.includes('-') ? entry.word : cleanWord;
    const meaning = entry ? entry.meaning : manualMeaning.trim() || (aiText ?? '').trim();
    if (!wordToAdd || !meaning) return;
    const ok = addVocab({
      word: wordToAdd,
      phonetic: entry?.phonetic,
      pos: entry?.pos,
      meaning,
      context: selected.context,
      source: article.title,
    });
    toast(ok ? `已把「${wordToAdd}」加入生词本` : `「${wordToAdd}」已经在生词本里了`);
  };

  const handleFinish = () => {
    const ok = markArticleRead(article.id);
    toast(ok ? '完成阅读！+12 XP' : '今天已经读过这篇文章了');
  };

  const totalWords = article.paragraphs.reduce((sum, p) => sum + p.en.split(/\s+/).filter(Boolean).length, 0);

  return (
    <div className="page reader-page">
      <div className="reader-head">
        <div className="reader-head-main">
          <Link to="/reading" className="back-link">
            <Icon name="arrowLeft" size={16} />
            阅读理解
          </Link>
          <h1>{article.title}</h1>
          {article.titleZh && <p className="reader-title-zh">{article.titleZh}</p>}
          <div className="article-badges">
            <span className={`pill ${LEVEL_CLASS[article.level] ?? 'blue'}`}>{levelLabel}</span>
            <span className="pill gray">{topic}</span>
            <span className="pill gray">约 {totalWords} 词</span>
            {readToday && (
              <span className="pill green">
                <Icon name="check" size={12} />
                今日已读
              </span>
            )}
          </div>
        </div>
        <div className="head-actions">
          {hasZh && (
            <button
              type="button"
              className={`btn btn-outline${showZh ? ' is-active' : ''}`}
              onClick={() => setShowZh((v) => !v)}
            >
              <Icon name="eye" size={15} />
              {showZh ? '隐藏译文' : '显示译文'}
            </button>
          )}
          <button type="button" className="btn btn-primary" onClick={handleFinish} disabled={readToday}>
            <Icon name="checkCircle" size={15} />
            {readToday ? '今日已读' : '完成阅读'}
          </button>
        </div>
      </div>

      <div className="reader-tip">
        <Icon name="search" size={14} />
        点按文中任意单词，即可查看释义并加入生词本
      </div>

      <div className="reader-layout">
        <article className="card reader-main">
          {article.paragraphs.map((p, pi) => {
            const sentences = splitSentences(p.en);
            return (
              <div key={pi} className="rd-para">
                <p className="rd-para-en">
                  {sentences.map((sentence, si) => (
                    <span key={si} className="rd-sentence">
                      {sentence.split(WORD_SPLIT_RE).map((part, ti) => {
                        if (ti % 2 === 0) return <span key={ti}>{part}</span>;
                        const key = `${pi}-${si}-${ti}`;
                        const active = selected?.key === key;
                        return (
                          <span
                            key={ti}
                            role="button"
                            tabIndex={0}
                            aria-pressed={active}
                            className={`rd-word${active ? ' active' : ''}`}
                            onClick={(e) => handleWordClick(e, part, key, sentence)}
                            onKeyDown={(e) => handleWordKeyDown(e, part, key, sentence)}
                          >
                            {part}
                          </span>
                        );
                      })}
                      {si < sentences.length - 1 ? ' ' : ''}
                    </span>
                  ))}
                </p>
                {showZh && p.zh && <p className="rd-para-zh">{p.zh}</p>}
              </div>
            );
          })}
        </article>

        <aside className={`lookup-panel card${selected ? ' is-open' : ''}`} ref={lookupRef} aria-label="查词面板">
          <div
            className="lookup-sheet-bar"
            onTouchStart={handleSheetTouchStart}
            onTouchMove={handleSheetTouchMove}
            onTouchEnd={handleSheetTouchEnd}
            onTouchCancel={clearSheetDrag}
          >
            <span className="lookup-sheet-handle" aria-hidden="true" />
            <button type="button" className="icon-btn lookup-sheet-close" onClick={closeLookup} aria-label="关闭查词">
              <Icon name="x" size={18} />
            </button>
          </div>
          {!selected ? (
            <div className="lookup-empty">
              <Icon name="search" size={26} />
              <h3>点词查义</h3>
              <p className="muted">点击文章中的任意单词，这里会显示音标、释义和例句，还可以一键加入生词本。</p>
              <p className="muted">
                查不到的词可以手动补充释义，也可以
                <Link to="/words?tab=import" className="lookup-import-link">
                  导入自己的词表
                </Link>
                。
              </p>
              {!aiReady && (
                <p className="muted lookup-ai-hint">
                  在「设置」中配置 AI 接口后，还能让 AI 结合上下文解释单词。
                </p>
              )}
            </div>
          ) : (
            <>
              <div className="lookup-head">
                <div>
                  <div className="lookup-word">{selected.word}</div>
                  {entry?.phonetic && <div className="lookup-phonetic">{entry.phonetic}</div>}
                  {showLemma && <div className="lookup-lemma">原形：{entry?.word}</div>}
                </div>
                <SpeakerButton text={selected.word} size={20} className="icon-btn-lg" />
              </div>

              {entry ? (
                <div className="lookup-entry">
                  <div className="lookup-meaning">
                    {entry.pos && <span className="pos">{entry.pos}</span>}
                    {entry.meaning}
                  </div>
                  {entry.example && (
                    <div className="lookup-example">
                      <div className="study-example-en">
                        <span>{entry.example.en}</span>
                        <SpeakerButton text={entry.example.en} size={14} />
                      </div>
                      <div className="study-example-zh">{entry.example.zh}</div>
                    </div>
                  )}
                </div>
              ) : ecdictPending ? (
                <div className="lookup-miss">
                  <div>词库正在加载，稍等片刻后会自动显示释义。</div>
                </div>
              ) : (
                <div className="lookup-miss">
                  <div>
                    词典暂未收录该词。可以在下方手动输入释义{aiReady ? '、让 AI 解释' : ''}，或者导入你自己的单词解析，导入后点词即可显示：
                  </div>
                  <Link to="/words?tab=import">去导入词表 / 词典</Link>
                </div>
              )}

              <div className="lookup-context">
                <div className="lookup-label">文中原句</div>
                <p>{selected.context}</p>
              </div>

              {aiReady && (
                <div className="lookup-ai">
                  <button
                    type="button"
                    className="btn btn-soft btn-sm"
                    onClick={handleAiExplain}
                    disabled={aiLoading}
                  >
                    <Icon name="sparkles" size={14} />
                    {aiLoading ? 'AI 思考中…' : aiText ? '重新解释' : 'AI 解释这个词'}
                  </button>
                  {aiError && <div className="form-error">{aiError}</div>}
                  {aiText && <div className="ai-explain">{aiText}</div>}
                </div>
              )}

              {!entry && (
                <input
                  type="text"
                  className="input"
                  placeholder="手动输入释义（留空则使用 AI 解释）"
                  value={manualMeaning}
                  onChange={(e) => setManualMeaning(e.target.value)}
                />
              )}

              <div className="lookup-actions">
                {inVocab ? (
                  <span className="pill green">
                    <Icon name="check" size={12} />
                    已在生词本
                  </span>
                ) : (
                  <button type="button" className="btn btn-primary" onClick={handleAdd} disabled={!canAdd}>
                    <Icon name="bookmark" size={15} />
                    加入生词本
                  </button>
                )}
              </div>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
