/**
 * product.js — Product detail page logic
 */

'use strict';

let currentProduct = null;
let selectedQty = 1;

async function loadProduct() {
  const params = new URLSearchParams(window.location.search);
  const id = params.get('id') || params.get('slug');
  if (!id) { window.location.href = '/'; return; }

  const { ok, data } = await GET(`/products/${id}`);
  if (!ok) {
    document.getElementById('product-main').innerHTML = `
      <div class="empty-state"><div class="icon">❌</div><h3>Product not found</h3>
      <a href="/" class="btn btn-primary">Back to Shop</a></div>`;
    return;
  }

  currentProduct = data.product;
  const p = currentProduct;

  // Update page title and meta
  document.title = `${p.name} — ShopEase`;

  // Breadcrumb
  document.getElementById('breadcrumb').innerHTML = `
    <a href="/">Home</a>
    <span class="sep">›</span>
    <a href="/?category=${p.category_slug}">${p.category_name}</a>
    <span class="sep">›</span>
    <span class="current">${p.name}</span>
  `;

  const price = p.discount_price || p.price;
  const pct = discountPct(p.price, p.discount_price);
  const icon = CAT_ICONS[p.category_slug] || '📦';
  const imgSrc = productImage(p.image, icon);

  // Main product layout
  document.getElementById('product-main').innerHTML = `
    <div class="product-detail-layout">
      <!-- Gallery -->
      <div class="product-gallery">
        <div class="main-image" id="main-img-wrap">
          <img src="${imgSrc}" alt="${p.name}" id="main-product-img"
            onerror="this.parentNode.innerHTML='<div class=img-placeholder style=font-size:8rem>${icon}</div>'">
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          ${[imgSrc, imgSrc, imgSrc].map((src, i) => `
            <div onclick="swapImage('${src}')" style="width:72px;height:72px;border-radius:8px;overflow:hidden;cursor:pointer;border:2px solid ${i===0?'var(--blue-vivid)':'var(--border)'};transition:border-color 0.2s" class="thumb-img">
              <img src="${src}" alt="Thumbnail ${i+1}" style="width:100%;height:100%;object-fit:cover">
            </div>`).join('')}
        </div>
      </div>

      <!-- Info -->
      <div class="product-detail-info">
        <div class="product-detail-brand">${p.brand} · ${p.category_name}</div>
        <h1 class="product-detail-name">${p.name}</h1>

        <div class="product-rating" style="margin:12px 0">
          <span class="stars" style="font-size:1.1rem" aria-label="${p.rating} out of 5 stars">${renderStars(p.rating)}</span>
          <span style="color:var(--text-secondary);font-size:0.9rem">${p.rating} (${(p.review_count||0).toLocaleString()} reviews)</span>
        </div>

        <div class="product-detail-price">
          <span class="detail-price">${formatPrice(price)}</span>
          ${p.discount_price ? `<span class="detail-original">${formatPrice(p.price)}</span>
          <span class="detail-save">Save ${pct}%</span>` : ''}
        </div>

        <p class="product-detail-desc">${p.description || ''}</p>

        ${p.specs && typeof p.specs === 'object' && Object.keys(p.specs).length > 0 ? `
        <h3 style="font-size:1rem;font-weight:700;margin-bottom:12px;color:var(--text-secondary)">Key Specifications</h3>
        <div class="specs-grid">
          ${Object.entries(p.specs).map(([k,v]) => `
            <div class="spec-item">
              <div class="spec-key">${k}</div>
              <div class="spec-val">${v}</div>
            </div>`).join('')}
        </div>` : ''}

        <!-- Stock info -->
        <div style="display:flex;align-items:center;gap:8px;margin:16px 0">
          ${p.stock > 0
            ? `<span style="width:8px;height:8px;border-radius:50%;background:var(--green);display:inline-block"></span>
               <span style="color:var(--green);font-weight:600;font-size:0.9rem">In Stock (${p.stock} left)</span>`
            : `<span style="width:8px;height:8px;border-radius:50%;background:var(--red);display:inline-block"></span>
               <span style="color:var(--red);font-weight:600;font-size:0.9rem">Out of Stock</span>`}
        </div>

        <!-- Qty + Add -->
        <div class="qty-add-row">
          <div class="qty-control" role="group" aria-label="Quantity">
            <button class="qty-btn" id="qty-dec" onclick="changeQty(-1)" aria-label="Decrease quantity">−</button>
            <span class="qty-display" id="qty-display" aria-live="polite">1</span>
            <button class="qty-btn" id="qty-inc" onclick="changeQty(1)" aria-label="Increase quantity">+</button>
          </div>
          <button class="btn btn-primary btn-lg" id="add-to-cart-detail" onclick="addToCartDetail()" ${p.stock===0?'disabled':''} style="flex:1">
            🛒 Add to Cart
          </button>
        </div>

        <button class="btn btn-gold btn-full" onclick="buyNow()" ${p.stock===0?'disabled':''}>
          ⚡ Buy Now — Checkout
        </button>

        <!-- Features strip -->
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-top:24px">
          ${[['🚚','Free Shipping','On orders over $50'],['🔄','Easy Returns','30-day return policy'],['🔒','Secure Pay','256-bit encryption']].map(([i,t,s])=>`
          <div style="text-align:center;padding:14px;background:var(--bg-elevated);border-radius:12px;border:1px solid var(--border)">
            <div style="font-size:1.5rem;margin-bottom:4px">${i}</div>
            <div style="font-size:0.78rem;font-weight:700;color:var(--text-primary)">${t}</div>
            <div style="font-size:0.7rem;color:var(--text-muted)">${s}</div>
          </div>`).join('')}
        </div>
      </div>
    </div>
  `;

  // Related products
  if (data.related && data.related.length) {
    document.getElementById('related-section').innerHTML = `
      <div class="section container">
        <div class="section-header">
          <div class="section-label">You might also like</div>
          <h2 class="section-title">Related Products</h2>
        </div>
        <div class="products-grid" id="related-grid">
          ${data.related.map(renderProductCard).join('')}
        </div>
      </div>`;
    document.getElementById('related-grid')?.addEventListener('click', handleAddToCart);
  }
}

function changeQty(delta) {
  if (!currentProduct) return;
  selectedQty = Math.max(1, Math.min(selectedQty + delta, currentProduct.stock));
  document.getElementById('qty-display').textContent = selectedQty;
  document.getElementById('qty-dec').disabled = selectedQty <= 1;
  document.getElementById('qty-inc').disabled = selectedQty >= currentProduct.stock;
}

async function addToCartDetail() {
  if (!currentProduct) return;
  const btn = document.getElementById('add-to-cart-detail');
  btn.innerHTML = '⏳ Adding…'; btn.disabled = true;

  const { ok, data } = await POST('/cart/add', { product_id: currentProduct.id, quantity: selectedQty });
  if (ok) {
    btn.innerHTML = '✅ Added to Cart!';
    toast(`${selectedQty}× ${currentProduct.name} added to cart!`, 'success');
    updateCartBadge();
    setTimeout(() => { btn.innerHTML = '🛒 Add to Cart'; btn.disabled = false; }, 1800);
  } else {
    btn.innerHTML = '🛒 Add to Cart'; btn.disabled = false;
    toast(data.error || 'Could not add to cart', 'error');
  }
}

async function buyNow() {
  if (!currentProduct) return;
  await addToCartDetail();
  window.location.href = '/checkout.html';
}

function swapImage(src) {
  document.getElementById('main-product-img').src = src;
}

document.addEventListener('DOMContentLoaded', async () => {
  initNav('product');
  document.getElementById('footer-placeholder').innerHTML = renderFooter();
  await loadProduct();
});

window.changeQty = changeQty;
window.addToCartDetail = addToCartDetail;
window.buyNow = buyNow;
window.swapImage = swapImage;
