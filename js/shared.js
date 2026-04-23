/* ═══ SWEET CRUMB POS — SHARED JS ═══════════════════════════════════════════ */

// ─── SEED DATA ────────────────────────────────────────────────────────────────
const SEED_PRODUCTS = [
  { id: 1, name: "Butter Croissant",  category: "Pastries",  price: 45,  stock: 80, unit: "pcs", img: "🥐" },
  { id: 2, name: "Sourdough Loaf",    category: "Breads",    price: 120, stock: 30, unit: "pcs", img: "🍞" },
  { id: 3, name: "Chocolate Muffin",  category: "Muffins",   price: 60,  stock: 50, unit: "pcs", img: "🧁" },
  { id: 4, name: "Cinnamon Roll",     category: "Pastries",  price: 70,  stock: 40, unit: "pcs", img: "🍩" },
  { id: 5, name: "Baguette",          category: "Breads",    price: 80,  stock: 25, unit: "pcs", img: "🥖" },
  { id: 6, name: "Blueberry Muffin",  category: "Muffins",   price: 65,  stock: 45, unit: "pcs", img: "🫐" },
  { id: 7, name: "Almond Tart",       category: "Tarts",     price: 90,  stock: 20, unit: "pcs", img: "🥧" },
  { id: 8, name: "Chocolate Éclair",  category: "Pastries",  price: 55,  stock: 35, unit: "pcs", img: "🍫" },
  { id: 9, name: "Whole Wheat Bread", category: "Breads",    price: 95,  stock: 22, unit: "pcs", img: "🥐" },
  { id: 10, name: "Lemon Tart",       category: "Tarts",     price: 85,  stock: 18, unit: "pcs", img: "🥧" },
  { id: 11, name: "Banana Bread",     category: "Breads",    price: 110, stock: 15, unit: "pcs", img: "🍌" },
  { id: 12, name: "Red Velvet Cake",  category: "Cakes",     price: 450, stock: 8,  unit: "pcs", img: "🎂" },
  { id: 13, name: "Cheesecake Slice", category: "Cakes",     price: 130, stock: 12, unit: "pcs", img: "🍰" },
  { id: 14, name: "Focaccia",         category: "Breads",    price: 140, stock: 10, unit: "pcs", img: "🫓" },
  { id: 15, name: "Hazelnut Cookie",  category: "Cookies",   price: 35,  stock: 60, unit: "pcs", img: "🍪" },
];

const DEMO_USERS = [
  { id: 1, name: "Arjun Sharma",    email: "admin@sweetcrumb.in",   password: "admin123",  role: "Admin",   initials: "AS" },
  { id: 2, name: "Priya Menon",     email: "cashier@sweetcrumb.in", password: "cash123",   role: "Cashier", initials: "PM" },
  { id: 3, name: "Ravi Kumar",      email: "staff@sweetcrumb.in",   password: "staff123",  role: "Staff",   initials: "RK" },
];

const DEFAULT_BAKERY_CONFIG = {
  name: 'Sweet Crumb Bakery',
  logo: '🥐',
};

const CUST_NAMES = ["Ananya K.", "Ravi M.", "Sneha P.", "Walk-in", "Ibrahim H.", "Priya S.", "Kiran N.", "Meera V.", "Arun T.", "Divya R."];

// ─── STATE MANAGEMENT ─────────────────────────────────────────────────────────
const DB = {
  get(key, def) {
    try { const v = localStorage.getItem('sc_' + key); return v ? JSON.parse(v) : def; }
    catch { return def; }
  },
  set(key, val) { localStorage.setItem('sc_' + key, JSON.stringify(val)); },
};

// Init data
function initDB() {
  if (!DB.get('initialized')) {
    DB.set('products', SEED_PRODUCTS);
    DB.set('users', DEMO_USERS);
    DB.set('orders', generateDemoOrders(SEED_PRODUCTS));
    DB.set('purchases', []);
    DB.set('bills', []);
    DB.set('bakeryConfig', DEFAULT_BAKERY_CONFIG);
    DB.set('initialized', true);
  }

  // Backfill purchases for existing localStorage installs.
  if (!Array.isArray(DB.get('purchases', null))) {
    DB.set('purchases', []);
  }

  if (!Array.isArray(DB.get('bills', null))) {
    DB.set('bills', []);
  }

  // Backfill expiry dates for existing products.
  const prods = DB.get('products', []);
  if (Array.isArray(prods) && prods.length) {
    const normalizedProducts = prods.map(p => {
      const next = { ...p };
      if (!next.expiryDate) {
        const d = new Date();
        d.setDate(d.getDate() + 30);
        next.expiryDate = d.toISOString().slice(0, 10);
      }
      if (next.makingCost === undefined || next.makingCost === null || Number.isNaN(Number(next.makingCost))) {
        next.makingCost = Math.max(0, Math.round(Number(next.price || 0) * 0.6));
      }
      return next;
    });

    // Ensure each product has a unique numeric item code for quick search.
    const usedItemCodes = new Set();
    normalizedProducts.forEach(p => {
      const code = Number(p.itemCode);
      if (Number.isInteger(code) && code > 0 && !usedItemCodes.has(code)) {
        p.itemCode = code;
        usedItemCodes.add(code);
      } else {
        p.itemCode = null;
      }
    });

    let nextCode = 1;
    normalizedProducts.forEach(p => {
      if (p.itemCode !== null) return;

      const idAsCode = Number(p.id);
      if (Number.isInteger(idAsCode) && idAsCode > 0 && !usedItemCodes.has(idAsCode)) {
        p.itemCode = idAsCode;
        usedItemCodes.add(idAsCode);
        return;
      }

      while (usedItemCodes.has(nextCode)) nextCode += 1;
      p.itemCode = nextCode;
      usedItemCodes.add(nextCode);
    });

    DB.set('products', normalizedProducts);
  }

  const cfg = DB.get('bakeryConfig', null);
  if (!cfg || typeof cfg !== 'object') {
    DB.set('bakeryConfig', DEFAULT_BAKERY_CONFIG);
  }
}

function getBakeryConfig() {
  const cfg = DB.get('bakeryConfig', DEFAULT_BAKERY_CONFIG);
  return {
    name: (cfg?.name || DEFAULT_BAKERY_CONFIG.name).trim(),
    logo: (cfg?.logo || DEFAULT_BAKERY_CONFIG.logo).trim(),
  };
}

function generateDemoOrders(products) {
  const orders = [];
  const now = new Date();
  let id = 1000;
  for (let d = 0; d < 45; d++) {
    const count = Math.floor(Math.random() * 5) + 1;
    for (let o = 0; o < count; o++) {
      const numItems = Math.floor(Math.random() * 4) + 1;
      const items = [];
      for (let i = 0; i < numItems; i++) {
        const p = products[Math.floor(Math.random() * products.length)];
        const qty = Math.floor(Math.random() * 3) + 1;
        const existing = items.find(x => x.productId === p.id);
        if (existing) { existing.qty += qty; existing.subtotal = existing.price * existing.qty; }
        else items.push({ productId: p.id, name: p.name, price: p.price, qty, img: p.img, subtotal: p.price * qty });
      }
      const total = items.reduce((s, i) => s + i.subtotal, 0);
      const dt = new Date(now);
      dt.setDate(dt.getDate() - d);
      dt.setHours(7 + Math.floor(Math.random() * 13), Math.floor(Math.random() * 60));
      const customer = CUST_NAMES[Math.floor(Math.random() * CUST_NAMES.length)];
      orders.push({
        id: id++,
        orderId: 'ORD-' + String(id).padStart(4, '0'),
        customer,
        phone: d % 4 === 0 ? '9' + String(Math.floor(Math.random() * 9e8 + 1e8)) : '',
        items,
        total,
        method: Math.random() > 0.45 ? 'Online' : 'Cash',
        status: 'Completed',
        date: dt.toISOString(),
        cashier: ['Arjun Sharma', 'Priya Menon'][Math.floor(Math.random() * 2)],
      });
    }
  }
  return orders.sort((a, b) => new Date(b.date) - new Date(a.date));
}

// ─── AUTH ─────────────────────────────────────────────────────────────────────
const Auth = {
  getUser() { return DB.get('currentUser', null); },
  login(email, password) {
    const users = DB.get('users', []);
    const u = users.find(x => x.email.toLowerCase() === email.toLowerCase() && x.password === password);
    if (!u) return false;
    DB.set('currentUser', u);
    return u;
  },
  register(name, email, password, role = 'Staff') {
    const users = DB.get('users', []);
    if (users.find(x => x.email.toLowerCase() === email.toLowerCase())) return { error: 'Email already exists' };
    const initials = name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
    const u = { id: Date.now(), name, email, password, role, initials };
    DB.set('users', [...users, u]);
    DB.set('currentUser', u);
    return u;
  },
  logout() { DB.set('currentUser', null); window.location.href = 'index.html'; },
  require() {
    const u = this.getUser();
    if (!u) { window.location.href = 'index.html'; return null; }
    return u;
  },
  can(role) {
    const u = this.getUser();
    if (!u) return false;
    const levels = { Admin: 3, Cashier: 2, Staff: 1 };
    return (levels[u.role] || 0) >= (levels[role] || 0);
  }
};

// ─── THEME ────────────────────────────────────────────────────────────────────
const Theme = {
  get() { return DB.get('theme', 'light'); },
  set(t) { DB.set('theme', t); document.documentElement.setAttribute('data-theme', t); },
  toggle() { const t = this.get() === 'light' ? 'dark' : 'light'; this.set(t); return t; },
  apply() { document.documentElement.setAttribute('data-theme', this.get()); }
};

// ─── HELPERS ──────────────────────────────────────────────────────────────────
const fmt = n => '₹' + Number(n).toLocaleString('en-IN', { minimumFractionDigits: 0 });
const isToday = d => new Date(d).toDateString() === new Date().toDateString();
const isMonth = d => { const x = new Date(d), n = new Date(); return x.getMonth()===n.getMonth() && x.getFullYear()===n.getFullYear(); };
const isYear  = d => new Date(d).getFullYear() === new Date().getFullYear();
const genId   = () => 'ORD-' + String(Date.now()).slice(-6);
const today   = () => new Date().toLocaleDateString('en-IN', { weekday:'long', year:'numeric', month:'long', day:'numeric' });
const escapeHtml = str => String(str).replace(/[&<>'"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));

// ─── TOAST ────────────────────────────────────────────────────────────────────
function toast(msg, type = 'info', dur = 3000) {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  const icons = { success: '✅', error: '❌', info: '💬' };
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `<span>${icons[type]||'💬'}</span><span>${msg}</span>`;
  container.appendChild(el);
  setTimeout(() => { el.style.animation = 'toastIn .3s ease reverse'; setTimeout(() => el.remove(), 300); }, dur);
}

// ─── PRINT BILL ───────────────────────────────────────────────────────────────
function printBill(order) {
  const shopCfg = getBakeryConfig();
  const shop = shopCfg.name;
  const logo = shopCfg.logo || '🥐';
  const logoIsImage = /^https?:\/\//i.test(logo) || /^data:image\//i.test(logo);
  const logoBlock = logoIsImage
    ? `<img src="${escapeHtml(logo)}" alt="Logo" style="height:20px;vertical-align:middle;border-radius:5px">`
    : escapeHtml(logo);
  const subtotal = Number(order.subtotal ?? order.total ?? 0);
  const gstPercent = Number(order.gstPercent ?? 0);
  const gstAmount = Number(order.gstAmount ?? 0);
  const grandTotal = Number(order.total ?? 0);
  const gstNumber = (order.gstNumber || '').trim();
  const w = window.open('', '_blank', 'width=370,height=650');
  w.document.write(`<!DOCTYPE html><html><head><title>Receipt #${order.orderId}</title>
  <style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:'Courier New',monospace;font-size:13px;padding:24px;max-width:320px;margin:auto}
  h2{text-align:center;font-size:20px;margin-bottom:2px}
  .sub{text-align:center;font-size:11px;color:#666;margin-bottom:4px}
  hr{border:none;border-top:1px dashed #999;margin:12px 0}
  .row{display:flex;justify-content:space-between;margin-bottom:4px}
  .row.total{font-weight:bold;font-size:15px;margin-top:6px}
  .info{font-size:11px;color:#555;margin-bottom:3px}
  .footer{text-align:center;font-size:11px;color:#888;margin-top:16px}
  </style></head><body>
  <h2>${logoBlock} ${escapeHtml(shop)}</h2>
  <p class="sub">Fresh from our oven to your table</p>
  <hr/>
  <div class="row"><span>${order.orderId}</span><span>${new Date(order.date).toLocaleString('en-IN',{dateStyle:'short',timeStyle:'short'})}</span></div>
  <p class="info">Customer: ${order.customer}</p>${order.phone?`<p class="info">Phone: ${order.phone}</p>`:''}
  ${gstNumber ? `<p class="info">GST No: ${escapeHtml(gstNumber)}</p>` : ''}
  <p class="info">Payment: ${order.method}</p><hr/>
  ${order.items.map(i=>`<div class="row"><span>${i.name} × ${i.qty}</span><span>₹${i.subtotal.toLocaleString('en-IN')}</span></div>`).join('')}
  <hr/>
  <div class="row"><span>Subtotal</span><span>₹${subtotal.toLocaleString('en-IN')}</span></div>
  <div class="row"><span>GST (${gstPercent.toFixed(0)}%)</span><span>₹${gstAmount.toLocaleString('en-IN')}</span></div>
  <div class="row total"><span>TOTAL</span><span>₹${grandTotal.toLocaleString('en-IN')}</span></div>
  <hr/><p class="footer">Thank you for choosing ${shop} 🍞<br/>We hope to see you again soon!</p>
  <script>window.onload=()=>{window.print();window.close();}<\/script></body></html>`);
  w.document.close();
}

// ─── NAV RENDER ───────────────────────────────────────────────────────────────
function renderTopNav(activePage) {
  const user = Auth.getUser();
  const bakery = getBakeryConfig();
  const logoIsImage = /^https?:\/\//i.test(bakery.logo) || /^data:image\//i.test(bakery.logo);
  const safeLogo = escapeHtml(bakery.logo || '🥐');
  const brandName = bakery.name.replace(/\s+Bakery$/i, '').trim() || 'Sweet Crumb';
  const firstWord = brandName.split(' ')[0] || 'Sweet';
  const restName = brandName.slice(firstWord.length).trim();
  const logoMarkup = logoIsImage
    ? `<img src="${safeLogo}" alt="Logo" style="width:100%;height:100%;object-fit:cover;border-radius:10px">`
    : safeLogo;
  const pages = {
    home: 'Dashboard',
    billing: 'Billing',
    'online-orders': 'Online Orders',
    more: 'More',
    'making-cost': 'Making Cost',
    orders: 'Orders',
    products: 'Products',
    purchases: 'Purchases',
    metrics: 'Metrics',
    settings: 'Settings',
  };
  const html = `
    <a class="topnav__brand" href="home.html">
      <div class="topnav__logo">${logoMarkup}</div>
      <span class="topnav__name">${escapeHtml(firstWord)}${restName ? `<span>${escapeHtml(restName)}</span>` : ''}</span>
    </a>
    <div class="topnav__spacer"></div>
    <span class="topnav__page-title">${pages[activePage]||''}</span>
    <div class="topnav__spacer"></div>
    <div class="topnav__actions">
      <button class="btn-icon" id="navBackBtn" title="Go Back" aria-label="Go Back">&lt;</button>
      <button class="btn-icon" id="navForwardBtn" title="Go Forward" aria-label="Go Forward">&gt;</button>
      <button class="btn-icon" id="themeToggle" title="Toggle theme">
        ${Theme.get()==='dark'?'☀️':'🌙'}
      </button>
      <div class="profile-chip" id="profileChip">
        <div class="profile-avatar">${user?.initials||'?'}</div>
        <div>
          <div class="profile-name">${user?.name||'User'}</div>
          <div class="profile-role">${user?.role||''}</div>
        </div>
        <div class="profile-dropdown" id="profileDropdown">
          <div class="profile-dropdown__header">
            <div class="fw-700">${user?.name||''}</div>
            <div class="profile-dropdown__email">${user?.email||''}</div>
          </div>
          <a href="home.html">🏠 Dashboard</a>
          <a href="billing.html">🧾 Billing</a>
          <a href="online_orders.html">📲 Online Orders</a>
          <a href="more.html">☰ More</a>
          <a href="orders.html">📦 Orders</a>
          <a href="products.html">🍞 Products</a>
          <a href="making_cost.html">🧮 Making Cost</a>
          <a href="purchases.html">🛒 Purchases</a>
          ${Auth.can('Admin') ? '<a href="metrics.html">📈 Metrics</a>' : ''}
          ${Auth.can('Admin') ? '<a href="settings.html">⚙️ Settings</a>' : ''}
          <div class="divider" style="margin:6px 0"></div>
          <button class="dd-item dd-danger" id="logoutBtn">🚪 Sign Out</button>
        </div>
      </div>
    </div>`;
  const nav = document.getElementById('topnav');
  if (nav) nav.innerHTML = html;

  // Bind events
  document.getElementById('navBackBtn')?.addEventListener('click', () => {
    window.history.back();
  });

  document.getElementById('navForwardBtn')?.addEventListener('click', () => {
    window.history.forward();
  });

  document.getElementById('themeToggle')?.addEventListener('click', () => {
    const t = Theme.toggle();
    document.getElementById('themeToggle').textContent = t === 'dark' ? '☀️' : '🌙';
  });

  document.getElementById('profileChip')?.addEventListener('click', e => {
    const dd = document.getElementById('profileDropdown');
    dd.classList.toggle('open');
    e.stopPropagation();
  });

  document.addEventListener('click', () => {
    document.getElementById('profileDropdown')?.classList.remove('open');
  });

  document.getElementById('logoutBtn')?.addEventListener('click', Auth.logout.bind(Auth));
}

function renderBottomNav(activePage) {
  const iconSvg = id => {
    const icons = {
      home: `<svg class="nav-svg" viewBox="0 0 24 24" fill="none"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/></svg>`,
      billing: `<svg class="nav-svg" viewBox="0 0 24 24" fill="none"><path d="M6 3h12v18l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5-2 1.5z"/><path d="M9 8h6"/><path d="M9 12h6"/><path d="M9 16h4"/></svg>`,
      metrics: `<svg class="nav-svg" viewBox="0 0 24 24" fill="none"><path d="M4 20V4"/><path d="M4 20h16"/><path d="M8 16v-4"/><path d="M12 16v-7"/><path d="M16 16v-10"/></svg>`,
      online: `<svg class="nav-svg" viewBox="0 0 24 24" fill="none"><rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M10 6.5h4"/><path d="M9.5 18h5"/><path d="m3.5 8 2.5 2.5L8.5 8"/><path d="m15.5 12 2.5 2.5 2.5-2.5"/></svg>`,
      more: `<svg class="nav-svg" viewBox="0 0 24 24" fill="none"><circle cx="6" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="18" cy="12" r="1.5"/></svg>`,
    };
    return icons[id] || icons.more;
  };

  const items = [
    { id: 'home',          href: 'home.html',          iconId: 'home', label: 'Home' },
    { id: 'billing',       href: 'billing.html',       iconId: 'billing', label: 'Billing' },
    { id: 'metrics',       href: 'metrics.html',       iconId: 'metrics', label: 'Metrics' },
    { id: 'online-orders', href: 'online_orders.html', iconId: 'online', label: 'Online' },
    { id: 'more',          href: 'more.html',          iconId: 'more', label: 'More' },
  ];
  const html = items.map(i => `
    <a href="${i.href}" class="bottomnav__item ${activePage===i.id?'active':''}">
      <span class="bottomnav__icon" aria-hidden="true">${iconSvg(i.iconId)}</span>
      <span class="bottomnav__label">${i.label}</span>
    </a>`).join('');
  const nav = document.getElementById('bottomnav');
  if (nav) nav.innerHTML = html;
}

// ─── CHART ────────────────────────────────────────────────────────────────────
function renderBarChart(containerId, data) {
  const el = document.getElementById(containerId);
  if (!el) return;
  const max = Math.max(...data.map(d => d.v), 1);
  el.innerHTML = `<div class="barchart">
    ${data.map((d, i) => `
      <div class="barchart__col">
        <div class="barchart__bar-wrap">
          <div class="barchart__bar${i===data.length-1?' current':''}" style="height:${Math.round((d.v/max)*115)}px">
            <span class="barchart__val">${d.v>0?fmt(d.v):''}</span>
          </div>
        </div>
        <span class="barchart__label">${d.l}</span>
      </div>`).join('')}
  </div>`;
}

// ─── INIT ─────────────────────────────────────────────────────────────────────
Theme.apply();
initDB();
