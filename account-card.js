// Adds an "Account" card at the top of Settings on mobile screens.
// It only reads the existing login state from the (hidden) sidebar profile
// and triggers the existing login / sign-out button. No app logic is changed.
(function () {
  var style = document.createElement("style");
  style.textContent =
    ".mp-account-card{display:none}" +
    "@media(max-width:900px){.mp-account-card{display:block}}" +
    ".mp-account-row{display:flex;align-items:center;gap:12px;margin:10px 0 14px}" +
    ".mp-account-avatar{width:46px;height:46px;border-radius:50%;overflow:hidden;display:grid;place-items:center;" +
    "background:#194a2a;color:#70ed91;font-weight:700;font-size:18px;flex:none}" +
    ".mp-account-avatar img{width:100%;height:100%;object-fit:cover}" +
    ".mp-account-copy{min-width:0}" +
    ".mp-account-copy strong{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}" +
    ".mp-account-copy small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;opacity:.7}";
  document.head.appendChild(style);

  function byId(id) { return document.getElementById(id); }

  function fill(card) {
    var nameEl = byId("sideUserName"), emailEl = byId("sideUserEmail");
    var txtEl = byId("sideAvatarText"), imgEl = byId("sideAvatarImg"), btnEl = byId("sideLocalBtn");
    var signedIn = btnEl && /sign out/i.test(btnEl.textContent || "");

    card.querySelector(".mp-account-name").textContent = nameEl ? nameEl.textContent : "Guest";
    card.querySelector(".mp-account-email").textContent = emailEl ? emailEl.textContent : "Stored in this browser";

    var av = card.querySelector(".mp-account-avatar");
    av.textContent = "";
    if (imgEl && !imgEl.hidden && imgEl.getAttribute("src")) {
      var img = document.createElement("img");
      img.alt = "";
      img.src = imgEl.getAttribute("src");
      av.appendChild(img);
    } else {
      av.textContent = txtEl ? txtEl.textContent : "G";
    }

    var btn = card.querySelector(".mp-account-btn");
    btn.textContent = signedIn ? "Sign out" : "Login with Google";
    btn.className = "mp-account-btn full " + (signedIn ? "danger" : "primary");
  }

  function build() {
    var card = document.createElement("div");
    card.className = "card settings-card mp-account-card";
    card.innerHTML =
      '<div class="settings-card-head"><div><span class="eyebrow">ACCOUNT</span><h2>Your Account</h2></div></div>' +
      '<div class="mp-account-row"><div class="mp-account-avatar"></div>' +
      '<div class="mp-account-copy"><strong class="mp-account-name"></strong><small class="mp-account-email"></small></div></div>' +
      '<button type="button" class="mp-account-btn"></button>';
    card.querySelector(".mp-account-btn").addEventListener("click", function () {
      var side = byId("sideLocalBtn");
      if (side) side.click();
    });
    return card;
  }

  var busy = false;
  function sync() {
    if (busy) return;
    busy = true;
    try {
      var page = document.querySelector(".settings-page");
      if (!page) return;
      var card = page.querySelector(".mp-account-card");
      if (!card) { card = build(); page.insertBefore(card, page.firstChild); }
      fill(card);
    } finally { busy = false; }
  }

  function start() {
    var targets = [byId("content"), byId("sideUserName"), byId("sideUserEmail"), byId("sideLocalBtn"), byId("sideAvatarText"), byId("sideAvatarImg")];
    var obs = new MutationObserver(function () { setTimeout(sync, 0); });
    targets.forEach(function (t) {
      if (t) obs.observe(t, { childList: true, subtree: true, characterData: true, attributes: true });
    });
    sync();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
