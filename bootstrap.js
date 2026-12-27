/* global Components, Services, YapZotero */
var YapZotero;
/** Zotero opens a plugin's page as a window only from a registered chrome:// address: from the package itself it stays empty. */
var yapChrome = null;

function install() {}

async function startup({ id, version, rootURI }) {
  const startupService = Components.classes["@mozilla.org/addons/addon-manager-startup;1"].getService(
    Components.interfaces.amIAddonManagerStartup
  );
  yapChrome = startupService.registerChrome(Services.io.newURI(rootURI + "manifest.json"), [
    ["content", "yap-zotero", "content/"],
  ]);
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
  if (yapChrome) {
    yapChrome.destruct();
    yapChrome = null;
  }
}

function uninstall() {}
