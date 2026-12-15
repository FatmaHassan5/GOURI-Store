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
