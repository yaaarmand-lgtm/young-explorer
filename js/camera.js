/**
 * Вкладка 1: «Волшебная камера» (3D-диорамы + чистый iPhone Camera UX).
 * 5 честных офлайн-режимов: стирание настоящего пальцем в «Машине времени»,
 * 3D-портал вглубь Земли, окаменелость, свечение глубины и палитра природы.
 */

import { CAMERA_MODES, EPOCHS } from './data.js';
import { extractPaletteFromPixels, buildLocalPhotoAnalysis, escapeHtml } from './logic.js';
import { playShutter, playModeFx, speak, stopSpeaking, playSparkle, playBrushSparkle, playTick, playMarimbaNote } from './sound.js';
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

function localClipId(mode, epochId) {
  return mode === 'time_machine' ? `obs_time_machine_${epochId}` : `obs_${mode}`;
}

const camState = {
  mode: 'time_machine',
  epochId: 'dinosaurs',
  hasCustomPhoto: false,
  sourceCanvas: null,
  pastCanvas: null,
  maskCanvas: null,
  compositeCanvas: null,
  effectCacheCanvas: null,
  effectCacheKey: '',
  sourceVersion: 0,
  lastCoverageCheckAt: 0,
  palette: [],
  aiText: '',
  portalX: CANVAS_W / 2,
  portalY: CANVAS_H / 2 + 12,
  brushPos: null,
  isDrawing: false,
  portalImg: null,
  presentImg: null,
  hasScrubbed: false,
  revealedEpochs: new Set(),
  lastSparkleAt: 0,
  lastPortalTier: -1,
};

function getPortalDepthInfo(px, py) {
  const maxDist = Math.hypot(CANVAS_W * 0.45, CANVAS_H * 0.42);
  const dist = Math.hypot(px - CANVAS_W / 2, py - CANVAS_H / 2);
  const depth = Math.max(0, Math.min(1, 1 - dist / maxDist));
  if (depth < 0.28) return { tier: 0, label: '35 км · Земная кора' };
  if (depth < 0.58) return { tier: 1, label: '2 900 км · Горячая мантия' };
  if (depth < 0.82) return { tier: 2, label: '5 100 км · Жидкое ядро' };
  return { tier: 3, label: '6 371 км · Центр Земли!' };
}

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

export function resetCameraState() {
  camState.mode = 'time_machine';
  camState.epochId = 'dinosaurs';
  camState.hasCustomPhoto = false;
  camState.palette = [];
  camState.aiText = '';
  camState.portalX = CANVAS_W / 2;
  camState.portalY = CANVAS_H / 2 + 12;
  camState.brushPos = null;
  camState.isDrawing = false;
  camState.hasScrubbed = false;
  camState.revealedEpochs.clear();
  camState.lastSparkleAt = 0;
  camState.lastPortalTier = -1;
  camState.effectCacheKey = '';
  camState.sourceVersion++;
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
  let assetVersion = 0;
  let photoRequest = 0;

  if (!camState.sourceCanvas) {
    camState.sourceCanvas = createOffscreen();
    camState.pastCanvas = createOffscreen();
    camState.maskCanvas = createOffscreen();
    camState.compositeCanvas = createOffscreen();
    camState.effectCacheCanvas = createOffscreen();
    // Приоткроем красивое «окошко» в эпоху справа, чтобы жест был сразу понятен
    const mctx = camState.maskCanvas.getContext('2d');
    mctx.fillStyle = '#fff';
    mctx.beginPath(); mctx.arc(430, 260, 118, 0, Math.PI * 2); mctx.fill();
  }

  function renderPalette() {
    const grid = container.querySelector('.palette-grid');
    if (!grid) return;
    grid.innerHTML = camState.palette.map((color, index) => `
      <button class="swatch-card" type="button" data-swatch-idx="${index}" aria-label="Цвет ${escapeHtml(color.name)}">
        <div class="swatch-dot" style="background:${color.hex};"></div>
        <strong>${escapeHtml(color.name)}</strong>
      </button>
    `).join('');
    grid.querySelectorAll('[data-swatch-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.swatchIdx);
        const c = camState.palette[idx];
        if (!c) return;
        playMarimbaNote(idx);
        const r = btn.getBoundingClientRect();
        app.burstParticles(r.left + r.width / 2, r.top + r.height / 2, 16, [c.hex, '#ffffff', '#ffd985']);
        try { navigator.vibrate?.(12); } catch {}
        app.showToast('Цвет природы', c.name, 'palette');
      });
    });
  }

  function sceneStatus(message) {
    const waiting = Boolean(message);
    const status = container.querySelector('#scene-wait');
    status.hidden = !waiting;
    status.textContent = message;
    container.querySelector('#cam-save-btn').disabled = waiting;
    container.querySelector('#cam-ai-btn').disabled = waiting;
  }

  async function ensureAssets() {
    const version = ++assetVersion;
    const [presentImg, epochImg, portalImg] = await Promise.all([
      loadArt('./art/scene-present.png'),
      loadArt(EPOCH_ART[camState.epochId] || EPOCH_ART.dinosaurs),
      loadArt('./art/portal-earth-core.png'),
    ]);
    if (!alive || version !== assetVersion) return;
    if (!camState.hasCustomPhoto && !presentImg) {
      sceneStatus('Поляна не загрузилась. Выбери фото или открой камеру заново.');
      imageCache.delete('./art/scene-present.png');
      return;
    }
    camState.presentImg = presentImg;
    camState.portalImg = portalImg;

    if (!camState.hasCustomPhoto && presentImg) {
      drawCover(camState.sourceCanvas.getContext('2d'), presentImg);
      camState.sourceVersion++;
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
    // A mode change may happen before the first image arrives over the network.
    // Bind swatches and enable actions only for the decoded current frame.
    renderPalette();
    sceneStatus('');
  }

  function paintMain() {
    const canvas = container.querySelector('#cam-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    if (camState.mode === 'time_machine') {
      ctx.drawImage(camState.sourceCanvas, 0, 0);
      if (!camState.compositeCanvas) camState.compositeCanvas = createOffscreen();
      const mctx = camState.compositeCanvas.getContext('2d');
      mctx.globalCompositeOperation = 'source-over';
      mctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
      mctx.drawImage(camState.pastCanvas, 0, 0);
      mctx.globalCompositeOperation = 'destination-in';
      mctx.drawImage(camState.maskCanvas, 0, 0);
      mctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(camState.compositeCanvas, 0, 0);

      // Светящееся золотое кольцо-кисть при проведении пальцем
      if (camState.isDrawing && camState.brushPos) {
        ctx.strokeStyle = 'rgba(255, 224, 138, 0.92)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(camState.brushPos.x, camState.brushPos.y, 48, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (camState.mode === 'fossil' || camState.mode === 'biolum') {
      if (!camState.effectCacheCanvas) camState.effectCacheCanvas = createOffscreen();
      const key = `${camState.mode}:${camState.sourceVersion}`;
      if (camState.effectCacheKey !== key) {
        const ectx = camState.effectCacheCanvas.getContext('2d');
        ectx.clearRect(0, 0, CANVAS_W, CANVAS_H);
        if (camState.mode === 'fossil') drawFossil(ectx, camState.sourceCanvas);
        else drawBiolum(ectx, camState.sourceCanvas);
        camState.effectCacheKey = key;
      }
      ctx.drawImage(camState.effectCacheCanvas, 0, 0);
    } else if (camState.mode === 'portal') {
      drawPortal(ctx, camState.sourceCanvas, camState.portalImg);
    } else {
      ctx.drawImage(camState.sourceCanvas, 0, 0);
    }
  }

  function loadImageFile(file) {
    if (!file) return;
    const request = ++photoRequest;
    const valid = () => alive && request === photoRequest;
    const failed = () => { if (valid()) app.showToast('Не удалось прочитать фото', 'Выбери другое изображение.', 'camera'); };
    const reader = new FileReader();
    reader.onerror = failed;
    reader.onload = () => {
      if (!valid()) return;
      const img = new Image();
      img.onerror = failed;
      img.onload = async () => {
        if (!valid()) return;
        camState.hasCustomPhoto = true;
        drawCover(camState.sourceCanvas.getContext('2d'), img);
        camState.sourceVersion++;
        camState.effectCacheKey = '';
        camState.revealedEpochs.clear();
        const mctx = camState.maskCanvas.getContext('2d');
        mctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
        mctx.fillStyle = '#fff';
        mctx.beginPath(); mctx.arc(CANVAS_W / 2, CANVAS_H / 2, 105, 0, Math.PI * 2); mctx.fill();
        camState.aiText = '';
        await ensureAssets();
        if (!valid()) return;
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

    container.innerHTML = `
      <div class="cam-spread">
      <div class="camera-plate">
      <div class="cam-viewport">
        <canvas id="cam-canvas" width="${CANVAS_W}" height="${CANVAS_H}"></canvas>
        <div role="status" id="scene-wait">Готовим картинку…</div>

        ${
          camState.mode === 'time_machine' && !camState.hasScrubbed
            ? `<div class="scrub-coach" id="scrub-coach" aria-hidden="true">
                <span class="scrub-ring"></span>
                <span class="scrub-text">Потри здесь</span>
              </div>`
            : ''
        }

        <div class="cam-top-overlay">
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
          </div>
        </div>

      </div>
        <div class="cam-bottom-hint">
          <span>${camState.mode === 'time_machine' ? 'Проведи по картинке и открой прошлое!' :
                    camState.mode === 'portal' ? 'Перетаскивай круг или нажимай стрелки.' : modeInfo.hint}</span>
          <button class="cam-glass-btn" type="button" id="cam-say-hint" aria-label="Послушать">${iconSvg('volumeOn', { size: 15 })}</button>
        </div>
      </div>

      <div class="camera-controls">
      <h2 class="cam-heading" id="cam-mode-pill-text">${camState.mode === 'portal'
            ? getPortalDepthInfo(camState.portalX, camState.portalY).label : modeInfo.fullTitle}</h2>
      <div class="mode-strip" role="group" aria-label="Режимы камеры">
        ${CAMERA_MODES.map(
          (m) => `
          <button class="mode-chip ${camState.mode === m.id ? 'active' : ''}" type="button" aria-pressed="${camState.mode === m.id}" data-cam-mode="${m.id}">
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
            <button class="epoch-tile ${camState.epochId === e.id ? 'active' : ''}" type="button" aria-pressed="${camState.epochId === e.id}" data-epoch="${e.id}">
              <img src="${EPOCH_ART[e.id]}" alt="${e.title}" />
              <span>${EPOCH_SHORT_LABEL[e.id] || e.title}</span>
            </button>`
          ).join('')}
        </div>
      `
          : ''
      }

      ${camState.mode === 'palette' ? '<div class="palette-grid"></div>' : ''}

      ${
        modeInfo.fact
          ? `
        <div class="mode-fact-card">
          <p>${modeInfo.fact}</p>
          <button class="voice-fab" type="button" id="cam-say-fact" aria-label="Послушать факт">${iconSvg('volumeOn', { size: 16 })}</button>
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
          <button class="shutter-btn" type="button" id="cam-save-btn" disabled aria-label="Сохранить в альбом" title="Сохранить в альбом">
            <div class="shutter-inner">${iconSvg('download', { size: 22, strokeWidth: 2.3 })}</div>
          </button>
          <span class="shutter-label">В альбом</span>
        </div>

        <button class="dock-side-btn" type="button" id="cam-ai-btn" disabled>
          ${iconSvg('wand', { size: 22 })}
          <span>Узнать</span>
        </button>
      </div>

      </div>
      </div>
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

    function measureMaskCoverage() {
      const mctx = camState.maskCanvas.getContext('2d');
      const data = mctx.getImageData(0, 0, CANVAS_W, CANVAS_H).data;
      let hit = 0;
      let total = 0;
      for (let y = 24; y < CANVAS_H - 24; y += 28) {
        for (let x = 24; x < CANVAS_W - 24; x += 28) {
          total++;
          if (data[(y * CANVAS_W + x) * 4 + 3] > 128) hit++;
        }
      }
      return total ? hit / total : 0;
    }

    const checkRevealProgress = (force = false) => {
      if (camState.mode !== 'time_machine' || camState.revealedEpochs.has(camState.epochId)) return;
      const now = Date.now();
      if (!force && now - camState.lastCoverageCheckAt < 180) return;
      camState.lastCoverageCheckAt = now;
      if (measureMaskCoverage() >= 0.58) {
        camState.revealedEpochs.add(camState.epochId);
        const mctx = camState.maskCanvas.getContext('2d');
        mctx.fillStyle = '#fff';
        mctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
        paintMain();
        const ep = EPOCHS.find((x) => x.id === camState.epochId);
        playSparkle();
        app.burstParticles(window.innerWidth * 0.5, window.innerHeight * 0.34, 34);
        if (ep) {
          app.showToast('Эпоха открыта!', ep.title, 'sparkles');
          speak(ep.voice, { clipId: `epoch_${ep.id}` });
        }
      }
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
        playBrushSparkle();
        const now = Date.now();
        if (now - camState.lastSparkleAt > 120) {
          camState.lastSparkleAt = now;
          app.burstParticles(e.clientX, e.clientY, 3);
        }
        checkRevealProgress(false);
      } else if (camState.mode === 'portal') {
        camState.portalX = Math.max(96, Math.min(CANVAS_W - 96, p.x));
        camState.portalY = Math.max(96, Math.min(CANVAS_H - 96, p.y));
        const info = getPortalDepthInfo(camState.portalX, camState.portalY);
        const pillText = container.querySelector('#cam-mode-pill-text');
        if (pillText) pillText.textContent = info.label;
        if (info.tier !== camState.lastPortalTier) {
          camState.lastPortalTier = info.tier;
          playTick();
        }
        paintMain();
        app.recordModeUsed('portal');
      }
    };

    const brush = camState.mode === 'time_machine';
    if (!brush && camState.mode !== 'portal') {
      // The processed photo is a preview, so a phone can scroll on it.
      canvas.style.touchAction = 'pan-y';
      canvas.style.cursor = 'default';
      canvas.setAttribute('aria-label', modeInfo.fullTitle);
    }
    if (brush || camState.mode === 'portal') {
      const startDraw = () => {
        camState.isDrawing = true;
        if (brush && !camState.hasScrubbed) {
          camState.hasScrubbed = true;
          container.querySelector('#scrub-coach')?.remove();
        }
      };
      canvas.tabIndex = 0;
      canvas.setAttribute('aria-label', brush
        ? 'Открывай прошлое стрелками. Home возвращает кисть в центр.'
        : 'Двигай круг стрелками. Home возвращает к центру.');
      let brushX = 320, brushY = 240;
      canvas.addEventListener('keydown', e => {
        const x = brush ? brushX : camState.portalX;
        const y = brush ? brushY : camState.portalY;
        const dirs = {ArrowLeft:[-40,0],ArrowRight:[40,0],ArrowUp:[0,-40],ArrowDown:[0,40],Home:[320-x,240-y]};
        if (!Object.hasOwn(dirs,e.key)) return;
        e.preventDefault();
        const [dx,dy] = dirs[e.key];
        brushX = Math.max(12,Math.min(CANVAS_W-12,x+dx));
        brushY = Math.max(12,Math.min(CANVAS_H-12,y+dy));
        const rect = canvas.getBoundingClientRect();
        startDraw();
        handlePointer({clientX:rect.left+brushX*rect.width/CANVAS_W, clientY:rect.top+brushY*rect.height/CANVAS_H});
      });
      canvas.addEventListener('pointerdown', (e) => {
        if (!e.isPrimary || e.button !== 0) return;
        startDraw();
        canvas.setPointerCapture(e.pointerId);
        handlePointer(e);
      });
      canvas.addEventListener('pointermove', (e) => {
        if (!camState.isDrawing || !e.isPrimary) return;
        handlePointer(e);
      });
      const endDraw = () => {
        if (camState.isDrawing) checkRevealProgress(true);
        camState.isDrawing = false;
        camState.brushPos = null;
        paintMain();
      };
      canvas.addEventListener('pointerup', endDraw);
      canvas.addEventListener('pointercancel', endDraw);
      canvas.addEventListener('blur', () => { if (camState.isDrawing) endDraw(); });
      canvas.addEventListener('keyup', e => { if (e.key.startsWith('Arrow') || e.key === 'Home') endDraw(); });
    }

    container.querySelectorAll('[data-cam-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        stopSpeaking();
        camState.mode = btn.dataset.camMode;
        camState.aiText = '';
        playModeFx(camState.mode);
        app.recordModeUsed(camState.mode);
        render();
        container.querySelector('[data-cam-mode="' + camState.mode + '"]')?.focus({preventScroll:true});
      });
    });

    container.querySelectorAll('[data-epoch]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        camState.epochId = btn.dataset.epoch;
        camState.aiText = '';
        const ep = EPOCHS.find((e) => e.id === camState.epochId);
        if (ep) speak(ep.voice, { clipId: `epoch_${ep.id}` });
        app.recordModeUsed('time_machine');
        render();
        container.querySelector('[data-epoch="' + camState.epochId + '"]')?.focus({preventScroll:true});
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
      if (!alive) return;
      playSparkle();
      render();
    });

    container.querySelector('#cam-reset-mask')?.addEventListener('click', () => {
      camState.revealedEpochs.delete(camState.epochId);
      camState.maskCanvas.getContext('2d').clearRect(0, 0, CANVAS_W, CANVAS_H);
      paintMain();
    });

    container.querySelector('#cam-file-input')?.addEventListener('change', (e) => {
      loadImageFile(e.target.files?.[0]);
      e.target.value = '';
    });

    container.querySelector('#cam-say-hint')?.addEventListener('click', (e) => speak(modeInfo.hint, { clipId: `hint_${camState.mode}`, triggerEl: e.currentTarget }));
    container.querySelector('#cam-say-fact')?.addEventListener('click', (e) => speak(modeInfo.fact, { clipId: `fact_${camState.mode}`, triggerEl: e.currentTarget }));
    container.querySelector('#cam-ai-btn')?.addEventListener('click', () => {
      camState.aiText = buildLocalPhotoAnalysis(camState.palette, camState.mode, camState.epochId);
      playSparkle();
      speak(camState.aiText, { clipId: localClipId(camState.mode, camState.epochId) });

      // Keep the decoded picture and all four swatches in place while showing
      // the observation. Rebuilding the camera would shift the text after scroll.
      let note = container.querySelector('.ai-bubble');
      if (!note) {
        note = document.createElement('section');
        note.className = 'ai-bubble';
        note.tabIndex = -1;
        note.setAttribute('aria-labelledby', 'cam-observation-title');
        note.setAttribute('aria-describedby', 'cam-observation-text');
        note.innerHTML = `
          <div class="ai-bubble-head">
            <span id="cam-observation-title">Наблюдение исследователя</span>
            <button class="voice-fab" type="button" id="cam-say-ai" aria-label="Озвучить наблюдение">${iconSvg('volumeOn', { size: 17 })}</button>
          </div>
          <p id="cam-observation-text"></p>
        `;
        note.querySelector('#cam-say-ai').addEventListener('click', (e) => {
          const clipId = localClipId(camState.mode, camState.epochId);
          speak(camState.aiText, { clipId, triggerEl: e.currentTarget });
        });
        container.appendChild(note);
      }
      note.querySelector('p').textContent = camState.aiText;
      note.focus({ preventScroll: true });
      note.scrollIntoView({ block: 'start', inline: 'nearest' });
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
        aiSource: 'local',
        aiClipId: localClipId(camState.mode, camState.epochId),
        createdAt: new Date().toISOString(),
      });
      app.recordModeUsed(camState.mode);
      playShutter();
      app.burstParticles(window.innerWidth * 0.5, window.innerHeight * 0.4, 26);
      app.showToast('Снимок в альбоме!', `«${title}» сохранено.`, 'camera');
    });
  }

  render();
  return () => {
    alive = false;
    camState.isDrawing = false;
    camState.brushPos = null;
  };
}
