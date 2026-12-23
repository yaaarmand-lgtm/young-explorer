/**
 * Вкладка 4: «Кино и Мир» — 3D-обложки аудио-историй с живой MP3-озвучкой,
 * настоящей паузой и прогресс-баром, а также 4 проверенные ссылки за Parent Gate.
 */

import { STORIES, CURATED_LINKS } from './data.js';
import { speak, stopSpeaking, pauseSpeaking, resumeSpeaking, playSparkle } from './sound.js';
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
  let playState = 'idle'; // 'idle' | 'playing' | 'paused' | 'ended'
  let progressPct = 0;

  function syncPlayerUi() {
    const bar = container.querySelector('#sp-progress-bar');
    const btn = container.querySelector('#sp-toggle');
    if (bar) bar.style.width = `${progressPct}%`;
    if (!btn) return;
    if (playState === 'playing') {
      btn.className = 'btn-main';
      btn.innerHTML = `${iconSvg('pause', { size: 17 })} Пауза`;
    } else if (playState === 'paused') {
      btn.className = 'btn-gold';
      btn.innerHTML = `${iconSvg('play', { size: 17 })} Продолжить`;
    } else {
      btn.className = 'btn-gold';
      btn.innerHTML = `${iconSvg('volumeOn', { size: 17 })} Слушать снова`;
    }
  }

  function startStoryAudio(story) {
    playState = 'playing';
    progressPct = 0;
    render();
    speak(story.text, {
      clipId: story.id,
      onProgress: (pct) => {
        progressPct = pct;
        const bar = container.querySelector('#sp-progress-bar');
        if (bar) bar.style.width = `${pct}%`;
      },
      onPlayState: (st) => {
        playState = st;
        syncPlayerUi();
      },
      onEnd: () => {
        playState = 'ended';
        progressPct = 100;
        syncPlayerUi();
        playSparkle();
      },
    });
  }

  function openStoryPlayer(story) {
    activeStory = story;
    app.recordStoryListened(story.id);
    startStoryAudio(story);
  }

  function render() {
    const listened = new Set(app.state.counters.storiesListened || []);
    const allLinks = CURATED_LINKS;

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
                <button class="${playState === 'playing' ? 'btn-main' : 'btn-gold'}" type="button" id="sp-toggle">${
                  playState === 'playing'
                    ? `${iconSvg('pause', { size: 17 })} Пауза`
                    : playState === 'paused'
                      ? `${iconSvg('play', { size: 17 })} Продолжить`
                      : `${iconSvg('volumeOn', { size: 17 })} Слушать снова`
                }</button>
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
        </div>
        <p class="tool-sub" style="margin-bottom:10px;">Проверенные сайты и живые камеры — защищены родительским замком.</p>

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
        if (playState === 'playing') {
          pauseSpeaking();
        } else if (playState === 'paused') {
          resumeSpeaking();
        } else {
          startStoryAudio(activeStory);
        }
      });
      container.querySelector('#sp-close').addEventListener('click', () => {
        stopSpeaking();
        playState = 'idle';
        progressPct = 0;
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
  }

  render();
  return () => stopSpeaking();
}
