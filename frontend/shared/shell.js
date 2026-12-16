/* ---- Per-account cart + wishlist: each user gets their own data, saved when they leave and restored when they return ---- */
(function () {
  "use strict";
  var KEYS = ["gouri_cart", "gouri_wishlist", "gouri_discount", "gouri_last_order"];
  try {
    var raw = localStorage.getItem("gouri_auth") || sessionStorage.getItem("gouri_auth");
    var s = raw ? JSON.parse(raw) : null;
    var cur = s && s.token && s.user ? String(s.user.id || s.user.email).toLowerCase() : "guest";
    var owner = localStorage.getItem("gouri_data_owner");
    if (owner === null) { localStorage.setItem("gouri_data_owner", cur); return; }
    if (owner === cur) return;
    // Save the previous owner's data, then load the new owner's (empty if first time)
    var saved = {};
    KEYS.forEach(function (k) { var v = localStorage.getItem(k); if (v !== null) saved[k] = v; });
    localStorage.setItem("gouri_data_" + owner, JSON.stringify(saved));
    var next = JSON.parse(localStorage.getItem("gouri_data_" + cur) || "{}");
    KEYS.forEach(function (k) {
      if (next[k] !== undefined) localStorage.setItem(k, next[k]); else localStorage.removeItem(k);
    });
    localStorage.setItem("gouri_data_owner", cur);
  } catch (e) { /* storage blocked: leave as is */ }
})();

/* GOURI shared shell — keeps the cart + wishlist badges identical on every page. */
(function () {
  "use strict";
  function read(key) {
    try { var v = JSON.parse(localStorage.getItem(key)); return Array.isArray(v) ? v : []; } catch (e) { return []; }
  }
  function refresh() {
    var cart = read("gouri_cart").reduce(function (s, i) {
      return s + (Math.floor(Number(i && (i.quantity != null ? i.quantity : i.qty))) || 1);
    }, 0);
    var wish = read("gouri_wishlist").length;
    document.querySelectorAll("[data-badge]").forEach(function (el) {
      var n = el.getAttribute("data-badge") === "cart" ? cart : wish;
      el.textContent = n;
      el.hidden = n === 0;
    });
  }
  refresh();
  window.addEventListener("storage", refresh);
  window.addEventListener("pageshow", refresh);
  // Pages call this after they change the cart/wishlist in the same tab
  window.GouriShell = { refresh: refresh };
})();

(function () {
  "use strict";
  /* ---- Login session (saved by auth.js as "gouri_auth") ---- */
  function getSession() {
    try {
      var raw = localStorage.getItem("gouri_auth") || sessionStorage.getItem("gouri_auth");
      var s = raw ? JSON.parse(raw) : null;
      return s && s.token && s.user ? s : null;
    } catch (e) { return null; }
  }
  function logout() {
    localStorage.removeItem("gouri_auth");
    sessionStorage.removeItem("gouri_auth");
    location.href = "../home/index.html";
  }
  function goToLogin() {
    var here = location.pathname.split("/").slice(-2).join("/") + location.search;
    location.href = "../auth/login.html?redirect=back&need=login&from=" + encodeURIComponent("../" + here);
  }
  /* ---- Manager: the account registered with this email (front-end check only) ---- */
  var MANAGER_EMAIL = "manager@gouri.com";
  function isManager() {
    var s = getSession();
    return !!s && String(s.user.email || "").toLowerCase() === MANAGER_EMAIL;
  }
  function blockManager() {
    alert("You are signed in as the manager. Please sign in as a customer to use the cart, wishlist and reviews.");
    location.href = "../manage/manage.html";
  }
  window.GouriAuth = { getSession: getSession, logout: logout, requireLogin: goToLogin, isManager: isManager };

  /* ---- Page guards: customer pages are closed to the manager, Manage is closed to everyone else ---- */
  if (isManager() && /\/(wishlist|cart|checkout)\//.test(location.pathname)) {
    blockManager();
  } else if (!isManager() && /\/manage\//.test(location.pathname)) {
    location.replace("../auth/login.html?need=manager");
  }

  /* ---- Navbar: Login button for visitors, "Hi, name" + Logout for members ---- */
  document.addEventListener("DOMContentLoaded", function () {
    var s = getSession();
    if (!s) return;
    var first = String(s.user.name || "").trim().split(/\s+/)[0] || "there";
    // Manage link for the manager only (the landing page has no .gs-links, so it stays like Figma)
    var links = document.querySelector(".gs-links");
    if (isManager() && links) {
      var manage = document.createElement("a");
      manage.href = "../manage/manage.html";
      manage.textContent = "Manage";
      links.appendChild(manage);
    }
    document.querySelectorAll('a[href$="auth/login.html"]').forEach(function (a) {
      var inHeader = a.classList.contains("gs-login") || a.classList.contains("nav-button");
      a.removeAttribute("href");
      a.style.cursor = "pointer";
      a.addEventListener("click", function (e) { e.preventDefault(); logout(); });
      if (inHeader) {
        a.textContent = "Logout";
        var hello = document.createElement("span");
        hello.className = "gs-hello";
        hello.textContent = "Hi, " + first;
        a.parentNode.insertBefore(hello, a);
      } else {
        // footer / mobile bar link: keep the icon, change the word
        var last = a.lastChild;
        if (last && last.nodeType === 3) last.textContent = "Logout";
      }
    });
  });

  /* ---- Gate: cart / wishlist / review actions need a logged-in user ---- */
  var GATED = ['.add-btn', '.round-btn.wish', '[data-action="quick-add"]', '[data-action="bag"]',
    '#pickAdd', '#pickWish', '#addBtn', '#wishBtn', '#buyNowBtn', '#addAllBtn'].join(",");
  document.addEventListener("click", function (e) {
    var hit = e.target.closest && e.target.closest(GATED);
    if (!hit || (getSession() && !isManager())) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (isManager()) blockManager(); else goToLogin();
  }, true);
  document.addEventListener("submit", function (e) {
    if (e.target && e.target.id === "rvForm" && (!getSession() || isManager())) {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (isManager()) blockManager(); else goToLogin();
    }
  }, true);
})();
