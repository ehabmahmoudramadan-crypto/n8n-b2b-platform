// =============================================
// الميزات الإضافية: ZATCA, RFQ, شحن, دفع, مخزون, اشتراكات
// =============================================
(function() {
  if (!window.__mock) return;
  var mock = window.__mock;

  // ---------- SEED DATA إضافي ----------
  function getFeatureSeed() {
    return {
      invoices: [
        { id: 'inv-001', invoiceNumber: 'INV-2026-0001', orderId: 'ord-001', vendorId: 'vnd-001', customerId: 'cust-001', total: 32495, taxAmount: 4874.25, totalWithTax: 37369.25, status: 'paid', dueDate: '2026-07-25', paidAt: '2026-06-25T12:00:00Z', zakatCertificate: true, qrCode: 'https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=ZATCA-INV-0001' },
        { id: 'inv-002', invoiceNumber: 'INV-2026-0002', orderId: 'ord-003', vendorId: 'vnd-001', customerId: 'cust-001', total: 6400, taxAmount: 960, totalWithTax: 7360, status: 'paid', dueDate: '2026-07-20', paidAt: '2026-06-20T12:00:00Z', zakatCertificate: true, qrCode: 'https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=ZATCA-INV-0002' },
      ],
      payments: [
        { id: 'pay-001', orderId: 'ord-001', vendorId: 'vnd-001', amount: 37369.25, method: 'mada', status: 'completed', refId: 'MADA-' + Date.now(), createdAt: '2026-06-25T12:00:00Z' },
        { id: 'pay-002', orderId: 'ord-003', vendorId: 'vnd-001', amount: 7360, method: 'bank_transfer', status: 'completed', refId: 'BNK-' + Date.now(), createdAt: '2026-06-20T12:00:00Z' },
      ],
      rfqs: [
        { id: 'rfq-001', vendorId: 'vnd-001', customerId: 'cust-001', customerName: 'مؤسسة البيع بالتجزئة', items: [{ nameAr: 'لابتوب احترافي Pro X1', quantity: 10 }], status: 'pending', note: 'نريد سعر خاص لـ 10 أجهزة', createdAt: '2026-06-28T08:00:00Z', responses: [] },
        { id: 'rfq-002', vendorId: 'vnd-001', customerId: 'cust-002', customerName: 'شركة التقنيات الحديثة', items: [{ nameAr: 'شاشة 27 بوصة 4K', quantity: 5 }, { nameAr: 'ماوس لاسلكي', quantity: 20 }], status: 'responded', note: 'عرض سعر تجميعي', createdAt: '2026-06-27T10:00:00Z', responses: [{ unitPrice: 2100, notes: 'سعر خاص للشاشة' }, { unitPrice: 95, notes: 'سعر خاص للماوس' }] },
      ],
      shipments: [
        { id: 'shp-001', orderId: 'ord-001', vendorId: 'vnd-001', carrier: 'SMSA', trackingNumber: 'SMSA-2026-0001', status: 'in_transit', estimatedDelivery: '2026-07-02', address: 'الرياض، حي النخيل', createdAt: '2026-06-26T08:00:00Z', events: [{ date: '2026-06-26T08:00:00Z', location: 'مستودع البائع', status: 'picked_up' }, { date: '2026-06-27T14:00:00Z', location: 'مركز فرز الرياض', status: 'in_transit' }] },
        { id: 'shp-002', orderId: 'ord-003', vendorId: 'vnd-001', carrier: 'Aramex', trackingNumber: 'ARMX-2026-0001', status: 'delivered', estimatedDelivery: '2026-06-22', address: 'الرياض، حي العليا', createdAt: '2026-06-20T09:00:00Z', events: [{ date: '2026-06-20T09:00:00Z', location: 'مستودع البائع', status: 'picked_up' }, { date: '2026-06-21T10:00:00Z', location: 'مركز فرز الرياض', status: 'in_transit' }, { date: '2026-06-22T14:00:00Z', location: 'الرياض، حي العليا', status: 'delivered' }] },
      ],
      inventory: [
        { id: 'inv-001', productId: 'prd-001', vendorId: 'vnd-001', quantity: 25, minAlert: 5, location: 'المستودع الرئيسي' },
        { id: 'inv-002', productId: 'prd-002', vendorId: 'vnd-001', quantity: 8, minAlert: 3, location: 'المستودع الرئيسي' },
        { id: 'inv-003', productId: 'prd-003', vendorId: 'vnd-001', quantity: 150, minAlert: 20, location: 'المستودع الرئيسي' },
        { id: 'inv-004', productId: 'prd-004', vendorId: 'vnd-001', quantity: 3, minAlert: 5, location: 'المستودع الرئيسي' },
      ],
      inventoryMovements: [
        { id: 'mov-001', productId: 'prd-001', vendorId: 'vnd-001', type: 'out', quantity: 5, ref: 'ORD-A1B2C3', note: 'طلب ORD-A1B2C3', createdAt: '2026-06-25T10:30:00Z' },
        { id: 'mov-002', productId: 'prd-003', vendorId: 'vnd-001', type: 'out', quantity: 50, ref: 'ORD-A1B2C3', note: 'طلب ORD-A1B2C3', createdAt: '2026-06-25T10:30:00Z' },
        { id: 'mov-003', productId: 'prd-001', vendorId: 'vnd-001', type: 'in', quantity: 30, ref: 'PUR-001', note: 'توريد جديد', createdAt: '2026-06-20T08:00:00Z' },
      ],
      subscriptions: [
        { id: 'sub-001', vendorId: 'vnd-001', plan: 'premium', status: 'active', price: 99, startDate: '2026-01-01', nextBilling: '2026-07-01', features: ['منتجات غير محدودة', 'API', 'تقارير متقدمة', 'شحن متكامل', 'فواتير ضريبية'] },
        { id: 'sub-002', vendorId: 'vnd-002', plan: 'basic', status: 'active', price: 0, startDate: '2026-06-15', nextBilling: null, features: ['20 منتج', '50 طلب/شهر'] },
      ],
      planOptions: [
        { id: 'basic', name: 'Basic', nameAr: 'المجاني', price: 0, period: 'month', features: ['منتجات: 20', 'طلبات/شهر: 50', 'عميل: 10', 'دعم بالبريد'], popular: false },
        { id: 'premium', name: 'Premium', nameAr: 'المتقدم', price: 99, period: 'month', features: ['منتجات: غير محدود', 'طلبات/شهر: غير محدود', 'API + Webhooks', 'تقارير PDF/Excel', 'شحن متكامل', 'فواتير ضريبية ZATCA', 'دعم فوري'], popular: true },
        { id: 'enterprise', name: 'Enterprise', nameAr: 'المؤسسات', price: 299, period: 'month', features: ['كل شيء في Premium', 'n8n workflows حصرية', 'تكامل مخصص', 'مدير حساب', 'SLA 99.9%', 'تدريب الفريق', 'استضافة خاصة'], popular: false },
      ],
      notifications: [
        { id: 'not-001', vendorId: 'vnd-001', type: 'order', title: 'طلب جديد', body: 'طلب ORD-D4E5F6 من شركة التقنيات الحديثة', channel: 'whatsapp', status: 'sent', createdAt: '2026-06-28T14:00:00Z' },
      ],
    };
  }

  // دمج البذور مع الداتا الموجودة
  var seed = getFeatureSeed();
  mock.db.invoices = seed.invoices;
  mock.db.payments = seed.payments;
  mock.db.rfqs = seed.rfqs;
  mock.db.shipments = seed.shipments;
  mock.db.inventory = seed.inventory;
  mock.db.inventoryMovements = seed.inventoryMovements;
  mock.db.subscriptions = seed.subscriptions;
  mock.db.planOptions = seed.planOptions;
  mock.db.notifications = seed.notifications;

  // ========== ZATCA / INVOICES ==========
  mock.getInvoices = function(vendorId) {
    return (this.db.invoices || []).filter(function(i) { return i.vendorId === vendorId; });
  };

  mock.generateInvoice = function(orderId) {
    var order = this.getOrder(orderId);
    if (!order) return null;
    var taxRate = 0.15;
    var taxAmount = order.subtotal * taxRate;
    var totalWithTax = order.subtotal + taxAmount;
    var inv = {
      id: 'inv-' + Date.now(),
      invoiceNumber: 'INV-2026-' + String((this.db.invoices.length + 1)).padStart(4, '0'),
      orderId: order.id,
      vendorId: order.vendorId,
      customerId: order.customerId,
      total: order.subtotal,
      taxAmount: taxAmount,
      totalWithTax: totalWithTax,
      status: 'issued',
      dueDate: new Date(Date.now() + 30*86400000).toISOString().split('T')[0],
      createdAt: new Date().toISOString(),
      zakatCertificate: true,
      qrCode: 'https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=ZATCA-' + (this.db.invoices.length + 1),
    };
    this.db.invoices.push(inv);
    this.saveDB();
    return inv;
  };

  // ========== PAYMENTS ==========
  mock.getPayments = function(vendorId) {
    return (this.db.payments || []).filter(function(p) { return p.vendorId === vendorId; });
  };

  mock.initiatePayment = function(orderId, method) {
    var order = this.getOrder(orderId);
    if (!order) return { error: 'الطلب غير موجود' };
    var pay = {
      id: 'pay-' + Date.now(),
      orderId: order.id,
      vendorId: order.vendorId,
      amount: Number(order.grandTotal),
      method: method || 'mada',
      status: 'completed',
      refId: (method === 'mada' ? 'MADA-' : method === 'stcpay' ? 'STC-' : 'BNK-') + Date.now(),
      createdAt: new Date().toISOString(),
    };
    this.db.payments.push(pay);
    this.updateOrderStatus(order.id, { paymentStatus: 'paid' });
    this.saveDB();
    return pay;
  };

  // ========== SHIPPING ==========
  mock.getShipments = function(vendorId) {
    return (this.db.shipments || []).filter(function(s) { return s.vendorId === vendorId; });
  };

  mock.createShipment = function(orderId, carrier) {
    var order = this.getOrder(orderId);
    if (!order) return { error: 'الطلب غير موجود' };
    var shp = {
      id: 'shp-' + Date.now(),
      orderId: order.id,
      vendorId: order.vendorId,
      carrier: carrier || 'SMSA',
      trackingNumber: (carrier||'SMSA') + '-' + Date.now(),
      status: 'picked_up',
      estimatedDelivery: new Date(Date.now() + 3*86400000).toISOString().split('T')[0],
      address: order.customer ? (order.customer.city || 'الرياض') : 'الرياض',
      createdAt: new Date().toISOString(),
      events: [{ date: new Date().toISOString(), location: 'مستودع البائع', status: 'picked_up' }],
    };
    this.db.shipments.push(shp);
    this.updateOrderStatus(order.id, { status: 'shipped' });
    this.saveDB();
    return shp;
  };

  mock.getCarriers = function() {
    return [
      { id: 'SMSA', name: 'SMSA Express', logo: '📦', estimatedDays: '1-3', supported: true },
      { id: 'Aramex', name: 'Aramex', logo: '🚚', estimatedDays: '2-5', supported: true },
      { id: 'SPL', name: 'البريد السعودي SPL', logo: '🏤', estimatedDays: '3-7', supported: true },
    ];
  };

  // ========== RFQ ==========
  mock.getRFQs = function(vendorId) {
    return (this.db.rfqs || []).filter(function(r) { return r.vendorId === vendorId; });
  };

  mock.respondRFQ = function(rfqId, responses) {
    var rfq = (this.db.rfqs || []).find(function(r) { return r.id === rfqId; });
    if (!rfq) return { error: 'غير موجود' };
    rfq.responses = responses;
    rfq.status = 'responded';
    this.saveDB();
    return rfq;
  };

  mock.convertRFQtoOrder = function(rfqId) {
    var rfq = (this.db.rfqs || []).find(function(r) { return r.id === rfqId; });
    if (!rfq) return { error: 'غير موجود' };
    var subtotal = 0;
    var items = [];
    for (var i = 0; i < rfq.items.length; i++) {
      var item = rfq.items[i];
      var res = rfq.responses && rfq.responses[i] ? rfq.responses[i] : { unitPrice: 100 };
      var totalPrice = item.quantity * res.unitPrice;
      subtotal += totalPrice;
      items.push({ nameAr: item.nameAr, quantity: item.quantity, unitPrice: res.unitPrice, totalPrice: totalPrice });
    }
    var order = {
      id: 'ord-' + Date.now(),
      orderNumber: 'ORD-' + Math.random().toString(36).substring(2, 8).toUpperCase(),
      vendorId: rfq.vendorId,
      customerId: rfq.customerId,
      customer: { companyName: rfq.customerName },
      status: 'confirmed',
      subtotal: subtotal,
      grandTotal: subtotal,
      currency: 'SAR',
      paymentStatus: 'unpaid',
      items: items,
      createdAt: new Date().toISOString(),
    };
    this.db.orders.push(order);
    rfq.status = 'converted';
    this.saveDB();
    return order;
  };

  // ========== INVENTORY ==========
  mock.getInventory = function(vendorId) {
    var inv = (this.db.inventory || []).filter(function(i) { return i.vendorId === vendorId; });
    // ربط مع المنتجات
    for (var i = 0; i < inv.length; i++) {
      var p = this.getProduct(inv[i].productId);
      inv[i].product = p || { nameAr: '---' };
    }
    return inv;
  };

  mock.adjustStock = function(productId, quantity, type, ref, note) {
    var item = (this.db.inventory || []).find(function(i) { return i.productId === productId; });
    if (!item) return { error: 'المنتج غير موجود في المخزون' };
    if (type === 'out' && item.quantity < quantity) return { error: 'الكمية غير متوفرة' };
    item.quantity += (type === 'in' ? quantity : -quantity);
    var mov = { id: 'mov-' + Date.now(), productId: productId, vendorId: item.vendorId, type: type, quantity: quantity, ref: ref || '', note: note || '', createdAt: new Date().toISOString() };
    this.db.inventoryMovements.push(mov);
    this.saveDB();
    return { item: item, movement: mov };
  };

  mock.getInventoryMovements = function(vendorId, productId) {
    var movs = (this.db.inventoryMovements || []).filter(function(m) { return m.vendorId === vendorId; });
    if (productId) movs = movs.filter(function(m) { return m.productId === productId; });
    return movs;
  };

  mock.getLowStockAlerts = function(vendorId) {
    return (this.db.inventory || []).filter(function(i) {
      return i.vendorId === vendorId && i.quantity <= i.minAlert;
    });
  };

  // ========== SUBSCRIPTIONS ==========
  mock.getSubscription = function(vendorId) {
    return (this.db.subscriptions || []).find(function(s) { return s.vendorId === vendorId; });
  };

  mock.getPlans = function() {
    return this.db.planOptions || [];
  };

  mock.subscribe = function(vendorId, planId) {
    var plan = (this.db.planOptions || []).find(function(p) { return p.id === planId; });
    if (!plan) return { error: 'الخطة غير موجودة' };
    var existing = (this.db.subscriptions || []).find(function(s) { return s.vendorId === vendorId; });
    if (existing) {
      existing.plan = planId;
      existing.price = plan.price;
      this.saveDB();
      return existing;
    }
    var sub = {
      id: 'sub-' + Date.now(),
      vendorId: vendorId,
      plan: planId,
      status: 'active',
      price: plan.price,
      startDate: new Date().toISOString().split('T')[0],
      nextBilling: plan.price > 0 ? new Date(Date.now() + 30*86400000).toISOString().split('T')[0] : null,
      features: plan.features,
    };
    this.db.subscriptions.push(sub);
    this.saveDB();
    return sub;
  };

  mock.cancelSubscription = function(vendorId) {
    var sub = (this.db.subscriptions || []).find(function(s) { return s.vendorId === vendorId; });
    if (!sub) return { error: 'لا يوجد اشتراك' };
    sub.status = 'cancelled';
    this.saveDB();
    return sub;
  };

  // ========== WHATSAPP / NOTIFICATIONS ==========
  mock.getNotifications = function(vendorId) {
    return (this.db.notifications || []).filter(function(n) { return n.vendorId === vendorId; });
  };

  mock.sendWhatsApp = function(vendorId, customerId, message) {
    var notif = {
      id: 'not-' + Date.now(),
      vendorId: vendorId,
      customerId: customerId,
      type: 'manual',
      title: 'رسالة واتساب',
      body: message,
      channel: 'whatsapp',
      status: 'sent',
      createdAt: new Date().toISOString(),
    };
    this.db.notifications.push(notif);
    this.saveDB();
    return notif;
  };

  // ========== REPORTS & CHARTS ==========
  mock.getChartData = function(vendorId, period) {
    period = period || 'month';
    var orders = (this.db.orders || []).filter(function(o) { return o.vendorId === vendorId; });
    var now = new Date();
    var months = [];
    var sales = [];
    for (var i = 5; i >= 0; i--) {
      var d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push(d.toLocaleDateString('ar-SA', { month: 'short' }));
      var monthOrders = orders.filter(function(o) {
        var od = new Date(o.createdAt);
        return od.getMonth() === d.getMonth() && od.getFullYear() === d.getFullYear();
      });
      sales.push(monthOrders.reduce(function(s, o) { return s + Number(o.grandTotal); }, 0));
    }
    return { labels: months, values: sales };
  };

  mock.getReportData = function(vendorId) {
    var orders = (this.db.orders || []).filter(function(o) { return o.vendorId === vendorId; });
    var products = (this.db.products || []).filter(function(p) { return p.vendorId === vendorId; });
    var customers = (this.db.customers || []).filter(function(c) { return c.vendorId === vendorId; });
    var paid = orders.filter(function(o) { return o.paymentStatus === 'paid'; });
    var totalRevenue = paid.reduce(function(s, o) { return s + Number(o.grandTotal); }, 0);

    return {
      summary: {
        totalOrders: orders.length,
        completedOrders: orders.filter(function(o) { return o.status === 'delivered'; }).length,
        pendingOrders: orders.filter(function(o) { return o.status === 'pending'; }).length,
        totalRevenue: totalRevenue,
        totalProducts: products.length,
        totalCustomers: customers.length,
        averageOrderValue: orders.length > 0 ? totalRevenue / orders.length : 0,
      },
      topProducts: products.sort(function(a, b) { return (b.pricingTiers && b.pricingTiers[0] ? b.pricingTiers[0].unitPrice : 0) - (a.pricingTiers && a.pricingTiers[0] ? a.pricingTiers[0].unitPrice : 0); }).slice(0, 5),
    };
  };

  console.log('[✅ ميزات إضافية] تم تفعيل 8 ميزات جديدة');
})();
