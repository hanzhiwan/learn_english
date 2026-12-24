import { useEffect } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { Icon } from './Icon';
import type { IconName } from './Icon';
import { useStore } from '../store';
import { streakDays } from '../lib/daily';

const NAV: { to: string; label: string; icon: IconName; end?: boolean }[] = [
  { to: '/', label: '今日学习', icon: 'home', end: true },
  { to: '/words', label: '单词卡片', icon: 'cards' },
  { to: '/dictation', label: '听写精听', icon: 'headphones' },
  { to: '/reading', label: '阅读理解', icon: 'book' },
  { to: '/vocab', label: '生词本', icon: 'bookmark' },
  { to: '/dialogues', label: '情景对话', icon: 'chat' },
  { to: '/stats', label: '学习统计', icon: 'chart' },
  { to: '/settings', label: '设置', icon: 'sliders' },
];

function isStudyPath(p: string): boolean {
  return p === '/' || ['/words', '/dictation', '/reading', '/dialogues'].some((base) => p === base || p.startsWith(base + '/'));
}

function StudyTimer() {
  const location = useLocation();
  const { addStudySeconds } = useStore();
  const active = isStudyPath(location.pathname);
  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') addStudySeconds(10);
    }, 10000);
    return () => window.clearInterval(id);
  }, [active, addStudySeconds]);
  return null;
}

export function Layout() {
  const { state, toastMsg } = useStore();
  const streak = streakDays(state);
  const vocabCount = Object.keys(state.vocab).length;

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">
            <Icon name="cards" size={20} />
          </div>
          <div>
            <div className="brand-name">EngStep</div>
            <div className="brand-sub">拾级英语</div>
          </div>
        </div>
        <nav className="nav">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
            >
              <Icon name={item.icon} size={18} />
              <span>{item.label}</span>
              {item.to === '/vocab' && vocabCount > 0 && <span className="nav-count">{vocabCount}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-foot">
          <div className="side-stat">
            <Icon name="flame" size={16} />
            <span>
              连续打卡 <b>{streak}</b> 天
            </span>
          </div>
          <div className="side-note">数据仅保存在本机浏览器</div>
        </div>
      </aside>
      <main className="main">
        <StudyTimer />
        <Outlet />
      </main>
      {toastMsg && <div className="toast">{toastMsg}</div>}
    </div>
  );
}
