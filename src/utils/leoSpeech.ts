import { LeoVoiceId } from '../types';

export interface LeoVoicePreset {
  id: LeoVoiceId;
  label: string;
  shortLabel: string;
  lang: string;
  rate: number;
  pitch?: number;
}

export const LEO_VOICE_STORAGE_KEY = 'leo_voice_preset_v1';

export const LEO_VOICE_PRESETS: LeoVoicePreset[] = [
  {
    id: 'leo-original',
    label: 'Leo original (es-ES, velocidad 1.05)',
    shortLabel: 'Leo original (es-ES · 1.05x)',
    lang: 'es-ES',
    rate: 1.05,
  },
  {
    id: 'leo-pausado',
    label: 'Leo pausado (es-MX, velocidad 0.9, tono 0.9)',
    shortLabel: 'Leo pausado (es-MX · 0.9x)',
    lang: 'es-MX',
    rate: 0.9,
    pitch: 0.9,
  },
  {
    id: 'leo-energico',
    label: 'Leo enérgico (es-MX, velocidad 1.15, tono 1.1)',
    shortLabel: 'Leo enérgico (es-MX · 1.15x)',
    lang: 'es-MX',
    rate: 1.15,
    pitch: 1.1,
  },
];

export function getSavedLeoVoiceId(): LeoVoiceId {
  try {
    const raw = localStorage.getItem(LEO_VOICE_STORAGE_KEY);
    if (raw === 'leo-original' || raw === 'leo-pausado' || raw === 'leo-energico') {
      return raw;
    }
  } catch {
    // Ignore storage errors
  }
  return 'leo-original';
}

export function saveLeoVoiceId(voiceId: LeoVoiceId): void {
  try {
    localStorage.setItem(LEO_VOICE_STORAGE_KEY, voiceId);
  } catch {
    // Ignore storage errors
  }
}

export function getLeoVoicePreset(voiceId: LeoVoiceId): LeoVoicePreset {
  return LEO_VOICE_PRESETS.find((v) => v.id === voiceId) || LEO_VOICE_PRESETS[0];
}

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
}

export function stopLeoSpeech(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export function speakWithLeoVoice(
  text: string,
  voiceId: LeoVoiceId = 'leo-original',
  callbacks?: {
    onStart?: () => void;
    onEnd?: () => void;
    onError?: () => void;
  }
): boolean {
  if (!isSpeechSynthesisSupported() || !text.trim()) {
    callbacks?.onError?.();
    return false;
  }

  window.speechSynthesis.cancel();

  const preset = getLeoVoicePreset(voiceId);
  const utterance = new SpeechSynthesisUtterance(text);

  // Preserve original Leo voice: never force utterance.voice, set lang & rate (+ pitch only when preset specifies it)
  utterance.lang = preset.lang;
  utterance.rate = preset.rate;
  if (preset.pitch !== undefined) {
    utterance.pitch = preset.pitch;
  }

  utterance.onstart = () => callbacks?.onStart?.();
  utterance.onend = () => callbacks?.onEnd?.();
  utterance.onerror = () => callbacks?.onError?.();

  window.speechSynthesis.speak(utterance);
  return true;
}
