import { Link } from 'react-router-dom';
import { getDayLog, useStore } from '../store';
import { DIALOGUES } from '../data/dialogues';
import { isAiReady } from '../lib/ai';
import { Icon } from '../components/Icon';

const TONES = ['blue', 'indigo', 'amber', 'green', 'rose'];

export function DialoguesPage() {
  const { state } = useStore();
  const day = getDayLog(state);
  const done = new Set(day.dialogueCompleted);
  const aiReady = isAiReady(state.settings.ai);

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>情景对话</h1>
          <p className="page-sub">在真实场景里练习开口。先跟着范例逐句对话，再自由发挥；配置 AI 后还能进行开放式英文对话并获得纠错。</p>
        </div>
        <div className="head-actions">
          {aiReady ? (
            <span className="pill green">
              <Icon name="sparkles" size={12} />
              AI 自由对话已启用
            </span>
          ) : (
            <Link to="/settings" className="pill gray pill-link">
              <Icon name="sparkles" size={12} />
              配置 AI 解锁自由对话
            </Link>
          )}
        </div>
      </div>

      <div className="scenario-grid">
        {DIALOGUES.map((d, idx) => {
          const isDone = done.has(d.id);
          return (
            <article key={d.id} className="card scenario-card">
              <div className="scenario-top">
                <div className={`scenario-icon tone-${TONES[idx % TONES.length]}`}>
                  <Icon name="chat" size={20} />
                </div>
                <div className="scenario-badges">
                  <span className="pill blue">{d.level}</span>
                  {isDone && (
                    <span className="pill green">
                      <Icon name="check" size={12} />
                      今日已完成
                    </span>
                  )}
                </div>
              </div>
              <h2>{d.title}</h2>
              <div className="scenario-en">{d.titleEn}</div>
              <p className="scenario-scene">{d.scene}</p>
              <div className="scenario-roles">
                <span>
                  <b>你的角色</b>
                  {d.userRole}
                </span>
                <span>
                  <b>对话对象</b>
                  {d.npcRole}
                </span>
              </div>
              <div className="scenario-foot">
                <span className="muted">
                  {d.turns.length} 轮对话 · {d.phrases.length} 个常用表达
                </span>
                <Link to={`/dialogues/${d.id}`} className="btn btn-soft btn-sm">
                  {isDone ? '再练一次' : '开始对话'}
                  <Icon name="arrowRight" size={14} />
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
