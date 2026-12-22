/**
 * Вкладка 5: «Нашивки, Альбом и Диплом» с 3D-маскотом и Apple Fitness-медалями.
 */

import { DIPLOMA_THEMES, DIPLOMA_SEALS } from './data.js';
import { renderBadgeSvg } from './seals.js';
import { renderClubDiploma, shareOrDownloadCanvas } from './diploma.js';
import { playStamp, playSparkle, speak } from './sound.js';
import { iconSvg } from './icons.js';

export function mountAlbumTab(container, app) {
  let subTab = 'badges';

  function openStampModal(badge) {
    const modal = document.createElement('div');
    modal.className = 'sheet-backdrop';
    let holdTimer = null;
    let holding = false;

    modal.innerHTML = `
      <div class="sheet-card stamp-sheet">
        <button class="sheet-close" type="button" id="bs-close" aria-label="Закрыть">${iconSvg('close', { size: 18 })}</button>
        <div class="stamp-status">${badge.claimed ? 'В коллекции' : badge.readyToClaim ? 'Готова · удержи палец' : `Прогресс: ${badge.progress} из ${badge.total}`}</div>
        <div class="stamp-target ${badge.claimed ? 'done' : badge.readyToClaim ? 'ready' : 'locked'}" id="stamp-pad" role="button" tabindex="0">
          ${renderBadgeSvg(badge.icon, badge.claimed || badge.readyToClaim ? badge.color : '#8D9693', badge.claimed || badge.readyToClaim ? badge.accent : '#E4E8E6')}
          <div class="stamp-ring"></div>
        </div>
        <h2 class="sheet-title">${badge.title}</h2>
        <p class="sheet-desc">${badge.hint}</p>
        ${badge.readyToClaim ? '<p class="stamp-tip">Прижми и удержи палец 1 секунду…</p>' : ''}
      </div>
    `;
    document.body.appendChild(modal);
    const pad = modal.querySelector('#stamp-pad');
    const close = () => { if (holdTimer) clearTimeout(holdTimer); modal.remove(); };
    modal.querySelector('#bs-close').addEventListener('click', close);

    if (badge.readyToClaim) {
      const startHold = () => {
        if (holding) return;
        holding = true;
        pad.classList.add('pressing');
        holdTimer = setTimeout(() => {
          pad.classList.remove('pressing');
          playStamp();
          const r = pad.getBoundingClientRect();
          app.burstParticles(r.left + r.width / 2, r.top + r.height / 2, 42);
          app.claimBadge(badge.id);
          speak(`Ура! Ты получил нашивку ${badge.title}!`);
          setTimeout(() => { close(); render(); }, 650);
        }, 900);
      };
      const endHold = () => {
        holding = false;
        pad.classList.remove('pressing');
        if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
      };
      pad.addEventListener('pointerdown', startHold);
      pad.addEventListener('pointerup', endHold);
      pad.addEventListener('pointerleave', endHold);
      pad.addEventListener('pointercancel', endHold);
    } else if (badge.claimed) {
      pad.addEventListener('click', () => {
        playSparkle();
        const r = pad.getBoundingClientRect();
        app.burstParticles(r.left + r.width / 2, r.top + r.height / 2, 26);
        speak(badge.title);
      });
    }
  }

  function render() {
    const evaluated = app.evaluated;
    container.innerHTML = `
      <div class="tool-tabs">
        <button class="pill-btn ${subTab === 'badges' ? 'active' : ''}" type="button" data-sub="badges">${iconSvg('award', { size: 15 })} Нашивки (${evaluated.stats.claimedCount})</button>
        <button class="pill-btn ${subTab === 'photos' ? 'active' : ''}" type="button" data-sub="photos">${iconSvg('image', { size: 15 })} Альбом (${app.state.photos.length})</button>
        <button class="pill-btn ${subTab === 'diploma' ? 'active' : ''}" type="button" data-sub="diploma">${iconSvg('bookmark', { size: 15 })} Диплом</button>
      </div>
      <div id="album-body"></div>
    `;
    container.querySelectorAll('[data-sub]').forEach((btn) => {
      btn.addEventListener('click', () => { subTab = btn.dataset.sub; render(); });
    });

    const body = container.querySelector('#album-body');
    if (subTab === 'badges') {
      body.innerHTML = `
        <div class="rank-hero">
          <div class="rank-hero-avatar"><img src="./art/mascot-fox.png" alt="Лисёнок" /></div>
          <div>
            <h3>${evaluated.rank.title}</h3>
            <small>${evaluated.rank.nextTitle ? `До «${evaluated.rank.nextTitle}» ещё ${evaluated.rank.remaining}` : 'Высшее звание клуба!'}</small>
          </div>
        </div>
        <div class="badges-grid">
          ${evaluated.badges
            .map(
              (b) => `
            <button class="badge-tile ${b.claimed ? 'claimed' : b.readyToClaim ? 'ready' : 'locked'}" type="button" data-badge="${b.id}">
              ${b.readyToClaim ? '<span class="badge-pulse">ЖМИ</span>' : ''}
              <div class="badge-svg">${renderBadgeSvg(b.icon, b.claimed || b.readyToClaim ? b.color : '#8D9693', b.claimed || b.readyToClaim ? b.accent : '#E4E8E6')}</div>
              <strong>${b.title}</strong>
              <small>${b.claimed ? 'Открыта' : b.readyToClaim ? 'Удержи' : `${b.progress}/${b.total}`}</small>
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
                <img src="${p.dataUrl}" alt="${p.title}" />
                <div class="photo-card-body">
                  <strong>${p.title}</strong>
                  ${p.aiNote ? `<p>${p.aiNote}</p>` : ''}
                  <div class="photo-card-actions">
                    <div style="display:flex;gap:6px;align-items:center;">
                      ${p.aiNote ? `<button class="voice-fab" style="width:32px;height:32px;" type="button" data-say-p="${p.id}" title="Озвучить">${iconSvg('volumeOn', { size: 15 })}</button>` : ''}
                      <button class="voice-fab" style="width:32px;height:32px;" type="button" data-share-p="${p.id}" title="Поделиться или скачать">${iconSvg('share', { size: 14 })}</button>
                    </div>
                    <button class="pill-btn" type="button" data-del-p="${p.id}" title="Удалить">${iconSvg('trash', { size: 14 })}</button>
                  </div>
                </div>
              </article>`
              )
              .join('')}
          </div>
        `;
        body.querySelectorAll('[data-say-p]').forEach((b) => {
          b.addEventListener('click', () => {
            const p = app.state.photos.find((x) => x.id === b.dataset.sayP);
            if (p?.aiNote) speak(p.aiNote);
          });
        });
        body.querySelectorAll('[data-share-p]').forEach((b) => {
          b.addEventListener('click', async () => {
            const p = app.state.photos.find((x) => x.id === b.dataset.shareP);
            if (!p?.dataUrl) return;
            try {
              const resp = await fetch(p.dataUrl);
              const blob = await resp.blob();
              const ext = blob.type.includes('png') ? 'png' : 'jpg';
              const safeTitle = (p.title || 'Находка').replace(/[^\p{L}\p{N}_ -]+/gu, '').trim() || 'Находка';
              const fileName = `${safeTitle}.${ext}`;
              if (navigator.canShare && typeof File !== 'undefined') {
                const file = new File([blob], fileName, { type: blob.type || 'image/jpeg' });
                if (navigator.canShare({ files: [file] })) {
                  await navigator.share({ title: p.title, files: [file] });
                  return;
                }
              }
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url; a.download = fileName;
              document.body.appendChild(a); a.click(); a.remove();
              setTimeout(() => URL.revokeObjectURL(url), 4000);
              playSparkle();
            } catch {
              // пользователь отменил шаринг
            }
          });
        });
        body.querySelectorAll('[data-del-p]').forEach((b) => {
          b.addEventListener('click', () => { app.deletePhoto(b.dataset.delP); render(); });
        });
      }
    } else {
      body.innerHTML = `
        <div class="rank-hero">
          <div class="rank-hero-avatar"><img src="./art/mascot-fox.png" alt="Лисёнок" /></div>
          <div>
            <small>Удостоверение исследователя</small>
            <h3>${app.state.profile.childName || 'Юный исследователь'}</h3>
            <small>${evaluated.rank.title} · Нашивок: ${evaluated.stats.claimedCount}/${evaluated.stats.totalBadges}</small>
          </div>
        </div>
        <div class="diploma-box">
          <canvas id="club-dip-canvas" width="2970" height="2100"></canvas>
        </div>
        <div class="dip-form">
          <input id="dip-name-in" type="text" maxlength="40" value="${app.state.profile.childName || ''}" placeholder="Имя (можно оставить пустым для подписи от руки)" />
          <div class="filter-row">
            ${DIPLOMA_THEMES.map((t) => `<button class="pill-btn ${app.state.profile.diplomaTheme === t.id ? 'active' : ''}" type="button" data-dtheme="${t.id}">${t.title}</button>`).join('')}
          </div>
          <div class="filter-row">
            ${DIPLOMA_SEALS.map((s) => `<button class="pill-btn ${app.state.profile.diplomaSeal === s.id ? 'active' : ''}" type="button" data-dseal="${s.id}">${s.title}</button>`).join('')}
          </div>
          <button class="btn-gold wide" type="button" id="dip-share-btn">${iconSvg('share', { size: 18 })} Поделиться / Скачать А4 (PNG)</button>
        </div>
      `;
      const canvas = body.querySelector('#club-dip-canvas');
      const draw = () => renderClubDiploma(canvas, { state: app.state, evaluated: app.evaluated });
      draw();

      body.querySelector('#dip-name-in').addEventListener('input', (e) => { app.updateProfile({ childName: e.target.value }); draw(); });
      body.querySelectorAll('[data-dtheme]').forEach((b) => {
        b.addEventListener('click', () => { app.updateProfile({ diplomaTheme: b.dataset.dtheme }); render(); });
      });
      body.querySelectorAll('[data-dseal]').forEach((b) => {
        b.addEventListener('click', () => { app.updateProfile({ diplomaSeal: b.dataset.dseal }); render(); });
      });
      body.querySelector('#dip-share-btn').addEventListener('click', async () => {
        await draw();
        await shareOrDownloadCanvas(canvas, 'Диплом юного исследователя');
        playSparkle();
      });
    }
  }

  render();
}
