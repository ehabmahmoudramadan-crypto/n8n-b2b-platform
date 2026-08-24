import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../index';
import { authenticate } from '../middleware/auth';

export const settingsRoutes = Router();

function asyncHandler(fn: (req: Request, res: Response, next: NextFunction) => Promise<any>) {
  return (req: Request, res: Response, next: NextFunction) => fn(req, res, next).catch(next);
}

settingsRoutes.get('/vendor', authenticate, asyncHandler(async (req, res) => {
  const vendor = await prisma.vendor.findUnique({
    where: { id: req.user!.vendorId },
    select: {
      id: true,
      companyName: true,
      email: true,
      phone: true,
      website: true,
      logoUrl: true,
      commercialRegistration: true,
      taxNumber: true,
      tier: true,
      commissionRate: true,
      settings: true,
      metadata: true,
      apiKey: true,
      createdAt: true,
    },
  });

  res.json({ status: 'success', data: vendor });
}));

settingsRoutes.put('/vendor', authenticate, asyncHandler(async (req, res) => {
  const allowed = ['companyName', 'phone', 'website', 'logoUrl', 'commercialRegistration', 'taxNumber', 'settings', 'metadata'];

  const data: any = {};
  for (const key of allowed) {
    if (req.body[key] !== undefined) data[key] = req.body[key];
  }

  const vendor = await prisma.vendor.update({
    where: { id: req.user!.vendorId },
    data,
    select: { id: true, companyName: true, settings: true },
  });

  res.json({ status: 'success', data: vendor });
}));

settingsRoutes.get('/dashboard', authenticate, asyncHandler(async (req, res) => {
  const vendorId = req.user!.vendorId;

  const [ordersCount, productsCount, customersCount, revenue] = await Promise.all([
    prisma.order.count({ where: { vendorId } }),
    prisma.product.count({ where: { vendorId, isActive: true } }),
    prisma.customer.count({ where: { vendorId, status: 'active' } }),
    prisma.order.aggregate({
      where: { vendorId, paymentStatus: 'paid' },
      _sum: { grandTotal: true },
    }),
  ]);

  const recentOrders = await prisma.order.findMany({
    where: { vendorId },
    take: 5,
    orderBy: { createdAt: 'desc' },
    include: { customer: { select: { companyName: true } } },
  });

  res.json({
    status: 'success',
    data: {
      stats: {
        totalOrders: ordersCount,
        totalProducts: productsCount,
        totalCustomers: customersCount,
        totalRevenue: Number(revenue._sum.grandTotal || 0),
      },
      recentOrders,
    },
  });
}));
