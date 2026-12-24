import { Icon } from './Icon';
import { speak } from '../lib/tts';
import { useStore } from '../store';

export function SpeakerButton({
  text,
  rate,
  size = 16,
  className = '',
  label,
}: {
  text: string;
  rate?: number;
  size?: number;
  className?: string;
  label?: string;
}) {
  const { state, toast } = useStore();
  return (
    <button
      type="button"
      className={`icon-btn ${className}`.trim()}
      title={label ?? '朗读'}
      aria-label={label ?? '朗读'}
      onClick={(e) => {
        e.stopPropagation();
        const ok = speak(text, { rate, voiceName: state.settings.ttsVoice });
        if (!ok) toast('当前浏览器不支持语音朗读，建议使用 Chrome 或 Edge');
      }}
    >
      <Icon name="volume" size={size} />
    </button>
  );
}
