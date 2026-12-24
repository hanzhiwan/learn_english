let cachedVoices: SpeechSynthesisVoice[] = [];
let attached = false;

export function isTtsSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
}

function refreshVoices() {
  if (!isTtsSupported()) return;
  try {
    cachedVoices = window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith('en'));
  } catch {
    cachedVoices = [];
  }
}

function ensureAttached() {
  if (attached || !isTtsSupported()) return;
  attached = true;
  refreshVoices();
  window.speechSynthesis.addEventListener('voiceschanged', refreshVoices);
}

export function getEnglishVoices(): SpeechSynthesisVoice[] {
  if (!isTtsSupported()) return [];
  ensureAttached();
  if (cachedVoices.length === 0) refreshVoices();
  return cachedVoices;
}

export function subscribeVoices(cb: () => void): () => void {
  if (!isTtsSupported()) return () => undefined;
  ensureAttached();
  const handler = () => {
    refreshVoices();
    cb();
  };
  window.speechSynthesis.addEventListener('voiceschanged', handler);
  return () => window.speechSynthesis.removeEventListener('voiceschanged', handler);
}

function pickVoice(voiceName?: string): SpeechSynthesisVoice | undefined {
  const all = getEnglishVoices();
  if (all.length === 0) return undefined;
  if (voiceName) {
    const exact = all.find((v) => v.name === voiceName);
    if (exact) return exact;
  }
  return (
    all.find((v) => v.lang === 'en-US' && /google us/i.test(v.name)) ??
    all.find((v) => v.lang === 'en-US') ??
    all.find((v) => v.lang.toLowerCase().startsWith('en-us')) ??
    all.find((v) => v.lang.toLowerCase().startsWith('en')) ??
    all[0]
  );
}

export interface SpeakOptions {
  rate?: number;
  voiceName?: string;
}

export function speak(text: string, opts: SpeakOptions = {}): boolean {
  if (!isTtsSupported() || !text.trim()) return false;
  const synth = window.speechSynthesis;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-US';
  const voice = pickVoice(opts.voiceName);
  if (voice) {
    u.voice = voice;
    u.lang = voice.lang;
  }
  u.rate = opts.rate ?? 1;
  u.pitch = 1;
  const wasBusy = synth.speaking || synth.pending;
  synth.cancel();
  if (wasBusy) window.setTimeout(() => synth.speak(u), 80);
  else synth.speak(u);
  return true;
}

export function stopSpeaking() {
  if (isTtsSupported()) window.speechSynthesis.cancel();
}
