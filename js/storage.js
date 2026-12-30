/**
 * Локальное хранилище IndexedDB для офлайн-PWA «Юный исследователь»
 * с безопасным fallback на localStorage/память (приватный режим Safari).
 */

export const guestSession = typeof location !== 'undefined' && new URLSearchParams(location.search).get('guest') === '1';
let memoryOnly = null;
const DB_NAME = 'ExplorerClubDB';
const DB_VERSION = 1;
const STORE_KV = 'kv';
const LS_KEY = 'explorer_club_state_v1';

export function createInitialState() {
  return {
    version: 1,
    profile: {
      childName: '',
      avatar: 'fox',
      diplomaTheme: 'earth_explorer',
      diplomaSeal: 'compass',
      diplomaDate: '',
    },
    claimedBadges: [],
    counters: {
      modesUsed: [],
      storiesListened: [],
      seismoDone: 0,
      quietWon: 0,
      compassDone: 0,
      bestSeismo: 0,
    },
    completedExperiments: {}, // id -> { doneAt, photoId, audioId }
    photos: [],               // [{ id, dataUrl, mode, epochId, title, palette, aiNote, aiSource, createdAt }]
    audioNotes: {},           // audioId -> dataUrl
    customLinks: [],          // [{ id, title, category, icon, url, desc }]
    muted: false,
  };
}

let dbPromise = null;

function openDb() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    try {
      if (!window.indexedDB) { resolve(null); return; }
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_KV)) {
          db.createObjectStore(STORE_KV);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

function mergeWithDefaults(raw) {
  const def = createInitialState();
  if (!raw || typeof raw !== 'object') return def;
  return {
    ...def,
    muted: raw.muted === true,
    profile: { ...def.profile, ...(raw.profile || {}) },
    claimedBadges: Array.isArray(raw.claimedBadges) ? raw.claimedBadges : [],
    counters: {
      ...def.counters,
      ...(raw.counters || {}),
      modesUsed: Array.isArray(raw.counters?.modesUsed) ? raw.counters.modesUsed : [],
      storiesListened: Array.isArray(raw.counters?.storiesListened) ? raw.counters.storiesListened : [],
    },
    completedExperiments: raw.completedExperiments && typeof raw.completedExperiments === 'object' ? raw.completedExperiments : {},
    photos: Array.isArray(raw.photos) ? raw.photos.filter(p =>
      typeof p?.dataUrl === 'string' && /^data:image\/(?:png|jpeg);base64,[A-Za-z0-9+/]+=*$/.test(p.dataUrl)
      && typeof p.id === 'string' && /^[a-zA-Z0-9_-]+$/.test(p.id)
    ).slice(-40) : [],
    audioNotes: raw.audioNotes && typeof raw.audioNotes === 'object' ? raw.audioNotes : {},
    customLinks: Array.isArray(raw.customLinks) ? raw.customLinks : [],
  };
}


// Keep the original v7 database and state key. The extra revision key lets
// IndexedDB reject a stale tab atomically, even after another tab resets.
const REV_KEY = 'state:revision';
let revision = null;
let generation = 0;
let onConflict = null;
let saveQueue = Promise.resolve(true);

function readFallback() {
  try {
    const raw = JSON.parse(localStorage.getItem(LS_KEY) || 'null');
    if (raw && typeof raw === 'object') return { raw, rev:Number(raw._revision) || 0 };
  } catch {}
  return { raw:null, rev:0 };
}

async function currentSnapshot() {
  const db = await openDb();
  const live = db && await new Promise(resolve => {
    try {
      const tx = db.transaction(STORE_KV, 'readonly');
      const store = tx.objectStore(STORE_KV);
      const data = store.get('state');
      const rev = store.get(REV_KEY);
      tx.oncomplete = () => resolve({ raw:data.result, rev:Number(rev.result) || 0 });
      tx.onabort = tx.onerror = () => resolve(null);
    } catch { resolve(null); }
  });
  const fallback = readFallback();
  // Prefer a valid v7 IndexedDB record over an older unversioned fallback.
  return live?.raw && live.rev >= fallback.rev ? live : fallback;
}

export async function loadAppState(refresh) {
  if (guestSession) return memoryOnly ? mergeWithDefaults(memoryOnly) : createInitialState();
  const latest = await currentSnapshot();
  if (revision === null || typeof refresh === 'function') revision = latest.rev;
  if (typeof refresh === 'function') onConflict = refresh;
  return mergeWithDefaults(latest.raw);
}

export function flushAppState() {
  return saveQueue.then(result => result !== false);
}

export function saveAppState(state) {
  // Preserve the order of quick actions. A pending reset must never be
  // overtaken by a snapshot from an earlier action or another window.
  const snapshot = typeof structuredClone === 'function' ? structuredClone(state) : JSON.parse(JSON.stringify(state));
  const startingGeneration = generation;
  const refresh = async () => {
    const latest = await currentSnapshot();
    revision = latest.rev;
    generation++;
    onConflict?.(mergeWithDefaults(latest.raw));
    return null; // superseded by a newer snapshot, different from quota failure
  };
  const task = async () => {
    if (guestSession) {
      memoryOnly = snapshot;
      return true;
    }
    if (startingGeneration !== generation) return null;
    const db = await openDb();
    const next = (revision || 0) + 1;
    if (db) {
      const result = await new Promise(resolve => {
        try {
          const tx = db.transaction(STORE_KV, 'readwrite');
          const store = tx.objectStore(STORE_KV);
          const req = store.get(REV_KEY);
          let conflict = false;
          req.onsuccess = () => {
            const current = Math.max(Number(req.result) || 0, readFallback().rev);
            conflict = current !== (revision || 0);
            if (conflict) return;
            store.put(snapshot, 'state');
            store.put(next, REV_KEY);
          };
          tx.oncomplete = () => resolve(conflict ? null : true);
          tx.onabort = tx.onerror = () => resolve(false);
        } catch { resolve(false); }
      });
      if (result === null) return refresh();
      if (result) {
        revision = next;
        try {
          if (readFallback().rev < next) localStorage.removeItem(LS_KEY);
        } catch {}
        return true;
      }
    }
    try {
      const current = readFallback().rev;
      if (current > (revision || 0) || (!db && current !== revision)) return refresh();
      localStorage.setItem(LS_KEY, JSON.stringify({ ...snapshot, _revision:next }));
      revision = next;
      return true;
    } catch {
      return false;
    }
  };
  saveQueue = saveQueue.then(task, task);
  return saveQueue;
}

export async function resetAppState() {
  const fresh = createInitialState();
  const result = await saveAppState(fresh);
  return result ? fresh : result;
}
