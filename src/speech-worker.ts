import { env } from "yap-vendor/transformers";
import "../../obsidian/src/speech-worker-entry";

// Zotero's plugin windows run with the app's own rights. There the browser cache the library uses by default brings
// Zotero down, so the model's files are kept in a small database of the plugin instead.
const DB = "yap-zotero-models";
const STORE = "files";

function files<T>(mode: IDBTransactionMode, use: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(DB, 1);
    open.onupgradeneeded = () => open.result.createObjectStore(STORE);
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction(STORE, mode);
      const req = use(tx.objectStore(STORE));
      tx.oncomplete = () => {
        db.close();
        resolve(req.result);
      };
      tx.onerror = tx.onabort = () => {
        db.close();
        reject(tx.error);
      };
    };
  });
}

const address = (request: string | Request) => (typeof request === "string" ? request : request.url);

const settings = env as unknown as Record<string, unknown>;
settings.useBrowserCache = false;
settings.useCustomCache = true;
settings.customCache = {
  async match(request: string | Request): Promise<Response | undefined> {
    const kept = await files<{ bytes: ArrayBuffer; type: string } | undefined>("readonly", (s) => s.get(address(request)));
    if (!kept) return undefined;
    return new Response(kept.bytes, {
      headers: { "Content-Type": kept.type, "Content-Length": String(kept.bytes.byteLength) },
    });
  },
  async put(request: string | Request, response: Response): Promise<void> {
    const bytes = await response.arrayBuffer();
    const type = response.headers.get("Content-Type") ?? "application/octet-stream";
    await files("readwrite", (s) => s.put({ bytes, type }, address(request)));
  },
};
