/**
 * Локальное хранилище IndexedDB для офлайн-PWA «Юный исследователь»
 * с безопасным fallback на localStorage/память (приватный режим Safari).
 */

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
    aiSettings: {
      provider: 'gemini',     // 'gemini' | 'openrouter'
      apiKey: '',
      model: '',
    },
  };
}

let dbPromise = null;

function openDb() {
  if (dbPromise) return dbPromise;
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  dbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_KV)) {
          db.createObjectStore(STORE_KV);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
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
    ...raw,
    profile: { ...def.profile, ...(raw.profile || {}) },
    claimedBadges: Array.isArray(raw.claimedBadges) ? raw.claimedBadges : [],
    counters: {
      ...def.counters,
      ...(raw.counters || {}),
      modesUsed: Array.isArray(raw.counters?.modesUsed) ? raw.counters.modesUsed : [],
      storiesListened: Array.isArray(raw.counters?.storiesListened) ? raw.counters.storiesListened : [],
    },
    completedExperiments: raw.completedExperiments && typeof raw.completedExperiments === 'object' ? raw.completedExperiments : {},
    photos: Array.isArray(raw.photos) ? raw.photos : [],
    audioNotes: raw.audioNotes && typeof raw.audioNotes === 'object' ? raw.audioNotes : {},
    customLinks: Array.isArray(raw.customLinks) ? raw.customLinks : [],
    aiSettings: { ...def.aiSettings, ...(raw.aiSettings || {}) },
  };
}

export async function loadAppState() {
  const db = await openDb();
  if (db) {
    const val = await new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_KV, 'readonly');
        const req = tx.objectStore(STORE_KV).get('state');
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
    if (val) return mergeWithDefaults(val);
  }
  try {
    const txt = localStorage.getItem(LS_KEY);
    if (txt) return mergeWithDefaults(JSON.parse(txt));
  } catch {
    // приватный режим или квота
  }
  return createInitialState();
}

let saveQueue = Promise.resolve(true);

export function saveAppState(state) {
  const task = async () => {
    const db = await openDb();
    if (db) {
      const ok = await new Promise((resolve) => {
        try {
          const tx = db.transaction(STORE_KV, 'readwrite');
          tx.objectStore(STORE_KV).put(state, 'state');
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => resolve(false);
        } catch {
          resolve(false);
        }
      });
      if (ok) return true;
    }
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(state));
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
  await saveAppState(fresh);
  return fresh;
}
