(function () {
  'use strict';
  // Same-origin when served by the Express server (port 5000), otherwise call it directly
  const API = location.port === '5000' ? '/api' : 'http://localhost:5000/api';
  const $ = (id) => document.getElementById(id);
  let editingId = null;

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const imgSrc = (p) => (/^(https?:|\/|data:)/.test(p) ? p : '../' + p);

  async function api(path, options) {
    let res;
    try {
      res = await fetch(API + path, options);
    } catch (e) {
      throw new Error('Cannot reach the server. Is it running (npm run dev)?');
    }
    let data = {};
    try { data = await res.json(); } catch (e) {}
    if (!res.ok) throw new Error(data.error || 'Request failed (' + res.status + ')');
    return data;
  }
  const json = (method, body) => ({ method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

  let toastTimer;
  function toast(msg) {
    const t = $('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2800);
  }

  // ---------- READ: GET /api/products (?category=) ----------
  let products = [];
  async function load() {
    const rows = $('rows');
    rows.innerHTML = '<tr><td colspan="5" class="state">Loading…</td></tr>';
    try {
      const cat = $('filterCat').value;
      const res = await api('/products' + (cat ? '?category=' + encodeURIComponent(cat) : ''));
      products = res.data;
      $('count').textContent = '(' + res.count + ')';
      render();
    } catch (e) {
      rows.innerHTML = '<tr><td colspan="5" class="state">' + esc(e.message) + '</td></tr>';
    }
  }
  function render() {
    if (!products.length) { $('rows').innerHTML = '<tr><td colspan="5" class="state">No products found.</td></tr>'; return; }
    $('rows').innerHTML = products.map((p) =>
      '<tr><td><img class="thumb" src="' + esc(imgSrc(p.image)) + '" alt="" onerror="this.removeAttribute(\'src\')"></td>' +
      '<td>' + esc(p.name) + '</td><td>' + esc(p.category) + '</td>' +
      '<td>EGP ' + esc(p.price) + (p.oldPrice ? '<span class="old">EGP ' + esc(p.oldPrice) + '</span>' : '') + '</td>' +
      '<td><button class="row-btn" data-edit="' + esc(p._id) + '">Edit</button><button class="row-btn del" data-del="' + esc(p._id) + '">Delete</button></td></tr>'
    ).join('');
  }

  // ---------- CREATE / UPDATE: POST and PUT ----------
  function resetForm() {
    editingId = null; $('productForm').reset();
    $('formTitle').textContent = 'Add a product'; $('saveBtn').textContent = 'Add product';
    $('cancelBtn').hidden = true; $('formError').hidden = true;
  }
  $('cancelBtn').addEventListener('click', resetForm);

  $('productForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const body = {
      name: $('fName').value, category: $('fCategory').value,
      price: $('fPrice').value, oldPrice: $('fOld').value === '' ? null : $('fOld').value,
      image: $('fImage').value, description: $('fDesc').value
    };
    const err = $('formError'); err.hidden = true;
    $('saveBtn').disabled = true;
    try {
      if (editingId) await api('/products/' + editingId, json('PUT', body));
      else await api('/products', json('POST', body));
      toast(editingId ? 'Product updated' : 'Product added');
      resetForm(); await load();   // refresh the table from the database
    } catch (ex) {
      err.textContent = ex.message; err.hidden = false;   // server's 400/404 message
    } finally { $('saveBtn').disabled = false; }
  });

  // ---------- Edit / Delete buttons in the table ----------
  $('rows').addEventListener('click', async (e) => {
    const editId = e.target.dataset.edit, delId = e.target.dataset.del;
    if (editId) {
      const p = products.find((x) => x._id === editId); if (!p) return;
      editingId = p._id;
      $('fName').value = p.name; $('fCategory').value = p.category; $('fPrice').value = p.price;
      $('fOld').value = p.oldPrice || ''; $('fImage').value = p.image; $('fDesc').value = p.description || '';
      $('formTitle').textContent = 'Edit product'; $('saveBtn').textContent = 'Save changes';
      $('cancelBtn').hidden = false; $('formError').hidden = true;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (delId) {
      const p = products.find((x) => x._id === delId);
      if (!confirm('Delete "' + (p ? p.name : 'this product') + '" and its reviews?')) return;
      try {
        const res = await api('/products/' + delId, { method: 'DELETE' });
        toast('Deleted (' + res.deletedReviews + ' reviews removed)');
        if (editingId === delId) resetForm();
        await load();
      } catch (ex) { toast(ex.message); }
    }
  });

  $('filterCat').addEventListener('change', load);

  // ---------- Theme (same key as the other pages) ----------
  $('themeToggle').addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('gouri_theme', next); } catch (e) {}
  });

  load();
})();
