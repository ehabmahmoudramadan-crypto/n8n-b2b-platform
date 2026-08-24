export const VENDOR_STATUS = {
  PENDING: 'pending',
  ACTIVE: 'active',
  SUSPENDED: 'suspended',
  REJECTED: 'rejected',
} as const;

export const VENDOR_TIER = {
  BASIC: 'basic',
  PREMIUM: 'premium',
  ENTERPRISE: 'enterprise',
} as const;

export const ORDER_STATUS = {
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  PROCESSING: 'processing',
  SHIPPED: 'shipped',
  DELIVERED: 'delivered',
  CANCELLED: 'cancelled',
  RETURNED: 'returned',
} as const;

export const PAYMENT_STATUS = {
  UNPAID: 'unpaid',
  PAID: 'paid',
  REFUNDED: 'refunded',
  FAILED: 'failed',
} as const;

export const PAYMENT_TERMS = {
  NET15: 'net15',
  NET30: 'net30',
  NET60: 'net60',
  PREPAID: 'prepaid',
} as const;

export const COMMISSION_DEFAULTS = {
  BASIC: 2.00,
  PREMIUM: 1.50,
  ENTERPRISE: 0.75,
} as const;

export const N8N_WEBHOOK_EVENTS = {
  ORDER_CREATED: 'order.created',
  ORDER_CONFIRMED: 'order.confirmed',
  ORDER_SHIPPED: 'order.shipped',
  ORDER_DELIVERED: 'order.delivered',
  PAYMENT_RECEIVED: 'payment.received',
  VENDOR_ONBOARDED: 'vendor.onboarded',
  INVOICE_ISSUED: 'invoice.issued',
} as const;
