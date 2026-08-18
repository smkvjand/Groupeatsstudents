import { subscribeToRestaurant } from './services/restaurant.js';
import {
  subscribeToOrders,
  submitOrder,
  countValidOrders,
  ordersByHostel,
  HOSTELS
} from './services/orders.js';

// ---------- Local state ----------
let restaurant = null;
let orders = [];
let restaurantLoaded = false;
let ordersLoaded = false;
let restaurantError = false;

// Orders submitted from this browser session, tracked client-side only
// (no auth for students) so "My Orders" has something to show.
const MY_ORDERS_KEY = 'groupeats_my_order_ids';
function getMyOrderIds() {
  try {
    return JSON.parse(sessionStorage.getItem(MY_ORDERS_KEY) || '[]');
  } catch {
    return [];
  }
}
function addMyOrderId(id) {
  const ids = getMyOrderIds();
  ids.unshift(id);
  sessionStorage.setItem(MY_ORDERS_KEY, JSON.stringify(ids));
}

// ---------- DOM refs ----------
const restaurantStateEl = document.getElementById('restaurantState');
const ordersSectionEl = document.getElementById('ordersSection');
const emptyStateEl = document.getElementById('emptyState');
const hostelListEl = document.getElementById('hostelList');
const toastEl = document.getElementById('toast');

function showToast(message, type = '') {
  toastEl.textContent = message;
  toastEl.className = `toast show ${type}`;
  setTimeout(() => (toastEl.className = 'toast'), 3200);
}

// ---------- Render: hero / progress card ----------
function renderHero() {
  if (restaurantError) {
    restaurantStateEl.innerHTML = `
      <div class="state-block" style="margin-top:20px;">
        <h3>We couldn't load the group order</h3>
        <p>Please check your connection and try again.</p>
        <button class="btn btn-secondary" onclick="location.reload()">Retry</button>
      </div>`;
    return;
  }

  if (!restaurantLoaded || !ordersLoaded) {
    restaurantStateEl.innerHTML = `
      <p style="margin-top:16px;font-size:13px;color:var(--text-dim);font-weight:600;">Loading today's group order...</p>
      <div class="skeleton" style="height:220px;margin-top:8px;"></div>`;
    return;
  }

  if (!restaurant) {
    restaurantStateEl.innerHTML = `
      <div class="state-block" style="margin-top:20px;">
        <h3>Udupi Kitchen isn't taking group orders right now</h3>
        <p>Please check back soon.</p>
      </div>`;
    ordersSectionEl.style.display = 'none';
    emptyStateEl.style.display = 'none';
    return;
  }

  const target = restaurant.targetOrders || 10;
  const count = countValidOrders(orders);
  const remaining = Math.max(target - count, 0);
  const unlocked = count >= target;
  const pct = Math.min((count / target) * 100, 100);

  let msg;
  if (unlocked) {
    msg = '🎉 FREE DELIVERY UNLOCKED';
  } else if (remaining === 1) {
    msg = '🔥 ONE MORE ORDER!';
  } else {
    msg = `${remaining} more order${remaining === 1 ? '' : 's'} needed for FREE DELIVERY`;
  }

  restaurantStateEl.innerHTML = `
    <div class="hero-card ${unlocked ? 'hero-unlocked' : ''}">
      <div class="hero-eyebrow">IIITM Gwalior Group Order</div>
      <div class="hero-title">${restaurant.name || 'Udupi Kitchen'}</div>
      <div class="hero-sub">${unlocked ? 'Udupi Kitchen has reached the 10-order target!' : 'Join now before the group closes'}</div>
      <div class="hero-count">${count} <small>/ ${target}</small></div>
      <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
      <div class="hero-msg">${msg}</div>
    </div>
  `;

  ordersSectionEl.style.display = 'block';
  emptyStateEl.style.display = orders.length === 0 ? 'block' : 'none';
  ordersSectionEl.style.display = orders.length === 0 ? 'none' : 'block';
}

// ---------- Render: hostel breakdown ----------
function renderHostels() {
  const counts = ordersByHostel(orders);
  const max = Math.max(1, ...Object.values(counts));
  hostelListEl.innerHTML = HOSTELS.map((h) => `
    <div class="hostel-row">
      <div class="hostel-name">${h}</div>
      <div class="hostel-bar-track"><div class="hostel-bar-fill" style="width:${(counts[h] / max) * 100}%"></div></div>
      <div class="hostel-count">${counts[h]}</div>
    </div>
  `).join('');
}

// ---------- Render: my orders modal ----------
function renderMyOrders() {
  const ids = new Set(getMyOrderIds());
  const mine = orders.filter((o) => ids.has(o.id));
  const listEl = document.getElementById('myOrdersList');
  if (mine.length === 0) {
    listEl.innerHTML = `<div class="state-block"><p>You haven't submitted any orders this session.</p></div>`;
    return;
  }
  listEl.innerHTML = mine.map((o) => `
    <div class="card order-card">
      <div class="order-top">
        <b>${escapeHtml(o.studentName)}</b>
        <span class="status-pill status-${o.status}">${o.status}</span>
      </div>
      <div class="order-details">${escapeHtml(o.orderDetails)}</div>
      <div class="order-meta">${escapeHtml(o.hostel)} · Room ${escapeHtml(o.roomNumber)}</div>
    </div>
  `).join('');
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str ?? '';
  return div.innerHTML;
}

function renderAll() {
  renderHero();
  renderHostels();
  renderMyOrders();
}

// ---------- Subscriptions ----------
subscribeToRestaurant(
  (data) => {
    restaurant = data;
    restaurantLoaded = true;
    restaurantError = false;
    renderAll();
  },
  () => {
    restaurantError = true;
    renderAll();
  }
);

subscribeToOrders(
  (data) => {
    orders = data;
    ordersLoaded = true;
    renderAll();
  },
  () => {
    showToast("We couldn't load orders. Please try again.", 'error');
  }
);

// ---------- Join Group Order modal ----------
const joinOverlay = document.getElementById('joinOverlay');
const joinForm = document.getElementById('joinForm');
const submitBtn = document.getElementById('submitOrderBtn');

function openJoinModal() {
  joinForm.reset();
  document.querySelectorAll('#joinForm .field').forEach((f) => f.classList.remove('invalid'));
  joinOverlay.classList.add('open');
}
function closeJoinModal() {
  joinOverlay.classList.remove('open');
}

document.getElementById('joinBtn').addEventListener('click', openJoinModal);
document.getElementById('emptyJoinBtn').addEventListener('click', openJoinModal);
document.getElementById('closeJoinModal').addEventListener('click', closeJoinModal);
joinOverlay.addEventListener('click', (e) => { if (e.target === joinOverlay) closeJoinModal(); });

const phonePattern = /^[0-9+\-\s]{7,15}$/;

joinForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const fields = {
    studentName: joinForm.studentName.value.trim(),
    hostel: joinForm.hostel.value,
    roomNumber: joinForm.roomNumber.value.trim(),
    phone: joinForm.phone.value.trim(),
    orderDetails: joinForm.orderDetails.value.trim()
  };

  let valid = true;
  const setInvalid = (id, isInvalid) => {
    document.getElementById(id).classList.toggle('invalid', isInvalid);
    if (isInvalid) valid = false;
  };

  setInvalid('f-studentName', fields.studentName.length === 0);
  setInvalid('f-hostel', fields.hostel.length === 0);
  setInvalid('f-roomNumber', fields.roomNumber.length === 0);
  setInvalid('f-phone', !phonePattern.test(fields.phone));
  setInvalid('f-orderDetails', fields.orderDetails.length === 0);

  if (!valid) return;

  submitBtn.disabled = true;
  submitBtn.textContent = 'Submitting...';

  try {
    const id = await submitOrder(fields);
    addMyOrderId(id);
    closeJoinModal();
    showToast('Order submitted! You\u2019ve joined the group order.', 'success');
  } catch (err) {
    console.error('submitOrder failed:', err);
    showToast("We couldn't submit your order. Please try again.", 'error');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Submit Order';
  }
});

// ---------- My Orders modal ----------
const myOrdersOverlay = document.getElementById('myOrdersOverlay');
document.getElementById('myOrdersBtn').addEventListener('click', () => {
  renderMyOrders();
  myOrdersOverlay.classList.add('open');
});
document.getElementById('closeMyOrders').addEventListener('click', () => myOrdersOverlay.classList.remove('open'));
myOrdersOverlay.addEventListener('click', (e) => { if (e.target === myOrdersOverlay) myOrdersOverlay.classList.remove('open'); });

renderAll();
