// =============================================
// Mock API - Multi-Vendor B2B Platform
// يعمل كامل في المتصفح بدون Backend
// =============================================

(function() {
  const DB_KEY = 'n8n_b2b_db';

  // ---------- Seed Data ----------
  function getSeedData() {
    return {
      vendors: [
        {
          id: 'vnd-001', platformId: 'plat-001',
          companyName: 'الشركة التقنية للتجارة',
          email: 'admin@vendor.com',
          commercialRegistration: 'CR1234567890',
          taxNumber: 'TX310987654321',
          phone: '+966500000001',
          website: 'https://tech-vendor.com', logoUrl: '',
          status: 'active', tier: 'premium',
          settings: { notifyOnOrder: true, autoConfirmOrders: false },
          metadata: {},
          apiKey: 'vnd_demo_api_key_0001',
          webhookSecret: 'whsec_demo_secret_0001',
          commissionRate: 1.50,
          createdAt: '2025-06-01T00:00:00Z',
        },
        {
          id: 'vnd-002', platformId: 'plat-001',
          companyName: 'مؤسسة الأغذية المتنوعة',
          email: 'food@vendor.com',
          status: 'active', tier: 'basic',
          commissionRate: 2.00,
          apiKey: 'vnd_demo_api_key_0002',
          webhookSecret: 'whsec_demo_secret_0002',
          createdAt: '2025-06-15T00:00:00Z',
        },
      ],
      users: [
        { id: 'usr-001', vendorId: 'vnd-001', email: 'admin@vendor.com', password: 'demo123', fullName: 'أحمد المدير', role: 'admin', permissions: ['*'] },
        { id: 'usr-002', vendorId: 'vnd-001', email: 'staff@vendor.com', password: 'demo123', fullName: 'خالد الموظف', role: 'staff', permissions: ['products', 'orders'] },
        { id: 'usr-003', vendorId: 'vnd-002', email: 'food@vendor.com', password: 'demo123', fullName: 'فهد التاجر', role: 'admin', permissions: ['*'] },
      ],
      products: [
        { id: 'prd-001', vendorId: 'vnd-001', nameAr: 'لابتوب احترافي Pro X1', nameEn: 'Professional Laptop Pro X1', sku: 'TECH-LAP-001', descriptionAr: 'لابتوب عالي الأداء للشركات، معالج i7، رام 32GB', images: ['https://placehold.co/200x200/2563eb/white?text=Laptop'], unit: 'piece', minOrderQty: 5, isActive: true, pricingTiers: [{ tierName: 'قطاعي', minQty: 1, maxQty: 10, unitPrice: 6500, currency: 'SAR' }, { tierName: 'جملة', minQty: 11, maxQty: 50, unitPrice: 5999, currency: 'SAR' }, { tierName: 'تجزئة', minQty: 51, maxQty: null, unitPrice: 5499, currency: 'SAR' }], category: { nameAr: 'إلكترونيات', nameEn: 'Electronics', slug: 'electronics' }, createdAt: '2025-06-10T00:00:00Z' },
        { id: 'prd-002', vendorId: 'vnd-001', nameAr: 'شاشة 27 بوصة 4K', nameEn: '27" 4K Monitor', sku: 'TECH-MON-001', descriptionAr: 'شاشة 4K فائقة الوضوح للاستخدام المكتبي', images: ['https://placehold.co/200x200/16a34a/white?text=Monitor'], unit: 'piece', minOrderQty: 3, isActive: true, pricingTiers: [{ tierName: 'قطاعي', minQty: 1, maxQty: 5, unitPrice: 2500, currency: 'SAR' }, { tierName: 'جملة', minQty: 6, maxQty: 20, unitPrice: 2200, currency: 'SAR' }], category: { nameAr: 'شاشات', nameEn: 'Monitors' }, createdAt: '2025-06-12T00:00:00Z' },
        { id: 'prd-003', vendorId: 'vnd-001', nameAr: 'ماوس لاسلكي', nameEn: 'Wireless Mouse', sku: 'TECH-MOU-001', descriptionAr: 'ماوس لاسلكي مريح مع بطارية تدوم 6 شهور', images: ['https://placehold.co/200x200/f59e0b/white?text=Mouse'], unit: 'piece', minOrderQty: 10, isActive: true, pricingTiers: [{ tierName: 'قطاعي', minQty: 1, maxQty: 20, unitPrice: 150, currency: 'SAR' }, { tierName: 'جملة', minQty: 21, maxQty: 100, unitPrice: 120, currency: 'SAR' }], category: { nameAr: 'ملحقات', nameEn: 'Accessories' }, createdAt: '2025-06-15T00:00:00Z' },
        { id: 'prd-004', vendorId: 'vnd-001', nameAr: 'طابعة متعددة الوظائف', nameEn: 'Multi-function Printer', sku: 'TECH-PRN-001', descriptionAr: 'طابعة ليزر طباعة ونسخ ومسح ضوئي', images: ['https://placehold.co/200x200/dc2626/white?text=Printer'], unit: 'piece', minOrderQty: 2, isActive: true, pricingTiers: [{ tierName: 'قطاعي', minQty: 1, maxQty: 5, unitPrice: 3200, currency: 'SAR' }], category: { nameAr: 'طابعات', nameEn: 'Printers' }, createdAt: '2025-06-18T00:00:00Z' },
      ],
      customers: [
        { id: 'cust-001', vendorId: 'vnd-001', companyName: 'مؤسسة البيع بالتجزئة', email: 'buyer@retail.com', phone: '+966500000010', taxNumber: 'TX310987654322', creditLimit: 500000, paymentTerms: 'net30', priceTier: 'wholesale', status: 'active', _count: { orders: 3 }, createdAt: '2025-06-05T00:00:00Z' },
        { id: 'cust-002', vendorId: 'vnd-001', companyName: 'شركة التقنيات الحديثة', email: 'info@tech-co.com', phone: '+966500000011', taxNumber: 'TX310987654323', creditLimit: 250000, paymentTerms: 'net15', priceTier: 'retail', status: 'active', _count: { orders: 1 }, createdAt: '2025-06-20T00:00:00Z' },
        { id: 'cust-003', vendorId: 'vnd-001', companyName: 'متجر الإلكترونيات السعودي', email: 'sales@saudi-elec.com', phone: '+966500000012', creditLimit: 1000000, paymentTerms: 'net60', priceTier: 'distributor', status: 'active', _count: { orders: 0 }, createdAt: '2025-06-25T00:00:00Z' },
      ],
      orders: [
        { id: 'ord-001', orderNumber: 'ORD-A1B2C3', vendorId: 'vnd-001', customerId: 'cust-001', status: 'shipped', subtotal: 32495, grandTotal: 37369, currency: 'SAR', paymentStatus: 'paid', paymentMethod: 'تحويل بنكي', items: [{ nameAr: 'لابتوب احترافي Pro X1', quantity: 5, unitPrice: 5499, totalPrice: 27495 }, { nameAr: 'ماوس لاسلكي', quantity: 50, unitPrice: 100, totalPrice: 5000 }], customer: { companyName: 'مؤسسة البيع بالتجزئة' }, createdAt: '2026-06-25T10:30:00Z' },
        { id: 'ord-002', orderNumber: 'ORD-D4E5F6', vendorId: 'vnd-001', customerId: 'cust-002', status: 'pending', subtotal: 2500, grandTotal: 2875, currency: 'SAR', paymentStatus: 'unpaid', items: [{ nameAr: 'شاشة 27 بوصة 4K', quantity: 1, unitPrice: 2500, totalPrice: 2500 }], customer: { companyName: 'شركة التقنيات الحديثة' }, createdAt: '2026-06-28T14:00:00Z' },
        { id: 'ord-003', orderNumber: 'ORD-G7H8I9', vendorId: 'vnd-001', customerId: 'cust-001', status: 'delivered', subtotal: 6400, grandTotal: 7360, currency: 'SAR', paymentStatus: 'paid', items: [{ nameAr: 'طابعة متعددة الوظائف', quantity: 2, unitPrice: 3200, totalPrice: 6400 }], customer: { companyName: 'مؤسسة البيع بالتجزئة' }, createdAt: '2026-06-20T09:00:00Z' },
      ],
    };
  }

  function getDB() {
    try {
      const raw = localStorage.getItem(DB_KEY);
      if (raw) return JSON.parse(raw);
    } catch(e) {}
    const seed = getSeedData();
    localStorage.setItem(DB_KEY, JSON.stringify(seed));
    return seed;
  }

  function saveDB(db) {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  }

  // ========== SIMPLE MOCK SERVER ==========
  window.__mock = {
    db: getDB(),
    saveDB: function() { saveDB(this.db); },

    login: function(email, password) {
      const vendor = this.db.vendors.find(v => v.email === email);
      if (!vendor) return { error: 'البريد أو كلمة المرور غير صحيحة' };
      const user = this.db.users.find(u => u.vendorId === vendor.id && u.email === email);
      if (!user || password !== 'demo123') return { error: 'البريد أو كلمة المرور غير صحيحة' };
      if (vendor.status === 'suspended') return { error: 'الحساب موقوف' };

      const token = 'mock_' + vendor.id + '_' + user.id + '_' + Date.now();
      return {
        token: token,
        vendor: { id: vendor.id, companyName: vendor.companyName, email: vendor.email, status: vendor.status, tier: vendor.tier, logoUrl: vendor.logoUrl, apiKey: vendor.apiKey },
        user: { id: user.id, fullName: user.fullName, role: user.role, permissions: user.permissions },
      };
    },

    register: function(data) {
      if (this.db.vendors.find(v => v.email === data.email)) return { error: 'البريد مسجل مسبقاً' };
      const vid = 'vnd-' + Date.now();
      const uid = 'usr-' + Date.now();
      const vendor = { id: vid, platformId: 'plat-001', companyName: data.companyName, email: data.email, commercialRegistration: data.commercialRegistration || '', taxNumber: data.taxNumber || '', phone: data.phone || '', website: '', logoUrl: '', status: 'pending', tier: 'basic', settings: {}, metadata: {}, apiKey: 'vnd_' + Math.random().toString(36).substring(2, 10), webhookSecret: 'whsec_' + Math.random().toString(36).substring(2, 10), commissionRate: 2.00, createdAt: new Date().toISOString() };
      const user = { id: uid, vendorId: vid, email: data.email, password: 'demo123', fullName: data.companyName, role: 'admin', permissions: ['*'] };
      this.db.vendors.push(vendor);
      this.db.users.push(user);
      this.saveDB();
      return { token: 'mock_' + vid + '_' + uid + '_' + Date.now(), vendor: { id: vid, companyName: vendor.companyName, email: vendor.email, status: vendor.status }, user: { id: uid, fullName: user.fullName, role: 'admin' } };
    },

    getDashboard: function(vendorId) {
      const vOrders = this.db.orders.filter(o => o.vendorId === vendorId);
      const vProducts = this.db.products.filter(p => p.vendorId === vendorId);
      const vCustomers = this.db.customers.filter(c => c.vendorId === vendorId);
      const paid = vOrders.filter(o => o.paymentStatus === 'paid');
      const revenue = paid.reduce((s, o) => s + Number(o.grandTotal), 0);
      return {
        stats: { totalOrders: vOrders.length, totalProducts: vProducts.filter(p => p.isActive).length, totalCustomers: vCustomers.filter(c => c.status === 'active').length, totalRevenue: revenue },
        recentOrders: vOrders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5),
      };
    },

    getVendor: function(vendorId) {
      return this.db.vendors.find(v => v.id === vendorId);
    },

    updateVendor: function(vendorId, data) {
      const v = this.db.vendors.find(x => x.id === vendorId);
      if (!v) return null;
      Object.assign(v, data);
      this.saveDB();
      return v;
    },

    listProducts: function(vendorId, query) {
      let items = this.db.products.filter(p => p.vendorId === vendorId);
      if (query.search) items = items.filter(p => (p.nameAr || '').includes(query.search) || (p.nameEn || '').includes(query.search) || (p.sku || '').includes(query.search));
      const page = parseInt(query.page || '1'), limit = parseInt(query.limit || '10');
      return { products: items.slice((page-1)*limit, page*limit), total: items.length, page, limit };
    },

    getProduct: function(id) {
      return this.db.products.find(p => p.id === id);
    },

    createProduct: function(vendorId, data) {
      const p = { id: 'prd-' + Date.now(), vendorId, ...data, isActive: true, createdAt: new Date().toISOString(), images: data.images || ['https://placehold.co/200x200/2563eb/white?text=New'], category: data.category || { nameAr: 'عام', nameEn: 'General' } };
      this.db.products.push(p);
      this.saveDB();
      return p;
    },

    updateProduct: function(id, data) {
      const idx = this.db.products.findIndex(p => p.id === id);
      if (idx === -1) return null;
      Object.assign(this.db.products[idx], data);
      this.saveDB();
      return this.db.products[idx];
    },

    listOrders: function(vendorId, query) {
      let items = this.db.orders.filter(o => o.vendorId === vendorId);
      if (query.status) items = items.filter(o => o.status === query.status);
      const page = parseInt(query.page || '1'), limit = parseInt(query.limit || '10');
      return { orders: items.slice((page-1)*limit, page*limit), total: items.length, page, limit };
    },

    getOrder: function(id) {
      const o = this.db.orders.find(x => x.id === id);
      if (!o) return null;
      const c = this.db.customers.find(x => x.id === o.customerId);
      const v = this.db.vendors.find(x => x.id === o.vendorId);
      return { ...o, customer: c, vendor: v };
    },

    updateOrderStatus: function(id, status) {
      const o = this.db.orders.find(x => x.id === id);
      if (!o) return null;
      if (status.status) o.status = status.status;
      if (status.paymentStatus) o.paymentStatus = status.paymentStatus;
      this.saveDB();
      return o;
    },

    listCustomers: function(vendorId, query) {
      let items = this.db.customers.filter(c => c.vendorId === vendorId);
      if (query.search) items = items.filter(c => (c.companyName||'').includes(query.search) || (c.email||'').includes(query.search));
      const page = parseInt(query.page || '1'), limit = parseInt(query.limit || '10');
      return { customers: items.slice((page-1)*limit, page*limit), total: items.length, page, limit };
    },

    getCustomer: function(id) {
      const c = this.db.customers.find(x => x.id === id);
      if (!c) return null;
      const orders = this.db.orders.filter(o => o.customerId === id);
      return { ...c, orders, addresses: [] };
    },

    createCustomer: function(vendorId, data) {
      const existing = this.db.customers.find(c => c.vendorId === vendorId && c.email === data.email);
      if (existing) return { error: 'العميل موجود مسبقاً' };
      const c = { id: 'cust-' + Date.now(), vendorId, ...data, status: 'active', _count: { orders: 0 }, createdAt: new Date().toISOString() };
      this.db.customers.push(c);
      this.saveDB();
      return c;
    },

    regenerateKey: function(vendorId) {
      const v = this.db.vendors.find(x => x.id === vendorId);
      if (!v) return null;
      v.apiKey = 'vnd_' + Math.random().toString(36).substring(2, 10);
      v.webhookSecret = 'whsec_' + Math.random().toString(36).substring(2, 10);
      this.saveDB();
      return { id: v.id, apiKey: v.apiKey, webhookSecret: v.webhookSecret };
    },
  };

  console.log('[✅ Mock API] جاهز — المنصة تعمل كامل بدون Backend');
  console.log('[✅ Mock API] حسابات تجريبية: admin@vendor.com / demo123');
})();
