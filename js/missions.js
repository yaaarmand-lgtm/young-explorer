/**
 * Вкладка 3: «Опыты и Миссии» (Hero-карточка с 3D-диорамой стола и чистые SVG-иконки).
 */

import { EXPERIMENTS, EXPERIMENT_CATEGORIES } from './data.js';
import { speak, stopSpeaking, playSparkle, playShutter } from './sound.js';
import { iconSvg, EXPERIMENT_ICONS } from './icons.js';

function pickSupportedAudioMime() {
  if (typeof MediaRecorder === 'undefined') return '';
  for (const mime of ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg']) {
    if (MediaRecorder.isTypeSupported(mime)) return mime;
  }
  return '';
}

export function mountMissionsTab(container, app) {
  let category = 'all';
  let dailyIndex = new Date().getDate() % EXPERIMENTS.length;

  function openExperimentStory(exp) {
    let step = 0;
    let recorder = null;
    let recStream = null;
    let recChunks = [];
    let recording = false;
    let recTimer = null;
    let recError = '';
    const saved = app.state.completedExperiments[exp.id] || {};
    let audioId = saved.audioId || null;
    let photoId = saved.photoId || null;
    const ico = EXPERIMENT_ICONS[exp.id] || { icon: 'flask', bg: '#E3F3EE', color: '#134E42' };

    const modal = document.createElement('div');
    modal.className = 'sheet-backdrop';

    function close() {
      stopSpeaking();
      if (recTimer) clearTimeout(recTimer);
      if (recStream) recStream.getTracks().forEach((t) => t.stop());
      modal.remove();
      render();
    }

    function renderSheet() {
      const done = Boolean(app.state.completedExperiments[exp.id]);
      const audioUrl = audioId ? app.state.audioNotes[audioId] : null;
      const photoObj = photoId ? app.state.photos.find((p) => p.id === photoId) : null;

      let contentHtml = '';
      if (step === 0) {
        contentHtml = `
          <div class="story-badge">Шаг 1 из 4 · Что понадобится</div>
          <div class="items-checklist">
            ${exp.items.map((it) => `<div class="item-pill">${iconSvg('check', { size: 17 })}<strong>${it.name}</strong></div>`).join('')}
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
            <label class="btn-soft wide file-label">
              ${iconSvg('camera', { size: 18 })}
              <span>${photoObj ? 'Переснять фото' : 'Сфотать результат'}</span>
              <input type="file" accept="image/*" capture="environment" id="st-photo-in" />
            </label>
            ${photoObj ? `<img class="report-thumb" src="${photoObj.dataUrl}" alt="Фото опыта" />` : ''}

            <button class="btn-rec wide ${recording ? 'recording' : ''}" type="button" id="st-rec-btn">
              ${iconSvg(recording ? 'stop' : 'mic', { size: 18 })}
              <span>${recording ? 'Стоп запись' : 'Записать голосовой рапорт'}</span>
            </button>
            ${recError ? `<p class="rec-hint">${recError}</p>` : ''}
            ${audioUrl ? `<audio controls src="${audioUrl}" class="report-audio"></audio>` : ''}

            <button class="${done ? 'btn-main' : 'btn-gold'} wide" type="button" id="st-done-btn">
              ${iconSvg('check', { size: 18 })}
              <span>${done ? 'Опыт в копилке ✓' : 'Мы сделали опыт!'}</span>
            </button>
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
      modal.querySelector('#st-prev')?.addEventListener('click', () => { if (step > 0) { step--; renderSheet(); } });
      modal.querySelector('#st-next').addEventListener('click', () => { if (step < 3) { step++; renderSheet(); } else close(); });
      modal.querySelector('#st-voice')?.addEventListener('click', () => {
        speak(step === 0 ? exp.voicePrompt : step === 1 ? exp.steps.join(' ') : exp.secret);
      });
      modal.querySelector('#st-photo-in')?.addEventListener('change', (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const r = new FileReader();
        r.onload = () => {
          const newId = 'exp_' + exp.id + '_' + Date.now();
          app.addPhoto({ id: newId, dataUrl: r.result, mode: 'experiment', title: exp.title, palette: [], aiNote: exp.secret, aiSource: 'local', createdAt: new Date().toISOString() });
          photoId = newId;
          app.completeExperiment(exp.id, { photoId, audioId });
          playShutter();
          renderSheet();
        };
        r.readAsDataURL(file);
      });
      modal.querySelector('#st-rec-btn')?.addEventListener('click', async () => {
        if (recording && recorder) { recorder.stop(); return; }
        recError = '';
        if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
          recError = 'Запись голоса работает на телефоне по HTTPS.';
          app.showToast('Недоступно', recError, 'mic');
          renderSheet();
          return;
        }
        try {
          recStream = await navigator.mediaDevices.getUserMedia({ audio: true });
          const mime = pickSupportedAudioMime();
          recorder = mime ? new MediaRecorder(recStream, { mimeType: mime }) : new MediaRecorder(recStream);
          recChunks = [];
          recorder.ondataavailable = (ev) => { if (ev.data.size > 0) recChunks.push(ev.data); };
          recorder.onstop = () => {
            recording = false;
            if (recTimer) clearTimeout(recTimer);
            recStream.getTracks().forEach((t) => t.stop());
            const totalSize = recChunks.reduce((sum, c) => sum + c.size, 0);
            if (!recChunks.length || totalSize < 200) {
              recError = 'Микрофон не записал звук — попробуй ещё раз.';
              app.showToast('Пустая запись', recError, 'mic');
              renderSheet();
              return;
            }
            const reader = new FileReader();
            reader.onload = () => {
              audioId = 'aud_' + Date.now();
              app.addAudioNote(audioId, reader.result);
              app.completeExperiment(exp.id, { photoId, audioId });
              playSparkle();
              renderSheet();
            };
            reader.readAsDataURL(new Blob(recChunks, { type: mime || 'audio/mp4' }));
          };
          recorder.start();
          recording = true;
          recTimer = setTimeout(() => { if (recording && recorder) recorder.stop(); }, 20000);
          renderSheet();
        } catch {
          recError = 'Нет доступа к микрофону. Разреши его в настройках браузера.';
          app.showToast('Нет доступа', 'Разрешите микрофон в браузере.', 'mic');
          renderSheet();
        }
      });
      modal.querySelector('#st-done-btn')?.addEventListener('click', () => {
        app.completeExperiment(exp.id, { photoId, audioId });
        playSparkle();
        app.burstParticles(window.innerWidth / 2, window.innerHeight * 0.45, 28);
        app.showToast('Опыт выполнен!', `«${exp.title}» засчитан.`, 'check');
        speak(`Молодец! Опыт ${exp.title} выполнен!`);
        renderSheet();
      });
    }

    document.body.appendChild(modal);
    renderSheet();
  }

  function render() {
    const daily = EXPERIMENTS[dailyIndex];
    const doneMap = app.state.completedExperiments || {};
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

    container.querySelector('#daily-next').addEventListener('click', () => {
      dailyIndex = (dailyIndex + 1) % EXPERIMENTS.length;
      render();
    });
    container.querySelector('#daily-open').addEventListener('click', () => openExperimentStory(daily));
    container.querySelector('#daily-say').addEventListener('click', () => speak(daily.voicePrompt));

    container.querySelectorAll('[data-ecat]').forEach((btn) => {
      btn.addEventListener('click', () => { category = btn.dataset.ecat; render(); });
    });
    container.querySelectorAll('[data-open-exp]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const exp = EXPERIMENTS.find((e) => e.id === btn.dataset.openExp);
        if (exp) openExperimentStory(exp);
      });
    });
  }

  render();
}
