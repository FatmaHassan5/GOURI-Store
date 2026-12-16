/* ============================================================
   GOURI WISHLIST — wishlist.js
   Vanilla JS. No dependencies.

   SHARED DATA CONTRACT (same keys/shape as cart.js + checkout.js)
   "gouri_wishlist"  JSON array: { id, name, price, variant?, image?, category?, brand? }
   "gouri_cart"      JSON array: { id, name, price, quantity, variant?, image?, ... }
   "gouri_discount"  JSON { code, amount } — refreshed when the cart changes
   "gouri_theme"     plain string "light" | "dark" (never JSON.parse it)

   PUBLIC API (for the Shop / Product pages — load this file there too):
     GOURI.toggleWishlist(product) -> true if now saved, false if removed
     GOURI.addToWishlist(product)  -> true if added, false if already there/invalid
     GOURI.removeFromWishlist(id)
     GOURI.isInWishlist(id)        -> boolean
   product needs id, name, price. Optional: variant, image, category, brand.
   On pages without #wishItems this file only exposes the API.
   ============================================================ */
(function () {
    "use strict";

    const CONFIG = {
        wishlistKey: "gouri_wishlist",
        cartKey: "gouri_cart",
        discountKey: "gouri_discount",
        themeKey: "gouri_theme",
        maxQty: 1, // replaced by the value from GET /api/settings when the page loads
    };

    const $ = (id) => document.getElementById(id);
    const money = (n) => "EGP " + Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 });
    const esc = (s) =>
        String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

    function readJSON(key, fallback) {
        try {
            const raw = localStorage.getItem(key);
            if (raw === null) return fallback;
            const v = JSON.parse(raw);
            return v == null ? fallback : v;
        } catch (err) { return fallback; }
    }
    function writeJSON(key, value) {
        try { localStorage.setItem(key, JSON.stringify(value)); } catch (err) { /* storage full/blocked */ }
    }

    /* ---------------- DATA ---------------- */
    function normalize(p) {
        if (!p || typeof p !== "object") return null;
        const price = Number(p.price);
        if (p.id == null || !p.name || !isFinite(price)) return null;
        return {
            id: String(p.id),
            name: String(p.name),
            price: price,
            variant: p.variant || "",
            image: p.image || "",
            category: p.category || "",
            brand: p.brand || "",
        };
    }
    function getWishlist() {
        const raw = readJSON(CONFIG.wishlistKey, []);
        return (Array.isArray(raw) ? raw : []).map(normalize).filter(Boolean);
    }
    function getCart() {
        const raw = readJSON(CONFIG.cartKey, []);
        return Array.isArray(raw) ? raw : [];
    }
    const qtyOf = (i) => Math.floor(Number(i.quantity != null ? i.quantity : i.qty)) || 1;

    /* ---------------- PUBLIC API ---------------- */
    function isInWishlist(id) {
        return getWishlist().some((i) => i.id === String(id));
    }
    function addToWishlist(product) {
        const item = normalize(product);
        if (!item) return false;
        const list = getWishlist();
        if (list.some((i) => i.id === item.id)) return false;
        list.push(item);
        writeJSON(CONFIG.wishlistKey, list);
        refresh();
        return true;
    }
    function removeFromWishlist(id) {
        const list = getWishlist().filter((i) => i.id !== String(id));
        writeJSON(CONFIG.wishlistKey, list);
        refresh();
    }
    function toggleWishlist(product) {
        if (product && isInWishlist(product.id)) { removeFromWishlist(product.id); return false; }
        return addToWishlist(product);
    }

    window.GOURI = window.GOURI || {};
    window.GOURI.addToWishlist = addToWishlist;
    window.GOURI.removeFromWishlist = removeFromWishlist;
    window.GOURI.toggleWishlist = toggleWishlist;
    window.GOURI.isInWishlist = isInWishlist;

    const listEl = $("wishItems");
    if (!listEl) return; // API-only mode (Shop / Product pages)

    /* ---------------- CART HELPERS ---------------- */
    // Keeps gouri_discount.amount correct after the bag changes.
    function syncDiscount(cart) {
        const d = readJSON(CONFIG.discountKey, null);
        if (!d || !d.code) return;
        const subtotal = cart.reduce((s, i) => s + Number(i.price) * qtyOf(i), 0);
        GouriSettings.promo(d.code).then(function (rule) {
            if (!rule) return;
            writeJSON(CONFIG.discountKey, { code: String(d.code).toUpperCase(), amount: GouriSettings.discountAmount(rule, subtotal) });
        }).catch(function () { /* the cart page checks the code again */ });
    }

    // Returns "added" | "increased" | "maxed"
    function putInCart(cart, item) {
        const existing = cart.find((i) => String(i.id) === item.id);
        if (existing) {
            const q = qtyOf(existing);
            if (q >= CONFIG.maxQty) return "maxed";
            existing.quantity = q + 1;
            delete existing.qty;
            return "increased";
        }
        cart.push({
            id: item.id, name: item.name, price: item.price, quantity: 1,
            variant: item.variant, image: item.image, category: item.category, brand: item.brand,
        });
        return "added";
    }

    function moveToBag(id) {
        const wishlist = getWishlist();
        const item = wishlist.find((i) => i.id === String(id));
        if (!item) return;
        const cart = getCart();
        const result = putInCart(cart, item);
        if (result === "maxed") return toast("Maximum of " + CONFIG.maxQty + " already in your bag");
        writeJSON(CONFIG.cartKey, cart);
        syncDiscount(cart);
        writeJSON(CONFIG.wishlistKey, wishlist.filter((i) => i.id !== item.id));
        refresh();
        toast(result === "added" ? "Added to your bag" : "Quantity updated in your bag");
    }

    function moveAllToBag() {
        const wishlist = getWishlist();
        if (!wishlist.length) return;
        const cart = getCart();
        const keep = [];
        let moved = 0;
        wishlist.forEach((item) => {
            if (putInCart(cart, item) === "maxed") keep.push(item); else moved++;
        });
        writeJSON(CONFIG.cartKey, cart);
        syncDiscount(cart);
        writeJSON(CONFIG.wishlistKey, keep);
        refresh();
        toast(moved + " item" + (moved === 1 ? "" : "s") + " added to your bag" + (keep.length ? " (" + keep.length + " already at the limit)" : ""));
    }

    /* ---------------- HOST (Yara) ---------------- */
    const hostText = $("hostText");
    const HOST_TEXT = {
        filled: "Everything you love lives here. Pick your favourites and I'll help you move them to your bag.",
        empty: "Your wishlist is empty for now. Tap the heart on anything you love in the shop and I'll keep it safe here.",
    };
    // [selector, tip] — shown while the mouse / keyboard focus is on that control
    const HOST_TIPS = [
        [".wish-item .wish-btn--primary", "Love it? Add it to your bag and it's yours."],
        [".wish-item__remove", "Changed your mind? No worries, you can always save it again."],
        ["#addAllBtn", "Ready? I'll move everything to your bag in one go."],
        ["#clearBtn", "Want a fresh start? This clears your whole list."],
    ];
    let hostBase = HOST_TEXT.filled;
    function setHost(text) { if (hostText) hostText.textContent = text; }
    function hostTip(e) {
        if (!hostText || !e.target.closest) return;
        for (let i = 0; i < HOST_TIPS.length; i++) {
            if (e.target.closest(HOST_TIPS[i][0])) { setHost(HOST_TIPS[i][1]); return; }
        }
    }
    function hostReset(e) {
        if (!hostText || !e.target.closest) return;
        if (e.target.closest(".wish-item .wish-btn, .wish-item__remove, #addAllBtn, #clearBtn")) setHost(hostBase);
    }
    document.addEventListener("mouseover", hostTip);
    document.addEventListener("focusin", hostTip);
    document.addEventListener("mouseout", hostReset);
    document.addEventListener("focusout", hostReset);

    /* ---------------- RENDER ---------------- */
    function render() {
        const wishlist = getWishlist();
        const cart = getCart();
        const inBag = {};
        cart.forEach((i) => { inBag[String(i.id)] = qtyOf(i); });

        const n = wishlist.length;
        const value = wishlist.reduce((s, i) => s + i.price, 0);
        const inBagCount = wishlist.filter((i) => inBag[i.id]).length;
        const label = n + " saved item" + (n === 1 ? "" : "s");

        $("wishEyebrow").textContent = label;
        $("wishCountPill").textContent = n + " item" + (n === 1 ? "" : "s");
        $("sumCount").textContent = n;
        $("sumInBag").textContent = inBagCount;
        $("sumValue").textContent = money(value);
        $("wishEmpty").hidden = n !== 0;
        $("addAllBtn").disabled = n === 0;
        $("clearBtn").hidden = n === 0;
        $("wishLayout").classList.toggle("is-empty", n === 0);

        hostBase = n === 0 ? HOST_TEXT.empty : HOST_TEXT.filled;
        setHost(hostBase);

        listEl.innerHTML = wishlist
            .map(function (i) {
                const img = i.image
                    ? '<img class="wish-item__image" src="' + esc(i.image) + '" alt="' + esc(i.name) + '" loading="lazy" onerror="this.removeAttribute(\'src\');this.classList.add(\'wish-item__image--blank\')">'
                    : '<span class="wish-item__image wish-item__image--blank" aria-hidden="true"></span>';
                const note = inBag[i.id]
                    ? '<span class="wish-item__bag-note"><svg width="13" height="10" viewBox="0 0 13 10" fill="none" aria-hidden="true"><path d="M1 5L4.5 8.5L12 1" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>Already in your bag (' + inBag[i.id] + ')</span>'
                    : "";
                return (
                    '<li class="wish-item" data-id="' + esc(i.id) + '">' + img +
                    '<div class="wish-item__body">' +
                    '<div class="wish-item__top"><div>' +
                    (i.brand || i.category ? '<p class="wish-item__brand">' + esc(i.brand || i.category) + "</p>" : "") +
                    '<h3 class="wish-item__name">' + esc(i.name) + "</h3></div>" +
                    '<p class="wish-item__price">' + money(i.price) + "</p></div>" +
                    (i.variant ? '<p class="wish-item__variant">' + esc(i.variant) + "</p>" : "") +
                    note +
                    '<div class="wish-item__actions">' +
                    '<button type="button" class="wish-btn wish-btn--primary" data-action="bag">Add to Bag</button>' +
                    '<button type="button" class="wish-item__remove" data-action="remove" aria-label="Remove ' + esc(i.name) + ' from wishlist">Remove</button>' +
                    "</div></div></li>"
                );
            })
            .join("");

        const cartCount = cart.reduce((s, i) => s + qtyOf(i), 0);
        const badge = $("cartCountBadge");
        badge.textContent = cartCount;
        badge.hidden = cartCount === 0;
    }
    function refresh() { render(); }

    /* ---------------- EVENTS ---------------- */
    listEl.addEventListener("click", function (e) {
        const btn = e.target.closest("button[data-action]");
        if (!btn) return;
        const id = btn.closest(".wish-item").dataset.id;
        if (btn.dataset.action === "bag") moveToBag(id);
        if (btn.dataset.action === "remove") { removeFromWishlist(id); toast("Removed from your wishlist"); }
    });
    $("addAllBtn").addEventListener("click", moveAllToBag);
    $("clearBtn").addEventListener("click", function () {
        if (!getWishlist().length) return;
        if (!confirm("Remove all items from your wishlist?")) return;
        writeJSON(CONFIG.wishlistKey, []);
        refresh();
    });

    /* ---------------- THEME (plain string, same as checkout.js) ---------------- */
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

    /* ---------------- TOAST ---------------- */
    let toastTimer;
    function toast(msg) {
        const t = $("toast");
        t.textContent = msg;
        t.classList.add("show");
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () { t.classList.remove("show"); }, 2000);
    }

    /* ---------------- INIT ---------------- */
    render();
    // max quantity comes from the API; saved prices are refreshed from the database
    GouriSettings.load().then(function (rules) {
        CONFIG.maxQty = rules.maxQty;
        return GouriSettings.refreshItems(getWishlist());
    }).then(function (list) {
        writeJSON(CONFIG.wishlistKey, list);
        render();
    }).catch(function () { /* offline: keep the saved list */ });
    window.addEventListener("storage", function (e) {
        if (e.key === null || [CONFIG.wishlistKey, CONFIG.cartKey, CONFIG.themeKey].indexOf(e.key) !== -1) {
            if (e.key === CONFIG.themeKey && (e.newValue === "dark" || e.newValue === "light")) applyTheme(e.newValue, false);
            render();
        }
    });
})();