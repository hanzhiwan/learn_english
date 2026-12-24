import { useMemo, useState, type ChangeEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getDayLog, useStore } from '../store';
import { BUILTIN_ARTICLES, LEVEL_LABELS } from '../data/articles';
import { countWords } from '../lib/text';
import type { Paragraph } from '../types';
import { Icon } from '../components/Icon';

interface ArticleView {
  id: string;
  title: string;
  titleZh?: string;
  level: number;
  topic: string;
  paragraphs: Paragraph[];
  custom: boolean;
}

const LEVEL_CLASS: Record<number, string> = { 1: 'green', 2: 'blue', 3: 'amber' };

function levelLabel(level: number): string {
  return LEVEL_LABELS[level] ?? `等级 ${level}`;
}

function readingMinutes(words: number): number {
  return Math.max(1, Math.round(words / 150));
}

export function ReadingPage() {
  const { state, addArticle, removeArticle } = useStore();
  const navigate = useNavigate();
  const [showImport, setShowImport] = useState(false);
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);

  const day = getDayLog(state);
  const readToday = useMemo(() => new Set(day.articlesRead), [day.articlesRead]);

  const articles = useMemo<ArticleView[]>(() => {
    const builtin: ArticleView[] = BUILTIN_ARTICLES.map((a) => ({
      id: a.id,
      title: a.title,
      titleZh: a.titleZh,
      level: a.level,
      topic: a.topic,
      paragraphs: a.paragraphs,
      custom: false,
    }));
    const custom: ArticleView[] = [...state.userArticles]
      .sort((a, b) => b.createdAt - a.createdAt)
      .map((a) => ({
        id: a.id,
        title: a.title,
        titleZh: a.titleZh,
        level: a.level,
        topic: '自定义文章',
        paragraphs: a.paragraphs,
        custom: true,
      }));
    return [...builtin, ...custom];
  }, [state.userArticles]);

  const onFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    file.text().then((t) => {
      setText(t);
      setError(null);
    });
    e.target.value = '';
  };

  const handleImport = () => {
    if (!text.trim()) {
      setError('请粘贴文章内容，或上传一个 .txt 文件。');
      return;
    }
    const article = addArticle(title.trim() || '未命名文章', text);
    if (!article) {
      setError('没有识别到有效的段落内容。');
      return;
    }
    setShowImport(false);
    setTitle('');
    setText('');
    setError(null);
    navigate(`/reading/${article.id}`);
  };

  const handleRemove = (a: ArticleView) => {
    if (!window.confirm(`确定删除自定义文章「${a.title}」吗？`)) return;
    removeArticle(a.id);
  };

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>阅读理解</h1>
          <p className="page-sub">分级短文由浅入深。点击文中任意单词即可查词、加入生词本；也可以导入自己的文章。</p>
        </div>
        <div className="head-actions">
          <button type="button" className="btn btn-primary" onClick={() => setShowImport((v) => !v)}>
            <Icon name={showImport ? 'x' : 'plus'} size={15} />
            {showImport ? '收起' : '导入文章'}
          </button>
        </div>
      </div>

      {showImport && (
        <section className="card import-card">
          <h2 className="card-title">导入自己的文章</h2>
          <p className="muted">输入标题并粘贴英文正文，空行或换行会分成不同段落。导入后即可在阅读器中点词查义。</p>
          <input
            type="text"
            className="input"
            placeholder="文章标题（可选）"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <div className="import-grid">
            <label className="file-pick">
              <Icon name="upload" size={16} />
              选择 .txt 文件
              <input type="file" accept=".txt,text/plain" onChange={onFile} />
            </label>
            <span className="muted">或直接粘贴到下方文本框</span>
          </div>
          <textarea
            className="textarea"
            rows={8}
            placeholder="Paste your English article here..."
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          {error && <div className="form-error">{error}</div>}
          <div className="import-actions">
            <button type="button" className="btn btn-primary" onClick={handleImport} disabled={!text.trim()}>
              <Icon name="book" size={15} />
              导入并开始阅读
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setShowImport(false)}>
              取消
            </button>
          </div>
        </section>
      )}

      <div className="article-grid">
        {articles.map((a) => {
          const words = countWords(a.paragraphs.map((p) => p.en).join(' '));
          const isRead = readToday.has(a.id);
          const first = a.paragraphs[0]?.en ?? '';
          return (
            <article key={a.id} className="card article-card">
              <div className="article-badges">
                <span className={`pill ${LEVEL_CLASS[a.level] ?? 'blue'}`}>{levelLabel(a.level)}</span>
                <span className="pill gray">{a.topic}</span>
                {isRead && (
                  <span className="pill green">
                    <Icon name="check" size={12} />
                    今日已读
                  </span>
                )}
              </div>
              <h2 className="article-title">{a.title}</h2>
              {a.titleZh && <div className="article-title-zh">{a.titleZh}</div>}
              <p className="article-snippet">{first}</p>
              <div className="article-foot">
                <span className="muted">
                  {words} 词 · 约 {readingMinutes(words)} 分钟 · {a.paragraphs.length} 段
                </span>
                <div className="article-actions">
                  {a.custom && (
                    <button
                      type="button"
                      className="icon-btn danger"
                      title="删除文章"
                      onClick={() => handleRemove(a)}
                    >
                      <Icon name="trash" size={16} />
                    </button>
                  )}
                  <Link to={`/reading/${a.id}`} className="btn btn-soft btn-sm">
                    {isRead ? '再读一遍' : '开始阅读'}
                    <Icon name="arrowRight" size={14} />
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
