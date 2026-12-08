import { freshSave, normalizeSave } from "./progress.js";

let database;
let writes = Promise.resolve();
function connect() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("skillverse-local", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("player");
    request.onsuccess = () => {
      request.result.onversionchange = () => request.result.close();
      resolve(request.result);
    };
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error("Close other SkillVerse tabs, then reload to re-enable saving."));
  });
}

export async function load() {
  try {
    database = await connect();
    const stored = await new Promise((resolve, reject) => {
      const request = database.transaction("player").objectStore("player").get("save");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    if (!stored) return { save: freshSave() };
    try { return { save: normalizeSave(stored) }; }
    catch { return { save: freshSave(), warning: "The local save could not be read. A fresh profile is ready. You can restore a backup from Settings." }; }
  } catch {
    return { save: freshSave(), warning: "Browser storage is unavailable. You can play and export a backup from Settings before closing." };
  }
}

export function persist(save) {
  const snapshot = structuredClone(save);
  const write = () => new Promise((resolve, reject) => {
    if (!database) { reject(new Error("Local saving is unavailable.")); return; }
    const transaction = database.transaction("player", "readwrite");
    transaction.objectStore("player").put(snapshot, "save");
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error ?? new Error("The local write was interrupted."));
  });
  writes = writes.then(write, write);
  return writes;
}
