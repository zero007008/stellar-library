const DB_NAME = 'stellar-library';
const STORE = 'downloads';
const DB_VERSION = 2;

function openDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'bookId' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function storageKey(bookId, format='PDF') {
  return bookId + ':' + String(format).toUpperCase();
}

export async function saveBookOffline(bookId, fileUrl, fileName, format='PDF') {
  const response = await fetch(fileUrl);
  if (!response.ok) throw new Error('Could not download this book.');
  const blob = await response.blob();
  const db = await openDb();
  const key = storageKey(bookId, format);
  await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put({ bookId:key, parentBookId:bookId, format:String(format).toUpperCase(), fileName, blob, size:blob.size, savedAt:Date.now() });
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
  return blob.size;
}

export async function getOfflineBook(bookId, format) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly');
    const store = tx.objectStore(STORE);
    const request = format ? store.get(storageKey(bookId, format)) : store.get(storageKey(bookId, 'PDF'));
    request.onsuccess = () => {
      if (request.result) return resolve(request.result);
      if (format) return resolve(null);
      const legacy = store.get(bookId);
      legacy.onsuccess = () => resolve(legacy.result || null);
      legacy.onerror = () => reject(legacy.error);
    };
    request.onerror = () => reject(request.error);
  });
}

export async function removeOfflineBook(bookId, format) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    const store = tx.objectStore(STORE);
    if (format) store.delete(storageKey(bookId, format));
    else {
      store.delete(storageKey(bookId, 'PDF'));
      store.delete(storageKey(bookId, 'EPUB'));
      store.delete(bookId);
    }
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
}

export async function listOfflineBooks() {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly');
    const request = tx.objectStore(STORE).getAll();
    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error);
  });
}