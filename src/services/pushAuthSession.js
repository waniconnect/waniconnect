/**
 * Legacy IndexedDB mirror for SW (Phase 5: JWT no longer stored).
 * Kept so logout can wipe any pre-migration token blobs.
 */
const DB_NAME = 'wani-push-auth';
const DB_VERSION = 1;
const STORE = 'session';
const KEY = 'current';

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('indexedDB open failed'));
  });
}

/** Phase 5: do not persist JWT; clear leftover sessions. profileId is unused by SW now. */
export async function syncPushAuthSession() {
  return clearPushAuthSession();
}

export async function clearPushAuthSession() {
  if (typeof indexedDB === 'undefined') return;
  const db = await openDb();
  try {
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).delete(KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('indexedDB write failed'));
    });
  } finally {
    db.close();
  }
}
