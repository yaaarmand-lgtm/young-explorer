/**
 * Автономный Web Audio синтезатор (0 внешних файлов) и русская озвучка (speechSynthesis).
 */

let audioCtx = null;
let isMuted = false;

export function setMuted(m) {
  isMuted = Boolean(m);
  if (isMuted) stopSpeaking();
}

export function getMuted() {
  return isMuted;
}

function getCtx() {
  if (isMuted) return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function tone({ freq = 440, freqEnd = null, dur = 0.18, type = 'triangle', gainPeak = 0.12, delay = 0 }) {
  const ctx = getCtx();
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (freqEnd !== null) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t + dur);
  }
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(gainPeak, t + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export function playShutter() {
  tone({ freq: 880, freqEnd: 180, dur: 0.09, type: 'square', gainPeak: 0.08 });
  tone({ freq: 1320, freqEnd: 440, dur: 0.07, type: 'triangle', gainPeak: 0.06, delay: 0.04 });
}

export function playStamp() {
  tone({ freq: 170, freqEnd: 58, dur: 0.2, type: 'sine', gainPeak: 0.26 });
  tone({ freq: 523.25, dur: 0.28, type: 'triangle', gainPeak: 0.12, delay: 0.08 });
  tone({ freq: 659.25, dur: 0.3, type: 'triangle', gainPeak: 0.11, delay: 0.14 });
  tone({ freq: 783.99, dur: 0.42, type: 'triangle', gainPeak: 0.11, delay: 0.2 });
}

export function playSparkle() {
  [587.33, 739.99, 880, 1174.66].forEach((f, i) => {
    tone({ freq: f, dur: 0.24, type: 'sine', gainPeak: 0.08, delay: i * 0.055 });
  });
}

export function playTick() {
  tone({ freq: 920, dur: 0.04, type: 'triangle', gainPeak: 0.05 });
}

export function playBell() {
  tone({ freq: 660, dur: 0.7, type: 'sine', gainPeak: 0.14 });
  tone({ freq: 990, dur: 0.55, type: 'sine', gainPeak: 0.09, delay: 0.1 });
  tone({ freq: 1320, dur: 0.7, type: 'sine', gainPeak: 0.08, delay: 0.2 });
}

export function playSeismoThud() {
  tone({ freq: 120, freqEnd: 42, dur: 0.26, type: 'sine', gainPeak: 0.24 });
}

export function playModeFx(mode) {
  if (mode === 'biolum') {
    tone({ freq: 392, dur: 0.35, type: 'sine', gainPeak: 0.09 });
    tone({ freq: 587, dur: 0.35, type: 'sine', gainPeak: 0.07, delay: 0.08 });
  } else if (mode === 'thermal') {
    tone({ freq: 220, freqEnd: 440, dur: 0.22, type: 'sawtooth', gainPeak: 0.05 });
  } else if (mode === 'fossil') {
    tone({ freq: 260, freqEnd: 110, dur: 0.14, type: 'triangle', gainPeak: 0.14 });
  } else {
    playSparkle();
  }
}

export function speak(text, { onEnd } = {}) {
  if (isMuted || !text || typeof window === 'undefined' || !('speechSynthesis' in window)) {
    if (onEnd) onEnd();
    return false;
  }
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(String(text));
    utter.lang = 'ru-RU';
    utter.rate = 0.94;
    utter.pitch = 1.04;
    const voices = window.speechSynthesis.getVoices() || [];
    const ruVoice =
      voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('ru') && /milena|katya|irina|google|yandex|siri/i.test(v.name)) ||
      voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('ru'));
    if (ruVoice) utter.voice = ruVoice;
    if (onEnd) {
      utter.onend = () => onEnd();
      utter.onerror = () => onEnd();
    }
    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    if (onEnd) onEnd();
    return false;
  }
}

export function stopSpeaking() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // игнорируем
    }
  }
}
