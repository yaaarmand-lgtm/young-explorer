/**
 * Чистая бизнес-логика PWA «Юный исследователь» (без DOM — тестируется в Node.js).
 * Палитра природы, оценка нашивок, локальный разбор фото.
 */

import { BADGES, RANKS, EPOCHS } from './data.js';

function rgbToHsl(r, g, b) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      case bn:
        h = (rn - gn) / d + 4;
        break;
    }
    h *= 60;
  }
  return { h, s, l };
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function rgbToHex(r, g, b) {
  return (
    '#' +
    [r, g, b]
      .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'))
      .join('')
  );
}

/**
 * Подбирает красивое «природное» русское название оттенка для ребёнка 6–7 лет.
 */
export function nameNaturalColor(r, g, b) {
  const { h, s, l } = rgbToHsl(r, g, b);

  if (l > 0.88) return 'Облако после дождя';
  if (l < 0.14) return 'Ночная пещера';
  if (s < 0.12) {
    if (l > 0.65) return 'Белый мел';
    if (l > 0.4) return 'Речной гранит';
    return 'Тёмный базальт';
  }

  if (h < 18 || h >= 342) {
    if (l < 0.38) return 'Спелая вишня';
    if (l > 0.66) return 'Лесной шиповник';
    return 'Лава вулкана';
  }
  if (h < 42) {
    if (l < 0.38) return 'Кора старого дуба';
    if (s > 0.55) return 'Осенний янтарь';
    return 'Тёплый песок';
  }
  if (h < 68) {
    if (l > 0.68) return 'Солнечный лучик';
    return 'Пчелиный мёд';
  }
  if (h < 150) {
    if (l < 0.34) return 'Хвоя тайги';
    if (l > 0.65) return 'Весенний росток';
    return 'Мох после дождя';
  }
  if (h < 195) {
    if (l > 0.7) return 'Лёд Антарктиды';
    return 'Морская волна';
  }
  if (h < 252) {
    if (l < 0.36) return 'Глубина океана';
    if (l > 0.66) return 'Летнее небо';
    return 'Синий сапфир';
  }
  if (h < 296) {
    if (l < 0.38) return 'Горный аметист';
    return 'Сумерки в горах';
  }
  return 'Закат над морем';
}

/**
 * Выбирает `count` выразительных главных цветов из массива RGBA.
 */
export function extractPaletteFromPixels(rgbaData, width, height, count = 4) {
  if (!rgbaData || !width || !height) return [];
  const totalPixels = width * height;
  const step = Math.max(1, Math.floor(totalPixels / 1800));
  const buckets = new Map();

  for (let i = 0; i < totalPixels; i += step) {
    const idx = i * 4;
    const a = rgbaData[idx + 3];
    if (a < 128) continue;
    const r = rgbaData[idx];
    const g = rgbaData[idx + 1];
    const b = rgbaData[idx + 2];

    // Грубое квантование (шаг 24) объединяет похожие пиксели
    const qr = Math.min(255, Math.round(r / 24) * 24);
    const qg = Math.min(255, Math.round(g / 24) * 24);
    const qb = Math.min(255, Math.round(b / 24) * 24);
    const key = `${qr},${qg},${qb}`;
    const entry = buckets.get(key) || { r: 0, g: 0, b: 0, n: 0 };
    entry.r += r;
    entry.g += g;
    entry.b += b;
    entry.n += 1;
    buckets.set(key, entry);
  }

  const sorted = [...buckets.values()]
    .map((e) => {
      const r = Math.round(e.r / e.n);
      const g = Math.round(e.g / e.n);
      const b = Math.round(e.b / e.n);
      const { s, l } = rgbToHsl(r, g, b);
      // Лёгкий приоритет живым, не слишком тусклым цветам
      const score = e.n * (0.65 + s * 0.9) * (l > 0.08 && l < 0.95 ? 1 : 0.45);
      return { r, g, b, hex: rgbToHex(r, g, b), name: nameNaturalColor(r, g, b), score };
    })
    .sort((a, b) => b.score - a.score);

  const picked = [];
  for (const cand of sorted) {
    if (picked.length >= count) break;
    if (picked.some((p) => p.name === cand.name)) continue;
    const tooClose = picked.some(
      (p) => Math.hypot(p.r - cand.r, p.g - cand.g, p.b - cand.b) < 58
    );
    if (!tooClose) {
      picked.push({ r: cand.r, g: cand.g, b: cand.b, hex: cand.hex, name: cand.name });
    }
  }

  // Если уникальных названий меньше — добираем ближайшие без дублирования названий
  for (const cand of sorted) {
    if (picked.length >= count) break;
    if (!picked.some((p) => p.name === cand.name) && !picked.some((p) => p.hex === cand.hex)) {
      picked.push({ r: cand.r, g: cand.g, b: cand.b, hex: cand.hex, name: cand.name });
    }
  }

  // На совсем однотонном кадре добираем уникальные hex
  for (const cand of sorted) {
    if (picked.length >= count) break;
    if (!picked.some((p) => p.hex === cand.hex)) {
      picked.push({ r: cand.r, g: cand.g, b: cand.b, hex: cand.hex, name: cand.name });
    }
  }

  return picked;
}

/**
 * Оценка всех 12 нашивок, готовых к «выдавливанию пальцем», и текущего звания.
 */
export function evaluateBadges(appState) {
  const modesUsed = new Set(appState?.counters?.modesUsed || []);
  const storiesListened = new Set(appState?.counters?.storiesListened || []);
  const experimentsDone = Object.keys(appState?.completedExperiments || {}).length;
  const audioNotesCount = Object.keys(appState?.audioNotes || {}).length;
  const photosCount = Array.isArray(appState?.photos) ? appState.photos.length : 0;
  const claimedSet = new Set(appState?.claimedBadges || []);
  const counters = appState?.counters || {};

  const badges = BADGES.map((def) => {
    let progress = 0;
    let total = 1;
    let met = false;

    switch (def.rule.type) {
      case 'mode':
        met = modesUsed.has(def.rule.id);
        progress = met ? 1 : 0;
        total = 1;
        break;
      case 'counter':
        progress = Math.min(Number(counters[def.rule.key] || 0), def.rule.min);
        total = def.rule.min;
        met = progress >= total;
        break;
      case 'experiments':
        progress = Math.min(experimentsDone, def.rule.min);
        total = def.rule.min;
        met = experimentsDone >= def.rule.min;
        break;
      case 'audioNotes':
        progress = Math.min(audioNotesCount, def.rule.min);
        total = def.rule.min;
        met = audioNotesCount >= def.rule.min;
        break;
      case 'stories':
        progress = Math.min(storiesListened.size, def.rule.min);
        total = def.rule.min;
        met = storiesListened.size >= def.rule.min;
        break;
      case 'photos':
        progress = Math.min(photosCount, def.rule.min);
        total = def.rule.min;
        met = photosCount >= def.rule.min;
        break;
      case 'claimed':
        progress = Math.min(claimedSet.size, def.rule.min);
        total = def.rule.min;
        met = claimedSet.size >= def.rule.min;
        break;
    }

    const claimed = claimedSet.has(def.id);
    const readyToClaim = met && !claimed;

    return {
      ...def,
      met,
      claimed,
      readyToClaim,
      progress,
      total,
    };
  });

  const claimedCount = badges.filter((b) => b.claimed).length;
  const readyCount = badges.filter((b) => b.readyToClaim).length;

  let rankIdx = 0;
  for (let i = 0; i < RANKS.length; i++) {
    if (claimedCount >= RANKS[i].min) rankIdx = i;
  }
  const curRank = RANKS[rankIdx];
  const nextRank = RANKS[rankIdx + 1] || null;

  return {
    badges,
    stats: {
      claimedCount,
      readyCount,
      totalBadges: badges.length,
      experimentsDone,
      photosCount,
      audioNotesCount,
      storiesCount: storiesListened.size,
      modesCount: modesUsed.size,
    },
    rank: {
      index: rankIdx,
      title: curRank.title,
      note: curRank.note,
      nextTitle: nextRank ? nextRank.title : null,
      remaining: nextRank ? Math.max(0, nextRank.min - claimedCount) : 0,
    },
  };
}

/**
 * Бесплатный 100% офлайн-разбор фотографии для 6-летки.
 */
export function buildLocalPhotoAnalysis(palette, mode, epochId) {
  const names = (palette || []).map((c) => c.name).filter(Boolean);
  const topColors = names.slice(0, 2).join(' и ') || 'тёплые оттенки природы';

  if (mode === 'time_machine') {
    const epoch = EPOCHS.find((e) => e.id === epochId) || EPOCHS[0];
    return `Ух ты! На этом кадре встретились настоящее и «${epoch.title}» (${epoch.when}). Главные цвета снимка — ${topColors}. Попробуй представить: кто мог прятаться за этим местом давным-давно?`;
  }
  if (mode === 'fossil') {
    return `Кажется, ты нашёл настоящий музейный экспонат! Такой каменный отпечаток мог пролежать в земле миллионы лет. Рассмотри узоры: они гладкие или похожи на линии листа?`;
  }
  if (mode === 'biolum') {
    return `Вот так это место светилось бы на глубине океана! В темноте живые организмы зажигают огоньки, чтобы общаться. Какие линии на фото сияют ярче всего?`;
  }
  if (mode === 'portal') {
    return `Под этим местом глубоко внизу тянутся корни, камни, пещеры и горячая мантия! Если бы можно было спуститься вниз на лифте, что бы ты взял с собой?`;
  }
  return `Классная находка! Я заметил здесь такие цвета природы: ${topColors}. Попробуй найти рядом предмет такого же цвета и сравнить их на ощупь!`;
}
