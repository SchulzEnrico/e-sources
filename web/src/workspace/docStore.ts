/**
 * V189 (F-248/F-148, W3): Inhalt der Dokumente – nur auf diesem Gerät, in der Datenbank des Browsers (IndexedDB
 * `esource.docs`), getrennt von der Arbeitsfläche. `Workspace.docs` kennt nur den Verweis (Id = Schlüssel hier).
 * Muster wie `audioStore.ts`. Ohne IndexedDB (z. B. privater Modus mancher Browser) gibt es eine Meldung am Ort.
 */
import { asGuest } from './guestMode';
import { GUEST_TEXT } from './terms';

const DB = 'esource.docs';
const STORE = 'files';

export interface StoredDoc {
  id: string;
  blob: Blob;
  name: string;
  mime: string;
  /** abgelegt (ms seit 1970) */
  at: number;
  /** V190 (D2, W23): Zugang zur Originaldatei (File System Access, Chrome/Edge) – nur auf diesem Gerät */
  handle?: unknown;
}

let opening: Promise<IDBDatabase> | null = null;
function db(): Promise<IDBDatabase> {
  if (opening) return opening;
  opening = new Promise<IDBDatabase>((ok, fail) => {
    if (typeof indexedDB === 'undefined') return fail(new Error(asGuest() ? GUEST_TEXT.storeOff : 'IndexedDB fehlt'));
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => {
      if (!r.result.objectStoreNames.contains(STORE)) r.result.createObjectStore(STORE, { keyPath: 'id' });
    };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => fail(r.error ?? new Error('IndexedDB'));
  });
  opening.catch(() => (opening = null));
  return opening;
}

function run<T>(mode: IDBTransactionMode, work: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return db().then(
    (d) =>
      new Promise<T>((ok, fail) => {
        const tx = d.transaction(STORE, mode);
        const req = work(tx.objectStore(STORE));
        tx.oncomplete = () => ok(req.result);
        tx.onerror = () => fail(tx.error ?? new Error('IndexedDB'));
        tx.onabort = () => fail(tx.error ?? new Error('IndexedDB'));
      }),
  );
}

export const putDoc = (d: StoredDoc) => run('readwrite', (s) => s.put(d)).then(() => true, () => false);
export const getDoc = (id: string) => run<StoredDoc | undefined>('readonly', (s) => s.get(id) as IDBRequest<StoredDoc | undefined>).catch(() => undefined);
export const delDoc = (id: string) => run('readwrite', (s) => s.delete(id)).then(() => true, () => false);
