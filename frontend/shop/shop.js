/* =========================================================
   GOURI – Shop page logic
   Search, category filter, price/sale filters, sort,
   load more, wishlist, cart, light/dark theme (localStorage)
   ========================================================= */

/* ---------- Products come from the API (GET /api/products) ---------- */
const API = location.port === '5000' ? '/api' : 'http://localhost:5000/api';
let PRODUCTS = [];            // filled by loadProducts()
let loadState = 'loading';    // 'loading' | 'ready' | 'error'

/* turn one API product into the shape the cards use */
const fromApi = (p) => ({
  id: String(p._id), name: p.name, cat: p.category, price: Number(p.price),
  old: p.oldPrice || null, rating: Number(p.rating) || 0, reviews: Number(p.reviewsCount) || 0,
  img: p.image || ''
});
/* image path from the database (relative paths are relative to the shop folder) */
const imgSrc = (u) => u;
const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const PAGE_SIZE = 6;

/* ---------- Storage helpers ---------- */
const store = {
  get(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } },
  set(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch { } }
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
  variant: '', image: (/^(https?:)?\/\//.test(p.img) || p.img.startsWith('/')) ? p.img : '../shop/' + p.img, category: p.cat, brand: 'GOURI'
});
let wishlist = loadList('gouri_wishlist');   // [{id, name, price, ...}]
let cart = loadList('gouri_cart');           // [{id, name, price, quantity, ...}]
const inWish = (id) => wishlist.some((i) => String(i.id) === String(id));
const inBag = (id) => cart.some((i) => String(i.id) === String(id));

/* ---------- State ---------- */
const state = { cat: 'all', query: '', sort: 'featured', maxPrice: null, onSale: false, topRated: false, visible: PAGE_SIZE };  // maxPrice null = no price limit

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
    (state.maxPrice === null || p.price <= state.maxPrice) &&
    (!state.onSale || p.old) &&
    (!state.topRated || p.rating >= 4.8)
  );
  switch (state.sort) {
    case 'price-asc': list.sort((a, b) => a.price - b.price); break;
    case 'price-desc': list.sort((a, b) => b.price - a.price); break;
    case 'rating': list.sort((a, b) => b.rating - a.rating); break;
    case 'name': list.sort((a, b) => a.name.localeCompare(b.name)); break;
  }
  return list;
}

/* ---------- Rendering ---------- */
function cardHTML(p) {
  const liked = inWish(p.id);
  const inCart = inBag(p.id);
  const off = p.old ? Math.round((1 - p.price / p.old) * 100) : 0;
  const name = esc(p.name), cat = esc(p.cat);
  const link = '../product_details/product-details.html?id=' + encodeURIComponent(p.id);
  return `
  <article class="card" data-id="${esc(p.id)}">
    <div class="card-media">
      ${off ? `<span class="tag-sale">-${off}%</span>` : ''}
      <div class="card-actions">
        <button class="round-btn wish ${liked ? 'on' : ''}" aria-label="${liked ? 'Remove from' : 'Add to'} wishlist" aria-pressed="${liked}">${ICON.heart}</button>
        <a class="round-btn" href="${link}" aria-label="View ${name}">${ICON.eye}</a>
      </div>
      <a href="${link}" tabindex="-1" aria-hidden="true" style="display:block;height:100%">
        <span class="ph">GOURI</span>
        <img src="${esc(imgSrc(p.img))}" alt="${name}" loading="lazy" onerror="this.remove()">
      </a>
    </div>
    <div class="card-body">
      <span class="cat">${cat}</span>
      <a class="name" href="${link}" title="${name}">${name}</a>
      <div class="rating">${ICON.star}<b>${p.rating.toFixed(1)}</b> · (${p.reviews})</div>
      <div class="price-row">
        <span class="price">${money(p.price)}</span>
        ${p.old ? `<span class="old">${money(p.old)}</span>` : ''}
      </div>
      <button class="add-btn ${inCart ? 'added' : ''}">${inCart ? 'In your bag' : ICON.plus + ' Add to bag'}</button>
    </div>
  </article>`;
}

const EMPTY_TEXT = emptyMsg.textContent;

function showMessage(text, withRetry) {
  grid.innerHTML = '';
  emptyMsg.innerHTML = esc(text) + (withRetry ? ' <button class="link-btn" id="retryBtn" type="button">Try again</button>' : '');
  emptyMsg.hidden = false;
  loadWrap.hidden = true;
  resultCount.textContent = loadState === 'loading' ? 'Loading products…' : 'Products unavailable';
  const r = $('retryBtn'); if (r) r.addEventListener('click', loadProducts);
}

function render() {
  if (loadState === 'loading') return showMessage('Loading products…');
  if (loadState === 'error') return showMessage('Could not load products. Please check that the server is running.', true);
  emptyMsg.textContent = EMPTY_TEXT;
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
  $('filterDot').hidden = !(state.maxPrice !== null || state.onSale || state.topRated);
}

function updateCounts() {
  const w = $('wishCount'), c = $('cartCount');
  const cartQty = cart.reduce((s, i) => s + qtyOf(i), 0);
  w.textContent = wishlist.length; w.dataset.zero = wishlist.length ? '0' : '1';
  c.textContent = cartQty; c.dataset.zero = cartQty ? '0' : '1';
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
  const id = card.dataset.id;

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
  loadProducts();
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
  const slider = e.target;
  state.maxPrice = Number(slider.value) >= Number(slider.max) ? null : Number(slider.value);
  $('maxPriceVal').textContent = state.maxPrice === null ? 'No limit' : money(state.maxPrice);
  state.visible = PAGE_SIZE; render();
});
$('onSale').addEventListener('change', (e) => { state.onSale = e.target.checked; state.visible = PAGE_SIZE; render(); });
$('topRated').addEventListener('change', (e) => { state.topRated = e.target.checked; state.visible = PAGE_SIZE; render(); });
$('clearFilters').addEventListener('click', () => {
  state.maxPrice = null; state.onSale = false; state.topRated = false; state.visible = PAGE_SIZE;
  $('maxPrice').value = $('maxPrice').max; $('maxPriceVal').textContent = 'No limit';
  $('onSale').checked = false; $('topRated').checked = false;
  render();
});

$('loadMore').addEventListener('click', () => { state.visible += PAGE_SIZE; render(); });
const _sj = $('searchJump'); if (_sj) _sj.addEventListener('click', () => { $('searchInput').focus(); $('searchInput').scrollIntoView({ behavior: 'smooth', block: 'center' }); });

/* theme toggle */
$('themeToggle').addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem('gouri_theme', next); } catch { }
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

/* The price slider goes from the cheapest to the most expensive product in the database */
function setupPriceSlider() {
  const slider = $('maxPrice');
  if (!PRODUCTS.length) return;
  const prices = PRODUCTS.map((p) => p.price);
  slider.min = Math.floor(Math.min(...prices) / 10) * 10;
  slider.max = Math.ceil(Math.max(...prices) / 10) * 10;
  slider.step = 10;
  if (state.maxPrice !== null && state.maxPrice >= Number(slider.max)) state.maxPrice = null;
  slider.value = state.maxPrice === null ? slider.max : state.maxPrice;
  $('maxPriceVal').textContent = state.maxPrice === null ? 'No limit' : money(state.maxPrice);
}

/* GET /api/products (+ ?category= when a category pill is selected) */
async function loadProducts() {
  loadState = 'loading'; render();
  try {
    const url = API + '/products' + (state.cat !== 'all' ? '?category=' + encodeURIComponent(state.cat) : '');
    const res = await fetch(url);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const json = await res.json();
    PRODUCTS = (json.data || []).map(fromApi);
    setupPriceSlider();
    loadState = 'ready';
  } catch (err) {
    console.error('Failed to load products:', err);
    PRODUCTS = []; loadState = 'error';
  }
  render();
}

updateCounts();
loadProducts();