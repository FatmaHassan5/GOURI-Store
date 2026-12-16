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
  window.GouriAuth = { getSession: getSession, logout: logout, requireLogin: goToLogin };

  /* ---- Navbar: Login button for visitors, "Hi, name" + Logout for members ---- */
  document.addEventListener("DOMContentLoaded", function () {
    var s = getSession();
    if (!s) return;
    var first = String(s.user.name || "").trim().split(/\s+/)[0] || "there";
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
    if (!hit || getSession()) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    goToLogin();
  }, true);
  document.addEventListener("submit", function (e) {
    if (e.target && e.target.id === "rvForm" && !getSession()) {
      e.preventDefault();
      e.stopImmediatePropagation();
      goToLogin();
    }
  }, true);
})();
