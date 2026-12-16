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
   "gouri_auth"      login session saved by auth.js (read with GouriAuth.getSession())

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

    // Delivery, tax, gift and max quantity come from the API (see RULES below).

    // Set requireLogin to true to ask for sign-in before checkout.
    requireLogin: true,
    loginUrl: "../auth/login.html?redirect=checkout",
    checkoutUrl: "../checkout/checkout.html",
  };

  // Store rules from GET /api/settings: { deliveryFee, freeDeliveryFrom, taxRate, giftFrom, maxQty }
  let RULES = null;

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
  let promoRule = null; // rule of the applied code, from GET /api/settings/promo/:code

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
      quantity: Math.min(Math.max(quantity, 1), RULES.maxQty),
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

    // the saved code is checked with the API in syncWithApi()
    const d = readJSON(CONFIG.discountKey, null);
    promo = d && d.code ? String(d.code).toUpperCase() : null;
    promoRule = null;
  }

  // Prices and promo code always come from the database
  async function syncWithApi() {
    cart = await GouriSettings.refreshItems(cart);
    if (promo) {
      promoRule = await GouriSettings.promo(promo).catch(function () { return null; });
      if (!promoRule) promo = null;
    }
    persist();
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
    const discount = GouriSettings.discountAmount(promoRule, subtotal);
    const discounted = Math.max(subtotal - discount, 0);
    const delivery = subtotal === 0 ? 0 : subtotal >= RULES.freeDeliveryFrom ? 0 : RULES.deliveryFee;
    const tax = round2(discounted * RULES.taxRate);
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
            <button data-action="inc" aria-label="Increase quantity" ${i.quantity >= RULES.maxQty ? "disabled" : ""}>+</button>
          </div>
          <div class="item-price">${money(i.price * i.quantity)}</div>
        </div>
      </div>
    </article>`
      )
      .join("");
  }

  function renderOffer(subtotal) {
    const left = Math.max(RULES.giftFrom - subtotal, 0);
    $("progressBar").style.width = Math.min((subtotal / RULES.giftFrom) * 100, 100) + "%";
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
      showPromoMsg("ok", promo + " applied (" + promoRule.label + ")", true);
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
    if (!btn || !RULES) return;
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
    if (btn.dataset.action === "inc" && item.quantity < RULES.maxQty) item.quantity++;
    if (btn.dataset.action === "dec" && item.quantity > 1) item.quantity--;
    persist();
    render();
  });

  $("promoForm").addEventListener("submit", async function (e) {
    e.preventDefault();
    if (promo || !RULES) return;
    const code = $("promoInput").value.trim().toUpperCase();
    if (!code) return showPromoMsg("err", "Please enter a code.", false);
    let rule = null;
    try {
      rule = await GouriSettings.promo(code);
    } catch (err) {
      return showPromoMsg("err", "Cannot reach the server.", false);
    }
    if (!rule) return showPromoMsg("err", "This code is not valid.", false);
    if (!cart.length) return showPromoMsg("err", "Add a product to your cart first.", false);
    promo = code;
    promoRule = rule;
    persist();
    render();
  });

  function removePromo() {
    promo = null;
    promoRule = null;
    $("promoInput").value = "";
    $("promoMsg").hidden = true;
    persist();
    render();
  }

  $("emptyBagBtn").addEventListener("click", function () {
    if (!confirm("Remove all items from your cart?")) return;
    cart = [];
    promo = null;
    promoRule = null;
    persist();
    render();
  });

  // Checkout: the cart is already saved in localStorage, so it survives a login detour.
  $("checkoutBtn").addEventListener("click", function () {
    if (!cart.length) return;
    persist();
    // The login session is saved by auth.js as "gouri_auth" (read through shell.js)
    const user = window.GouriAuth && GouriAuth.getSession();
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
  // Load the store rules, then the cart (with current prices from the API), then draw the page
  async function start() {
    try {
      RULES = await GouriSettings.load();
      loadState();
      await syncWithApi();
      render();
    } catch (err) {
      $("subtitle").textContent = "Cannot reach the server. Please try again.";
      $("checkoutBtn").disabled = true;
    }
  }
  start();
  // Back/Forward can show a cached copy of this page, so read the data again
  window.addEventListener("pageshow", function (e) {
    if (!e.persisted) return;
    let theme = null;
    try { theme = localStorage.getItem(CONFIG.themeKey); } catch (err) { /* ignore */ }
    applyTheme(theme === "dark" ? "dark" : "light", false);
    start();
  });
  window.addEventListener("storage", function (e) {
    if ([CONFIG.cartKey, CONFIG.discountKey, CONFIG.wishlistKey].indexOf(e.key) !== -1) {
      start();
    }
  });
})();
