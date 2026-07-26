/**
 * orders.js — Order history page logic
 */

'use strict';

async function loadOrders() {
  if (!Auth.isLoggedIn()) {
    window.location.href = '/login.html?redirect=/orders.html';
    return;
  }

  const container = document.getElementById('orders-container');
  container.innerHTML = `<div class="skeleton" style="height:120px;border-radius:12px;margin-bottom:16px"></div>`.repeat(3);

  const { ok, data } = await GET('/orders');
  if (!ok) {
    container.innerHTML = `<div class="alert alert-error">❌ Failed to load orders. Please try again.</div>`;
    return;
  }

  if (!data.length) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="icon">📋</div>
        <h3>No orders yet</h3>
        <p>Your order history will appear here after you make a purchase.</p>
        <a href="/" class="btn btn-primary btn-lg">🛍️ Start Shopping</a>
      </div>`;
    return;
  }

  const statusBadge = (s) => {
    const map = { confirmed:'status-confirmed', pending:'status-pending', delivered:'status-delivered', cancelled:'status-cancelled' };
    return `<span class="order-status ${map[s]||'status-pending'}">${s}</span>`;
  };

  container.innerHTML = data.map(order => `
    <div class="order-card" id="order-${order.id}">
      <div class="order-header">
        <div>
          <div class="order-id">Order #${order.id}</div>
          <div class="order-date">${new Date(order.created_at).toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric'})}</div>
        </div>
        <div style="display:flex;align-items:center;gap:12px">
          ${statusBadge(order.status)}
          <span style="font-weight:800;font-size:1rem">${formatPrice(order.total)}</span>
        </div>
      </div>
      <div class="order-items-list">
        ${(order.items || []).map(item => `
          <div class="order-item-row">
            <img class="order-item-img" src="${productImage(null,'📦')}" alt="${item.product_name}"
              onerror="this.src='https://placehold.co/48x48/1a2540/94a3b8?text=📦'">
            <div style="flex:1;min-width:0">
              <div style="font-size:0.85rem;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${item.product_name}</div>
              <div style="font-size:0.75rem;color:var(--text-muted)">Qty: ${item.quantity} × ${formatPrice(item.price)}</div>
            </div>
            <div style="font-weight:700;font-size:0.9rem">${formatPrice(item.price * item.quantity)}</div>
          </div>`).join('')}
      </div>
      <div class="order-footer">
        <div style="font-size:0.82rem;color:var(--text-muted)">
          📍 ${order.shipping_name} · ${order.shipping_city}, ${order.shipping_country}
        </div>
        <div style="display:flex;gap:8px">
          <span style="font-size:0.8rem;color:var(--text-muted)">💳 ${order.payment_method}</span>
        </div>
      </div>
    </div>`).join('');
}

document.addEventListener('DOMContentLoaded', async () => {
  initNav('orders');
  document.getElementById('footer-placeholder').innerHTML = renderFooter();
  await loadOrders();

  // Update user greeting
  const user = Auth.getUser();
  if (user) {
    const greeting = document.getElementById('orders-greeting');
    if (greeting) greeting.textContent = `${user.first_name || user.username}'s Orders`;
  }
});
