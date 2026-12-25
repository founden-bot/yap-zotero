/* global Zotero, Services, YapZotero */
var YapZotero;

function install() {}

async function startup({ id, version, rootURI }) {
  Services.scriptloader.loadSubScript(rootURI + "yap-zotero.js");
  YapZotero.init({ id, version, rootURI });
  YapZotero.addToAllWindows();
}

function onMainWindowLoad({ window }) {
  if (typeof YapZotero !== "undefined") {
    YapZotero.addToWindow(window);
  }
}

function onMainWindowUnload({ window }) {
  if (typeof YapZotero !== "undefined") {
    YapZotero.removeFromWindow(window);
  }
}

function shutdown() {
  if (typeof YapZotero !== "undefined") {
    YapZotero.removeFromAllWindows();
    YapZotero = undefined;
  }
}

function uninstall() {}
