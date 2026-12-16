/* GOURI reviews: shows and adds reviews for the product in the URL (product-details.html?id=<product _id>).
   Fills the #acc-rev box of the "Customer Reviews" accordion. */
(function () {
  'use strict';
  const API = location.port === '5000' ? '/api' : 'http://localhost:5000/api';
  const box = document.getElementById('acc-rev');
  if (!box) return;
  const pid = new URLSearchParams(location.search).get('id');
  const pill = document.querySelector('#reviews .count-pill');
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const stars = (n) => '★'.repeat(n) + '☆'.repeat(5 - n);

  async function request(path, options) {
    let res;
    try {
      var sess = (window.GouriAuth && GouriAuth.getSession()) || null;
      if (sess && options && options.headers) options.headers['Authorization'] = 'Bearer ' + sess.token;
      res = await fetch(API + path, options);
    } catch (e) { throw new Error('Cannot reach the server.'); }
    let data = {}; try { data = await res.json(); } catch (e) {}
    if (!res.ok) throw new Error(data.error || 'Request failed (' + res.status + ')');
    return data;
  }

  box.innerHTML = '<div id="rvList"></div><form class="rv-form" id="rvForm" novalidate>' +
    '<h4>Write a review</h4><input id="rvName" placeholder="Your name" maxlength="60">' +
    '<select id="rvRating" aria-label="Rating"><option value="">Rating…</option><option value="5">★★★★★ 5</option><option value="4">★★★★ 4</option><option value="3">★★★ 3</option><option value="2">★★ 2</option><option value="1">★ 1</option></select>' +
    '<input id="rvTitle" placeholder="Title (optional)" maxlength="100"><textarea id="rvComment" rows="3" placeholder="Your review" maxlength="1000"></textarea>' +
    '<p class="rv-msg" id="rvMsg" role="alert" hidden></p><button type="submit">Submit review</button></form>';
  const _s = window.GouriAuth && GouriAuth.getSession();
  if (_s) { const n = document.getElementById('rvName'); n.value = _s.user.name; n.readOnly = true; }
  const list = document.getElementById('rvList'), msg = document.getElementById('rvMsg'), form = document.getElementById('rvForm');

  function say(text, type) { msg.textContent = text; msg.className = 'rv-msg ' + type; msg.hidden = !text; }

  // GET /api/reviews?productId=...
  async function loadReviews() {
    list.innerHTML = '<p class="rv-empty">Loading reviews…</p>';
    try {
      const res = await request('/reviews?productId=' + encodeURIComponent(pid));
      if (pill) pill.textContent = res.count;
      list.innerHTML = res.data.length ? res.data.map((r) =>
        '<article class="rv-item"><header><b>' + esc(r.reviewerName) + '</b><span class="stars" aria-label="' + r.rating + ' out of 5">' + stars(r.rating) + '</span></header>' +
        (r.title ? '<h4>' + esc(r.title) + '</h4>' : '') + '<p>' + esc(r.comment) + '</p>' +
        '<span class="rv-date">' + new Date(r.createdAt).toLocaleDateString() + '</span></article>'
      ).join('') : '<p class="rv-empty">No reviews yet. Be the first to write one!</p>';
    } catch (e) { list.innerHTML = '<p class="rv-empty">' + esc(e.message) + '</p>'; }
  }

  if (!pid) {   // page opened without ?id=
    list.innerHTML = '<p class="rv-empty">Open a product from the shop to see its reviews.</p>';
    form.hidden = true; return;
  }

  // POST /api/reviews
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); say('', '');
    const body = { productId: pid, reviewerName: document.getElementById('rvName').value, rating: document.getElementById('rvRating').value,
      title: document.getElementById('rvTitle').value, comment: document.getElementById('rvComment').value };
    const btn = form.querySelector('button'); btn.disabled = true;
    try {
      await request('/reviews', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      form.reset(); say('Thank you! Your review was added.', 'ok');
      await loadReviews();   // refresh the list from the database
    } catch (ex) { say(ex.message, 'err'); } finally { btn.disabled = false; }
  });

  loadReviews();
})();
