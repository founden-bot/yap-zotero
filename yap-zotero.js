/* global Zotero */
var YapZotero = {
  id: null,
  version: null,
  rootURI: null,
  initialized: false,
  addedElementIDs: [],

  init({ id, version, rootURI }) {
    if (this.initialized) return;
    this.id = id;
    this.version = version;
    this.rootURI = rootURI;
    this.initialized = true;
  },

  log(msg) {
    if (typeof Zotero !== "undefined" && typeof Zotero.debug === "function") {
      Zotero.debug("Yap for Zotero: " + msg);
    }
  },

  storeAddedElement(elem) {
    if (elem && elem.id && !this.addedElementIDs.includes(elem.id)) {
      this.addedElementIDs.push(elem.id);
    }
  },

  addToWindow(window) {
    const doc = window.document;
    if (!doc) return;

    const createItem = (id, label, onCommand) => {
      const existing = doc.getElementById(id);
      if (existing) existing.remove();
      const el =
        typeof doc.createXULElement === "function"
          ? doc.createXULElement("menuitem")
          : doc.createElement("menuitem");
      el.id = id;
      el.setAttribute("label", label);
      el.addEventListener("command", onCommand);
      this.storeAddedElement(el);
      return el;
    };

    const toolsMenu = doc.getElementById("menu_ToolsPopup");
    if (toolsMenu) {
      // Zotero for Mac cannot use the microphone: there the plugin turns recordings into notes.
      if (!Zotero.isMac) toolsMenu.appendChild(
        createItem("yap-zotero-tools-dictate", "Yap: Offline Voice Dictation...", () => {
          this.openPanel(window, "dictate");
        })
      );
      toolsMenu.appendChild(
        createItem("yap-zotero-tools-audio", "Yap: Transcribe Audio File (Offline)...", () => {
          this.openPanel(window, "audio");
        })
      );
    }

    const itemMenu = doc.getElementById("zotero-itemmenu");
    if (itemMenu) {
      itemMenu.appendChild(
        createItem(
          "yap-zotero-item-dictate",
          Zotero.isMac ? "Transcribe a Recording into a Note with Yap..." : "Dictate Note with Yap (Offline)...",
          () => {
            this.openPanel(window, Zotero.isMac ? "audio" : "dictate");
          }
        )
      );
    }
  },

  addToAllWindows() {
    if (typeof Zotero === "undefined" || typeof Zotero.getMainWindows !== "function") return;
    for (const win of Zotero.getMainWindows()) {
      if (win && win.ZoteroPane) this.addToWindow(win);
    }
  },

  removeFromWindow(window) {
    const doc = window && window.document;
    if (!doc) return;
    for (const id of this.addedElementIDs) {
      const el = doc.getElementById(id);
      if (el && typeof el.remove === "function") el.remove();
    }
  },

  removeFromAllWindows() {
    if (typeof Zotero === "undefined" || typeof Zotero.getMainWindows !== "function") return;
    for (const win of Zotero.getMainWindows()) {
      if (win) this.removeFromWindow(win);
    }
  },

  collectSelectedContext(window) {
    const pane = window && window.ZoteroPane;
    const selected = pane && typeof pane.getSelectedItems === "function" ? pane.getSelectedItems() : [];
    const item = Array.isArray(selected) && selected.length ? selected[0] : null;
    if (!item) {
      return {
        parentItemID: null,
        libraryID: pane && typeof pane.getSelectedLibraryID === "function" ? pane.getSelectedLibraryID() : 1,
        itemTitle: "",
        vocabulary: [],
      };
    }

    const parentItem =
      typeof item.isRegularItem === "function" && !item.isRegularItem() && item.parentItem
        ? item.parentItem
        : item;
    const title = typeof parentItem.getField === "function" ? String(parentItem.getField("title") || "") : "";
    const creators = typeof parentItem.getCreators === "function" ? parentItem.getCreators() : [];
    const tags = typeof parentItem.getTags === "function" ? parentItem.getTags() : [];

    const vocab = [];
    if (title) vocab.push(title);
    for (const c of Array.isArray(creators) ? creators : []) {
      if (c && c.lastName) vocab.push(String(c.lastName));
      if (c && c.firstName && c.lastName) vocab.push(`${c.firstName} ${c.lastName}`);
    }
    for (const t of Array.isArray(tags) ? tags : []) {
      if (t && t.tag) vocab.push(String(t.tag));
    }

    return {
      parentItemID: parentItem.id || null,
      libraryID: parentItem.libraryID || 1,
      itemTitle: title,
      vocabulary: vocab.slice(0, 60),
    };
  },

  async saveNoteToZotero(ctx, htmlBody) {
    if (typeof Zotero === "undefined" || typeof Zotero.Item !== "function") {
      throw new Error("Zotero note API is not available in this window.");
    }
    const note = new Zotero.Item("note");
    note.libraryID = ctx.libraryID || 1;
    if (ctx.parentItemID) {
      note.parentID = ctx.parentItemID;
    }
    note.setNote(htmlBody);
    const noteID = await note.saveTx();
    this.log("Saved dictated note id=" + noteID);
    return noteID;
  },

  openPanel(window, mode) {
    const ctx = this.collectSelectedContext(window);
    const bridge = {
      mode: mode || "dictate",
      version: this.version || "1.0.0",
      itemTitle: ctx.itemTitle,
      vocabulary: ctx.vocabulary,
      saveNote: async (htmlBody) => this.saveNoteToZotero(ctx, htmlBody),
      canRecord: !Zotero.isMac,
      loadState: () => String(Zotero.Prefs.get("extensions.yap-zotero.state", true) || ""),
      saveState: (json) => Zotero.Prefs.set("extensions.yap-zotero.state", String(json), true),
      openExternal: (url) => {
        if (typeof Zotero !== "undefined" && typeof Zotero.launchURL === "function") {
          Zotero.launchURL(url);
        } else if (window && typeof window.open === "function") {
          window.open(url, "_blank", "noopener,noreferrer");
        }
      },
    };
    window.openDialog(
      "chrome://yap-zotero/content/panel.html",
      "yap-zotero-panel",
      "chrome,dialog=no,resizable=yes,centerscreen,width=700,height=680",
      bridge
    );
  },
};
