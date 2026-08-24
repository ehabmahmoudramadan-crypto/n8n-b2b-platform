-- =============================================
-- Multi-Vendor B2B Platform - Database Schema
-- =============================================

-- 1. PLATFORM (n8n instances)
CREATE TABLE IF NOT EXISTS platforms (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    domain VARCHAR(255),
    settings JSONB DEFAULT '{}',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- 2. VENDORS (التجار)
CREATE TABLE IF NOT EXISTS vendors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    platform_id UUID REFERENCES platforms(id) ON DELETE CASCADE,
    company_name VARCHAR(255) NOT NULL,
    commercial_registration VARCHAR(100),
    tax_number VARCHAR(100),
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(50),
    website VARCHAR(255),
    logo_url TEXT,
    status VARCHAR(50) DEFAULT 'pending', -- pending | active | suspended | rejected
    tier VARCHAR(50) DEFAULT 'basic', -- basic | premium | enterprise
    settings JSONB DEFAULT '{}',
    metadata JSONB DEFAULT '{}',
    n8n_workflow_id VARCHAR(255), -- linked n8n workflow for vendor automation
    api_key VARCHAR(255) UNIQUE,
    webhook_secret VARCHAR(255),
    commission_rate DECIMAL(5,2) DEFAULT 0.00,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- 3. VENDOR USERS (موظفي التاجر)
CREATE TABLE IF NOT EXISTS vendor_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    vendor_id UUID REFERENCES vendors(id) ON DELETE CASCADE,
    email VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255),
    role VARCHAR(50) DEFAULT 'admin', -- admin | manager | staff
    is_active BOOLEAN DEFAULT true,
    last_login TIMESTAMP,
    permissions JSONB DEFAULT '[]',
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(vendor_id, email)
);

-- 4. CATEGORIES
CREATE TABLE IF NOT EXISTS categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    platform_id UUID REFERENCES platforms(id) ON DELETE CASCADE,
    vendor_id UUID REFERENCES vendors(id) ON DELETE CASCADE,
    parent_id UUID REFERENCES categories(id),
    name_ar VARCHAR(255),
    name_en VARCHAR(255),
    slug VARCHAR(255),
    icon VARCHAR(255),
    sort_order INT DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW()
);

-- 5. PRODUCTS (المنتجات)
CREATE TABLE IF NOT EXISTS products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    vendor_id UUID REFERENCES vendors(id) ON DELETE CASCADE,
    category_id UUID REFERENCES categories(id),
    sku VARCHAR(100) UNIQUE,
    name_ar VARCHAR(500) NOT NULL,
    name_en VARCHAR(500),
    description_ar TEXT,
    description_en TEXT,
    images JSONB DEFAULT '[]',
    attributes JSONB DEFAULT '{}',
    variants JSONB DEFAULT '[]',
    unit VARCHAR(50) DEFAULT 'piece',
    min_order_qty INT DEFAULT 1,
    max_order_qty INT,
    is_active BOOLEAN DEFAULT true,
    is_featured BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- 6. PRICING (أسعار حسب العميل/الكمية)
CREATE TABLE IF NOT EXISTS pricing_tiers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID REFERENCES products(id) ON DELETE CASCADE,
    tier_name VARCHAR(100) NOT NULL,
    min_qty INT DEFAULT 1,
    max_qty INT,
    unit_price DECIMAL(12,2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'SAR',
    created_at TIMESTAMP DEFAULT NOW()
);

-- 7. CUSTOMERS (المشترين - B2B)
CREATE TABLE IF NOT EXISTS customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    vendor_id UUID REFERENCES vendors(id) ON DELETE CASCADE,
    company_name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(50),
    tax_number VARCHAR(100),
    credit_limit DECIMAL(12,2) DEFAULT 0,
    payment_terms VARCHAR(100) DEFAULT 'net30', -- net15 | net30 | net60 | prepaid
    price_tier VARCHAR(50) DEFAULT 'retail', -- retail | wholesale | distributor
    status VARCHAR(50) DEFAULT 'active',
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(vendor_id, email)
);

-- 8. ADDRESSES
CREATE TABLE IF NOT EXISTS addresses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID REFERENCES customers(id) ON DELETE CASCADE,
    vendor_id UUID REFERENCES vendors(id) ON DELETE CASCADE,
    type VARCHAR(50) DEFAULT 'shipping', -- billing | shipping | both
    label VARCHAR(100),
    street VARCHAR(500),
    city VARCHAR(100),
    state VARCHAR(100),
    postal_code VARCHAR(20),
    country VARCHAR(100) DEFAULT 'Saudi Arabia',
    phone VARCHAR(50),
    is_default BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT NOW()
);

-- 9. ORDERS (الطلبات)
CREATE TABLE IF NOT EXISTS orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_number VARCHAR(50) UNIQUE NOT NULL,
    vendor_id UUID REFERENCES vendors(id) ON DELETE CASCADE,
    customer_id UUID REFERENCES customers(id),
    status VARCHAR(50) DEFAULT 'pending', -- pending | confirmed | processing | shipped | delivered | cancelled | returned
    subtotal DECIMAL(12,2) NOT NULL,
    discount_total DECIMAL(12,2) DEFAULT 0,
    tax_total DECIMAL(12,2) DEFAULT 0,
    shipping_total DECIMAL(12,2) DEFAULT 0,
    grand_total DECIMAL(12,2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'SAR',
    payment_status VARCHAR(50) DEFAULT 'unpaid',
    payment_method VARCHAR(100),
    payment_ref VARCHAR(255),
    shipping_method VARCHAR(100),
    notes TEXT,
    metadata JSONB DEFAULT '{}',
    n8n_webhook_triggered BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- 10. ORDER ITEMS
CREATE TABLE IF NOT EXISTS order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
    product_id UUID REFERENCES products(id),
    sku VARCHAR(100),
    name_ar VARCHAR(500),
    quantity INT NOT NULL,
    unit_price DECIMAL(12,2) NOT NULL,
    total_price DECIMAL(12,2) NOT NULL,
    attributes JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT NOW()
);

-- 11. INVOICES (الفواتير)
CREATE TABLE IF NOT EXISTS invoices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_number VARCHAR(50) UNIQUE NOT NULL,
    order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
    vendor_id UUID REFERENCES vendors(id) ON DELETE CASCADE,
    customer_id UUID REFERENCES customers(id),
    total DECIMAL(12,2) NOT NULL,
    tax_amount DECIMAL(12,2) DEFAULT 0,
    total_with_tax DECIMAL(12,2) NOT NULL,
    status VARCHAR(50) DEFAULT 'draft', -- draft | issued | paid | overdue | cancelled
    due_date DATE,
    paid_at TIMESTAMP,
    zakat_certificate BOOLEAN DEFAULT false,
    invoice_url TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

-- 12. WORKFLOW LOGS (n8n execution tracking)
CREATE TABLE IF NOT EXISTS workflow_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    vendor_id UUID REFERENCES vendors(id) ON DELETE CASCADE,
    n8n_execution_id VARCHAR(255),
    workflow_name VARCHAR(255),
    trigger_type VARCHAR(100), -- webhook | schedule | event
    status VARCHAR(50), -- success | failed | running
    input_data JSONB,
    output_data JSONB,
    error_message TEXT,
    execution_time_ms INT,
    created_at TIMESTAMP DEFAULT NOW()
);

-- 13. COMMISSION LOGS
CREATE TABLE IF NOT EXISTS commission_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    vendor_id UUID REFERENCES vendors(id) ON DELETE CASCADE,
    order_id UUID REFERENCES orders(id),
    invoice_id UUID REFERENCES invoices(id),
    commission_rate DECIMAL(5,2),
    commission_amount DECIMAL(12,2),
    status VARCHAR(50) DEFAULT 'pending', -- pending | paid | refunded
    paid_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW()
);

-- 14. NOTIFICATIONS
CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    vendor_id UUID REFERENCES vendors(id) ON DELETE CASCADE,
    customer_id UUID REFERENCES customers(id),
    type VARCHAR(100), -- order_confirmed | payment_received | shipment_delivered | etc
    title VARCHAR(255),
    body TEXT,
    channel VARCHAR(50) DEFAULT 'email', -- email | sms | webhook | in_app
    status VARCHAR(50) DEFAULT 'pending',
    sent_at TIMESTAMP,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT NOW()
);

-- =============================================
-- INDEXES
-- =============================================
CREATE INDEX idx_vendors_platform ON vendors(platform_id);
CREATE INDEX idx_vendors_status ON vendors(status);
CREATE INDEX idx_products_vendor ON products(vendor_id);
CREATE INDEX idx_products_sku ON products(sku);
CREATE INDEX idx_orders_vendor ON orders(vendor_id);
CREATE INDEX idx_orders_customer ON orders(customer_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_date ON orders(created_at);
CREATE INDEX idx_invoices_vendor ON invoices(vendor_id);
CREATE INDEX idx_customers_vendor ON customers(vendor_id);
CREATE INDEX idx_workflow_logs_vendor ON workflow_logs(vendor_id);
CREATE INDEX idx_notifications_vendor ON notifications(vendor_id);
