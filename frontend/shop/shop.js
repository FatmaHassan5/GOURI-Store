/* =========================================================
   GOURI – Shop page logic
   Search, category filter, price/sale filters, sort,
   load more, wishlist, cart, light/dark theme (localStorage)
   ========================================================= */

/* ---------- Product data (replace images with your own files) ---------- */
const PRODUCTS = [
  { id: 1,  name: 'Rose Glow Serum',        cat: 'Skincare',     price: 68,  old: 80,   rating: 4.9, reviews: 128, img: 'images/products/rose-glow-serum.jpg' },
  { id: 2,  name: 'Hydrating Face Cream',   cat: 'Skincare',     price: 54,  old: null, rating: 4.8, reviews: 94,  img: 'images/products/hydrating-face-cream.jpg' },
  { id: 3,  name: 'Gentle Daily Cleanser',  cat: 'Skincare',     price: 36,  old: null, rating: 4.7, reviews: 62,  img: 'images/products/gentle-daily-cleanser.jpg' },
  { id: 4,  name: 'Daily Sun SPF 50',       cat: 'Skincare',     price: 42,  old: null, rating: 4.9, reviews: 81,  img: 'images/products/daily-sun-spf50.jpg' },
  { id: 5,  name: 'Nourishing Hair Mask',   cat: 'Haircare',     price: 48,  old: null, rating: 4.6, reviews: 45,  img: 'images/products/nourishing-hair-mask.jpg' },
  { id: 6,  name: 'Gouri Eau de Parfum',    cat: 'Fragrances',   price: 110, old: null, rating: 5.0, reviews: 39,  img: 'images/products/gouri-eau-de-parfum.jpg' },
  { id: 7,  name: 'Argan Repair Shampoo',   cat: 'Haircare',     price: 29,  old: 34,   rating: 4.5, reviews: 52,  img: 'images/products/argan-shampoo.jpg' },
  { id: 8,  name: 'Silk Hair Oil',          cat: 'Haircare',     price: 38,  old: null, rating: 4.7, reviews: 70,  img: 'images/products/silk-hair-oil.jpg' },
  { id: 9,  name: 'Velvet Body Butter',     cat: 'Body Care',    price: 44,  old: null, rating: 4.8, reviews: 88,  img: 'images/products/velvet-body-butter.jpg' },
  { id: 10, name: 'Rose Body Scrub',        cat: 'Body Care',    price: 32,  old: 40,   rating: 4.6, reviews: 57,  img: 'images/products/rose-body-scrub.jpg' },
  { id: 11, name: 'Amber Night Perfume',    cat: 'Fragrances',   price: 96,  old: null, rating: 4.9, reviews: 33,  img: 'images/products/amber-night-perfume.jpg' },
  { id: 12, name: 'Jade Facial Roller',     cat: 'Beauty Tools', price: 26,  old: null, rating: 4.4, reviews: 41,  img: 'images/products/jade-roller.jpg' },
  { id: 13, name: 'Rose Quartz Gua Sha',    cat: 'Beauty Tools', price: 31,  old: null, rating: 4.7, reviews: 64,  img: 'images/products/gua-sha.jpg' },
  { id: 14, name: 'Brightening Eye Cream',  cat: 'Skincare',     price: 58,  old: 65,   rating: 4.8, reviews: 76,  img: 'images/products/eye-cream.jpg' },
  { id: 15, name: 'Botanical Hand Cream',   cat: 'Body Care',    price: 22,  old: null, rating: 4.5, reviews: 49,  img: 'images/products/hand-cream.jpg' },
  { id: 16, name: 'Champagne Mist Parfum',  cat: 'Fragrances',   price: 125, old: null, rating: 4.9, reviews: 28,  img: 'images/products/champagne-mist.jpg' }
];

const PAGE_SIZE = 6;

/* ---------- Storage helpers ---------- */
const store = {
  get(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } },
  set(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch {} }
};
/* Shared data contract (same shape cart.js / wishlist.js / checkout.js read):
   item = { id, name, price, quantity, variant, image, category, brand }
   Old entries saved in another shape (plain ids, {id, qty}) are dropped on load. */
const MAX_QTY = 10;
const validItem = (i) => i && typeof i === 'object' && i.id != null && i.name && isFinite(Number(i.price));
const loadList = (key) => { const v = store.get(key, []); return Array.isArray(v) ? v.filter(validItem) : []; };
const qtyOf = (i) => Math.floor(Number(i.quantity != null ? i.quantity : i.qty)) || 1;
const toItem = (p) => ({
  id: String(p.id), name: p.name, price: p.price,
  variant: '', image: '../shop/' + p.img, category: p.cat, brand: 'GOURI'
});
let wishlist = loadList('gouri_wishlist');   // [{id, name, price, ...}]
let cart = loadList('gouri_cart');           // [{id, name, price, quantity, ...}]
const inWish = (id) => wishlist.some((i) => String(i.id) === String(id));
const inBag = (id) => cart.some((i) => String(i.id) === String(id));

/* ---------- State ---------- */
const state = { cat: 'all', query: '', sort: 'featured', maxPrice: 150, onSale: false, topRated: false, visible: PAGE_SIZE };

/* ---------- DOM ---------- */
const $ = (id) => document.getElementById(id);
const grid = $('grid'), resultCount = $('resultCount'), loadWrap = $('loadWrap'), loadNote = $('loadNote'), emptyMsg = $('empty');

/* ---------- Icons ---------- */
const ICON = {
  heart: '<svg viewBox="0 0 24 24"><path d="M12 20.5s-7.5-4.6-9.3-9.3A5 5 0 0 1 12 6.6a5 5 0 0 1 9.3 4.6c-1.8 4.7-9.3 9.3-9.3 9.3z"/></svg>',
  eye: '<svg viewBox="0 0 24 24"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  star: '<svg viewBox="0 0 24 24"><path d="m12 3 2.8 5.8 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.3l1.1-6.2L3 9.7l6.2-.9L12 3z"/></svg>',
  plus: '<svg viewBox="0 0 24 24" width="14" height="14"><path d="M12 5v14M5 12h14"/></svg>'
};

/* ---------- Currency (same EGP formatting as cart.js / order.js) ---------- */
const money = (n) => "EGP " + Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 });

/* ---------- Filtering + sorting ---------- */
function getFiltered() {
  const q = state.query.trim().toLowerCase();
  let list = PRODUCTS.filter((p) =>
    (state.cat === 'all' || p.cat === state.cat) &&
    (!q || p.name.toLowerCase().includes(q) || p.cat.toLowerCase().includes(q)) &&
    p.price <= state.maxPrice &&
    (!state.onSale || p.old) &&
    (!state.topRated || p.rating >= 4.8)
  );
  switch (state.sort) {
    case 'price-asc':  list.sort((a, b) => a.price - b.price); break;
    case 'price-desc': list.sort((a, b) => b.price - a.price); break;
    case 'rating':     list.sort((a, b) => b.rating - a.rating); break;
    case 'name':       list.sort((a, b) => a.name.localeCompare(b.name)); break;
  }
  return list;
}

/* ---------- Rendering ---------- */
function cardHTML(p) {
  const liked = inWish(p.id);
  const inCart = inBag(p.id);
  const off = p.old ? Math.round((1 - p.price / p.old) * 100) : 0;
  return `
  <article class="card" data-id="${p.id}">
    <div class="card-media">
      ${off ? `<span class="tag-sale">-${off}%</span>` : ''}
      <div class="card-actions">
        <button class="round-btn wish ${liked ? 'on' : ''}" aria-label="${liked ? 'Remove from' : 'Add to'} wishlist" aria-pressed="${liked}">${ICON.heart}</button>
        <a class="round-btn" href="../product_details/product-details.html?id=${p.id}" aria-label="View ${p.name}">${ICON.eye}</a>
      </div>
      <a href="../product_details/product-details.html?id=${p.id}" tabindex="-1" aria-hidden="true" style="display:block;height:100%">
        <span class="ph">GOURI</span>
        <img src="${p.img}" alt="${p.name}" loading="lazy" onerror="this.remove()">
      </a>
    </div>
    <div class="card-body">
      <span class="cat">${p.cat}</span>
      <a class="name" href="../product_details/product-details.html?id=${p.id}" title="${p.name}">${p.name}</a>
      <div class="rating">${ICON.star}<b>${p.rating.toFixed(1)}</b> · (${p.reviews})</div>
      <div class="price-row">
        <span class="price">${money(p.price)}</span>
        ${p.old ? `<span class="old">${money(p.old)}</span>` : ''}
      </div>
      <button class="add-btn ${inCart ? 'added' : ''}">${inCart ? 'In your bag' : ICON.plus + ' Add to bag'}</button>
    </div>
  </article>`;
}

function render() {
  const list = getFiltered();
  const shown = list.slice(0, state.visible);
  grid.innerHTML = shown.map(cardHTML).join('');
  resultCount.textContent = `Showing ${list.length} Botanical Product${list.length === 1 ? '' : 's'}`;
  emptyMsg.hidden = list.length > 0;
  loadWrap.hidden = list.length === 0 || shown.length >= list.length && list.length <= PAGE_SIZE;
  const done = shown.length >= list.length;
  $('loadMore').hidden = done;
  loadNote.textContent = list.length
    ? (done ? `Showing all ${list.length} formulas curated for morning and evening rituals`
            : `Showing ${shown.length} of ${list.length} formulas curated for morning and evening rituals`)
    : '';
  updateFilterDot();
}

function updateFilterDot() {
  $('filterDot').hidden = !(state.maxPrice < 150 || state.onSale || state.topRated);
}

function updateCounts() {
  const w = $('wishCount'), c = $('cartCount');
  const cartQty = cart.reduce((s, i) => s + qtyOf(i), 0);
  w.textContent = wishlist.length; w.dataset.zero = wishlist.length ? '0' : '1';
  c.textContent = cartQty;         c.dataset.zero = cartQty ? '0' : '1';
}

/* ---------- Toast ---------- */
let toastTimer;
function toast(msg) {
  const t = $('toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 1800);
}

/* ---------- Actions ---------- */
function toggleWish(id) {
  const p = PRODUCTS.find((x) => x.id === id);
  if (inWish(id)) { wishlist = wishlist.filter((x) => String(x.id) !== String(id)); toast('Removed from wishlist'); }
  else { wishlist.push(toItem(p)); toast(`${p.name} saved to wishlist`); }
  store.set('gouri_wishlist', wishlist);
  updateCounts();
}

function addToCart(id) {
  const p = PRODUCTS.find((x) => x.id === id);
  const line = cart.find((c) => String(c.id) === String(id));
  if (line) {
    if (qtyOf(line) >= MAX_QTY) { toast(`Maximum of ${MAX_QTY} already in your bag`); return; }
    line.quantity = qtyOf(line) + 1; delete line.qty;
  } else {
    cart.push(Object.assign(toItem(p), { quantity: 1 }));
  }
  store.set('gouri_cart', cart);
  updateCounts();
  toast(`${p.name} added to bag`);
}

/* ---------- Events ---------- */
grid.addEventListener('click', (e) => {
  const card = e.target.closest('.card');
  if (!card) return;
  const id = Number(card.dataset.id);

  if (e.target.closest('.wish')) {
    toggleWish(id);
    const btn = card.querySelector('.wish');
    const on = inWish(id);
    btn.classList.toggle('on', on);
    btn.setAttribute('aria-pressed', on);
    btn.setAttribute('aria-label', (on ? 'Remove from' : 'Add to') + ' wishlist');
  } else if (e.target.closest('.add-btn')) {
    addToCart(id);
    const btn = card.querySelector('.add-btn');
    btn.classList.add('added');
    btn.textContent = 'In your bag';
  }
});

$('pills').addEventListener('click', (e) => {
  const pill = e.target.closest('.pill');
  if (!pill) return;
  document.querySelectorAll('.pill').forEach((p) => p.classList.remove('active'));
  pill.classList.add('active');
  state.cat = pill.dataset.cat; state.visible = PAGE_SIZE;
  render();
});

let searchTimer;
$('searchInput').addEventListener('input', (e) => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => { state.query = e.target.value; state.visible = PAGE_SIZE; render(); }, 150);
});

$('sortSelect').addEventListener('change', (e) => { state.sort = e.target.value; state.visible = PAGE_SIZE; render(); });

$('filterBtn').addEventListener('click', (e) => {
  const panel = $('filterPanel');
  panel.hidden = !panel.hidden;
  e.currentTarget.setAttribute('aria-expanded', String(!panel.hidden));
});

$('maxPrice').addEventListener('input', (e) => {
  state.maxPrice = Number(e.target.value);
  $('maxPriceVal').textContent = money(state.maxPrice);
  state.visible = PAGE_SIZE; render();
});
$('onSale').addEventListener('change', (e) => { state.onSale = e.target.checked; state.visible = PAGE_SIZE; render(); });
$('topRated').addEventListener('change', (e) => { state.topRated = e.target.checked; state.visible = PAGE_SIZE; render(); });
$('clearFilters').addEventListener('click', () => {
  state.maxPrice = 150; state.onSale = false; state.topRated = false; state.visible = PAGE_SIZE;
  $('maxPrice').value = 150; $('maxPriceVal').textContent = money(150);
  $('onSale').checked = false; $('topRated').checked = false;
  render();
});

$('loadMore').addEventListener('click', () => { state.visible += PAGE_SIZE; render(); });
const _sj = $('searchJump'); if (_sj) _sj.addEventListener('click', () => { $('searchInput').focus(); $('searchInput').scrollIntoView({ behavior: 'smooth', block: 'center' }); });

/* theme toggle */
$('themeToggle').addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem('gouri_theme', next); } catch {}
});

/* keep counts in sync if another tab changes storage */
window.addEventListener('storage', () => {
  wishlist = loadList('gouri_wishlist'); cart = loadList('gouri_cart');
  updateCounts(); render();
});

/* pre-select category from URL, e.g. shop.html?cat=Haircare */
const _qs = new URLSearchParams(location.search);
const urlCat = _qs.get('cat') || _qs.get('category');
const _norm = (t) => String(t).toLowerCase().replace(/[^a-z]/g, '');
if (urlCat) {
  const pill = [...document.querySelectorAll('.pill')].find((p) => _norm(p.dataset.cat) === _norm(urlCat));
  if (pill) { document.querySelector('.pill.active').classList.remove('active'); pill.classList.add('active'); state.cat = pill.dataset.cat; }
}

updateCounts();
render();