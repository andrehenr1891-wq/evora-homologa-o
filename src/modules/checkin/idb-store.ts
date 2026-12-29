import type { OfflineCheckinQueueItem, OfflineRosterEntry } from "@/modules/checkin/offline";

const DB_NAME = "evora-field-checkin-db";
const DB_VERSION = 1;
const STORE_ROSTERS = "rosters";
const STORE_QUEUES = "queues";

function openCheckinDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_ROSTERS)) {
        db.createObjectStore(STORE_ROSTERS);
      }
      if (!db.objectStoreNames.contains(STORE_QUEUES)) {
        db.createObjectStore(STORE_QUEUES);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("Failed to open IndexedDB"));
  });
}

async function idbGet<T>(storeName: string, key: string): Promise<T | null> {
  const db = await openCheckinDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readonly");
    const store = tx.objectStore(storeName);
    const req = store.get(key);
    req.onsuccess = () => resolve((req.result as T | undefined) ?? null);
    req.onerror = () => reject(req.error ?? new Error("IndexedDB read error"));
  });
}

async function idbPut<T>(storeName: string, key: string, value: T): Promise<void> {
  const db = await openCheckinDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readwrite");
    const store = tx.objectStore(storeName);
    store.put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("IndexedDB write error"));
  });
}

async function idbDelete(storeName: string, key: string): Promise<void> {
  const db = await openCheckinDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readwrite");
    const store = tx.objectStore(storeName);
    store.delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("IndexedDB delete error"));
  });
}

export async function loadOfflineRoster(eventId: string): Promise<OfflineRosterEntry[]> {
  try {
    const idbData = await idbGet<OfflineRosterEntry[]>(STORE_ROSTERS, eventId);
    if (idbData) return idbData;
  } catch {
    // Fallback to localStorage
  }
  try {
    const raw = localStorage.getItem(`evora_roster_${eventId}`);
    return raw ? (JSON.parse(raw) as OfflineRosterEntry[]) : [];
  } catch {
    return [];
  }
}

export async function saveOfflineRoster(
  eventId: string,
  roster: OfflineRosterEntry[],
): Promise<void> {
  try {
    await idbPut(STORE_ROSTERS, eventId, roster);
  } catch {
    // Fallback to localStorage
  }
  try {
    localStorage.setItem(`evora_roster_${eventId}`, JSON.stringify(roster));
  } catch {
    // Ignore storage quota errors
  }
}

export async function loadOfflineQueue(eventId: string): Promise<OfflineCheckinQueueItem[]> {
  try {
    const idbData = await idbGet<OfflineCheckinQueueItem[]>(STORE_QUEUES, eventId);
    if (idbData) return idbData;
  } catch {
    // Fallback to localStorage
  }
  try {
    const raw = localStorage.getItem(`evora_queue_${eventId}`);
    return raw ? (JSON.parse(raw) as OfflineCheckinQueueItem[]) : [];
  } catch {
    return [];
  }
}

export async function saveOfflineQueue(
  eventId: string,
  queue: OfflineCheckinQueueItem[],
): Promise<void> {
  try {
    await idbPut(STORE_QUEUES, eventId, queue);
  } catch {
    // Fallback to localStorage
  }
  try {
    localStorage.setItem(`evora_queue_${eventId}`, JSON.stringify(queue));
  } catch {
    // Ignore storage quota errors
  }
}

export async function clearOfflineQueue(eventId: string): Promise<void> {
  try {
    await idbDelete(STORE_QUEUES, eventId);
  } catch {
    // Ignore
  }
  try {
    localStorage.removeItem(`evora_queue_${eventId}`);
  } catch {
    // Ignore
  }
}
