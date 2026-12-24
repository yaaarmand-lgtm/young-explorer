/**
 * Живая русская нейросетевая озвучка (локальные MP3 с fallback на speechSynthesis)
 * и тёплый Web Audio синтезатор (без резких «компьютерных» писков).
 */

let audioCtx = null;
let isMuted = false;

let voiceAudio = null;
let activeCallbacks = null;
let activeClipId = null;
let activeTriggerEl = null;

function setSpeakingTrigger(el) {
  if (activeTriggerEl && activeTriggerEl !== el) {
    activeTriggerEl.classList.remove('is-speaking');
  }
  activeTriggerEl = el || null;
  if (activeTriggerEl) activeTriggerEl.classList.add('is-speaking');
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pauseSpeaking();
  });
}

function ensureVoiceAudio() {
  if (typeof Audio === 'undefined') return null;
  if (!voiceAudio) {
    voiceAudio = new Audio();
    voiceAudio.preload = 'auto';
    voiceAudio.playsInline = true;
    voiceAudio.setAttribute('playsinline', '');
  }
  return voiceAudio;
}

export function setMuted(m) {
  isMuted = Boolean(m);
  if (isMuted) stopSpeaking();
}

export function getMuted() {
  return isMuted;
}

export function isVoicePlaying() {
  return Boolean(voiceAudio && !voiceAudio.paused && !voiceAudio.ended && voiceAudio.currentSrc);
}

export function isVoicePaused() {
  return Boolean(voiceAudio && voiceAudio.paused && !voiceAudio.ended && voiceAudio.currentTime > 0 && voiceAudio.currentSrc);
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

function tone({ freq = 440, freqEnd = null, dur = 0.22, type = 'sine', gainPeak = 0.1, delay = 0, attack = 0.012 }) {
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
  gain.gain.exponentialRampToValueAtTime(gainPeak, t + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.03);
}

// Мягкий затвор фотоаппарата (без резкого square)
export function playShutter() {
  tone({ freq: 620, freqEnd: 160, dur: 0.08, type: 'triangle', gainPeak: 0.11 });
  tone({ freq: 1180, freqEnd: 460, dur: 0.06, type: 'sine', gainPeak: 0.06, delay: 0.04 });
}

// Тёплая маримбовая сургучная печать
export function playStamp() {
  tone({ freq: 165, freqEnd: 62, dur: 0.19, type: 'sine', gainPeak: 0.22 });
  tone({ freq: 523.25, dur: 0.28, type: 'sine', gainPeak: 0.11, delay: 0.08 });
  tone({ freq: 659.25, dur: 0.32, type: 'sine', gainPeak: 0.1, delay: 0.14 });
  tone({ freq: 783.99, dur: 0.44, type: 'triangle', gainPeak: 0.08, delay: 0.2 });
}

// Переливчатый колокольчик-искра
export function playSparkle() {
  [587.33, 739.99, 880, 1174.66].forEach((f, i) => {
    tone({ freq: f, dur: 0.28, type: 'sine', gainPeak: 0.075, delay: i * 0.06 });
  });
}

// Лёгкий перелив кисти при стирании в «Машине времени» (с защитой от спама)
let lastBrushFxAt = 0;
const BRUSH_NOTES = [783.99, 880, 1046.5, 1174.66, 1318.5];
let brushNoteIdx = 0;
export function playBrushSparkle() {
  const now = Date.now();
  if (now - lastBrushFxAt < 240) return;
  lastBrushFxAt = now;
  const f = BRUSH_NOTES[brushNoteIdx % BRUSH_NOTES.length];
  brushNoteIdx++;
  tone({ freq: f, dur: 0.16, type: 'sine', gainPeak: 0.032 });
}

// Тихий деревянный тик песочных часов
export function playTick() {
  tone({ freq: 740, freqEnd: 520, dur: 0.04, type: 'sine', gainPeak: 0.04 });
}

// Тёплый звонок окончания таймера
export function playBell() {
  tone({ freq: 587.33, dur: 0.75, type: 'sine', gainPeak: 0.13 });
  tone({ freq: 880, dur: 0.65, type: 'sine', gainPeak: 0.09, delay: 0.09 });
  tone({ freq: 1174.66, dur: 0.85, type: 'sine', gainPeak: 0.07, delay: 0.18 });
}

// 4 тёплые маримба-ноты пентатоники для «Палитры-ксилофона»
const MARIMBA_NOTES = [523.25, 659.25, 783.99, 1046.5];
export function playMarimbaNote(index = 0) {
  const f = MARIMBA_NOTES[((index % MARIMBA_NOTES.length) + MARIMBA_NOTES.length) % MARIMBA_NOTES.length];
  tone({ freq: f, dur: 0.32, type: 'sine', gainPeak: 0.13, attack: 0.006 });
  tone({ freq: f * 2, dur: 0.14, type: 'triangle', gainPeak: 0.038, attack: 0.004 });
}

// Глухой мягкий топот для сейсмографа
export function playSeismoThud() {
  tone({ freq: 132, freqEnd: 46, dur: 0.24, type: 'sine', gainPeak: 0.22 });
}

export function playModeFx(mode) {
  if (mode === 'biolum') {
    tone({ freq: 392, dur: 0.34, type: 'sine', gainPeak: 0.08 });
    tone({ freq: 587.33, dur: 0.38, type: 'sine', gainPeak: 0.065, delay: 0.08 });
  } else if (mode === 'fossil') {
    tone({ freq: 240, freqEnd: 115, dur: 0.15, type: 'triangle', gainPeak: 0.12 });
  } else if (mode === 'portal') {
    tone({ freq: 220, freqEnd: 440, dur: 0.28, type: 'sine', gainPeak: 0.08 });
    tone({ freq: 330, freqEnd: 660, dur: 0.3, type: 'sine', gainPeak: 0.055, delay: 0.07 });
  } else {
    playSparkle();
  }
}

function speakSynthesis(text, { onEnd, onPlayState } = {}) {
  if (isMuted || !text || typeof window === 'undefined' || !('speechSynthesis' in window)) {
    if (onPlayState) onPlayState('idle');
    if (onEnd) onEnd();
    return false;
  }
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(String(text));
    utter.lang = 'ru-RU';
    utter.rate = 0.99;
    utter.pitch = 1.1;
    const voices = window.speechSynthesis.getVoices() || [];
    const ruVoice =
      voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('ru') && /enhanced|premium|katya|milena|svetlana|irina|siri/i.test(v.name)) ||
      voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('ru'));
    if (ruVoice) utter.voice = ruVoice;
    utter.onstart = () => { if (onPlayState) onPlayState('playing'); };
    utter.onend = () => {
      if (onPlayState) onPlayState('ended');
      if (onEnd) onEnd();
    };
    utter.onerror = () => {
      if (onPlayState) onPlayState('idle');
      if (onEnd) onEnd();
    };
    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    if (onPlayState) onPlayState('idle');
    if (onEnd) onEnd();
    return false;
  }
}

export function stopSpeaking() {
  activeCallbacks = null;
  activeClipId = null;
  if (activeTriggerEl) {
    activeTriggerEl.classList.remove('is-speaking');
    activeTriggerEl = null;
  }
  if (voiceAudio) {
    try {
      voiceAudio.ontimeupdate = null;
      voiceAudio.onended = null;
      voiceAudio.onerror = null;
      voiceAudio.onplay = null;
      voiceAudio.onpause = null;
      voiceAudio.pause();
      voiceAudio.currentTime = 0;
      voiceAudio.removeAttribute('src');
    } catch {
      // игнорируем
    }
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // игнорируем
    }
  }
}

export function pauseSpeaking() {
  if (voiceAudio && !voiceAudio.paused && voiceAudio.currentSrc) {
    try { voiceAudio.pause(); } catch {}
    if (activeCallbacks?.onPlayState) activeCallbacks.onPlayState('paused');
    return true;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.pause();
      if (activeCallbacks?.onPlayState) activeCallbacks.onPlayState('paused');
      return true;
    } catch {}
  }
  return false;
}

export function resumeSpeaking() {
  if (isMuted) return false;
  if (voiceAudio && voiceAudio.paused && voiceAudio.currentSrc && !voiceAudio.ended) {
    voiceAudio.play().then(() => {
      if (activeCallbacks?.onPlayState) activeCallbacks.onPlayState('playing');
    }).catch(() => {});
    return true;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.resume();
      if (activeCallbacks?.onPlayState) activeCallbacks.onPlayState('playing');
      return true;
    } catch {}
  }
  return false;
}

export function seekSpeaking(ratio) {
  if (!voiceAudio || !voiceAudio.currentSrc || !Number.isFinite(voiceAudio.duration) || voiceAudio.duration <= 0) {
    return false;
  }
  const clamped = Math.max(0, Math.min(1, Number(ratio) || 0));
  try {
    voiceAudio.currentTime = voiceAudio.duration * clamped;
    if (activeCallbacks?.onProgress) {
      activeCallbacks.onProgress(clamped * 100, voiceAudio.currentTime, voiceAudio.duration);
    }
    return true;
  } catch {
    return false;
  }
}

export function speak(text, { clipId = null, onEnd = null, onProgress = null, onPlayState = null, triggerEl = null } = {}) {
  if (isMuted) {
    if (onPlayState) onPlayState('idle');
    if (onEnd) onEnd();
    return false;
  }

  // Повторный тап по уже говорящей кнопке останавливает озвучку
  if (triggerEl && triggerEl === activeTriggerEl && (isVoicePlaying() || (typeof window !== 'undefined' && window.speechSynthesis?.speaking))) {
    stopSpeaking();
    return false;
  }

  stopSpeaking();
  activeCallbacks = { onEnd, onProgress, onPlayState };
  activeClipId = clipId;
  setSpeakingTrigger(triggerEl);

  const clearTrigger = () => {
    if (activeTriggerEl) {
      activeTriggerEl.classList.remove('is-speaking');
      activeTriggerEl = null;
    }
  };

  const audio = clipId ? ensureVoiceAudio() : null;
  if (clipId && audio) {
    const src = `./audio/${clipId}.mp3`;
    let fellBack = false;

    const fallback = () => {
      if (fellBack || activeClipId !== clipId) return;
      fellBack = true;
      speakSynthesis(text, {
        onEnd: () => {
          clearTrigger();
          if (onEnd) onEnd();
        },
        onPlayState,
      });
    };

    audio.ontimeupdate = () => {
      if (activeClipId !== clipId || !onProgress) return;
      const pct = audio.duration > 0 ? Math.min(100, (audio.currentTime / audio.duration) * 100) : 0;
      onProgress(pct, audio.currentTime, audio.duration || 0);
    };
    audio.onplay = () => {
      if (activeClipId === clipId && onPlayState) onPlayState('playing');
    };
    audio.onended = () => {
      if (activeClipId !== clipId) return;
      if (onProgress) onProgress(100, audio.duration || 0, audio.duration || 0);
      if (onPlayState) onPlayState('ended');
      const cb = onEnd;
      activeCallbacks = null;
      activeClipId = null;
      clearTrigger();
      if (cb) cb();
    };
    audio.onerror = fallback;

    try {
      audio.src = src;
      audio.currentTime = 0;
      const p = audio.play();
      if (p && typeof p.catch === 'function') p.catch(fallback);
      return true;
    } catch {
      fallback();
      return false;
    }
  }

  return speakSynthesis(text, {
    onEnd: () => {
      clearTrigger();
      if (onEnd) onEnd();
    },
    onPlayState,
  });
}
