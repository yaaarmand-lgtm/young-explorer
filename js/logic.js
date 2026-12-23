/**
 * Чистая бизнес-логика PWA «Юный исследователь» (без DOM — тестируется в Node.js).
 * Палитра природы, оценка нашивок, локальный разбор фото и адаптер бесплатного ИИ.
 */

import { BADGES, RANKS, EPOCHS, CAMERA_MODES } from './data.js';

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
 * Оценка всех 16 нашивок, готовых к «выдавливанию пальцем», и текущего звания.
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

export function buildAiPrompt(mode, epochId) {
  const modeInfo = CAMERA_MODES.find((m) => m.id === mode);
  const epochInfo = EPOCHS.find((e) => e.id === epochId);
  const focus =
    mode === 'time_machine' && epochInfo
      ? `Представь, как это же место выглядело в эпоху «${epochInfo.title}» (${epochInfo.when}).`
      : mode === 'fossil'
        ? 'Расскажи, как предмет на фото мог бы стать древней окаменелостью.'
        : mode === 'biolum'
          ? 'Представь, что это находка на дне океана в мире светящихся существ.'
          : 'Определи, что видно на фотографии (растение, камень, предмет, небо, игрушка или пейзаж).';

  return `Ты добрый учёный-рассказчик для ребёнка 6–7 лет. Ответь ТОЛЬКО по-русски, без списков и сложной терминологии, ровно в 3 коротких простых предложения:
1) ${focus}
2) Один удивительный факт, который легко представить.
3) Одна маленькая безопасная просьба-исследование (например, потрогать, присмотреться к узору или послушать).
Режим камеры: ${modeInfo ? modeInfo.fullTitle : 'Обычный'}.`;
}

/**
 * Адаптер для бесплатных Vision-моделей (Google AI Studio Gemini Flash или OpenRouter :free).
 * При отсутствии ключа или ошибке сети возвращает понятный русский текст и флаг fallback.
 */
export async function askFreeVisionAi({
  provider = 'gemini',
  apiKey = '',
  model = '',
  imageBase64 = '',
  mimeType = 'image/jpeg',
  mode = 'palette',
  epochId = 'dinosaurs',
  palette = [],
  fetchImpl = globalThis.fetch,
}) {
  const key = String(apiKey || '').trim();
  if (!key) {
    return {
      ok: true,
      source: 'local',
      text: buildLocalPhotoAnalysis(palette, mode, epochId),
    };
  }

  const prompt = buildAiPrompt(mode, epochId);
  const cleanB64 = String(imageBase64).replace(/^data:image\/[a-zA-Z+]+;base64,/, '');

  try {
    if (provider === 'openrouter') {
      const chosenModel = model || 'google/gemma-3-27b-it:free';
      const resp = await fetchImpl('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${key}`,
        },
        body: JSON.stringify({
          model: chosenModel,
          max_tokens: 220,
          messages: [
            {
              role: 'user',
              content: [
                { type: 'text', text: prompt },
                {
                  type: 'image_url',
                  image_url: { url: `data:${mimeType};base64,${cleanB64}` },
                },
              ],
            },
          ],
        }),
      });
      if (!resp.ok) {
        return {
          ok: false,
          source: 'local',
          error: `OpenRouter ответил ошибкой ${resp.status}. Показан офлайн-разбор.`,
          text: buildLocalPhotoAnalysis(palette, mode, epochId),
        };
      }
      const json = await resp.json();
      const text = json?.choices?.[0]?.message?.content?.trim();
      if (!text) throw new Error('Пустой ответ');
      return { ok: true, source: 'openrouter', model: chosenModel, text };
    }

    // По умолчанию: Google AI Studio (бесплатный тариф Gemini Flash)
    const chosenModel = model || 'gemini-2.5-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(chosenModel)}:generateContent?key=${encodeURIComponent(key)}`;
    const resp = await fetchImpl(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType,
                  data: cleanB64,
                },
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 240,
        },
      }),
    });
    if (!resp.ok) {
      return {
        ok: false,
        source: 'local',
        error: `Gemini ответил ошибкой ${resp.status}. Проверьте бесплатный ключ или лимит. Показан офлайн-разбор.`,
        text: buildLocalPhotoAnalysis(palette, mode, epochId),
      };
    }
    const json = await resp.json();
    const parts = json?.candidates?.[0]?.content?.parts || [];
    const text = parts.map((p) => p.text || '').join(' ').trim();
    if (!text) throw new Error('Пустой ответ');
    return { ok: true, source: 'gemini', model: chosenModel, text };
  } catch (err) {
    return {
      ok: false,
      source: 'local',
      error: `Нет связи с ИИ (${err?.message || 'ошибка сети'}). Показан офлайн-разбор.`,
      text: buildLocalPhotoAnalysis(palette, mode, epochId),
    };
  }
}
