/* Service Worker для офлайн-работы PWA «Юный исследователь» (v7 — аудит UX, скорости и безопасности) */

const CACHE_NAME = 'explorer-pwa-v7';

const PRECACHE_URLS = [
  './',
  './index.html',
  './styles.css',
  './manifest.webmanifest',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './art/mascot-fox.png',
  './art/scene-present.png',
  './art/epoch-ice-age.png',
  './art/epoch-dinosaurs.png',
  './art/epoch-volcanoes.png',
  './art/epoch-ocean.png',
  './art/portal-earth-core.png',
  './art/story-lab-hero.png',
  './art/story-iceberg.png',
  './art/story-ants.png',
  './js/data.js',
  './js/logic.js',
  './js/storage.js',
  './js/sound.js',
  './js/icons.js',
  './js/seals.js',
  './js/camera.js',
  './js/tools.js',
  './js/missions.js',
  './js/media.js',
  './js/diploma.js',
  './js/album.js',
  './js/app.js',
  './audio/epoch_ice_age.mp3',
  './audio/epoch_dinosaurs.mp3',
  './audio/epoch_volcanoes.mp3',
  './audio/epoch_ancient_ocean.mp3',
  './audio/hint_time_machine.mp3',
  './audio/hint_portal.mp3',
  './audio/hint_fossil.mp3',
  './audio/hint_biolum.mp3',
  './audio/hint_palette.mp3',
  './audio/tool_seismo.mp3',
  './audio/tool_timer_done.mp3',
  './audio/exp_done_1.mp3',
  './audio/mascot_1.mp3',
  './audio/mascot_2.mp3',
  './audio/mascot_3.mp3',
  './audio/mascot_4.mp3',
  './audio/mascot_5.mp3',
  './audio/mascot_6.mp3',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  // Критично для iOS Safari <audio>: Range-запросы отдаём напрямую (206 Partial Content)
  if (req.headers.has('range')) return;

  const url = new URL(req.url);
  // Внешние API (включая бесплатные ИИ-модели Gemini / OpenRouter) — всегда напрямую в сеть
  if (url.origin !== self.location.origin) {
    return;
  }

  // Для HTML/JS/CSS — network-first (обновления видны сразу), для картинок и иконок — cache-first.
  const isCode = /\.(html|js|css|webmanifest)$/.test(url.pathname) || url.pathname.endsWith('/');
  if (isCode) {
    event.respondWith(
      fetch(req)
        .then((resp) => {
          if (resp && resp.status === 200 && resp.type === 'basic') {
            const copy = resp.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return resp;
        })
        .catch(() => caches.match(req).then((c) => c || caches.match('./index.html')))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req)
        .then((resp) => {
          if (resp && resp.status === 200 && resp.type === 'basic') {
            const copy = resp.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return resp;
        })
        .catch(() => caches.match('./index.html'));
    })
  );
});
