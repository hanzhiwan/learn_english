import { useMemo } from 'react';
import { useStore } from '../store';
import { levelInfo, streakDays, totalCheckinDays, XP_PER_LEVEL } from '../lib/daily';
import { formatDateCn, lastNDateKeys, weekdayCn } from '../lib/date';
import { cardStatus } from '../lib/srs';
import { WeekBars } from '../components/Charts';
import { Icon, type IconName } from '../components/Icon';

function formatMinutes(totalMin: number): string {
  if (totalMin < 60) return `${totalMin} 分钟`;
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return m > 0 ? `${h} 小时 ${m} 分钟` : `${h} 小时`;
}

export function StatsPage() {
  const { state } = useStore();
  const { settings, days } = state;

  const totals = useMemo(() => {
    const acc = {
      newLearned: 0,
      reviews: 0,
      dictation: 0,
      dictationCorrect: 0,
      readings: 0,
      dialogues: 0,
      aiTurns: 0,
      studySeconds: 0,
      activeDays: 0,
    };
    for (const d of Object.values(days)) {
      acc.newLearned += d.newLearned;
      acc.reviews += d.reviews;
      acc.dictation += d.dictationIds.length;
      acc.dictationCorrect += d.dictationCorrect;
      acc.readings += d.articlesRead.length;
      acc.dialogues += d.dialogueCompleted.length;
      acc.aiTurns += d.aiTurns;
      acc.studySeconds += d.studySeconds;
      if (d.studySeconds > 0 || d.xp > 0) acc.activeDays += 1;
    }
    return acc;
  }, [days]);

  const cardStats = useMemo(() => {
    const c = { new: 0, learning: 0, review: 0, mastered: 0 };
    for (const card of Object.values(state.cards)) c[cardStatus(card).tone] += 1;
    return c;
  }, [state.cards]);

  const streak = streakDays(state);
  const totalCheckins = totalCheckinDays(state);
  const lvl = levelInfo(state.totalXp);
  const totalCards = Object.keys(state.cards).length;
  const vocabCount = Object.keys(state.vocab).length;

  const weekData = useMemo(
    () =>
      lastNDateKeys(7).map((key) => ({
        key,
        label: weekdayCn(key),
        minutes: Math.floor((days[key]?.studySeconds ?? 0) / 60),
      })),
    [days],
  );

  const heatDays = useMemo(() => {
    const targetSec = Math.max(1, settings.dailyMinutes * 60);
    return lastNDateKeys(30).map((key) => {
      const d = days[key];
      const sec = d?.studySeconds ?? 0;
      const ratio = sec / targetSec;
      const level = sec <= 0 ? 0 : ratio < 0.25 ? 1 : ratio < 0.6 ? 2 : ratio < 1 ? 3 : 4;
      return { key, sec, checkedIn: !!d?.checkedIn, level };
    });
  }, [days, settings.dailyMinutes]);

  const totalMinutes = Math.floor(totals.studySeconds / 60);
  const avgMinutes = totals.activeDays > 0 ? Math.round(totalMinutes / totals.activeDays) : 0;
  const dictationAccuracy =
    totals.dictation > 0 ? Math.round((totals.dictationCorrect / totals.dictation) * 100) : null;

  const statCards: {
    icon: IconName;
    tone: string;
    value: string;
    unit?: string;
    label: string;
    sub: string;
    bar?: number;
  }[] = [
    {
      icon: 'flame',
      tone: 'amber',
      value: String(streak),
      unit: '天',
      label: '连续打卡',
      sub: `累计打卡 ${totalCheckins} 天`,
    },
    {
      icon: 'clock',
      tone: 'blue',
      value: formatMinutes(totalMinutes),
      label: '累计学习时长',
      sub: totals.activeDays > 0 ? `学习 ${totals.activeDays} 天，日均 ${avgMinutes} 分钟` : '还没有学习记录',
    },
    {
      icon: 'star',
      tone: 'indigo',
      value: `Lv.${lvl.level}`,
      label: '当前等级',
      sub: `累计 ${state.totalXp} XP · 本级 ${lvl.into}/${XP_PER_LEVEL}`,
      bar: lvl.pct,
    },
    {
      icon: 'checkCircle',
      tone: 'green',
      value: dictationAccuracy !== null ? `${dictationAccuracy}%` : '—',
      label: '听写一次正确率',
      sub: `共听对 ${totals.dictationCorrect} / ${totals.dictation} 句`,
    },
    {
      icon: 'cards',
      tone: 'teal',
      value: String(totalCards),
      unit: '词',
      label: '学习中单词',
      sub: `待学 ${cardStats.new} · 学习中 ${cardStats.learning} · 复习中 ${cardStats.review} · 已掌握 ${cardStats.mastered}`,
    },
    {
      icon: 'bookmark',
      tone: 'rose',
      value: String(vocabCount),
      unit: '词',
      label: '生词本',
      sub: '阅读中收藏的单词',
    },
  ];

  const modules: { label: string; value: number; unit: string }[] = [
    { label: '新学单词', value: totals.newLearned, unit: '个' },
    { label: '复习次数', value: totals.reviews, unit: '次' },
    { label: '完成听写', value: totals.dictation, unit: '句' },
    { label: '完成阅读', value: totals.readings, unit: '篇' },
    { label: '情景对话', value: totals.dialogues, unit: '次' },
    { label: 'AI 对话轮数', value: totals.aiTurns, unit: '轮' },
  ];

  const hasAnyRecord = totals.activeDays > 0 || Object.keys(days).length > 0;

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>学习统计</h1>
          <p className="page-sub">每一次学习都会被记录下来，看到自己的积累和变化。</p>
        </div>
      </div>

      <div className="stat-grid">
        {statCards.map((s) => (
          <section key={s.label} className="card stat-card">
            <div className="stat-top">
              <div className={`quick-icon tone-${s.tone}`}>
                <Icon name={s.icon} size={18} />
              </div>
              <span className="stat-label">{s.label}</span>
            </div>
            <div className="stat-value">
              {s.value}
              {s.unit && <span className="stat-unit">{s.unit}</span>}
            </div>
            <div className="stat-sub muted">{s.sub}</div>
            {s.bar !== undefined && (
              <div className="bar stat-bar">
                <i style={{ width: `${s.bar}%` }} />
              </div>
            )}
          </section>
        ))}
      </div>

      <div className="grid-2 stats-row">
        <section className="card">
          <div className="card-head">
            <h2>最近 7 天学习时长</h2>
            <span className="muted">目标 {settings.dailyMinutes} 分钟/天</span>
          </div>
          <WeekBars data={weekData} target={settings.dailyMinutes} />
          <p className="chart-note muted">在单词、听写、阅读和对话页面停留时，每 10 秒自动累计学习时长。</p>
        </section>

        <section className="card">
          <div className="card-head">
            <h2>最近 30 天打卡热力图</h2>
            <div className="heat-legend muted">
              <span>少</span>
              <i className="heat-cell lv-0" />
              <i className="heat-cell lv-1" />
              <i className="heat-cell lv-2" />
              <i className="heat-cell lv-3" />
              <i className="heat-cell lv-4" />
              <span>多</span>
            </div>
          </div>
          <div className="heat-grid">
            {heatDays.map((d) => (
              <div
                key={d.key}
                className={`heat-cell lv-${d.level}${d.checkedIn ? ' checked' : ''}`}
                title={`${formatDateCn(d.key)} · 学习 ${Math.floor(d.sec / 60)} 分钟${d.checkedIn ? ' · 已打卡' : ''}`}
              />
            ))}
          </div>
          <p className="chart-note muted">
            颜色越深表示当天学习时间越接近目标；带描边的格子代表当日已完成打卡。
          </p>
        </section>
      </div>

      <section className="card">
        <div className="card-head">
          <h2>模块累计</h2>
          {!hasAnyRecord && <span className="muted">还没有学习记录，完成今天的第一项任务就会出现在这里</span>}
        </div>
        <div className="module-grid">
          {modules.map((m) => (
            <div key={m.label} className="module-item">
              <div className="module-value">
                {m.value}
                <span>{m.unit}</span>
              </div>
              <div className="module-label muted">{m.label}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
