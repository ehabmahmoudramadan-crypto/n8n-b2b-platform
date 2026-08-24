var state = { token: null, vendor: null, user: null, productsPage: 1, ordersPage: 1, customersPage: 1 };
var mock = window.__mock;

function init() {
  state.token = localStorage.getItem('token');
  state.vendor = JSON.parse(localStorage.getItem('vendor') || '{}');
  state.user = JSON.parse(localStorage.getItem('user') || '{}');

  if (!state.token) { window.location.href = 'index.html'; return; }

  var displayName = state.user.fullName || state.vendor.companyName || 'تاجر';
  document.getElementById('sidebarName').textContent = displayName;
  document.getElementById('sidebarRole').textContent = state.user.role === 'admin' ? 'مدير المتجر' : 'مستخدم';
  var avatar = displayName[0];
  document.getElementById('sidebarAvatar').textContent = avatar;
  document.getElementById('settingsAvatar').textContent = avatar;

  // Welcome banner
  var welcomeText = document.getElementById('welcomeText');
  if (welcomeText) welcomeText.textContent = 'مرحباً، ' + displayName.split(' ')[0] + ' 👋';

  navigate('dashboard');
  loadDashboard();
  generateNotifications();
}

// ==================== NAVIGATION ====================
var currentPage = 'dashboard';
function navigate(page) {
  var sections = document.querySelectorAll('.page-section');
  for (var i = 0; i < sections.length; i++) sections[i].style.display = 'none';

  var navs = document.querySelectorAll('.nav-item');
  for (var i = 0; i < navs.length; i++) navs[i].classList.remove('active');

  var el = document.getElementById('page-' + page);
  if (el) { el.style.display = 'block'; el.style.animation = 'none'; el.offsetHeight; el.style.animation = ''; }

  var nav = document.querySelector('.nav-item[data-page="' + page + '"]');
  if (nav) nav.classList.add('active');

  var titles = { dashboard: 'لوحة الإحصائيات', products: 'إدارة المنتجات', orders: 'إدارة الطلبات', customers: 'إدارة العملاء', invoices: 'الفواتير الإلكترونية', payments: 'المدفوعات', shipping: 'الشحن والتتبع', rfq: 'عروض الأسعار', inventory: 'المخزون', reports: 'التقارير والإحصائيات', subscription: 'الباقة والاشتراك', settings: 'الإعدادات' };
  document.getElementById('pageTitle').textContent = titles[page] || page;
  document.getElementById('breadcrumbCurrent').textContent = titles[page] || page;
  closeSidebar();
  currentPage = page;

  if (page === 'products') loadProducts();
  else if (page === 'orders') loadOrders();
  else if (page === 'customers') loadCustomers();
  else if (page === 'invoices') loadInvoices();
  else if (page === 'payments') loadPayments();
  else if (page === 'shipping') loadShipments();
  else if (page === 'rfq') loadRFQs();
  else if (page === 'inventory') loadInventory();
  else if (page === 'reports') loadReports();
  else if (page === 'subscription') loadSubscription();
  else if (page === 'settings') loadSettings();
}

// ==================== SIDEBAR (MOBILE) ====================
function openSidebar() {
  document.getElementById('sidebar').classList.add('open');
  document.getElementById('sidebarOverlay').classList.add('visible');
  document.body.style.overflow = 'hidden';
}
function closeSidebar() {
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebarOverlay').classList.remove('visible');
  document.body.style.overflow = '';
}

// ==================== TOASTS ====================
function toast(msg, type) {
  type = type || 'success';
  var container = document.getElementById('toastContainer');
  var t = document.createElement('div');
  t.className = 'toast ' + type;
  t.textContent = msg;
  container.appendChild(t);
  setTimeout(function() { t.remove(); }, 3000);
}

// ==================== DASHBOARD ====================
function loadDashboard() {
  try {
    var d = mock.getDashboard(state.vendor.id);

    document.getElementById('statProducts').textContent = d.stats.totalProducts || 0;
    document.getElementById('statOrders').textContent = d.stats.totalOrders || 0;
    document.getElementById('statCustomers').textContent = d.stats.totalCustomers || 0;
    document.getElementById('statRevenue').textContent = (d.stats.totalRevenue || 0).toLocaleString() + ' SAR';

    var tbody = document.getElementById('recentOrdersBody');
    if (!d.recentOrders || d.recentOrders.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5"><div class="empty-state"><div class="empty-icon">📋</div><h3>لا توجد طلبات</h3><p>سيتم عرض آخر الطلبات هنا</p></div></td></tr>';
      return;
    }

    tbody.innerHTML = '';
    for (var i = 0; i < d.recentOrders.length; i++) {
      var o = d.recentOrders[i];
      tbody.innerHTML += '<tr><td><strong>' + o.orderNumber + '</strong></td><td>' + (o.customer ? o.customer.companyName : '---') + '</td><td><span class="status-badge status-' + o.status + '">' + statusText(o.status) + '</span></td><td><strong>' + Number(o.grandTotal).toLocaleString() + ' SAR</strong></td><td style="color:var(--gray-400);font-size:12px">' + new Date(o.createdAt).toLocaleDateString('ar-SA') + '</td></tr>';
    }

    var pendingCount = 0;
    for (var i = 0; i < d.recentOrders.length; i++) {
      if (d.recentOrders[i].status === 'pending') pendingCount++;
    }
    var badge = document.getElementById('ordersBadge');
    if (pendingCount > 0) { badge.textContent = pendingCount; badge.style.display = 'inline'; }
    else badge.style.display = 'none';
  } catch (err) {
    document.getElementById('recentOrdersBody').innerHTML = '<tr><td colspan="5"><div class="empty-state"><div class="empty-icon">⚠️</div><h3>فشل التحميل</h3><p>' + err.message + '</p></div></td></tr>';
  }
}

function statusText(s) {
  var map = { pending: 'قيد الانتظار', confirmed: 'مؤكد', processing: 'قيد المعالجة', shipped: 'تم الشحن', delivered: 'تم التوصيل', cancelled: 'ملغي', returned: 'مرتجع', paid: 'مدفوع', unpaid: 'غير مدفوع', active: 'نشط', suspended: 'موقوف', draft: 'مسودة' };
  return map[s] || s;
}

// ==================== PRODUCTS ====================
var editProductId = null;

function loadProducts() {
  var search = document.getElementById('productSearch').value;
  var page = state.productsPage;
  try {
    var res = mock.listProducts(state.vendor.id, { page: page, limit: 10, search: search });
    var tbody = document.getElementById('productsBody');

    if (!res.products || res.products.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7"><div class="empty-state"><div class="empty-icon">📦</div><h3>لا توجد منتجات</h3><p>أضف منتجك الأول</p></div></td></tr>';
      return;
    }

    tbody.innerHTML = '';
    for (var i = 0; i < res.products.length; i++) {
      var p = res.products[i];
      var basePrice = (p.pricingTiers && p.pricingTiers[0]) ? p.pricingTiers[0].unitPrice : 0;
      var img = (p.images && p.images[0]) ? p.images[0] : null;
      var catName = p.category ? (p.category.nameAr || '') : '';
      tbody.innerHTML += '<tr><td><div class="product-cell"><div class="product-thumb">' + (img ? '<img src="' + img + '" alt="">' : '📦') + '</div><div><strong>' + p.nameAr + '</strong><br><span style="font-size:11px;color:var(--gray-400)">' + (p.nameEn || '') + '</span></div></div></td><td style="font-size:12px;color:var(--gray-500)">' + (p.sku || '---') + '</td><td style="font-size:12px">' + (catName || '---') + '</td><td><strong>' + Number(basePrice).toLocaleString() + ' SAR</strong></td><td>' + p.minOrderQty + '</td><td><span class="status-badge status-' + (p.isActive ? 'active' : 'cancelled') + '">' + (p.isActive ? 'نشط' : 'غير نشط') + '</span></td><td><div class="action-btns"><button class="action-btn edit" onclick="editProduct(\'' + p.id + '\')" title="تعديل">✏️</button><button class="action-btn delete" onclick="toggleProduct(\'' + p.id + '\')" title="' + (p.isActive ? 'تعطيل' : 'تفعيل') + '">' + (p.isActive ? '🚫' : '✅') + '</button></div></td></tr>';
    }

    renderPagination('productsPagination', res.total, res.page, function(p) { state.productsPage = p; loadProducts(); });
  } catch (err) { toast(err.message, 'error'); }
}

function openProductModal(data) {
  editProductId = data ? data.id : null;
  document.getElementById('productModalTitle').textContent = data ? 'تعديل منتج' : 'إضافة منتج';
  document.getElementById('prodNameAr').value = data ? data.nameAr : '';
  document.getElementById('prodNameEn').value = data ? (data.nameEn || '') : '';
  document.getElementById('prodSku').value = data ? (data.sku || '') : '';
  document.getElementById('prodCategory').value = data && data.category ? (data.category.nameAr || '') : '';
  document.getElementById('prodUnit').value = data ? (data.unit || 'piece') : 'piece';
  document.getElementById('prodMinQty').value = data ? data.minOrderQty : 1;
  document.getElementById('prodDescAr').value = data ? (data.descriptionAr || '') : '';

  document.getElementById('pricingTiersContainer').innerHTML = '';
  if (data && data.pricingTiers) {
    for (var i = 0; i < data.pricingTiers.length; i++) addPricingTier(data.pricingTiers[i]);
  }
  if (!data || !data.pricingTiers || data.pricingTiers.length === 0) addPricingTier(null);
  document.getElementById('productModal').classList.add('active');
}

function addPricingTier(data) {
  var container = document.getElementById('pricingTiersContainer');
  var div = document.createElement('div');
  div.className = 'form-row';
  div.style.marginBottom = '8px';
  div.innerHTML = '<div class="form-group"><label>مسمى الشريحة</label><input type="text" class="pt-name" value="' + (data ? (data.tierName || '') : '') + '" placeholder="قطاعي"></div><div class="form-group"><label>من</label><input type="number" class="pt-min" value="' + (data ? (data.minQty || 1) : 1) + '" min="1"></div><div class="form-group"><label>إلى</label><input type="number" class="pt-max" value="' + (data ? (data.maxQty || '') : '') + '" placeholder="غير محدود"></div><div class="form-group"><label>السعر</label><input type="number" class="pt-price" value="' + (data ? (data.unitPrice || '') : '') + '" step="0.01" required></div><div style="display:flex;align-items:flex-end;margin-bottom:20px"><button type="button" class="btn btn-danger btn-sm" onclick="this.parentElement.parentElement.remove()">✕</button></div>';
  container.appendChild(div);
}

document.getElementById('productForm').addEventListener('submit', function(e) {
  e.preventDefault();
  var tierRows = document.querySelectorAll('#pricingTiersContainer .form-row');
  var tiers = [];
  for (var i = 0; i < tierRows.length; i++) {
    var row = tierRows[i];
    var t = {
      tierName: row.querySelector('.pt-name').value,
      minQty: parseInt(row.querySelector('.pt-min').value) || 1,
      maxQty: row.querySelector('.pt-max').value ? parseInt(row.querySelector('.pt-max').value) : null,
      unitPrice: parseFloat(row.querySelector('.pt-price').value),
    };
    if (t.tierName && t.unitPrice) tiers.push(t);
  }

  var body = {
    nameAr: document.getElementById('prodNameAr').value,
    nameEn: document.getElementById('prodNameEn').value,
    sku: document.getElementById('prodSku').value || undefined,
    descriptionAr: document.getElementById('prodDescAr').value,
    unit: document.getElementById('prodUnit').value,
    minOrderQty: parseInt(document.getElementById('prodMinQty').value) || 1,
    pricingTiers: tiers,
  };

  try {
    if (editProductId) {
      mock.updateProduct(editProductId, body);
      toast('تم تحديث المنتج');
    } else {
      mock.createProduct(state.vendor.id, body);
      toast('تمت إضافة المنتج');
    }
    closeModal('productModal');
    loadProducts();
  } catch (err) { toast(err.message, 'error'); }
});

function editProduct(id) {
  var p = mock.getProduct(id);
  if (p) openProductModal(p);
  else toast('المنتج غير موجود', 'error');
}

function toggleProduct(id) {
  if (!confirm('تأكيد تغيير حالة المنتج؟')) return;
  try {
    var p = mock.getProduct(id);
    if (!p) { toast('المنتج غير موجود', 'error'); return; }
    mock.updateProduct(id, { isActive: !p.isActive });
    toast('تم تغيير حالة المنتج');
    loadProducts();
  } catch (err) { toast(err.message, 'error'); }
}

// ==================== ORDERS ====================
function loadOrders() {
  var status = document.getElementById('orderStatusFilter').value;
  var page = state.ordersPage;
  try {
    var res = mock.listOrders(state.vendor.id, { page: page, limit: 10, status: status });
    var tbody = document.getElementById('ordersBody');

    if (!res.orders || res.orders.length === 0) {
      tbody.innerHTML = '<tr><td colspan="8"><div class="empty-state"><div class="empty-icon">🛒</div><h3>لا توجد طلبات</h3><p>لم يتم إنشاء أي طلب بعد</p></div></td></tr>';
      return;
    }

    tbody.innerHTML = '';
    for (var i = 0; i < res.orders.length; i++) {
      var o = res.orders[i];
      tbody.innerHTML += '<tr><td><strong>' + o.orderNumber + '</strong></td><td>' + (o.customer ? o.customer.companyName : '---') + '</td><td style="font-size:12px;color:var(--gray-500)">' + (o.items ? o.items.length : 0) + ' منتج</td><td><strong>' + Number(o.grandTotal).toLocaleString() + ' SAR</strong></td><td><span class="status-badge status-' + o.status + '">' + statusText(o.status) + '</span></td><td><span class="status-badge status-' + o.paymentStatus + '">' + statusText(o.paymentStatus) + '</span></td><td style="font-size:12px;color:var(--gray-400)">' + new Date(o.createdAt).toLocaleDateString('ar-SA') + '</td><td><div class="action-btns"><button class="action-btn view" onclick="viewOrder(\'' + o.id + '\')" title="عرض">👁️</button></div></td></tr>';
    }

    renderPagination('ordersPagination', res.total, res.page, function(p) { state.ordersPage = p; loadOrders(); });
  } catch (err) { toast(err.message, 'error'); }
}

function viewOrder(id) {
  try {
    var o = mock.getOrder(id);
    if (!o) { toast('الطلب غير موجود', 'error'); return; }

    var itemsHtml = '';
    if (o.items) {
      for (var i = 0; i < o.items.length; i++) {
        var item = o.items[i];
        itemsHtml += '<tr><td>' + item.nameAr + '<br><span style="font-size:11px;color:var(--gray-400)">' + (item.sku || '') + '</span></td><td>' + item.quantity + '</td><td>' + Number(item.unitPrice).toLocaleString() + ' SAR</td><td><strong>' + Number(item.totalPrice).toLocaleString() + ' SAR</strong></td></tr>';
      }
    }

    var statusBtns = ['confirmed','processing','shipped','delivered','cancelled'];
    var btnsHtml = '';
    for (var i = 0; i < statusBtns.length; i++) {
      var s = statusBtns[i];
      btnsHtml += '<button class="btn btn-sm ' + (s === 'cancelled' ? 'btn-danger' : 'btn-outline') + '" onclick="updateOrderStatus(\'' + o.id + '\',\'' + s + '\')">' + statusText(s) + '</button>';
    }

    document.getElementById('orderDetailBody').innerHTML =
      '<div style="display:flex;justify-content:space-between;margin-bottom:16px"><div><strong>رقم الطلب:</strong> ' + o.orderNumber + '</div><div><span class="status-badge status-' + o.status + '">' + statusText(o.status) + '</span></div></div>' +
      '<div style="display:flex;justify-content:space-between;margin-bottom:16px;font-size:13px;color:var(--gray-500)"><div><strong>العميل:</strong> ' + (o.customer ? o.customer.companyName : '---') + '</div><div><strong>التاريخ:</strong> ' + new Date(o.createdAt).toLocaleDateString('ar-SA') + '</div></div>' +
      '<table class="data-table" style="margin-bottom:16px"><thead><tr><th>المنتج</th><th>الكمية</th><th>سعر الوحدة</th><th>الإجمالي</th></tr></thead><tbody>' + itemsHtml + '</tbody></table>' +
      '<div style="text-align:left;font-size:16px"><strong>الإجمالي: ' + Number(o.grandTotal).toLocaleString() + ' ' + o.currency + '</strong></div>' +
      '<div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap">' + btnsHtml + '</div>';

    document.getElementById('orderModal').classList.add('active');
  } catch (err) { toast(err.message, 'error'); }
}

function updateOrderStatus(id, status) {
  try {
    mock.updateOrderStatus(id, { status: status });
    toast('تم تحديث حالة الطلب');
    closeModal('orderModal');
    loadOrders();
    loadDashboard();
  } catch (err) { toast(err.message, 'error'); }
}

// ==================== CUSTOMERS ====================
function loadCustomers() {
  var search = document.getElementById('customerSearch').value;
  var page = state.customersPage;
  try {
    var res = mock.listCustomers(state.vendor.id, { page: page, limit: 10, search: search });
    var tbody = document.getElementById('customersBody');

    if (!res.customers || res.customers.length === 0) {
      tbody.innerHTML = '<tr><td colspan="8"><div class="empty-state"><div class="empty-icon">👥</div><h3>لا يوجد عملاء</h3><p>أضف عميلك الأول</p></div></td></tr>';
      return;
    }

    tbody.innerHTML = '';
    for (var i = 0; i < res.customers.length; i++) {
      var c = res.customers[i];
      tbody.innerHTML += '<tr><td><strong>' + c.companyName + '</strong></td><td style="font-size:12px;color:var(--gray-500)">' + c.email + '</td><td style="font-size:12px">' + (c.phone || '---') + '</td><td>' + Number(c.creditLimit).toLocaleString() + ' SAR</td><td style="font-size:12px">' + c.paymentTerms + '</td><td><span class="status-badge status-' + c.status + '">' + statusText(c.status) + '</span></td><td>' + (c._count ? c._count.orders : 0) + '</td><td><div class="action-btns"><button class="action-btn view" onclick="viewCustomer(\'' + c.id + '\')" title="عرض">👁️</button></div></td></tr>';
    }

    renderPagination('customersPagination', res.total, res.page, function(p) { state.customersPage = p; loadCustomers(); });
  } catch (err) { toast(err.message, 'error'); }
}

function openCustomerModal() {
  document.getElementById('custCompany').value = '';
  document.getElementById('custEmail').value = '';
  document.getElementById('custPhone').value = '';
  document.getElementById('custTax').value = '';
  document.getElementById('custCredit').value = 0;
  document.getElementById('custTerms').value = 'net30';
  document.getElementById('customerModal').classList.add('active');
}

document.getElementById('customerForm').addEventListener('submit', function(e) {
  e.preventDefault();
  var body = {
    companyName: document.getElementById('custCompany').value,
    email: document.getElementById('custEmail').value,
    phone: document.getElementById('custPhone').value,
    taxNumber: document.getElementById('custTax').value,
    creditLimit: parseFloat(document.getElementById('custCredit').value) || 0,
    paymentTerms: document.getElementById('custTerms').value,
  };

  try {
    var result = mock.createCustomer(state.vendor.id, body);
    if (result.error) { toast(result.error, 'error'); return; }
    toast('تمت إضافة العميل');
    closeModal('customerModal');
    loadCustomers();
  } catch (err) { toast(err.message, 'error'); }
});

function viewCustomer(id) {
  try {
    var c = mock.getCustomer(id);
    if (!c) { toast('العميل غير موجود', 'error'); return; }
    toast('العميل: ' + c.companyName + ' | ' + (c.orders ? c.orders.length : 0) + ' طلب', 'info');
  } catch (err) { toast(err.message, 'error'); }
}

// ==================== SETTINGS ====================
function loadSettings() {
  try {
    var v = mock.getVendor(state.vendor.id);
    if (!v) return;
    document.getElementById('settingsAvatar').textContent = v.companyName[0];
    document.getElementById('settingsCompanyName').textContent = v.companyName;
    document.getElementById('settingsEmail').textContent = v.email;
    document.getElementById('setCompany').value = v.companyName || '';
    document.getElementById('setEmail').value = v.email || '';
    document.getElementById('setPhone').value = v.phone || '';
    document.getElementById('setWebsite').value = v.website || '';
    document.getElementById('setCR').value = v.commercialRegistration || '';
    document.getElementById('setTax').value = v.taxNumber || '';
    document.getElementById('apiKeyDisplay').value = v.apiKey || '---';
    document.getElementById('webhookSecretDisplay').value = v.webhookSecret || '---';
    document.getElementById('vendorStatus').textContent = statusText(v.status);
    document.getElementById('commissionRate').textContent = v.commissionRate + '%';
    document.getElementById('vendorDate').textContent = v.createdAt ? new Date(v.createdAt).toLocaleDateString('ar-SA') : '-';
  } catch (err) { toast(err.message, 'error'); }
}

document.getElementById('settingsForm').addEventListener('submit', function(e) {
  e.preventDefault();
  try {
    mock.updateVendor(state.vendor.id, {
      companyName: document.getElementById('setCompany').value,
      phone: document.getElementById('setPhone').value,
      website: document.getElementById('setWebsite').value,
    });
    toast('تم حفظ التغييرات');
    loadSettings();
    loadDashboard();
  } catch (err) { toast(err.message, 'error'); }
});

function copyApiKey() {
  var el = document.getElementById('apiKeyDisplay');
  if (navigator.clipboard) {
    navigator.clipboard.writeText(el.value).then(function() { toast('تم نسخ مفتاح API'); }).catch(function() { toast('فشل النسخ', 'error'); });
  } else {
    el.select();
    document.execCommand('copy');
    toast('تم نسخ مفتاح API');
  }
}

function regenerateKey() {
  if (!confirm('تأكيد تجديد مفاتيح API؟ سيتم إبطال المفاتيح القديمة.')) return;
  try {
    var res = mock.regenerateKey(state.vendor.id);
    document.getElementById('apiKeyDisplay').value = res.apiKey;
    document.getElementById('webhookSecretDisplay').value = res.webhookSecret;
    state.vendor.apiKey = res.apiKey;
    localStorage.setItem('vendor', JSON.stringify(state.vendor));
    toast('تم تجديد المفاتيح');
  } catch (err) { toast(err.message, 'error'); }
}

function showVendorInfo() {
  var v = mock.getVendor(state.vendor.id);
  document.getElementById('vendorInfoBody').innerHTML =
    '<div class="form-group"><label>مفتاح API</label><input type="text" value="' + (v ? v.apiKey : '---') + '" readonly style="direction:ltr;font-family:monospace"></div>' +
    '<div class="form-group"><label>Vendor ID</label><input type="text" value="' + (v ? v.id : '---') + '" readonly style="direction:ltr;font-family:monospace"></div>' +
    '<p style="font-size:13px;color:var(--gray-400)">استخدم هذه البيانات لربط n8n workflows مع متجرك</p>';
  document.getElementById('vendorInfoModal').classList.add('active');
}

// ==================== NOTIFICATIONS ====================
var notifications = [];
var unreadCount = 0;

function generateNotifications() {
  notifications = [
    { id: 1, type: 'order', icon: '🛒', title: 'طلب جديد', desc: 'طلب ORD-002 من شركة التقنية', time: 'منذ 5 دقائق', unread: true },
    { id: 2, type: 'payment', icon: '💳', title: 'دفعة مستلمة', desc: 'تم استلام 1,650 SAR عبر Mada', time: 'منذ 15 دقيقة', unread: true },
    { id: 3, type: 'stock', icon: '⚠️', title: 'تنبيه مخزون', desc: 'سماعة بلوتوث: 3 قطع متبقية', time: 'منذ ساعة', unread: false },
    { id: 4, type: 'order', icon: '📦', title: 'تم الشحن', desc: 'طلب ORD-001 تم شحنه عبر SMSA', time: 'منذ ساعتين', unread: false },
    { id: 5, type: 'info', icon: '📋', title: 'عرض سعر جديد', desc: 'العميل المගفوتي يطلب عرض سعر', time: 'منذ 3 ساعات', unread: false },
  ];
  unreadCount = notifications.filter(function(n) { return n.read === false; }).length;
  var dot = document.getElementById('notifDot');
  if (dot) dot.style.display = unreadCount > 0 ? 'block' : 'none';
  renderNotifications();
}

function renderNotifications() {
  var list = document.getElementById('notifList');
  if (!list) return;
  if (notifications.length === 0) {
    list.innerHTML = '<div class="noti-empty"><span class="noti-empty-icon">🔔</span>لا توجد إشعارات</div>';
    return;
  }
  list.innerHTML = '';
  for (var i = 0; i < notifications.length; i++) {
    var n = notifications[i];
    list.innerHTML += '<div class="noti-item' + (n.unread ? ' unread' : '') + '" onclick="readNotification(' + n.id + ')">' +
      '<div class="noti-icon ' + n.type + '">' + n.icon + '</div>' +
      '<div class="noti-text"><div class="nt">' + n.title + '</div><div class="nd">' + n.desc + '</div><div class="n-time">' + n.time + '</div></div></div>';
  }
}

function toggleNotifications() {
  var dd = document.getElementById('notifDropdown');
  var isOpen = dd.classList.contains('open');
  closeAllDropdowns();
  if (!isOpen) dd.classList.add('open');
}

function readNotification(id) {
  for (var i = 0; i < notifications.length; i++) {
    if (notifications[i].id === id) { notifications[i].unread = false; break; }
  }
  unreadCount = notifications.filter(function(n) { return n.unread; }).length;
  document.getElementById('notifDot').style.display = unreadCount > 0 ? 'block' : 'none';
  renderNotifications();
}

function markAllRead() {
  for (var i = 0; i < notifications.length; i++) notifications[i].unread = false;
  unreadCount = 0;
  document.getElementById('notifDot').style.display = 'none';
  renderNotifications();
  toast('تم تحديد كل الإشعارات كمقروءة', 'info');
}

// ==================== SMART GLOBAL SEARCH ====================
function openSearchDropdown() {
  var val = document.getElementById('globalSearch').value.trim();
  if (val.length > 0) performSearch(val);
}

function performSearch(query) {
  var dd = document.getElementById('searchDropdown');
  if (!query || query.length < 1) { dd.classList.remove('open'); return; }
  var results = [];
  try {
    var products = mock.listProducts(state.vendor.id, { page: 1, limit: 50, search: query });
    if (products.products) {
      for (var i = 0; i < products.products.length; i++) {
        var p = products.products[i];
        results.push({ type: 'product', icon: '📦', name: p.nameAr, meta: p.sku || '---', action: "navigate('products')" });
      }
    }
    var customers = mock.listCustomers(state.vendor.id, { page: 1, limit: 50, search: query });
    if (customers.customers) {
      for (var i = 0; i < customers.customers.length; i++) {
        var c = customers.customers[i];
        results.push({ type: 'customer', icon: '👤', name: c.companyName, meta: c.email, action: "navigate('customers')" });
      }
    }
    var orders = mock.listOrders(state.vendor.id, { page: 1, limit: 50, status: '' });
    if (orders.orders) {
      for (var i = 0; i < orders.orders.length; i++) {
        var o = orders.orders[i];
        if (o.orderNumber.toLowerCase().indexOf(query.toLowerCase()) !== -1) {
          results.push({ type: 'order', icon: '🛒', name: o.orderNumber, meta: (o.customer ? o.customer.companyName : '') + ' · ' + Number(o.grandTotal).toLocaleString() + ' SAR', action: "navigate('orders')" });
        }
      }
    }
    var pages = [
      { name: 'لوحة الإحصائيات', icon: '📊', keywords: 'لوحة احصائيات dashboard', action: "navigate('dashboard')" },
      { name: 'الفواتير الإلكترونية', icon: '📄', keywords: 'فواتير زاتكا invoice zatca', action: "navigate('invoices')" },
      { name: 'المدفوعات', icon: '💳', keywords: 'مدفوعات دفع payments', action: "navigate('payments')" },
      { name: 'الشحن والتتبع', icon: '🚚', keywords: 'شحن تتبع شحنات shipping', action: "navigate('shipping')" },
      { name: 'عروض الأسعار', icon: '📋', keywords: 'عروض اسعار rfq', action: "navigate('rfq')" },
      { name: 'المخزون', icon: '📦', keywords: 'مخزون inventory', action: "navigate('inventory')" },
      { name: 'التقارير', icon: '📊', keywords: 'تقارير احصائيات reports', action: "navigate('reports')" },
      { name: 'الباقة والاشتراك', icon: '⭐', keywords: 'باقة اشتراك subscription', action: "navigate('subscription')" },
      { name: 'الإعدادات', icon: '⚙️', keywords: 'اعدادات settings', action: "navigate('settings')" },
    ];
    for (var i = 0; i < pages.length; i++) {
      if (pages[i].keywords.indexOf(query.toLowerCase()) !== -1 || pages[i].name.indexOf(query) !== -1) {
        results.push({ type: 'page', icon: pages[i].icon, name: pages[i].name, meta: 'صفحة', action: pages[i].action });
      }
    }
  } catch (e) {}

  var html = '';
  if (results.length === 0) {
    html = '<div class="sd-no-results">🔍 لا توجد نتائج لـ "' + query + '"</div>';
  } else {
    var shown = 0;
    for (var i = 0; i < results.length && shown < 8; i++) {
      var r = results[i];
      html += '<div class="sd-item" onclick="' + r.action + ';closeSearchDropdown()"><div class="sd-icon">' + r.icon + '</div><div><div class="sd-name">' + r.name + '</div><div class="sd-meta">' + r.meta + '</div></div></div>';
      shown++;
    }
  }
  html += '<div class="sd-hint">اضغط <kbd>ESC</kbd> للإغلاق · <kbd>Ctrl+K</kbd> للتركيز</div>';
  dd.innerHTML = html;
  dd.classList.add('open');
}

function closeSearchDropdown() {
  var dd = document.getElementById('searchDropdown');
  if (dd) dd.classList.remove('open');
}

function closeAllDropdowns() {
  document.getElementById('notifDropdown').classList.remove('open');
  closeSearchDropdown();
}

// ==================== KEYBOARD SHORTCUTS ====================
document.addEventListener('keydown', function(e) {
  var target = e.target;
  var isInput = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT';

  // Escape — close all modals + dropdowns
  if (e.key === 'Escape') {
    var modals = document.querySelectorAll('.modal-overlay.active');
    for (var i = 0; i < modals.length; i++) modals[i].classList.remove('active');
    closeAllDropdowns();
    closeSidebar();
    return;
  }

  // Ctrl+K or Cmd+K — focus search
  if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
    e.preventDefault();
    var search = document.getElementById('globalSearch');
    if (search) { search.focus(); search.select(); }
    return;
  }

  // Ctrl+N — toggle notifications
  if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
    e.preventDefault();
    toggleNotifications();
    return;
  }

  // Enter in search — navigate to first result
  if (e.key === 'Enter' && isInput && target.id === 'globalSearch') {
    var firstItem = document.querySelector('.sd-item');
    if (firstItem) firstItem.click();
    return;
  }

  // If not in input, use number shortcuts for pages
  if (!isInput) {
    var shortcuts = { '1': 'dashboard', '2': 'products', '3': 'orders', '4': 'customers', '5': 'invoices', '6': 'payments', '7': 'shipping', '8': 'inventory', '9': 'reports' };
    if (shortcuts[e.key]) { navigate(shortcuts[e.key]); }
  }
});

// Close dropdowns on outside click
document.addEventListener('click', function(e) {
  if (!e.target.closest('.notification-wrapper')) {
    var nd = document.getElementById('notifDropdown');
    if (nd) nd.classList.remove('open');
  }
  if (!e.target.closest('.search-wrapper')) {
    closeSearchDropdown();
  }
});

// ==================== UTILITIES ====================
function closeModal(id) { document.getElementById(id).classList.remove('active'); }

function handleSearch(val) {
  performSearch(val);
  var pages = document.querySelectorAll('.page-section');
  for (var i = 0; i < pages.length; i++) {
    if (pages[i].style.display !== 'none') {
      if (pages[i].id === 'page-products') loadProducts();
      else if (pages[i].id === 'page-customers') loadCustomers();
      break;
    }
  }
}

function renderPagination(containerId, total, currentPage, cb) {
  var container = document.getElementById(containerId);
  var pages = Math.ceil(total / 10);
  if (pages <= 1) { container.innerHTML = ''; return; }

  container.innerHTML = '';

  function addBtn(label, targetPage, disabled) {
    var btn = document.createElement('button');
    btn.textContent = label;
    if (disabled) { btn.disabled = true; }
    else {
      btn.addEventListener('click', function() { cb(targetPage); });
    }
    if (targetPage === currentPage) btn.className = 'active';
    container.appendChild(btn);
  }

  addBtn('‹', currentPage - 1, currentPage <= 1);
  for (var i = Math.max(1, currentPage - 2); i <= Math.min(pages, currentPage + 2); i++) {
    addBtn(String(i), i, false);
  }
  addBtn('›', currentPage + 1, currentPage >= pages);
}

// ==================== OPEN CREATE ORDER MODAL ====================
function openOrderCreateModal() {
  toast('يمكنك إنشاء طلب جديد من صفحة العملاء', 'info');
  navigate('customers');
}

function logout() {
  localStorage.clear();
  window.location.href = 'index.html';
}

document.addEventListener('click', function(e) {
  if (e.target.classList.contains('modal-overlay')) e.target.classList.remove('active');
});

document.addEventListener('DOMContentLoaded', init);
