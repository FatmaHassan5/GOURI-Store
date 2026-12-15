/* ============================================================
   GOURI CART — cart.js
   Vanilla JS. No dependencies.

   SHARED DATA CONTRACT (same keys/shape as checkout.js)
   ------------------------------------------------------------
   "gouri_cart"      JSON array of items:
        { id, name, price, quantity,            // required
          variant, image,                       // optional (used by Checkout too)
          category, brand }                     // optional (extra labels, Cart page only)
   "gouri_discount"  JSON { code, amount } — amount is a flat EGP value
                     already resolved HERE. Removed when no code is applied.
   "gouri_theme"     plain string "light" | "dark" (never JSON.parse it)
   "gouri_wishlist"  JSON array (only its length is read, for the header badge)
   "gouri_user"      set by Login/Register when someone signs in

   Items that use `qty` instead of `quantity` are accepted and fixed
   automatically, so a teammate's slip will not break this page.
   ============================================================ */
(function () {
  "use strict";

  /* ---------------------------------------------------------
     CONFIG — change rules here, in one place
  --------------------------------------------------------- */
  const CONFIG = {
    cartKey: "gouri_cart",
    discountKey: "gouri_discount",
    themeKey: "gouri_theme",
    wishlistKey: "gouri_wishlist",
    userKey: "gouri_user",

    // Same money rules as checkout.js, so both pages show the same total.
    // If the team changes them, change BOTH files.
    freeDeliveryThreshold: 1500, // EGP
    flatDeliveryFee: 60, // EGP
    taxRate: 0.072,

    giftThreshold: 2000, // EGP, free gift (Cart banner only)
    maxQty: 10,

    // Set requireLogin to true to ask for sign-in before checkout.
    requireLogin: true,
    loginUrl: "../auth/login.html?redirect=checkout",
    checkoutUrl: "../checkout/checkout.html",
  };

  const PROMO_CODES = {
    ELEGANCE20: { type: "percent", value: 10, label: "10% off" },
  };

  /* ---------------------------------------------------------
     HELPERS
  --------------------------------------------------------- */
  const $ = (id) => document.getElementById(id);
  const round2 = (n) => Math.round(n * 100) / 100;
  const money = (n) => "EGP " + n.toLocaleString("en-US", { maximumFractionDigits: 2 });
  const esc = (s) =>
    String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return fallback;
      const v = JSON.parse(raw);
      return v == null ? fallback : v;
    } catch (err) {
      return fallback;
    }
  }
  function writeJSON(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (err) { /* storage full/blocked */ }
  }

  let cart = [];
  let promo = null; // applied code, or null

  /* ---------------------------------------------------------
     LOAD / SAVE
  --------------------------------------------------------- */
  function normalizeItem(i) {
    if (!i || typeof i !== "object") return null;
    const quantity = Math.floor(Number(i.quantity != null ? i.quantity : i.qty)) || 1;
    const price = Number(i.price);
    if (i.id == null || !i.name || !isFinite(price)) return null; // ignore broken rows
    const item = Object.assign({}, i, {
      id: String(i.id),
      price: price,
      quantity: Math.min(Math.max(quantity, 1), CONFIG.maxQty),
    });
    delete item.qty;
    return item;
  }

  function loadState() {
    let raw = null;
    try { raw = localStorage.getItem(CONFIG.cartKey); } catch (err) { /* ignore */ }

    let parsed = [];
    try { parsed = JSON.parse(raw) || []; } catch (err) { parsed = []; }
    cart = (Array.isArray(parsed) ? parsed : [])
      .map(normalizeItem)
      .filter(Boolean);
    if (raw !== null) writeJSON(CONFIG.cartKey, cart);

    const d = readJSON(CONFIG.discountKey, null);
    promo = d && d.code && PROMO_CODES[String(d.code).toUpperCase()] ? String(d.code).toUpperCase() : null;
  }

  function persist() {
    writeJSON(CONFIG.cartKey, cart);
    // Keep gouri_discount in step with the cart (amount changes with quantity).
    if (promo && cart.length) {
      writeJSON(CONFIG.discountKey, { code: promo, amount: totals().discount });
    } else {
      try { localStorage.removeItem(CONFIG.discountKey); } catch (err) { /* ignore */ }
      if (!cart.length) promo = null;
    }
  }

  /* ---------------------------------------------------------
     TOTALS (same formulas as checkout.js)
  --------------------------------------------------------- */
  function totals() {
    const subtotal = cart.reduce((s, i) => s + i.price * i.quantity, 0);
    let discount = 0;
    if (promo && PROMO_CODES[promo]) {
      const p = PROMO_CODES[promo];
      discount = p.type === "percent" ? round2((subtotal * p.value) / 100) : Math.min(p.value, subtotal);
    }
    const discounted = Math.max(subtotal - discount, 0);
    const delivery = subtotal === 0 ? 0 : subtotal >= CONFIG.freeDeliveryThreshold ? 0 : CONFIG.flatDeliveryFee;
    const tax = round2(discounted * CONFIG.taxRate);
    const total = Math.max(discounted + delivery + tax, 0);
    return { subtotal, discount, delivery, tax, total };
  }

  /* ---------------------------------------------------------
     RENDER
  --------------------------------------------------------- */
  function render() {
    const count = cart.reduce((s, i) => s + i.quantity, 0);
    const t = totals();

    $("subtitle").textContent = count ? count + " item" + (count === 1 ? "" : "s") + " in your cart" : "Your cart is empty";
    $("cartLayout").classList.toggle("is-empty", cart.length === 0);
    $("emptyState").hidden = cart.length !== 0;
    $("emptyBagBtn").hidden = cart.length === 0;

    renderItems();
    renderOffer(t.subtotal);

    $("sumSubtotal").textContent = money(t.subtotal);
    $("sumPromoRow").hidden = !promo || t.discount === 0;
    if (promo) {
      $("sumCode").textContent = promo;
      $("sumDiscount").textContent = "-" + money(t.discount);
    }
    $("sumShipping").innerHTML = t.delivery === 0 ? "Free" : money(t.delivery);
    $("sumTax").textContent = money(t.tax);
    $("sumTotal").textContent = money(t.total);
    $("checkoutBtn").disabled = cart.length === 0;

    renderPromo();
    updateBadges(count);
  }

  function renderItems() {
    $("cartItems").innerHTML = cart
      .map(
        (i) => `
    <article class="card item" data-id="${esc(i.id)}">
      <div class="item-img">
        ${i.image ? `<img src="${esc(i.image)}" alt="${esc(i.name)}" loading="lazy" onerror="this.remove()">` : ""}
              </div>
      <div class="item-body">
        <div class="item-top">
          <div>
            ${i.brand ? `<div class="item-brand">${esc(i.brand)}</div>` : ""}
            <h3 class="item-name">${esc(i.name)}</h3>
          </div>
          <button class="remove-btn" data-action="remove" aria-label="Remove ${esc(i.name)}">
            <svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>
          </button>
        </div>
        <p class="item-desc">${esc(i.variant || "")}</p>
        <div class="item-bottom">
          <div class="qty">
            <button data-action="dec" aria-label="Decrease quantity" ${i.quantity <= 1 ? "disabled" : ""}>−</button>
            <span>${i.quantity}</span>
            <button data-action="inc" aria-label="Increase quantity" ${i.quantity >= CONFIG.maxQty ? "disabled" : ""}>+</button>
          </div>
          <div class="item-price">${money(i.price * i.quantity)}</div>
        </div>
      </div>
    </article>`
      )
      .join("");
  }

  function renderOffer(subtotal) {
    const left = Math.max(CONFIG.giftThreshold - subtotal, 0);
    $("progressBar").style.width = Math.min((subtotal / CONFIG.giftThreshold) * 100, 100) + "%";
    if (left > 0) {
      $("offerAway").innerHTML = money(left) + "<br>away";
      $("offerText").innerHTML = "Add <b>" + money(left) + "</b> more to get a free gift.";
    } else {
      $("offerAway").textContent = "Unlocked ✓";
      $("offerText").innerHTML = "Your <b>free gift</b> will be added to your order.";
    }
  }

  function renderPromo() {
    const active = !!promo;
    $("promoState").textContent = active ? "1 Active Code" : "";
    if (active) $("promoInput").value = promo;
    $("promoInput").readOnly = active;
    $("promoBtn").textContent = active ? "Applied" : "Apply";
    $("promoBtn").disabled = active;
    if (active) {
      showPromoMsg("ok", promo + " applied (" + PROMO_CODES[promo].label + ")", true);
    } else if ($("promoMsg").classList.contains("ok")) {
      $("promoMsg").hidden = true;
    }
  }

  function showPromoMsg(type, text, removable) {
    const m = $("promoMsg");
    m.className = "promo-msg " + type;
    m.hidden = false;
    m.innerHTML =
      '<svg viewBox="0 0 24 24">' +
      (type === "ok" ? '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>' : '<circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16h.01"/>') +
      "</svg><span>" + esc(text) + "</span>" +
      (removable ? '<button type="button" id="promoRemove" aria-label="Remove code"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button>' : "");
    const r = $("promoRemove");
    if (r) r.addEventListener("click", removePromo);
  }

  function updateBadges(count) {
    const wishlist = readJSON(CONFIG.wishlistKey, []);
    const wish = Array.isArray(wishlist) ? wishlist.length : 0;
    $("cartCount").textContent = count;
    $("cartCount").hidden = count === 0;
    $("wishCount").textContent = wish;
    $("wishCount").hidden = wish === 0;
  }

  /* ---------------------------------------------------------
     ACTIONS
  --------------------------------------------------------- */
  $("cartItems").addEventListener("click", function (e) {
    const btn = e.target.closest("button[data-action]");
    if (!btn) return;
    const card = btn.closest(".item");
    const item = cart.find((i) => i.id === card.dataset.id);
    if (!item) return;

    if (btn.dataset.action === "remove") {
      card.classList.add("removing");
      setTimeout(function () {
        cart = cart.filter((i) => i.id !== item.id);
        persist();
        render();
        toast("Removed from your cart");
      }, 230);
      return;
    }
    if (btn.dataset.action === "inc" && item.quantity < CONFIG.maxQty) item.quantity++;
    if (btn.dataset.action === "dec" && item.quantity > 1) item.quantity--;
    persist();
    render();
  });

  $("promoForm").addEventListener("submit", function (e) {
    e.preventDefault();
    if (promo) return;
    const code = $("promoInput").value.trim().toUpperCase();
    if (!code) return showPromoMsg("err", "Please enter a code.", false);
    if (!PROMO_CODES[code]) return showPromoMsg("err", "This code is not valid.", false);
    if (!cart.length) return showPromoMsg("err", "Add a product to your cart first.", false);
    promo = code;
    persist();
    render();
  });

  function removePromo() {
    promo = null;
    $("promoInput").value = "";
    $("promoMsg").hidden = true;
    persist();
    render();
  }

  $("emptyBagBtn").addEventListener("click", function () {
    if (!confirm("Remove all items from your cart?")) return;
    cart = [];
    promo = null;
    persist();
    render();
  });

  // Checkout: the cart is already saved in localStorage, so it survives a login detour.
  $("checkoutBtn").addEventListener("click", function () {
    if (!cart.length) return;
    persist();
    const user = readJSON(CONFIG.userKey, null) || readJSON("gouri_current_user", null) ||
      (function () { try { return JSON.parse(sessionStorage.getItem("gouri_current_user")); } catch (e) { return null; } })();
    location.href = CONFIG.requireLogin && !user ? CONFIG.loginUrl : CONFIG.checkoutUrl;
  });

  /* ---------------------------------------------------------
     THEME (plain string, same as checkout.js)
  --------------------------------------------------------- */
  function applyTheme(theme, save) {
    document.documentElement.setAttribute("data-theme", theme);
    document.querySelector("#themeToggle .t-label").textContent = theme === "dark" ? "Light" : "Dark";
    if (save) { try { localStorage.setItem(CONFIG.themeKey, theme); } catch (err) { /* ignore */ } }
  }
  $("themeToggle").addEventListener("click", function () {
    applyTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark", true);
  });
  (function initTheme() {
    let saved = null;
    try { saved = localStorage.getItem(CONFIG.themeKey); } catch (err) { /* ignore */ }
    if (saved !== "dark") saved = "light";
    applyTheme(saved, false);
  })();

  /* ---------------------------------------------------------
     TOAST
  --------------------------------------------------------- */
  let toastTimer;
  function toast(msg) {
    const t = $("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("show"); }, 1800);
  }

  /* ---------------------------------------------------------
     INIT — also re-sync if another tab changes the data
  --------------------------------------------------------- */
  loadState();
  render();
  // Back/Forward can show a cached copy of this page, so read the data again
  window.addEventListener("pageshow", function (e) {
    if (!e.persisted) return;
    let theme = null;
    try { theme = localStorage.getItem(CONFIG.themeKey); } catch (err) { /* ignore */ }
    applyTheme(theme === "dark" ? "dark" : "light", false);
    loadState();
    render();
  });
  window.addEventListener("storage", function (e) {
    if ([CONFIG.cartKey, CONFIG.discountKey, CONFIG.wishlistKey].indexOf(e.key) !== -1) {
      loadState();
      render();
    }
  });
})();
