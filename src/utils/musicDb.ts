import { StoredTrack, TrackMeta } from '../types';

const DB_NAME = 'moling_music_library_v1';
const DB_VERSION = 1;
const STORE_NAME = 'tracks';

function openMusicDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('order', 'order', { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export function stripExtension(fileName: string): string {
  return fileName.replace(/\.(mp3|m4a|ogg|wav|flac|aac|webm)$/i, '').trim() || fileName;
}

export function readAudioDuration(file: Blob): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const audio = new Audio();
    audio.preload = 'metadata';
    const cleanup = () => {
      audio.src = '';
      URL.revokeObjectURL(url);
    };
    const timer = window.setTimeout(() => {
      cleanup();
      resolve(0);
    }, 5000);
    audio.onloadedmetadata = () => {
      window.clearTimeout(timer);
      const dur = Number.isFinite(audio.duration) ? audio.duration : 0;
      cleanup();
      resolve(dur);
    };
    audio.onerror = () => {
      window.clearTimeout(timer);
      cleanup();
      resolve(0);
    };
    audio.src = url;
  });
}

export async function getAllTrackMeta(): Promise<TrackMeta[]> {
  const db = await openMusicDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.getAll();
    req.onsuccess = () => {
      const items = (req.result as StoredTrack[]).map(
        ({ id, title, fileName, mimeType, duration, order, addedAt }) => ({
          id,
          title,
          fileName,
          mimeType,
          duration,
          order,
          addedAt,
        })
      );
      items.sort((a, b) => a.order - b.order || a.addedAt - b.addedAt);
      resolve(items);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function getTrackBlob(id: string): Promise<Blob | null> {
  const db = await openMusicDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.get(id);
    req.onsuccess = () => {
      const record = req.result as StoredTrack | undefined;
      resolve(record?.blob ?? null);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function addTrackFiles(files: File[], startOrder: number): Promise<TrackMeta[]> {
  const prepared: StoredTrack[] = [];
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const duration = await readAudioDuration(file);
    prepared.push({
      id: `trk_${Date.now()}_${Math.random().toString(36).slice(2, 9)}_${i}`,
      title: stripExtension(file.name),
      fileName: file.name,
      mimeType: file.type || 'audio/mpeg',
      duration,
      order: startOrder + i,
      addedAt: Date.now() + i,
      blob: file,
    });
  }

  const db = await openMusicDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    for (const track of prepared) {
      store.put(track);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });

  return prepared.map(({ id, title, fileName, mimeType, duration, order, addedAt }) => ({
    id,
    title,
    fileName,
    mimeType,
    duration,
    order,
    addedAt,
  }));
}

export async function deleteTrackById(id: string): Promise<void> {
  const db = await openMusicDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function saveTrackOrder(orderedIds: string[]): Promise<void> {
  const db = await openMusicDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    orderedIds.forEach((id, idx) => {
      const req = store.get(id);
      req.onsuccess = () => {
        const record = req.result as StoredTrack | undefined;
        if (record) {
          record.order = idx;
          store.put(record);
        }
      };
    });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
