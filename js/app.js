/**
 * Главный контроллер iPhone-first PWA «Юный исследователь» (3D-версия).
 */

import { evaluateBadges, escapeHtml } from './logic.js';
import { loadAppState, saveAppState, resetAppState } from './storage.js';
import { setMuted, getMuted, playSparkle, speak, stopSpeaking } from './sound.js';
import { iconSvg } from './icons.js';
import { mountCameraTab, resetCameraState } from './camera.js';
import { mountToolsTab } from './tools.js';
import { mountMissionsTab } from './missions.js';
import { mountMediaTab } from './media.js';
import { mountAlbumTab } from './album.js';

const fxCanvas = document.getElementById('fx-canvas');
const fxCtx = fxCanvas.getContext('2d');
let particles = [];
let fxRaf = null;

function resizeFx() {
  fxCanvas.width = window.innerWidth * window.devicePixelRatio;
  fxCanvas.height = window.innerHeight * window.devicePixelRatio;
  fxCtx.setTransform(window.devicePixelRatio, 0, 0, window.devicePixelRatio, 0, 0);
}
window.addEventListener('resize', resizeFx);
resizeFx();

function burstParticles(x, y, count = 28, customColors = null) {
  const colors = Array.isArray(customColors) && customColors.length
    ? customColors
    : ['#ffd985', '#e3883a', '#7af0e0', '#8be09e', '#ffffff'];
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 2 + Math.random() * 5.6;
    particles.push({
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 1.6,
      r: 3 + Math.random() * 4.5,
      life: 0,
      max: 36 + Math.random() * 24,
      color: colors[i % colors.length],
    });
  }
  if (!fxRaf) tickFx();
}

function tickFx() {
  fxCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  particles = particles.filter((p) => {
    p.life++;
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.16;
    const alpha = 1 - p.life / p.max;
    if (alpha <= 0) return false;
    fxCtx.save();
    fxCtx.globalAlpha = alpha;
    fxCtx.fillStyle = p.color;
    fxCtx.beginPath();
    fxCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    fxCtx.fill();
    fxCtx.restore();
    return true;
  });
  fxRaf = particles.length ? requestAnimationFrame(tickFx) : null;
}

function showToast(title, text, iconName = 'sparkles', { onClick = null } = {}) {
  const host = document.getElementById('toast-host');
  host.innerHTML = '';
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `<div style="color:#FFE099;">${iconSvg(iconName, { size: 20 })}</div><div><strong>${escapeHtml(title)}</strong><span>${escapeHtml(text)}</span></div>`;
  if (typeof onClick === 'function') {
    el.addEventListener('click', () => {
      el.remove();
      onClick();
    });
  } else {
    el.addEventListener('click', () => el.remove());
  }
  host.appendChild(el);
  setTimeout(() => { if (el.parentNode) el.remove(); }, 2800);
}

const MASCOT_LINES = [
  { id: 'mascot_1', text: 'Привет, исследователь! Потри экран камеры пальцем — за поляной прячется прошлое Земли!' },
  { id: 'mascot_2', text: 'Секрет океана: у осьминога целых три сердца и голубая кровь!' },
  { id: 'mascot_3', text: 'А ты знал? Миллионы лет назад в снежной Антарктиде росли зелёные леса!' },
  { id: 'mascot_4', text: 'Загляни в приборы и топни рядом с сейсмографом — кто громче: мышка или мамонт?' },
  { id: 'mascot_5', text: 'Отличная работа! Загляни в опыты — там тебя ждёт новая миссия дня!' },
  { id: 'mascot_6', text: 'Круто! Собирай нашивки, и скоро у тебя появится настоящий диплом исследователя!' },
];
let mascotIdx = 0;

const NAV_ITEMS = [
  { id: 'camera', label: 'Камера', icon: 'camera' },
  { id: 'tools', label: 'Приборы', icon: 'compass' },
  { id: 'missions', label: 'Опыты', icon: 'flask' },
  { id: 'media', label: 'Мир', icon: 'headphones' },
  { id: 'album', label: 'Нашивки', icon: 'award' },
];

const app = {
  state: null,
  evaluated: null,
  activeTab: 'camera',
  cleanupCurrent: null,
  showToast,
  burstParticles,

  enableSwipeDismiss(cardEl, onClose) {
    if (!cardEl || typeof onClose !== 'function') return;
    let sy = null;
    let sx = null;
    let dragging = false;
    let dy = 0;

    cardEl.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1 || cardEl.scrollTop > 0) return;
      if (e.target.closest('input, select, button, textarea, canvas, [data-swipe-ignore]')) return;
      sy = e.touches[0].clientY;
      sx = e.touches[0].clientX;
      dy = 0;
      dragging = false;
    }, { passive: true });

    cardEl.addEventListener('touchmove', (e) => {
      if (sy === null || e.touches.length !== 1) return;
      const curY = e.touches[0].clientY - sy;
      const curX = e.touches[0].clientX - sx;
      if (!dragging) {
        if (curY > 10 && Math.abs(curY) > Math.abs(curX) * 1.3 && cardEl.scrollTop <= 0) {
          dragging = true;
          cardEl.style.transition = 'none';
        } else if (Math.abs(curX) > 12 || curY < -6) {
          sy = null;
          return;
        }
      }
      if (dragging && curY > 0) {
        dy = curY;
        cardEl.style.transform = `translateY(${Math.min(dy * 0.85, 220)}px)`;
      }
    }, { passive: true });

    const finish = () => {
      if (dragging) {
        cardEl.style.transition = 'transform 0.24s cubic-bezier(0.22, 1.28, 0.36, 1)';
        if (dy > 82) {
          cardEl.style.transform = 'translateY(110%)';
          setTimeout(onClose, 180);
        } else {
          cardEl.style.transform = '';
        }
      }
      sy = null;
      sx = null;
      dragging = false;
      dy = 0;
    };
    cardEl.addEventListener('touchend', finish, { passive: true });
    cardEl.addEventListener('touchcancel', finish, { passive: true });
  },

  async persist() {
    this.evaluated = evaluateBadges(this.state);
    this.refreshHeader();
    await saveAppState(this.state);
  },

  refreshHeader() {
    document.getElementById('hdr-name').textContent = this.state.profile.childName || 'Юный исследователь';
    document.getElementById('hdr-rank').textContent = `${this.evaluated.rank.title} · ${this.evaluated.stats.claimedCount}/${this.evaluated.stats.totalBadges}`;
    const muteBtn = document.getElementById('btn-mute');
    const muted = getMuted();
    muteBtn.innerHTML = iconSvg(muted ? 'volumeOff' : 'volumeOn', { size: 19 });
    muteBtn.setAttribute('aria-label', muted ? 'Включить звук' : 'Выключить звук');
    muteBtn.setAttribute('title', muted ? 'Включить звук' : 'Выключить звук');
    muteBtn.setAttribute('aria-pressed', String(muted));
    document.getElementById('btn-parent').innerHTML = iconSvg('shield', { size: 19 });
    document.getElementById('btn-expand').innerHTML = iconSvg('expand', { size: 18 });

    const readyDot = document.getElementById('tb-ready-dot');
    if (readyDot) readyDot.classList.toggle('hidden', this.evaluated.stats.readyCount === 0);

    const xpFill = document.getElementById('hdr-xp-fill');
    if (xpFill) {
      const rankPct = this.evaluated.rank.nextTitle
        ? Math.max(6, Math.min(100, Math.round((this.evaluated.stats.claimedCount / (this.evaluated.stats.claimedCount + this.evaluated.rank.remaining)) * 100)))
        : 100;
      xpFill.style.width = `${rankPct}%`;
    }
  },

  notifyNewReady(prevReadyIds) {
    const newlyReady = this.evaluated.badges.filter((b) => b.readyToClaim && !prevReadyIds.has(b.id));
    if (newlyReady.length === 1) {
      showToast('Новая нашивка ждёт!', `Нажми, чтобы открыть «${newlyReady[0].title}»`, 'award', {
        onClick: () => switchTab('album'),
      });
      playSparkle();
    } else if (newlyReady.length > 1) {
      showToast(`Новых нашивок: ${newlyReady.length}!`, 'Нажми, чтобы открыть «Нашивки»', 'award', {
        onClick: () => switchTab('album'),
      });
      playSparkle();
    }
  },

  recordModeUsed(modeId) {
    if (!this.state.counters.modesUsed.includes(modeId)) {
      this.state.counters.modesUsed.push(modeId);
      // Без навязчивых тостов за каждый клик по режиму — тихая точка на вкладке «Нашивки»
      this.persist();
    }
  },

  recordTool(key, val) {
    const prev = new Set(this.evaluated.badges.filter((b) => b.readyToClaim).map((b) => b.id));
    let changed = false;
    if (key === 'seismoDone' && !this.state.counters.seismoDone) {
      this.state.counters.seismoDone = 1; changed = true;
    }
    if (key === 'seismoDone' && val > (this.state.counters.bestSeismo || 0)) {
      this.state.counters.bestSeismo = val; changed = true;
    }
    if (key === 'compassDone' && !this.state.counters.compassDone) {
      this.state.counters.compassDone = 1; changed = true;
    }
    if (changed) this.persist().then(() => this.notifyNewReady(prev));
  },

  recordStoryListened(storyId) {
    const prev = new Set(this.evaluated.badges.filter((b) => b.readyToClaim).map((b) => b.id));
    if (!this.state.counters.storiesListened.includes(storyId)) {
      this.state.counters.storiesListened.push(storyId);
      this.persist().then(() => this.notifyNewReady(prev));
    }
  },

  completeExperiment(expId, extra = {}) {
    const prev = new Set(this.evaluated.badges.filter((b) => b.readyToClaim).map((b) => b.id));
    this.state.completedExperiments[expId] = {
      ...(this.state.completedExperiments[expId] || {}),
      doneAt: new Date().toISOString(),
      ...extra,
    };
    this.persist().then(() => this.notifyNewReady(prev));
  },

  addPhoto(photo) {
    const prev = new Set(this.evaluated.badges.filter((b) => b.readyToClaim).map((b) => b.id));
    this.state.photos.push(photo);
    if (this.state.photos.length > 40) this.state.photos.shift();
    this.persist().then(() => this.notifyNewReady(prev));
  },

  deletePhoto(photoId) {
    this.state.photos = this.state.photos.filter((p) => p.id !== photoId);
    this.persist();
  },

  claimBadge(badgeId) {
    const prev = new Set(this.evaluated.badges.filter((b) => b.readyToClaim).map((b) => b.id));
    if (!this.state.claimedBadges.includes(badgeId)) {
      this.state.claimedBadges.push(badgeId);
      this.persist().then(() => this.notifyNewReady(prev));
    }
  },

  updateProfile(patch) {
    Object.assign(this.state.profile, patch);
    this.persist();
  },

  withParentGate(onSuccess) {
    const modal = document.getElementById('parent-gate-modal');
    const a = 2 + Math.floor(Math.random() * 5);
    const b = 3 + Math.floor(Math.random() * 5);
    const right = a + b;
    const choices = [right, right + 2, Math.max(1, right - 1)].sort(() => Math.random() - 0.5);

    document.getElementById('pg-icon').innerHTML = iconSvg('shield', { size: 28 });
    document.getElementById('pg-close').innerHTML = iconSvg('close', { size: 18 });
    document.getElementById('pg-question').textContent = `Вход для родителей: сколько будет ${a} + ${b}?`;
    const box = document.getElementById('pg-answers');
    box.innerHTML = choices
      .map((c) => `<button class="btn-soft" type="button" data-ans="${c}">${c}</button>`)
      .join('');
    const pgCard = modal.querySelector('.sheet-card');
    if (pgCard) pgCard.style.transform = '';
    modal.classList.remove('hidden');

    const close = () => {
      modal.classList.add('hidden');
      document.removeEventListener('keydown', onKey);
      modal.onclick = null;
    };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    modal.onclick = (e) => { if (e.target === modal) close(); };
    document.getElementById('pg-close').onclick = close;
    app.enableSwipeDismiss(pgCard, close);
    box.querySelectorAll('[data-ans]').forEach((btn) => {
      btn.onclick = () => {
        if (Number(btn.dataset.ans) === right) {
          close();
          onSuccess();
        } else {
          showToast('Неверно', 'Попросите взрослого помочь.', 'shield');
          close();
        }
      };
    });
  },
};

function renderTabBar() {
  const bar = document.getElementById('ios-tabbar');
  bar.innerHTML = NAV_ITEMS.map(
    (item) => `
    <button class="tb-btn ${app.activeTab === item.id ? 'active' : ''}" type="button" data-nav="${item.id}">
      <span class="tb-icon-wrap">${iconSvg(item.icon, { size: 21, strokeWidth: 2.1 })}</span>
      <span>${item.label}</span>
      ${item.id === 'album' ? `<span class="tb-dot hidden" id="tb-ready-dot"></span>` : ''}
    </button>`
  ).join('');
  bar.querySelectorAll('.tb-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.nav));
  });
}

function switchTab(tabId) {
  stopSpeaking();
  if (typeof app.cleanupCurrent === 'function') {
    app.cleanupCurrent();
    app.cleanupCurrent = null;
  }
  app.activeTab = tabId;
  const frame = document.getElementById('device-frame');
  if (frame) frame.dataset.tab = tabId;
  document.querySelectorAll('.tb-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.nav === tabId);
  });
  const root = document.getElementById('tab-root');
  root.scrollTop = 0;
  root.classList.remove('tab-enter');
  void root.offsetWidth;
  root.classList.add('tab-enter');

  if (tabId === 'camera') app.cleanupCurrent = mountCameraTab(root, app);
  else if (tabId === 'tools') app.cleanupCurrent = mountToolsTab(root, app);
  else if (tabId === 'missions') app.cleanupCurrent = mountMissionsTab(root, app);
  else if (tabId === 'media') app.cleanupCurrent = mountMediaTab(root, app);
  else if (tabId === 'album') app.cleanupCurrent = mountAlbumTab(root, app);
}

function openParentSettings() {
  const modal = document.getElementById('parent-settings-modal');
  document.getElementById('ps-close').innerHTML = iconSvg('close', { size: 18 });
  const nameIn = document.getElementById('ps-name');
  const provIn = document.getElementById('ps-ai-provider');
  const keyIn = document.getElementById('ps-ai-key');
  const modIn = document.getElementById('ps-ai-model');

  nameIn.value = app.state.profile.childName || '';
  provIn.value = app.state.aiSettings.provider || 'gemini';
  keyIn.value = app.state.aiSettings.apiKey || '';
  modIn.value = app.state.aiSettings.model || '';
  const psCard = modal.querySelector('.sheet-card');
  if (psCard) psCard.style.transform = '';
  modal.classList.remove('hidden');

  const close = () => {
    modal.classList.add('hidden');
    document.removeEventListener('keydown', onKey);
    modal.onclick = null;
  };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  modal.onclick = (e) => { if (e.target === modal) close(); };

  document.getElementById('ps-close').onclick = close;
  app.enableSwipeDismiss(psCard, close);
  document.getElementById('ps-save').onclick = async () => {
    app.state.profile.childName = nameIn.value.trim().slice(0, 40);
    app.state.aiSettings = {
      provider: provIn.value,
      apiKey: keyIn.value.trim(),
      model: modIn.value.trim(),
    };
    await app.persist();
    close();
    showToast('Сохранено', app.state.aiSettings.apiKey ? 'Бесплатный ИИ подключён.' : 'Работает офлайн-режим.', 'check');
    switchTab(app.activeTab);
  };
  document.getElementById('ps-reset').onclick = async () => {
    if (!confirm('Точно очистить все фото, опыты и нашивки на этом устройстве?')) return;
    app.state = await resetAppState();
    app.evaluated = evaluateBadges(app.state);
    resetCameraState();
    app.refreshHeader();
    close();
    switchTab('camera');
    showToast('Готово', 'Все данные очищены.', 'refresh');
  };
}

async function init() {
  app.state = await loadAppState();
  setMuted(app.state.muted);
  app.evaluated = evaluateBadges(app.state);
  renderTabBar();
  app.refreshHeader();

  document.getElementById('btn-mute').addEventListener('click', () => {
    const next = !getMuted();
    setMuted(next);
    app.state.muted = next;
    app.persist();
  });

  document.getElementById('btn-parent').addEventListener('click', () => {
    app.withParentGate(openParentSettings);
  });

  document.getElementById('btn-expand')?.addEventListener('click', () => {
    document.getElementById('device-frame').classList.toggle('expanded');
  });

  const avatarBtn = document.getElementById('hdr-avatar');
  avatarBtn?.addEventListener('click', () => {
    const line = MASCOT_LINES[mascotIdx % MASCOT_LINES.length];
    mascotIdx++;
    avatarBtn.classList.remove('bounce');
    void avatarBtn.offsetWidth;
    avatarBtn.classList.add('bounce');
    const r = avatarBtn.getBoundingClientRect();
    burstParticles(r.left + r.width / 2, r.top + r.height / 2, 14);
    try { navigator.vibrate?.(15); } catch {}
    showToast('Совет исследователя', line.text, 'sparkles');
    speak(line.text, { clipId: line.id, triggerEl: avatarBtn });
  });

  if ('serviceWorker' in navigator) {
    const hadController = Boolean(navigator.serviceWorker.controller);
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (hadController && !reloaded) {
        reloaded = true;
        window.location.reload();
      }
    });
    navigator.serviceWorker.register('./sw.js').then((reg) => reg.update().catch(() => {})).catch(() => {});
  }

  maybeShowIosInstallBanner();
  switchTab('camera');
}

function maybeShowIosInstallBanner() {
  try {
    if (localStorage.getItem('explorer_ios_banner_dismissed') === '1') return;
    const ua = navigator.userAgent || '';
    const isIos = /iPhone|iPad|iPod/i.test(ua) && !/CriOS|FxiOS|OPiOS|EdgiOS/i.test(ua);
    const isStandalone = window.navigator.standalone === true || window.matchMedia?.('(display-mode: standalone)').matches;
    if (!isIos || isStandalone) return;
    const banner = document.createElement('div');
    banner.className = 'ios-install-banner';
    banner.innerHTML = `
      <div class="ios-install-text">
        <strong>Поставь на экран «Домой»</strong>
        <span>Нажми «Поделиться» ${iconSvg('share', { size: 13 })} → «На экран «Домой»»</span>
      </div>
      <button class="ios-install-close" type="button" aria-label="Скрыть">${iconSvg('close', { size: 15 })}</button>
    `;
    banner.querySelector('.ios-install-close').addEventListener('click', () => {
      try { localStorage.setItem('explorer_ios_banner_dismissed', '1'); } catch {}
      banner.remove();
    });
    const tabbar = document.getElementById('ios-tabbar');
    document.getElementById('device-frame').insertBefore(banner, tabbar);
  } catch {
    // игнорируем
  }
}

init();
