/**
 * Mirror JWT into IndexedDB so the service worker can send inline
 * notification replies (SW cannot read localStorage).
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

export async function syncPushAuthSession({ token, profileId } = {}) {
  if (typeof indexedDB === 'undefined') return;
  const db = await openDb();
  try {
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      const store = tx.objectStore(STORE);
      if (!token) {
        store.delete(KEY);
      } else {
        store.put(
          {
            token: String(token),
            profileId: profileId ? String(profileId) : null,
            updatedAt: Date.now(),
          },
          KEY,
        );
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('indexedDB write failed'));
    });
  } finally {
    db.close();
  }
}

export async function clearPushAuthSession() {
  return syncPushAuthSession({ token: null });
}
