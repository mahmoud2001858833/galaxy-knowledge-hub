import { readImage } from '../shared/imageFile';

/**
 * Small IndexedDB wrapper for SketchbookLab pictures (scaled to max 1000 px on the student's device).
 */

const DB_NAME = 'afaq-btec-sketchbook';
const STORE_NAME = 'images';
const DB_VERSION = 1;

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('المتصفح لا يدعم تخزين IndexedDB للصور.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(new Error('تعذّر فتح مخزن الصور المحلي في المتصفح.'));
  });
}

export async function saveImage(id: string, dataUrl: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(dataUrl, id);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(new Error('تعذّر حفظ الصورة محليا.'));
    };
  });
}

export async function getImage(id: string): Promise<string | null> {
  const db = await openDb();
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get(id);
    req.onsuccess = () => {
      db.close();
      resolve(typeof req.result === 'string' ? req.result : null);
    };
    req.onerror = () => {
      db.close();
      resolve(null);
    };
  });
}

export async function getImages(ids: string[]): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  if (ids.length === 0) return out;
  try {
    const db = await openDb();
    await Promise.all(
      ids.map(
        (id) =>
          new Promise<void>((resolve) => {
            const tx = db.transaction(STORE_NAME, 'readonly');
            const req = tx.objectStore(STORE_NAME).get(id);
            req.onsuccess = () => {
              if (typeof req.result === 'string') out[id] = req.result;
              resolve();
            };
            req.onerror = () => resolve();
          }),
      ),
    );
    db.close();
  } catch {
    // IndexedDB unavailable: return empty map gracefully
  }
  return out;
}

export async function deleteImage(id: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    });
  } catch {
    // ignore cleanup failure
  }
}

/** Reads an uploaded file, scales it down to max 1000 px, compresses as JPEG, and saves into IndexedDB. */
export async function importImageFile(file: File): Promise<{ id: string; dataUrl: string }> {
  const canvas = await readImage(file, 1000);
  const dataUrl = canvas.toDataURL('image/jpeg', 0.84);
  const id = `img-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  await saveImage(id, dataUrl);
  return { id, dataUrl };
}
