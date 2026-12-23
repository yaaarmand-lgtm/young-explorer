/**
 * Генератор печатного диплома А4 (2970×2100 PNG) с 3D-шапкой и металлическими печатями.
 */

import { DIPLOMA_THEMES, DIPLOMA_SEALS } from './data.js';
import { drawSealCanvas } from './seals.js';

const W = 2970;
const H = 2100;

const THEME_ART = {
  earth_explorer: './art/story-lab-hero.png',
  lab_master: './art/epoch-dinosaurs.png',
  nature_hunter: './art/epoch-ocean.png',
};

function loadImg(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawCover(ctx, img, x, y, w, h) {
  if (!img || !img.naturalWidth) return;
  const ir = img.naturalWidth / img.naturalHeight;
  const br = w / h;
  let sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight;
  if (ir > br) { sw = img.naturalHeight * br; sx = (img.naturalWidth - sw) / 2; }
  else { sh = img.naturalWidth / br; sy = (img.naturalHeight - sh) / 2; }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function fitText(ctx, text, font, weight, maxPx, maxW) {
  let px = maxPx;
  while (px > 32) {
    ctx.font = `${weight} ${px}px ${font}`;
    if (ctx.measureText(text).width <= maxW) break;
    px -= 2;
  }
}

export async function renderClubDiploma(canvas, { state, evaluated }) {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  const theme = DIPLOMA_THEMES.find((t) => t.id === state.profile.diplomaTheme) || DIPLOMA_THEMES[0];
  const seal = DIPLOMA_SEALS.find((s) => s.id === state.profile.diplomaSeal) || DIPLOMA_SEALS[0];

  const [heroImg] = await Promise.all([loadImg(THEME_ART[theme.id] || THEME_ART.earth_explorer)]);

  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, W, H);

  // Мягкая двойная рамка
  ctx.strokeStyle = theme.ink;
  ctx.lineWidth = 14;
  ctx.strokeRect(84, 84, W - 168, H - 168);
  ctx.strokeStyle = theme.brass;
  ctx.lineWidth = 4;
  ctx.strokeRect(108, 108, W - 216, H - 216);

  // Левая колонка: текст
  ctx.textAlign = 'left';
  ctx.fillStyle = theme.brass;
  ctx.font = '800 36px -apple-system, sans-serif';
  ctx.fillText('КЛУБ ЮНЫХ ИССЛЕДОВАТЕЛЕЙ', 210, 250);

  ctx.fillStyle = theme.ink;
  fitText(ctx, theme.line1, 'Georgia, serif', '700', 148, 1140);
  ctx.fillText(theme.line1, 210, 420);
  fitText(ctx, theme.line2, 'Georgia, serif', '700', 98, 1140);
  ctx.fillText(theme.line2, 210, 540);

  ctx.fillStyle = theme.accent;
  fitText(ctx, theme.sub, '-apple-system, sans-serif', '700', 42, 1140);
  ctx.fillText(theme.sub, 210, 628);

  const childName = (state.profile.childName || '').trim();
  if (childName) {
    ctx.fillStyle = theme.ink;
    ctx.textAlign = 'center';
    fitText(ctx, childName, 'Georgia, serif', '700', 94, 1080);
    ctx.fillText(childName, 760, 818);
  }
  ctx.strokeStyle = theme.brass;
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(210, 854); ctx.lineTo(1310, 854); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = theme.brass;
  ctx.font = '700 32px -apple-system, sans-serif';
  ctx.fillText('Имя исследователя', 760, 904);

  // Правая колонка: 3D-иллюстрация в латунной рамке
  const hx = 1420, hy = 200, hw = 1330, hh = 720;
  ctx.fillStyle = theme.ink;
  ctx.fillRect(hx - 12, hy - 12, hw + 24, hh + 24);
  if (heroImg) drawCover(ctx, heroImg, hx, hy, hw, hh);
  ctx.strokeStyle = theme.brass;
  ctx.lineWidth = 4;
  ctx.strokeRect(hx - 18, hy - 18, hw + 36, hh + 36);

  // Разделитель
  ctx.beginPath(); ctx.moveTo(210, 988); ctx.lineTo(2760, 988); ctx.stroke();

  // Карточки находок из альбома
  const photos = (state.photos || []).slice(-3);
  if (photos.length > 0) {
    const imgs = await Promise.all(photos.map((p) => loadImg(p.dataUrl)));
    const cw = 720, ch = 410, y = 1045;
    for (let i = 0; i < photos.length; i++) {
      const cx = W / 2 + (i - (photos.length - 1) * 0.5) * 810 - cw / 2;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(cx - 10, y - 10, cw + 20, ch + 20);
      if (imgs[i]) drawCover(ctx, imgs[i], cx, y, cw, ch);
      ctx.strokeStyle = theme.brass; ctx.lineWidth = 3.5;
      ctx.strokeRect(cx - 14, y - 14, cw + 28, ch + 28);
      ctx.fillStyle = theme.ink;
      fitText(ctx, photos[i].title, '-apple-system, sans-serif', '700', 36, cw);
      ctx.fillText(photos[i].title, cx + cw / 2, y + ch + 58);
    }
  } else {
    ctx.fillStyle = 'rgba(171, 145, 92, 0.14)';
    ctx.fillRect(210, 1050, 2550, 380);
    ctx.fillStyle = theme.ink;
    ctx.font = '700 58px Georgia, serif';
    ctx.fillText(`Звание: ${evaluated.rank.title}`, W / 2, 1210);
    ctx.fillStyle = theme.brass;
    ctx.font = '700 40px -apple-system, sans-serif';
    ctx.fillText(`Нашивок: ${evaluated.stats.claimedCount} из ${evaluated.stats.totalBadges} · Опытов выполнено: ${evaluated.stats.experimentsDone}`, W / 2, 1295);
  }

  // Медальоны
  const claimed = evaluated.badges.filter((b) => b.claimed).slice(0, 12);
  if (claimed.length > 0) {
    const step = claimed.length > 1 ? Math.min(138, 1800 / (claimed.length - 1)) : 0;
    const startX = W / 2 - ((claimed.length - 1) * step) / 2;
    claimed.forEach((b, i) => {
      drawSealCanvas(ctx, b.icon, b.color, b.accent, startX + i * step, 1630, 48, i % 2 ? 0.05 : -0.05);
    });
  }

  // Подвал
  ctx.textAlign = 'left';
  ctx.strokeStyle = theme.brass; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.moveTo(210, 1742); ctx.lineTo(2320, 1742); ctx.stroke();
  ctx.fillStyle = theme.brass;
  ctx.font = '700 40px -apple-system, sans-serif';
  const autoDate = (() => {
    try {
      return new Date().toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
    } catch {
      return '';
    }
  })();
  const dateText = state.profile.diplomaDate || autoDate;
  const dateLine = dateText ? `Дата: ${dateText}` : 'Отличная работа, исследователь!';
  ctx.fillText(`${dateLine} · Нашивок: ${evaluated.stats.claimedCount}/${evaluated.stats.totalBadges}`, 210, 1848);

  ctx.textAlign = 'right';
  ctx.fillStyle = theme.ink;
  ctx.font = '700 56px Georgia, serif';
  ctx.fillText(evaluated.rank.title, 2320, 1852);

  drawSealCanvas(ctx, seal.id, seal.color, seal.gold, 2600, 1796, 146, 0.14);
}

export function shareOrDownloadCanvas(canvas, title) {
  return new Promise((resolve) => {
    canvas.toBlob(async (blob) => {
      if (!blob) { resolve(false); return; }
      const fileName = `${title}.png`;
      if (navigator.canShare && typeof File !== 'undefined') {
        try {
          const file = new File([blob], fileName, { type: 'image/png' });
          if (navigator.canShare({ files: [file] })) {
            await navigator.share({ title, files: [file] });
            resolve(true);
            return;
          }
        } catch {
          // fallback ниже
        }
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = fileName;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      resolve(true);
    }, 'image/png');
  });
}
