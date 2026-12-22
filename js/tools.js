/**
 * Вкладка 2: «Карманные приборы» (Apple Watch glass-and-brass стиль).
 * Сейсмограф, «Ухо природы», Компас полюсов и анимированные стеклянные Песочные часы.
 */

import { playSeismoThud, playBell, playTick, playSparkle, speak } from './sound.js';
import { iconSvg } from './icons.js';

export function mountToolsTab(container, app) {
  let activeTool = 'seismo';
  let rafId = null;
  let micStream = null;
  let micCtx = null;
  let micAnalyser = null;
  let quietInterval = null;
  let timerInterval = null;
  let motionHandler = null;
  let orientHandler = null;

  const seismo = { history: new Array(72).fill(0), peak: 0 };
  const ear = { level: 0.14, live: false, quietActive: false, quietSec: 0 };
  const compass = { heading: 0 };
  const hourglass = { total: 60, left: 60, running: false };

  function cleanup() {
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    if (quietInterval) { clearInterval(quietInterval); quietInterval = null; }
    if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
    if (motionHandler) { window.removeEventListener('devicemotion', motionHandler); motionHandler = null; }
    if (orientHandler) { window.removeEventListener('deviceorientation', orientHandler); orientHandler = null; }
    if (micStream) { micStream.getTracks().forEach((t) => t.stop()); micStream = null; }
    if (micCtx) { micCtx.close().catch(() => {}); micCtx = null; micAnalyser = null; }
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
      <div class="tool-tabs cols-4">
        <button class="pill-btn ${activeTool === 'seismo' ? 'active' : ''}" type="button" data-tool="seismo">${iconSvg('activity', { size: 14 })} Дрожь</button>
        <button class="pill-btn ${activeTool === 'ear' ? 'active' : ''}" type="button" data-tool="ear">${iconSvg('ear', { size: 14 })} Тишина</button>
        <button class="pill-btn ${activeTool === 'compass' ? 'active' : ''}" type="button" data-tool="compass">${iconSvg('compass', { size: 14 })} Компас</button>
        <button class="pill-btn ${activeTool === 'timer' ? 'active' : ''}" type="button" data-tool="timer">${iconSvg('hourglass', { size: 14 })} Часы</button>
      </div>
      <div id="tool-body"></div>
    `;
    container.querySelectorAll('[data-tool]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTool = btn.dataset.tool;
        render();
      });
    });

    const body = container.querySelector('#tool-body');
    if (activeTool === 'seismo') mountSeismo(body);
    else if (activeTool === 'ear') mountEar(body);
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
        <p class="tool-sub">Положи телефон на стол и топни рядом! Кто шагнёт громче — мышка или мамонт?</p>
        <div class="watch-dial">
          <canvas id="seismo-canvas" width="600" height="210"></canvas>
        </div>
        <div class="tool-metric" id="seismo-label">Тихо как мышка · Рекорд: ${Math.round(seismo.peak * 100)}</div>
        <div class="photo-actions-row">
          <button class="btn-main" type="button" id="seismo-start">${iconSvg('activity', { size: 18 })} Датчик</button>
          <button class="btn-gold" type="button" id="seismo-stomp">${iconSvg('flame', { size: 18 })} Топнуть</button>
        </div>
      </div>
    `;
    const canvas = body.querySelector('#seismo-canvas');
    const ctx = canvas.getContext('2d');
    const label = body.querySelector('#seismo-label');

    body.querySelector('#t-say').addEventListener('click', () =>
      speak('Сейсмограф ловит дрожь земли! Положи телефон на стол, включи датчик и осторожно топни.')
    );
    body.querySelector('#seismo-stomp').addEventListener('click', () => {
      const p = 0.58 + Math.random() * 0.4;
      pushSeismo(p);
      setTimeout(() => pushSeismo(p * 0.55), 65);
      setTimeout(() => pushSeismo(p * 0.25), 130);
      playSeismoThud();
      app.recordTool('seismoDone', Math.round(seismo.peak * 100));
    });
    body.querySelector('#seismo-start').addEventListener('click', async () => {
      if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
        try {
          if ((await DeviceMotionEvent.requestPermission()) !== 'granted') return;
        } catch { return; }
      }
      motionHandler = (e) => {
        const a = e.acceleration || e.accelerationIncludingGravity;
        if (!a) return;
        const mag = Math.hypot(a.x || 0, a.y || 0, a.z || 0);
        pushSeismo(e.acceleration ? mag / 12 : Math.abs(mag - 9.81) / 10);
      };
      window.addEventListener('devicemotion', motionHandler);
      app.showToast('Датчик включён', 'Постучи по столу рядом с телефоном.', 'activity');
    });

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
      label.textContent = `${cur > 0.65 ? 'Топот мамонта!' : cur > 0.3 ? 'Шаг динозавра!' : 'Тихо как мышка'} · Рекорд: ${Math.round(seismo.peak * 100)}`;
      rafId = requestAnimationFrame(loop);
    };
    loop();
  }

  function mountEar(body) {
    body.innerHTML = `
      <div class="tool-card">
        <div class="tool-head">
          <h2>Ухо природы</h2>
          <button class="voice-fab" type="button" id="t-say" aria-label="Послушать">${iconSvg('volumeOn', { size: 18 })}</button>
        </div>
        <p class="tool-sub">Игра «10 секунд тишины»: замри как лесной лисёнок и послушай мир вокруг!</p>
        <div class="watch-dial">
          <div class="eq-bars" id="eq-bars">
            ${new Array(12).fill(0).map(() => '<div class="eq-bar" style="height:10px;"></div>').join('')}
          </div>
          <div class="tool-metric" id="ear-label" style="color:#FFE099;">Шёпот ветра</div>
        </div>
        <div class="quiet-pill" id="quiet-box">Готов попробовать 10 секунд тишины?</div>
        <div class="photo-actions-row">
          <button class="btn-main" type="button" id="ear-mic">${iconSvg('mic', { size: 18 })} Микрофон</button>
          <button class="btn-gold" type="button" id="ear-quiet">${iconSvg('ear', { size: 18 })} 10 сек тишины</button>
        </div>
        <label class="demo-slider-row">
          <span>Проверка без микрофона:</span>
          <input type="range" min="0" max="100" value="14" id="ear-demo" />
        </label>
      </div>
    `;
    const bars = [...body.querySelectorAll('.eq-bar')];
    const label = body.querySelector('#ear-label');
    const qbox = body.querySelector('#quiet-box');

    body.querySelector('#t-say').addEventListener('click', () =>
      speak('Игра 10 секунд тишины! Попробуй сидеть очень тихо и послушать звуки вокруг.')
    );
    body.querySelector('#ear-demo').addEventListener('input', (e) => {
      ear.live = false;
      ear.level = Number(e.target.value) / 100;
    });
    body.querySelector('#ear-mic').addEventListener('click', async () => {
      if (!navigator.mediaDevices?.getUserMedia) return;
      try {
        micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        micCtx = new (window.AudioContext || window.webkitAudioContext)();
        const src = micCtx.createMediaStreamSource(micStream);
        micAnalyser = micCtx.createAnalyser();
        micAnalyser.fftSize = 256;
        src.connect(micAnalyser);
        ear.live = true;
        app.showToast('Микрофон включён', 'Пошепчи или посиди тихо.', 'ear');
      } catch {
        app.showToast('Нет доступа', 'Используй ползунок проверки.', 'ear');
      }
    });
    body.querySelector('#ear-quiet').addEventListener('click', () => {
      ear.quietActive = true;
      ear.quietSec = 0;
      if (quietInterval) clearInterval(quietInterval);
      quietInterval = setInterval(() => {
        if (ear.level < 0.35) {
          ear.quietSec += 0.25;
          qbox.textContent = `Умница! Тишина: ${Math.min(10, Math.floor(ear.quietSec))} / 10 сек`;
          if (ear.quietSec >= 10) {
            ear.quietActive = false;
            clearInterval(quietInterval);
            playSparkle();
            qbox.textContent = 'Победа! 10 секунд тишины пройдены!';
            app.recordTool('quietWon', 1);
            app.burstParticles(window.innerWidth / 2, window.innerHeight * 0.4, 30);
          }
        } else {
          ear.quietSec = 0;
          qbox.textContent = 'Стало громко — попробуем снова!';
        }
      }, 250);
    });

    const data = new Uint8Array(128);
    let t = 0;
    const loop = () => {
      t += 0.12;
      if (ear.live && micAnalyser) {
        micAnalyser.getByteTimeDomainData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) { const v = (data[i] - 128) / 128; sum += v * v; }
        ear.level = Math.min(1, Math.sqrt(sum / data.length) * 3.8);
      }
      bars.forEach((b, i) => {
        const wave = 0.5 + 0.5 * Math.sin(t + i * 0.65);
        const h = Math.max(8, Math.min(72, ear.level * 76 * (0.55 + wave * 0.55)));
        b.style.height = `${h}px`;
        b.style.background = ear.level < 0.35 ? 'linear-gradient(180deg,#7CF2CA,#29A886)' : ear.level < 0.68 ? 'linear-gradient(180deg,#FFE28A,#E3883A)' : 'linear-gradient(180deg,#FF9B7A,#D94A32)';
      });
      const pct = Math.round(ear.level * 100);
      label.textContent = pct < 25 ? 'Шёпот ветра' : pct < 50 ? 'Пение птички' : pct < 75 ? 'Разговор друзей' : 'Рёв вулкана!';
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
        <p class="tool-sub">Крути циферблат пальцем или включи датчик телефона, чтобы узнать, где пингвины и белые медведи!</p>
        <div class="watch-dial">
          <canvas id="compass-canvas" width="320" height="320"></canvas>
        </div>
        <div class="tool-metric" id="compass-hint">Север · Там живут белые медведи</div>
        <button class="btn-main wide" type="button" id="comp-live">${iconSvg('compass', { size: 18 })} Включить компас</button>
      </div>
    `;
    const canvas = body.querySelector('#compass-canvas');
    const ctx = canvas.getContext('2d');
    const hint = body.querySelector('#compass-hint');

    function draw() {
      ctx.clearRect(0, 0, 320, 320);
      ctx.save();
      ctx.translate(160, 160);
      const rim = ctx.createLinearGradient(-130, -130, 130, 130);
      rim.addColorStop(0, '#FFF1C7'); rim.addColorStop(0.5, '#C99642'); rim.addColorStop(1, '#754F1A');
      ctx.beginPath(); ctx.arc(0, 0, 144, 0, Math.PI * 2); ctx.fillStyle = rim; ctx.fill();
      ctx.beginPath(); ctx.arc(0, 0, 132, 0, Math.PI * 2); ctx.fillStyle = '#0F2621'; ctx.fill();

      ctx.rotate((-compass.heading * Math.PI) / 180);
      // Деления каждые 15°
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

      // Стрелка с объёмным разделением граней
      ctx.beginPath(); ctx.moveTo(0, -76); ctx.lineTo(18, 0); ctx.lineTo(0, -6); ctx.closePath(); ctx.fillStyle = '#E05B38'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(0, -76); ctx.lineTo(-18, 0); ctx.lineTo(0, -6); ctx.closePath(); ctx.fillStyle = '#B83C20'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(0, 76); ctx.lineTo(18, 0); ctx.lineTo(0, 6); ctx.closePath(); ctx.fillStyle = '#F6EAD0'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(0, 76); ctx.lineTo(-18, 0); ctx.lineTo(0, 6); ctx.closePath(); ctx.fillStyle = '#D9C8A2'; ctx.fill();
      ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fillStyle = '#F3CC78'; ctx.fill();
      ctx.restore();

      const h = ((compass.heading % 360) + 360) % 360;
      if (h < 45 || h >= 315) hint.textContent = 'Север · Там живут белые медведи';
      else if (h < 135) hint.textContent = 'Восток · Оттуда встаёт Солнце';
      else if (h < 225) hint.textContent = 'Юг · Далеко там Антарктида и пингвины';
      else hint.textContent = 'Запад · Туда прячется Солнце вечером';
    }
    draw();

    let dragX = null;
    canvas.addEventListener('pointerdown', (e) => { dragX = e.clientX; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', (e) => {
      if (dragX === null) return;
      compass.heading += (e.clientX - dragX) * 1.1;
      dragX = e.clientX;
      draw();
      app.recordTool('compassDone', 1);
    });
    canvas.addEventListener('pointerup', () => { dragX = null; });
    body.querySelector('#t-say').addEventListener('click', () => speak(hint.textContent));
    body.querySelector('#comp-live').addEventListener('click', async () => {
      if (typeof DeviceOrientationEvent === 'undefined') {
        app.showToast('Без датчика', 'Крути стрелку компаса прямо пальцем!', 'compass');
        return;
      }
      if (typeof DeviceOrientationEvent.requestPermission === 'function') {
        try {
          if ((await DeviceOrientationEvent.requestPermission()) !== 'granted') {
            app.showToast('Нет доступа', 'Крути стрелку компаса прямо пальцем!', 'compass');
            return;
          }
        } catch {
          app.showToast('Нет доступа', 'Крути стрелку компаса прямо пальцем!', 'compass');
          return;
        }
      }
      orientHandler = (e) => {
        const heading = typeof e.webkitCompassHeading === 'number' ? e.webkitCompassHeading : (e.alpha != null ? 360 - e.alpha : null);
        if (heading !== null) { compass.heading = heading; draw(); app.recordTool('compassDone', 1); }
      };
      window.addEventListener('deviceorientation', orientHandler);
      app.showToast('Компас включён', 'Поворачивай телефон или крути циферблат.', 'compass');
    });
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
          <button class="pill-btn" type="button" data-sec="30">30 сек</button>
          <button class="pill-btn" type="button" data-sec="60">1 мин</button>
          <button class="pill-btn" type="button" data-sec="180">3 мин</button>
          <button class="pill-btn" type="button" data-sec="300">5 мин</button>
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
      // Латунные крышки
      ctx.fillStyle = '#D9A84E';
      ctx.beginPath(); ctx.roundRect(42, 18, 136, 16, 6); ctx.fill();
      ctx.beginPath(); ctx.roundRect(42, 226, 136, 16, 6); ctx.fill();
      // Колба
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

      // Верхний песок
      const topH = 88 * ratio;
      ctx.fillStyle = '#F2C166';
      ctx.fillRect(50, 128 - topH, 120, topH + 2);
      // Нижний песок
      const botH = 86 * (1 - ratio);
      ctx.beginPath();
      ctx.moveTo(50, 226);
      ctx.lineTo(110, 226 - botH - 10 * (1 - ratio));
      ctx.lineTo(170, 226);
      ctx.closePath();
      ctx.fill();
      // Струйка
      if (hourglass.running && ratio > 0) {
        ctx.fillRect(108.5, 126, 3, 100);
      }
      ctx.restore();

      // Стеклянный контур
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
      togBtn.textContent = hourglass.running ? 'Пауза' : 'Старт';
      drawGlass();
    }
    updateUi();

    body.querySelector('#t-say').addEventListener('click', () => speak('Выбери время и нажми старт.'));
    body.querySelectorAll('[data-sec]').forEach((b) => {
      b.addEventListener('click', () => {
        hourglass.running = false;
        if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
        hourglass.total = Number(b.dataset.sec);
        hourglass.left = hourglass.total;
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
            speak('Время вышло! Проверь свой опыт!');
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
