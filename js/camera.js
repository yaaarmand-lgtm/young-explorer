/**
 * Вкладка 1: «Волшебная камера» (3D-диорамы + чистый iPhone Camera UX).
 * 6 офлайн-режимов, стирание настоящего пальцем в «Машине времени» со светящейся
 * золотой кистью, 3D-портал вглубь Земли, выдвижные наклейки и бесплатный Vision ИИ.
 */

import { CAMERA_MODES, EPOCHS, STICKERS } from './data.js';
import { extractPaletteFromPixels, buildLocalPhotoAnalysis, askFreeVisionAi } from './logic.js';
import { playShutter, playModeFx, speak, playSparkle } from './sound.js';
import { iconSvg, CAMERA_MODE_ICON } from './icons.js';

const CANVAS_W = 640;
const CANVAS_H = 480;

const EPOCH_ART = {
  ice_age: './art/epoch-ice-age.png',
  dinosaurs: './art/epoch-dinosaurs.png',
  volcanoes: './art/epoch-volcanoes.png',
  ancient_ocean: './art/epoch-ocean.png',
};

const EPOCH_SHORT_LABEL = {
  ice_age: 'Ледники',
  dinosaurs: 'Динозавры',
  volcanoes: 'Вулканы',
  ancient_ocean: 'Океан',
};

const imageCache = new Map();
function loadArt(src) {
  if (imageCache.has(src)) return imageCache.get(src);
  const p = new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
  imageCache.set(src, p);
  return p;
}

function drawCover(ctx, img, w = CANVAS_W, h = CANVAS_H) {
  if (!img || !img.naturalWidth) return false;
  const ir = img.naturalWidth / img.naturalHeight;
  const br = w / h;
  let sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight;
  if (ir > br) { sw = img.naturalHeight * br; sx = (img.naturalWidth - sw) / 2; }
  else { sh = img.naturalWidth / br; sy = (img.naturalHeight - sh) / 2; }
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
  return true;
}

function createOffscreen(w = CANVAS_W, h = CANVAS_H) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

const camState = {
  mode: 'time_machine',
  epochId: 'dinosaurs',
  hasCustomPhoto: false,
  sourceCanvas: null,
  pastCanvas: null,
  maskCanvas: null,
  stickers: [],
  stickersOpen: false,
  palette: [],
  aiText: '',
  aiSource: 'local',
  portalX: CANVAS_W / 2,
  portalY: CANVAS_H / 2 + 12,
  brushPos: null,
  isDrawing: false,
  busyAi: false,
  portalImg: null,
  presentImg: null,
  hasScrubbed: false,
};

function applyColorGradeForEpoch(ctx, srcCanvas, epochId, overlayImg) {
  ctx.drawImage(srcCanvas, 0, 0);
  const img = ctx.getImageData(0, 0, CANVAS_W, CANVAS_H);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    if (epochId === 'ice_age') {
      d[i] = Math.min(255, lum * 0.62 + 38);
      d[i + 1] = Math.min(255, lum * 0.88 + 56);
      d[i + 2] = Math.min(255, lum * 1.12 + 78);
    } else if (epochId === 'dinosaurs') {
      d[i] = Math.min(255, d[i] * 0.84 + 22);
      d[i + 1] = Math.min(255, d[i + 1] * 1.14 + 22);
      d[i + 2] = Math.min(255, d[i + 2] * 0.62 + 8);
    } else if (epochId === 'volcanoes') {
      d[i] = Math.min(255, lum * 1.25 + 62);
      d[i + 1] = Math.min(255, lum * 0.58 + 14);
      d[i + 2] = Math.min(255, lum * 0.26);
    } else {
      d[i] = Math.min(255, lum * 0.28 + 12);
      d[i + 1] = Math.min(255, lum * 0.8 + 42);
      d[i + 2] = Math.min(255, lum * 1.08 + 68);
    }
  }
  ctx.putImageData(img, 0, 0);
  if (overlayImg) {
    ctx.save();
    ctx.globalAlpha = 0.42;
    ctx.globalCompositeOperation = 'screen';
    drawCover(ctx, overlayImg);
    ctx.restore();
  }
}

function drawFossil(ctx, srcCanvas) {
  const tmp = createOffscreen();
  const tctx = tmp.getContext('2d');
  tctx.drawImage(srcCanvas, 0, 0);
  const src = tctx.getImageData(0, 0, CANVAS_W, CANVAS_H);
  const out = tctx.createImageData(CANVAS_W, CANVAS_H);
  const s = src.data;
  const o = out.data;

  for (let y = 1; y < CANVAS_H - 1; y++) {
    for (let x = 1; x < CANVAS_W - 1; x++) {
      const i = (y * CANVAS_W + x) * 4;
      const iTL = ((y - 1) * CANVAS_W + (x - 1)) * 4;
      const iBR = ((y + 1) * CANVAS_W + (x + 1)) * 4;
      const lumTL = 0.299 * s[iTL] + 0.587 * s[iTL + 1] + 0.114 * s[iTL + 2];
      const lumBR = 0.299 * s[iBR] + 0.587 * s[iBR + 1] + 0.114 * s[iBR + 2];
      const diff = (lumBR - lumTL) * 1.5;
      const base = Math.max(28, Math.min(240, 148 + diff + (Math.sin(x * 0.18) + Math.cos(y * 0.14)) * 4));
      o[i] = Math.min(255, base * 1.08);
      o[i + 1] = Math.min(255, base * 0.96);
      o[i + 2] = Math.min(255, base * 0.78);
      o[i + 3] = 255;
    }
  }
  ctx.putImageData(out, 0, 0);
}

function drawBiolum(ctx, srcCanvas) {
  const tmp = createOffscreen();
  const tctx = tmp.getContext('2d');
  tctx.drawImage(srcCanvas, 0, 0);
  const src = tctx.getImageData(0, 0, CANVAS_W, CANVAS_H);
  const out = tctx.createImageData(CANVAS_W, CANVAS_H);
  const s = src.data;
  const o = out.data;

  for (let y = 1; y < CANVAS_H - 1; y++) {
    for (let x = 1; x < CANVAS_W - 1; x++) {
      const i = (y * CANVAS_W + x) * 4;
      const g = (xx, yy) => {
        const k = (yy * CANVAS_W + xx) * 4;
        return 0.3 * s[k] + 0.59 * s[k + 1] + 0.11 * s[k + 2];
      };
      const gx = g(x + 1, y) - g(x - 1, y);
      const gy = g(x, y + 1) - g(x, y - 1);
      const edge = Math.min(255, Math.hypot(gx, gy) * 3.0);
      const base = g(x, y) * 0.16;
      o[i] = Math.min(255, 8 + base * 0.3 + edge * 0.25);
      o[i + 1] = Math.min(255, 22 + base * 0.9 + edge * 0.98);
      o[i + 2] = Math.min(255, 48 + base * 1.4 + edge * 1.1);
      o[i + 3] = 255;
    }
  }
  ctx.putImageData(out, 0, 0);

  for (let i = 0; i < 36; i++) {
    const px = (i * 97 + 20) % CANVAS_W;
    const py = (i * 61 + 30) % CANVAS_H;
    const rad = ctx.createRadialGradient(px, py, 0, px, py, 14);
    rad.addColorStop(0, i % 3 === 0 ? 'rgba(130, 255, 232, 0.88)' : 'rgba(110, 205, 255, 0.8)');
    rad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rad;
    ctx.beginPath(); ctx.arc(px, py, 14, 0, Math.PI * 2); ctx.fill();
  }
}

function drawThermal(ctx, srcCanvas) {
  const tmp = createOffscreen();
  const tctx = tmp.getContext('2d');
  tctx.drawImage(srcCanvas, 0, 0);
  const src = tctx.getImageData(0, 0, CANVAS_W, CANVAS_H);
  const d = src.data;
  for (let i = 0; i < d.length; i += 4) {
    const v = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
    let r = 0, g = 0, b = 0;
    if (v < 0.25) { const t = v / 0.25; r = 18 * t; g = 16 + 20 * t; b = 70 + 135 * t; }
    else if (v < 0.5) { const t = (v - 0.25) / 0.25; r = 18 + 165 * t; g = 36 - 10 * t; b = 205 - 80 * t; }
    else if (v < 0.75) { const t = (v - 0.5) / 0.25; r = 183 + 72 * t; g = 26 + 135 * t; b = 125 - 105 * t; }
    else { const t = (v - 0.75) / 0.25; r = 255; g = 161 + 94 * t; b = 20 + 215 * t; }
    d[i] = r; d[i + 1] = g; d[i + 2] = b;
  }
  ctx.putImageData(src, 0, 0);

  const cx = CANVAS_W / 2, cy = CANVAS_H / 2;
  ctx.strokeStyle = 'rgba(255,255,255,0.88)';
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(cx, cy, 22, 0, Math.PI * 2); ctx.stroke();
}

function drawPortal(ctx, srcCanvas, portalImg) {
  ctx.drawImage(srcCanvas, 0, 0);
  const px = camState.portalX;
  const py = camState.portalY;
  const r = 136;

  ctx.save();
  ctx.beginPath();
  ctx.arc(px, py, r, 0, Math.PI * 2);
  ctx.clip();
  if (portalImg) {
    const size = r * 2.15;
    ctx.drawImage(portalImg, px - size / 2, py - size / 2, size, size);
  } else {
    const g = ctx.createRadialGradient(px, py, 12, px, py, r);
    g.addColorStop(0, '#ffd966'); g.addColorStop(0.5, '#c25121'); g.addColorStop(1, '#261a11');
    ctx.fillStyle = g;
    ctx.fillRect(px - r, py - r, r * 2, r * 2);
  }
  // Внутренняя объёмная тень колодца
  const innerShade = ctx.createRadialGradient(px, py, r * 0.58, px, py, r);
  innerShade.addColorStop(0, 'rgba(0,0,0,0)');
  innerShade.addColorStop(1, 'rgba(10,16,12,0.58)');
  ctx.fillStyle = innerShade;
  ctx.fillRect(px - r, py - r, r * 2, r * 2);
  ctx.restore();

  // Латунный ободок люка
  ctx.strokeStyle = 'rgba(25, 18, 12, 0.55)';
  ctx.lineWidth = 14;
  ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.stroke();
  const rim = ctx.createLinearGradient(px - r, py - r, px + r, py + r);
  rim.addColorStop(0, '#FFF4D1');
  rim.addColorStop(0.5, '#D9A84E');
  rim.addColorStop(1, '#8C5B1D');
  ctx.strokeStyle = rim;
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.stroke();
}

function drawStickers(ctx) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const st of camState.stickers) {
    ctx.font = `${st.size || 60}px -apple-system, sans-serif`;
    ctx.fillText(st.emoji, st.x, st.y);
  }
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

export function resetCameraState() {
  camState.mode = 'time_machine';
  camState.epochId = 'dinosaurs';
  camState.hasCustomPhoto = false;
  camState.stickers = [];
  camState.stickersOpen = false;
  camState.palette = [];
  camState.aiText = '';
  camState.aiSource = 'local';
  camState.portalX = CANVAS_W / 2;
  camState.portalY = CANVAS_H / 2 + 12;
  camState.brushPos = null;
  camState.isDrawing = false;
  camState.busyAi = false;
  camState.hasScrubbed = false;
  if (camState.maskCanvas) {
    const mctx = camState.maskCanvas.getContext('2d');
    mctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
    mctx.fillStyle = '#fff';
    mctx.beginPath();
    mctx.arc(430, 260, 118, 0, Math.PI * 2);
    mctx.fill();
  }
}

export function mountCameraTab(container, app) {
  let alive = true;

  if (!camState.sourceCanvas) {
    camState.sourceCanvas = createOffscreen();
    camState.pastCanvas = createOffscreen();
    camState.maskCanvas = createOffscreen();
    // Приоткроем красивое «окошко» в эпоху справа, чтобы жест был сразу понятен
    const mctx = camState.maskCanvas.getContext('2d');
    mctx.fillStyle = '#fff';
    mctx.beginPath(); mctx.arc(430, 260, 118, 0, Math.PI * 2); mctx.fill();
  }

  async function ensureAssets() {
    const [presentImg, epochImg, portalImg] = await Promise.all([
      loadArt('./art/scene-present.png'),
      loadArt(EPOCH_ART[camState.epochId] || EPOCH_ART.dinosaurs),
      loadArt('./art/portal-earth-core.png'),
    ]);
    if (!alive) return;
    camState.presentImg = presentImg;
    camState.portalImg = portalImg;

    if (!camState.hasCustomPhoto && presentImg) {
      drawCover(camState.sourceCanvas.getContext('2d'), presentImg);
    }

    const pctx = camState.pastCanvas.getContext('2d');
    pctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
    if (!camState.hasCustomPhoto && epochImg) {
      drawCover(pctx, epochImg);
    } else {
      applyColorGradeForEpoch(pctx, camState.sourceCanvas, camState.epochId, epochImg);
    }

    const img = camState.sourceCanvas.getContext('2d').getImageData(0, 0, CANVAS_W, CANVAS_H);
    camState.palette = extractPaletteFromPixels(img.data, CANVAS_W, CANVAS_H, 4);
    paintMain();
  }

  function paintMain() {
    const canvas = container.querySelector('#cam-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    if (camState.mode === 'time_machine') {
      ctx.drawImage(camState.sourceCanvas, 0, 0);
      const masked = createOffscreen();
      const mctx = masked.getContext('2d');
      mctx.drawImage(camState.pastCanvas, 0, 0);
      mctx.globalCompositeOperation = 'destination-in';
      mctx.drawImage(camState.maskCanvas, 0, 0);
      ctx.drawImage(masked, 0, 0);

      // Светящееся золотое кольцо-кисть при проведении пальцем
      if (camState.isDrawing && camState.brushPos) {
        ctx.strokeStyle = 'rgba(255, 224, 138, 0.92)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(camState.brushPos.x, camState.brushPos.y, 48, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (camState.mode === 'fossil') {
      drawFossil(ctx, camState.sourceCanvas);
    } else if (camState.mode === 'biolum') {
      drawBiolum(ctx, camState.sourceCanvas);
    } else if (camState.mode === 'thermal') {
      drawThermal(ctx, camState.sourceCanvas);
    } else if (camState.mode === 'portal') {
      drawPortal(ctx, camState.sourceCanvas, camState.portalImg);
    } else {
      ctx.drawImage(camState.sourceCanvas, 0, 0);
    }

    drawStickers(ctx);
  }

  function loadImageFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = async () => {
        camState.hasCustomPhoto = true;
        drawCover(camState.sourceCanvas.getContext('2d'), img);
        const mctx = camState.maskCanvas.getContext('2d');
        mctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
        mctx.fillStyle = '#fff';
        mctx.beginPath(); mctx.arc(CANVAS_W / 2, CANVAS_H / 2, 105, 0, Math.PI * 2); mctx.fill();
        camState.aiText = '';
        await ensureAssets();
        playShutter();
        app.recordModeUsed(camState.mode);
        render();
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  function render() {
    const modeInfo = CAMERA_MODES.find((m) => m.id === camState.mode) || CAMERA_MODES[0];
    const hasAiKey = Boolean(app.state.aiSettings?.apiKey?.trim());

    container.innerHTML = `
      <div class="cam-viewport">
        <canvas id="cam-canvas" width="${CANVAS_W}" height="${CANVAS_H}"></canvas>

        ${
          camState.mode === 'time_machine' && !camState.hasScrubbed
            ? `<div class="scrub-coach" id="scrub-coach" aria-hidden="true">
                <span class="scrub-ring"></span>
                <span class="scrub-text">Потри пальцем!</span>
              </div>`
            : ''
        }

        <div class="cam-top-overlay">
          <div class="cam-chip-pill">
            ${iconSvg(CAMERA_MODE_ICON[camState.mode], { size: 14 })}
            <span>${modeInfo.fullTitle}</span>
          </div>
          <div class="cam-corner-actions">
            ${
              camState.hasCustomPhoto
                ? `<button class="cam-glass-btn" type="button" id="cam-restore-3d" aria-label="Вернуть 3D-поляну" title="Вернуть 3D-поляну">${iconSvg('layers', { size: 16 })}</button>`
                : ''
            }
            ${
              camState.mode === 'time_machine'
                ? `
              <button class="cam-glass-btn" type="button" id="cam-reveal-all" aria-label="Открыть всё прошлое" title="Открыть всё прошлое">${iconSvg('sparkles', { size: 16 })}</button>
              <button class="cam-glass-btn" type="button" id="cam-reset-mask" aria-label="Спрятать обратно" title="Спрятать обратно">${iconSvg('refresh', { size: 16 })}</button>
            `
                : ''
            }
            <button class="cam-glass-btn" type="button" id="cam-toggle-stickers" aria-label="Наклейки" title="Наклейки">${iconSvg('sticker', { size: 16 })}</button>
          </div>
        </div>

        <div class="cam-bottom-hint">
          <span>${modeInfo.hint}</span>
          <button class="cam-glass-btn" type="button" id="cam-say-hint" aria-label="Послушать">${iconSvg('volumeOn', { size: 15 })}</button>
        </div>
      </div>

      ${
        camState.stickersOpen
          ? `
        <div class="sticker-drawer">
          ${STICKERS.map((s) => `<button class="sticker-chip" type="button" data-add-sticker="${s.emoji}" title="${s.label}">${s.emoji}</button>`).join('')}
          ${camState.stickers.length ? `<button class="pill-btn" type="button" id="cam-clear-stickers">Убрать</button>` : ''}
        </div>
      `
          : ''
      }

      <div class="mode-strip" role="tablist" aria-label="Режимы камеры">
        ${CAMERA_MODES.map(
          (m) => `
          <button class="mode-chip ${camState.mode === m.id ? 'active' : ''}" type="button" data-cam-mode="${m.id}">
            ${iconSvg(CAMERA_MODE_ICON[m.id], { size: 20, strokeWidth: 2.1 })}
            <span>${m.label}</span>
          </button>`
        ).join('')}
      </div>

      ${
        camState.mode === 'time_machine'
          ? `
        <div class="epoch-strip">
          ${EPOCHS.map(
            (e) => `
            <button class="epoch-tile ${camState.epochId === e.id ? 'active' : ''}" type="button" data-epoch="${e.id}">
              <img src="${EPOCH_ART[e.id]}" alt="${e.title}" />
              <span>${EPOCH_SHORT_LABEL[e.id] || e.title}</span>
            </button>`
          ).join('')}
        </div>
      `
          : ''
      }

      ${
        camState.mode === 'palette'
          ? `
        <div class="palette-grid">
          ${camState.palette
            .map(
              (c) => `
            <div class="swatch-card">
              <div class="swatch-dot" style="background:${c.hex};"></div>
              <div><strong>${c.name}</strong><small>${c.hex}</small></div>
            </div>`
            )
            .join('')}
        </div>
      `
          : ''
      }

      <div class="cam-dock">
        <label class="dock-side-btn file-label">
          ${iconSvg('camera', { size: 22 })}
          <span>Фото</span>
          <input type="file" accept="image/*" capture="environment" id="cam-file-input" />
        </label>

        <div class="shutter-wrap">
          <button class="shutter-btn" type="button" id="cam-save-btn" aria-label="Сохранить в альбом" title="Сохранить в альбом">
            <div class="shutter-inner">${iconSvg('download', { size: 22, strokeWidth: 2.3 })}</div>
          </button>
          <span class="shutter-label">В альбом</span>
        </div>

        <button class="dock-side-btn" type="button" id="cam-ai-btn" ${camState.busyAi ? 'disabled' : ''}>
          ${iconSvg('wand', { size: 22 })}
          <span>${camState.busyAi ? 'Думаю…' : hasAiKey ? 'ИИ-факт' : 'Узнать'}</span>
        </button>
      </div>

      ${
        camState.aiText
          ? `
        <div class="ai-bubble">
          <div class="ai-bubble-head">
            <span>${camState.aiSource === 'local' ? 'Наблюдение исследователя' : `Ответ ИИ (${camState.aiSource})`}</span>
            <button class="voice-fab" type="button" id="cam-say-ai" aria-label="Озвучить">${iconSvg('volumeOn', { size: 17 })}</button>
          </div>
          <p>${camState.aiText}</p>
        </div>
      `
          : ''
      }
    `;

    paintMain();
    ensureAssets();

    const canvas = container.querySelector('#cam-canvas');
    const getPos = (e) => {
      const r = canvas.getBoundingClientRect();
      return {
        x: ((e.clientX - r.left) / r.width) * CANVAS_W,
        y: ((e.clientY - r.top) / r.height) * CANVAS_H,
      };
    };

    const handlePointer = (e) => {
      const p = getPos(e);
      camState.brushPos = p;
      if (camState.mode === 'time_machine') {
        const mctx = camState.maskCanvas.getContext('2d');
        mctx.fillStyle = '#fff';
        mctx.beginPath(); mctx.arc(p.x, p.y, 48, 0, Math.PI * 2); mctx.fill();
        paintMain();
        app.recordModeUsed('time_machine');
      } else if (camState.mode === 'portal') {
        camState.portalX = Math.max(96, Math.min(CANVAS_W - 96, p.x));
        camState.portalY = Math.max(96, Math.min(CANVAS_H - 96, p.y));
        paintMain();
        app.recordModeUsed('portal');
      }
    };

    canvas.addEventListener('pointerdown', (e) => {
      camState.isDrawing = true;
      if (camState.mode === 'time_machine' && !camState.hasScrubbed) {
        camState.hasScrubbed = true;
        const coach = container.querySelector('#scrub-coach');
        if (coach) coach.remove();
      }
      canvas.setPointerCapture(e.pointerId);
      handlePointer(e);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!camState.isDrawing) return;
      handlePointer(e);
    });
    const endDraw = () => {
      camState.isDrawing = false;
      camState.brushPos = null;
      paintMain();
    };
    canvas.addEventListener('pointerup', endDraw);
    canvas.addEventListener('pointercancel', endDraw);

    container.querySelectorAll('[data-cam-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        camState.mode = btn.dataset.camMode;
        camState.aiText = '';
        playModeFx(camState.mode);
        app.recordModeUsed(camState.mode);
        render();
      });
    });

    container.querySelectorAll('[data-epoch]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        camState.epochId = btn.dataset.epoch;
        const ep = EPOCHS.find((e) => e.id === camState.epochId);
        if (ep) speak(ep.voice);
        app.recordModeUsed('time_machine');
        render();
      });
    });

    container.querySelector('#cam-reveal-all')?.addEventListener('click', () => {
      camState.hasScrubbed = true;
      container.querySelector('#scrub-coach')?.remove();
      const mctx = camState.maskCanvas.getContext('2d');
      mctx.fillStyle = '#fff';
      mctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      playSparkle();
      app.recordModeUsed('time_machine');
      paintMain();
    });

    container.querySelector('#cam-restore-3d')?.addEventListener('click', async () => {
      camState.hasCustomPhoto = false;
      camState.aiText = '';
      const mctx = camState.maskCanvas.getContext('2d');
      mctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
      mctx.fillStyle = '#fff';
      mctx.beginPath(); mctx.arc(430, 260, 118, 0, Math.PI * 2); mctx.fill();
      await ensureAssets();
      playSparkle();
      render();
    });

    container.querySelector('#cam-reset-mask')?.addEventListener('click', () => {
      camState.maskCanvas.getContext('2d').clearRect(0, 0, CANVAS_W, CANVAS_H);
      paintMain();
    });

    container.querySelector('#cam-toggle-stickers')?.addEventListener('click', () => {
      camState.stickersOpen = !camState.stickersOpen;
      render();
    });

    container.querySelectorAll('[data-add-sticker]').forEach((btn) => {
      btn.addEventListener('click', () => {
        camState.stickers.push({
          emoji: btn.dataset.addSticker,
          x: 120 + ((camState.stickers.length * 73) % (CANVAS_W - 240)),
          y: 120 + ((camState.stickers.length * 61) % (CANVAS_H - 240)),
          size: 62,
        });
        playSparkle();
        paintMain();
        if (camState.stickers.length === 1) render();
      });
    });

    container.querySelector('#cam-clear-stickers')?.addEventListener('click', () => {
      camState.stickers = [];
      render();
    });

    container.querySelector('#cam-file-input')?.addEventListener('change', (e) => {
      loadImageFile(e.target.files?.[0]);
    });

    container.querySelector('#cam-say-hint')?.addEventListener('click', () => speak(modeInfo.hint));
    container.querySelector('#cam-say-ai')?.addEventListener('click', () => speak(camState.aiText));

    container.querySelector('#cam-ai-btn')?.addEventListener('click', async () => {
      camState.busyAi = true;
      render();
      const canvasEl = container.querySelector('#cam-canvas');
      const dataUrl = canvasEl.toDataURL('image/jpeg', 0.8);
      const ai = app.state.aiSettings || {};
      const res = await askFreeVisionAi({
        provider: ai.provider,
        apiKey: ai.apiKey,
        model: ai.model,
        imageBase64: dataUrl,
        mimeType: 'image/jpeg',
        mode: camState.mode,
        epochId: camState.epochId,
        palette: camState.palette,
      });
      camState.busyAi = false;
      camState.aiText = res.text || buildLocalPhotoAnalysis(camState.palette, camState.mode, camState.epochId);
      camState.aiSource = res.source || 'local';
      playSparkle();
      speak(camState.aiText);
      if (!res.ok && res.error) app.showToast('Офлайн-подсказка', res.error, 'sparkles');
      render();
    });

    container.querySelector('#cam-save-btn')?.addEventListener('click', () => {
      const canvasEl = container.querySelector('#cam-canvas');
      const dataUrl = canvasEl.toDataURL('image/jpeg', 0.86);
      const title =
        camState.mode === 'time_machine'
          ? (EPOCHS.find((e) => e.id === camState.epochId)?.title || 'Машина времени')
          : modeInfo.fullTitle;
      app.addPhoto({
        id: 'ph_' + Date.now(),
        dataUrl,
        mode: camState.mode,
        epochId: camState.mode === 'time_machine' ? camState.epochId : null,
        title,
        palette: camState.palette,
        aiNote: camState.aiText || buildLocalPhotoAnalysis(camState.palette, camState.mode, camState.epochId),
        aiSource: camState.aiSource,
        createdAt: new Date().toISOString(),
      });
      app.recordModeUsed(camState.mode);
      playShutter();
      app.burstParticles(window.innerWidth * 0.5, window.innerHeight * 0.4, 26);
      app.showToast('Снимок в альбоме!', `«${title}» сохранено.`, 'camera');
    });
  }

  render();
  return () => { alive = false; };
}
