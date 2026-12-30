/**
 * Русская озвучка из 102 локальных MP3
 * и тёплый Web Audio синтезатор (без резких «компьютерных» писков).
 */

let audioCtx = null;
let isMuted = false;

let voiceAudio = null;
let activeCallbacks = null;
const effects = new Set();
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
    if (document.hidden) {
      pauseSpeaking();
      stopEffects();
    }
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
  if (isMuted) {
    stopEffects();
    if (activeCallbacks?.onPlayState) pauseSpeaking();
    else stopSpeaking();
  }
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

export function stopEffects() {
  for (const voice of effects) {
    voice.gain.disconnect();
    try { voice.osc.stop(); } catch {}
  }
  effects.clear();
}

function getCtx() {
  if (isMuted || document.hidden) return null;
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
  const voice = {osc, gain};
  effects.add(voice);
  osc.onended = () => effects.delete(voice);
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

// Never submit a photo description to a system speech provider. Every spoken
// line in the embedded edition has its own local recording.
export function stopSpeaking() {
  const previous = activeCallbacks;
  activeCallbacks = null;
  setSpeakingTrigger(null);
  if (voiceAudio) {
    voiceAudio.ontimeupdate = voiceAudio.onended = voiceAudio.onerror = null;
    voiceAudio.onplaying = voiceAudio.onpause = null;
    voiceAudio.pause();
    voiceAudio.removeAttribute('src');
    voiceAudio.load();
  }
  previous?.onPlayState?.('idle');
}

export function pauseSpeaking() {
  if (!voiceAudio || !activeCallbacks || voiceAudio.ended) return false;
  voiceAudio.pause();
  activeCallbacks.onPlayState?.('paused');
  return true;
}

function launch(audio, session) {
  const fail = err => {
    if (session !== activeCallbacks || (err?.name === 'AbortError' && audio.paused)) return;
    stopSpeaking();
    document.dispatchEvent(new Event('explorer-audio-error'));
  };
  try {
    audio.play()?.catch(fail);
    return true;
  } catch (error) {
    fail(error);
    return false;
  }
}

export function resumeSpeaking() {
  if (isMuted || !activeCallbacks || !voiceAudio?.paused || voiceAudio.ended) return false;
  return launch(voiceAudio, activeCallbacks);
}

export function seekSpeaking(ratio) {
  if (!activeCallbacks?.onProgress || !voiceAudio || !Number.isFinite(voiceAudio.duration) || voiceAudio.duration <= 0) return false;
  const clamped = Math.max(0, Math.min(1, Number(ratio) || 0));
  try {
    voiceAudio.currentTime = voiceAudio.duration * clamped;
    activeCallbacks.onProgress?.(clamped * 100, voiceAudio.currentTime, voiceAudio.duration);
    return true;
  } catch {
    return false;
  }
}

export function speak(_text, {clipId, onEnd, onProgress, onPlayState, triggerEl} = {}) {
  if (isMuted || document.hidden || !clipId || !/^[a-z0-9_-]+$/i.test(clipId)) {
    onPlayState?.('idle');
    return false;
  }
  if (triggerEl && triggerEl === activeTriggerEl && activeCallbacks?.clipId === clipId && isVoicePlaying()) {
    stopSpeaking();
    return false;
  }
  stopSpeaking();
  const audio = ensureVoiceAudio();
  if (!audio) {
    onPlayState?.('idle');
    return false;
  }
  const session = {clipId, onProgress, onPlayState};
  activeCallbacks = session;
  setSpeakingTrigger(triggerEl);
  const current = () => activeCallbacks === session;
  audio.ontimeupdate = () => {
    if (!current() || !onProgress) return;
    const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
    onProgress(duration ? Math.min(100, audio.currentTime / duration * 100) : 0, audio.currentTime, duration);
  };
  audio.onplaying = () => {
    if (current() && !audio.paused) onPlayState?.('playing');
  };
  audio.onpause = () => {
    if (current() && audio.paused && !audio.ended) onPlayState?.('paused');
  };
  audio.onended = () => {
    if (!current() || !audio.ended || isMuted) return;
    activeCallbacks = null;
    setSpeakingTrigger(null);
    onProgress?.(100, audio.duration, audio.duration);
    onPlayState?.('ended');
    onEnd?.();
  };
  audio.onerror = () => {
    if (current() && audio.error) {
      stopSpeaking();
      document.dispatchEvent(new Event('explorer-audio-error'));
    }
  };
  audio.src = './audio/' + clipId + '.mp3';
  return launch(audio, session);
}
