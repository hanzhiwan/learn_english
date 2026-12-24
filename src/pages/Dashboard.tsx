import { useNavigate } from 'react-router-dom';
import { Link } from 'react-router-dom';
import { Icon } from '../components/Icon';
import type { IconName } from '../components/Icon';
import { WeekBars } from '../components/Charts';
import type { WeekDatum } from '../components/Charts';
import { useStore } from '../store';
import { dateKey, formatDateCn, lastNDateKeys, weekdayCn } from '../lib/date';
import { computeDailyTasks, levelInfo, streakDays, totalCheckinDays } from '../lib/daily';

interface TaskRow {
  key: string;
  icon: IconName;
  tone: string;
  title: string;
  desc: string;
  progress: string;
  complete: boolean;
  action: string;
  to: string;
}

const QUICK: { to: string; icon: IconName; title: string; desc: string; tone: string }[] = [
  { to: '/words/study?mode=auto', icon: 'cards', title: '智能学词', desc: '复习 + 新词', tone: 'blue' },
  { to: '/words', icon: 'layers', title: '词库管理', desc: '计划 · 词库 · 导入', tone: 'indigo' },
  { to: '/dictation', icon: 'headphones', title: '听写精听', desc: '听句子写下来', tone: 'teal' },
  { to: '/reading', icon: 'book', title: '阅读文章', desc: '点词查义收藏', tone: 'green' },
  { to: '/dialogues', icon: 'chat', title: '情景对话', desc: '角色扮演练习', tone: 'amber' },
  { to: '/vocab', icon: 'bookmark', title: '生词本', desc: '收藏的单词', tone: 'rose' },
];

export function Dashboard() {
  const { state } = useStore();
  const navigate = useNavigate();
  const now = Date.now();
  const today = dateKey();
  const tasks = computeDailyTasks(state, now);
  const streak = streakDays(state);
  const totalCheckins = totalCheckinDays(state);
  const lvl = levelInfo(state.totalXp);
  const ringPct = Math.min(100, Math.round((tasks.minutes / Math.max(1, tasks.targetMinutes)) * 100));
  const ringLen = 163.36;
  const lastMsg = state.days[today]?.checkedIn;

  const weekData: WeekDatum[] = lastNDateKeys(7).map((k) => ({
    key: k,
    label: weekdayCn(k),
    minutes: Math.floor((state.days[k]?.studySeconds ?? 0) / 60),
  }));

  const rows: TaskRow[] = [
    {
      key: 'new',
      icon: 'cards',
      tone: 'blue',
      title: '学习新词',
      desc: '认识新单词，建立记忆卡片',
      progress: `${tasks.newWords.done} / ${tasks.newWords.target} 个`,
      complete: tasks.newWords.complete,
      action: tasks.newWords.complete ? '继续加练' : '去学习',
      to: '/words/study?mode=new',
    },
    {
      key: 'review',
      icon: 'refresh',
      tone: 'teal',
      title: '复习到期单词',
      desc: tasks.dueCount > 0 ? `有 ${tasks.dueCount} 个单词等待复习，趁热打铁` : '暂无到期单词，保持得很好',
      progress: tasks.dueCount > 0 ? `剩余 ${tasks.dueCount} 个` : '已清空',
      complete: tasks.reviews.complete,
      action: '去复习',
      to: '/words/study?mode=review',
    },
    {
      key: 'dictation',
      icon: 'headphones',
      tone: 'indigo',
      title: '听力精听',
      desc: '听句子、写下来，逐词对比纠错',
      progress: `${tasks.dictation.done} / ${tasks.dictation.target} 句`,
      complete: tasks.dictation.complete,
      action: tasks.dictation.complete ? '继续练习' : '去听写',
      to: '/dictation',
    },
    {
      key: 'reading',
      icon: 'book',
      tone: 'green',
      title: '阅读理解',
      desc: '读分级短文，点词查义并收进生词本',
      progress: `${tasks.reading.done} / ${tasks.reading.target} 篇`,
      complete: tasks.reading.complete,
      action: tasks.reading.complete ? '再读一篇' : '去阅读',
      to: '/reading',
    },
    {
      key: 'dialogue',
      icon: 'chat',
      tone: 'amber',
      title: '情景对话',
      desc: '在真实场景中练习地道的英语表达',
      progress: `${tasks.dialogue.done} / ${tasks.dialogue.target} 个场景`,
      complete: tasks.dialogue.complete,
      action: tasks.dialogue.complete ? '再练一个' : '去对话',
      to: '/dialogues',
    },
  ];

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>今日学习</h1>
          <p className="page-sub">
            {formatDateCn(today)} · {tasks.allDone ? '今日任务已全部完成' : `已完成 ${tasks.completedCount} / ${tasks.totalTasks} 项任务`}
          </p>
        </div>
        <div className="head-actions">
          <Link to="/words/study?mode=auto" className="btn btn-primary btn-lg">
            <Icon name="play" size={16} />
            开始今日学习
          </Link>
        </div>
      </header>

      <section className="hero card">
        <div className="hero-item">
          <div className="hero-icon flame">
            <Icon name="flame" size={22} />
          </div>
          <div>
            <div className="hero-num">
              {streak}
              <span>天</span>
            </div>
            <div className="hero-label">连续打卡 · 累计 {totalCheckins} 天</div>
          </div>
        </div>
        <div className="hero-divider" />
        <div className="hero-item">
          <div className="ring-wrap">
            <svg viewBox="0 0 64 64" className="ring">
              <circle cx="32" cy="32" r="26" className="ring-bg" />
              <circle
                cx="32"
                cy="32"
                r="26"
                className="ring-fg"
                strokeDasharray={`${(ringPct / 100) * ringLen} ${ringLen}`}
                transform="rotate(-90 32 32)"
              />
            </svg>
            <div className="ring-text">
              {tasks.minutes}
              <span>分</span>
            </div>
          </div>
          <div>
            <div className="hero-num">
              {tasks.minutes}
              <span> / {tasks.targetMinutes} 分钟</span>
            </div>
            <div className="hero-label">今日学习时长</div>
          </div>
        </div>
        <div className="hero-divider" />
        <div className="hero-item hero-level">
          <div className="level-badge">Lv.{lvl.level}</div>
          <div className="level-info">
            <div className="hero-label">
              学习等级 · 累计 {state.totalXp} XP
            </div>
            <div className="bar">
              <i style={{ width: `${lvl.pct}%` }} />
            </div>
            <div className="hero-sub">
              距离 Lv.{lvl.level + 1} 还差 {lvl.need - lvl.into} XP
            </div>
          </div>
        </div>
      </section>

      {tasks.allDone && (
        <div className="banner success">
          <Icon name="checkCircle" size={18} />
          <span>
            太棒了！今日任务全部完成{lastMsg || streak > 0 ? `，已连续打卡 ${streak} 天` : ''}。可以自由加练感兴趣的内容。
          </span>
        </div>
      )}

      <section className="card tasks-card">
        <div className="card-head">
          <h2>今日任务包</h2>
          <span className="muted">按 45 分钟以上深度学习设计，可随时在设置中调整</span>
        </div>
        <div className="task-list">
          {rows.map((r) => (
            <div key={r.key} className={`task-row${r.complete ? ' done' : ''}`}>
              <div className={`task-icon tone-${r.tone}`}>
                <Icon name={r.icon} size={20} />
              </div>
              <div className="task-main">
                <div className="task-title">
                  {r.title}
                  {r.complete && (
                    <span className="pill green">
                      <Icon name="check" size={12} />
                      已完成
                    </span>
                  )}
                </div>
                <div className="task-desc">{r.desc}</div>
              </div>
              <div className="task-side">
                <span className="task-progress">{r.progress}</span>
                <button
                  type="button"
                  className={`btn btn-sm ${r.complete ? 'btn-soft' : 'btn-primary'}`}
                  onClick={() => navigate(r.to)}
                >
                  {r.action}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="grid-2">
        <section className="card">
          <div className="card-head">
            <h2>自由加练</h2>
            <span className="muted">不计入任务，想练就练</span>
          </div>
          <div className="quick-grid">
            {QUICK.map((q) => (
              <Link key={q.to} to={q.to} className="quick-tile">
                <div className={`task-icon tone-${q.tone}`}>
                  <Icon name={q.icon} size={18} />
                </div>
                <div>
                  <div className="quick-title">{q.title}</div>
                  <div className="quick-desc">{q.desc}</div>
                </div>
              </Link>
            ))}
          </div>
        </section>
        <section className="card">
          <div className="card-head">
            <h2>最近 7 天学习时长</h2>
            <Link to="/stats" className="link">
              查看统计
            </Link>
          </div>
          <WeekBars data={weekData} target={tasks.targetMinutes} />
          <div className="chart-note">单位：分钟 · 每日目标 {tasks.targetMinutes} 分钟</div>
        </section>
      </div>
    </div>
  );
}
