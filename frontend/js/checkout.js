/**
 * checkout.js — Checkout and order placement logic
 */

'use strict';

let cartItems = [];
let cartTotal = 0;

async function loadCartSummary() {
  const { ok, data } = await GET('/cart');
  if (!ok || !data.items || !data.items.length) {
    toast('Your cart is empty!', 'error');
    setTimeout(() => window.location.href = '/', 1500);
    return;
  }
  cartItems = data.items;
  cartTotal = data.total;
  renderOrderReview();
}

function renderOrderReview() {
  const el = document.getElementById('checkout-items');
  const subtotal = cartTotal;
  const shipping = subtotal > 50 ? 0 : 9.99;
  const tax = subtotal * 0.08;
  const grand = subtotal + shipping + tax;

  document.getElementById('checkout-subtotal').textContent  = formatPrice(subtotal);
  document.getElementById('checkout-shipping').textContent  = shipping === 0 ? 'FREE' : formatPrice(shipping);
  document.getElementById('checkout-tax').textContent       = formatPrice(tax);
  document.getElementById('checkout-total').textContent     = formatPrice(grand);

  if (el) el.innerHTML = cartItems.map(item => {
    const price = item.discount_price || item.price;
    return `
    <div class="order-item-row" style="padding:10px 0;border-bottom:1px solid var(--border)">
      <img class="order-item-img" src="${productImage(item.image,'📦')}" alt="${item.name}"
        style="width:48px;height:48px;border-radius:8px;object-fit:cover">
      <div style="flex:1;min-width:0">
        <div style="font-size:0.85rem;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${item.name}</div>
        <div style="font-size:0.75rem;color:var(--text-muted)">Qty: ${item.quantity}</div>
      </div>
      <div style="font-weight:700;font-size:0.9rem">${formatPrice(price * item.quantity)}</div>
    </div>`;
  }).join('');
}

async function placeOrder(e) {
  e.preventDefault();
  const form = document.getElementById('checkout-form');
  const data = new FormData(form);
  const user = Auth.getUser();

  const payload = {
    shipping_name:    data.get('shipping_name'),
    shipping_address: data.get('shipping_address'),
    shipping_city:    data.get('shipping_city'),
    shipping_zip:     data.get('shipping_zip'),
    shipping_country: data.get('shipping_country'),
    payment_method:   data.get('payment_method') || 'card',
  };

  if (!user) payload.guest_email = data.get('guest_email');

  // Validation
  const required = ['shipping_name','shipping_address','shipping_city','shipping_zip','shipping_country'];
  for (const field of required) {
    if (!payload[field]) {
      toast('Please fill in all shipping fields', 'error');
      document.querySelector(`[name="${field}"]`)?.focus();
      return;
    }
  }

  const btn = document.getElementById('place-order-btn');
  btn.innerHTML = '⏳ Processing order…'; btn.disabled = true;

  const { ok, data: order } = await POST('/orders', payload);
  if (ok) {
    // Success!
    document.getElementById('checkout-form-section').style.display = 'none';
    document.getElementById('order-success').style.display = 'block';
    document.getElementById('success-order-id').textContent = '#' + order.order.id;
    document.getElementById('success-total').textContent = formatPrice(order.order.total);
    updateCartBadge();
    toast('🎉 Order placed successfully!', 'success');
  } else {
    btn.innerHTML = '⚡ Place Order'; btn.disabled = false;
    toast(order.error || 'Failed to place order', 'error');
  }
}

// Auto-fill if logged in
function prefillUser() {
  const user = Auth.getUser();
  if (user) {
    const nameField = document.querySelector('[name="shipping_name"]');
    if (nameField && !nameField.value && (user.first_name || user.last_name)) {
      nameField.value = `${user.first_name} ${user.last_name}`.trim();
    }
    const guestSection = document.getElementById('guest-email-section');
    if (guestSection) guestSection.style.display = 'none';
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  initNav('checkout');
  document.getElementById('footer-placeholder').innerHTML = renderFooter();
  await loadCartSummary();
  prefillUser();

  document.getElementById('checkout-form')?.addEventListener('submit', placeOrder);

  // Payment method toggle visual
  document.querySelectorAll('.payment-option').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.payment-option').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      document.querySelector('[name="payment_method"]').value = btn.dataset.method;
    });
  });
});
