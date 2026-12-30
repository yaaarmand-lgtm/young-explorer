/**
 * Вкладка 3: «Опыты и Миссии» (Hero-карточка с 3D-диорамой стола и чистые SVG-иконки).
 */

import { EXPERIMENTS, EXPERIMENT_CATEGORIES } from './data.js';
import { speak, stopSpeaking, playSparkle, playShutter, playTick } from './sound.js';
import { iconSvg, EXPERIMENT_ICONS } from './icons.js';

function compressImageFile(file, maxDim = 960, quality = 0.82) {
  return new Promise((resolve) => {
    const r = new FileReader();
    r.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
        const w = Math.max(1, Math.round(img.naturalWidth * scale));
        const h = Math.max(1, Math.round(img.naturalHeight * scale));
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        resolve(c.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => resolve(null);
      img.src = r.result;
    };
    r.onerror = () => resolve(null);
    r.readAsDataURL(file);
  });
}

export function mountMissionsTab(container, app) {
  let spinTimer = null;
  let alive = true;
  let category = 'all';
  let dailyIndex = new Date().getDate() % EXPERIMENTS.length;

  function openExperimentStory(exp) {
    clearTimeout(spinTimer);
    spinTimer = null;
    stopSpeaking();
    const th = document.getElementById('toast-host');
    if (th) th.innerHTML = '';
    let step = 0;
    let lastStep = -1;
    const checkedItems = new Set();
    let touchStartX = null;
    let touchStartY = null;
    const saved = app.state.completedExperiments[exp.id] || {};
    let photoId = saved.photoId || null;
    const ico = EXPERIMENT_ICONS[exp.id] || { icon: 'flask', bg: '#E3F3EE', color: '#134E42' };

    const modal = document.createElement('div');
    modal.className = 'sheet-backdrop';

    function close() {
      if (!modal.isConnected) return;
      app.leaveSheet(modal);
      stopSpeaking();
      document.removeEventListener('keydown', onKey);
      modal.remove();
      render();
    }
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    modal.addEventListener('click', (e) => { if (e.target === modal) close(); });

    function renderSheet() {
      if (step !== lastStep) stopSpeaking();
      lastStep = step;
      const done = Boolean(app.state.completedExperiments[exp.id]);
      const photoObj = photoId ? app.state.photos.find((p) => p.id === photoId) : null;

      let contentHtml = '';
      if (step === 0) {
        contentHtml = `
          <div class="story-badge">Шаг 1 из 4 · Собери предметы (${checkedItems.size}/${exp.items.length})</div>
          <div class="items-checklist">
            ${exp.items.map((it, idx) => {
              const checked = checkedItems.has(idx);
              return `<button class="item-pill ${checked ? 'checked' : ''}" type="button" data-toggle-item="${idx}" aria-pressed="${checked}">
                <span class="item-check">${iconSvg('check', { size: 15 })}</span>
                <strong>${it.name}</strong>
              </button>`;
            }).join('')}
          </div>
          <button class="btn-soft wide" type="button" id="st-voice">${iconSvg('volumeOn', { size: 18 })} Послушать задание</button>
        `;
      } else if (step === 1) {
        contentHtml = `
          <div class="story-badge">Шаг 2 из 4 · Сделай так</div>
          <ol class="steps-list">
            ${exp.steps.map((s) => `<li>${s}</li>`).join('')}
          </ol>
          <button class="btn-soft wide" type="button" id="st-voice">${iconSvg('volumeOn', { size: 18 })} Послушать шаги</button>
        `;
      } else if (step === 2) {
        contentHtml = `
          <div class="story-badge">Шаг 3 из 4 · Секрет учёного</div>
          <div class="secret-card">
            <div style="color:#134E42;display:flex;justify-content:center;margin-bottom:8px;">${iconSvg('sparkles', { size: 36 })}</div>
            <p>${exp.secret}</p>
          </div>
          <button class="btn-soft wide" type="button" id="st-voice">${iconSvg('volumeOn', { size: 18 })} Послушать секрет</button>
        `;
      } else {
        contentHtml = `
          <div class="story-badge">Шаг 4 из 4 · Твой отчёт</div>
          <div class="report-zone">
            <button class="${done ? 'btn-main' : 'btn-gold'} wide" type="button" id="st-done-btn">
              ${iconSvg('check', { size: 18 })}
              <span>${done ? 'Опыт в копилке ✓' : 'Мы сделали опыт!'}</span>
            </button>

            <label class="btn-soft wide file-label">
              ${iconSvg('camera', { size: 18 })}
              <span>${photoObj ? 'Переснять фото' : 'Добавить фото в альбом'}</span>
              <input type="file" accept="image/*" capture="environment" id="st-photo-in" />
            </label>
            ${photoObj ? `<img class="report-thumb" src="${photoObj.dataUrl}" alt="Фото опыта" />` : ''}
          </div>
        `;
      }

      modal.innerHTML = `
        <div class="sheet-card">
          <button class="sheet-close" type="button" id="st-close" aria-label="Закрыть">${iconSvg('close', { size: 18 })}</button>
          <div class="sheet-head">
            <div class="icon-tile" style="background:${ico.bg};color:${ico.color};">${iconSvg(ico.icon, { size: 22 })}</div>
            <div>
              <h2>${exp.title}</h2>
              <small>${exp.duration}</small>
            </div>
          </div>
          <div class="story-dots">
            ${[0, 1, 2, 3].map((i) => `<span class="story-dot ${i === step ? 'active' : i < step ? 'passed' : ''}"></span>`).join('')}
          </div>
          <div class="story-body">${contentHtml}</div>
          <div class="story-nav">
            <button class="btn-soft" type="button" id="st-prev" ${step === 0 ? 'disabled' : ''}>${iconSvg('chevronLeft', { size: 18 })} Назад</button>
            <button class="btn-main" type="button" id="st-next">${step === 3 ? (done ? 'Готово' : 'Закрыть') : `Дальше ${iconSvg('chevronRight', { size: 18 })}`}</button>
          </div>
        </div>
      `;

      modal.querySelector('#st-close').addEventListener('click', close);
      modal.querySelectorAll('[data-toggle-item]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.toggleItem);
          if (checkedItems.has(idx)) {
            checkedItems.delete(idx);
            playTick();
          } else {
            checkedItems.add(idx);
            if (checkedItems.size === exp.items.length) playSparkle();
            else playTick();
          }
          btn.classList.toggle('checked', checkedItems.has(idx));
          btn.setAttribute('aria-pressed', String(checkedItems.has(idx)));
          modal.querySelector('.story-badge').textContent =
            'Шаг 1 из 4 · Собери предметы (' + checkedItems.size + '/' + exp.items.length + ')';
        });
      });
      const card = modal.querySelector('.sheet-card');
      app.enableSwipeDismiss?.(card, close);
      card.addEventListener('touchstart', (e) => {
        if (e.touches.length !== 1) return;
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
      }, { passive: true });
      card.addEventListener('touchend', (e) => {
        if (touchStartX === null || !e.changedTouches.length) return;
        const dx = e.changedTouches[0].clientX - touchStartX;
        const dy = e.changedTouches[0].clientY - touchStartY;
        touchStartX = null;
        touchStartY = null;
        if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) {
          if (dx < 0 && step < 3) { step++; playTick(); renderSheet(); }
          else if (dx > 0 && step > 0) { step--; playTick(); renderSheet(); }
        }
      }, { passive: true });
      modal.querySelector('#st-prev')?.addEventListener('click', () => { if (step > 0) { step--; renderSheet(); } });
      modal.querySelector('#st-next').addEventListener('click', () => { if (step < 3) { step++; renderSheet(); } else close(); });
      modal.querySelector('#st-voice')?.addEventListener('click', (e) => {
        const suffix = step === 0 ? 'prompt' : step === 1 ? 'steps' : 'secret';
        speak(step === 0 ? exp.voicePrompt : step === 1 ? exp.steps.join(' ') : exp.secret, {
          clipId: `exp_${exp.id}_${suffix}`,
          triggerEl: e.currentTarget,
        });
      });
      modal.querySelector('#st-photo-in')?.addEventListener('change', async (e) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;
        const dataUrl = await compressImageFile(file);
        if (!modal.isConnected || !alive || step !== 3) return;
        if (!dataUrl) {
          const label = modal.querySelector('.file-label span');
          if (label) label.textContent = 'Не удалось прочитать фото. Выбери другое.';
          return;
        }
        const newId = 'exp_' + exp.id + '_' + Date.now();
        app.addPhoto({ id: newId, dataUrl, mode: 'experiment', title: exp.title, palette: [], aiNote: exp.secret, aiSource: 'local', aiClipId: `exp_${exp.id}_secret`, createdAt: new Date().toISOString() });
        photoId = newId;
        app.completeExperiment(exp.id, { photoId });
        playShutter();
        renderSheet();
      });
      modal.querySelector('#st-done-btn')?.addEventListener('click', () => {
        app.completeExperiment(exp.id, { photoId });
        playSparkle();
        app.burstParticles(window.innerWidth / 2, window.innerHeight * 0.45, 28);
        app.showToast('Опыт выполнен!', `«${exp.title}» засчитан.`, 'check');
        const doneClip = `exp_done_${(Object.keys(app.state.completedExperiments || {}).length % 3) + 1}`;
        speak(`Молодец! Опыт ${exp.title} выполнен!`, { clipId: doneClip });
        renderSheet();
      });
    }

    document.body.appendChild(modal);
    renderSheet();
  }

  function render() {
    const daily = EXPERIMENTS[dailyIndex];
    const doneMap = app.state.completedExperiments || {};
    const doneCount = Object.keys(doneMap).length;
    const pct = Math.min(100, Math.round((doneCount / EXPERIMENTS.length) * 100));
    const list = category === 'all' ? EXPERIMENTS : EXPERIMENTS.filter((e) => e.category === category);

    container.innerHTML = `
      <div class="daily-hero">
        <img class="daily-hero-bg" src="./art/story-lab-hero.png" alt="Стол юного исследователя" />
        <div class="daily-hero-scrim"></div>
        <div class="daily-hero-content">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span class="daily-eyebrow">${iconSvg('sparkles', { size: 13 })} Миссия дня</span>
            <button class="cam-glass-btn" type="button" id="daily-next" title="Другая миссия">${iconSvg('refresh', { size: 15 })}</button>
          </div>
          <h2>${daily.title}</h2>
          <p>${daily.duration} · ${daily.items.length} простых предмета</p>
          <div class="photo-actions-row" style="margin-top:4px;">
            <button class="btn-gold" type="button" id="daily-open">${iconSvg('play', { size: 16 })} Начать миссию</button>
            <button class="cam-glass-btn" style="width:48px;height:48px;" type="button" id="daily-say" aria-label="Послушать">${iconSvg('volumeOn', { size: 19 })}</button>
          </div>
        </div>
      </div>

      <div class="progress-summary">
        <div class="progress-summary-head">
          <span>Выполнено опытов</span>
          <strong>${doneCount} из ${EXPERIMENTS.length}</strong>
        </div>
        <div class="progress-track"><div class="progress-fill" style="width:${pct}%;"></div></div>
      </div>

      <div class="filter-row">
        ${EXPERIMENT_CATEGORIES.map(
          (c) => `<button class="pill-btn ${category === c.id ? 'active' : ''}" type="button" data-ecat="${c.id}">${c.label}</button>`
        ).join('')}
      </div>

      <div class="exp-grid">
        ${list
          .map((e) => {
            const done = Boolean(doneMap[e.id]);
            const ico = EXPERIMENT_ICONS[e.id] || { icon: 'flask', bg: '#E3F3EE', color: '#134E42' };
            return `
              <button class="exp-card ${done ? 'done' : ''}" type="button" data-open-exp="${e.id}">
                <div class="icon-tile" style="background:${ico.bg};color:${ico.color};">${iconSvg(done ? 'check' : ico.icon, { size: 22 })}</div>
                <div class="exp-text">
                  <strong>${e.title}</strong>
                  <small>${e.duration}${done ? ' · Выполнено' : ''}</small>
                </div>
                <span style="color:#9AA6A2;">${iconSvg('chevronRight', { size: 20 })}</span>
              </button>`;
          })
          .join('')}
      </div>
    `;

    container.querySelector('#daily-next').addEventListener('click', (e) => {
      if (spinTimer) return;
      stopSpeaking();
      const btn = e.currentTarget;
      btn.disabled = true;
      let ticks = 0;
      const spin = () => {
        if (!alive) return;
        dailyIndex = (dailyIndex + 1 + Math.floor(Math.random() * 2)) % EXPERIMENTS.length;
        ticks++;
        playTick();
        if (ticks < 3) {
          render();
          spinTimer = setTimeout(spin, 90);
        } else {
          render();
          spinTimer = null;
          const finalDaily = EXPERIMENTS[dailyIndex];
          playSparkle();
          const hero = container.querySelector('#daily-next');
          if (hero) {
            const r = hero.getBoundingClientRect();
            app.burstParticles(r.left + r.width / 2, r.top + r.height / 2, 16);
          }
          speak(finalDaily.voicePrompt, { clipId: `exp_${finalDaily.id}_prompt` });
        }
      };
      spin();
    });
    container.querySelector('#daily-open').addEventListener('click', () => openExperimentStory(daily));
    container.querySelector('#daily-say').addEventListener('click', (e) => speak(daily.voicePrompt, { clipId: `exp_${daily.id}_prompt`, triggerEl: e.currentTarget }));

    container.querySelectorAll('[data-ecat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        category = btn.dataset.ecat;
        render();
        container.querySelector('[data-ecat="' + category + '"]')?.focus({ preventScroll:true });
      });
    });
    container.querySelectorAll('[data-open-exp]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const exp = EXPERIMENTS.find((e) => e.id === btn.dataset.openExp);
        if (exp) openExperimentStory(exp);
      });
    });
  }

  render();
  return () => {
    alive = false;
    clearTimeout(spinTimer);
  };
}
