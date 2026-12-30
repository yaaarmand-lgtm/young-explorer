/**
 * Вкладка 5: «Нашивки, Альбом и Диплом» с 3D-маскотом и Apple Fitness-медалями.
 */

import { DIPLOMA_THEMES, DIPLOMA_SEALS } from './data.js';
import { renderBadgeSvg } from './seals.js';
import { renderClubDiploma, saveCanvas } from './diploma.js';
import { playStamp, playSparkle, speak, stopSpeaking } from './sound.js';
import { iconSvg } from './icons.js';
import { escapeHtml } from './logic.js';

export function mountAlbumTab(container, app) {
  let subTab = 'badges';

  function openStampModal(badge) {
    const modal = document.createElement('div');
    modal.className = 'sheet-backdrop';
    let holdTimer = null;
    let holding = false;
    let afterStamp = null;

    modal.innerHTML = `
      <div class="sheet-card stamp-sheet">
        <button class="sheet-close" type="button" id="bs-close" aria-label="Закрыть">${iconSvg('close', { size: 18 })}</button>
        <div class="stamp-status">${badge.claimed ? 'В коллекции' : badge.readyToClaim ? 'Готова · удержи палец' : `Прогресс: ${badge.progress} из ${badge.total}`}</div>
        <div class="stamp-target ${badge.claimed ? 'done' : badge.readyToClaim ? 'ready' : 'locked'}" id="stamp-pad" role="button" tabindex="0" aria-label="${badge.readyToClaim ? `Прижми и удержи печать 1 секунду: ${badge.title}` : badge.title}">
          ${renderBadgeSvg(badge.icon, badge.claimed || badge.readyToClaim ? badge.color : '#8D9693', badge.claimed || badge.readyToClaim ? badge.accent : '#E4E8E6')}
          <span class="medal-sheen" aria-hidden="true"></span>
          <svg class="stamp-progress-svg" viewBox="0 0 200 200" aria-hidden="true">
            <circle class="stamp-progress-track" cx="100" cy="100" r="92" />
            <circle class="stamp-progress-arc" cx="100" cy="100" r="92" />
          </svg>
        </div>
        <h2 class="sheet-title">${badge.title}</h2>
        <p class="sheet-desc">${badge.hint}</p>
        ${badge.readyToClaim ? '<p class="stamp-tip">Прижми печать и удержи 1 секунду…</p>' : ''}
      </div>
    `;
    document.body.appendChild(modal);
    const pad = modal.querySelector('#stamp-pad');
    let cancelHold = null;
    const close = (automatic = false) => {
      if (!modal.isConnected) return;
      app.leaveSheet(modal);
      if (automatic !== true) stopSpeaking();
      if (cancelHold) window.removeEventListener('blur', cancelHold);
      if (holdTimer) clearTimeout(holdTimer);
      if (afterStamp) clearTimeout(afterStamp);
      document.removeEventListener('keydown', onKey);
      modal.remove();
      if (afterStamp && !app.closing) render();
    };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    modal.addEventListener('click', (e) => { if (e.target === modal) close(); });
    modal.querySelector('#bs-close').addEventListener('click', close);
    app.enableSwipeDismiss?.(modal.querySelector('.sheet-card'), close);

    // Интерактивный 3D-наклон и голографический блик медали (React Bits Tilt)
    pad.addEventListener('pointermove', (e) => {
      const r = pad.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      const rx = (0.5 - py) * 18;
      const ry = (px - 0.5) * 18;
      pad.style.setProperty('--mx', `${px * 100}%`);
      pad.style.setProperty('--my', `${py * 100}%`);
      pad.style.transform = `perspective(520px) rotateX(${rx.toFixed(1)}deg) rotateY(${ry.toFixed(1)}deg)${pad.classList.contains('pressing') ? ' scale(0.91)' : ''}`;
    });
    pad.addEventListener('pointerleave', () => {
      pad.style.transform = '';
    });

    if (badge.readyToClaim) {
      const triggerClaim = () => {
        if (afterStamp || !modal.isConnected || app.closing) return;
        pad.classList.remove('pressing');
        playStamp();
        try { navigator.vibrate?.([20, 30, 40]); } catch {}
        const r = pad.getBoundingClientRect();
        app.burstParticles(r.left + r.width / 2, r.top + r.height / 2, 42);
        app.claimBadge(badge.id);
        speak(`Ура! Ты получил нашивку ${badge.title}!`, { clipId: `badge_${badge.id}` });
        afterStamp = setTimeout(() => {
          if (!modal.isConnected || app.closing) return;
          close(true);
        }, 650);
      };
      const startHold = () => {
        if (holding) return;
        holding = true;
        pad.classList.add('pressing');
        holdTimer = setTimeout(triggerClaim, 900);
      };
      const endHold = () => {
        holding = false;
        pad.classList.remove('pressing');
        if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
      };
      cancelHold = endHold;
      window.addEventListener('blur', cancelHold);
      pad.addEventListener('pointerdown', e => { if (e.isPrimary && e.button === 0) startHold(); });
      pad.addEventListener('pointerup', endHold);
      pad.addEventListener('pointerleave', endHold);
      pad.addEventListener('pointercancel', endHold);
      pad.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          triggerClaim();
        }
      });
    } else if (badge.claimed) {
      pad.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!e.repeat) pad.click(); }
      });
      pad.addEventListener('click', () => {
        playSparkle();
        const r = pad.getBoundingClientRect();
        app.burstParticles(r.left + r.width / 2, r.top + r.height / 2, 26);
        speak(badge.title, { clipId: `badge_${badge.id}` });
      });
    }
  }

  async function savePhoto(photo) {
    if (!photo?.dataUrl) return;
    try {
      const image = new Image();
      image.src = photo.dataUrl;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      canvas.getContext('2d').drawImage(image, 0, 0);
      if (await saveCanvas(canvas, photo.title || 'Находка')) playSparkle();
    } catch {
      app.showToast('Снимок не сохранён', 'Попробуй ещё раз.', 'camera');
    }
  }

  function sayPhotoNote(p, triggerEl = null) {
    if (!p?.aiNote) return;
    const clipId = p.aiClipId || (p.aiSource === 'local' && p.mode ? (p.mode === 'time_machine' && p.epochId ? `obs_time_machine_${p.epochId}` : `obs_${p.mode}`) : null);
    speak(p.aiNote, { clipId, triggerEl });
  }

  function openPhotoLightbox(p) {
    const th = document.getElementById('toast-host');
    if (th) th.innerHTML = '';
    const modal = document.createElement('div');
    modal.className = 'sheet-backdrop';
    modal.innerHTML = `
      <div class="sheet-card photo-lightbox">
        <button class="sheet-close" type="button" id="lb-close" aria-label="Закрыть">${iconSvg('close', { size: 18 })}</button>
        <img class="lightbox-img" src="${p.dataUrl}" alt="${escapeHtml(p.title)}" />
        <h2 class="sheet-title">${escapeHtml(p.title)}</h2>
        ${p.aiNote ? `<p class="sheet-desc">${escapeHtml(p.aiNote)}</p>` : ''}
        <div class="photo-actions-row">
          ${p.aiNote ? `<button class="btn-soft" type="button" id="lb-say">${iconSvg('volumeOn', { size: 17 })} Послушать</button>` : ''}
          <button class="btn-main" type="button" id="lb-share">${iconSvg('download', { size: 17 })} Сохранить</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    const close = () => {
      if (!modal.isConnected) return;
      app.leaveSheet(modal);
      stopSpeaking();
      document.removeEventListener('keydown', onKey);
      modal.remove();
    };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    modal.querySelector('#lb-close').addEventListener('click', close);
    modal.addEventListener('click', (e) => { if (e.target === modal) close(); });
    app.enableSwipeDismiss?.(modal.querySelector('.sheet-card'), close);
    modal.querySelector('#lb-say')?.addEventListener('click', (e) => sayPhotoNote(p, e.currentTarget));
    modal.querySelector('#lb-share').addEventListener('click', () => savePhoto(p));
  }

  function render() {
    const evaluated = app.evaluated;
    container.innerHTML = `
      <div class="tool-tabs cols-3">
        <button class="pill-btn ${subTab === 'badges' ? 'active' : ''}" type="button" data-sub="badges">${iconSvg('award', { size: 14 })} Нашивки (${evaluated.stats.claimedCount})</button>
        <button class="pill-btn ${subTab === 'photos' ? 'active' : ''}" type="button" data-sub="photos">${iconSvg('image', { size: 14 })} Альбом (${app.state.photos.length})</button>
        <button class="pill-btn ${subTab === 'diploma' ? 'active' : ''}" type="button" data-sub="diploma">${iconSvg('bookmark', { size: 14 })} Диплом</button>
      </div>
      <div id="album-body"></div>
    `;
    container.querySelectorAll('[data-sub]').forEach((btn) => {
      btn.addEventListener('click', () => {
        stopSpeaking();
        subTab = btn.dataset.sub;
        render();
        container.querySelector('[data-sub="' + subTab + '"]')?.focus({preventScroll:true});
      });
    });

    const body = container.querySelector('#album-body');
    if (subTab === 'badges') {
      const rankPct = evaluated.rank.nextTitle
        ? Math.min(100, Math.round((evaluated.stats.claimedCount / (evaluated.stats.claimedCount + evaluated.rank.remaining)) * 100))
        : 100;
      body.innerHTML = `
        <div class="rank-hero">
          <div class="rank-hero-avatar"><img src="./art/mascot-fox.png" alt="Глобус и книга" /></div>
          <div class="rank-hero-meta">
            <h3>${evaluated.rank.title}</h3>
            <small>${evaluated.rank.nextTitle ? `До «${evaluated.rank.nextTitle}» ещё ${evaluated.rank.remaining}` : 'Высшее звание клуба!'}</small>
            <div class="progress-track on-dark"><div class="progress-fill gold" style="width:${rankPct}%;"></div></div>
          </div>
        </div>
        <div class="badges-grid">
          ${evaluated.badges
            .map(
              (b) => `
            <button class="badge-tile ${b.claimed ? 'claimed' : b.readyToClaim ? 'ready' : 'locked'}" type="button" data-badge="${b.id}">
              ${b.readyToClaim ? '<span class="badge-pulse">ГОТОВО</span>' : ''}
              <div class="badge-svg">${renderBadgeSvg(b.icon, b.claimed || b.readyToClaim ? b.color : '#8D9693', b.claimed || b.readyToClaim ? b.accent : '#E4E8E6')}</div>
              <strong>${b.title}</strong>
              <small>${b.claimed ? 'Открыта' : b.readyToClaim ? 'Открыть' : `${b.progress}/${b.total}`}</small>
            </button>`
            )
            .join('')}
        </div>
      `;
      body.querySelectorAll('[data-badge]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const b = evaluated.badges.find((x) => x.id === btn.dataset.badge);
          if (b) openStampModal(b);
        });
      });
    } else if (subTab === 'photos') {
      if (app.state.photos.length === 0) {
        body.innerHTML = `<div class="empty-box"><div style="display:flex;justify-content:center;margin-bottom:8px;color:#8D9693;">${iconSvg('image', { size: 42 })}</div><p style="margin:0;">Альбом пока пуст. Сними первый кадр в «Волшебной камере» или в опытах!</p></div>`;
      } else {
        body.innerHTML = `
          <div class="photos-grid">
            ${app.state.photos
              .slice()
              .reverse()
              .map(
                (p) => `
              <article class="photo-card">
                <img src="${p.dataUrl}" alt="${escapeHtml(p.title)}" class="photo-card-img" data-view-p="${p.id}" role="button" tabindex="0" aria-label="Открыть фото: ${escapeHtml(p.title)}" />
                <div class="photo-card-body">
                  <strong>${escapeHtml(p.title)}</strong>
                  ${p.aiNote ? `<p>${escapeHtml(p.aiNote)}</p>` : ''}
                  <div class="photo-card-actions">
                    <div style="display:flex;gap:6px;align-items:center;">
                      ${p.aiNote ? `<button class="voice-fab" type="button" data-say-p="${p.id}" aria-label="Озвучить" title="Озвучить">${iconSvg('volumeOn', { size: 16 })}</button>` : ''}
                      <button class="voice-fab" type="button" data-share-p="${p.id}" aria-label="Сохранить на устройстве" title="Сохранить на устройстве">${iconSvg('download', { size: 15 })}</button>
                    </div>
                    <button class="pill-btn" type="button" data-del-p="${p.id}" aria-label="Удалить снимок" title="Удалить">${iconSvg('trash', { size: 15 })}</button>
                  </div>
                </div>
              </article>`
              )
              .join('')}
          </div>
        `;
        body.querySelectorAll('[data-view-p]').forEach((img) => {
          img.addEventListener('keydown', e => {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); img.click(); }
          });
          img.addEventListener('click', () => {
            const p = app.state.photos.find((x) => x.id === img.dataset.viewP);
            if (p) openPhotoLightbox(p);
          });
        });
        body.querySelectorAll('[data-say-p]').forEach((b) => {
          b.addEventListener('click', (e) => {
            const p = app.state.photos.find((x) => x.id === b.dataset.sayP);
            if (p) sayPhotoNote(p, e.currentTarget);
          });
        });
        body.querySelectorAll('[data-share-p]').forEach((b) => {
          b.addEventListener('click', async () => {
            const p = app.state.photos.find((x) => x.id === b.dataset.shareP);
            await savePhoto(p);
          });
        });
        body.querySelectorAll('[data-del-p]').forEach((b) => {
          b.addEventListener('click', () => {
            if (!confirm('Удалить этот снимок из альбома?')) return;
            app.deletePhoto(b.dataset.delP);
            render();
          });
        });
      }
    } else {
      body.innerHTML = `
        <div class="rank-hero">
          <div class="rank-hero-avatar"><img src="./art/mascot-fox.png" alt="Глобус и книга" /></div>
          <div>
            <small>Удостоверение исследователя</small>
            <h3 id="dip-hero-name">${escapeHtml(app.state.profile.childName || 'Юный исследователь')}</h3>
            <small>${evaluated.rank.title} · Нашивок: ${evaluated.stats.claimedCount}/${evaluated.stats.totalBadges}</small>
          </div>
        </div>
        <div class="diploma-box">
          <canvas id="club-dip-canvas" width="2970" height="2100"></canvas>
        </div>
        <div class="dip-form">
          <input id="dip-name-in" type="text" maxlength="40" value="${escapeHtml(app.state.profile.childName || '')}" placeholder="Имя ребёнка (необязательно)" />
          <div class="tool-tabs cols-3">
            ${DIPLOMA_THEMES.map((t) => `<button class="pill-btn ${app.state.profile.diplomaTheme === t.id ? 'active' : ''}" type="button" data-dtheme="${t.id}">${t.shortTitle || t.title}</button>`).join('')}
          </div>
          <div class="tool-tabs cols-4">
            ${DIPLOMA_SEALS.map((s) => `<button class="pill-btn ${app.state.profile.diplomaSeal === s.id ? 'active' : ''}" type="button" data-dseal="${s.id}">${s.title}</button>`).join('')}
          </div>
          <button class="btn-gold wide" type="button" id="dip-share-btn">${iconSvg('download', { size: 18 })} Сохранить диплом А4 (PNG)</button>
        </div>
      `;
      const canvas = body.querySelector('#club-dip-canvas');
      const heroNameEl = body.querySelector('#dip-hero-name');
      const draw = () => renderClubDiploma(canvas, { state: app.state, evaluated: app.evaluated });
      draw();

      body.querySelector('#dip-name-in').addEventListener('input', (e) => {
        app.updateProfile({ childName: e.target.value });
        if (heroNameEl) heroNameEl.textContent = e.target.value.trim() || 'Юный исследователь';
        draw();
      });
      body.querySelectorAll('[data-dtheme]').forEach((b) => {
        b.addEventListener('click', () => {
          app.updateProfile({ diplomaTheme: b.dataset.dtheme });
          body.querySelectorAll('[data-dtheme]').forEach((x) => x.classList.toggle('active', x === b));
          draw();
        });
      });
      body.querySelectorAll('[data-dseal]').forEach((b) => {
        b.addEventListener('click', () => {
          app.updateProfile({ diplomaSeal: b.dataset.dseal });
          body.querySelectorAll('[data-dseal]').forEach((x) => x.classList.toggle('active', x === b));
          draw();
        });
      });
      body.querySelector('#dip-share-btn').addEventListener('click', async () => {
        try {
          if (!await draw() || !canvas.isConnected || app.closing) return;
          if (await saveCanvas(canvas, 'Диплом юного исследователя') && !app.closing) playSparkle();
        } catch {
          app.showToast('Диплом не сохранён', 'Попробуй ещё раз.', 'bookmark');
        }
      });
    }
  }

  render();
}
