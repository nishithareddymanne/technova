/**
 * api.js — Shared API utilities, auth helpers, cart, toast, nav
 */

'use strict';

const API_BASE = 'http://localhost:3000/api';

// ── Auth helpers ──────────────────────────────────────────────
const Auth = {
  getToken: () => localStorage.getItem('tn_token'),
  getUser: () => { try { return JSON.parse(localStorage.getItem('tn_user') || 'null'); } catch { return null; } },
  setSession: (token, user) => { localStorage.setItem('tn_token', token); localStorage.setItem('tn_user', JSON.stringify(user)); },
  clear: () => { localStorage.removeItem('tn_token'); localStorage.removeItem('tn_user'); },
  isLoggedIn: () => !!localStorage.getItem('tn_token'),
};

// ── Fetch wrapper ─────────────────────────────────────────────
async function api(method, endpoint, body = null) {
  const headers = { 'Content-Type': 'application/json' };
  const token = Auth.getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const opts = { method, headers, credentials: 'include' };
  if (body) opts.body = JSON.stringify(body);

  const res = await fetch(API_BASE + endpoint, opts);
  const data = await res.json().catch(() => ({}));

  if (res.status === 401 && endpoint !== '/auth/login') {
    Auth.clear();
  }
  return { ok: res.ok, status: res.status, data };
}

// Convenience methods
const GET    = (ep, qs='') => api('GET', ep + qs);
const POST   = (ep, body) => api('POST', ep, body);
const PUT    = (ep, body) => api('PUT', ep, body);
const DELETE = (ep) => api('DELETE', ep);

// ── Toast notifications ───────────────────────────────────────
function toast(msg, type = 'success') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  const icons = { success: '✅', error: '❌', info: 'ℹ️', warning: '⚠️' };
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `<span class="toast-icon">${icons[type] || '💬'}</span><span>${msg}</span>`;
  container.appendChild(el);
  setTimeout(() => el.remove(), 3200);
}

// ── Stars renderer ────────────────────────────────────────────
function renderStars(rating) {
  const full = Math.floor(rating);
  const half = rating % 1 >= 0.5;
  let stars = '';
  for (let i = 0; i < 5; i++) {
    if (i < full) stars += '★';
    else if (i === full && half) stars += '½';
    else stars += '☆';
  }
  return stars;
}

// ── Price formatter ───────────────────────────────────────────
function formatPrice(n) { return '$' + Number(n).toFixed(2); }

// ── Discount % ────────────────────────────────────────────────
function discountPct(price, discount) {
  if (!discount) return 0;
  return Math.round((1 - discount / price) * 100);
}

// ── Product image helper ──────────────────────────────────────
// Real images are served from /images/. Falls back to colored placeholder.
const KNOWN_IMAGES = new Set([
  'tv1.jpg','tv2.jpg','tv3.jpg',
  'phone1.jpg','phone2.jpg','phone3.jpg',
  'laptop1.jpg','laptop2.jpg','laptop3.jpg',
  'tablet1.jpg','tablet2.jpg','tablet3.jpg',
  'headset1.jpg','headset2.jpg','headset3.jpg',
  'airpods1.jpg','airpods2.jpg','airpods3.jpg',
]);

function productImage(img, icon = '📦') {
  if (img && KNOWN_IMAGES.has(img)) return `/images/${img}`;
  // Fallback: colored placeholder
  const colors = ['2563eb','7c3aed','059669','dc2626','d97706','0891b2'];
  const hash = img ? img.split('').reduce((a,c) => a + c.charCodeAt(0), 0) : 0;
  const color = colors[hash % colors.length];
  return `https://placehold.co/400x300/${color}/ffffff?text=${encodeURIComponent(icon)}`;
}

// Category icon map
const CAT_ICONS = {
  tvs: '📺', phones: '📱', laptops: '💻',
  tablets: '📟', headsets: '🎧', airpods: '🎵',
};

// ── Cart count badge ──────────────────────────────────────────
async function updateCartBadge() {
  try {
    const { ok, data } = await GET('/cart');
    if (ok) {
      const total = data.items ? data.items.reduce((s, i) => s + i.quantity, 0) : 0;
      document.querySelectorAll('.cart-count').forEach(el => {
        el.textContent = total;
        el.style.display = total > 0 ? 'flex' : 'none';
      });
    }
  } catch { /* silent */ }
}

// ── Nav renderer ──────────────────────────────────────────────
function renderNav(activePage = '') {
  const user = Auth.getUser();
  return `
  <nav class="nav" role="navigation" aria-label="Main navigation">
    <div class="nav-inner">
      <a href="/" class="nav-logo" id="nav-logo">
        <span class="logo-icon">🚀</span>
        <span>tech<span class="accent">Nova</span></span>
      </a>

      <div class="nav-search" role="search">
        <span class="search-icon" aria-hidden="true">🔍</span>
        <input type="search" id="nav-search-input" placeholder="Search products, brands…" aria-label="Search products"
          ${activePage === 'index' ? '' : 'value=""'}>
      </div>

      <div class="nav-actions">
        ${user
          ? `<a href="/orders.html" class="nav-btn" id="nav-orders-btn">
               <span>📋</span><span>Orders</span>
             </a>
             <button class="nav-btn" id="nav-logout-btn">
               <span>👤</span><span>${user.first_name || user.username}</span>
             </button>`
          : `<a href="/login.html" class="nav-btn primary" id="nav-login-btn">
               <span>👤</span><span>Login</span>
             </a>`
        }
        <a href="/cart.html" class="nav-btn cart-btn" id="nav-cart-btn" aria-label="Shopping cart">
          <span>🛒</span><span>Cart</span>
          <span class="cart-count" style="display:none" aria-label="Cart items count">0</span>
        </a>
      </div>
    </div>
  </nav>`;
}

// ── Product card renderer ─────────────────────────────────────
function renderProductCard(p) {
  const price = p.discount_price || p.price;
  const pct = discountPct(p.price, p.discount_price);
  const icon = CAT_ICONS[p.category_slug] || '📦';
  const imgSrc = productImage(p.image, icon);

  return `
  <article class="product-card" role="article" data-product-id="${p.id}">
    <div class="product-image-wrap">
      <img src="${imgSrc}" alt="${p.name}" loading="lazy" onerror="this.parentNode.innerHTML='<div class=img-placeholder>${icon}</div>'">
      ${pct > 0 ? `<span class="product-badge badge-sale">-${pct}%</span>` : '<span class="product-badge badge-new">NEW</span>'}
      <button class="product-wishlist" aria-label="Add to wishlist" title="Wishlist">♡</button>
    </div>
    <div class="product-info">
      <div class="product-brand">${p.brand || p.category_name}</div>
      <h3 class="product-name">${p.name}</h3>
      <div class="product-rating">
        <span class="stars" aria-label="${p.rating} stars">${renderStars(p.rating)}</span>
        <span class="rating-count">(${(p.review_count || 0).toLocaleString()})</span>
      </div>
      <div class="product-price">
        <span class="price-current">${formatPrice(price)}</span>
        ${p.discount_price ? `<span class="price-original">${formatPrice(p.price)}</span>` : ''}
        ${pct > 0 ? `<span class="price-discount">Save ${pct}%</span>` : ''}
      </div>
      <div class="product-actions">
        <button class="add-to-cart-btn" id="atc-${p.id}" data-id="${p.id}" aria-label="Add ${p.name} to cart">
          🛒 Add to Cart
        </button>
        <a href="/product.html?id=${p.id}" class="view-btn" aria-label="View ${p.name} details" title="View details">👁</a>
      </div>
    </div>
  </article>`;
}

// ── Add to cart handler (delegated) ──────────────────────────
async function handleAddToCart(e) {
  const btn = e.target.closest('.add-to-cart-btn');
  if (!btn) return;
  const productId = btn.dataset.id;
  if (!productId) return;

  const orig = btn.innerHTML;
  btn.innerHTML = '⏳ Adding…';
  btn.disabled = true;

  const { ok, data } = await POST('/cart/add', { product_id: parseInt(productId), quantity: 1 });
  if (ok) {
    btn.innerHTML = '✅ Added!';
    btn.classList.add('added');
    toast('Added to cart!', 'success');
    updateCartBadge();
    setTimeout(() => { btn.innerHTML = orig; btn.classList.remove('added'); btn.disabled = false; }, 1500);
  } else {
    btn.innerHTML = orig; btn.disabled = false;
    toast(data.error || 'Could not add to cart', 'error');
  }
}

// ── Footer renderer ───────────────────────────────────────────
function renderFooter() {
  return `
  <footer class="footer" role="contentinfo">
    <div class="footer-grid">
      <div class="footer-brand">
        <div class="logo-text">tech<span>Nova</span></div>
        <p>Your premier destination for cutting-edge electronics. Top brands, unbeatable prices, and lightning-fast delivery.</p>
      </div>
      <div>
        <div class="footer-heading">Categories</div>
        <nav class="footer-links" aria-label="Category links">
          <a href="/?category=tvs">📺 TVs</a>
          <a href="/?category=phones">📱 Phones</a>
          <a href="/?category=laptops">💻 Laptops</a>
          <a href="/?category=tablets">📟 Tablets</a>
          <a href="/?category=headsets">🎧 Headsets</a>
          <a href="/?category=airpods">🎵 AirPods</a>
        </nav>
      </div>
      <div>
        <div class="footer-heading">Account</div>
        <nav class="footer-links" aria-label="Account links">
          <a href="/login.html">Sign In</a>
          <a href="/login.html#register">Register</a>
          <a href="/orders.html">My Orders</a>
          <a href="/cart.html">Cart</a>
        </nav>
      </div>
      <div>
        <div class="footer-heading">Support</div>
        <nav class="footer-links" aria-label="Support links">
          <a href="#">Help Center</a>
          <a href="#">Returns</a>
          <a href="#">Shipping Info</a>
          <a href="#">Privacy Policy</a>
        </nav>
      </div>
    </div>
    <div class="footer-bottom">
      <p>© 2026 techNova. All rights reserved. Built with ❤️ by CodeAlpha</p>
      <p>🔒 Secure payments · 🚚 Fast delivery · ⭐ 5-star service</p>
    </div>
  </footer>`;
}

// ── Logout ────────────────────────────────────────────────────
async function logout() {
  await POST('/auth/logout');
  Auth.clear();
  window.location.href = '/';
}

// ── Init nav after render ─────────────────────────────────────
function initNav(activePage) {
  const navEl = document.getElementById('main-nav');
  if (navEl) navEl.innerHTML = renderNav(activePage);

  document.addEventListener('click', e => {
    if (e.target.closest('#nav-logout-btn')) logout();
  });

  // Search nav input
  const searchInput = document.getElementById('nav-search-input');
  if (searchInput) {
    // If on index page, wire it up; otherwise redirect
    searchInput.addEventListener('keydown', e => {
      if (e.key === 'Enter' && searchInput.value.trim()) {
        window.location.href = `/?search=${encodeURIComponent(searchInput.value.trim())}`;
      }
    });
    // Pre-fill from URL
    const params = new URLSearchParams(window.location.search);
    if (params.get('search')) searchInput.value = params.get('search');
  }

  updateCartBadge();
}

// ── Skeleton helpers ──────────────────────────────────────────
function skeletonCards(count = 6) {
  return Array.from({ length: count }, () => `
    <div class="product-card">
      <div class="product-image-wrap skeleton" style="aspect-ratio:4/3"></div>
      <div class="product-info">
        <div class="skeleton" style="height:12px;width:60%;margin-bottom:8px"></div>
        <div class="skeleton" style="height:16px;width:90%;margin-bottom:6px"></div>
        <div class="skeleton" style="height:12px;width:70%;margin-bottom:12px"></div>
        <div class="skeleton" style="height:20px;width:40%"></div>
      </div>
    </div>`).join('');
}

// Export to global scope
window.API_BASE = API_BASE;
window.Auth = Auth;
window.api = api;
window.GET = GET;
window.POST = POST;
window.PUT = PUT;
window.DELETE = DELETE;
window.toast = toast;
window.renderStars = renderStars;
window.formatPrice = formatPrice;
window.discountPct = discountPct;
window.productImage = productImage;
window.CAT_ICONS = CAT_ICONS;
window.updateCartBadge = updateCartBadge;
window.renderNav = renderNav;
window.renderProductCard = renderProductCard;
window.handleAddToCart = handleAddToCart;
window.renderFooter = renderFooter;
window.initNav = initNav;
window.skeletonCards = skeletonCards;
window.logout = logout;
