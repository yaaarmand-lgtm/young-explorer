// Offline edition bundled with the Atlas. Cache ownership stays within this application.
const PREFIX = 'atlas-young-explorer-';
const CACHE_NAME = PREFIX + '48.10.06ee461e015266';
const FILES = [
  "./art/epoch-dinosaurs.png",
  "./art/epoch-ice-age.png",
  "./art/epoch-ocean.png",
  "./art/epoch-volcanoes.png",
  "./art/field-atlas.webp",
  "./art/mascot-fox.png",
  "./art/portal-earth-core.png",
  "./art/scene-present.png",
  "./art/story-ants.png",
  "./art/story-iceberg.png",
  "./art/story-lab-hero.png",
  "./atlas.css",
  "./audio/badge_b_album_3.mp3",
  "./audio/badge_b_biolum.mp3",
  "./audio/badge_b_compass.mp3",
  "./audio/badge_b_exp_1.mp3",
  "./audio/badge_b_exp_3.mp3",
  "./audio/badge_b_fossil.mp3",
  "./audio/badge_b_hero.mp3",
  "./audio/badge_b_palette.mp3",
  "./audio/badge_b_portal.mp3",
  "./audio/badge_b_seismo.mp3",
  "./audio/badge_b_story_3.mp3",
  "./audio/badge_b_time.mp3",
  "./audio/epoch_ancient_ocean.mp3",
  "./audio/epoch_dinosaurs.mp3",
  "./audio/epoch_ice_age.mp3",
  "./audio/epoch_volcanoes.mp3",
  "./audio/exp_crystal_sparkle_prompt.mp3",
  "./audio/exp_crystal_sparkle_secret.mp3",
  "./audio/exp_crystal_sparkle_steps.mp3",
  "./audio/exp_deep_sea_signal_prompt.mp3",
  "./audio/exp_deep_sea_signal_secret.mp3",
  "./audio/exp_deep_sea_signal_steps.mp3",
  "./audio/exp_done_1.mp3",
  "./audio/exp_done_2.mp3",
  "./audio/exp_done_3.mp3",
  "./audio/exp_dough_earth_prompt.mp3",
  "./audio/exp_dough_earth_secret.mp3",
  "./audio/exp_dough_earth_steps.mp3",
  "./audio/exp_ice_bubbles_prompt.mp3",
  "./audio/exp_ice_bubbles_secret.mp3",
  "./audio/exp_ice_bubbles_steps.mp3",
  "./audio/exp_iceberg_float_prompt.mp3",
  "./audio/exp_iceberg_float_secret.mp3",
  "./audio/exp_iceberg_float_steps.mp3",
  "./audio/exp_leaf_rubbing_prompt.mp3",
  "./audio/exp_leaf_rubbing_secret.mp3",
  "./audio/exp_leaf_rubbing_steps.mp3",
  "./audio/exp_ocean_light_prompt.mp3",
  "./audio/exp_ocean_light_secret.mp3",
  "./audio/exp_ocean_light_steps.mp3",
  "./audio/exp_orange_boat_prompt.mp3",
  "./audio/exp_orange_boat_secret.mp3",
  "./audio/exp_orange_boat_steps.mp3",
  "./audio/exp_rainbow_glass_prompt.mp3",
  "./audio/exp_rainbow_glass_secret.mp3",
  "./audio/exp_rainbow_glass_steps.mp3",
  "./audio/exp_salt_crystals_prompt.mp3",
  "./audio/exp_salt_crystals_secret.mp3",
  "./audio/exp_salt_crystals_steps.mp3",
  "./audio/exp_shadow_clock_prompt.mp3",
  "./audio/exp_shadow_clock_secret.mp3",
  "./audio/exp_shadow_clock_steps.mp3",
  "./audio/exp_soda_volcano_prompt.mp3",
  "./audio/exp_soda_volcano_secret.mp3",
  "./audio/exp_soda_volcano_steps.mp3",
  "./audio/exp_sponge_pressure_prompt.mp3",
  "./audio/exp_sponge_pressure_secret.mp3",
  "./audio/exp_sponge_pressure_steps.mp3",
  "./audio/exp_stone_detective_prompt.mp3",
  "./audio/exp_stone_detective_secret.mp3",
  "./audio/exp_stone_detective_steps.mp3",
  "./audio/exp_towel_mountains_prompt.mp3",
  "./audio/exp_towel_mountains_secret.mp3",
  "./audio/exp_towel_mountains_steps.mp3",
  "./audio/exp_under_rock_prompt.mp3",
  "./audio/exp_under_rock_secret.mp3",
  "./audio/exp_under_rock_steps.mp3",
  "./audio/fact_biolum.mp3",
  "./audio/fact_fossil.mp3",
  "./audio/fact_portal.mp3",
  "./audio/hint_biolum.mp3",
  "./audio/hint_fossil.mp3",
  "./audio/hint_palette.mp3",
  "./audio/hint_portal.mp3",
  "./audio/hint_time_machine.mp3",
  "./audio/mascot_1.mp3",
  "./audio/mascot_2.mp3",
  "./audio/mascot_3.mp3",
  "./audio/mascot_4.mp3",
  "./audio/mascot_5.mp3",
  "./audio/mascot_6.mp3",
  "./audio/obs_biolum.mp3",
  "./audio/obs_fossil.mp3",
  "./audio/obs_palette.mp3",
  "./audio/obs_portal.mp3",
  "./audio/obs_time_machine_ancient_ocean.mp3",
  "./audio/obs_time_machine_dinosaurs.mp3",
  "./audio/obs_time_machine_ice_age.mp3",
  "./audio/obs_time_machine_volcanoes.mp3",
  "./audio/story_ants.mp3",
  "./audio/story_dino.mp3",
  "./audio/story_iceberg.mp3",
  "./audio/story_jelly.mp3",
  "./audio/story_rainbow.mp3",
  "./audio/story_volcano.mp3",
  "./audio/tool_compass_e.mp3",
  "./audio/tool_compass_n.mp3",
  "./audio/tool_compass_s.mp3",
  "./audio/tool_compass_w.mp3",
  "./audio/tool_seismo.mp3",
  "./audio/tool_timer_done.mp3",
  "./audio/tool_timer_help.mp3",
  "./fonts/Nunito-OFL.txt",
  "./fonts/Nunito-Variable.ttf",
  "./fonts/SourceSerif4-OFL.md",
  "./fonts/SourceSerif4-Semibold.ttf",
  "./icons/icon-180.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./index.html",
  "./js/album.js",
  "./js/app.js",
  "./js/camera.js",
  "./js/data.js",
  "./js/diploma.js",
  "./js/icons.js",
  "./js/logic.js",
  "./js/media.js",
  "./js/missions.js",
  "./js/seals.js",
  "./js/sound.js",
  "./js/storage.js",
  "./js/tools.js",
  "./manifest.webmanifest",
  "./styles.css"
];
// Runtime
const scope = new URL(self.registration.scope);
const assets = new Set(FILES.map(path => new URL(path, scope).pathname));

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // Keep the entire build (including recordings) together until all downloads finish.
    for (let i = 0; i < FILES.length; i += 12) {
      await cache.addAll(FILES.slice(i, i + 12).map(path => new Request(new URL(path, scope), {cache:'reload'})));
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE_NAME).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

async function readRange(response, range) {
  const blob = await response.blob();
  const total = blob.size;
  const match = /^bytes=(\d*)-(\d*)$/i.exec(range.trim());
  const first = match?.[1] ? Number(match[1]) : Math.max(0, total - Number(match?.[2]));
  const last = match?.[1] && match[2] ? Math.min(Number(match[2]), total - 1) : total - 1;
  if (!match || !Number.isSafeInteger(first) || first > last || first >= total) {
    return new Response(null, {status:416, headers:{'Content-Range':'bytes */'+total}});
  }
  return new Response(blob.slice(first, last + 1), {status:206, headers:{
    'Accept-Ranges':'bytes',
    'Content-Range':'bytes '+first+'-'+last+'/'+total,
    'Content-Length':String(last - first + 1),
    'Content-Type':response.headers.get('Content-Type') || 'application/octet-stream',
  }});
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  if (url.pathname === scope.pathname) url.pathname += 'index.html';
  if (!assets.has(url.pathname)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const response = await cache.match(url.pathname);
    if (!response) return fetch(request);
    const range = request.headers.get('Range');
    return range ? readRange(response, range) : response;
  })());
});
