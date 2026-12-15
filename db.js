// Tiny IndexedDB wrapper: records + key/value meta. Data stays on the
// phone until synced; nothing here needs a network.

const DB_NAME = "pig_qr_scan";
const DB_VERSION = 1;
let dbp = null;

function open() {
  if (dbp) return dbp;
  dbp = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("records")) {
        const s = db.createObjectStore("records", { keyPath: "id" });
        s.createIndex("sessionId", "sessionId");
      }
      if (!db.objectStoreNames.contains("meta")) {
        db.createObjectStore("meta");
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbp;
}

function tx(store, mode, fn) {
  return open().then(
    (db) =>
      new Promise((resolve, reject) => {
        const t = db.transaction(store, mode);
        const s = t.objectStore(store);
        const out = fn(s);
        t.oncomplete = () => resolve(out && out.result);
        t.onerror = () => reject(t.error);
        t.onabort = () => reject(t.error);
      }),
  );
}

export const putRecord = (r) => tx("records", "readwrite", (s) => s.put(r));
export const allRecords = () => tx("records", "readonly", (s) => s.getAll());
export const getMeta = (k) => tx("meta", "readonly", (s) => s.get(k));
export const setMeta = (k, v) =>
  tx("meta", "readwrite", (s) => s.put(v, k));
export const deleteRecordHard = (id) =>
  tx("records", "readwrite", (s) => s.delete(id));
