/**
 * Вкладка 4: «Кино и Мир» — 3D-обложки аудио-историй с живой MP3-озвучкой,
 * живой аудио-волной, скраббером прогресса и 4 проверенными ссылками за Parent Gate.
 */

import { STORIES, CURATED_LINKS } from './data.js';
import { speak, stopSpeaking, pauseSpeaking, resumeSpeaking, seekSpeaking, playSparkle, getMuted } from './sound.js';
import { iconSvg, LINK_ICONS } from './icons.js';

const STORY_ART = {
  jelly: './art/epoch-ocean.png',
  rainbow: './art/story-lab-hero.png',
  dino: './art/epoch-dinosaurs.png',
  iceberg: './art/story-iceberg.png',
  ants: './art/story-ants.png',
  volcano: './art/epoch-volcanoes.png',
};

function fmtTime(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function mountMediaTab(container, app) {
  let activeStory = null;
  let playState = 'idle'; // 'idle' | 'playing' | 'paused' | 'ended'
  let progressPct = 0;
  let curSec = 0;
  let durSec = 0;

  function syncPlayerUi() {
    container.querySelector('#sp-progress-hit')?.setAttribute('aria-valuenow', String(Math.round(progressPct)));
    const bar = container.querySelector('#sp-progress-bar');
    const knob = container.querySelector('#sp-progress-knob');
    const timeEl = container.querySelector('#sp-time');
    const wave = container.querySelector('#sp-wave');
    const btn = container.querySelector('#sp-toggle');
    if (bar) bar.style.width = `${progressPct}%`;
    if (knob) knob.style.left = `${progressPct}%`;
    if (timeEl) timeEl.textContent = durSec > 0 ? `${fmtTime(curSec)} / ${fmtTime(durSec)}` : '';
    if (wave) wave.classList.toggle('playing', playState === 'playing');
    if (!btn) return;
    if (playState === 'playing') {
      btn.className = 'btn-main';
      btn.innerHTML = `${iconSvg('pause', { size: 17 })} Пауза`;
    } else if (playState === 'paused') {
      btn.className = 'btn-gold';
      btn.innerHTML = `${iconSvg('play', { size: 17 })} Продолжить`;
    } else {
      btn.className = 'btn-gold';
      btn.innerHTML = `${iconSvg('volumeOn', { size: 17 })} ${playState === 'ended' ? 'Слушать снова' : 'Слушать'}`;
    }
  }

  function startStoryAudio(story) {
    stopSpeaking();
    playState = 'playing';
    progressPct = 0;
    curSec = 0;
    durSec = 0;
    render();
    container.querySelector('.story-player')?.scrollIntoView({block:'start'});
    if (getMuted()) app.showToast('Звук выключен', 'Нажми на динамик вверху, чтобы услышать историю.', 'volumeOff');
    speak(story.text, {
      clipId: story.id,
      onProgress: (pct, cur, dur) => {
        progressPct = pct;
        curSec = cur || 0;
        durSec = dur || 0;
        container.querySelector('#sp-progress-hit')?.setAttribute('aria-valuenow', String(Math.round(pct)));
        const bar = container.querySelector('#sp-progress-bar');
        const knob = container.querySelector('#sp-progress-knob');
        const timeEl = container.querySelector('#sp-time');
        if (bar) bar.style.width = `${pct}%`;
        if (knob) knob.style.left = `${pct}%`;
        if (timeEl && durSec > 0) timeEl.textContent = `${fmtTime(curSec)} / ${fmtTime(durSec)}`;
      },
      onPlayState: (st) => {
        playState = st;
        syncPlayerUi();
      },
      onEnd: () => {
        playState = 'ended';
        progressPct = 100;
        curSec = durSec;
        syncPlayerUi();
        app.recordStoryListened(story.id);
        const tile = container.querySelector('[data-story="' + story.id + '"] .story-tile-meta');
        if (tile) tile.textContent = story.duration + ' · Прослушано';
        const count = container.querySelector('#story-count');
        if (count) count.textContent = app.state.counters.storiesListened.length + ' из ' + STORIES.length;
        playSparkle();
      },
    });
  }

  function openStoryPlayer(story) {
    activeStory = story;
    startStoryAudio(story);
  }

  function render() {
    const listened = new Set(app.state.counters.storiesListened || []);
    const allLinks = CURATED_LINKS;

    container.innerHTML = `
      <div>
        <div class="section-label-row">
          <h2>Минутка открытий</h2>
          <small id="story-count">${listened.size} из ${STORIES.length}</small>
        </div>

        ${
          activeStory
            ? `
          <div class="story-player">
            <div class="story-player-art">
              <img src="${STORY_ART[activeStory.scene] || './art/story-lab-hero.png'}" alt="${activeStory.title}" />
            </div>
            <div class="story-player-body">
              <div class="story-player-title-row">
                <h3>${activeStory.title}</h3>
                <div class="wave-eq ${playState === 'playing' ? 'playing' : ''}" id="sp-wave" aria-hidden="true">
                  <span></span><span></span><span></span><span></span>
                </div>
              </div>
              <p>${activeStory.text}</p>
              <div class="story-progress-hit" id="sp-progress-hit" role="slider" tabindex="0" aria-label="Перемотка истории" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(progressPct)}">
                <div class="story-progress">
                  <div class="story-progress-bar" id="sp-progress-bar" style="width:${progressPct}%;"></div>
                  <div class="story-progress-knob" id="sp-progress-knob" style="left:${progressPct}%;"></div>
                </div>
              </div>
              <div class="story-time-row">
                <span id="sp-time">${durSec > 0 ? `${fmtTime(curSec)} / ${fmtTime(durSec)}` : ''}</span>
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
            <button class="story-tile ${activeStory?.id === s.id ? 'active' : ''}" type="button" data-story="${s.id}">
              <img src="${STORY_ART[s.scene] || './art/story-lab-hero.png'}" alt="${s.title}" />
              <div class="story-tile-scrim">
                <div class="story-tile-title">${s.title}</div>
                <div class="story-tile-meta">${s.duration}${listened.has(s.id) ? ' · Прослушано' : ''}</div>
              </div>
            </button>`
          ).join('')}
        </div>
      </div>

      <div style="margin-top:8px;">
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
      container.querySelector('#sp-progress-hit')?.addEventListener('click', (e) => {
        const r = e.currentTarget.getBoundingClientRect();
        const ratio = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
        if (seekSpeaking(ratio)) {
          progressPct = ratio * 100;
          syncPlayerUi();
        }
      });
      container.querySelector('#sp-progress-hit')?.addEventListener('keydown', e => {
        const offsets = {ArrowLeft:-5, ArrowDown:-5, ArrowRight:5, ArrowUp:5, Home:-100, End:100};
        if (!(e.key in offsets)) return;
        e.preventDefault();
        seekSpeaking((progressPct + offsets[e.key]) / 100);
      });
      container.querySelector('#sp-toggle').addEventListener('click', () => {
        if (getMuted()) {
          app.showToast('Звук выключен', 'Нажми на динамик вверху, чтобы услышать историю.', 'volumeOff');
        } else if (playState === 'playing') {
          pauseSpeaking();
        } else if (playState === 'paused') {
          if (!resumeSpeaking()) startStoryAudio(activeStory);
        } else {
          startStoryAudio(activeStory);
        }
      });
      container.querySelector('#sp-close').addEventListener('click', () => {
        stopSpeaking();
        playState = 'idle';
        progressPct = 0;
        curSec = 0;
        durSec = 0;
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
