import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useStore } from '../store';
import { DIALOGUES, type DialogueLine, type DialogueScenario } from '../data/dialogues';
import {
  chatCompletion,
  dialogueSystemPrompt,
  isAiReady,
  parseDialogueResponse,
  type ChatMessage,
  type DialogueCorrection,
} from '../lib/ai';
import { speak, stopSpeaking } from '../lib/tts';
import { Icon } from '../components/Icon';
import { SpeakerButton } from '../components/SpeakerButton';

type Mode = 'script' | 'ai';

interface ScriptMsg {
  id: number;
  role: 'npc' | 'user';
  text: string;
  zh?: string;
}

interface AiUserMsg {
  id: string;
  role: 'user';
  text: string;
  correction?: DialogueCorrection;
}

interface AiNpcMsg {
  id: string;
  role: 'npc';
  text: string;
}

type AiMsg = AiUserMsg | AiNpcMsg;

const AI_TURNS_TO_FINISH = 4;
let msgCounter = 0;
const nextId = () => `m-${Date.now().toString(36)}-${msgCounter++}`;

function initialScriptMsgs(scenario: DialogueScenario): ScriptMsg[] {
  return [{ id: 0, role: 'npc', text: scenario.turns[0].npc.en, zh: scenario.turns[0].npc.zh }];
}

export function DialogueChatPage() {
  const { dialogueId } = useParams();
  const scenario = DIALOGUES.find((d) => d.id === dialogueId);

  if (!scenario) {
    return (
      <div className="page">
        <div className="study-done card">
          <div className="done-icon sky">
            <Icon name="chat" size={34} />
          </div>
          <h2>没有找到这个对话场景</h2>
          <p className="muted">回到情景对话列表，选择一个场景开始练习吧。</p>
          <div className="done-actions">
            <Link to="/dialogues" className="btn btn-primary">
              返回情景对话
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <DialogueSession key={scenario.id} scenario={scenario} />;
}

function DialogueSession({ scenario }: { scenario: DialogueScenario }) {
  const { state, markDialogueDone, addAiTurn, toast } = useStore();
  const aiReady = isAiReady(state.settings.ai);
  const voiceName = state.settings.ttsVoice;
  const autoSpeak = state.settings.autoSpeak;

  const [mode, setMode] = useState<Mode>('script');

  const [scriptMsgs, setScriptMsgs] = useState<ScriptMsg[]>(() => initialScriptMsgs(scenario));
  const [turnIndex, setTurnIndex] = useState(0);
  const [finished, setFinished] = useState(false);

  const [aiMsgs, setAiMsgs] = useState<AiMsg[]>([]);
  const [aiInput, setAiInput] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiTurnsDone, setAiTurnsDone] = useState(0);
  const aiBusyRef = useRef(false);
  const aiStartedRef = useRef(false);
  const aiTurnsRef = useRef(0);
  const aiDoneRef = useRef(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => () => stopSpeaking(), []);

  useEffect(() => {
    if (mode !== 'script' || scriptMsgs.length === 0) return;
    const last = scriptMsgs[scriptMsgs.length - 1];
    if (last.role === 'npc' && autoSpeak) {
      speak(last.text, { voiceName });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scriptMsgs]);

  useEffect(() => {
    if (mode !== 'ai' || !scrollRef.current) return;
    scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [mode, aiMsgs, aiBusy]);

  const switchMode = (next: Mode) => {
    if (next === mode) return;
    if (next === 'ai' && !aiReady) {
      toast('请先在「设置」中配置 AI 接口，才能使用自由对话');
      return;
    }
    stopSpeaking();
    setMode(next);
    setAiError(null);
    if (next === 'ai' && !aiStartedRef.current) {
      aiStartedRef.current = true;
      const opening: AiNpcMsg = { id: nextId(), role: 'npc', text: scenario.turns[0].npc.en };
      setAiMsgs([opening]);
      if (autoSpeak) speak(opening.text, { voiceName });
    }
  };

  const choose = (option: DialogueLine) => {
    if (finished) return;
    const isLast = turnIndex + 1 >= scenario.turns.length;
    setScriptMsgs((prev) => {
      const next: ScriptMsg[] = [...prev, { id: prev.length, role: 'user', text: option.en, zh: option.zh }];
      if (isLast) {
        next.push({ id: next.length, role: 'npc', text: scenario.closing.en, zh: scenario.closing.zh });
      } else {
        const nextTurn = scenario.turns[turnIndex + 1];
        next.push({ id: next.length, role: 'npc', text: nextTurn.npc.en, zh: nextTurn.npc.zh });
      }
      return next;
    });
    if (isLast) {
      setFinished(true);
      const first = markDialogueDone(scenario.id);
      toast(first ? '情景对话完成！+15 XP' : '情景对话完成！');
    } else {
      setTurnIndex((i) => i + 1);
    }
  };

  const restartScript = () => {
    stopSpeaking();
    setScriptMsgs(initialScriptMsgs(scenario));
    setTurnIndex(0);
    setFinished(false);
  };

  const sendAi = async () => {
    const text = aiInput.trim();
    if (!text || aiBusyRef.current) return;
    if (!aiReady) {
      setAiError('还没有配置 AI 接口，请先到「设置」填写 Base URL、API Key 和模型名。');
      return;
    }
    const userMsg: AiUserMsg = { id: nextId(), role: 'user', text };
    const history: AiMsg[] = [...aiMsgs, userMsg];
    const messages: ChatMessage[] = [
      { role: 'system', content: dialogueSystemPrompt(scenario.aiPrompt) },
      ...history.map((m): ChatMessage => ({ role: m.role === 'npc' ? 'assistant' : 'user', content: m.text })),
    ];
    setAiMsgs(history);
    setAiInput('');
    setAiError(null);
    setAiBusy(true);
    aiBusyRef.current = true;
    try {
      const raw = await chatCompletion(state.settings.ai, messages);
      const parsed = parseDialogueResponse(raw);
      setAiMsgs((prev) => {
        const withCorrection = prev.map((m) =>
          m.id === userMsg.id ? ({ ...m, correction: parsed.correction } as AiUserMsg) : m,
        );
        return [...withCorrection, { id: nextId(), role: 'npc', text: parsed.reply } as AiNpcMsg];
      });
      if (autoSpeak) speak(parsed.reply, { voiceName });
      addAiTurn();
      aiTurnsRef.current += 1;
      setAiTurnsDone(aiTurnsRef.current);
      if (!aiDoneRef.current && aiTurnsRef.current >= AI_TURNS_TO_FINISH) {
        aiDoneRef.current = true;
        const first = markDialogueDone(scenario.id);
        toast(
          first
            ? `AI 自由对话完成 ${AI_TURNS_TO_FINISH} 轮，今日对话任务已计入！+15 XP`
            : `AI 自由对话完成 ${AI_TURNS_TO_FINISH} 轮！`,
        );
      }
    } catch (err) {
      setAiMsgs((prev) => prev.filter((m) => m.id !== userMsg.id));
      setAiInput(text);
      setAiError(err instanceof Error ? err.message : 'AI 请求失败，请稍后再试');
    } finally {
      setAiBusy(false);
      aiBusyRef.current = false;
    }
  };

  const onAiKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) return;
    e.preventDefault();
    void sendAi();
  };

  const currentTurn = scenario.turns[turnIndex];

  return (
    <div className="page chat-page">
      <div className="reader-head">
        <div className="reader-head-main">
          <Link to="/dialogues" className="back-link">
            <Icon name="arrowLeft" size={16} />
            情景对话
          </Link>
          <h1>{scenario.title}</h1>
          <p className="reader-title-zh">{scenario.titleEn}</p>
          <div className="article-badges">
            <span className="pill blue">{scenario.level}</span>
            <span className="pill gray">你的角色：{scenario.userRole}</span>
            <span className="pill gray">AI / 对方：{scenario.npcRole}</span>
          </div>
        </div>
        <div className="mode-switch">
          <button
            type="button"
            className={`mode-btn${mode === 'script' ? ' active' : ''}`}
            onClick={() => switchMode('script')}
          >
            脚本对话
          </button>
          <button
            type="button"
            className={`mode-btn${mode === 'ai' ? ' active' : ''}${aiReady ? '' : ' locked'}`}
            onClick={() => switchMode('ai')}
          >
            <Icon name="sparkles" size={14} />
            AI 自由对话
          </button>
        </div>
      </div>

      {!aiReady && (
        <div className="banner info">
          <Icon name="info" size={16} />
          <span>
            AI 自由对话尚未启用：在
            <Link to="/settings" className="link">
              「设置」
            </Link>
            中填写 OpenAI 兼容接口的 API Key 即可解锁（可选，不影响脚本对话）。
          </span>
        </div>
      )}

      <div className="chat-layout">
        <section className="card chat-main">
          {mode === 'script' ? (
            <>
              <div className="chat-scroll" ref={scrollRef}>
                {scriptMsgs.map((m) => (
                  <div key={m.id} className={`chat-row ${m.role}`}>
                    <div className={`chat-avatar ${m.role}`}>{m.role === 'npc' ? scenario.npcRole.slice(0, 1) : '我'}</div>
                    <div className={`chat-bubble ${m.role}`}>
                      <div className="chat-text-line">
                        <span>{m.text}</span>
                        <SpeakerButton text={m.text} size={14} />
                      </div>
                      {m.zh && <div className="chat-zh">{m.zh}</div>}
                    </div>
                  </div>
                ))}
              </div>

              {finished ? (
                <div className="chat-done">
                  <div className="chat-done-head">
                    <Icon name="checkCircle" size={20} />
                    <span>对话完成！可以对照右侧的常用表达，再朗读一遍巩固。</span>
                  </div>
                  <div className="done-actions">
                    <button type="button" className="btn btn-primary" onClick={restartScript}>
                      <Icon name="refresh" size={15} />
                      再练一次
                    </button>
                    {aiReady && (
                      <button type="button" className="btn btn-outline" onClick={() => switchMode('ai')}>
                        <Icon name="sparkles" size={15} />
                        试试 AI 自由对话
                      </button>
                    )}
                    <Link to="/dialogues" className="btn btn-ghost">
                      返回列表
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="chat-options">
                  <div className="chat-options-label">
                    第 {turnIndex + 1} / {scenario.turns.length} 轮 · 选择你的回答
                  </div>
                  {currentTurn.options.map((opt, i) => (
                    <button key={i} type="button" className="option-btn" onClick={() => choose(opt)}>
                      <span className="option-en">{opt.en}</span>
                      <span className="option-zh">{opt.zh}</span>
                    </button>
                  ))}
                </div>
              )}
            </>
          ) : (
            <>
              <div className="chat-scroll" ref={scrollRef}>
                <div className="chat-ai-note">
                  <Icon name="sparkles" size={14} />
                  <span>
                    AI 正在扮演「{scenario.npcRole}」。用英语自由回复，每轮回复后 AI 会给出更自然的表达建议。完成 {AI_TURNS_TO_FINISH}{' '}
                    轮计入今日对话任务。
                  </span>
                </div>
                {aiMsgs.map((m) =>
                  m.role === 'npc' ? (
                    <div key={m.id} className="chat-row npc">
                      <div className="chat-avatar npc">{scenario.npcRole.slice(0, 1)}</div>
                      <div className="chat-bubble npc">
                        <div className="chat-text-line">
                          <span>{m.text}</span>
                          <SpeakerButton text={m.text} size={14} />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div key={m.id} className="chat-row user">
                      <div className="chat-avatar user">我</div>
                      <div className="chat-user-col">
                        <div className="chat-bubble user">
                          <div className="chat-text-line">
                            <span>{m.text}</span>
                          </div>
                        </div>
                        {m.correction && (m.correction.hasError || m.correction.explanation) && (
                          <div className={`correction ${m.correction.hasError ? 'error' : 'tip'}`}>
                            {m.correction.hasError ? (
                              <>
                                <div className="correction-label">更自然的表达</div>
                                {m.correction.corrected && (
                                  <div className="correction-fixed">
                                    <span>{m.correction.corrected}</span>
                                    <SpeakerButton text={m.correction.corrected} size={14} />
                                  </div>
                                )}
                                {m.correction.explanation && (
                                  <div className="correction-explain">{m.correction.explanation}</div>
                                )}
                              </>
                            ) : (
                              <>
                                <div className="correction-label">小提示</div>
                                <div className="correction-explain">{m.correction.explanation}</div>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  ),
                )}
                {aiBusy && (
                  <div className="chat-row npc">
                    <div className="chat-avatar npc">{scenario.npcRole.slice(0, 1)}</div>
                    <div className="chat-bubble npc typing">
                      <span className="dot" />
                      <span className="dot" />
                      <span className="dot" />
                    </div>
                  </div>
                )}
              </div>

              {aiError && <div className="form-error chat-error">{aiError}</div>}

              <div className="chat-composer">
                <textarea
                  className="textarea chat-input"
                  rows={2}
                  placeholder="用英语输入你的回答，按 Enter 发送（Shift+Enter 换行）…"
                  value={aiInput}
                  onChange={(e) => setAiInput(e.target.value)}
                  onKeyDown={onAiKey}
                  disabled={aiBusy}
                />
                <button type="button" className="btn btn-primary" onClick={() => void sendAi()} disabled={aiBusy || !aiInput.trim()}>
                  {aiBusy ? '等待回复…' : '发送'}
                </button>
              </div>
              <div className="chat-composer-hint muted">
                本次会话已完成 {aiTurnsDone} / {AI_TURNS_TO_FINISH} 轮
                {aiTurnsDone >= AI_TURNS_TO_FINISH && ' · 今日对话任务已计入'}
              </div>
            </>
          )}
        </section>

        <aside className="card chat-side">
          <div className="chat-side-block">
            <h3>场景说明</h3>
            <p>{scenario.scene}</p>
            <div className="scenario-roles">
              <span>
                <b>你的角色</b>
                {scenario.userRole}
              </span>
              <span>
                <b>对话对象</b>
                {scenario.npcRole}
              </span>
            </div>
          </div>
          <div className="chat-side-block">
            <h3>常用表达</h3>
            <ul className="phrase-list">
              {scenario.phrases.map((p, i) => (
                <li key={i}>
                  <div className="phrase-en">
                    <span>{p.en}</span>
                    <SpeakerButton text={p.en} size={14} />
                  </div>
                  <div className="phrase-zh">{p.zh}</div>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
