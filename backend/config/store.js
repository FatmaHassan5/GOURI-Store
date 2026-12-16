// Store rules used by the cart, checkout and order pages.
// They are served by GET /api/settings, so the frontend has no hard-coded numbers.
module.exports = {
  deliveryFee: 60,         // EGP
  freeDeliveryFrom: 1500,  // EGP subtotal
  taxRate: 0.072,
  giftFrom: 2000,          // EGP subtotal for the free gift
  maxQty: 10,              // max quantity of one product in the cart
  deliveryDays: '2–3',     // business days
  dispatchHours: 24,
  promoCodes: {
    ELEGANCE20: { type: 'percent', value: 10, label: '10% off' }
  }
};
