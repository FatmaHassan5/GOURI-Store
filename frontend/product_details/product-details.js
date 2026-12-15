/* ============================================================
   GOURI PRODUCT DETAILS — product-details.js
   Uses the shared data contract:
   gouri_cart  -> [{ id, name, price, quantity, variant, image, category, brand }]
   gouri_theme -> "light" | "dark"
   Wishlist    -> GOURI.toggleWishlist() from wishlist.js
   ============================================================ */
(function () {
  "use strict";

  const CONFIG = {
    cartKey: "gouri_cart",
    discountKey: "gouri_discount",
    themeKey: "gouri_theme",
    maxQty: 10,
    checkoutUrl: "../checkout/checkout.html",
    promoCodes: { ELEGANCE20: { type: "percent", value: 10 } },
  };

  /* ---------- Product data (edit here only) ---------- */
  const PRODUCT = {
    name: "Rose Glow Serum",
    image: "images/rose-serum.svg",
    category: "Serum",
    brand: "Damask Rose Infusion",
    basePrice: 68,
    saving: 12, // old price = price + saving
    sizes: {
      30: { id: "gouri-serum-rose-glow-30", extra: 0, note: "30ml / 1.0 fl oz", variant: "Signature Botanical Ritual · 30ml" },
      50: { id: "gouri-serum-rose-glow-50", extra: 24, note: "50ml / 1.7 fl oz", variant: "Signature Botanical Ritual · 50ml" },
    },
  };
  // Wishlist always uses the 30ml id (one entry per product)
  const WISH_ITEM = {
    id: PRODUCT.sizes[30].id,
    name: PRODUCT.name,
    price: PRODUCT.basePrice,
    variant: PRODUCT.sizes[30].variant,
    image: PRODUCT.image,
    category: PRODUCT.category,
    brand: PRODUCT.brand,
  };

  /* ---------- Helpers ---------- */
  const $ = (id) => document.getElementById(id);
  const money = (n) => "EGP " + Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 });
  const round2 = (n) => Math.round(n * 100) / 100;

  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return fallback;
      const v = JSON.parse(raw);
      return v == null ? fallback : v;
    } catch (err) { return fallback; }
  }
  function writeJSON(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (err) { /* ignore */ }
  }
  const qtyOf = (i) => Math.floor(Number(i.quantity != null ? i.quantity : i.qty)) || 1;

  /* ---------- State ---------- */
  let size = 30;
  let qty = 1;

  const unitPrice = () => PRODUCT.basePrice + PRODUCT.sizes[size].extra;

  /* ---------- Toast ---------- */
  let toastTimer;
  function toast(msg) {
    const t = $("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 2000);
  }

  /* ---------- Cart ---------- */
  function getCart() {
    const raw = readJSON(CONFIG.cartKey, []);
    return Array.isArray(raw) ? raw : [];
  }

  // keeps gouri_discount.amount correct after the bag changes
  function syncDiscount(cart) {
    const d = readJSON(CONFIG.discountKey, null);
    if (!d || !d.code) return;
    const rule = CONFIG.promoCodes[String(d.code).toUpperCase()];
    if (!rule) return;
    const subtotal = cart.reduce((s, i) => s + Number(i.price) * qtyOf(i), 0);
    const amount = rule.type === "percent" ? round2((subtotal * rule.value) / 100) : Math.min(rule.value, subtotal);
    writeJSON(CONFIG.discountKey, { code: String(d.code).toUpperCase(), amount: amount });
  }

  // returns "added" | "increased" | "maxed"
  function addToCart(item, amount) {
    const cart = getCart();
    const existing = cart.find((i) => String(i.id) === item.id);
    let result;
    if (existing) {
      const current = qtyOf(existing);
      if (current >= CONFIG.maxQty) return "maxed";
      existing.quantity = Math.min(current + amount, CONFIG.maxQty);
      delete existing.qty;
      result = "increased";
    } else {
      cart.push({
        id: item.id, name: item.name, price: item.price,
        quantity: Math.min(amount, CONFIG.maxQty),
        variant: item.variant || "", image: item.image || "",
        category: item.category || "", brand: item.brand || "",
      });
      result = "added";
    }
    writeJSON(CONFIG.cartKey, cart);
    syncDiscount(cart);
    updateCartBadge();
    return result;
  }

  function updateCartBadge() {
    const count = getCart().reduce((s, i) => s + qtyOf(i), 0);
    const b = $("cartCount");
    b.textContent = count;
    b.hidden = count === 0;
  }

  /* ---------- Price / qty UI ---------- */
  function renderPrice() {
    const price = unitPrice();
    $("priceNow").textContent = money(price);
    $("priceOld").textContent = money(price + PRODUCT.saving);
    $("saveBadge").textContent = "Save EGP " + PRODUCT.saving;
    $("addPrice").textContent = money(price * qty);
    $("qtyVal").textContent = qty;
    $("qtyDec").disabled = qty <= 1;
    $("qtyInc").disabled = qty >= CONFIG.maxQty;
    $("sizeNote").textContent = PRODUCT.sizes[size].note;
  }

  $("qtyDec").addEventListener("click", function () { if (qty > 1) { qty--; renderPrice(); } });
  $("qtyInc").addEventListener("click", function () {
    if (qty < CONFIG.maxQty) { qty++; renderPrice(); } else toast("Maximum of " + CONFIG.maxQty + " per order");
  });

  $("sizeOptions").addEventListener("click", function (e) {
    const btn = e.target.closest(".size-btn");
    if (!btn) return;
    size = Number(btn.dataset.size);
    document.querySelectorAll(".size-btn").forEach(function (b) {
      const on = b === btn;
      b.classList.toggle("active", on);
      b.setAttribute("aria-checked", on ? "true" : "false");
    });
    renderPrice();
  });

  /* ---------- Add to bag / Buy now ---------- */
  function addCurrentToCart() {
    const s = PRODUCT.sizes[size];
    return addToCart({
      id: s.id, name: PRODUCT.name, price: unitPrice(), variant: s.variant,
      image: PRODUCT.image, category: PRODUCT.category, brand: PRODUCT.brand,
    }, qty);
  }

  $("addBtn").addEventListener("click", function () {
    const result = addCurrentToCart();
    if (result === "maxed") return toast("Maximum of " + CONFIG.maxQty + " already in your bag");
    toast(result === "added" ? "Added to your bag" : "Quantity updated in your bag");
  });

  // Buy Now: put it in the bag, then go straight to checkout.
  // If the bag already holds the maximum, the item is there anyway, so still continue.
  $("buyNowBtn").addEventListener("click", function () {
    addCurrentToCart();
    window.location.href = CONFIG.checkoutUrl;
  });

  /* ---------- Wishlist ---------- */
  function renderWish() {
    const on = !!(window.GOURI && GOURI.isInWishlist && GOURI.isInWishlist(WISH_ITEM.id));
    const btn = $("wishBtn");
    btn.classList.toggle("active", on);
    btn.setAttribute("aria-pressed", on ? "true" : "false");
    btn.setAttribute("aria-label", on ? "Remove from wishlist" : "Save to wishlist");
  }
  $("wishBtn").addEventListener("click", function () {
    if (!window.GOURI || !GOURI.toggleWishlist) return toast("Wishlist is not available yet");
    const saved = GOURI.toggleWishlist(WISH_ITEM);
    renderWish();
    toast(saved ? "Saved to your wishlist" : "Removed from your wishlist");
  });

  /* ---------- Gallery ---------- */
  const thumbs = Array.prototype.slice.call(document.querySelectorAll(".thumb"));
  const dots = Array.prototype.slice.call(document.querySelectorAll("#dots .dot"));
  $("thumbs").addEventListener("click", function (e) {
    const t = e.target.closest(".thumb");
    if (!t) return;
    $("mainImage").src = t.dataset.src;
    $("mainImage").alt = t.dataset.alt || "";
    const idx = thumbs.indexOf(t);
    thumbs.forEach((x, i) => x.classList.toggle("active", i === idx));
    dots.forEach((d, i) => d.classList.toggle("active", i === idx));
  });

  /* ---------- Accordions ---------- */
  $("accordions").addEventListener("click", function (e) {
    const head = e.target.closest(".acc-head");
    if (!head) return;
    const open = head.getAttribute("aria-expanded") === "true";
    document.querySelectorAll(".acc-head").forEach(function (h) {
      h.setAttribute("aria-expanded", "false");
      $(h.getAttribute("aria-controls")).hidden = true;
    });
    if (!open) {
      head.setAttribute("aria-expanded", "true");
      $(head.getAttribute("aria-controls")).hidden = false;
    }
  });
  // rating link opens the reviews accordion
  $("ratingLink").addEventListener("click", function () {
    const head = document.querySelector('[aria-controls="acc-rev"]');
    if (head.getAttribute("aria-expanded") !== "true") head.click();
  });

  /* ---------- Quick add (Complete the Ritual) ---------- */
  $("ritualList").addEventListener("click", function (e) {
    const btn = e.target.closest('[data-action="quick-add"]');
    if (!btn) return;
    const d = btn.closest(".rcard").dataset;
    const result = addToCart({
      id: d.id, name: d.name, price: Number(d.price), variant: d.variant,
      image: d.image, category: d.category, brand: d.brand,
    }, 1);
    if (result === "maxed") return toast("Maximum of " + CONFIG.maxQty + " already in your bag");
    toast(d.name + " added to your bag");
  });

  /* ---------- Theme (same as the other pages) ---------- */
  const themeToggle = $("themeToggle");
  function applyTheme(theme, save) {
    document.documentElement.setAttribute("data-theme", theme);
    themeToggle.setAttribute("aria-pressed", theme === "dark" ? "true" : "false");
    themeToggle.setAttribute("aria-label", theme === "dark" ? "Switch to light theme" : "Switch to dark theme");
    if (save) { try { localStorage.setItem(CONFIG.themeKey, theme); } catch (err) { /* ignore */ } }
  }
  themeToggle.addEventListener("click", function () {
    applyTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark", true);
  });
  (function initTheme() {
    let saved = null;
    try { saved = localStorage.getItem(CONFIG.themeKey); } catch (err) { /* ignore */ }
    if (saved !== "dark" && saved !== "light") {
      saved = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    }
    applyTheme(saved, false);
  })();

  /* ---------- Init + sync with other tabs ---------- */
  renderPrice();
  renderWish();
  updateCartBadge();
  window.addEventListener("storage", function (e) {
    if (e.key === null || e.key === CONFIG.cartKey) updateCartBadge();
    if (e.key === null || e.key === "gouri_wishlist") renderWish();
    if (e.key === CONFIG.themeKey && (e.newValue === "dark" || e.newValue === "light")) applyTheme(e.newValue, false);
  });
})();