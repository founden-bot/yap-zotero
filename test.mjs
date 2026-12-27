#!/usr/bin/env node
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const manifest = JSON.parse(fs.readFileSync(path.join(here, "manifest.json"), "utf8"));

assert.equal(manifest.manifest_version, 2);
assert.equal(manifest.applications.zotero.id, "yap-zotero@yapapp.cc");
assert.match(manifest.version, /^\d+\.\d+\.\d+$/);
const panelHtml = fs.readFileSync(path.join(here, "content/panel.html"), "utf8");
assert.ok(panelHtml.includes('id="refresh-btn"'), "panel.html must include Refresh licence button");
assert.ok(fs.existsSync(path.join(here, `yap-zotero-${manifest.version}.xpi`)), "Built .xpi must exist");

// Simulate Zotero 7/8/9/10 bootstrap.js + yap-zotero.js lifecycle
const appended = [];
const savedNotes = [];
let openedDialog = null;

const makeEl = (tag) => ({
  tag,
  id: "",
  attrs: {},
  listeners: {},
  setAttribute(k, v) { this.attrs[k] = v; },
  addEventListener(ev, fn) { this.listeners[ev] = fn; },
  remove() {},
});

const toolsPopup = { appendChild(el) { appended.push(["tools", el]); } };
const itemMenu = { appendChild(el) { appended.push(["item", el]); } };

const mockWin = {
  ZoteroPane: {
    getSelectedLibraryID: () => 1,
    getSelectedItems: () => [
      {
        id: 42,
        libraryID: 1,
        isRegularItem: () => true,
        getField: (f) => (f === "title" ? "Attention Is All You Need" : ""),
        getCreators: () => [{ firstName: "Ashish", lastName: "Vaswani" }],
        getTags: () => [{ tag: "Transformers" }],
      },
    ],
  },
  document: {
    getElementById(id) {
      if (id === "menu_ToolsPopup") return toolsPopup;
      if (id === "zotero-itemmenu") return itemMenu;
      return null;
    },
    createXULElement: makeEl,
  },
  openDialog(url, name, features, bridge) {
    openedDialog = { url, name, features, bridge };
  },
};

class MockZoteroItem {
  constructor(type) { this.type = type; this.note = ""; }
  setNote(html) { this.note = html; }
  async saveTx() { savedNotes.push(this); return 9001; }
}

const prefs = new Map();
const chromeEntries = [];
const sandbox = {
  Zotero: {
    debug() {},
    getMainWindows: () => [mockWin],
    Item: MockZoteroItem,
    launchURL() {},
    isMac: false,
    Prefs: { get: (k) => prefs.get(k), set: (k, v) => prefs.set(k, v) },
  },
  Components: {
    classes: {
      "@mozilla.org/addons/addon-manager-startup;1": {
        getService: () => ({
          registerChrome: (uri, entries) => {
            chromeEntries.push(...entries);
            return { destruct: () => chromeEntries.splice(0) };
          },
        }),
      },
    },
    interfaces: { amIAddonManagerStartup: {} },
  },
  Services: {
    io: { newURI: (u) => u },
    scriptloader: {
      loadSubScript(uri) {
        const file = uri.replace("chrome://yap/", "");
        vm.runInContext(fs.readFileSync(path.join(here, file), "utf8"), ctx);
      },
    },
  },
};

const ctx = vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(here, "bootstrap.js"), "utf8"), ctx);

await sandbox.startup({ id: manifest.applications.zotero.id, version: manifest.version, rootURI: "chrome://yap/" });
assert.equal(appended.length, 3, "Expected 2 Tools menu items + 1 Item context menu item");

// Trigger the item context menu action and verify bridge + Zotero note creation
const itemAction = appended.find(([where]) => where === "item")[1];
itemAction.listeners.command();
assert.ok(openedDialog, "Expected openDialog to be called");
// A plugin page opens only from a registered chrome:// address, and settings live in Zotero's preferences.
assert.deepEqual([...chromeEntries[0]], ["content", "yap-zotero", "content/"]);
assert.equal(openedDialog.url, "chrome://yap-zotero/content/panel.html");
assert.equal(openedDialog.bridge.canRecord, true);
openedDialog.bridge.saveState('{"language":"nl"}');
assert.equal(openedDialog.bridge.loadState(), '{"language":"nl"}');
assert.equal(openedDialog.bridge.itemTitle, "Attention Is All You Need");
assert.ok(openedDialog.bridge.vocabulary.includes("Vaswani"));
assert.ok(openedDialog.bridge.vocabulary.includes("Transformers"));

const noteId = await openedDialog.bridge.saveNote("<p>Spoken research note.</p>");
assert.equal(noteId, 9001);
assert.equal(savedNotes.length, 1);
assert.equal(savedNotes[0].parentID, 42);
assert.match(savedNotes[0].note, /Spoken research note\./);

sandbox.shutdown();
assert.equal(sandbox.YapZotero, undefined);
assert.equal(chromeEntries.length, 0);

console.log("All yap-zotero bootstrap, Zotero note API, and vocabulary tests passed.");
