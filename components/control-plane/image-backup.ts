// Images added to an unsaved post, kept in IndexedDB so they survive a closed tab.
// (The text backup is in localStorage, which is too small for pictures.)

const STORE = "images";

export type BackedUpImage = { path: string; blob: Blob };

function withStore<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const opening = indexedDB.open("cp-backup", 1);
    opening.onupgradeneeded = () => opening.result.createObjectStore(STORE, { keyPath: "path" });
    opening.onerror = () => reject(opening.error);
    opening.onsuccess = () => {
      const db = opening.result;
      const transaction = db.transaction(STORE, mode);
      const request = work(transaction.objectStore(STORE));
      transaction.oncomplete = () => {
        db.close();
        resolve(request.result);
      };
      transaction.onabort = () => {
        db.close();
        reject(transaction.error);
      };
    };
  });
}

export const backUpImage = ({ path, blob }: BackedUpImage) => withStore("readwrite", (store) => store.put({ path, blob }));
export const backedUpImages = () => withStore<BackedUpImage[]>("readonly", (store) => store.getAll());
export const clearImageBackup = () => withStore("readwrite", (store) => store.clear());
