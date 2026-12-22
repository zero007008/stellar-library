const DB_NAME = 'stellar-library';
const STORE = 'downloads';
const DB_VERSION = 1;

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

export async function saveBookOffline(bookId, fileUrl, fileName) {
  const response = await fetch(fileUrl);
  if (!response.ok) throw new Error('Could not download this book.');
  const blob = await response.blob();
  const db = await openDb();
  await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put({ bookId, fileName, blob, savedAt: Date.now() });
    tx.oncomplete = resolve; tx.onerror = () => reject(tx.error);
  });
  return blob.size;
}

export async function getOfflineBook(bookId) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly');
    const request = tx.objectStore(STORE).get(bookId);
    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error);
  });
}

export async function removeOfflineBook(bookId) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).delete(bookId);
    tx.oncomplete = resolve; tx.onerror = () => reject(tx.error);
  });
}