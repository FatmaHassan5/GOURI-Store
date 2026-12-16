/* GOURI – Order Confirmation logic
   Reads the order saved by checkout.js in localStorage ("gouri_last_order"):
   { orderNumber, placedAt, customer:{fullName,email,phone,address,city,postalCode,instructions},
     paymentMethod, items:[{id,name,variant,image,price,quantity,brand,category}],
     totals:{subtotal,discountAmount,delivery,tax,total} }
   Theme uses the same plain-string key as every page: "gouri_theme". */
(function () {
  const $ = (id) => document.getElementById(id);
  const money = (n) => { n = Number(n) || 0; return 'EGP ' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }); };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* This page only makes sense right after checkout. No saved order -> back to the shop. */
  let order = null;
  try {
    const saved = JSON.parse(localStorage.getItem('gouri_last_order'));
    if (saved && Array.isArray(saved.items) && saved.items.length) order = saved;
  } catch (e) {}
  if (!order) { window.location.replace('../shop/shop.html'); return; }

  const qty = (i) => Number(i.quantity) || 1;
  // Every amount was calculated by checkout.js and saved with the order
  const t = order.totals || {};
  const subtotal = t.subtotal != null ? Number(t.subtotal) : order.items.reduce((s, i) => s + (Number(i.price) || 0) * qty(i), 0);
  const discount = Number(t.discountAmount) || 0;
  const delivery = Number(t.delivery) || 0;
  const tax = Number(t.tax) || 0;
  const total = t.total != null ? Number(t.total) : Math.max(subtotal - discount, 0) + delivery + tax;
  const c = order.customer || {};

  $('orderId').textContent = '#' + (order.orderNumber || '—');
  const d = new Date(order.placedAt);
  $('orderDate').textContent = isNaN(d) ? '—' : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  $('paymentTotal').textContent = money(total);
  $('subtotal').textContent = money(subtotal);
  $('discountLine').hidden = discount <= 0;
  $('discountAmt').textContent = '−' + money(discount);
  $('delivery').textContent = delivery === 0 ? 'Free' : money(delivery);
  $('tax').textContent = money(tax);
  $('total').textContent = money(total);
  const count = order.items.reduce((s, i) => s + qty(i), 0);
  $('itemsCount').textContent = count + (count === 1 ? ' Item' : ' Items');
  $('custName').textContent = c.fullName || '—';
  $('custAddr').innerHTML = [c.address, [c.city, c.postalCode].filter(Boolean).join(', '), 'Egypt'].filter(Boolean).map(esc).join('<br>');
  $('custPhone').textContent = c.phone || '—';
  if (c.email) $('guideEmail').textContent = 'A copy of your order was sent to ' + c.email + '.';

  /* delivery and dispatch estimates come from the API (GET /api/settings) */
  GouriSettings.load().then((s) => {
    $('deliveryDays').textContent = s.deliveryDays + ' Business Days';
    $('dispatchTime').textContent = 'Within ' + s.dispatchHours + ' hours';
  }).catch(() => {});

  /* cart badge in the navigation bar */
  try {
    const cart = JSON.parse(localStorage.getItem('gouri_cart')) || [];
    const n = cart.reduce((s, i) => s + (Number(i.quantity != null ? i.quantity : i.qty) || 1), 0);
    $('cartCountBadge').textContent = n;
    $('cartCountBadge').hidden = n === 0;
  } catch (e) {}

  const BLANK = "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="76" height="76"><rect width="76" height="76" fill="#d9d9d9"/><path d="M24 50l9-10 7 7 12-15 10 18" stroke="#f2a62e" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>');
  $('items').innerHTML = order.items.map((i) => {
    const meta = (i.variant ? i.variant + ' • ' : '') + 'Qty: ' + qty(i);
    return `
    <article class="item">
      <img src="${esc(i.image || BLANK)}" alt="${esc(i.name)}" onerror="this.onerror=null;this.src='${BLANK}'">
      <div class="item-info">
        <p class="item-name">${esc(i.name)}</p>
        <p class="item-meta">${esc(meta)}</p>
        ${(i.brand || i.category) ? `<span class="item-tag">${esc(i.brand || i.category)}</span>` : ''}
      </div>
      <span class="item-price">${money((Number(i.price) || 0) * qty(i))}</span>
    </article>`;
  }).join('');

  /* Light / Dark theme — same rule as Home: dark only if the user chose it */
  const root = document.documentElement;
  function applyTheme(theme) {
    root.setAttribute('data-theme', theme);
    const btn = $('themeToggle');
    btn.setAttribute('aria-pressed', theme === 'dark' ? 'true' : 'false');
    btn.setAttribute('aria-label', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
    btn.querySelector('.t-label').textContent = theme === 'dark' ? 'Light' : 'Dark';
  }
  let savedTheme = null;
  try { savedTheme = localStorage.getItem('gouri_theme'); } catch (e) {}
  applyTheme(savedTheme === 'dark' ? 'dark' : 'light');
  $('themeToggle').addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    try { localStorage.setItem('gouri_theme', next); } catch (e) {}
  });

  /* Toast + buttons */
  const toast = $('toast');
  let tm;
  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(tm);
    tm = setTimeout(() => toast.classList.remove('show'), 2800);
  }
  $('infoBtn').addEventListener('click', () => showToast('A copy of your order was sent to your email.'));
  $('printBtn').addEventListener('click', () => window.print());
})();
