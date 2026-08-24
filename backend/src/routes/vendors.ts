import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../index';
import { authenticate, requireRole, tenantGuard } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import { n8nEvents } from '../services/n8n.service';

export const vendorRoutes = Router();

function asyncHandler(fn: (req: Request, res: Response, next: NextFunction) => Promise<any>) {
  return (req: Request, res: Response, next: NextFunction) => fn(req, res, next).catch(next);
}

// Get all vendors (admin only)
vendorRoutes.get('/', authenticate, requireRole('admin', 'superadmin'), asyncHandler(async (req, res) => {
  const { status, page = '1', limit = '20' } = req.query;

  const where: any = {};
  if (status) where.status = status;

  const [vendors, total] = await Promise.all([
    prisma.vendor.findMany({
      where,
      skip: (Number(page) - 1) * Number(limit),
      take: Number(limit),
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        companyName: true,
        email: true,
        phone: true,
        status: true,
        tier: true,
        commissionRate: true,
        createdAt: true,
        _count: { select: { products: true, orders: true, customers: true } },
      },
    }),
    prisma.vendor.count({ where }),
  ]);

  res.json({
    status: 'success',
    data: { vendors, total, page: Number(page), limit: Number(limit) },
  });
}));

// Get single vendor
vendorRoutes.get('/:vendorId', authenticate, tenantGuard, asyncHandler(async (req, res) => {
  const vendor = await prisma.vendor.findUnique({
    where: { id: req.params.vendorId },
    include: {
      _count: { select: { products: true, orders: true, customers: true } },
      users: { select: { id: true, fullName: true, email: true, role: true, isActive: true } },
    },
  });

  if (!vendor) throw new AppError(404, 'Vendor not found', 'VENDOR_NOT_FOUND');

  res.json({ status: 'success', data: vendor });
}));

// Update vendor profile
vendorRoutes.put('/:vendorId', authenticate, tenantGuard, asyncHandler(async (req, res) => {
  const allowed = ['companyName', 'phone', 'website', 'logoUrl', 'settings'];
  const data: any = {};

  for (const key of allowed) {
    if (req.body[key] !== undefined) data[key] = req.body[key];
  }

  const vendor = await prisma.vendor.update({
    where: { id: req.params.vendorId },
    data,
  });

  res.json({ status: 'success', data: vendor });
}));

// Approve vendor (admin)
vendorRoutes.patch('/:vendorId/approve', authenticate, requireRole('superadmin'), asyncHandler(async (req, res) => {
  const { tier = 'basic', commissionRate } = req.body;

  const vendor = await prisma.vendor.update({
    where: { id: req.params.vendorId },
    data: {
      status: 'active',
      tier,
      ...(commissionRate && { commissionRate }),
    },
  });

  // Trigger n8n workflow
  await n8nEvents.onVendorOnboarded(vendor.id, vendor);

  res.json({ status: 'success', data: vendor });
}));

// Suspend vendor (admin)
vendorRoutes.patch('/:vendorId/suspend', authenticate, requireRole('superadmin'), asyncHandler(async (req, res) => {
  const vendor = await prisma.vendor.update({
    where: { id: req.params.vendorId },
    data: { status: 'suspended' },
  });

  res.json({ status: 'success', data: vendor });
}));

// Regenerate API key
vendorRoutes.post('/:vendorId/regenerate-key', authenticate, tenantGuard, asyncHandler(async (req, res) => {
  const { v4: uuid } = await import('uuid');

  const vendor = await prisma.vendor.update({
    where: { id: req.params.vendorId },
    data: {
      apiKey: `vnd_${uuid().replace(/-/g, '')}`,
      webhookSecret: uuid(),
    },
    select: { id: true, apiKey: true, webhookSecret: true },
  });

  res.json({ status: 'success', data: vendor });
}));
