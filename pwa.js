// PWA: service worker registration + "Install app" button for Chrome.
(function () {
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("./sw.js").catch(function (e) {
        console.warn("Service worker registration failed:", e);
      });
    });
  }

  var deferredPrompt = null;
  var btn = null;

  function isInstalled() {
    return window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  }

  function makeButton() {
    if (btn || isInstalled()) return;
    btn = document.createElement("button");
    btn.type = "button";
    btn.id = "pwaInstallBtn";
    btn.textContent = "⬇ Install app";
    btn.setAttribute("aria-label", "Install MoneyPilot app");
    btn.style.cssText =
      "position:fixed;right:16px;bottom:88px;z-index:9999;padding:10px 16px;border:0;border-radius:999px;" +
      "background:#10231f;color:#f8fffb;font:600 14px Inter,system-ui,sans-serif;" +
      "box-shadow:0 6px 20px rgba(0,0,0,.25);cursor:pointer;";
    btn.addEventListener("click", function () {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      deferredPrompt.userChoice.finally(function () {
        deferredPrompt = null;
        removeButton();
      });
    });
    document.body.appendChild(btn);
  }

  function removeButton() {
    if (btn && btn.parentNode) btn.parentNode.removeChild(btn);
    btn = null;
  }

  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();
    deferredPrompt = e;
    if (document.body) makeButton();
    else document.addEventListener("DOMContentLoaded", makeButton);
  });

  window.addEventListener("appinstalled", function () {
    deferredPrompt = null;
    removeButton();
  });
})();
