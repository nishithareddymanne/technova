/**
 * cart.js — Shopping cart page logic
 */

'use strict';

let cartData = { items: [], total: 0 };

async function loadCart() {
  const container = document.getElementById('cart-items');
  const summaryEl = document.getElementById('order-summary');
  if (!container) return;

  container.innerHTML = `<div class="skeleton" style="height:100px;border-radius:12px;margin-bottom:12px"></div>`.repeat(2);

  const { ok, data } = await GET('/cart');
  if (!ok) { container.innerHTML = '<p style="color:var(--red)">Failed to load cart.</p>'; return; }

  cartData = data;
  renderCart();
}

function renderCart() {
  const container = document.getElementById('cart-items');
  const summaryEl = document.getElementById('order-summary');
  const items = cartData.items || [];

  if (!items.length) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="icon">🛒</div>
        <h3>Your cart is empty</h3>
        <p>Looks like you haven't added anything yet. Explore our amazing products!</p>
        <a href="/" class="btn btn-primary btn-lg">🛍️ Start Shopping</a>
      </div>`;
    if (summaryEl) summaryEl.style.display = 'none';
    updateCartBadge();
    return;
  }

  if (summaryEl) summaryEl.style.display = '';

  container.innerHTML = items.map(item => {
    const price = item.discount_price || item.price;
    const icon = '📦';
    const imgSrc = productImage(item.image, icon);
    return `
    <div class="cart-item" id="cart-item-${item.id}" role="article">
      <img class="cart-item-img" src="${imgSrc}" alt="${item.name}"
        onerror="this.src='https://placehold.co/90x90/1a2540/94a3b8?text=📦'">
      <div class="cart-item-info" style="flex:1">
        <div class="cart-item-name" title="${item.name}">${item.name}</div>
        <div class="cart-item-brand">${item.brand || ''}</div>
        <div class="cart-item-price">${formatPrice(price)}</div>
        ${item.discount_price ? `<div style="font-size:0.75rem;color:var(--text-muted);text-decoration:line-through">${formatPrice(item.price)}</div>` : ''}
      </div>
      <div class="qty-control" role="group" aria-label="Quantity for ${item.name}">
        <button class="qty-btn" onclick="updateQty(${item.id}, ${item.quantity - 1})" aria-label="Decrease">−</button>
        <span class="qty-display">${item.quantity}</span>
        <button class="qty-btn" onclick="updateQty(${item.id}, ${item.quantity + 1})" aria-label="Increase"
          ${item.quantity >= item.stock ? 'disabled' : ''}>+</button>
      </div>
      <div style="text-align:right;min-width:80px">
        <div style="font-weight:800;font-size:1rem;margin-bottom:8px">${formatPrice(price * item.quantity)}</div>
        <button class="btn btn-danger btn-sm" onclick="removeItem(${item.id})" aria-label="Remove ${item.name}">🗑 Remove</button>
      </div>
    </div>`;
  }).join('');

  // Summary
  const subtotal = cartData.total;
  const shipping = subtotal > 50 ? 0 : 9.99;
  const tax = subtotal * 0.08;
  const grandTotal = subtotal + shipping + tax;

  if (summaryEl) {
    summaryEl.innerHTML = `
      <h2 style="font-size:1.1rem;font-weight:800;margin-bottom:20px">Order Summary</h2>
      <div class="summary-row"><span class="label">Subtotal (${items.reduce((s,i)=>s+i.quantity,0)} items)</span><span>${formatPrice(subtotal)}</span></div>
      <div class="summary-row"><span class="label">Shipping</span><span>${shipping===0?'<span style="color:var(--green)">FREE</span>':formatPrice(shipping)}</span></div>
      <div class="summary-row"><span class="label">Tax (8%)</span><span>${formatPrice(tax)}</span></div>
      <div class="summary-row total"><span>Total</span><span>${formatPrice(grandTotal)}</span></div>
      ${subtotal < 50 ? `<p style="font-size:0.78rem;color:var(--text-muted);margin-top:8px">Add ${formatPrice(50-subtotal)} more for free shipping!</p>` : `<p style="font-size:0.78rem;color:var(--green);margin-top:8px">✅ You qualify for free shipping!</p>`}
      <a href="/checkout.html" class="btn btn-gold btn-full btn-lg" id="checkout-btn" style="margin-top:16px">
        ⚡ Proceed to Checkout
      </a>
      <a href="/" class="btn btn-outline btn-full" style="margin-top:10px">← Continue Shopping</a>
    `;
  }

  updateCartBadge();
}

async function updateQty(itemId, newQty) {
  if (newQty <= 0) { return removeItem(itemId); }
  const { ok, data } = await PUT(`/cart/${itemId}`, { quantity: newQty });
  if (ok) { cartData = data; renderCart(); }
  else toast(data.error || 'Update failed', 'error');
}

async function removeItem(itemId) {
  const { ok, data } = await DELETE(`/cart/${itemId}`);
  if (ok) { cartData = data; renderCart(); toast('Item removed', 'info'); }
  else toast('Remove failed', 'error');
}

document.addEventListener('DOMContentLoaded', async () => {
  initNav('cart');
  document.getElementById('footer-placeholder').innerHTML = renderFooter();
  await loadCart();
});

window.updateQty = updateQty;
window.removeItem = removeItem;
