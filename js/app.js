/* Café Aroma ERP — browser demo application */
'use strict';

const STORAGE_KEY = 'cafeAromaERP.demo.v1';
let db = loadData();
let cart = [];
let currentView = 'dashboard';
let roomCategoryFilter = 'all';
let roomView = 'grid';
let bookingFilter = 'all';
let menuCategoryFilter = 'all';
let cartType = 'Dine-In';
let toastTimer = null;

const $ = (id) => document.getElementById(id);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
}
function money(value) {
  return '₹' + Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
}
function numberValue(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}
function uid(prefix) {
  return `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}
function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function offsetISO(offset) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function formatDate(value) {
  if (!value) return '—';
  const d = new Date(`${value}T00:00:00`);
  return Number.isNaN(d.getTime()) ? esc(value) : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}
function formatDateTime(value) {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? esc(value) : d.toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}
function initials(name) {
  return String(name || 'G').split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
}
function nightsBetween(start, end) {
  return Math.max(1, Math.round((new Date(`${end}T00:00:00`) - new Date(`${start}T00:00:00`)) / 86400000));
}
function getGuest(id) { return db.guests.find((item) => item.id === id); }
function getRoom(id) { return db.rooms.find((item) => item.id === id); }
function getMenuItem(id) { return db.menuItems.find((item) => item.id === id); }
function getCategory(id) { return db.roomCategories.find((item) => item.id === id); }
function getMenuCategory(id) { return db.menuCategories.find((item) => item.id === id); }
function getBooking(id) { return db.bookings.find((item) => item.id === id); }
function getInvoice(id) { return db.invoices.find((item) => item.id === id); }
function statusPill(status) {
  const classes = {
    Available: 'green', Occupied: 'orange', Cleaning: 'blue', Maintenance: 'red', Reserved: 'purple',
    Confirmed: 'blue', CheckedIn: 'green', CheckedOut: 'gray', Cancelled: 'red',
    Paid: 'green', Partial: 'orange', Pending: 'red', CancelledInvoice: 'red',
    New: 'red', Preparing: 'orange', Ready: 'blue', Served: 'gray'
  };
  return `<span class="pill ${classes[status] || 'gray'}">${esc(status)}</span>`;
}
function emptyState(emoji, title, text) {
  return `<div class="empty"><div class="big">${emoji}</div><b>${esc(title)}</b><p>${esc(text)}</p></div>`;
}

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const collections = ['rooms', 'guests', 'bookings', 'invoices', 'menuItems', 'inventory', 'staff', 'orders', 'roomCategories', 'menuCategories', 'revenueHistory'];
      if (parsed && collections.every((key) => Array.isArray(parsed[key])) && parsed.settings) return parsed;
    }
  } catch (error) {
    console.warn('Could not load saved demo data; using sample data.', error);
  }
  return createSeedData();
}
function saveData() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch (error) {
    toast('⚠️ Browser storage is full or unavailable. Export a backup.');
    console.warn(error);
  }
}
function toast(message) {
  const el = $('toast');
  if (!el) return;
  el.textContent = message;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 3200);
}

function openModal(title, body, foot = '') {
  $('modalTitle').textContent = title;
  $('modalBody').innerHTML = body;
  $('modalFoot').innerHTML = foot;
  $('modalOverlay').classList.remove('hidden');
}
function closeModal() { $('modalOverlay').classList.add('hidden'); }

function showView(view) {
  if (!$(`view-${view}`)) return;
  currentView = view;
  $$('.view').forEach((section) => section.classList.toggle('active', section.id === `view-${view}`));
  $$('.nav-item').forEach((button) => button.classList.toggle('active', button.dataset.view === view));
  const titles = {
    dashboard: ['Dashboard', "Welcome back! Here's what's happening today."],
    rooms: ['Rooms & Rent', 'Manage every room category, status and rental.'],
    bookings: ['Bookings', 'Create rentals, check guests in and check them out.'],
    pos: ['Café POS', 'Add menu items and create a kitchen order.'],
    orders: ['Orders / KOT', 'Track kitchen orders from new to served.'],
    guests: ['Guests', 'Guest profiles, contact details and rental history.'],
    inventory: ['Inventory & Stock', 'Track stock, suppliers and low-stock alerts.'],
    staff: ['Staff & HR', 'Team directory, shifts and attendance.'],
    billing: ['Billing & Invoices', 'Room bills, café charges and payments.'],
    reports: ['Reports & Analytics', 'A quick view of your hotel and café performance.'],
    settings: ['Settings', 'Customize categories, menu and demo data.']
  };
  $('pageTitle').textContent = titles[view][0];
  $('pageSub').textContent = titles[view][1];
  $('sidebar').classList.remove('open');
  renderView(view);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function renderView(view) {
  const renderers = {
    dashboard: renderDashboard, rooms: renderRooms, bookings: renderBookings, pos: renderPOS,
    orders: renderOrders, guests: renderGuests, inventory: renderInventory, staff: renderStaff,
    billing: renderBilling, reports: renderReports, settings: renderSettings
  };
  if (renderers[view]) renderers[view]();
  updateChrome();
}
function renderAll() {
  ['dashboard', 'rooms', 'bookings', 'pos', 'orders', 'guests', 'inventory', 'staff', 'billing', 'reports', 'settings'].forEach(renderView);
  updateChrome();
}
function updateChrome() {
  const occupied = db.rooms.filter((room) => room.status === 'Occupied').length;
  const occupancy = db.rooms.length ? Math.round(occupied / db.rooms.length * 100) : 0;
  const activeBookings = db.bookings.filter((booking) => ['Confirmed', 'CheckedIn'].includes(booking.status)).length;
  const openOrders = db.orders.filter((order) => ['New', 'Preparing', 'Ready'].includes(order.status)).length;
  const lowStock = db.inventory.filter((item) => numberValue(item.stock) <= numberValue(item.minStock)).length;
  if ($('navRoomCount')) $('navRoomCount').textContent = db.rooms.length;
  if ($('navBookingCount')) $('navBookingCount').textContent = activeBookings;
  if ($('navOrderCount')) $('navOrderCount').textContent = openOrders;
  if ($('navStockAlert')) $('navStockAlert').classList.toggle('hidden', lowStock === 0);
  if ($('occText')) $('occText').textContent = `${occupancy}%`;
  if ($('occBar')) $('occBar').style.width = `${occupancy}%`;
  if ($('occDetail')) $('occDetail').textContent = `${occupied} of ${db.rooms.length} rooms occupied`;
  if ($('todayPill')) $('todayPill').textContent = `📅 ${new Date().toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })}`;
}

/* Dashboard */
function renderDashboard() {
  const occupied = db.rooms.filter((room) => room.status === 'Occupied').length;
  const activeBookings = db.bookings.filter((booking) => ['Confirmed', 'CheckedIn'].includes(booking.status)).length;
  const lowStock = db.inventory.filter((item) => numberValue(item.stock) <= numberValue(item.minStock));
  const today = db.revenueHistory.find((entry) => entry.date === todayISO()) || db.revenueHistory[db.revenueHistory.length - 1] || { room: 0, cafe: 0 };
  const kpis = [
    { icon: '💰', color: 'orange', label: "Today's Revenue", value: money(numberValue(today.room) + numberValue(today.cafe)), sub: '<span class="up">↗ Live demo</span> Rooms + Café' },
    { icon: '🛏️', color: 'blue', label: 'Occupied Rooms', value: `${occupied}/${db.rooms.length}`, sub: `<span class="up">${db.rooms.length ? Math.round(occupied / db.rooms.length * 100) : 0}%</span> occupancy` },
    { icon: '📅', color: 'purple', label: 'Active Rentals', value: activeBookings, sub: `${db.bookings.filter((b) => b.status === 'Confirmed').length} upcoming confirmations` },
    { icon: '📦', color: 'red', label: 'Low Stock Items', value: lowStock.length, sub: lowStock.length ? '<span class="down">Action needed</span> Restock soon' : '<span class="up">All good</span> Stock levels healthy' }
  ];
  $('kpiGrid').innerHTML = kpis.map((kpi) => `<div class="kpi"><div class="kpi-top"><div class="kpi-icon ${kpi.color}">${kpi.icon}</div></div><div class="kpi-label">${kpi.label}</div><div class="kpi-value">${kpi.value}</div><div class="kpi-sub">${kpi.sub}</div></div>`).join('');

  const range = $('revRange') ? $('revRange').value : 'Last 7 Days';
  let history = [...db.revenueHistory];
  if (range === 'Last 7 Days') history = history.slice(-7);
  if (range === 'This Month') {
    const month = new Date().getMonth();
    const year = new Date().getFullYear();
    history = history.filter((entry) => { const d = new Date(`${entry.date}T00:00:00`); return d.getMonth() === month && d.getFullYear() === year; });
  }
  if (!history.length) history = [{ date: todayISO(), room: 0, cafe: 0 }];
  const maxRevenue = Math.max(...history.map((entry) => numberValue(entry.room) + numberValue(entry.cafe)), 1);
  const labelEvery = Math.max(1, Math.ceil(history.length / 10));
  $('revChart').innerHTML = history.map((entry, index) => {
    const room = numberValue(entry.room); const cafe = numberValue(entry.cafe); const total = room + cafe;
    const height = Math.max(8, total / maxRevenue * 155);
    return `<div class="bar-col" title="${esc(formatDate(entry.date))}: ${money(total)}"><div class="bar-val">${history.length <= 10 ? money(total) : ''}</div><div class="bar-stack" style="height:${height}px"><div class="b1" style="height:${total ? room / total * 100 : 0}%"></div><div class="b2" style="height:${total ? cafe / total * 100 : 0}%"></div></div><div class="bar-label">${index % labelEvery === 0 ? esc(new Date(`${entry.date}T00:00:00`).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })) : ''}</div></div>`;
  }).join('');

  const statuses = ['Occupied', 'Available', 'Reserved', 'Cleaning', 'Maintenance'];
  const colors = { Occupied: '#ea580c', Available: '#22c55e', Reserved: '#a855f7', Cleaning: '#3b82f6', Maintenance: '#dc2626' };
  let cursor = 0;
  const segments = statuses.map((status) => {
    const count = db.rooms.filter((room) => room.status === status).length;
    const start = cursor; cursor += db.rooms.length ? count / db.rooms.length * 100 : 0;
    return `${colors[status]} ${start}% ${cursor}%`;
  });
  $('donut').style.background = `conic-gradient(${segments.join(',')})`;
  const occupancy = db.rooms.length ? Math.round(occupied / db.rooms.length * 100) : 0;
  $('donutPct').textContent = `${occupancy}%`;
  $('donutLegend').innerHTML = statuses.map((status) => `<div><i class="dot" style="background:${colors[status]};display:inline-block;width:9px;height:9px;border-radius:50%"></i>${status}<b>${db.rooms.filter((room) => room.status === status).length}</b></div>`).join('');
  $('miniStats').innerHTML = ['Available', 'Reserved', 'Cleaning', 'Maintenance'].map((status) => `<div><b>${db.rooms.filter((room) => room.status === status).length}</b><span>${status}</span></div>`).join('');

  const recent = [...db.bookings].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).slice(0, 5);
  $('recentBookings').innerHTML = recent.length ? recent.map((booking) => {
    const guest = getGuest(booking.guestId); const room = getRoom(booking.roomId);
    return `<div class="recent-row"><div class="avatar">${esc(initials(guest?.name))}</div><div><b>${esc(guest?.name || 'Unknown guest')}</b><p>Room ${esc(room?.number || '—')} • ${esc(formatDate(booking.checkIn))}</p></div><div class="amt">${statusPill(booking.status)}<b>${money(booking.rate * nightsBetween(booking.checkIn, booking.checkOut))}</b></div></div>`;
  }).join('') : emptyState('📅', 'No bookings yet', 'Create your first room rental.');

  const live = db.orders.filter((order) => ['New', 'Preparing', 'Ready'].includes(order.status)).slice(0, 4);
  $('liveOrders').innerHTML = live.length ? live.map((order) => `<div class="recent-row"><div class="avatar" style="background:#fff7ed;color:#ea580c">${order.type === 'Room Service' ? '🛎️' : '🧾'}</div><div><b>${esc(order.code)} • ${esc(order.customer)}</b><p>${esc(order.type)} • ${esc(order.table)} • ${order.items.reduce((sum, item) => sum + item.qty, 0)} items</p></div><div class="amt">${statusPill(order.status)}<b>${money(order.total)}</b></div></div>`).join('') : emptyState('🍽️', 'No live orders', 'New café orders will appear here.');

  const alerts = [];
  lowStock.slice(0, 3).forEach((item) => alerts.push({ color: 'red', icon: '📦', title: `${item.name} is low`, text: `${item.stock} ${item.unit} left • minimum ${item.minStock} ${item.unit}` }));
  db.rooms.filter((room) => room.status === 'Maintenance').slice(0, 2).forEach((room) => alerts.push({ color: 'amber', icon: '🔧', title: `Room ${room.number} under maintenance`, text: 'Housekeeping or maintenance follow-up required.' }));
  db.bookings.filter((booking) => booking.status === 'CheckedIn' && booking.checkOut <= offsetISO(1)).slice(0, 2).forEach((booking) => alerts.push({ color: 'blue', icon: '🔑', title: `Check-out: Room ${getRoom(booking.roomId)?.number || '—'}`, text: `${getGuest(booking.guestId)?.name || 'Guest'} • ${formatDate(booking.checkOut)}` }));
  $('alertsList').innerHTML = alerts.length ? alerts.slice(0, 5).map((alert) => `<div class="alert-row ${alert.color}"><div class="ic">${alert.icon}</div><div><b>${esc(alert.title)}</b><p>${esc(alert.text)}</p></div></div>`).join('') : emptyState('✅', 'All clear', 'No urgent alerts right now.');

  const sales = {};
  db.orders.forEach((order) => order.items.forEach((item) => { sales[item.menuId] = (sales[item.menuId] || 0) + item.qty; }));
  const topItems = db.menuItems.map((item) => ({ ...item, sold: sales[item.id] || Math.max(1, Math.round(item.popularity / 20)) })).sort((a, b) => b.sold - a.sold).slice(0, 5);
  const maxSold = Math.max(...topItems.map((item) => item.sold), 1);
  $('topItems').innerHTML = topItems.map((item, index) => `<div class="top-item"><div class="rank">${index + 1}</div><div><b>${item.emoji} ${esc(item.name)}</b><p>${item.sold} sold</p></div><div class="bar"><div style="width:${item.sold / maxSold * 100}%"></div></div><b>${money(item.price)}</b></div>`).join('');
}

/* Rooms and room categories */
function renderRooms() {
  const status = $('roomStatusFilter')?.value || '';
  const search = ($('roomSearch')?.value || '').trim().toLowerCase();
  const categories = [{ id: 'all', name: 'All Rooms', emoji: '🏨', price: 0 }, ...db.roomCategories];
  $('roomFilters').innerHTML = categories.map((category) => `<button class="chip ${roomCategoryFilter === category.id ? 'active' : ''}" onclick="filterRoomCategory('${category.id}', this)">${category.emoji} ${esc(category.name)}</button>`).join('');
  $('categoryCards').innerHTML = categories.map((category) => {
    const count = category.id === 'all' ? db.rooms.length : db.rooms.filter((room) => room.categoryId === category.id).length;
    return `<div class="cat-card ${roomCategoryFilter === category.id ? 'active' : ''}" style="${category.id !== 'all' ? `background:${category.color || '#fff'}` : ''}" onclick="filterRoomCategory('${category.id}', null)"><div class="emoji">${category.emoji || '🏨'}</div><h4>${esc(category.name)}</h4><p>${count} room${count === 1 ? '' : 's'}</p>${category.id !== 'all' ? `<b>${money(category.price)}<span style="font-size:11px;color:var(--muted)"> / night</span></b>` : ''}</div>`;
  }).join('');
  const filtered = db.rooms.filter((room) => {
    const category = getCategory(room.categoryId);
    return (roomCategoryFilter === 'all' || room.categoryId === roomCategoryFilter) && (!status || room.status === status) && (!search || room.number.toLowerCase().includes(search) || (category?.name || '').toLowerCase().includes(search));
  });
  if (roomView === 'grid') {
    $('roomsGrid').classList.remove('hidden'); $('roomsTableWrap').classList.add('hidden');
    $('roomsGrid').innerHTML = filtered.length ? filtered.map(roomCard).join('') : emptyState('🛏️', 'No rooms found', 'Try another category, status or search.');
  } else {
    $('roomsGrid').classList.add('hidden'); $('roomsTableWrap').classList.remove('hidden');
    $('roomsTable').innerHTML = `<thead><tr><th>Room</th><th>Category</th><th>Status</th><th>Guest</th><th>Night Rate</th><th>Actions</th></tr></thead><tbody>${filtered.length ? filtered.map((room) => `<tr><td><b>${esc(room.number)}</b><br><span class="muted">Floor ${esc(room.floor)}</span></td><td>${esc(getCategory(room.categoryId)?.name || '—')}</td><td>${statusPill(room.status)}</td><td>${esc(getGuest(room.guestId)?.name || '—')}</td><td><b>${money(room.price)}</b></td><td><button class="btn btn-ghost btn-xs" onclick="openRoomDetail('${room.id}')">View</button> <button class="btn btn-ghost btn-xs" onclick="openRoomModal('${room.id}')">Edit</button></td></tr>`).join('') : '<tr><td colspan="6">' + emptyState('🛏️', 'No rooms found', 'Try another filter.') + '</td></tr>'}</tbody>`;
  }
}
function roomCard(room) {
  const category = getCategory(room.categoryId); const guest = getGuest(room.guestId);
  return `<article class="room-card"><div class="room-img" style="background:${category?.color || '#f5f5f4'}"><span class="status">${statusPill(room.status)}</span><span>${category?.emoji || '🛏️'}</span><span class="price-tag">${money(room.price)} / night</span></div><div class="room-body"><span class="cat">${esc(category?.name || 'Room')}</span><h4>Room ${esc(room.number)}</h4><div class="amenities">${(room.amenities || []).slice(0, 4).map((amenity) => `<span>${esc(amenity)}</span>`).join('')}</div><div class="room-meta"><span>${esc(room.beds || 'Bed')}</span><span>${guest ? `👤 ${esc(guest.name)}` : `🧹 ${esc(formatDate(room.lastCleaned))}`}</span></div><div class="room-actions">${room.status === 'Occupied' ? `<button class="btn btn-primary btn-sm" onclick="checkoutBookingForRoom('${room.id}')">Check Out</button>` : `<button class="btn btn-primary btn-sm" onclick="openBookingModal('${room.id}')">Rent Room</button>`}<button class="btn btn-outline btn-sm" onclick="openRoomDetail('${room.id}')">Details</button><button class="btn btn-outline btn-sm" onclick="openRoomModal('${room.id}')" title="Edit room">✎</button></div></div></article>`;
}
function filterRoomCategory(categoryId, button) {
  roomCategoryFilter = categoryId;
  if (button) $$('#roomFilters .chip').forEach((chip) => chip.classList.toggle('active', chip === button));
  renderRooms();
}
function setRoomView(view, button) {
  roomView = view;
  $$('.view-toggle button').forEach((btn) => btn.classList.toggle('active', btn === button));
  renderRooms();
}
function openRoomModal(roomId = '') {
  const room = roomId ? getRoom(roomId) : null;
  const options = db.roomCategories.map((category) => `<option value="${esc(category.id)}" ${room?.categoryId === category.id ? 'selected' : ''}>${esc(category.name)} — ${money(category.price)}</option>`).join('');
  openModal(room ? `Edit Room ${room.number}` : 'Add New Room', `<form id="roomForm" class="form-grid" onsubmit="event.preventDefault();saveRoomForm('${roomId}')"><div><label>Room Number *</label><input id="roomNumber" required value="${esc(room?.number || '')}" placeholder="e.g. 701"></div><div><label>Category *</label><select id="roomCategory" onchange="syncRoomRate()">${options}</select></div><div><label>Status</label><select id="roomStatus">${['Available', 'Occupied', 'Reserved', 'Cleaning', 'Maintenance'].map((status) => `<option ${room?.status === status ? 'selected' : ''}>${status}</option>`).join('')}</select></div><div><label>Night Rate (₹)</label><input id="roomPrice" type="number" min="0" value="${esc(room?.price ?? db.roomCategories[0]?.price ?? 0)}"></div><div><label>Beds / Room Type</label><input id="roomBeds" value="${esc(room?.beds || '1 King')}"></div><div><label>Floor</label><input id="roomFloor" type="number" min="1" value="${esc(room?.floor || 1)}"></div><div class="full"><label>Amenities (comma separated)</label><input id="roomAmenities" value="${esc((room?.amenities || db.roomCategories[0]?.amenities || []).join(', '))}"></div><div class="full"><label>Notes</label><textarea id="roomNotes" rows="2">${esc(room?.notes || '')}</textarea></div></form>`, `<button class="btn btn-outline" onclick="closeModal()">Cancel</button><button class="btn btn-primary" onclick="saveRoomForm('${roomId}')">${room ? 'Save Changes' : 'Add Room'}</button>`);
}
function syncRoomRate() {
  const category = getCategory($('roomCategory').value);
  if (category && !$('roomPrice').dataset.touched) $('roomPrice').value = category.price;
}
function saveRoomForm(roomId = '') {
  const number = $('roomNumber').value.trim();
  const categoryId = $('roomCategory').value;
  if (!number || !categoryId) return toast('Please enter a room number and category.');
  if (db.rooms.some((room) => room.number === number && room.id !== roomId)) return toast('That room number already exists.');
  const category = getCategory(categoryId);
  const values = {
    number, categoryId, status: $('roomStatus').value, price: Math.max(0, numberValue($('roomPrice').value)),
    beds: $('roomBeds').value.trim(), floor: Math.max(1, numberValue($('roomFloor').value, 1)),
    amenities: $('roomAmenities').value.split(',').map((item) => item.trim()).filter(Boolean), notes: $('roomNotes').value.trim()
  };
  if (roomId) Object.assign(getRoom(roomId), values);
  else db.rooms.push({ id: uid('rm'), ...values, guestId: null, checkedIn: null, lastCleaned: todayISO() });
  saveData(); closeModal(); renderAll(); toast(roomId ? '✅ Room updated.' : '✅ Room added.');
}
function openCategoryModal(categoryId = '') {
  const category = categoryId ? getCategory(categoryId) : null;
  openModal(category ? 'Edit Room Category' : 'Add Room Category', `<form class="form-grid" onsubmit="event.preventDefault();saveCategoryForm('${categoryId}')"><div><label>Category Name *</label><input id="categoryName" required value="${esc(category?.name || '')}" placeholder="e.g. Suite"></div><div><label>Icon</label><input id="categoryEmoji" value="${esc(category?.emoji || '🏨')}" maxlength="4"></div><div><label>Base Night Rate (₹)</label><input id="categoryPrice" type="number" min="0" value="${esc(category?.price || 1500)}"></div><div><label>Card Colour</label><input id="categoryColor" value="${esc(category?.color || 'linear-gradient(135deg,#ffedd5,#fed7aa)')}"></div><div class="full"><label>Description</label><input id="categoryDescription" value="${esc(category?.description || '')}" placeholder="Short category description"></div><div class="full"><label>Amenities (comma separated)</label><input id="categoryAmenities" value="${esc((category?.amenities || []).join(', '))}" placeholder="Free WiFi, TV, AC"></div></form>`, `<button class="btn btn-outline" onclick="closeModal()">Cancel</button><button class="btn btn-primary" onclick="saveCategoryForm('${categoryId}')">Save Category</button>`);
}
function saveCategoryForm(categoryId = '') {
  const name = $('categoryName').value.trim();
  if (!name) return toast('Category name is required.');
  const values = { name, emoji: $('categoryEmoji').value.trim() || '🏨', price: Math.max(0, numberValue($('categoryPrice').value)), color: $('categoryColor').value.trim(), description: $('categoryDescription').value.trim(), amenities: $('categoryAmenities').value.split(',').map((item) => item.trim()).filter(Boolean) };
  if (categoryId) Object.assign(getCategory(categoryId), values);
  else db.roomCategories.push({ id: uid('cat'), ...values });
  saveData(); closeModal(); renderAll(); toast('✅ Room category saved.');
}
function openRoomDetail(roomId) {
  const room = getRoom(roomId); if (!room) return;
  const category = getCategory(room.categoryId); const guest = getGuest(room.guestId);
  const booking = db.bookings.find((item) => item.roomId === room.id && item.status === 'CheckedIn');
  openModal(`Room ${room.number}`, `<div style="display:flex;gap:14px;align-items:center;margin-bottom:18px"><div class="avatar" style="width:56px;height:56px;font-size:24px">${category?.emoji || '🛏️'}</div><div><h3>${esc(category?.name || 'Room')}</h3><p class="muted">Floor ${esc(room.floor)} • ${esc(room.beds)}</p></div>${statusPill(room.status)}</div><div class="meta-list"><p><b>Night rate:</b> ${money(room.price)}</p><p><b>Current guest:</b> ${esc(guest?.name || 'Not occupied')}</p><p><b>Check-in:</b> ${esc(booking ? formatDate(booking.checkIn) : '—')}</p><p><b>Last cleaned:</b> ${esc(formatDate(room.lastCleaned))}</p><p><b>Amenities:</b> ${esc((room.amenities || []).join(', ') || '—')}</p><p><b>Notes:</b> ${esc(room.notes || '—')}</p></div>`, `<button class="btn btn-outline" onclick="openRoomModal('${room.id}')">Edit Room</button><button class="btn btn-primary" onclick="${room.status === 'Occupied' && booking ? `checkoutBooking('${booking.id}')` : `openBookingModal('${room.id}')`}">${room.status === 'Occupied' ? 'Check Out' : 'Rent Room'}</button>`);
}
function checkoutBookingForRoom(roomId) {
  const booking = db.bookings.find((item) => item.roomId === roomId && item.status === 'CheckedIn');
  if (booking) checkoutBooking(booking.id); else toast('No active check-in found for this room.');
}

/* Bookings and rentals */
function renderBookings() {
  const search = ($('bookingSearch')?.value || '').trim().toLowerCase();
  const filtered = [...db.bookings].filter((booking) => {
    const guest = getGuest(booking.guestId); const room = getRoom(booking.roomId);
    return (bookingFilter === 'all' || booking.status === bookingFilter) && (!search || `${guest?.name || ''} ${room?.number || ''} ${booking.code}`.toLowerCase().includes(search));
  }).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  $('bookingsTable').innerHTML = `<thead><tr><th>Booking</th><th>Guest</th><th>Room</th><th>Stay</th><th>Status</th><th>Advance</th><th>Total</th><th>Actions</th></tr></thead><tbody>${filtered.length ? filtered.map((booking) => {
    const guest = getGuest(booking.guestId); const room = getRoom(booking.roomId); const nights = nightsBetween(booking.checkIn, booking.checkOut);
    return `<tr><td><b>${esc(booking.code)}</b><br><span class="muted">${esc(formatDate(booking.createdAt?.slice(0, 10)))}</span></td><td><div class="guest-cell"><div class="avatar">${esc(initials(guest?.name))}</div><div><b>${esc(guest?.name || 'Unknown')}</b><span>${esc(guest?.phone || '')}</span></div></div></td><td><b>${esc(room?.number || '—')}</b><br><span class="muted">${esc(getCategory(room?.categoryId)?.name || '')}</span></td><td>${esc(formatDate(booking.checkIn))}<br><span class="muted">to ${esc(formatDate(booking.checkOut))} • ${nights} night${nights === 1 ? '' : 's'}</span></td><td>${statusPill(booking.status)}</td><td>${money(booking.advance)}</td><td><b>${money(booking.rate * nights + Math.round(booking.rate * nights * numberValue(db.settings.tax) / 100))}</b></td><td><button class="btn btn-ghost btn-xs" onclick="viewBooking('${booking.id}')">View</button>${booking.status === 'Confirmed' ? `<button class="btn btn-ghost btn-xs" onclick="checkInBooking('${booking.id}')">Check In</button>` : ''}${booking.status === 'CheckedIn' ? `<button class="btn btn-ghost btn-xs" onclick="checkoutBooking('${booking.id}')">Check Out</button>` : ''}</td></tr>`;
  }).join('') : '<tr><td colspan="8">' + emptyState('📅', 'No bookings found', 'Create a new room rental to get started.') + '</td></tr>'}</tbody>`;
}
function filterBookings(filter, button) {
  bookingFilter = filter;
  $$('#view-bookings .chip').forEach((chip) => chip.classList.toggle('active', chip === button));
  renderBookings();
}
function openBookingModal(roomId = '', bookingId = '', guestId = '') {
  const booking = bookingId ? getBooking(bookingId) : null;
  const selectedRoomId = booking?.roomId || roomId || db.rooms.find((room) => room.status === 'Available')?.id || '';
  const selectedGuestId = booking?.guestId || guestId || db.guests[0]?.id || '';
  const guestOptions = db.guests.map((guest) => `<option value="${esc(guest.id)}" ${selectedGuestId === guest.id ? 'selected' : ''}>${esc(guest.name)} • ${esc(guest.phone)}</option>`).join('');
  const roomOptions = db.rooms.map((room) => {
    const conflict = db.bookings.some((item) => item.id !== bookingId && item.roomId === room.id && ['Confirmed', 'CheckedIn'].includes(item.status));
    return `<option value="${esc(room.id)}" ${selectedRoomId === room.id ? 'selected' : ''}>Room ${esc(room.number)} • ${esc(getCategory(room.categoryId)?.name || '')} • ${room.status}${conflict ? ' • has active booking' : ''}</option>`;
  }).join('');
  const checkIn = booking?.checkIn || (roomId ? todayISO() : offsetISO(0));
  const checkOut = booking?.checkOut || offsetISO(1);
  openModal(booking ? `Edit Booking ${booking.code}` : 'New Booking / Rent Room', `<form class="form-grid" onsubmit="event.preventDefault();saveBookingForm('${bookingId}')"><div class="full"><label>Guest *</label><select id="bookingGuest" required>${guestOptions || '<option value="">Add a guest first</option>'}</select></div><div class="full"><label>Room *</label><select id="bookingRoom" required>${roomOptions}</select></div><div><label>Check-in *</label><input id="bookingCheckIn" type="date" required value="${esc(checkIn)}"></div><div><label>Check-out *</label><input id="bookingCheckOut" type="date" required value="${esc(checkOut)}"></div><div><label>Adults</label><input id="bookingAdults" type="number" min="1" value="${esc(booking?.adults || 2)}"></div><div><label>Night Rate (₹)</label><input id="bookingRate" type="number" min="0" value="${esc(booking?.rate ?? getRoom(selectedRoomId)?.price ?? 0)}" onchange="syncBookingRate()"></div><div><label>Advance Paid (₹)</label><input id="bookingAdvance" type="number" min="0" value="${esc(booking?.advance || 0)}"></div><div><label>Status</label><select id="bookingStatus">${['Confirmed', 'CheckedIn', 'CheckedOut', 'Cancelled'].map((status) => `<option ${booking?.status === status ? 'selected' : ''}>${status}</option>`).join('')}</select></div><div class="full"><label>Notes</label><textarea id="bookingNotes" rows="2">${esc(booking?.notes || '')}</textarea></div></form>`, `<button class="btn btn-outline" onclick="closeModal()">Cancel</button><button class="btn btn-primary" onclick="saveBookingForm('${bookingId}')">${booking ? 'Save Booking' : 'Create Booking & Invoice'}</button>`);
  $('bookingRoom').addEventListener('change', syncBookingRate);
}
function syncBookingRate() {
  const room = getRoom($('bookingRoom')?.value);
  if (room && $('bookingRate')) $('bookingRate').value = room.price;
}
function bookingTotal(booking) {
  const subtotal = booking.rate * nightsBetween(booking.checkIn, booking.checkOut);
  return subtotal + Math.round(subtotal * numberValue(db.settings.tax) / 100);
}
function addRevenue(kind, amount) {
  let entry = db.revenueHistory.find((item) => item.date === todayISO());
  if (!entry) { entry = { date: todayISO(), room: 0, cafe: 0 }; db.revenueHistory.push(entry); }
  entry[kind] = numberValue(entry[kind]) + Math.max(0, numberValue(amount));
}
function syncBookingInvoice(booking, isNew = false) {
  let invoice = db.invoices.find((item) => item.bookingId === booking.id && item.type === 'Room');
  const room = getRoom(booking.roomId); const guest = getGuest(booking.guestId); const nights = nightsBetween(booking.checkIn, booking.checkOut);
  const subtotal = booking.rate * nights; const tax = Math.round(subtotal * numberValue(db.settings.tax) / 100); const total = subtotal + tax;
  if (booking.status === 'Cancelled') {
    if (invoice) invoice.status = 'Cancelled';
    return;
  }
  if (!invoice) {
    invoice = { id: uid('inv'), number: `INV-${new Date().getFullYear()}-${String(db.invoices.length + 1).padStart(4, '0')}`, bookingId: booking.id, guestId: booking.guestId, roomId: booking.roomId, roomNumber: room?.number || '', type: 'Room', date: booking.checkIn, dueDate: booking.checkOut, items: [], subtotal: 0, discount: 0, tax: 0, total: 0, paid: 0, status: 'Pending', notes: '' };
    db.invoices.push(invoice);
  }
  invoice.guestId = booking.guestId; invoice.roomId = booking.roomId; invoice.roomNumber = room?.number || '';
  invoice.items = [{ name: `Room ${room?.number || ''} • ${getCategory(room?.categoryId)?.name || 'Room'} (${nights} nights)`, qty: nights, rate: booking.rate }];
  invoice.subtotal = subtotal; invoice.tax = tax; invoice.total = total;
  if (isNew) invoice.paid = Math.min(numberValue(booking.advance), total);
  invoice.paid = Math.min(numberValue(invoice.paid), total);
  invoice.status = invoice.paid >= total ? 'Paid' : invoice.paid > 0 ? 'Partial' : 'Pending';
  invoice.dueDate = booking.checkOut;
}
function saveBookingForm(bookingId = '') {
  const guestId = $('bookingGuest').value; const roomId = $('bookingRoom').value;
  const checkIn = $('bookingCheckIn').value; const checkOut = $('bookingCheckOut').value;
  if (!guestId || !roomId || !checkIn || !checkOut) return toast('Please complete all required booking fields.');
  if (checkOut <= checkIn) return toast('Check-out date must be after check-in date.');
  const conflict = db.bookings.some((booking) => booking.id !== bookingId && booking.roomId === roomId && ['Confirmed', 'CheckedIn'].includes(booking.status) && checkIn < booking.checkOut && checkOut > booking.checkIn);
  if (conflict) return toast('This room is already rented for the selected dates.');
  const existing = bookingId ? getBooking(bookingId) : null;
  const previousRoomId = existing?.roomId;
  const previousStatus = existing?.status;
  const values = { guestId, roomId, checkIn, checkOut, adults: Math.max(1, numberValue($('bookingAdults').value, 1)), rate: Math.max(0, numberValue($('bookingRate').value)), advance: Math.max(0, numberValue($('bookingAdvance').value)), status: $('bookingStatus').value, notes: $('bookingNotes').value.trim() };
  let booking;
  if (existing) { Object.assign(existing, values); booking = existing; }
  else {
    booking = { id: uid('bk'), code: `BK-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`, createdAt: new Date().toISOString(), ...values };
    db.bookings.push(booking);
  }
  if (existing && previousRoomId && previousRoomId !== roomId && ['Confirmed', 'CheckedIn'].includes(previousStatus)) {
    const previousRoom = getRoom(previousRoomId);
    const hasOtherActiveBooking = db.bookings.some((item) => item.id !== booking.id && item.roomId === previousRoomId && ['Confirmed', 'CheckedIn'].includes(item.status));
    if (previousRoom && !hasOtherActiveBooking) { previousRoom.status = 'Available'; previousRoom.guestId = null; previousRoom.checkedIn = null; }
  }
  syncBookingInvoice(booking, !existing);
  if (!existing && booking.status !== 'Cancelled') addRevenue('room', bookingTotal(booking));
  applyBookingRoomStatus(booking);
  saveData(); closeModal(); renderAll(); toast(existing ? '✅ Booking updated.' : '✅ Booking created and invoice generated.');
}
function applyBookingRoomStatus(booking) {
  const room = getRoom(booking.roomId); if (!room) return;
  const otherActive = db.bookings.some((item) => item.id !== booking.id && item.roomId === room.id && ['Confirmed', 'CheckedIn'].includes(item.status));
  if (booking.status === 'CheckedIn') { room.status = 'Occupied'; room.guestId = booking.guestId; room.checkedIn = booking.checkIn; }
  else if (booking.status === 'Confirmed' && !otherActive) { room.status = 'Reserved'; room.guestId = null; }
  else if (booking.status === 'CheckedOut' || booking.status === 'Cancelled') {
    if (!otherActive) { room.status = booking.status === 'CheckedOut' ? 'Cleaning' : 'Available'; room.guestId = null; room.checkedIn = null; }
  }
}
function viewBooking(bookingId) {
  const booking = getBooking(bookingId); if (!booking) return;
  const guest = getGuest(booking.guestId); const room = getRoom(booking.roomId);
  openModal(booking.code, `<div class="meta-list"><p><b>Guest:</b> ${esc(guest?.name || '—')} (${esc(guest?.phone || '')})</p><p><b>Room:</b> ${esc(room?.number || '—')} • ${esc(getCategory(room?.categoryId)?.name || '')}</p><p><b>Stay:</b> ${esc(formatDate(booking.checkIn))} to ${esc(formatDate(booking.checkOut))} (${nightsBetween(booking.checkIn, booking.checkOut)} nights)</p><p><b>Adults:</b> ${esc(booking.adults)}</p><p><b>Rate:</b> ${money(booking.rate)} / night</p><p><b>Advance:</b> ${money(booking.advance)}</p><p><b>Total incl. tax:</b> ${money(bookingTotal(booking))}</p><p><b>Status:</b> ${statusPill(booking.status)}</p><p><b>Notes:</b> ${esc(booking.notes || '—')}</p></div>`, `<button class="btn btn-outline" onclick="closeModal()">Close</button>${booking.status === 'Confirmed' ? `<button class="btn btn-primary" onclick="checkInBooking('${booking.id}')">Check In</button>` : ''}${booking.status === 'CheckedIn' ? `<button class="btn btn-primary" onclick="checkoutBooking('${booking.id}')">Check Out</button>` : ''}`);
}
function checkInBooking(bookingId) {
  const booking = getBooking(bookingId); if (!booking) return;
  booking.status = 'CheckedIn'; applyBookingRoomStatus(booking); syncBookingInvoice(booking); saveData(); closeModal(); renderAll(); toast(`✅ ${getGuest(booking.guestId)?.name || 'Guest'} checked in to Room ${getRoom(booking.roomId)?.number || ''}.`);
}
function checkoutBooking(bookingId) {
  const booking = getBooking(bookingId); if (!booking) return;
  const invoice = db.invoices.find((item) => item.bookingId === booking.id && item.type === 'Room');
  openModal('Confirm Check-out', `<p class="muted">Check out <b>${esc(getGuest(booking.guestId)?.name || 'guest')}</b> from Room <b>${esc(getRoom(booking.roomId)?.number || '')}</b>?</p><div class="alert-row amber" style="margin-top:16px"><div class="ic">🧾</div><div><b>Room bill: ${money(invoice?.total || bookingTotal(booking))}</b><p>Paid: ${money(invoice?.paid || 0)} • Balance: ${money(Math.max(0, (invoice?.total || bookingTotal(booking)) - (invoice?.paid || 0)))}</p></div></div><p class="hint">The room will move to Cleaning. You can collect the balance from Billing.</p>`, `<button class="btn btn-outline" onclick="closeModal()">Cancel</button><button class="btn btn-primary" onclick="confirmCheckoutBooking('${booking.id}')">Confirm Check-out</button>`);
}
function confirmCheckoutBooking(bookingId) {
  const booking = getBooking(bookingId); if (!booking) return;
  booking.status = 'CheckedOut'; applyBookingRoomStatus(booking); syncBookingInvoice(booking); saveData(); closeModal(); renderAll(); toast('✅ Guest checked out. Room moved to Cleaning.');
}
function cancelBooking(bookingId) {
  const booking = getBooking(bookingId); if (!booking || !confirm('Cancel this booking?')) return;
  booking.status = 'Cancelled'; applyBookingRoomStatus(booking); syncBookingInvoice(booking); saveData(); renderAll(); toast('Booking cancelled.');
}

/* Café POS and kitchen orders */
function renderPOS() {
  $('menuFilters').innerHTML = [{ id: 'all', name: 'All Items', emoji: '🍽️' }, ...db.menuCategories].map((category) => `<button class="chip ${menuCategoryFilter === category.id ? 'active' : ''}" onclick="filterMenuCategory('${category.id}', this)">${category.emoji} ${esc(category.name)}</button>`).join('');
  const search = ($('menuSearch')?.value || '').trim().toLowerCase();
  const items = db.menuItems.filter((item) => (menuCategoryFilter === 'all' || item.categoryId === menuCategoryFilter) && (!search || item.name.toLowerCase().includes(search)));
  $('menuGrid').innerHTML = items.length ? items.map((item) => `<button class="menu-item" onclick="addToCart('${item.id}')" ${item.available === false ? 'disabled style="opacity:.5"' : ''}><span class="veg ${item.veg ? '' : 'nonveg'}"></span><div class="emoji">${item.emoji || '🍽️'}</div><h4>${esc(item.name)}</h4><p>${esc(getMenuCategory(item.categoryId)?.name || 'Café')}</p><span class="price">${money(item.price)}</span><span style="font-size:11px;color:var(--muted)">+ Add to order</span></button>`).join('') : emptyState('☕', 'No menu items found', 'Try another category or add a menu item in Settings.');
  renderCart();
}
function filterMenuCategory(categoryId, button) {
  menuCategoryFilter = categoryId;
  $$('#menuFilters .chip').forEach((chip) => chip.classList.toggle('active', chip === button));
  renderPOS();
}
function addToCart(menuId) {
  const item = getMenuItem(menuId); if (!item || item.available === false) return toast('This item is not available.');
  const existing = cart.find((line) => line.menuId === menuId);
  if (existing) existing.qty += 1; else cart.push({ menuId, qty: 1 });
  renderCart();
}
function changeCartQty(menuId, delta) {
  const line = cart.find((item) => item.menuId === menuId); if (!line) return;
  line.qty += delta; if (line.qty <= 0) cart = cart.filter((item) => item.menuId !== menuId);
  renderCart();
}
function cartTotals() {
  const subtotal = cart.reduce((sum, line) => sum + (getMenuItem(line.menuId)?.price || 0) * line.qty, 0);
  const tax = Math.round(subtotal * numberValue(db.settings.tax) / 100);
  return { subtotal, tax, total: subtotal + tax };
}
function renderCart() {
  const lines = cart.map((line) => ({ ...line, item: getMenuItem(line.menuId) })).filter((line) => line.item);
  $('cartItems').innerHTML = lines.length ? lines.map((line) => `<div class="cart-row"><div class="info"><b>${line.item.emoji || ''} ${esc(line.item.name)}</b><span>${money(line.item.price)} each</span></div><div class="qty"><button onclick="changeCartQty('${line.menuId}',-1)">−</button><b>${line.qty}</b><button onclick="changeCartQty('${line.menuId}',1)">+</button></div><b>${money(line.item.price * line.qty)}</b></div>`).join('') : emptyState('🧾', 'Cart is empty', 'Tap a menu item to add it.');
  const totals = cartTotals();
  $('cartSummary').innerHTML = `<div><span>Subtotal</span><b>${money(totals.subtotal)}</b></div><div><span>GST (${esc(db.settings.tax)}%)</span><b>${money(totals.tax)}</b></div><div class="total"><span>Total</span><b>${money(totals.total)}</b></div>`;
  $('cartTypePill').textContent = cartType;
  $$('#orderTypeSeg button').forEach((button) => button.classList.toggle('active', button.dataset.t === cartType));
}
function setOrderType(type) {
  cartType = type;
  if (type === 'Room Service') {
    const room = db.rooms.find((item) => item.status === 'Occupied');
    if (room && $('cartTable')) $('cartTable').value = room.number;
    const guest = getGuest(room?.guestId);
    if (guest && $('cartCustomer')) $('cartCustomer').value = guest.name;
  } else if (type === 'Dine-In' && $('cartTable') && !$('cartTable').value) $('cartTable').value = 'T-04';
  renderCart();
}
function clearCart() { cart = []; renderCart(); }
function nextOrderCode() {
  const highest = db.orders.reduce((max, order) => Math.max(max, numberValue(String(order.code).replace(/\D/g, ''))), 0);
  return `KOT-${String(highest + 1).padStart(3, '0')}`;
}
function placeOrder() {
  if (!cart.length) return toast('Add at least one item to the order.');
  const table = $('cartTable').value.trim(); const customer = $('cartCustomer').value.trim() || (cartType === 'Dine-In' ? `Table ${table}` : 'Walk-in Guest');
  let room = null; let guestId = null;
  if (cartType === 'Room Service') {
    room = db.rooms.find((item) => item.number === table || item.id === table);
    if (!room || room.status !== 'Occupied') return toast('Room Service needs an occupied room number.');
    guestId = room.guestId;
  }
  const shortages = [];
  cart.forEach((line) => {
    const item = getMenuItem(line.menuId); const stockItem = db.inventory.find((stock) => stock.id === item?.inventoryId);
    if (stockItem && numberValue(stockItem.stock) < numberValue(item.inventoryQty) * line.qty) shortages.push(item.name);
  });
  if (shortages.length) return toast(`Insufficient stock: ${shortages.join(', ')}`);
  const totals = cartTotals();
  const order = { id: uid('o'), code: nextOrderCode(), type: cartType, table: table || '—', customer, guestId, roomId: room?.id || null, createdAt: new Date().toISOString(), status: 'New', items: cart.map((line) => { const item = getMenuItem(line.menuId); return { menuId: item.id, name: item.name, emoji: item.emoji, qty: line.qty, rate: item.price }; }), ...totals, paid: false };
  db.orders.unshift(order);
  addRevenue('cafe', totals.total);
  cart.forEach((line) => {
    const item = getMenuItem(line.menuId); const stockItem = db.inventory.find((stock) => stock.id === item?.inventoryId);
    if (stockItem) stockItem.stock = Math.max(0, numberValue(stockItem.stock) - numberValue(item.inventoryQty) * line.qty);
  });
  if (room) {
    const booking = db.bookings.find((item) => item.roomId === room.id && item.status === 'CheckedIn');
    db.invoices.unshift({ id: uid('inv'), number: `INV-${new Date().getFullYear()}-${String(db.invoices.length + 1).padStart(4, '0')}`, bookingId: booking?.id || null, orderId: order.id, guestId, roomId: room.id, roomNumber: room.number, type: 'Room Service', date: todayISO(), dueDate: todayISO(), items: order.items.map((item) => ({ name: item.name, qty: item.qty, rate: item.rate })), subtotal: totals.subtotal, discount: 0, tax: totals.tax, total: totals.total, paid: 0, status: 'Pending', notes: `Linked to ${order.code}` });
  }
  cart = []; saveData(); renderAll(); toast(`✅ ${order.code} created${room ? ' and added to the room bill' : ''}.`); printKOT(order.id);
}
function renderOrders() {
  const columns = ['New', 'Preparing', 'Ready', 'Served'];
  $('ordersBoard').innerHTML = columns.map((status) => {
    const orders = db.orders.filter((order) => order.status === status);
    return `<div class="order-col"><h4>${status}<span class="pill ${status === 'New' ? 'red' : status === 'Preparing' ? 'orange' : status === 'Ready' ? 'blue' : 'gray'}">${orders.length}</span></h4>${orders.length ? orders.map((order) => `<div class="order-card"><div style="display:flex;justify-content:space-between;gap:6px"><h5>${esc(order.code)}</h5>${statusPill(order.status)}</div><p>${esc(order.customer)} • ${esc(order.type)} • ${esc(order.table)}</p><div class="items">${order.items.map((item) => `<div>${item.emoji || ''} ${esc(item.name)} × ${item.qty}</div>`).join('')}</div><p>${formatDateTime(order.createdAt)} • <b>${money(order.total)}</b></p><div class="foot"><button class="btn btn-ghost btn-xs" onclick="printKOT('${order.id}')">🖨 KOT</button>${status !== 'Served' ? `<button class="btn btn-primary btn-xs" onclick="updateOrderStatus('${order.id}')">${status === 'New' ? 'Start Preparing' : status === 'Preparing' ? 'Mark Ready' : 'Mark Served'} →</button>` : ''}</div></div>`).join('') : emptyState('🍽️', 'No orders', 'Orders will appear here.')}</div>`;
  }).join('');
}
function updateOrderStatus(orderId) {
  const order = db.orders.find((item) => item.id === orderId); if (!order) return;
  order.status = order.status === 'New' ? 'Preparing' : order.status === 'Preparing' ? 'Ready' : 'Served';
  saveData(); renderAll(); toast(`✅ ${order.code} marked ${order.status}.`);
}
function kotHtml(order) {
  return `<div style="font-family:Arial,sans-serif;color:#111;max-width:700px;margin:auto"><h1 style="margin:0">${esc(db.settings.hotelName)}</h1><p>${esc(db.settings.address)} • ${esc(db.settings.phone)}</p><hr><h2>Kitchen Order Ticket — ${esc(order.code)}</h2><p><b>Type:</b> ${esc(order.type)} &nbsp; <b>Table/Room:</b> ${esc(order.table)}<br><b>Customer:</b> ${esc(order.customer)}<br><b>Created:</b> ${esc(formatDateTime(order.createdAt))}</p><table style="width:100%;border-collapse:collapse"><thead><tr><th align="left">Item</th><th align="center">Qty</th><th align="right">Rate</th><th align="right">Amount</th></tr></thead><tbody>${order.items.map((item) => `<tr><td>${esc(item.name)}</td><td align="center">${item.qty}</td><td align="right">${money(item.rate)}</td><td align="right">${money(item.qty * item.rate)}</td></tr>`).join('')}</tbody></table><hr><p style="text-align:right"><b>Subtotal: ${money(order.subtotal)}<br>GST: ${money(order.tax)}<br>Total: ${money(order.total)}</b></p><p>Please prepare in order. Thank you!</p></div>`;
}
function printKOT(orderId) {
  const order = db.orders.find((item) => item.id === orderId); if (order) printDocument(kotHtml(order));
}

/* Guests */
function renderGuests() {
  const search = ($('guestSearch')?.value || '').trim().toLowerCase();
  const guests = db.guests.filter((guest) => !search || `${guest.name} ${guest.phone} ${guest.email}`.toLowerCase().includes(search));
  $('guestsGrid').innerHTML = guests.length ? guests.map((guest) => {
    const bookings = db.bookings.filter((booking) => booking.guestId === guest.id);
    const spent = db.invoices.filter((invoice) => invoice.guestId === guest.id).reduce((sum, invoice) => sum + numberValue(invoice.paid), 0);
    return `<article class="guest-card"><div class="head"><div class="avatar">${esc(initials(guest.name))}</div><div><h3>${esc(guest.name)}</h3><p class="muted">${esc(guest.nationality || 'Indian')} • ${guest.loyaltyPoints || 0} loyalty pts</p></div></div><div class="meta-list"><p>📞 <b>${esc(guest.phone)}</b></p><p>✉️ ${esc(guest.email || '—')}</p><p>🪪 ${esc(guest.idType || 'ID')}: ${esc(guest.idNumber || '—')}</p><p>📍 ${esc(guest.address || '—')}</p><p>🛏️ ${bookings.length} bookings • 💰 ${money(spent)} paid</p></div><div class="btn-row"><button class="btn btn-primary btn-sm" onclick="openBookingModal('', '', '${guest.id}')">New Booking</button><button class="btn btn-outline btn-sm" onclick="openGuestModal('${guest.id}')">Edit</button><button class="btn btn-outline btn-sm" onclick="deleteGuest('${guest.id}')">Delete</button></div></article>`;
  }).join('') : emptyState('👥', 'No guests found', 'Add a guest or change your search.');
}
function openGuestModal(guestId = '') {
  const guest = guestId ? getGuest(guestId) : null;
  openModal(guest ? 'Edit Guest' : 'Add Guest', `<form class="form-grid" onsubmit="event.preventDefault();saveGuestForm('${guestId}')"><div><label>Full Name *</label><input id="guestName" required value="${esc(guest?.name || '')}"></div><div><label>Phone *</label><input id="guestPhone" required value="${esc(guest?.phone || '')}"></div><div><label>Email</label><input id="guestEmail" type="email" value="${esc(guest?.email || '')}"></div><div><label>Nationality</label><input id="guestNationality" value="${esc(guest?.nationality || 'Indian')}"></div><div><label>ID Type</label><select id="guestIdType">${['Aadhaar', 'Passport', 'Driving Licence', 'Other'].map((type) => `<option ${guest?.idType === type ? 'selected' : ''}>${type}</option>`).join('')}</select></div><div><label>ID Number</label><input id="guestIdNumber" value="${esc(guest?.idNumber || '')}"></div><div class="full"><label>Address</label><textarea id="guestAddress" rows="2">${esc(guest?.address || '')}</textarea></div><div><label>Loyalty Points</label><input id="guestPoints" type="number" min="0" value="${esc(guest?.loyaltyPoints || 0)}"></div><div><label>Notes</label><input id="guestNotes" value="${esc(guest?.notes || '')}"></div></form>`, `<button class="btn btn-outline" onclick="closeModal()">Cancel</button><button class="btn btn-primary" onclick="saveGuestForm('${guestId}')">Save Guest</button>`);
}
function saveGuestForm(guestId = '') {
  const name = $('guestName').value.trim(); const phone = $('guestPhone').value.trim();
  if (!name || !phone) return toast('Guest name and phone are required.');
  const values = { name, phone, email: $('guestEmail').value.trim(), nationality: $('guestNationality').value.trim(), idType: $('guestIdType').value, idNumber: $('guestIdNumber').value.trim(), address: $('guestAddress').value.trim(), loyaltyPoints: Math.max(0, numberValue($('guestPoints').value)), notes: $('guestNotes').value.trim() };
  if (guestId) Object.assign(getGuest(guestId), values);
  else db.guests.push({ id: uid('g'), ...values, createdAt: new Date().toISOString() });
  saveData(); closeModal(); renderAll(); toast(guestId ? '✅ Guest updated.' : '✅ Guest added.');
}
function deleteGuest(guestId) {
  if (db.bookings.some((booking) => booking.guestId === guestId)) return toast('This guest has bookings. Keep the profile for billing history.');
  if (!confirm('Delete this guest?')) return;
  db.guests = db.guests.filter((guest) => guest.id !== guestId); saveData(); renderAll(); toast('Guest deleted.');
}

/* Inventory */
function renderInventory() {
  const search = ($('invSearch')?.value || '').trim().toLowerCase();
  const items = db.inventory.filter((item) => !search || `${item.name} ${item.category} ${item.supplier}`.toLowerCase().includes(search));
  const low = db.inventory.filter((item) => numberValue(item.stock) <= numberValue(item.minStock));
  $('invAlerts').innerHTML = low.length ? `<div class="alert-row red" style="margin-bottom:16px"><div class="ic">⚠️</div><div><b>${low.length} item${low.length === 1 ? '' : 's'} need restocking</b><p>${low.map((item) => esc(item.name)).join(', ')}</p></div></div>` : '';
  $('inventoryTable').innerHTML = `<thead><tr><th>Item</th><th>Category</th><th>Stock</th><th>Min. Stock</th><th>Supplier</th><th>Unit Cost</th><th>Stock Value</th><th>Actions</th></tr></thead><tbody>${items.length ? items.map((item) => { const isLow = numberValue(item.stock) <= numberValue(item.minStock); return `<tr><td><b>${esc(item.name)}</b></td><td>${esc(item.category)}</td><td><b style="color:${isLow ? 'var(--red)' : 'var(--green)'}">${esc(item.stock)} ${esc(item.unit)}</b></td><td>${esc(item.minStock)} ${esc(item.unit)}</td><td>${esc(item.supplier || '—')}</td><td>${money(item.cost)}</td><td>${money(numberValue(item.stock) * numberValue(item.cost))}</td><td><button class="btn btn-ghost btn-xs" onclick="adjustStock('${item.id}',-1)">−</button> <button class="btn btn-ghost btn-xs" onclick="adjustStock('${item.id}',1)">+</button> <button class="btn btn-ghost btn-xs" onclick="openInventoryModal('${item.id}')">Edit</button></td></tr>`; }).join('') : '<tr><td colspan="8">' + emptyState('📦', 'No inventory items found', 'Add an item or change your search.') + '</td></tr>'}</tbody>`;
}
function adjustStock(itemId, delta) {
  const item = db.inventory.find((stock) => stock.id === itemId); if (!item) return;
  item.stock = Math.max(0, numberValue(item.stock) + delta); saveData(); renderAll(); toast(`${item.name}: ${item.stock} ${item.unit}`);
}
function openInventoryModal(itemId = '') {
  const item = itemId ? db.inventory.find((stock) => stock.id === itemId) : null;
  openModal(item ? 'Edit Inventory Item' : 'Add Inventory Item', `<form class="form-grid" onsubmit="event.preventDefault();saveInventoryForm('${itemId}')"><div class="full"><label>Item Name *</label><input id="invName" required value="${esc(item?.name || '')}"></div><div><label>Category</label><input id="invCategory" value="${esc(item?.category || 'Dry Goods')}"></div><div><label>Supplier</label><input id="invSupplier" value="${esc(item?.supplier || '')}"></div><div><label>Current Stock</label><input id="invStock" type="number" step="any" min="0" value="${esc(item?.stock ?? 0)}"></div><div><label>Minimum Stock</label><input id="invMin" type="number" step="any" min="0" value="${esc(item?.minStock ?? 1)}"></div><div><label>Unit</label><input id="invUnit" value="${esc(item?.unit || 'pieces')}"></div><div><label>Unit Cost (₹)</label><input id="invCost" type="number" step="any" min="0" value="${esc(item?.cost ?? 0)}"></div></form>`, `<button class="btn btn-outline" onclick="closeModal()">Cancel</button><button class="btn btn-primary" onclick="saveInventoryForm('${itemId}')">Save Item</button>`);
}
function saveInventoryForm(itemId = '') {
  const name = $('invName').value.trim(); if (!name) return toast('Item name is required.');
  const values = { name, category: $('invCategory').value.trim(), supplier: $('invSupplier').value.trim(), stock: Math.max(0, numberValue($('invStock').value)), minStock: Math.max(0, numberValue($('invMin').value)), unit: $('invUnit').value.trim(), cost: Math.max(0, numberValue($('invCost').value)) };
  if (itemId) Object.assign(db.inventory.find((item) => item.id === itemId), values);
  else db.inventory.push({ id: uid('in'), ...values });
  saveData(); closeModal(); renderAll(); toast('✅ Inventory item saved.');
}

/* Staff */
function renderStaff() {
  $('staffGrid').innerHTML = db.staff.length ? db.staff.map((member) => `<article class="staff-card"><div class="head"><div class="avatar">${esc(initials(member.name))}</div><div><h3>${esc(member.name)}</h3><p class="muted">${esc(member.role)} • ${esc(member.department)}</p></div>${statusPill(member.status === 'Active' ? 'Available' : 'Maintenance')}</div><div class="meta-list"><p>📞 ${esc(member.phone)} • ✉️ ${esc(member.email)}</p><p>🕒 ${esc(member.shift)} shift • Joined ${esc(formatDate(member.joiningDate))}</p><p>💰 Monthly salary: <b>${money(member.salary)}</b></p><p>✅ Today: ${member.attendance ? esc(formatDate(member.attendance)) : '<span style="color:var(--red)">Not marked</span>'}</p></div><div class="btn-row"><button class="btn btn-outline btn-sm" onclick="markAttendance('${member.id}')">Mark Present</button><button class="btn btn-outline btn-sm" onclick="openStaffModal('${member.id}')">Edit</button></div></article>`).join('') : emptyState('👨‍🍳', 'No staff yet', 'Add your first team member.');
}
function openStaffModal(staffId = '') {
  const member = staffId ? db.staff.find((item) => item.id === staffId) : null;
  openModal(member ? 'Edit Staff Member' : 'Add Staff Member', `<form class="form-grid" onsubmit="event.preventDefault();saveStaffForm('${staffId}')"><div><label>Full Name *</label><input id="staffName" required value="${esc(member?.name || '')}"></div><div><label>Role *</label><input id="staffRole" required value="${esc(member?.role || '')}"></div><div><label>Department</label><input id="staffDepartment" value="${esc(member?.department || 'Café')}"></div><div><label>Phone</label><input id="staffPhone" value="${esc(member?.phone || '')}"></div><div><label>Email</label><input id="staffEmail" type="email" value="${esc(member?.email || '')}"></div><div><label>Monthly Salary (₹)</label><input id="staffSalary" type="number" min="0" value="${esc(member?.salary || 0)}"></div><div><label>Shift</label><select id="staffShift">${['Morning', 'Evening', 'Night', 'Rotational'].map((shift) => `<option ${member?.shift === shift ? 'selected' : ''}>${shift}</option>`).join('')}</select></div><div><label>Joining Date</label><input id="staffJoining" type="date" value="${esc(member?.joiningDate || todayISO())}"></div><div><label>Status</label><select id="staffStatus">${['Active', 'On Leave', 'Inactive'].map((status) => `<option ${member?.status === status ? 'selected' : ''}>${status}</option>`).join('')}</select></div></form>`, `<button class="btn btn-outline" onclick="closeModal()">Cancel</button><button class="btn btn-primary" onclick="saveStaffForm('${staffId}')">Save Staff</button>`);
}
function saveStaffForm(staffId = '') {
  const name = $('staffName').value.trim(); const role = $('staffRole').value.trim(); if (!name || !role) return toast('Name and role are required.');
  const values = { name, role, department: $('staffDepartment').value.trim(), phone: $('staffPhone').value.trim(), email: $('staffEmail').value.trim(), salary: Math.max(0, numberValue($('staffSalary').value)), shift: $('staffShift').value, joiningDate: $('staffJoining').value, status: $('staffStatus').value };
  if (staffId) Object.assign(db.staff.find((item) => item.id === staffId), values);
  else db.staff.push({ id: uid('st'), ...values, attendance: '' });
  saveData(); closeModal(); renderAll(); toast('✅ Staff member saved.');
}
function markAttendance(staffId) {
  const member = db.staff.find((item) => item.id === staffId); if (!member) return;
  member.attendance = todayISO(); saveData(); renderAll(); toast(`✅ ${member.name} marked present today.`);
}

/* Billing and invoices */
function invoiceBalance(invoice) { return Math.max(0, numberValue(invoice.total) - numberValue(invoice.paid)); }
function renderBilling() {
  const invoiced = db.invoices.reduce((sum, invoice) => sum + numberValue(invoice.total), 0);
  const collected = db.invoices.reduce((sum, invoice) => sum + numberValue(invoice.paid), 0);
  const outstanding = db.invoices.reduce((sum, invoice) => sum + invoiceBalance(invoice), 0);
  const kpis = [
    { icon: '🧾', color: 'blue', label: 'Total Invoiced', value: money(invoiced), sub: `${db.invoices.length} invoices` },
    { icon: '✅', color: 'green', label: 'Collected', value: money(collected), sub: '<span class="up">Payments received</span>' },
    { icon: '⏳', color: 'orange', label: 'Outstanding', value: money(outstanding), sub: '<span class="down">Follow up due</span> balances' },
    { icon: '🛎️', color: 'purple', label: 'Room Service Bills', value: db.invoices.filter((invoice) => invoice.type === 'Room Service').length, sub: 'Linked to active rooms' }
  ];
  $('billingKpis').innerHTML = kpis.map((kpi) => `<div class="kpi"><div class="kpi-icon ${kpi.color}">${kpi.icon}</div><div class="kpi-label">${kpi.label}</div><div class="kpi-value" style="font-size:22px;margin-top:8px">${kpi.value}</div><div class="kpi-sub">${kpi.sub}</div></div>`).join('');
  const invoices = [...db.invoices].sort((a, b) => String(b.date).localeCompare(String(a.date)));
  $('billingTable').innerHTML = `<thead><tr><th>Invoice</th><th>Guest / Room</th><th>Type</th><th>Date</th><th>Total</th><th>Paid</th><th>Balance</th><th>Status</th><th>Actions</th></tr></thead><tbody>${invoices.length ? invoices.map((invoice) => { const guest = getGuest(invoice.guestId); return `<tr><td><b>${esc(invoice.number)}</b></td><td><b>${esc(guest?.name || 'Walk-in')}</b><br><span class="muted">Room ${esc(invoice.roomNumber || '—')}</span></td><td>${esc(invoice.type)}</td><td>${esc(formatDate(invoice.date))}</td><td><b>${money(invoice.total)}</b></td><td>${money(invoice.paid)}</td><td><b style="color:${invoiceBalance(invoice) ? 'var(--red)' : 'var(--green)'}">${money(invoiceBalance(invoice))}</b></td><td>${statusPill(invoice.status)}</td><td><button class="btn btn-ghost btn-xs" onclick="viewInvoice('${invoice.id}')">View</button>${invoiceBalance(invoice) > 0 && invoice.status !== 'Cancelled' ? `<button class="btn btn-ghost btn-xs" onclick="recordPayment('${invoice.id}')">Pay</button>` : ''}</td></tr>`; }).join('') : '<tr><td colspan="9">' + emptyState('🧾', 'No invoices yet', 'Generate an invoice from a booking or manually.') + '</td></tr>'}</tbody>`;
}
function prefillInvoiceBooking() {
  const booking = getBooking($('invoiceBooking').value); if (!booking) return;
  $('invoiceGuest').value = booking.guestId; $('invoiceDescription').value = `Room ${getRoom(booking.roomId)?.number || ''} rental`; $('invoiceQty').value = nightsBetween(booking.checkIn, booking.checkOut); $('invoiceRate').value = booking.rate; $('invoicePaid').value = booking.advance || 0;
}
function generateInvoice() {
  const bookingOptions = db.bookings.filter((booking) => booking.status !== 'Cancelled').map((booking) => `<option value="${esc(booking.id)}">${esc(booking.code)} • ${esc(getGuest(booking.guestId)?.name || '')} • Room ${esc(getRoom(booking.roomId)?.number || '')}</option>`).join('');
  const guestOptions = db.guests.map((guest) => `<option value="${esc(guest.id)}">${esc(guest.name)}</option>`).join('');
  openModal('Generate Invoice', `<form class="form-grid" onsubmit="event.preventDefault();saveInvoiceForm()"><div class="full"><label>Link to Booking (optional)</label><select id="invoiceBooking" onchange="prefillInvoiceBooking()"><option value="">Custom invoice / no booking</option>${bookingOptions}</select></div><div class="full"><label>Guest *</label><select id="invoiceGuest">${guestOptions || '<option value="">Add a guest first</option>'}</select></div><div class="full"><label>Description *</label><input id="invoiceDescription" value="Room rental" required></div><div><label>Quantity</label><input id="invoiceQty" type="number" min="1" step="any" value="1"></div><div><label>Rate (₹)</label><input id="invoiceRate" type="number" min="0" step="any" value="0"></div><div><label>Discount (₹)</label><input id="invoiceDiscount" type="number" min="0" value="0"></div><div><label>Amount Already Paid (₹)</label><input id="invoicePaid" type="number" min="0" value="0"></div></form>`, `<button class="btn btn-outline" onclick="closeModal()">Cancel</button><button class="btn btn-primary" onclick="saveInvoiceForm()">Create Invoice</button>`);
}
function saveInvoiceForm() {
  const booking = getBooking($('invoiceBooking').value); const guestId = $('invoiceGuest').value;
  if (!guestId) return toast('Select a guest for this invoice.');
  const description = $('invoiceDescription').value.trim(); const qty = Math.max(0.01, numberValue($('invoiceQty').value, 1)); const rate = Math.max(0, numberValue($('invoiceRate').value)); const discount = Math.max(0, numberValue($('invoiceDiscount').value));
  if (booking && db.invoices.some((invoice) => invoice.bookingId === booking.id && invoice.type === 'Room')) return toast('A room invoice already exists for this booking. Use its View/Pay actions.');
  const subtotal = Math.max(0, qty * rate); const taxable = Math.max(0, subtotal - discount); const tax = Math.round(taxable * numberValue(db.settings.tax) / 100); const total = taxable + tax; const paid = Math.min(total, Math.max(0, numberValue($('invoicePaid').value)));
  const room = booking ? getRoom(booking.roomId) : null;
  db.invoices.unshift({ id: uid('inv'), number: `INV-${new Date().getFullYear()}-${String(db.invoices.length + 1).padStart(4, '0')}`, bookingId: booking?.id || null, guestId, roomId: room?.id || null, roomNumber: room?.number || '', type: booking ? 'Room' : 'Custom', date: todayISO(), dueDate: offsetISO(7), items: [{ name: description, qty, rate }], subtotal, discount, tax, total, paid, status: paid >= total ? 'Paid' : paid > 0 ? 'Partial' : 'Pending', notes: '' });
  addRevenue(booking ? 'room' : 'cafe', total);
  saveData(); closeModal(); renderAll(); toast('✅ Invoice generated.');
}
function recordPayment(invoiceId) {
  const invoice = getInvoice(invoiceId); if (!invoice) return;
  openModal(`Record Payment • ${invoice.number}`, `<div class="meta-list" style="margin-bottom:16px"><p>Total: <b>${money(invoice.total)}</b></p><p>Already paid: <b>${money(invoice.paid)}</b></p><p>Balance: <b>${money(invoiceBalance(invoice))}</b></p></div><label style="font-size:12px;font-weight:700">Payment Amount (₹)</label><input id="paymentAmount" type="number" min="0.01" step="any" max="${invoiceBalance(invoice)}" value="${invoiceBalance(invoice)}" style="width:100%;padding:10px;border:1px solid var(--line);border-radius:10px">`, `<button class="btn btn-outline" onclick="closeModal()">Cancel</button><button class="btn btn-primary" onclick="savePayment('${invoice.id}')">Save Payment</button>`);
}
function savePayment(invoiceId) {
  const invoice = getInvoice(invoiceId); if (!invoice) return;
  const amount = numberValue($('paymentAmount').value); if (amount <= 0) return toast('Enter a payment amount greater than zero.');
  invoice.paid = Math.min(numberValue(invoice.total), numberValue(invoice.paid) + amount); invoice.status = invoice.paid >= numberValue(invoice.total) ? 'Paid' : 'Partial'; saveData(); closeModal(); renderAll(); toast(`✅ ${money(amount)} payment recorded.`);
}
function invoiceHtml(invoice) {
  const guest = getGuest(invoice.guestId);
  return `<div style="font-family:Arial,sans-serif;color:#111;max-width:760px;margin:auto"><div style="display:flex;justify-content:space-between;gap:20px"><div><h1 style="margin:0">${esc(db.settings.hotelName)}</h1><p>${esc(db.settings.address)}<br>${esc(db.settings.phone)} • GSTIN: ${esc(db.settings.gstin)}</p></div><div style="text-align:right"><h2>TAX INVOICE</h2><p><b>${esc(invoice.number)}</b><br>${esc(formatDate(invoice.date))}</p></div></div><hr><p><b>Billed to:</b> ${esc(guest?.name || 'Walk-in Customer')}<br>${esc(guest?.address || '')}<br>${esc(guest?.phone || '')}<br><b>Room:</b> ${esc(invoice.roomNumber || '—')} &nbsp; <b>Type:</b> ${esc(invoice.type)}</p><table style="width:100%;border-collapse:collapse"><thead><tr><th align="left">Description</th><th align="center">Qty</th><th align="right">Rate</th><th align="right">Amount</th></tr></thead><tbody>${invoice.items.map((item) => `<tr><td>${esc(item.name)}</td><td align="center">${esc(item.qty)}</td><td align="right">${money(item.rate)}</td><td align="right">${money(numberValue(item.qty) * numberValue(item.rate))}</td></tr>`).join('')}</tbody></table><hr><div style="text-align:right"><p>Subtotal: ${money(invoice.subtotal)}<br>Discount: −${money(invoice.discount)}<br>GST (${esc(db.settings.tax)}%): ${money(invoice.tax)}<br><b style="font-size:20px">Total: ${money(invoice.total)}</b><br>Paid: ${money(invoice.paid)}<br><b>Balance: ${money(invoiceBalance(invoice))}</b></p></div><p style="margin-top:30px">Status: <b>${esc(invoice.status)}</b> • Thank you for choosing Café Aroma!</p></div>`;
}
function viewInvoice(invoiceId) {
  const invoice = getInvoice(invoiceId); if (!invoice) return;
  openModal(`Invoice ${invoice.number}`, invoiceHtml(invoice), `<button class="btn btn-outline" onclick="closeModal()">Close</button><button class="btn btn-primary" onclick="printInvoice('${invoice.id}')">🖨 Print Invoice</button>`);
}
function printInvoice(invoiceId) { const invoice = getInvoice(invoiceId); if (invoice) printDocument(invoiceHtml(invoice)); }

/* Reports */
function renderReports() {
  const invoiced = db.invoices.reduce((sum, invoice) => sum + numberValue(invoice.total), 0);
  const collected = db.invoices.reduce((sum, invoice) => sum + numberValue(invoice.paid), 0);
  const roomRevenue = db.invoices.filter((invoice) => invoice.type === 'Room').reduce((sum, invoice) => sum + numberValue(invoice.total), 0);
  const cafeRevenue = db.orders.reduce((sum, order) => sum + numberValue(order.total), 0);
  const inventoryValue = db.inventory.reduce((sum, item) => sum + numberValue(item.stock) * numberValue(item.cost), 0);
  const payroll = db.staff.filter((member) => member.status === 'Active').reduce((sum, member) => sum + numberValue(member.salary), 0);
  const cards = [
    ['💰', 'Total Invoiced', money(invoiced)], ['✅', 'Collected', money(collected)], ['🛏️', 'Room Revenue', money(roomRevenue)], ['🧾', 'Café Order Value', money(cafeRevenue)], ['📦', 'Inventory Value', money(inventoryValue)], ['👨‍🍳', 'Monthly Payroll', money(payroll)]
  ];
  const categoryRows = db.roomCategories.map((category) => {
    const rooms = db.rooms.filter((room) => room.categoryId === category.id);
    const revenue = db.invoices.filter((invoice) => invoice.type === 'Room' && rooms.some((room) => room.id === invoice.roomId)).reduce((sum, invoice) => sum + numberValue(invoice.total), 0);
    return `<tr><td>${category.emoji} <b>${esc(category.name)}</b></td><td>${rooms.length}</td><td>${rooms.filter((room) => room.status === 'Occupied').length}</td><td>${money(category.price)}</td><td><b>${money(revenue)}</b></td></tr>`;
  }).join('');
  const topSales = {};
  db.orders.forEach((order) => order.items.forEach((item) => { topSales[item.name] = (topSales[item.name] || 0) + item.qty; }));
  const topRows = Object.entries(topSales).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([name, qty], index) => `<tr><td>${index + 1}</td><td><b>${esc(name)}</b></td><td>${qty}</td></tr>`).join('') || '<tr><td colspan="3">No café sales recorded yet.</td></tr>';
  $('reportsContent').innerHTML = `<div class="kpi-grid small" style="grid-template-columns:repeat(3,1fr)">${cards.map(([icon, label, value]) => `<div class="kpi"><div class="kpi-icon orange">${icon}</div><div class="kpi-label">${label}</div><div class="kpi-value" style="font-size:22px;margin-top:8px">${value}</div></div>`).join('')}</div><div class="grid-2"><div class="card"><div class="card-head"><h3>Revenue by Room Category</h3></div><table class="table"><thead><tr><th>Category</th><th>Rooms</th><th>Occupied</th><th>Base Rate</th><th>Invoice Value</th></tr></thead><tbody>${categoryRows}</tbody></table></div><div class="card"><div class="card-head"><h3>Top Café Items</h3></div><table class="table"><thead><tr><th>#</th><th>Item</th><th>Qty Sold</th></tr></thead><tbody>${topRows}</tbody></table></div></div><div class="card"><div class="card-head"><h3>30-Day Revenue Trend</h3><span class="pill green">Rooms + Café</span></div><div id="reportChart" class="chart-bars"></div></div>`;
  const history = db.revenueHistory.slice(-30); const max = Math.max(1, ...history.map((entry) => numberValue(entry.room) + numberValue(entry.cafe)));
  const chart = $('reportChart');
  if (chart) chart.innerHTML = history.map((entry) => { const total = numberValue(entry.room) + numberValue(entry.cafe); return `<div class="bar-col" title="${esc(formatDate(entry.date))}: ${money(total)}"><div class="bar-stack" style="height:${Math.max(8, total / max * 155)}px"><div class="b1" style="height:${total ? numberValue(entry.room) / total * 100 : 0}%"></div><div class="b2" style="height:${total ? numberValue(entry.cafe) / total * 100 : 0}%"></div></div><div class="bar-label">${esc(new Date(`${entry.date}T00:00:00`).getDate())}</div></div>`; }).join('');
}

/* Settings, menu management and data tools */
function renderSettings() {
  $('settingsCategories').innerHTML = db.roomCategories.map((category) => `<div class="list-row"><div><b>${category.emoji} ${esc(category.name)}</b><p>${money(category.price)} / night • ${db.rooms.filter((room) => room.categoryId === category.id).length} rooms</p></div><button class="btn btn-outline btn-sm" onclick="openCategoryModal('${category.id}')">Edit</button></div>`).join('');
  $('settingsMenuCats').innerHTML = db.menuCategories.map((category) => `<div class="list-row"><div><b>${category.emoji} ${esc(category.name)}</b><p>${db.menuItems.filter((item) => item.categoryId === category.id).length} menu items</p></div><button class="btn btn-outline btn-sm" onclick="openMenuCatModal('${category.id}')">Edit</button></div>`).join('');
  if ($('menuItemsSettings')) $('menuItemsSettings').innerHTML = db.menuItems.map((item) => `<div class="list-row"><div><b>${item.emoji || ''} ${esc(item.name)}</b><p>${esc(getMenuCategory(item.categoryId)?.name || '')} • ${money(item.price)} • ${item.veg ? 'Veg' : 'Non-veg'}</p></div><div><button class="btn btn-outline btn-sm" onclick="openMenuItemModal('${item.id}')">Edit</button> <button class="btn btn-ghost btn-sm" onclick="deleteMenuItem('${item.id}')">Delete</button></div></div>`).join('');
  if ($('setHotelName')) $('setHotelName').value = db.settings.hotelName;
  if ($('setGstin')) $('setGstin').value = db.settings.gstin;
  if ($('setPhone')) $('setPhone').value = db.settings.phone;
  if ($('setAddress')) $('setAddress').value = db.settings.address;
  if ($('setTax')) $('setTax').value = db.settings.tax;
  if ($('setCurrency')) $('setCurrency').value = db.settings.currency;
}
function saveSettings() {
  db.settings = { ...db.settings, hotelName: $('setHotelName').value.trim() || 'Café Aroma', gstin: $('setGstin').value.trim(), phone: $('setPhone').value.trim(), address: $('setAddress').value.trim(), tax: Math.max(0, numberValue($('setTax').value)), currency: $('setCurrency').value.trim() };
  saveData(); renderAll(); toast('✅ Hotel settings saved.');
}
function openMenuCatModal(categoryId = '') {
  const category = categoryId ? getMenuCategory(categoryId) : null;
  openModal(category ? 'Edit Menu Category' : 'Add Menu Category', `<form class="form-grid" onsubmit="event.preventDefault();saveMenuCatForm('${categoryId}')"><div class="full"><label>Category Name *</label><input id="menuCatName" required value="${esc(category?.name || '')}"></div><div><label>Icon</label><input id="menuCatEmoji" value="${esc(category?.emoji || '☕')}" maxlength="4"></div></form>`, `<button class="btn btn-outline" onclick="closeModal()">Cancel</button><button class="btn btn-primary" onclick="saveMenuCatForm('${categoryId}')">Save Category</button>`);
}
function saveMenuCatForm(categoryId = '') {
  const name = $('menuCatName').value.trim(); if (!name) return toast('Category name is required.');
  const values = { name, emoji: $('menuCatEmoji').value.trim() || '☕' };
  if (categoryId) Object.assign(getMenuCategory(categoryId), values); else db.menuCategories.push({ id: uid('mc'), ...values });
  saveData(); closeModal(); renderAll(); toast('✅ Menu category saved.');
}
function openMenuItemModal(itemId = '') {
  const item = itemId ? getMenuItem(itemId) : null;
  const categories = db.menuCategories.map((category) => `<option value="${esc(category.id)}" ${item?.categoryId === category.id ? 'selected' : ''}>${esc(category.name)}</option>`).join('');
  const stockItems = db.inventory.map((stock) => `<option value="${esc(stock.id)}" ${item?.inventoryId === stock.id ? 'selected' : ''}>${esc(stock.name)} (${esc(stock.stock)} ${esc(stock.unit)})</option>`).join('');
  openModal(item ? 'Edit Menu Item' : 'Add Menu Item', `<form class="form-grid" onsubmit="event.preventDefault();saveMenuItemForm('${itemId}')"><div class="full"><label>Item Name *</label><input id="menuItemName" required value="${esc(item?.name || '')}"></div><div><label>Category</label><select id="menuItemCategory">${categories}</select></div><div><label>Icon</label><input id="menuItemEmoji" value="${esc(item?.emoji || '☕')}" maxlength="4"></div><div><label>Price (₹) *</label><input id="menuItemPrice" type="number" min="0" required value="${esc(item?.price ?? 100)}"></div><div><label>Food Type</label><select id="menuItemVeg"><option value="true" ${item?.veg !== false ? 'selected' : ''}>Vegetarian</option><option value="false" ${item?.veg === false ? 'selected' : ''}>Non-vegetarian</option></select></div><div><label>Linked Stock Item</label><select id="menuItemStock"><option value="">No stock link</option>${stockItems}</select></div><div><label>Stock Used per Unit</label><input id="menuItemStockQty" type="number" min="0" step="any" value="${esc(item?.inventoryQty || 0)}"></div><div><label>Available</label><select id="menuItemAvailable"><option value="true" ${item?.available !== false ? 'selected' : ''}>Yes</option><option value="false" ${item?.available === false ? 'selected' : ''}>No</option></select></div></form>`, `<button class="btn btn-outline" onclick="closeModal()">Cancel</button><button class="btn btn-primary" onclick="saveMenuItemForm('${itemId}')">Save Menu Item</button>`);
}
function saveMenuItemForm(itemId = '') {
  const name = $('menuItemName').value.trim(); if (!name) return toast('Item name is required.');
  const values = { name, categoryId: $('menuItemCategory').value, emoji: $('menuItemEmoji').value.trim() || '🍽️', price: Math.max(0, numberValue($('menuItemPrice').value)), veg: $('menuItemVeg').value === 'true', inventoryId: $('menuItemStock').value || null, inventoryQty: Math.max(0, numberValue($('menuItemStockQty').value)), available: $('menuItemAvailable').value === 'true', popularity: itemId ? getMenuItem(itemId)?.popularity || 50 : 50 };
  if (itemId) Object.assign(getMenuItem(itemId), values); else db.menuItems.push({ id: uid('m'), ...values });
  saveData(); closeModal(); renderAll(); toast('✅ Menu item saved.');
}
function deleteMenuItem(itemId) {
  if (!confirm('Delete this menu item? Existing orders will keep their item names.')) return;
  db.menuItems = db.menuItems.filter((item) => item.id !== itemId); cart = cart.filter((line) => line.menuId !== itemId); saveData(); renderAll(); toast('Menu item deleted.');
}
function openQuickAdd() {
  openModal('Quick Add', `<p class="muted" style="margin-bottom:16px">What would you like to add?</p><div class="btn-row">${[['openRoomModal()', '🛏️ Room'], ['openBookingModal()', '📅 Booking'], ['openGuestModal()', '👥 Guest'], ['openMenuItemModal()', '☕ Menu Item'], ['openInventoryModal()', '📦 Inventory'], ['openStaffModal()', '👨‍🍳 Staff']].map(([action, label]) => `<button class="btn btn-outline" onclick="${action}">${label}</button>`).join('')}</div>`);
}
function resetDemo() {
  if (!confirm('Reset all demo data? Your changes will be replaced with sample data.')) return;
  try { localStorage.removeItem(STORAGE_KEY); } catch (error) { console.warn(error); }
  db = createSeedData(); cart = []; saveData(); closeModal(); renderAll(); showView('dashboard'); toast('✅ Demo data reset.');
}
function downloadFile(content, filename, type) {
  const blob = new Blob([content], { type }); const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = filename; document.body.appendChild(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function exportJSON() { downloadFile(JSON.stringify(db, null, 2), `cafe-aroma-erp-${todayISO()}.json`, 'application/json'); toast('✅ JSON backup downloaded.'); }
function importJSON(event) {
  const file = event.target.files[0]; if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      const collections = ['rooms', 'guests', 'bookings', 'invoices', 'menuItems', 'inventory', 'staff', 'orders', 'roomCategories', 'menuCategories', 'revenueHistory'];
      if (!parsed || !parsed.settings || !collections.every((key) => Array.isArray(parsed[key]))) throw new Error('Invalid backup file');
      db = parsed; cart = []; saveData(); renderAll(); toast('✅ Backup imported successfully.');
    } catch (error) { toast('⚠️ Could not import this JSON backup.'); console.warn(error); }
  };
  reader.readAsText(file); event.target.value = '';
}
function csvCell(value) { return `"${String(value ?? '').replace(/"/g, '""')}"`; }
function exportCSV() {
  let rows = [];
  if (currentView === 'rooms') rows = [['Room', 'Category', 'Status', 'Guest', 'Night Rate'], ...db.rooms.map((room) => [room.number, getCategory(room.categoryId)?.name, room.status, getGuest(room.guestId)?.name || '', room.price])];
  else if (currentView === 'bookings') rows = [['Code', 'Guest', 'Room', 'Check-in', 'Check-out', 'Status', 'Rate', 'Advance'], ...db.bookings.map((booking) => [booking.code, getGuest(booking.guestId)?.name, getRoom(booking.roomId)?.number, booking.checkIn, booking.checkOut, booking.status, booking.rate, booking.advance])];
  else if (currentView === 'guests') rows = [['Name', 'Phone', 'Email', 'ID Type', 'ID Number', 'Bookings'], ...db.guests.map((guest) => [guest.name, guest.phone, guest.email, guest.idType, guest.idNumber, db.bookings.filter((booking) => booking.guestId === guest.id).length])];
  else if (currentView === 'inventory') rows = [['Item', 'Category', 'Stock', 'Unit', 'Minimum', 'Supplier', 'Cost'], ...db.inventory.map((item) => [item.name, item.category, item.stock, item.unit, item.minStock, item.supplier, item.cost])];
  else if (currentView === 'orders') rows = [['Code', 'Type', 'Table/Room', 'Customer', 'Status', 'Total'], ...db.orders.map((order) => [order.code, order.type, order.table, order.customer, order.status, order.total])];
  else if (currentView === 'billing') rows = [['Invoice', 'Guest', 'Room', 'Type', 'Total', 'Paid', 'Balance', 'Status'], ...db.invoices.map((invoice) => [invoice.number, getGuest(invoice.guestId)?.name || 'Walk-in', invoice.roomNumber, invoice.type, invoice.total, invoice.paid, invoiceBalance(invoice), invoice.status])];
  else rows = [['Date', 'Room Revenue', 'Café Revenue'], ...db.revenueHistory.map((entry) => [entry.date, entry.room, entry.cafe])];
  downloadFile(rows.map((row) => row.map(csvCell).join(',')).join('\n'), `cafe-aroma-${currentView}-${todayISO()}.csv`, 'text/csv;charset=utf-8'); toast('✅ CSV exported.');
}
function printDocument(html) {
  const area = $('printArea'); area.innerHTML = html; area.classList.remove('hidden'); document.body.classList.add('printing');
  const cleanup = () => { area.classList.add('hidden'); document.body.classList.remove('printing'); };
  window.addEventListener('afterprint', cleanup, { once: true });
  setTimeout(() => { window.print(); setTimeout(cleanup, 1000); }, 50);
}
function handleGlobalSearch() {
  const query = $('globalSearch').value.trim().toLowerCase(); if (!query) return toast('Type a room, guest or menu item to search.');
  const results = [];
  db.rooms.filter((room) => `${room.number} ${getCategory(room.categoryId)?.name || ''}`.toLowerCase().includes(query)).forEach((room) => results.push({ icon: '🛏️', title: `Room ${room.number}`, text: `${getCategory(room.categoryId)?.name} • ${room.status}`, action: `openRoomDetail('${room.id}')`, label: 'View' }));
  db.guests.filter((guest) => `${guest.name} ${guest.phone} ${guest.email}`.toLowerCase().includes(query)).forEach((guest) => results.push({ icon: '👥', title: guest.name, text: `${guest.phone} • ${guest.email}`, action: `openGuestModal('${guest.id}')`, label: 'Edit' }));
  db.menuItems.filter((item) => item.name.toLowerCase().includes(query)).forEach((item) => results.push({ icon: item.emoji || '☕', title: item.name, text: `${getMenuCategory(item.categoryId)?.name} • ${money(item.price)}`, action: `addToCart('${item.id}')`, label: 'Add' }));
  $('globalSearch').value = '';
  openModal(`Search: ${query}`, results.length ? results.slice(0, 12).map((result) => `<div class="list-row"><div><b>${result.icon} ${esc(result.title)}</b><p>${esc(result.text)}</p></div><button class="btn btn-primary btn-sm" onclick="${result.action}">${result.label}</button></div>`).join('') : emptyState('🔍', 'No results', 'Try a room number, guest name or menu item.'));
}

function init() {
  $$('.nav-item').forEach((button) => button.addEventListener('click', () => showView(button.dataset.view)));
  $('menuBtn').addEventListener('click', () => $('sidebar').classList.toggle('open'));
  $('sidebarToggle').addEventListener('click', () => $('sidebar').classList.remove('open'));
  $('orderTypeSeg').addEventListener('click', (event) => { const button = event.target.closest('button[data-t]'); if (button) setOrderType(button.dataset.t); });
  $('globalSearch').addEventListener('keydown', (event) => { if (event.key === 'Enter') handleGlobalSearch(); });
  $('modalOverlay').addEventListener('click', (event) => { if (event.target === $('modalOverlay')) closeModal(); });
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape') closeModal(); });
  renderAll(); showView('dashboard');
}

document.addEventListener('DOMContentLoaded', init);
