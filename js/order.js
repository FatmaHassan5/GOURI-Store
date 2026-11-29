/* GOURI – Order Confirmation logic (frontend demo) */
(function () {
  const $ = (id) => document.getElementById(id);
  const money = (n) => '$' + n.toFixed(2);

  const demoOrder = {
    id: '#GR-2026-89412',
    date: 'Oct 24, 2026',
    taxRate: 0.08,
    customer: {
      name: 'Lady Eleanor Vance',
      address: ['742 Evergreen Terrace, Suite 4B', 'San Francisco, CA 94107', 'United States'],
      phone: '+1 (415) 890-4211'
    },
    items: [
      { name: 'Rose Glow Serum', meta: '30ml vial • Qty: 1', tag: 'Cellular Radiance Elixir', price: 55.80, img: 'images/rose-serum.svg' },
      { name: 'Hydrating Face Cream', meta: '50ml pot • Qty: 1', tag: 'Deep Dermal Quench', price: 54.00, img: 'images/face-cream.svg' },
      { name: 'Miniature Botanical Mist', meta: '15ml travel atomizer • Qty: 1', tag: 'Complimentary Atelier Offering', price: 0, img: 'images/atomizer.svg', gift: true }
    ]
  };

  /* If the checkout page saved an order in localStorage ('gouriLastOrder'), it is used instead */
  let order = demoOrder;
  try {
    const saved = JSON.parse(localStorage.getItem('gouriLastOrder'));
    if (saved && saved.items && saved.items.length) order = Object.assign({}, demoOrder, saved);
  } catch (e) {}

  const subtotal = order.items.reduce((s, i) => s + i.price, 0);
  const tax = +(subtotal * order.taxRate).toFixed(2);
  const total = subtotal + tax;

  $('orderId').textContent = order.id;
  $('orderDate').textContent = order.date;
  $('paymentTotal').textContent = money(total);
  $('subtotal').textContent = money(subtotal);
  $('tax').textContent = money(tax);
  $('total').textContent = money(total);
  $('itemsCount').textContent = order.items.length + ' Items';
  $('cartBadge').textContent = order.items.filter(i => !i.gift).length;
  $('custName').textContent = order.customer.name;
  $('custAddr').innerHTML = order.customer.address.join('<br>');
  $('custPhone').textContent = order.customer.phone;

  $('items').innerHTML = order.items.map(i => `
    <article class="item ${i.gift ? 'gift' : ''}">
      ${i.gift ? '<span class="gift-tag">GIFT</span>' : ''}
      <img src="${i.img}" alt="${i.name}">
      <div class="item-info">
        <p class="item-name">${i.name}</p>
        <p class="item-meta">${i.meta}</p>
        <span class="item-tag">${i.tag}</span>
      </div>
      <span class="item-price">${i.gift ? 'FREE' : money(i.price)}</span>
    </article>`).join('');

  /* Light / Dark theme */
  const root = document.documentElement;
  const savedTheme = localStorage.getItem('gouriTheme') ||
    (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  root.setAttribute('data-theme', savedTheme);
  $('themeToggle').addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    localStorage.setItem('gouriTheme', next);
  });

  /* Toast + buttons */
  const toast = $('toast');
  let t;
  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(t);
    t = setTimeout(() => toast.classList.remove('show'), 2800);
  }
  $('infoBtn').addEventListener('click', () => showToast('Your application ritual guide was sent to your email.'));
  $('printBtn').addEventListener('click', () => window.print());
})();
