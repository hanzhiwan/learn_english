import { useEffect, useState, useSyncExternalStore } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { Icon } from './Icon';
import type { IconName } from './Icon';
import { useStore } from '../store';
import { streakDays } from '../lib/daily';
import { getEffectiveTheme, subscribeTheme } from '../lib/theme';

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

const PRIMARY_NAV = NAV.slice(0, 4);
const MORE_NAV = NAV.slice(4);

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
  const { state, toastMsg, updateSettings, toast } = useStore();
  const theme = useSyncExternalStore(subscribeTheme, getEffectiveTheme);
  const streak = streakDays(state);
  const vocabCount = Object.keys(state.vocab).length;
  const location = useLocation();
  const [moreOpen, setMoreOpen] = useState(false);
  const moreActive = MORE_NAV.some((item) => location.pathname === item.to || location.pathname.startsWith(item.to + '/'));

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    updateSettings({ theme: next });
    toast(next === 'dark' ? '已切换到暗夜模式' : '已切换到浅色模式');
  };
  const themeActionLabel = theme === 'dark' ? '切换到浅色模式' : '切换到暗夜模式';

  useEffect(() => {
    setMoreOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!moreOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMoreOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [moreOpen]);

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
              title={item.label}
              className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
            >
              <Icon name={item.icon} size={18} />
              <span>{item.label}</span>
              {item.to === '/vocab' && vocabCount > 0 && <span className="nav-count">{vocabCount}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-foot">
          <button type="button" className="side-theme" onClick={toggleTheme} title={themeActionLabel} aria-label={themeActionLabel}>
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={16} />
            <span>{theme === 'dark' ? '浅色模式' : '暗夜模式'}</span>
          </button>
          <div className="side-stat">
            <Icon name="flame" size={16} />
            <span>
              连续打卡 <b>{streak}</b> 天
            </span>
          </div>
          <div className="side-note">数据仅保存在本机浏览器</div>
        </div>
      </aside>

      <header className="mobile-topbar">
        <div className="topbar-brand">
          <div className="brand-mark">
            <Icon name="cards" size={17} />
          </div>
          <div>
            <div className="brand-name">EngStep</div>
            <div className="brand-sub">拾级英语</div>
          </div>
        </div>
        <div className="topbar-actions">
          <div className="topbar-streak">
            <Icon name="flame" size={15} />
            <span>
              打卡 <b>{streak}</b> 天
            </span>
          </div>
          <button type="button" className="topbar-theme" onClick={toggleTheme} title={themeActionLabel} aria-label={themeActionLabel}>
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={16} />
          </button>
        </div>
      </header>

      <main className="main">
        <StudyTimer />
        <Outlet />
      </main>

      <nav className="bottom-nav" aria-label="主导航">
        {PRIMARY_NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) => `bn-item${isActive ? ' active' : ''}`}
          >
            <Icon name={item.icon} size={21} />
            <span>{item.label}</span>
          </NavLink>
        ))}
        <button
          type="button"
          className={`bn-item bn-more${moreActive || moreOpen ? ' active' : ''}`}
          onClick={() => setMoreOpen((v) => !v)}
          aria-expanded={moreOpen}
          aria-controls="more-sheet"
        >
          <Icon name="more" size={21} />
          <span>更多</span>
        </button>
      </nav>

      {moreOpen && (
        <div className="sheet-layer">
          <div className="sheet-backdrop" onClick={() => setMoreOpen(false)} />
          <div className="more-sheet" id="more-sheet" role="dialog" aria-modal="true" aria-label="更多功能">
            <div className="more-sheet-head">
              <span>更多功能</span>
              <button type="button" className="icon-btn" onClick={() => setMoreOpen(false)} aria-label="关闭">
                <Icon name="x" size={18} />
              </button>
            </div>
            <div className="more-sheet-grid">
              {MORE_NAV.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) => `more-item${isActive ? ' active' : ''}`}
                >
                  <span className="more-item-icon">
                    <Icon name={item.icon} size={19} />
                  </span>
                  <span>{item.label}</span>
                  {item.to === '/vocab' && vocabCount > 0 && <span className="nav-count">{vocabCount}</span>}
                </NavLink>
              ))}
            </div>
          </div>
        </div>
      )}

      {toastMsg && <div className="toast">{toastMsg}</div>}
    </div>
  );
}
