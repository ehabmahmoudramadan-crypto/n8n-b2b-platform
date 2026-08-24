import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../index';
import { authenticate, tenantGuard } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import { n8nEvents } from '../services/n8n.service';

export const orderRoutes = Router();

function asyncHandler(fn: (req: Request, res: Response, next: NextFunction) => Promise<any>) {
  return (req: Request, res: Response, next: NextFunction) => fn(req, res, next).catch(next);
}

function generateOrderNumber(): string {
  const ts = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `ORD-${ts}-${rand}`;
}

orderRoutes.get('/', authenticate, asyncHandler(async (req, res) => {
  const { status, vendorId, customerId, page = '1', limit = '20' } = req.query;

  const where: any = {};
  if (status) where.status = status;
  if (customerId) where.customerId = customerId;
  if (vendorId) where.vendorId = vendorId;

  if (req.user?.role !== 'superadmin') {
    where.vendorId = req.user!.vendorId;
  }

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      skip: (Number(page) - 1) * Number(limit),
      take: Number(limit),
      include: {
        customer: { select: { companyName: true, email: true } },
        items: true,
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.order.count({ where }),
  ]);

  res.json({
    status: 'success',
    data: { orders, total, page: Number(page), limit: Number(limit) },
  });
}));

orderRoutes.get('/:orderId', authenticate, asyncHandler(async (req, res) => {
  const order = await prisma.order.findUnique({
    where: { id: req.params.orderId },
    include: {
      customer: true,
      items: { include: { product: { select: { nameAr: true, images: true } } } },
      vendor: { select: { id: true, companyName: true } },
      invoices: true,
    },
  });

  if (!order) throw new AppError(404, 'Order not found', 'ORDER_NOT_FOUND');

  if (req.user?.role !== 'superadmin' && order.vendorId !== req.user!.vendorId) {
    throw new AppError(403, 'Access denied to this resource', 'TENANT_MISMATCH');
  }

  res.json({ status: 'success', data: order });
}));

orderRoutes.post('/', authenticate, tenantGuard, asyncHandler(async (req, res) => {
  const { customerId, items, notes, shippingMethod, metadata } = req.body;

  if (!items?.length) throw new AppError(400, 'Order must have items', 'NO_ITEMS');

  const customer = await prisma.customer.findFirst({
    where: { id: customerId, vendorId: req.user!.vendorId },
  });
  if (!customer) throw new AppError(404, 'Customer not found', 'CUSTOMER_NOT_FOUND');

  let subtotal = 0;
  const orderItems = [];

  for (const item of items) {
    const product = await prisma.product.findFirst({
      where: { id: item.productId, vendorId: req.user!.vendorId, isActive: true },
      include: { pricingTiers: { orderBy: { minQty: 'asc' } } },
    });

    if (!product) throw new AppError(404, `Product ${item.productId} not found`, 'PRODUCT_NOT_FOUND');

    let unitPrice = 0;

    if (item.priceTierId) {
      const tier = product.pricingTiers.find(t => t.id === item.priceTierId);
      if (tier) unitPrice = Number(tier.unitPrice);
    }

    if (!unitPrice) {
      const applicableTier = product.pricingTiers
        .filter(t => item.quantity >= Number(t.minQty))
        .sort((a, b) => Number(b.minQty) - Number(a.minQty))[0];

      unitPrice = applicableTier ? Number(applicableTier.unitPrice) : 0;
    }

    const totalPrice = unitPrice * item.quantity;
    subtotal += totalPrice;

    orderItems.push({
      productId: product.id,
      sku: product.sku,
      nameAr: product.nameAr,
      quantity: item.quantity,
      unitPrice,
      totalPrice,
      attributes: item.attributes || {},
    });
  }

  const order = await prisma.order.create({
    data: {
      orderNumber: generateOrderNumber(),
      vendorId: req.user!.vendorId,
      customerId,
      subtotal,
      grandTotal: subtotal,
      notes,
      shippingMethod,
      metadata: metadata || {},
      items: { create: orderItems },
    },
    include: { items: true, customer: true },
  });

  // Trigger n8n workflow
  await n8nEvents.onOrderCreated(order.vendorId, order);

  res.status(201).json({ status: 'success', data: order });
}));

orderRoutes.patch('/:orderId/status', authenticate, asyncHandler(async (req, res) => {
  const { status, paymentStatus } = req.body;

  const updateData: any = {};
  if (status) updateData.status = status;
  if (paymentStatus) updateData.paymentStatus = paymentStatus;

  const order = await prisma.order.update({
    where: { id: req.params.orderId },
    data: updateData,
    include: { items: true, customer: true },
  });

  if (status === 'confirmed') await n8nEvents.onOrderConfirmed(order.vendorId, order);
  if (paymentStatus === 'paid') await n8nEvents.onPaymentReceived(order.vendorId, order);

  res.json({ status: 'success', data: order });
}));
