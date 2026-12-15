/* ============================================================
   GOURI PRODUCT DETAILS — product-details.js
   The product is loaded from the API: GET /api/products/:id  (id comes from the URL ?id=...)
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

  /* ---------- Product data: comes from the API (see loadProduct below) ---------- */
  const API = location.port === "5000" ? "/api" : "http://localhost:5000/api";
  const FALLBACK_IMG = "../images/logo.svg";
  const productId = new URLSearchParams(location.search).get("id");
  let PRODUCT = null;   // { id, name, image, category, brand, basePrice, saving, hasSizes, sizes }
  let WISH_ITEM = null; // wishlist uses one entry per product (same id the Shop page uses)

  // image path from the database: full links stay as they are, local ones live in the shop folder
  const imgSrc = (u) => (!u ? FALLBACK_IMG : /^(https?:)?\/\//.test(u) || u.startsWith("/") ? u : "../shop/" + u);
  const esc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function buildProduct(p) {
    const id = String(p._id);
    const hasSizes = p.category !== "Beauty Tools"; // tools are not sold by volume
    const price = Number(p.price);
    PRODUCT = {
      id: id,
      name: p.name,
      image: imgSrc(p.image),
      category: p.category,
      brand: "GOURI",
      basePrice: price,
      saving: p.oldPrice && Number(p.oldPrice) > price ? Number(p.oldPrice) - price : 0, // old price = price + saving
      hasSizes: hasSizes,
      sizes: {
        30: { id: id, extra: 0, note: hasSizes ? "30ml / 1.0 fl oz" : "", variant: hasSizes ? "30ml" : "" },
        50: { id: id + "-50", extra: 24, note: "50ml / 1.7 fl oz", variant: "50ml" },
      },
    };
    WISH_ITEM = {
      id: PRODUCT.sizes[30].id, name: PRODUCT.name, price: PRODUCT.basePrice, variant: PRODUCT.sizes[30].variant,
      image: PRODUCT.image, category: PRODUCT.category, brand: PRODUCT.brand,
    };
  }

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
    $("priceOld").hidden = $("saveBadge").hidden = !PRODUCT.saving;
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
    if (!WISH_ITEM) return;
    const on = !!(window.GOURI && GOURI.isInWishlist && GOURI.isInWishlist(WISH_ITEM.id));
    const btn = $("wishBtn");
    btn.classList.toggle("active", on);
    btn.setAttribute("aria-pressed", on ? "true" : "false");
    btn.setAttribute("aria-label", on ? "Remove from wishlist" : "Save to wishlist");
  }
  $("wishBtn").addEventListener("click", function () {
    if (!WISH_ITEM) return;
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

  /* ---------- Load the product from the API ---------- */
  const layout = document.querySelector(".pd-layout");
  const ritual = $("ritualSection");
  const status = document.createElement("div");
  status.id = "pdStatus";
  status.setAttribute("role", "status");
  status.style.cssText = "text-align:center;padding:64px 16px;color:var(--muted)";
  layout.parentNode.insertBefore(status, layout);

  function showStatus(html) { layout.hidden = true; ritual.hidden = true; status.hidden = false; status.innerHTML = html; }
  const backLink = '<p style="margin-top:14px"><a href="../shop/shop.html" style="color:var(--gold-ink);text-decoration:underline">← Back to the shop</a></p>';

  async function loadProduct() {
    showStatus("Loading product…");
    if (!productId) {
      $("crumbName").textContent = "Not found";
      return showStatus("<h2>No product selected</h2><p>Pick a product from the shop to see its details.</p>" + backLink);
    }
    let res;
    try {
      res = await fetch(API + "/products/" + encodeURIComponent(productId));
    } catch (err) {
      $("crumbName").textContent = "Error";
      return showStatus('<h2>Cannot reach the server</h2><p>Please check that the server is running.</p><p style="margin-top:14px"><button type="button" id="retryBtn" style="color:var(--gold-ink);text-decoration:underline">Try again</button></p>');
    }
    if (res.status === 400 || res.status === 404) {
      $("crumbName").textContent = "Not found";
      document.title = "Product not found | GOURI";
      return showStatus("<h2>Product not found</h2><p>This product does not exist or was removed.</p>" + backLink);
    }
    if (!res.ok) {
      $("crumbName").textContent = "Error";
      return showStatus("<h2>Something went wrong</h2><p>Could not load this product (error " + res.status + ").</p>" + backLink);
    }
    const json = await res.json();
    fillPage(json.data);
  }
  status.addEventListener("click", function (e) { if (e.target.id === "retryBtn") loadProduct(); });

  function fillPage(p) {
    buildProduct(p);
    document.title = p.name + " | GOURI";
    $("crumbCat").textContent = p.category;
    $("crumbCat").href = "../shop/shop.html?category=" + encodeURIComponent(p.category);
    $("crumbName").textContent = p.name;
    $("productTitle").textContent = p.name;
    $("brandName").textContent = "Gouri Botanicals";
    const n = Number(p.reviewsCount) || 0;
    $("ratingVal").textContent = (Number(p.rating) || 0).toFixed(1);
    $("ratingCount").textContent = "(" + n + " review" + (n === 1 ? "" : "s") + ")";
    $("ratingLink").setAttribute("aria-label", (Number(p.rating) || 0).toFixed(1) + " out of 5, " + n + " reviews");
    const desc = p.description || "A GOURI " + p.category.toLowerCase() + " essential.";
    $("leadText").textContent = desc;
    $("descText").textContent = desc;
    // optional extra fields (only shown if the product has them)
    $("ingItem").hidden = !p.ingredients; if (p.ingredients) $("ingText").textContent = p.ingredients;
    $("useItem").hidden = !p.usage; if (p.usage) $("useText").textContent = p.usage;
    // gallery
    const main = $("mainImage");
    main.onerror = thumbErr; main.src = PRODUCT.image; main.alt = p.name;
    const t = $("thumb1"); t.dataset.src = PRODUCT.image; t.dataset.alt = p.name;
    $("thumb1Img").onerror = thumbErr; $("thumb1Img").src = PRODUCT.image;
    // size picker only for products sold by volume
    $("sizeBox").hidden = !PRODUCT.hasSizes;
    renderPrice();
    renderWish();
    status.hidden = true;
    layout.hidden = false;
    loadRelated(p);
  }
  function thumbErr() { this.onerror = null; this.src = FALLBACK_IMG; }

  /* Complete the Ritual: other products from the API (same category first) */
  async function loadRelated(p) {
    try {
      let list = [];
      const same = await fetch(API + "/products?category=" + encodeURIComponent(p.category));
      if (same.ok) list = (await same.json()).data || [];
      list = list.filter((x) => String(x._id) !== String(p._id));
      if (list.length < 2) {
        const all = await fetch(API + "/products");
        if (all.ok) {
          const more = ((await all.json()).data || []).filter((x) => String(x._id) !== String(p._id) && !list.some((y) => y._id === x._id));
          list = list.concat(more);
        }
      }
      list = list.slice(0, 2);
      if (!list.length) return;
      $("ritualList").innerHTML = list.map(function (r, i) {
        const img = esc(imgSrc(r.image)), link = "product-details.html?id=" + encodeURIComponent(r._id);
        return '<article class="rcard" data-id="' + esc(r._id) + '" data-name="' + esc(r.name) + '" data-price="' + esc(r.price) +
          '" data-image="' + img + '" data-category="' + esc(r.category) + '" data-variant="" data-brand="GOURI">' +
          '<div class="rcard-img"><span class="step">Step ' + (i + 2) + '</span><a href="' + link + '"><img src="' + img + '" alt="' + esc(r.name) + '" onerror="this.onerror=null;this.src=\'' + FALLBACK_IMG + '\'"></a></div>' +
          '<p class="label">' + esc(r.category) + '</p>' +
          '<h3 class="rcard-name"><a href="' + link + '">' + esc(r.name) + '</a></h3>' +
          '<p class="rcard-price">' + money(r.price) + '</p>' +
          '<button type="button" class="quick-add" data-action="quick-add">+ Quick Add</button></article>';
      }).join("");
      ritual.hidden = false;
    } catch (err) { /* the ritual section is optional: keep it hidden */ }
  }

  /* ---------- Init + sync with other tabs ---------- */
  updateCartBadge();
  loadProduct();
  window.addEventListener("storage", function (e) {
    if (e.key === null || e.key === CONFIG.cartKey) updateCartBadge();
    if (e.key === null || e.key === "gouri_wishlist") renderWish();
    if (e.key === CONFIG.themeKey && (e.newValue === "dark" || e.newValue === "light")) applyTheme(e.newValue, false);
  });
})();