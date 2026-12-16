/* GOURI store rules (delivery, tax, promo codes) come from the API: GET /api/settings
   Used by the cart, checkout, wishlist, product details and order pages.
   window.GouriSettings = { load, promo, discountAmount, refreshItems } */
(function () {
  "use strict";
  var API = location.port === "5000" ? "/api" : "http://localhost:5000/api";
  var cache = null;

  // Rules object: { deliveryFee, freeDeliveryFrom, taxRate, giftFrom, maxQty, deliveryDays, dispatchHours }
  function load() {
    if (!cache) {
      cache = fetch(API + "/settings")
        .then(function (res) {
          if (!res.ok) throw new Error("settings " + res.status);
          return res.json();
        })
        .then(function (json) { return json.data; });
      cache.catch(function () { cache = null; }); // so the next call can try again
    }
    return cache;
  }

  // Promo rule for a code, or null if the code is not valid
  function promo(code) {
    code = String(code || "").trim().toUpperCase();
    if (!code) return Promise.resolve(null);
    return fetch(API + "/settings/promo/" + encodeURIComponent(code)).then(function (res) {
      if (res.status === 400 || res.status === 404) return null;
      if (!res.ok) throw new Error("promo " + res.status);
      return res.json().then(function (json) { return json.data; });
    });
  }

  // Flat EGP discount of a promo rule for a subtotal
  function discountAmount(rule, subtotal) {
    if (!rule) return 0;
    if (rule.type === "percent") return Math.round(subtotal * rule.value) / 100;
    return Math.min(rule.value, subtotal);
  }

  // Takes saved items (cart or wishlist) and returns them with the current name and price
  // from the database. Items whose product no longer exists are dropped.
  function refreshItems(items) {
    if (!items.length) return Promise.resolve(items);
    return fetch(API + "/products").then(function (res) {
      if (!res.ok) return items;
      return res.json().then(function (json) {
        var byId = {};
        (json.data || []).forEach(function (p) { byId[p._id] = p; });
        return items
          .filter(function (i) { return byId[i.id]; })
          .map(function (i) {
            return Object.assign({}, i, { name: byId[i.id].name, price: Number(byId[i.id].price) });
          });
      });
    });
  }

  window.GouriSettings = { load: load, promo: promo, discountAmount: discountAmount, refreshItems: refreshItems };
})();
