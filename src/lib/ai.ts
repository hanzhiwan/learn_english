import type { AiConfig } from '../types';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface AiPreset {
  id: string;
  name: string;
  baseUrl: string;
  model: string;
}

export const AI_PRESETS: AiPreset[] = [
  { id: 'deepseek', name: 'DeepSeek', baseUrl: 'https://api.deepseek.com', model: 'deepseek-chat' },
  { id: 'qwen', name: '通义千问', baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1', model: 'qwen-plus' },
  { id: 'openai', name: 'OpenAI', baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
];

export function isAiReady(ai: AiConfig): boolean {
  return ai.apiKey.trim().length > 0 && ai.baseUrl.trim().length > 0 && ai.model.trim().length > 0;
}

function endpoint(baseUrl: string): string {
  const base = baseUrl.trim().replace(/\/+$/, '');
  return base.endsWith('/chat/completions') ? base : `${base}/chat/completions`;
}

export async function chatCompletion(ai: AiConfig, messages: ChatMessage[]): Promise<string> {
  if (!isAiReady(ai)) throw new Error('尚未配置 AI 接口（Base URL、API Key 和模型名都需要填写）');
  let res: Response;
  try {
    res = await fetch(endpoint(ai.baseUrl), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ai.apiKey.trim()}`,
      },
      body: JSON.stringify({ model: ai.model.trim(), messages, temperature: 0.7 }),
    });
  } catch {
    throw new Error('无法连接到 AI 服务，请检查网络和 Base URL（也可能是该服务不允许浏览器直接调用）');
  }
  const text = await res.text();
  if (!res.ok) {
    let detail = text.slice(0, 200);
    try {
      const j = JSON.parse(text) as { error?: { message?: string }; message?: string };
      detail = j?.error?.message || j?.message || detail;
    } catch {
      // keep raw text
    }
    throw new Error(`AI 请求失败（${res.status}）：${detail || '未知错误'}`);
  }
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('AI 返回了无法解析的内容');
  }
  const content = (data as { choices?: { message?: { content?: string } }[] })?.choices?.[0]?.message?.content;
  if (typeof content !== 'string' || !content.trim()) throw new Error('AI 没有返回内容');
  return content;
}

export async function testAi(ai: AiConfig): Promise<string> {
  const reply = await chatCompletion(ai, [{ role: 'user', content: 'Please reply with exactly: OK' }]);
  return reply.trim();
}

export interface DialogueCorrection {
  hasError: boolean;
  corrected?: string;
  explanation?: string;
}

export interface DialogueAiResult {
  reply: string;
  correction?: DialogueCorrection;
}

export function dialogueSystemPrompt(aiPrompt: string): string {
  return [
    aiPrompt,
    '',
    'Important rules:',
    '- You are talking to a Chinese learner of English at a high-school / CET-4 level. Use simple, natural American English.',
    '- "reply" is what your character says next: 1-3 sentences, in character, English only, and always end with a question or prompt so the conversation keeps going.',
    '- Check ONLY the learner\'s latest message for grammar, spelling, or word-choice problems. If there are errors, set has_error to true, give a corrected version in "corrected", and explain briefly in Chinese in "explanation". If the message is fine (even if not perfect), set has_error to false and put a short encouraging tip or a more natural way to say it in "explanation" (Chinese).',
    '- Return ONLY one valid JSON object, with no markdown and no extra text:',
    '{"reply":"...","correction":{"has_error":false,"corrected":"...","explanation":"..."}}',
  ].join('\n');
}

export function parseDialogueResponse(raw: string): DialogueAiResult {
  let text = raw.trim();
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) text = fence[1].trim();
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start >= 0 && end > start) {
    try {
      const obj = JSON.parse(text.slice(start, end + 1)) as Record<string, unknown>;
      const reply = typeof obj.reply === 'string' ? obj.reply.trim() : '';
      if (reply) {
        const c = (obj.correction ?? {}) as Record<string, unknown>;
        const hasError = c.has_error === true || c.hasError === true;
        const corrected = typeof c.corrected === 'string' ? c.corrected.trim() : undefined;
        const explanation = typeof c.explanation === 'string' ? c.explanation.trim() : undefined;
        const correction: DialogueCorrection | undefined =
          corrected || explanation ? { hasError, corrected, explanation } : undefined;
        return { reply, correction };
      }
    } catch {
      // fall through to raw text
    }
  }
  return { reply: raw.trim() };
}

export async function explainWord(ai: AiConfig, word: string, context: string): Promise<string> {
  const content = await chatCompletion(ai, [
    {
      role: 'system',
      content: '你是一位耐心的英语老师，面向高中/四级水平的中国学生。回答要简洁、准确、直接，不要寒暄。',
    },
    {
      role: 'user',
      content: `请用中文解释单词 “${word}” 在下面句子中的意思：\n${context}\n\n请按以下格式回答，120字以内：\n词性与含义：...\n句中意思：...\n常用搭配：...`,
    },
  ]);
  return content.trim();
}
