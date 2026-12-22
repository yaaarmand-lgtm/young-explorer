/**
 * Вкладка 4: «Кино и Мир» — 3D-обложки аудио-историй с анимацией Ken Burns
 * и безопасные ссылки за Parent Gate.
 */

import { STORIES, CURATED_LINKS } from './data.js';
import { speak, stopSpeaking, playSparkle } from './sound.js';
import { iconSvg, LINK_ICONS } from './icons.js';

const STORY_ART = {
  jelly: './art/epoch-ocean.png',
  rainbow: './art/story-lab-hero.png',
  dino: './art/epoch-dinosaurs.png',
  iceberg: './art/story-iceberg.png',
  ants: './art/story-ants.png',
  volcano: './art/epoch-volcanoes.png',
};

export function mountMediaTab(container, app) {
  let activeStory = null;
  let isSpeaking = false;
  let progressPct = 0;
  let progressTimer = null;

  function clearProgress() {
    if (progressTimer) {
      clearInterval(progressTimer);
      progressTimer = null;
    }
  }

  function startStoryAudio(story) {
    stopSpeaking();
    clearProgress();
    isSpeaking = true;
    progressPct = 0;
    const estMs = Math.max(4000, Math.round((story.text.length / 13.5) * 1000));
    const startedAt = Date.now();
    render();

    progressTimer = setInterval(() => {
      progressPct = Math.min(100, ((Date.now() - startedAt) / estMs) * 100);
      const bar = container.querySelector('#sp-progress-bar');
      if (bar) bar.style.width = `${progressPct}%`;
      if (progressPct >= 100) clearProgress();
    }, 180);

    speak(story.text, {
      onEnd: () => {
        clearProgress();
        isSpeaking = false;
        progressPct = 100;
        const bar = container.querySelector('#sp-progress-bar');
        const btn = container.querySelector('#sp-toggle');
        if (bar) bar.style.width = '100%';
        if (btn) btn.innerHTML = `${iconSvg('volumeOn', { size: 17 })} Слушать снова`;
        playSparkle();
      },
    });
  }

  function stopStoryAudio() {
    clearProgress();
    stopSpeaking();
    isSpeaking = false;
    render();
  }

  function openStoryPlayer(story) {
    activeStory = story;
    app.recordStoryListened(story.id);
    startStoryAudio(story);
  }

  function render() {
    const listened = new Set(app.state.counters.storiesListened || []);
    const allLinks = [...CURATED_LINKS, ...(app.state.customLinks || [])];

    container.innerHTML = `
      <div>
        <div class="section-label-row">
          <h2>Минутка открытий</h2>
          <small>${listened.size} из ${STORIES.length}</small>
        </div>

        ${
          activeStory
            ? `
          <div class="story-player">
            <div class="story-player-art">
              <img src="${STORY_ART[activeStory.scene] || './art/story-lab-hero.png'}" alt="${activeStory.title}" />
            </div>
            <div class="story-player-body">
              <h3>${activeStory.title}</h3>
              <p>${activeStory.text}</p>
              <div class="story-progress" aria-hidden="true">
                <div class="story-progress-bar" id="sp-progress-bar" style="width:${progressPct}%;"></div>
              </div>
              <div class="photo-actions-row">
                <button class="${isSpeaking ? 'btn-main' : 'btn-gold'}" type="button" id="sp-toggle">${iconSvg(isSpeaking ? 'stop' : 'volumeOn', { size: 17 })} ${isSpeaking ? 'Пауза / Стоп' : 'Слушать снова'}</button>
                <button class="btn-soft" type="button" id="sp-close">Скрыть</button>
              </div>
            </div>
          </div>
        `
            : ''
        }

        <div class="stories-grid">
          ${STORIES.map(
            (s) => `
            <button class="story-tile" type="button" data-story="${s.id}">
              <img src="${STORY_ART[s.scene] || './art/story-lab-hero.png'}" alt="${s.title}" />
              <div class="story-tile-scrim">
                <div class="story-tile-title">${s.title}</div>
                <div class="story-tile-meta">${s.duration}${listened.has(s.id) ? ' · Прослушано' : ''}</div>
              </div>
            </button>`
          ).join('')}
        </div>
      </div>

      <div style="margin-top:6px;">
        <div class="section-label-row">
          <h2>Окно в мир</h2>
          <button class="pill-btn" type="button" id="btn-add-link">${iconSvg('plus', { size: 14 })} Добавить</button>
        </div>
        <p class="tool-sub" style="margin-bottom:10px;">Внешние сайты и веб-камеры защищены родительским замком.</p>

        <div class="links-list">
          ${allLinks
            .map((l) => {
              const meta = LINK_ICONS[l.id] || { icon: 'link', bg: '#EDF3F1', color: '#134E42' };
              return `
                <button class="link-card" type="button" data-ext-url="${l.url}">
                  <div class="icon-tile" style="background:${meta.bg};color:${meta.color};">${iconSvg(meta.icon, { size: 21 })}</div>
                  <div class="link-text">
                    <strong>${l.title}</strong>
                    <small>${l.category} · ${l.desc}</small>
                  </div>
                  <span class="link-lock">${iconSvg('lock', { size: 16 })}</span>
                </button>`;
            })
            .join('')}
        </div>
      </div>
    `;

    if (activeStory) {
      container.querySelector('#sp-toggle').addEventListener('click', () => {
        if (isSpeaking) stopStoryAudio();
        else startStoryAudio(activeStory);
      });
      container.querySelector('#sp-close').addEventListener('click', () => {
        clearProgress();
        stopSpeaking();
        isSpeaking = false;
        activeStory = null;
        render();
      });
    }

    container.querySelectorAll('[data-story]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const s = STORIES.find((x) => x.id === btn.dataset.story);
        if (s) openStoryPlayer(s);
      });
    });

    container.querySelectorAll('[data-ext-url]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const url = btn.dataset.extUrl;
        app.withParentGate(() => window.open(url, '_blank', 'noopener,noreferrer'));
      });
    });

    container.querySelector('#btn-add-link').addEventListener('click', () => {
      app.withParentGate(() => {
        const title = prompt('Название ссылки:');
        if (!title) return;
        const url = prompt('Адрес сайта (https://...):');
        if (!url || !/^https?:\/\//i.test(url.trim())) {
          app.showToast('Нужна ссылка', 'Адрес должен начинаться с https://', 'link');
          return;
        }
        const desc = prompt('Короткое описание:') || 'Проверенная родителями ссылка.';
        app.addCustomLink({
          id: 'cust_' + Date.now(),
          title: title.trim().slice(0, 60),
          category: 'Семья',
          url: url.trim(),
          desc: desc.trim().slice(0, 120),
        });
        render();
      });
    });
  }

  render();
  return () => {
    clearProgress();
    stopSpeaking();
  };
}
