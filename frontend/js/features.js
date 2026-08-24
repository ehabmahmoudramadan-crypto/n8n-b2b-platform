// =============================================
// واجهة الميزات الجديدة: فواتير, مدفوعات, شحن, RFQ, مخزون, تقارير, اشتراكات
// =============================================

// ==== INVOICES / ZATCA ====
function loadInvoices() {
  try {
    var invs = window.__mock.getInvoices(state.vendor.id);
    var tbody = document.getElementById('invoicesBody');
    if (!invs || invs.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7"><div class="empty-state"><div class="empty-icon">📄</div><h3>لا توجد فواتير</h3><p>يمكنك إصدار فاتورة من الطلبات</p></div></td></tr>';
      return;
    }
    tbody.innerHTML = '';
    for (var i = 0; i < invs.length; i++) {
      var inv = invs[i];
      tbody.innerHTML += '<tr><td><strong>' + inv.invoiceNumber + '</strong></td><td style="font-size:12px">' + (inv.orderId || '---') + '</td><td><strong>' + Number(inv.totalWithTax).toLocaleString() + ' SAR</strong></td><td>' + Number(inv.taxAmount).toLocaleString() + ' SAR</td><td><span class="status-badge status-' + inv.status + '">' + statusText(inv.status) + '</span></td><td>' + (inv.zakatCertificate ? '✅ متوافق' : '❌') + '</td><td><div class="action-btns"><button class="action-btn view" onclick="viewInvoice(\'' + inv.id + '\')" title="عرض">👁️</button></div></td></tr>';
    }
  } catch (err) { toast(err.message, 'error'); }
}

function viewInvoice(id) {
  try {
    var inv = (window.__mock.db.invoices || []).find(function(i) { return i.id === id; });
    if (!inv) { toast('الفاتورة غير موجودة', 'error'); return; }
    document.getElementById('invoiceModalBody').innerHTML =
      '<div class="invoice-preview">' +
      '<div class="invoice-header-row"><div><div class="invoice-title">فاتورة ضريبية</div><div style="font-size:12px;color:var(--text-secondary);margin-top:4px">' + inv.invoiceNumber + '</div></div><div class="invoice-qr">🔲</div></div>' +
      '<div class="invoice-line"><span>المجموع الفرعي</span><span>' + Number(inv.total).toLocaleString() + ' SAR</span></div>' +
      '<div class="invoice-line"><span>ضريبة القيمة المضافة (15%)</span><span style="color:var(--danger)">' + Number(inv.taxAmount).toLocaleString() + ' SAR</span></div>' +
      '<div class="invoice-line total"><span>الإجمالي شامل الضريبة</span><span style="color:var(--primary)">' + Number(inv.totalWithTax).toLocaleString() + ' SAR</span></div>' +
      '</div>' +
      '<div style="text-align:center;margin:16px 0;font-size:12px;color:var(--text-secondary)">متوافق مع هيئة الزكاة والضريبة والجمارك (ZATCA)</div>' +
      '<div style="margin-top:16px;display:flex;gap:8px;justify-content:center"><button class="btn btn-sm btn-primary" onclick="generateInvoicePDF(\'' + inv.id + '\')">📄 تصدير PDF</button><button class="btn btn-sm btn-outline" onclick="closeModal(\'invoiceModal\')">إغلاق</button></div>';
    document.getElementById('invoiceModal').classList.add('active');
  } catch (err) { toast(err.message, 'error'); }
}

function generateInvoicePDF(id) {
  toast('تم تصدير الفاتورة كـ PDF', 'success');
}

// ==== PAYMENTS ====
function loadPayments() {
  try {
    var pays = window.__mock.getPayments(state.vendor.id);
    var tbody = document.getElementById('paymentsBody');
    var madaCount = 0, stcCount = 0, bankCount = 0, totalAmt = 0;
    if (pays && pays.length > 0) {
      for (var i = 0; i < pays.length; i++) {
        if (pays[i].method === 'mada') madaCount++;
        else if (pays[i].method === 'stcpay') stcCount++;
        else bankCount++;
        totalAmt += Number(pays[i].amount);
      }
    }
    document.getElementById('payMadaCount').textContent = madaCount;
    document.getElementById('payStcCount').textContent = stcCount;
    document.getElementById('payBankCount').textContent = bankCount;
    document.getElementById('payTotal').textContent = totalAmt.toLocaleString() + ' SAR';

    if (!pays || pays.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6"><div class="empty-state"><div class="empty-icon">💳</div><h3>لا توجد مدفوعات</h3></div></td></tr>';
      return;
    }
    tbody.innerHTML = '';
    var methods = { mada: '💳 Mada', stcpay: '📱 STC Pay', bank_transfer: '🏦 تحويل بنكي' };
    for (var i = 0; i < pays.length; i++) {
      var p = pays[i];
      tbody.innerHTML += '<tr><td style="font-size:12px;font-family:monospace;direction:ltr;text-align:left">' + p.refId + '</td><td style="font-size:12px">' + p.orderId + '</td><td><strong>' + Number(p.amount).toLocaleString() + ' SAR</strong></td><td>' + (methods[p.method] || p.method) + '</td><td><span class="status-badge status-' + p.status + '">' + statusText(p.status) + '</span></td><td style="font-size:12px;color:var(--gray-400)">' + new Date(p.createdAt).toLocaleDateString('ar-SA') + '</td></tr>';
    }
  } catch (err) { toast(err.message, 'error'); }
}

function openPaymentModal() {
  try {
    var orders = window.__mock.listOrders(state.vendor.id, { status: '' });
    var sel = document.getElementById('payOrderSelect');
    sel.innerHTML = '';
    for (var i = 0; i < orders.orders.length; i++) {
      var o = orders.orders[i];
      if (o.paymentStatus !== 'paid') {
        var opt = document.createElement('option');
        opt.value = o.id;
        opt.textContent = o.orderNumber + ' - ' + Number(o.grandTotal).toLocaleString() + ' SAR';
        sel.appendChild(opt);
      }
    }
    document.getElementById('paymentModal').classList.add('active');
  } catch (err) { toast(err.message, 'error'); }
}

function processPayment() {
  var orderId = document.getElementById('payOrderSelect').value;
  var method = document.getElementById('payMethodSelect').value;
  if (!orderId) { toast('اختر طلب أولاً', 'error'); return; }
  try {
    var result = window.__mock.initiatePayment(orderId, method);
    if (result.error) { toast(result.error, 'error'); return; }
    toast('✅ تم تأكيد الدفع via ' + document.getElementById('payMethodSelect').options[document.getElementById('payMethodSelect').selectedIndex].text);
    closeModal('paymentModal');
    loadPayments();
    loadOrders();
    loadDashboard();
  } catch (err) { toast(err.message, 'error'); }
}

// ==== SHIPPING ====
function loadShipments() {
  try {
    var filter = document.getElementById('shippingCarrierFilter').value;
    var ships = window.__mock.getShipments(state.vendor.id);
    if (filter) ships = ships.filter(function(s) { return s.carrier === filter; });
    var tbody = document.getElementById('shipmentsBody');
    if (!ships || ships.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7"><div class="empty-state"><div class="empty-icon">🚚</div><h3>لا توجد شحنات</h3><p>لم يتم إنشاء أي شحنة بعد</p><button class="btn btn-primary btn-sm" onclick="openShipmentModal()" style="margin-top:8px">+ إنشاء شحنة</button></div></td></tr>';
      return;
    }
    tbody.innerHTML = '';
    for (var i = 0; i < ships.length; i++) {
      var s = ships[i];
      var lastEvent = s.events && s.events.length > 0 ? s.events[s.events.length - 1].status : '-';
      var logos = { SMSA: '📦', Aramex: '🚚', SPL: '🏤' };
      tbody.innerHTML += '<tr><td style="font-family:monospace;direction:ltr;text-align:left;font-size:13px"><strong>' + s.trackingNumber + '</strong></td><td style="font-size:12px">' + s.orderId + '</td><td>' + (logos[s.carrier] || '📦') + ' ' + s.carrier + '</td><td><span class="status-badge status-' + (s.status === 'delivered' ? 'delivered' : s.status === 'in_transit' ? 'processing' : 'pending') + '">' + statusText(s.status) + '</span></td><td style="font-size:12px">' + s.estimatedDelivery + '</td><td style="font-size:12px;color:var(--gray-400)">' + lastEvent + '</td><td><button class="action-btn view" onclick="viewTracking(\'' + s.id + '\')" title="تتبع">🔍</button></td></tr>';
    }
  } catch (err) { toast(err.message, 'error'); }
}

function openShipmentModal() {
  try {
    var orders = window.__mock.listOrders(state.vendor.id, { status: '' });
    var sel = document.getElementById('shipOrderSelect');
    sel.innerHTML = '';
    for (var i = 0; i < orders.orders.length; i++) {
      var o = orders.orders[i];
      if (o.status !== 'shipped' && o.status !== 'delivered' && o.status !== 'cancelled') {
        var opt = document.createElement('option');
        opt.value = o.id;
        opt.textContent = o.orderNumber + ' - ' + (o.customer ? o.customer.companyName : '');
        sel.appendChild(opt);
      }
    }
    document.getElementById('shipmentModal').classList.add('active');
  } catch (err) { toast(err.message, 'error'); }
}

function createShipment() {
  var orderId = document.getElementById('shipOrderSelect').value;
  var carrier = document.getElementById('shipCarrierSelect').value;
  if (!orderId) { toast('اختر طلب أولاً', 'error'); return; }
  try {
    var result = window.__mock.createShipment(orderId, carrier);
    if (result.error) { toast(result.error, 'error'); return; }
    toast('✅ تم إنشاء الشحنة بنجاح');
    closeModal('shipmentModal');
    loadShipments();
    loadOrders();
  } catch (err) { toast(err.message, 'error'); }
}

function viewTracking(id) {
  try {
    var s = (window.__mock.db.shipments || []).find(function(x) { return x.id === id; });
    if (!s) { toast('الشحنة غير موجودة', 'error'); return; }
    var statusIcons = { picked_up: '📦', in_transit: '🚚', delivered: '✅', out_for_delivery: '🚛' };
    var eventsHtml = '';
    if (s.events) {
      for (var i = s.events.length - 1; i >= 0; i--) {
        var e = s.events[i];
        eventsHtml += '<div class="timeline-event"><div class="timeline-dot"></div><div class="timeline-info"><h4>' + (statusIcons[e.status] || '📌') + ' ' + statusText(e.status) + '</h4><p>' + e.location + ' · ' + new Date(e.date).toLocaleString('ar-SA') + '</p></div></div>';
      }
    }
    document.getElementById('trackingModalBody').innerHTML =
      '<div style="text-align:center;margin-bottom:20px"><div style="font-size:36px">🚚</div><div style="font-weight:800;font-size:18px;margin-top:8px">' + s.trackingNumber + '</div><div style="font-size:13px;color:var(--text-secondary)">' + s.carrier + '</div></div>' +
      '<div style="padding:14px;background:var(--input-bg);border-radius:var(--radius-sm);margin-bottom:16px;display:flex;justify-content:space-between;font-size:13px"><span>الحالة: <strong>' + statusText(s.status) + '</strong></span><span>توصيل متوقع: ' + s.estimatedDelivery + '</span></div>' +
      '<div style="font-weight:800;font-size:14px;margin-bottom:12px">أحداث الشحنة</div><div class="tracking-timeline">' + eventsHtml + '</div>';
    document.getElementById('trackingModal').classList.add('active');
  } catch (err) { toast(err.message, 'error'); }
}

// ==== RFQ ====
function loadRFQs() {
  try {
    var rfqs = window.__mock.getRFQs(state.vendor.id);
    var tbody = document.getElementById('rfqBody');
    if (!rfqs || rfqs.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5"><div class="empty-state"><div class="empty-icon">📋</div><h3>لا توجد عروض أسعار</h3><p>عندما يطلب العملاء عروض أسعار ستظهر هنا</p></div></td></tr>';
      return;
    }
    var pending = 0;
    tbody.innerHTML = '';
    for (var i = 0; i < rfqs.length; i++) {
      var r = rfqs[i];
      if (r.status === 'pending') pending++;
      var itemsList = '';
      for (var j = 0; j < r.items.length; j++) {
        itemsList += r.items[j].nameAr + ' (x' + r.items[j].quantity + ')' + (j < r.items.length - 1 ? ', ' : '');
      }
      tbody.innerHTML += '<tr><td><strong>' + r.customerName + '</strong></td><td style="font-size:12px;color:var(--gray-500)">' + itemsList + '</td><td><span class="status-badge status-' + (r.status === 'pending' ? 'pending' : r.status === 'responded' ? 'processing' : 'delivered') + '">' + (r.status === 'pending' ? 'بانتظار الرد' : r.status === 'responded' ? 'تم الرد' : 'تم التحويل') + '</span></td><td style="font-size:12px;color:var(--gray-400)">' + new Date(r.createdAt).toLocaleDateString('ar-SA') + '</td><td><div class="action-btns">' + (r.status === 'pending' ? '<button class="action-btn edit" onclick="respondRFQ(\'' + r.id + '\')" title="رد">💬</button>' : '') + (r.status === 'responded' ? '<button class="action-btn view" onclick="convertRFQ(\'' + r.id + '\')" title="تحويل لطلب">🛒</button>' : '') + '</div></td></tr>';
    }
    var badge = document.getElementById('rfqBadge');
    if (pending > 0) { badge.textContent = pending; badge.style.display = 'inline'; } else badge.style.display = 'none';
  } catch (err) { toast(err.message, 'error'); }
}

function respondRFQ(id) {
  try {
    var r = (window.__mock.db.rfqs || []).find(function(x) { return x.id === id; });
    if (!r) { toast('غير موجود', 'error'); return; }
    var html = '<div style="padding:16px;background:var(--input-bg);border-radius:var(--radius-sm);margin-bottom:16px"><div style="font-weight:800;font-size:14px">طلب عرض سعر من: ' + r.customerName + '</div><div style="font-size:12px;color:var(--text-secondary);margin-top:4px">ملاحظات: ' + (r.note || '---') + '</div></div>';
    for (var i = 0; i < r.items.length; i++) {
      html += '<div class="form-row" style="margin-bottom:8px"><div class="form-group"><label>' + r.items[i].nameAr + ' (x' + r.items[i].quantity + ')</label></div><div class="form-group"><label>سعر الوحدة (SAR)</label><input type="number" id="rfqPrice' + i + '" class="rfq-price" step="0.01" required></div></div>';
    }
    html += '<div class="form-group"><label>ملاحظات على العرض</label><input type="text" id="rfqNotes" placeholder="مدة العرض، شروط الدفع..."></div>';
    html += '<button class="btn btn-primary btn-block" onclick="submitRFQResponse(\'' + id + '\')">إرسال الرد</button>';
    document.getElementById('rfqModalBody').innerHTML = html;
    document.getElementById('rfqModal').classList.add('active');
  } catch (err) { toast(err.message, 'error'); }
}

function submitRFQResponse(id) {
  try {
    var r = (window.__mock.db.rfqs || []).find(function(x) { return x.id === id; });
    if (!r) return;
    var responses = [];
    for (var i = 0; i < r.items.length; i++) {
      var priceEl = document.getElementById('rfqPrice' + i);
      responses.push({ unitPrice: parseFloat(priceEl.value) || 0, notes: document.getElementById('rfqNotes').value });
    }
    window.__mock.respondRFQ(id, responses);
    toast('✅ تم إرسال الرد على عرض السعر');
    closeModal('rfqModal');
    loadRFQs();
  } catch (err) { toast(err.message, 'error'); }
}

function convertRFQ(id) {
  if (!confirm('تحويل عرض السعر إلى طلب؟')) return;
  try {
    var order = window.__mock.convertRFQtoOrder(id);
    if (order.error) { toast(order.error, 'error'); return; }
    toast('✅ تم تحويل عرض السعر إلى طلب ' + order.orderNumber);
    loadRFQs();
  } catch (err) { toast(err.message, 'error'); }
}

// ==== INVENTORY ====
function loadInventory() {
  try {
    var items = window.__mock.getInventory(state.vendor.id);
    var tbody = document.getElementById('inventoryBody');
    if (!items || items.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6"><div class="empty-state"><div class="empty-icon">📦</div><h3>لا توجد بيانات مخزون</h3></div></td></tr>';
      return;
    }
    var lowStock = 0;
    tbody.innerHTML = '';
    for (var i = 0; i < items.length; i++) {
      var item = items[i];
      var isLow = item.quantity <= item.minAlert;
      if (isLow) lowStock++;
      var pName = item.product ? item.product.nameAr : '---';
      tbody.innerHTML += '<tr><td><strong>' + pName + '</strong></td><td><strong>' + item.quantity + '</strong></td><td style="font-size:12px;color:var(--gray-400)">' + item.minAlert + '</td><td>' + (isLow ? '<span class="status-badge status-suspended" style="background:var(--danger-light);color:var(--danger)">⚠️ منخفض</span>' : '<span class="status-badge status-active">✅ متوفر</span>') + '</td><td style="font-size:12px">' + (item.location || '---') + '</td><td><div class="action-btns"><button class="action-btn edit" onclick="openStockModal(\'' + item.productId + '\')" title="تعديل">✏️</button><button class="action-btn view" onclick="viewStockMovements(\'' + item.productId + '\')" title="حركة">📋</button></div></td></tr>';
    }
    var badge = document.getElementById('stockBadge');
    if (lowStock > 0) { badge.textContent = lowStock; badge.style.display = 'inline'; } else badge.style.display = 'none';
  } catch (err) { toast(err.message, 'error'); }
}

function openStockModal(productId) {
  try {
    var p = window.__mock.getProduct(productId);
    if (!p) { toast('المنتج غير موجود', 'error'); return; }
    document.getElementById('stockProductName').value = p.nameAr;
    document.getElementById('stockModal').dataset.productId = productId;
    document.getElementById('stockQty').value = 1;
    document.getElementById('stockNote').value = '';
    document.getElementById('stockModal').classList.add('active');
  } catch (err) { toast(err.message, 'error'); }
}

function confirmStockAdjust() {
  var productId = document.getElementById('stockModal').dataset.productId;
  var type = document.getElementById('stockType').value;
  var qty = parseInt(document.getElementById('stockQty').value) || 0;
  var note = document.getElementById('stockNote').value || 'تعديل يدوي';
  if (qty <= 0) { toast('الكمية يجب أن تكون أكبر من صفر', 'error'); return; }
  try {
    var result = window.__mock.adjustStock(productId, qty, type, 'manual', note);
    if (result.error) { toast(result.error, 'error'); return; }
    toast('✅ تم تعديل المخزون');
    closeModal('stockModal');
    loadInventory();
  } catch (err) { toast(err.message, 'error'); }
}

function viewStockMovements(productId) {
  try {
    var p = window.__mock.getProduct(productId);
    var movs = window.__mock.getInventoryMovements(state.vendor.id, productId);
    var html = '<div style="font-weight:800;font-size:16px;margin-bottom:16px">حركة المخزون: ' + (p ? p.nameAr : '') + '</div>';
    if (!movs || movs.length === 0) {
      html += '<div class="empty-state" style="padding:30px"><div class="empty-icon">📋</div><h3>لا توجد حركات</h3></div>';
    } else {
      for (var i = movs.length - 1; i >= 0; i--) {
        var m = movs[i];
        var isIn = m.type === 'in';
        html += '<div class="timeline-event"><div class="timeline-dot" style="background:' + (isIn ? 'var(--success)' : 'var(--danger)') + '"></div><div class="timeline-info"><h4>' + (isIn ? '📥 وارد' : '📤 صادر') + ' ' + m.quantity + ' وحدة</h4><p>' + (m.ref || 'تعديل يدوي') + ' · ' + (m.note || '') + ' · ' + new Date(m.createdAt).toLocaleDateString('ar-SA') + '</p></div></div>';
      }
    }
    document.getElementById('vendorInfoBody').innerHTML = html;
    document.getElementById('vendorInfoModal').classList.add('active');
  } catch (err) { toast(err.message, 'error'); }
}

function showStockAlerts() {
  try {
    var alerts = window.__mock.getLowStockAlerts(state.vendor.id);
    var body = document.getElementById('stockAlertsBody');
    if (!alerts || alerts.length === 0) {
      body.innerHTML = '<div class="empty-state"><div class="empty-icon">✅</div><h3>لا توجد تنبيهات</h3><p>جميع المنتجات متوفرة بالكمية الكافية</p></div>';
    } else {
      body.innerHTML = '';
      for (var i = 0; i < alerts.length; i++) {
        var a = alerts[i];
        var p = window.__mock.getProduct(a.productId);
        var pName = p ? p.nameAr : '---';
        body.innerHTML += '<div class="stock-alert-item"><span class="alert-name">⚠️ ' + pName + '</span><span class="alert-qty">متبقي: ' + a.quantity + ' (حد: ' + a.minAlert + ')</span></div>';
      }
    }
    document.getElementById('stockAlertsModal').classList.add('active');
  } catch (err) { toast(err.message, 'error'); }
}

// ==== REPORTS & CHARTS ====
function loadReports() {
  try {
    var data = window.__mock.getReportData(state.vendor.id);
    var chart = window.__mock.getChartData(state.vendor.id);

    document.getElementById('reportAvgOrder').textContent = data.summary.averageOrderValue.toLocaleString() + ' SAR';
    document.getElementById('reportCompleted').textContent = data.summary.completedOrders;
    document.getElementById('reportPending').textContent = data.summary.pendingOrders;
    document.getElementById('reportRevenue').textContent = data.summary.totalRevenue.toLocaleString() + ' SAR';

    // Top products
    var tp = document.getElementById('topProductsBody');
    if (data.topProducts && data.topProducts.length > 0) {
      tp.innerHTML = '';
      for (var i = 0; i < data.topProducts.length; i++) {
        var p = data.topProducts[i];
        var price = p.pricingTiers && p.pricingTiers[0] ? p.pricingTiers[0].unitPrice : 0;
        tp.innerHTML += '<div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--border-light)"><span style="font-weight:600">' + (i + 1) + '. ' + p.nameAr + '</span><span style="font-weight:700;color:var(--primary)">' + Number(price).toLocaleString() + ' SAR</span></div>';
      }
    } else {
      tp.innerHTML = '<div class="empty-state"><h3>لا توجد منتجات</h3></div>';
    }

    // Chart (pure CSS bars)
    drawSalesChart(chart.labels, chart.values);
  } catch (err) { toast(err.message, 'error'); }
}

function drawSalesChart(labels, values) {
  var container = document.getElementById('salesChartContainer');
  if (!container) return;
  var max = Math.max.apply(null, values) || 1;
  var html = '';
  for (var i = 0; i < labels.length; i++) {
    var pct = Math.round((values[i] / max) * 100);
    html += '<div class="chart-bar-row">' +
      '<div class="chart-bar-label">' + labels[i] + '</div>' +
      '<div class="chart-bar-track"><div class="chart-bar-fill" style="width:' + pct + '%">' + pct + '%</div></div>' +
      '<div class="chart-bar-value">' + Number(values[i]).toLocaleString() + ' SAR</div>' +
      '</div>';
  }
  container.innerHTML = html;
}

// ==== SUBSCRIPTIONS ====
function loadSubscription() {
  try {
    var sub = window.__mock.getSubscription(state.vendor.id);
    var plans = window.__mock.getPlans();
    var banner = document.getElementById('currentPlanBanner');
    var container = document.getElementById('plansContainer');

    if (sub) {
      var planNames = { basic: 'المجاني', premium: 'المتقدم', enterprise: 'المؤسسات' };
      var bgGrad = sub.plan === 'premium' ? 'var(--gradient-primary)' : sub.plan === 'enterprise' ? 'var(--gradient-purple)' : 'linear-gradient(135deg, var(--gray-600), var(--gray-800))';
      banner.innerHTML =
        '<div class="welcome-banner" style="background:' + bgGrad + ';margin-bottom:0">' +
        '<h2>' + (planNames[sub.plan] || sub.plan) + '</h2>' +
        '<p>' + (sub.price > 0 ? sub.price + ' SAR/شهر' : 'مجاني') + ' · ' + (sub.status === 'active' ? '✅ نشط' : '❌ ملغي') + '</p>' +
        '</div>';
    } else {
      banner.innerHTML = '<div style="padding:20px;background:var(--surface);border:2px dashed var(--border);border-radius:var(--radius);text-align:center;color:var(--text-secondary)">اختر باقة للبدء</div>';
    }

    container.innerHTML = '';
    for (var i = 0; i < plans.length; i++) {
      var plan = plans[i];
      var isCurrent = sub && sub.plan === plan.id;
      var cardClass = 'plan-card' + (plan.popular ? ' popular' : '') + (isCurrent ? ' current' : '');
      container.innerHTML += '<div class="' + cardClass + '">' +
        (isCurrent && !plan.popular ? '<div style="background:var(--primary);color:#fff;text-align:center;font-size:12px;font-weight:700;padding:6px;border-radius:0 0 var(--radius-sm) var(--radius-sm)">باقتك الحالية</div>' : '') +
        '<div class="plan-name">' + plan.nameAr + '</div>' +
        '<div class="plan-price">' + (plan.price > 0 ? plan.price + '<span>/شهر</span>' : '<span style="font-size:22px;color:var(--text-secondary)">مجاني</span>') + '</div>' +
        '<ul class="plan-features">';
      for (var j = 0; j < plan.features.length; j++) {
        container.innerHTML += '<li><span class="check">✓</span> ' + plan.features[j] + '</li>';
      }
      container.innerHTML += '</ul>' +
        (isCurrent ? '<button class="btn btn-outline btn-block" disabled>الباقة الحالية</button>' :
          '<button class="btn ' + (plan.popular ? 'btn-primary' : 'btn-outline') + ' btn-block" onclick="subscribe(\'' + plan.id + '\')">' + (plan.price > 0 ? 'اشترك الآن' : 'ابدأ مجاناً') + '</button>') +
        '</div>';
    }
  } catch (err) { toast(err.message, 'error'); }
}

function subscribe(planId) {
  try {
    var result = window.__mock.subscribe(state.vendor.id, planId);
    if (result.error) { toast(result.error, 'error'); return; }
    toast('✅ تم الاشتراك في الباقة بنجاح');
    loadSubscription();
  } catch (err) { toast(err.message, 'error'); }
}

function changePlan() {
  var plansContainer = document.getElementById('plansContainer');
  plansContainer.scrollIntoView({ behavior: 'smooth' });
}

// ==== EXPORTS ====
function exportPDF() {
  toast('📄 تم تصدير التقرير كـ PDF', 'success');
}

function exportExcel() {
  toast('📊 تم تصدير التقرير كـ Excel', 'success');
}

// ==== WHATSAPP NOTIFY ====
function sendWhatsAppToCustomer(customerId, customerName) {
  var msg = prompt('أرسل رسالة واتساب إلى ' + customerName + ':', 'مرحباً، تم تحديث طلبكم');
  if (!msg) return;
  try {
    window.__mock.sendWhatsApp(state.vendor.id, customerId, msg);
    toast('✅ تم إرسال الرسالة عبر واتساب', 'success');
  } catch (err) { toast(err.message, 'error'); }
}

document.addEventListener('DOMContentLoaded', function() {
  // Fix stock modal input
  var el = document.getElementById('stockNote');
  if (el) el.placeholder = 'سبب التعديل';
  var el2 = document.getElementById('stockQty');
  if (el2) el2.placeholder = 'الكمية';
});
