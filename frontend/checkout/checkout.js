/* ============================================================
   GOURI CHECKOUT — checkout.js
   Vanilla JS. No dependencies, no frameworks.

   ------------------------------------------------------------
   INTEGRATION NOTES FOR THE TEAM
   ------------------------------------------------------------
   This file currently stands alone (no cart page exists yet),
   so it reads/writes its own Local Storage structure. When the
   Bag/Cart page is built, write to the SAME key below using the
   SAME shape, and this page will pick it up automatically with
   no changes needed here.

   LOCAL STORAGE KEYS
   -------------------
   "gouri_cart"
       The shopping cart. JSON array of item objects:
       [
         {
           id: "sku-001",            // unique string id (required)
           name: "Rose Glow Serum",  // product name (required)
           variant: "30ml",          // short variant/description (optional)
           image: "https://...",     // product image URL (optional,
                                      //   falls back to a placeholder)
           price: 68.00,             // unit price, number, in EGP (required)
           quantity: 1               // integer quantity (required)
         },
         ...
       ]
       If this key is missing entirely (no Bag page has written to it
       yet), checkout.js is treated as an empty bag (no demo products are seeded). If the key exists but is an empty array, that is
       treated as an intentionally empty bag and is left empty — it is
       never silently refilled with demo products. checkout.js clears
       this key (sets it to []) itself once an order has been
       successfully saved.

   "gouri_discount"
       Optional. JSON object describing an applied discount/promo:
         { code: "ELEGANCE20", amount: 12.20 }
       "amount" is a flat EGP amount already resolved by the cart
       page (not a percentage) so checkout does not need to know
       promo rules. If absent, no discount row is shown.

   "gouri_theme"
       "light" | "dark". Stored as a PLAIN STRING (not JSON-encoded),
       so read/write it with localStorage.getItem/setItem directly —
       never with JSON.parse. Written by the theme toggle on this
       page; any other page can read it the same way to stay in sync.

   "gouri_last_order"
       Written by checkout.js when an order is placed. JSON object:
         {
           orderNumber: "GRI-48213",
           placedAt: "2026-11-28T12:00:00.000Z",
           customer: { fullName, email, phone, address, city,
                       postalCode, instructions },
           paymentMethod: "cod",
           items: [ ...same shape as gouri_cart... ],
           totals: { subtotal, discount, delivery, tax, total }
         }
       A future Order Confirmation page can read this key to
       render a full confirmation screen. Until that page exists,
       this page shows an in-place success state instead.

   DELIVERY & TAX RULES
   -------------------------------------------------------------
   The delivery fee, the free-delivery limit and the tax rate come from the API
   (GET /api/settings, defined in backend/config/store.js), so cart and checkout
   always show the same total.
   ============================================================ */

(function () {
  // Browsing is open to everyone; buying needs an account.
  // The login session is saved by auth.js as "gouri_auth" (read through shell.js)
  var user = window.GouriAuth && GouriAuth.getSession();
  if (!user) { location.replace("../auth/login.html?redirect=checkout"); }
})();

(function () {
  "use strict";

  /* ---------------------------------------------------------
     CONFIG
  --------------------------------------------------------- */
  const CONFIG = {
    cartKey: "gouri_cart",
    discountKey: "gouri_discount",
    themeKey: "gouri_theme",
    lastOrderKey: "gouri_last_order",
    // Delivery fee, free-delivery limit and tax rate come from the API (see RULES below).
    // No Home or Shop page exists anywhere in this project yet — only
    // checkout.html/.css/.js have been built. Once a real Home or Shop
    // page is added to the repo, set this to its actual filename (e.g.
    // "index.html" or "shop.html") and the success modal's Continue
    // button will navigate there instead of reloading checkout.html.
    // Never invent a filename that doesn't exist in the project.
    homeUrl: "../home/index.html",
    orderConfirmationUrl: "../order_confirmation/order-confirmation.html",
  };

  // Store rules from GET /api/settings: { deliveryFee, freeDeliveryFrom, taxRate }
  let RULES = null;

  const PLACEHOLDER_IMAGE =
    "data:image/svg+xml;utf8," +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="56" height="56"><rect width="56" height="56" rx="10" fill="#EFEDEA"/><path d="M18 36l6-7 5 5 9-11 10 13" stroke="#C8A879" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    );

  /* ---------------------------------------------------------
     DOM REFERENCES
  --------------------------------------------------------- */
  const form = document.getElementById("checkoutForm");
  const orderItemsList = document.getElementById("orderItemsList");
  const summaryItemCount = document.getElementById("summaryItemCount");
  const cartCountBadge = document.getElementById("cartCountBadge");

  const priceSubtotal = document.getElementById("priceSubtotal");
  const discountRow = document.getElementById("discountRow");
  const discountCode = document.getElementById("discountCode");
  const priceDiscount = document.getElementById("priceDiscount");
  const priceDelivery = document.getElementById("priceDelivery");
  const priceTax = document.getElementById("priceTax");
  const priceTotal = document.getElementById("priceTotal");
  const placeOrderAmount = document.getElementById("placeOrderAmount");
  const placeOrderBtn = document.getElementById("placeOrderBtn");

  const summaryToggle = document.getElementById("summaryToggle");
  const summaryBody = document.getElementById("summaryBody");

  const themeToggle = document.getElementById("themeToggle");

  const successOverlay = document.getElementById("successOverlay");
  const successOrderNumber = document.getElementById("successOrderNumber");
  const successCloseBtn = document.getElementById("successCloseBtn");

  /* ---------------------------------------------------------
     UTILITIES
  --------------------------------------------------------- */
  function formatCurrency(amount) {
    return "EGP " + amount.toLocaleString("en-US", { maximumFractionDigits: 2 });
  }

  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed == null ? fallback : parsed;
    } catch (err) {
      console.warn("GOURI checkout: could not read '" + key + "' from Local Storage.", err);
      return fallback;
    }
  }

  function writeJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (err) {
      console.warn("GOURI checkout: could not write '" + key + "' to Local Storage.", err);
    }
  }

  function escapeHTML(str) {
    const div = document.createElement("div");
    div.textContent = String(str == null ? "" : str);
    return div.innerHTML;
  }

  /* ---------------------------------------------------------
     THEME
  --------------------------------------------------------- */
  function initTheme() {
    // "gouri_theme" is stored as a plain string ("light"/"dark"), not JSON,
    // so read it directly — running it through readJSON()/JSON.parse would
    // throw on an unquoted string and log spurious console warnings.
    let saved = null;
    try {
      saved = localStorage.getItem(CONFIG.themeKey);
    } catch (err) {
      console.warn("GOURI checkout: could not read theme preference from Local Storage.", err);
    }
    if (saved === "dark" || saved === "light") {
      applyTheme(saved, false);
    }
    // If nothing saved, CSS prefers-color-scheme handles the initial look.
  }

  function applyTheme(theme, persist) {
    document.documentElement.setAttribute("data-theme", theme);
    themeToggle.setAttribute("aria-pressed", theme === "dark" ? "true" : "false");
    themeToggle.setAttribute(
      "aria-label",
      theme === "dark" ? "Switch to light theme" : "Switch to dark theme"
    );
    if (persist) {
      localStorage.setItem(CONFIG.themeKey, theme);
    }
  }

  function currentTheme() {
    const attr = document.documentElement.getAttribute("data-theme");
    if (attr) return attr;
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }

  themeToggle.addEventListener("click", function () {
    const next = currentTheme() === "dark" ? "light" : "dark";
    applyTheme(next, true);
  });

  /* ---------------------------------------------------------
     CART — load, seed fallback, render
  --------------------------------------------------------- */
  let cart = [];
  let discount = null;

  function loadCart() {
    // Distinguish "no cart key at all" (first visit, no Bag page yet —
    // seed demo data) from "a cart key exists and is an empty array"
    // (the customer intentionally emptied their bag — respect that and
    // show the empty state, never silently refill it with demo products).
    const raw = localStorage.getItem(CONFIG.cartKey);

    if (raw === null) {
      cart = [];
    } else {
      try {
        const parsed = JSON.parse(raw);
        cart = Array.isArray(parsed) ? parsed : [];
      } catch (err) {
        console.warn("GOURI checkout: 'gouri_cart' contained invalid data and was reset.", err);
        cart = [];
      }
    }

    discount = readJSON(CONFIG.discountKey, null);
  }

  function renderOrderItems() {
    orderItemsList.innerHTML = "";

    if (cart.length === 0) {
      orderItemsList.innerHTML =
        '<li class="order-items__empty">' +
        '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 8h12l-1 12.5a1.5 1.5 0 0 1-1.5 1.5h-7a1.5 1.5 0 0 1-1.5-1.5L6 8Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M9 8V6a3 3 0 0 1 6 0v2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>' +
        "<p>Your bag is empty.</p>" +
        "<span>Add a product to your bag before checking out.</span>" +
        "</li>";
      return;
    }

    cart.forEach(function (item) {
      const li = document.createElement("li");
      li.className = "order-item";
      const lineTotal = (Number(item.price) || 0) * (Number(item.quantity) || 1);
      li.innerHTML =
        '<img class="order-item__image" src="' +
        escapeHTML(item.image || PLACEHOLDER_IMAGE) +
        '" alt="" loading="lazy" onerror="this.onerror=null;this.src=\'' +
        PLACEHOLDER_IMAGE +
        '\';">' +
        '<div class="order-item__details">' +
        '<p class="order-item__name">' + escapeHTML(item.name) + "</p>" +
        (item.variant ? '<p class="order-item__variant">' + escapeHTML(item.variant) + "</p>" : "") +
        '<p class="order-item__qty">Qty: ' + (Number(item.quantity) || 1) + "</p>" +
        "</div>" +
        '<p class="order-item__price">' + formatCurrency(lineTotal) + "</p>";
      orderItemsList.appendChild(li);
    });
  }

  function totalItemCount() {
    return cart.reduce(function (sum, item) {
      return sum + (Number(item.quantity) || 1);
    }, 0);
  }

  /* ---------------------------------------------------------
     PRICE CALCULATION (dynamic — never hardcoded)
  --------------------------------------------------------- */
  function calculateTotals() {
    const subtotal = cart.reduce(function (sum, item) {
      return sum + (Number(item.price) || 0) * (Number(item.quantity) || 1);
    }, 0);

    const discountAmount = discount && typeof discount.amount === "number" ? discount.amount : 0;
    const discountedSubtotal = Math.max(subtotal - discountAmount, 0);

    const delivery = subtotal === 0 ? 0 : subtotal >= RULES.freeDeliveryFrom ? 0 : RULES.deliveryFee;
    const tax = Math.round(discountedSubtotal * RULES.taxRate * 100) / 100;

    const total = Math.max(discountedSubtotal + delivery + tax, 0);

    return { subtotal, discountAmount, delivery, tax, total };
  }

  function renderTotals() {
    const totals = calculateTotals();

    priceSubtotal.textContent = formatCurrency(totals.subtotal);

    if (totals.discountAmount > 0) {
      discountRow.hidden = false;
      discountCode.textContent = discount && discount.code ? discount.code : "";
      priceDiscount.textContent = "−" + formatCurrency(totals.discountAmount);
    } else {
      discountRow.hidden = true;
    }

    priceDelivery.textContent = totals.delivery === 0 ? "Free" : formatCurrency(totals.delivery);
    priceTax.textContent = formatCurrency(totals.tax);
    priceTotal.textContent = formatCurrency(totals.total);
    placeOrderAmount.textContent = formatCurrency(totals.total);

    summaryItemCount.textContent = totalItemCount() + (totalItemCount() === 1 ? " item" : " items");
    // The shared Home-style navbar has no bag badge, so only update it if present.
    if (cartCountBadge) cartCountBadge.textContent = String(totalItemCount());

    // Proactively disable Place Order when there is nothing to order, in
    // addition to the hard check inside the submit handler.
    placeOrderBtn.disabled = cart.length === 0;

    return totals;
  }

  function renderCart() {
    renderOrderItems();
    return renderTotals();
  }

  /* ---------------------------------------------------------
     ORDER SUMMARY — collapse / expand
  --------------------------------------------------------- */
  summaryToggle.addEventListener("click", function () {
    const expanded = summaryToggle.getAttribute("aria-expanded") === "true";
    summaryToggle.setAttribute("aria-expanded", String(!expanded));
    summaryBody.classList.toggle("summary-body--collapsed", expanded);
  });

  /* ---------------------------------------------------------
     FORM VALIDATION
  --------------------------------------------------------- */
  const validators = {
    fullName: function (value) {
      return value.trim().length >= 2 ? "" : "Please enter your full name.";
    },
    email: function (value) {
      const pattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!value.trim()) return "An email address is required.";
      return pattern.test(value.trim()) ? "" : "Please enter a valid email address.";
    },
    phone: function (value) {
      const digits = value.replace(/[^\d]/g, "");
      if (!value.trim()) return "A phone number is required.";
      return digits.length >= 7 ? "" : "Please enter a valid phone number.";
    },
    address: function (value) {
      return value.trim().length >= 4 ? "" : "Please enter your delivery address.";
    },
    city: function (value) {
      return value.trim().length >= 2 ? "" : "Please enter your city.";
    },
    postalCode: function (value) {
      return value.trim().length >= 3 ? "" : "Please enter a valid postal code.";
    },
  };

  function fieldWrapper(input) {
    return input.closest(".field");
  }

  function setFieldError(input, message) {
    const wrapper = fieldWrapper(input);
    const errorEl = document.getElementById(input.id + "-error");
    if (message) {
      wrapper.classList.add("field--invalid");
      if (errorEl) errorEl.textContent = message;
      input.setAttribute("aria-invalid", "true");
    } else {
      wrapper.classList.remove("field--invalid");
      if (errorEl) errorEl.textContent = "";
      input.removeAttribute("aria-invalid");
    }
  }

  function validateField(input) {
    const validate = validators[input.name];
    if (!validate) return true;
    const message = validate(input.value);
    setFieldError(input, message);
    return !message;
  }

  function validateAllFields() {
    let allValid = true;
    let firstInvalid = null;
    Object.keys(validators).forEach(function (name) {
      const input = form.elements[name];
      if (!input) return;
      const valid = validateField(input);
      if (!valid) {
        allValid = false;
        if (!firstInvalid) firstInvalid = input;
      }
    });
    if (firstInvalid) {
      firstInvalid.focus();
    }
    return allValid;
  }

  // Live validation: validate on blur, clear error as soon as it's fixed.
  Object.keys(validators).forEach(function (name) {
    const input = form.elements[name];
    if (!input) return;
    input.addEventListener("blur", function () {
      validateField(input);
    });
    input.addEventListener("input", function () {
      if (fieldWrapper(input).classList.contains("field--invalid")) {
        validateField(input);
      }
    });
  });

  /* ---------------------------------------------------------
     PLACE ORDER
  --------------------------------------------------------- */
  let isSubmitting = false;

  function generateOrderNumber() {
    const stamp = Date.now().toString(36).toUpperCase().slice(-5);
    const rand = Math.floor(Math.random() * 900 + 100);
    return "GRI-" + stamp + rand;
  }

  function collectCustomerInfo() {
    return {
      fullName: form.elements.fullName.value.trim(),
      email: form.elements.email.value.trim(),
      phone: form.elements.phone.value.trim(),
      address: form.elements.address.value.trim(),
      city: form.elements.city.value.trim(),
      postalCode: form.elements.postalCode.value.trim(),
      instructions: form.elements.instructions.value.trim(),
    };
  }

  function showSuccess(order) {
    // Defensive: never let the modal display an empty/undefined number.
    const displayNumber = order && order.orderNumber ? order.orderNumber : generateOrderNumber();
    successOrderNumber.textContent = displayNumber;
    successOverlay.hidden = false;
    document.body.style.overflow = "hidden";
    successCloseBtn.focus();
  }

  function hideSuccess() {
    successOverlay.hidden = true;
    document.body.style.overflow = "";
  }

  function handleContinueClick() {
    hideSuccess();

    if (CONFIG.homeUrl) {
      // A real Home/Shop page has been configured — go there.
      window.location.href = CONFIG.homeUrl;
      return;
    }

    // This project currently contains only the Checkout page — there is no
    // Home or Shop page to inspect or link to yet, so inventing one would
    // point at a file that doesn't exist. The honest fallback is a real
    // navigation back to this page's own URL, which reloads it fresh: the
    // cart was already cleared in Local Storage when the order was saved
    // (see the submit handler below), so the reloaded page correctly shows
    // the empty-bag state rather than the demo products reappearing. This
    // is an actual page transition, not another toast.
    window.location.href = window.location.pathname + window.location.search;
  }

  successCloseBtn.addEventListener("click", handleContinueClick);
  successOverlay.addEventListener("click", function (e) {
    if (e.target === successOverlay) hideSuccess();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !successOverlay.hidden) hideSuccess();
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();

    if (isSubmitting || !RULES) return; // guard against duplicate submissions

    // 1. Validate shipping fields
    const fieldsValid = validateAllFields();

    // 2. Cart must contain at least one product
    if (cart.length === 0) {
      alertInline("Your bag is empty. Please add a product before checking out.");
      return;
    }

    // 3. Confirm Cash on Delivery is selected (the only method in Phase 1)
    const paymentSelected = form.querySelector('input[name="payment"]:checked');
    if (!paymentSelected) {
      alertInline("Please select a payment method.");
      return;
    }

    if (!fieldsValid) return;

    isSubmitting = true;
    placeOrderBtn.disabled = true;
    placeOrderBtn.querySelector("span").textContent = "Placing Order…";

    // 4. Calculate the final order amount
    const totals = calculateTotals();

    // 5. Build and save the complete order — number, customer, items,
    //    payment method and totals — in Local Storage.
    const order = {
      orderNumber: generateOrderNumber(),
      placedAt: new Date().toISOString(),
      customer: collectCustomerInfo(),
      paymentMethod: paymentSelected.value,
      items: cart,
      totals: totals,
    };
    writeJSON(CONFIG.lastOrderKey, order);

    // Small delay to simulate processing — this is a demo only; no real
    // backend call is made.
    window.setTimeout(function () {
      // 6. The order has been successfully saved — now, and only now,
      //    clear the cart and refresh the UI to reflect it.
      cart = [];
      writeJSON(CONFIG.cartKey, cart);
      renderCart();

      // If an Order Confirmation page exists in the project, this is where
      // you would redirect instead of showing the in-page success state:
      //   window.location.href = "order-confirmation.html";
      window.location.href = CONFIG.orderConfirmationUrl;
      return;

      placeOrderBtn.querySelector("span").textContent = "Place Order";
      isSubmitting = false;
      // Note: placeOrderBtn.disabled is left as-is deliberately — renderCart()
      // above already disabled it because the cart is now empty.
    }, 600);
  });

  // Lightweight inline notice for non-field errors (cart empty, no payment),
  // used instead of browser alert() per the brand's elegant-UI requirement.
  let inlineNoticeTimeout = null;
  function alertInline(message) {
    let notice = document.getElementById("checkoutInlineNotice");
    if (!notice) {
      notice = document.createElement("div");
      notice.id = "checkoutInlineNotice";
      notice.setAttribute("role", "alert");
      notice.style.cssText =
        "position:fixed;left:50%;bottom:28px;transform:translateX(-50%);" +
        "background:var(--accent);color:var(--on-accent);padding:13px 22px;" +
        "border-radius:999px;font-size:13px;font-weight:600;z-index:200;" +
        "box-shadow:var(--shadow-lifted);max-width:90vw;text-align:center;";
      document.body.appendChild(notice);
    }
    notice.textContent = message;
    notice.style.opacity = "1";
    clearTimeout(inlineNoticeTimeout);
    inlineNoticeTimeout = window.setTimeout(function () {
      notice.style.opacity = "0";
    }, 3200);
  }

  /* ---------------------------------------------------------
     INIT
  --------------------------------------------------------- */
  // The saved promo code is checked again, so the discount always matches the current prices
  async function refreshDiscount() {
    if (!discount || !discount.code) { discount = null; return; }
    const rule = await GouriSettings.promo(discount.code);
    if (!rule) {
      discount = null;
      try { localStorage.removeItem(CONFIG.discountKey); } catch (err) { /* ignore */ }
      return;
    }
    const subtotal = cart.reduce(function (sum, item) {
      return sum + (Number(item.price) || 0) * (Number(item.quantity) || 1);
    }, 0);
    discount = { code: discount.code, amount: GouriSettings.discountAmount(rule, subtotal) };
    writeJSON(CONFIG.discountKey, discount);
  }

  async function init() {
    initTheme();
    try {
      RULES = await GouriSettings.load();
      loadCart();
      // prices come from the database, not from what was saved earlier
      cart = await GouriSettings.refreshItems(cart);
      writeJSON(CONFIG.cartKey, cart);
      await refreshDiscount();
    } catch (err) {
      placeOrderBtn.disabled = true;
      alertInline("Cannot reach the server. Please try again.");
      return;
    }
    renderCart();
  }

  document.addEventListener("DOMContentLoaded", init);
})();