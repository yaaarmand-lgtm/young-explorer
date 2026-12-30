/**
 * Вкладка 2: «Карманные приборы».
 * Сейсмограф, Компас полюсов и Песочные часы.
 */

import { playSeismoThud, playBell, playTick, speak, stopSpeaking, stopEffects } from './sound.js';
import { iconSvg } from './icons.js';

export function mountToolsTab(container, app) {
  let activeTool = 'seismo';
  let rafId = null;
  let timerInterval = null;
  const echoes = new Set();
  let disconnectSensor = null;

  const seismo = { history: new Array(72).fill(0), peak: 0 };
  const compass = { heading: 0 };
  const hourglass = { total: 60, left: 60, running: false };

  function cleanup() {
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
    hourglass.running = false;
    for (const id of echoes) clearTimeout(id);
    echoes.clear();
    disconnectSensor?.();
    disconnectSensor = null;
  }

  // Sensors are optional. A desktop may advertise the API with no physical
  // hardware. Never announce a working sensor before its first valid sample.
  function bindSensor(body, selector, name, device, read, tip) {
    const button = body.querySelector(selector);
    if (!device || location.protocol === 'atlas-explorer:') {
      button.hidden = true;
      return;
    }
    const label = button.innerHTML;
    let active = false;
    let timeout = null;
    const stop = () => {
      clearTimeout(timeout);
      window.removeEventListener(name, sample);
      active = false;
      button.innerHTML = label;
      button.disabled = false;
      button.setAttribute('aria-pressed','false');
    };
    const sample = e => {
      if (!body.isConnected || app.closing || !read(e)) return;
      if (!active) {
        clearTimeout(timeout);
        active = true;
        button.disabled = false;
        button.textContent = 'Выключить датчик';
        button.setAttribute('aria-pressed','true');
      }
    };
    disconnectSensor = stop;
    button.addEventListener('click', async () => {
      if (active) { stop(); return; }
      button.disabled = true;
      button.textContent = 'Проверяем…';
      try {
        if (typeof device.requestPermission === 'function' && await device.requestPermission() !== 'granted') throw new Error();
        if (!body.isConnected || app.closing) return;
        window.addEventListener(name, sample);
        timeout = setTimeout(() => {
          stop();
          app.showToast('Нет показаний', tip, 'activity');
        }, 2000);
      } catch {
        stop();
        if (body.isConnected && !app.closing) app.showToast('Без датчика', tip, 'activity');
      }
    });
  }

  function pushSeismo(amp) {
    const c = Math.max(0, Math.min(1, amp));
    seismo.history.push(c);
    if (seismo.history.length > 72) seismo.history.shift();
    if (c > seismo.peak) {
      seismo.peak = c;
      if (c > 0.25) app.recordTool('seismoDone', Math.round(c * 100));
    }
  }

  function render() {
    cleanup();
    container.innerHTML = `
      <div class="tool-tabs cols-3">
        <button class="pill-btn ${activeTool === 'seismo' ? 'active' : ''}" type="button" data-tool="seismo">${iconSvg('activity', { size: 14 })} Дрожь</button>
        <button class="pill-btn ${activeTool === 'compass' ? 'active' : ''}" type="button" data-tool="compass">${iconSvg('compass', { size: 14 })} Компас</button>
        <button class="pill-btn ${activeTool === 'timer' ? 'active' : ''}" type="button" data-tool="timer">${iconSvg('hourglass', { size: 14 })} Часы</button>
      </div>
      <div id="tool-body"></div>
    `;
    container.querySelectorAll('[data-tool]').forEach((btn) => {
      btn.addEventListener('click', () => {
        stopSpeaking();
        stopEffects();
        activeTool = btn.dataset.tool;
        render();
        container.querySelector('[data-tool="' + activeTool + '"]')?.focus({preventScroll:true});
      });
    });

    const body = container.querySelector('#tool-body');
    if (activeTool === 'seismo') mountSeismo(body);
    else if (activeTool === 'compass') mountCompass(body);
    else mountHourglass(body);
  }

  function mountSeismo(body) {
    body.innerHTML = `
      <div class="tool-card">
        <div class="tool-head">
          <h2>Ловец дрожи</h2>
          <button class="voice-fab" type="button" id="t-say" aria-label="Послушать">${iconSvg('volumeOn', { size: 18 })}</button>
        </div>
        <p class="tool-sub">Нажми «Топнуть» и посмотри на волну. На телефоне можно включить датчик.</p>
        <div class="watch-dial">
          <canvas id="seismo-canvas" width="600" height="210"></canvas>
        </div>
        <div class="animal-scale" id="animal-scale" aria-hidden="true">
          <span data-lvl="0">Мышка</span>
          <span data-lvl="1">Котёнок</span>
          <span data-lvl="2">Тигр</span>
          <span data-lvl="3">Динозавр</span>
          <span data-lvl="4">Мамонт</span>
        </div>
        <div class="tool-metric-row">
          <div class="tool-metric" id="seismo-label">Тихо как мышка · Рекорд: ${Math.round(seismo.peak * 100)}</div>
          <button class="mini-reset-btn" type="button" id="seismo-reset" title="Сбросить рекорд" aria-label="Сбросить рекорд" ${seismo.peak > 0 ? '' : 'hidden'}>${iconSvg('refresh', { size: 13 })}</button>
        </div>
        <div class="photo-actions-row">
          <button class="btn-main" type="button" id="seismo-start">${iconSvg('activity', { size: 18 })} Датчик</button>
          <button class="btn-gold" type="button" id="seismo-stomp">${iconSvg('flame', { size: 18 })} Топнуть</button>
        </div>
      </div>
    `;
    const canvas = body.querySelector('#seismo-canvas');
    const ctx = canvas.getContext('2d');
    const label = body.querySelector('#seismo-label');
    const resetBtn = body.querySelector('#seismo-reset');
    const scaleEls = [...body.querySelectorAll('#animal-scale span')];

    resetBtn?.addEventListener('click', () => {
      seismo.peak = 0;
      seismo.history.fill(0);
      resetBtn.hidden = true;
      render();
      container.querySelector('#seismo-stomp')?.focus({preventScroll:true});
    });

    body.querySelector('#t-say').addEventListener('click', (e) =>
      speak('Сейсмограф ловит дрожь земли! Положи телефон на стол, включи датчик и осторожно топни.', { clipId: 'tool_seismo', triggerEl: e.currentTarget })
    );
    body.querySelector('#seismo-stomp').addEventListener('click', () => {
      const p = 0.58 + Math.random() * 0.4;
      pushSeismo(p);
      for (const [delay, level] of [[65,.55],[130,.25]]) {
        const id = setTimeout(() => {
          echoes.delete(id);
          pushSeismo(p * level);
        },delay);
        echoes.add(id);
      }
      playSeismoThud();
      try { navigator.vibrate?.(p > 0.65 ? 28 : 16); } catch {}
      const dial = body.querySelector('.watch-dial');
      if (dial) {
        dial.classList.remove('quake');
        void dial.offsetWidth;
        dial.classList.add('quake');
        if (p > 0.68) {
          const r = dial.getBoundingClientRect();
          app.burstParticles(r.left + r.width / 2, r.top + r.height / 2, 14, ['#FFD985', '#7CF2CA', '#FFFFFF']);
        }
      }
      if (resetBtn && resetBtn.hidden && seismo.peak > 0) resetBtn.hidden = false;
      app.recordTool('seismoDone', Math.round(seismo.peak * 100));
    });
    bindSensor(body, '#seismo-start', 'devicemotion', window.DeviceMotionEvent, e => {
      const usable = v => v && [v.x,v.y,v.z].some(Number.isFinite);
      const direct = usable(e.acceleration);
      const a = direct ? e.acceleration : e.accelerationIncludingGravity;
      if (!usable(a)) return false;
      const mag = Math.hypot(a.x || 0, a.y || 0, a.z || 0);
      pushSeismo(direct ? mag / 12 : Math.abs(mag - 9.81) / 10);
      return true;
    }, 'Нажми «Топнуть», чтобы увидеть волну.');

    const loop = () => {
      pushSeismo(seismo.history[seismo.history.length - 1] * 0.87);
      ctx.clearRect(0, 0, 600, 210);
      ctx.strokeStyle = 'rgba(228, 181, 95, 0.14)';
      ctx.lineWidth = 1;
      for (let y = 35; y < 210; y += 35) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(600, y); ctx.stroke(); }
      const grad = ctx.createLinearGradient(0, 0, 600, 0);
      grad.addColorStop(0, 'rgba(124, 242, 202, 0.2)');
      grad.addColorStop(1, '#FFD985');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 3.6;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      seismo.history.forEach((v, i) => {
        const x = (i / (seismo.history.length - 1)) * 600;
        const y = 105 + (i % 2 === 0 ? -1 : 1) * v * 88;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();
      const cur = seismo.history[seismo.history.length - 1];
      const lvl = cur > 0.72 ? 4 : cur > 0.48 ? 3 : cur > 0.28 ? 2 : cur > 0.12 ? 1 : 0;
      scaleEls.forEach((el, idx) => el.classList.toggle('lit', idx === lvl));
      const names = ['Тихо как мышка', 'Топот котёнка', 'Шаг тигра!', 'Шаг динозавра!', 'Топот мамонта!'];
      label.textContent = `${names[lvl]} · Рекорд: ${Math.round(seismo.peak * 100)}`;
      if (resetBtn && resetBtn.hidden && seismo.peak > 0) resetBtn.hidden = false;
      rafId = requestAnimationFrame(loop);
    };
    loop();
  }

  function mountCompass(body) {
    body.innerHTML = `
      <div class="tool-card">
        <div class="tool-head">
          <h2>Компас полюсов</h2>
          <button class="voice-fab" type="button" id="t-say" aria-label="Послушать">${iconSvg('volumeOn', { size: 18 })}</button>
        </div>
        <p class="tool-sub">Это модель компаса. Потяни круг в сторону или нажми стрелку. Где живут пингвины?</p>
        <div class="watch-dial compass-dial">
          <div class="compass-readout" id="compass-deg">0° · С</div>
          <canvas id="compass-canvas" width="320" height="320" tabindex="0" role="slider" aria-label="Повернуть компас" aria-valuemin="0" aria-valuemax="359"></canvas>
        </div>
        <div class="tool-metric" id="compass-hint">Север · Там живут белые медведи</div>
        <div class="photo-actions-row compass-turn">
          <button class="btn-soft" type="button" id="compass-prev">${iconSvg('chevronLeft', {size:18})} Влево</button>
          <button class="btn-soft" type="button" id="compass-next">Вправо ${iconSvg('chevronRight', {size:18})}</button>
        </div>
        <button class="btn-main wide" type="button" id="comp-live">${iconSvg('compass', { size:18 })} Датчик телефона</button>
      </div>
    `;
    const canvas = body.querySelector('#compass-canvas');
    const ctx = canvas.getContext('2d');
    const hint = body.querySelector('#compass-hint');
    const degEl = body.querySelector('#compass-deg');
    let lastDirection = '';

    function draw() {
      ctx.clearRect(0, 0, 320, 320);
      ctx.save();
      ctx.translate(160, 160);
      const rim = ctx.createLinearGradient(-130, -130, 130, 130);
      rim.addColorStop(0, '#FFF1C7'); rim.addColorStop(0.5, '#C99642'); rim.addColorStop(1, '#754F1A');
      ctx.beginPath(); ctx.arc(0, 0, 144, 0, Math.PI * 2); ctx.fillStyle = rim; ctx.fill();
      ctx.beginPath(); ctx.arc(0, 0, 132, 0, Math.PI * 2); ctx.fillStyle = '#0F2621'; ctx.fill();

      ctx.rotate((-compass.heading * Math.PI) / 180);
      for (let d = 0; d < 360; d += 15) {
        const a = (d * Math.PI) / 180;
        const maj = d % 90 === 0;
        ctx.strokeStyle = maj ? '#FFE099' : 'rgba(255,255,255,0.28)';
        ctx.lineWidth = maj ? 3 : 1.4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (maj ? 112 : 118), Math.sin(a) * (maj ? 112 : 118));
        ctx.lineTo(Math.cos(a) * 128, Math.sin(a) * 128);
        ctx.stroke();
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 22px -apple-system, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('С', 0, -90); ctx.fillText('Ю', 0, 90);
      ctx.fillText('В', 90, 0); ctx.fillText('З', -90, 0);

      ctx.beginPath(); ctx.moveTo(0, -76); ctx.lineTo(18, 0); ctx.lineTo(0, -6); ctx.closePath(); ctx.fillStyle = '#E05B38'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(0, -76); ctx.lineTo(-18, 0); ctx.lineTo(0, -6); ctx.closePath(); ctx.fillStyle = '#B83C20'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(0, 76); ctx.lineTo(18, 0); ctx.lineTo(0, 6); ctx.closePath(); ctx.fillStyle = '#F6EAD0'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(0, 76); ctx.lineTo(-18, 0); ctx.lineTo(0, 6); ctx.closePath(); ctx.fillStyle = '#D9C8A2'; ctx.fill();
      ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fillStyle = '#F3CC78'; ctx.fill();
      ctx.restore();

      const h = ((compass.heading % 360) + 360) % 360;
      const deg = Math.round(h) % 360;
      const dir = (h < 45 || h >= 315) ? 'С' : h < 135 ? 'В' : h < 225 ? 'Ю' : 'З';
      if (lastDirection !== dir && body.querySelector('#t-say.is-speaking')) stopSpeaking();
      lastDirection = dir;
      canvas.setAttribute('aria-valuenow', String(deg));
      canvas.setAttribute('aria-valuetext', deg + '° · ' + dir);
      if (degEl) degEl.textContent = `${deg}° · ${dir}`;
      if (h < 45 || h >= 315) hint.textContent = 'Север · Там живут белые медведи';
      else if (h < 135) hint.textContent = 'Восток · Оттуда встаёт Солнце';
      else if (h < 225) hint.textContent = 'Юг · Далеко там Антарктида и пингвины';
      else hint.textContent = 'Запад · Туда прячется Солнце вечером';
    }
    draw();

    function turn(degrees) {
      disconnectSensor?.();
      compass.heading = (degrees + 360) % 360;
      draw();
      app.recordTool('compassDone', 1);
    }
    body.querySelector('#compass-prev').addEventListener('click', () => turn(compass.heading - 90));
    body.querySelector('#compass-next').addEventListener('click', () => turn(compass.heading + 90));
    canvas.addEventListener('keydown', e => {
      const headings = {ArrowLeft: compass.heading-15, ArrowRight: compass.heading+15,
                        ArrowUp:0, ArrowDown:180, Home:0, End:359};
      if (!Object.hasOwn(headings, e.key)) return;
      e.preventDefault();
      turn(headings[e.key]);
    });
    let drag = null;
    canvas.addEventListener('pointerdown', e => {
      if (drag || e.button !== 0) return;
      drag = {x:e.clientX, id:e.pointerId};
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', e => {
      if (drag?.id !== e.pointerId || drag.x === e.clientX) return;
      turn(compass.heading + (e.clientX - drag.x) * 1.1);
      drag.x = e.clientX;
    });
    for (const type of ['pointerup','pointercancel','lostpointercapture']) {
      canvas.addEventListener(type, e => { if (drag?.id === e.pointerId) drag = null; });
    }
    body.querySelector('#t-say').addEventListener('click', (e) => {
      const h = ((compass.heading % 360) + 360) % 360;
      const clipId = (h < 45 || h >= 315) ? 'tool_compass_n' : h < 135 ? 'tool_compass_e' : h < 225 ? 'tool_compass_s' : 'tool_compass_w';
      speak(hint.textContent, { clipId, triggerEl: e.currentTarget });
    });
    bindSensor(body, '#comp-live', 'deviceorientation', window.DeviceOrientationEvent, e => {
      const heading = Number.isFinite(e.webkitCompassHeading) ? e.webkitCompassHeading :
        Number.isFinite(e.alpha) ? 360 - e.alpha : null;
      if (heading === null) return false;
      compass.heading = heading;
      draw();
      app.recordTool('compassDone', 1);
      return true;
    }, 'Поверни круг или нажми стрелку.');
  }

  function mountHourglass(body) {
    body.innerHTML = `
      <div class="tool-card">
        <div class="tool-head">
          <h2>Песочные часы</h2>
          <button class="voice-fab" type="button" id="t-say" aria-label="Послушать">${iconSvg('volumeOn', { size: 18 })}</button>
        </div>
        <p class="tool-sub">Засекай время, пока тает льдинка или растёт кристалл!</p>
        <div class="watch-dial">
          <canvas id="hourglass-canvas" width="220" height="260"></canvas>
          <div class="timer-display" id="hg-text">01:00</div>
        </div>
        <div class="filter-row" style="justify-content:center;">
          <button class="pill-btn ${hourglass.total === 30 ? 'active' : ''}" type="button" data-sec="30">30 сек</button>
          <button class="pill-btn ${hourglass.total === 60 ? 'active' : ''}" type="button" data-sec="60">1 мин</button>
          <button class="pill-btn ${hourglass.total === 180 ? 'active' : ''}" type="button" data-sec="180">3 мин</button>
          <button class="pill-btn ${hourglass.total === 300 ? 'active' : ''}" type="button" data-sec="300">5 мин</button>
        </div>
        <div class="photo-actions-row">
          <button class="btn-main" type="button" id="hg-toggle">${hourglass.running ? 'Пауза' : 'Старт'}</button>
          <button class="btn-soft" type="button" id="hg-reset">${iconSvg('refresh', { size: 17 })} Сброс</button>
        </div>
      </div>
    `;
    const canvas = body.querySelector('#hourglass-canvas');
    const ctx = canvas.getContext('2d');
    const textEl = body.querySelector('#hg-text');
    const togBtn = body.querySelector('#hg-toggle');

    function drawGlass() {
      const ratio = hourglass.total ? hourglass.left / hourglass.total : 0;
      ctx.clearRect(0, 0, 220, 260);
      ctx.fillStyle = '#D9A84E';
      ctx.beginPath(); ctx.roundRect(42, 18, 136, 16, 6); ctx.fill();
      ctx.beginPath(); ctx.roundRect(42, 226, 136, 16, 6); ctx.fill();
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(58, 34); ctx.lineTo(162, 34);
      ctx.bezierCurveTo(162, 92, 118, 118, 116, 130);
      ctx.bezierCurveTo(118, 142, 162, 168, 162, 226);
      ctx.lineTo(58, 226);
      ctx.bezierCurveTo(58, 168, 102, 142, 104, 130);
      ctx.bezierCurveTo(102, 118, 58, 92, 58, 34);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fill();
      ctx.clip();

      const topH = 88 * ratio;
      ctx.fillStyle = '#F2C166';
      ctx.fillRect(50, 128 - topH, 120, topH + 2);
      const botH = 86 * (1 - ratio);
      ctx.beginPath();
      ctx.moveTo(50, 226);
      ctx.lineTo(110, 226 - botH - 10 * (1 - ratio));
      ctx.lineTo(170, 226);
      ctx.closePath();
      ctx.fill();
      if (hourglass.running && ratio > 0) {
        ctx.fillRect(108.5, 126, 3, 100);
        // Мерцающие падающие песчинки
        const ph = (hourglass.left * 37) % 100;
        ctx.fillStyle = '#FFE8A3';
        for (let i = 0; i < 4; i++) {
          const gy = 132 + ((ph + i * 24) % 86);
          const gx = 109 + Math.sin(i * 2.1 + hourglass.left) * 2.2;
          ctx.beginPath(); ctx.arc(gx, gy, 1.8, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.restore();

      ctx.strokeStyle = 'rgba(255, 244, 214, 0.72)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(58, 34); ctx.lineTo(162, 34);
      ctx.bezierCurveTo(162, 92, 118, 118, 116, 130);
      ctx.bezierCurveTo(118, 142, 162, 168, 162, 226);
      ctx.lineTo(58, 226);
      ctx.bezierCurveTo(58, 168, 102, 142, 104, 130);
      ctx.bezierCurveTo(102, 118, 58, 92, 58, 34);
      ctx.closePath();
      ctx.stroke();
    }

    function updateUi() {
      const m = Math.floor(hourglass.left / 60).toString().padStart(2, '0');
      const s = (hourglass.left % 60).toString().padStart(2, '0');
      textEl.textContent = `${m}:${s}`;
      togBtn.textContent = hourglass.running ? 'Пауза' :
        (hourglass.left > 0 && hourglass.left < hourglass.total ? 'Продолжить' : 'Старт');
      drawGlass();
    }
    updateUi();

    body.querySelector('#t-say').addEventListener('click', (e) => speak('Выбери время и нажми старт.', { clipId: 'tool_timer_help', triggerEl: e.currentTarget }));
    body.querySelectorAll('[data-sec]').forEach((b) => {
      b.addEventListener('click', () => {
        hourglass.running = false;
        if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
        hourglass.total = Number(b.dataset.sec);
        hourglass.left = hourglass.total;
        body.querySelectorAll('[data-sec]').forEach((x) => x.classList.toggle('active', x === b));
        updateUi();
      });
    });
    togBtn.addEventListener('click', () => {
      if (hourglass.running) {
        hourglass.running = false;
        clearInterval(timerInterval); timerInterval = null;
      } else {
        if (hourglass.left <= 0) hourglass.left = hourglass.total;
        hourglass.running = true;
        timerInterval = setInterval(() => {
          hourglass.left -= 1;
          playTick();
          if (hourglass.left <= 0) {
            hourglass.left = 0; hourglass.running = false;
            clearInterval(timerInterval);
            playBell();
            try { navigator.vibrate?.([20, 40, 20]); } catch {}
            app.burstParticles(window.innerWidth / 2, window.innerHeight * 0.42, 30);
            app.showToast('Время вышло!', 'Проверь свой опыт!', 'hourglass');
            speak('Время вышло! Проверь свой опыт!', { clipId: 'tool_timer_done' });
          }
          updateUi();
        }, 1000);
      }
      updateUi();
    });
    body.querySelector('#hg-reset').addEventListener('click', () => {
      hourglass.running = false;
      if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
      hourglass.left = hourglass.total;
      updateUi();
    });
  }

  render();
  return cleanup;
}
