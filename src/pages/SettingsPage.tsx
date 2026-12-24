import { useEffect, useRef, useState, useSyncExternalStore, type ChangeEvent } from 'react';
import { createDefaultState, useStore } from '../store';
import type { AiConfig, AppState, ThemeMode } from '../types';
import { AI_PRESETS, isAiReady, testAi } from '../lib/ai';
import { dateKey } from '../lib/date';
import { getEnglishVoices, isTtsSupported, speak, subscribeVoices } from '../lib/tts';
import {
  formatMinutes,
  getEffectiveTheme,
  getThemeSource,
  parseTimeToMinutes,
  subscribeTheme,
} from '../lib/theme';
import { Icon } from '../components/Icon';
import type { IconName } from '../components/Icon';

interface GoalDraft {
  dailyMinutes: number;
  newWordsPerDay: number;
  dictationPerDay: number;
  readingPerDay: number;
  dialoguePerDay: number;
}

type GoalKey = keyof GoalDraft;

const GOAL_FIELDS: { key: GoalKey; label: string; unit: string; min: number; max: number; hint: string }[] = [
  { key: 'dailyMinutes', label: '每日学习时长', unit: '分钟', min: 10, max: 240, hint: '推荐 45 分钟以上' },
  { key: 'newWordsPerDay', label: '每日新词', unit: '个', min: 3, max: 50, hint: '新学单词卡片的目标数量' },
  { key: 'dictationPerDay', label: '每日听写', unit: '句', min: 1, max: 20, hint: '今日听写任务的句子数' },
  { key: 'readingPerDay', label: '每日阅读', unit: '篇', min: 1, max: 5, hint: '完成阅读并计分的篇数' },
  { key: 'dialoguePerDay', label: '每日对话', unit: '个场景', min: 1, max: 5, hint: '完成情景对话的场景数' },
];

const SAMPLE_TEXT = 'Learning English step by step is the fastest way to improve. Listen, repeat, and enjoy the process.';

const THEME_MODES: { value: ThemeMode; label: string; hint: string; icon: IconName }[] = [
  { value: 'light', label: '浅色', hint: '始终使用明亮外观', icon: 'sun' },
  { value: 'dark', label: '暗夜模式', hint: '始终使用深色外观', icon: 'moon' },
  { value: 'auto', label: '自动切换', hint: '夜间时段自动暗夜', icon: 'clock' },
];

const THEME_SOURCE_TEXT: Record<string, string> = {
  light: '当前：浅色 · 手动选择',
  dark: '当前：暗夜 · 手动选择',
  night: '当前：暗夜 · 夜间时段',
  system: '当前：暗夜 · 跟随系统',
  day: '当前：浅色 · 白天时段',
};

function clampGoal(draft: GoalDraft): GoalDraft {
  const out = { ...draft };
  for (const f of GOAL_FIELDS) {
    const raw = Number(out[f.key]);
    const n = Number.isFinite(raw) ? Math.round(raw) : f.min;
    out[f.key] = Math.min(f.max, Math.max(f.min, n));
  }
  return out;
}

function isBackupShape(obj: unknown): obj is AppState {
  if (!obj || typeof obj !== 'object') return false;
  const o = obj as Record<string, unknown>;
  return (
    o.version === 1 &&
    typeof o.settings === 'object' &&
    o.settings !== null &&
    typeof o.cards === 'object' &&
    o.cards !== null &&
    typeof o.days === 'object' &&
    o.days !== null
  );
}

export function SettingsPage() {
  const { state, updateSettings, replaceState, resetAll, toast } = useStore();
  const defaults = createDefaultState();
  const effectiveTheme = useSyncExternalStore(subscribeTheme, getEffectiveTheme);
  const themeSource = useSyncExternalStore(subscribeTheme, getThemeSource);
  const settings = state.settings;

  const setNightTime = (key: 'nightStart' | 'nightEnd', raw: string) => {
    const mins = parseTimeToMinutes(raw);
    if (mins === null) return;
    updateSettings(key === 'nightStart' ? { nightStart: mins } : { nightEnd: mins });
  };

  const sameNightTime = settings.nightStart === settings.nightEnd;
  const nightRangeText = `夜间时段 ${formatMinutes(settings.nightStart)} – ${
    settings.nightEnd <= settings.nightStart ? '次日 ' : ''
  }${formatMinutes(settings.nightEnd)}`;

  const [goal, setGoal] = useState<GoalDraft>({
    dailyMinutes: state.settings.dailyMinutes,
    newWordsPerDay: state.settings.newWordsPerDay,
    dictationPerDay: state.settings.dictationPerDay,
    readingPerDay: state.settings.readingPerDay,
    dialoguePerDay: state.settings.dialoguePerDay,
  });

  const [aiDraft, setAiDraft] = useState<AiConfig>({ ...state.settings.ai });
  const [showKey, setShowKey] = useState(false);
  const [aiTest, setAiTest] = useState<{ state: 'idle' | 'testing' | 'ok' | 'fail'; message: string }>({
    state: 'idle',
    message: '',
  });

  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(() => getEnglishVoices());
  const [dataMsg, setDataMsg] = useState<{ ok: boolean; message: string } | null>(null);
  const importRef = useRef<HTMLInputElement>(null);

  useEffect(() => subscribeVoices(() => setVoices(getEnglishVoices())), []);

  const ttsSupported = isTtsSupported();
  const aiReadySaved = isAiReady(state.settings.ai);
  const sortedVoices = [...voices].sort((a, b) => {
    const au = a.lang.toLowerCase().startsWith('en-us') ? 0 : 1;
    const bu = b.lang.toLowerCase().startsWith('en-us') ? 0 : 1;
    return au - bu || a.name.localeCompare(b.name);
  });

  const saveGoal = () => {
    const clamped = clampGoal(goal);
    setGoal(clamped);
    updateSettings(clamped);
    toast('每日目标已保存');
  };

  const applyPreset = (preset: (typeof AI_PRESETS)[number]) => {
    setAiDraft((d) => ({ ...d, baseUrl: preset.baseUrl, model: preset.model }));
    setAiTest({ state: 'idle', message: '' });
  };

  const runTest = async () => {
    if (!isAiReady(aiDraft)) {
      setAiTest({ state: 'fail', message: '请先填写 Base URL、API Key 和模型名，再测试连接。' });
      return;
    }
    setAiTest({ state: 'testing', message: '正在连接 AI 服务…' });
    try {
      const reply = await testAi(aiDraft);
      setAiTest({ state: 'ok', message: `连接成功！模型回复：${reply.slice(0, 60)}` });
    } catch (err) {
      setAiTest({ state: 'fail', message: err instanceof Error ? err.message : '连接失败，请检查配置' });
    }
  };

  const saveAi = () => {
    updateSettings({
      ai: { baseUrl: aiDraft.baseUrl.trim(), apiKey: aiDraft.apiKey.trim(), model: aiDraft.model.trim() },
    });
    setAiDraft((d) => ({ ...d, baseUrl: d.baseUrl.trim(), apiKey: d.apiKey.trim(), model: d.model.trim() }));
    toast(isAiReady({ ...aiDraft }) ? 'AI 配置已保存，AI 功能已启用' : 'AI 配置已保存（尚未填写完整，AI 功能暂未启用）');
  };

  const testVoice = () => {
    if (!ttsSupported) {
      toast('当前浏览器不支持语音朗读，建议使用 Chrome 或 Edge');
      return;
    }
    speak(SAMPLE_TEXT, { voiceName: state.settings.ttsVoice });
  };

  const exportBackup = () => {
    const data = JSON.stringify(state, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `engstep-backup-${dateKey()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setDataMsg({ ok: true, message: '备份文件已导出到浏览器的下载文件夹。' });
  };

  const onImportFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    file.text()
      .then((text) => {
        let parsed: unknown;
        try {
          parsed = JSON.parse(text);
        } catch {
          setDataMsg({ ok: false, message: '导入失败：文件不是有效的 JSON 备份。' });
          return;
        }
        if (!isBackupShape(parsed)) {
          setDataMsg({ ok: false, message: '导入失败：备份文件格式不正确或版本不兼容。' });
          return;
        }
        if (!window.confirm('导入备份会覆盖当前所有学习数据（卡片、生词本、学习记录和设置），确定继续吗？')) return;
        replaceState(parsed);
        setGoal({
          dailyMinutes: parsed.settings.dailyMinutes,
          newWordsPerDay: parsed.settings.newWordsPerDay,
          dictationPerDay: parsed.settings.dictationPerDay,
          readingPerDay: parsed.settings.readingPerDay,
          dialoguePerDay: parsed.settings.dialoguePerDay,
        });
        setAiDraft({ ...parsed.settings.ai });
        setAiTest({ state: 'idle', message: '' });
        setDataMsg({ ok: true, message: '备份已导入，学习数据已恢复。' });
        toast('备份已导入');
      })
      .catch(() => {
        setDataMsg({ ok: false, message: '导入失败：无法读取该文件。' });
      });
  };

  const handleReset = () => {
    if (
      !window.confirm(
        '确定要重置所有数据吗？学习记录、单词卡片、生词本、自定义词表与文章、AI 配置都会被清空，且无法恢复。建议先导出备份。',
      )
    ) {
      return;
    }
    resetAll();
    setGoal({
      dailyMinutes: defaults.settings.dailyMinutes,
      newWordsPerDay: defaults.settings.newWordsPerDay,
      dictationPerDay: defaults.settings.dictationPerDay,
      readingPerDay: defaults.settings.readingPerDay,
      dialoguePerDay: defaults.settings.dialoguePerDay,
    });
    setAiDraft({ ...defaults.settings.ai });
    setAiTest({ state: 'idle', message: '' });
    setDataMsg({ ok: true, message: '已重置所有数据，一切回到初始状态。' });
    toast('已重置所有数据');
  };

  const stats = {
    cards: Object.keys(state.cards).length,
    vocab: Object.keys(state.vocab).length,
    words: state.userWords.length,
    articles: state.userArticles.length,
    days: Object.keys(state.days).length,
  };

  return (
    <div className="page settings-page">
      <div className="page-head">
        <div>
          <h1>设置与数据</h1>
          <p className="page-sub">调整外观与夜间模式、每日目标，配置可选的 AI 接口与朗读语音，管理你的本地学习数据。</p>
        </div>
      </div>

      <section className="card settings-card">
        <div className="card-head">
          <h2>外观与夜间模式</h2>
          <span className={`pill ${effectiveTheme === 'dark' ? 'indigo' : 'blue'}`}>
            {THEME_SOURCE_TEXT[themeSource] ?? '当前：浅色'}
          </span>
        </div>
        <p className="muted">
          选择「自动切换」后，进入夜间时段会自动使用暗夜模式，白天恢复浅色；如果设备系统已开启深色外观，白天也会跟随系统。切换立即生效，并保存在本机。
        </p>
        <div className="theme-options" role="radiogroup" aria-label="外观模式">
          {THEME_MODES.map((m) => (
            <button
              key={m.value}
              type="button"
              role="radio"
              aria-checked={settings.theme === m.value}
              className={`theme-option${settings.theme === m.value ? ' active' : ''}`}
              onClick={() => updateSettings({ theme: m.value })}
            >
              <Icon name={m.icon} size={18} />
              <span>
                <b>{m.label}</b>
                <small>{m.hint}</small>
              </span>
            </button>
          ))}
        </div>
        {settings.theme === 'auto' && (
          <div className="night-range">
            <label className="night-field">
              <span>夜间开始</span>
              <input
                type="time"
                value={formatMinutes(settings.nightStart)}
                onChange={(e) => setNightTime('nightStart', e.target.value)}
              />
            </label>
            <span className="night-sep" aria-hidden="true">
              至
            </span>
            <label className="night-field">
              <span>夜间结束</span>
              <input
                type="time"
                value={formatMinutes(settings.nightEnd)}
                onChange={(e) => setNightTime('nightEnd', e.target.value)}
              />
            </label>
            <p className={`night-note${sameNightTime ? ' warn' : ''}`}>
              {sameNightTime
                ? '开始与结束时间相同，夜间自动切换不会生效。'
                : `${nightRangeText}。跨过午夜时结束时间可以早于开始时间，例如 22:00 至 06:30。`}
            </p>
          </div>
        )}
      </section>

      <section className="card settings-card">
        <div className="card-head">
          <h2>每日目标</h2>
          <span className="muted">任务包按以下目标生成，打卡与统计也以此为准</span>
        </div>
        <div className="goal-grid">
          {GOAL_FIELDS.map((f) => (
            <label key={f.key} className="goal-field">
              <span className="goal-label">{f.label}</span>
              <span className="goal-input">
                <input
                  type="number"
                  min={f.min}
                  max={f.max}
                  value={Number.isFinite(goal[f.key]) ? goal[f.key] : ''}
                  onChange={(e) => setGoal((g) => ({ ...g, [f.key]: Number(e.target.value) }))}
                />
                <span className="goal-unit">{f.unit}</span>
              </span>
              <span className="goal-hint muted">
                {f.hint}（{f.min}–{f.max}）
              </span>
            </label>
          ))}
        </div>
        <div className="settings-actions">
          <button type="button" className="btn btn-primary" onClick={saveGoal}>
            保存每日目标
          </button>
          <span className="muted">当前：每日 {state.settings.dailyMinutes} 分钟 · 新词 {state.settings.newWordsPerDay} 个 · 听写 {state.settings.dictationPerDay} 句</span>
        </div>
      </section>

      <section className="card settings-card">
        <div className="card-head">
          <h2>AI 设置（可选）</h2>
          <span className={`pill ${aiReadySaved ? 'green' : 'gray'}`}>{aiReadySaved ? '已配置' : '未配置'}</span>
        </div>
        <p className="muted">
          所有学习功能不依赖 AI 也能完整使用。如果你有 OpenAI 兼容接口（如 DeepSeek、通义千问、OpenAI）的 API Key，配置后即可解锁情景对话的「AI
          自由对话 + 表达纠错」和阅读中的「AI 解释单词」。
        </p>
        <div className="preset-row">
          <span className="muted">快速填充：</span>
          {AI_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`chip${aiDraft.baseUrl.trim() === p.baseUrl ? ' active' : ''}`}
              onClick={() => applyPreset(p)}
            >
              {p.name}
            </button>
          ))}
        </div>
        <div className="ai-form">
          <label className="form-field">
            <span>Base URL</span>
            <input
              type="text"
              className="input"
              placeholder="https://api.deepseek.com"
              value={aiDraft.baseUrl}
              onChange={(e) => setAiDraft((d) => ({ ...d, baseUrl: e.target.value }))}
            />
          </label>
          <label className="form-field">
            <span>模型名称</span>
            <input
              type="text"
              className="input"
              placeholder="deepseek-chat"
              value={aiDraft.model}
              onChange={(e) => setAiDraft((d) => ({ ...d, model: e.target.value }))}
            />
          </label>
          <label className="form-field">
            <span>API Key</span>
            <div className="key-input">
              <input
                type={showKey ? 'text' : 'password'}
                className="input"
                placeholder="sk-..."
                autoComplete="off"
                value={aiDraft.apiKey}
                onChange={(e) => setAiDraft((d) => ({ ...d, apiKey: e.target.value }))}
              />
              <button
                type="button"
                className="icon-btn"
                title={showKey ? '隐藏 Key' : '显示 Key'}
                onClick={() => setShowKey((v) => !v)}
              >
                <Icon name="eye" size={16} />
              </button>
            </div>
          </label>
        </div>
        <p className="muted settings-note">
          接口地址会自动拼接 <code>/chat/completions</code>。API Key
          只保存在你本机浏览器中，不会上传到任何其他服务器；对话与解释请求由浏览器直接发往上面的 Base URL。
        </p>
        <div className="settings-actions">
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => void runTest()}
            disabled={aiTest.state === 'testing'}
          >
            <Icon name="sparkles" size={15} />
            {aiTest.state === 'testing' ? '测试中…' : '测试连接'}
          </button>
          <button type="button" className="btn btn-primary" onClick={saveAi}>
            保存 AI 配置
          </button>
        </div>
        {aiTest.state !== 'idle' && (
          <div className={`test-result ${aiTest.state === 'ok' ? 'ok' : aiTest.state === 'fail' ? 'fail' : 'pending'}`}>
            {aiTest.message}
          </div>
        )}
      </section>

      <section className="card settings-card">
        <div className="card-head">
          <h2>朗读语音</h2>
          <span className="muted">美式发音优先</span>
        </div>
        <div className="voice-row">
          <label className="form-field voice-field">
            <span>英语语音</span>
            <select
              className="input"
              value={state.settings.ttsVoice}
              onChange={(e) => updateSettings({ ttsVoice: e.target.value })}
            >
              <option value="">自动推荐（优先美式发音）</option>
              {sortedVoices.map((v) => (
                <option key={v.name} value={v.name}>
                  {v.name}（{v.lang}）{v.default ? ' · 系统默认' : ''}
                </option>
              ))}
            </select>
          </label>
          <button type="button" className="btn btn-soft" onClick={testVoice}>
            <Icon name="volume" size={15} />
            试听
          </button>
        </div>
        {!ttsSupported && (
          <div className="form-error">当前浏览器不支持语音朗读（Web Speech API），建议使用 Chrome 或 Edge。</div>
        )}
        {ttsSupported && sortedVoices.length === 0 && (
          <p className="muted settings-note">正在等待浏览器返回可用语音。如果列表一直为空，请确认系统已安装英语语音包。</p>
        )}
        <label className="switch-row">
          <div>
            <b>自动朗读</b>
            <div className="muted">学习新词、听写播放与情景对话时自动朗读英文</div>
          </div>
          <input
            type="checkbox"
            className="switch"
            checked={state.settings.autoSpeak}
            onChange={(e) => updateSettings({ autoSpeak: e.target.checked })}
          />
        </label>
      </section>

      <section className="card settings-card">
        <div className="card-head">
          <h2>数据管理</h2>
          <span className="muted">纯本地存储 · 无需账号</span>
        </div>
        <p className="muted">
          你的所有数据（学习记录、卡片、生词本、自定义词表和文章、设置）只保存在本机浏览器中。更换浏览器、清理浏览器数据或换电脑前，建议先导出备份。
        </p>
        <div className="data-summary">
          <span className="pill blue">计划中单词 {stats.cards}</span>
          <span className="pill teal">生词本 {stats.vocab}</span>
          <span className="pill indigo">自定义词 {stats.words}</span>
          <span className="pill amber">自定义文章 {stats.articles}</span>
          <span className="pill gray">学习记录 {stats.days} 天</span>
        </div>
        <div className="settings-actions">
          <button type="button" className="btn btn-outline" onClick={exportBackup}>
            <Icon name="download" size={15} />
            导出备份（JSON）
          </button>
          <button type="button" className="btn btn-outline" onClick={() => importRef.current?.click()}>
            <Icon name="upload" size={15} />
            导入备份
          </button>
          <input ref={importRef} type="file" accept=".json,application/json" onChange={onImportFile} hidden />
          <button type="button" className="btn btn-danger-soft" onClick={handleReset}>
            <Icon name="trash" size={15} />
            重置所有数据
          </button>
        </div>
        {dataMsg && <div className={`test-result ${dataMsg.ok ? 'ok' : 'fail'}`}>{dataMsg.message}</div>}
      </section>
    </div>
  );
}
