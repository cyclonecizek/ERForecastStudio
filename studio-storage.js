// The two GitHub Pages projects share an origin. Keep each studio's drafts independent.
const studioStorage = (() => {
  const prefix = "er-forecast-studio/";
  const keys = () => Object.keys(window.localStorage).filter(key => key.startsWith(prefix));
  return {
    get length() { return keys().length; },
    key(i) { return keys()[i]?.slice(prefix.length) ?? null; },
    getItem(key) { return window.localStorage.getItem(prefix + key); },
    setItem(key, value) { window.localStorage.setItem(prefix + key, value); },
    removeItem(key) { window.localStorage.removeItem(prefix + key); }
  };
})();
const draftStore = (() => {
  const unsaved = new Map();
  let lastSaved;
  function status() {
    let box = document.getElementById("studio-save-status");
    if (!document.body) return;
    if (!box) {
      box = document.createElement("aside");
      box.id = "studio-save-status";
      box.setAttribute("role", "status");
      const nav = document.querySelector(".pagenav");
      (nav || document.body).after(box);
    }
    box.textContent = unsaved.size ? "Browser storage failed. Keep this tab open. " : "Saved on this computer at " + lastSaved.toLocaleTimeString();
    box.style.cssText = unsaved.size ? "padding:8px;background:#ffe6b1;color:#302300" : "text-align:right;font:12px system-ui;padding:2px 12px";
    if (!unsaved.size) return;
    const button = document.createElement("button");
    button.textContent = "Download unsaved changes";
    button.onclick = () => {
      const data = Object.fromEntries(unsaved);
      const backup = {kind:"erwx-workspace",version:1,partial:true,tools:["planning","taf","mwp","marine","lmef","exposure","burn"],data};
      const url = URL.createObjectURL(new Blob([JSON.stringify(backup)], {type:"application/json"}));
      const a = document.createElement("a"); a.href = url; a.download = "ER_Workspace_recovery.json"; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    };
    box.append(button);
  }
  return {
    get(key, fallback) {
      try { const raw = unsaved.get(key) ?? studioStorage.getItem(key); return raw == null ? fallback : JSON.parse(raw); }
      catch { return fallback; }
    },
    set(key, value) {
      const raw = JSON.stringify(value);
      try { studioStorage.setItem(key, raw); lastSaved = new Date(); unsaved.delete(key); }
      catch { unsaved.set(key, raw); }
      status();
    }
  };
})();
