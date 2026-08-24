import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../index';
import { authenticate, tenantGuard } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

export const customerRoutes = Router();

function asyncHandler(fn: (req: Request, res: Response, next: NextFunction) => Promise<any>) {
  return (req: Request, res: Response, next: NextFunction) => fn(req, res, next).catch(next);
}

customerRoutes.get('/', authenticate, asyncHandler(async (req, res) => {
  const { search, status, page = '1', limit = '20' } = req.query;

  const where: any = { vendorId: req.user!.vendorId };
  if (status) where.status = status;
  if (search) {
    where.OR = [
      { companyName: { contains: search as string, mode: 'insensitive' } },
      { email: { contains: search as string, mode: 'insensitive' } },
    ];
  }

  const [customers, total] = await Promise.all([
    prisma.customer.findMany({
      where,
      skip: (Number(page) - 1) * Number(limit),
      take: Number(limit),
      include: {
        _count: { select: { orders: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.customer.count({ where }),
  ]);

  res.json({
    status: 'success',
    data: { customers, total, page: Number(page), limit: Number(limit) },
  });
}));

customerRoutes.get('/:customerId', authenticate, asyncHandler(async (req, res) => {
  const customer = await prisma.customer.findFirst({
    where: { id: req.params.customerId, vendorId: req.user!.vendorId },
    include: {
      addresses: true,
      orders: { take: 10, orderBy: { createdAt: 'desc' } },
    },
  });

  if (!customer) throw new AppError(404, 'Customer not found', 'CUSTOMER_NOT_FOUND');

  res.json({ status: 'success', data: customer });
}));

customerRoutes.post('/', authenticate, asyncHandler(async (req, res) => {
  const { companyName, email, phone, taxNumber, creditLimit, paymentTerms, priceTier } = req.body;

  const existing = await prisma.customer.findFirst({
    where: { vendorId: req.user!.vendorId, email },
  });
  if (existing) throw new AppError(409, 'Customer already exists', 'CUSTOMER_EXISTS');

  const customer = await prisma.customer.create({
    data: {
      vendorId: req.user!.vendorId,
      companyName,
      email,
      phone,
      taxNumber,
      creditLimit: creditLimit || 0,
      paymentTerms: paymentTerms || 'net30',
      priceTier: priceTier || 'retail',
    },
  });

  res.status(201).json({ status: 'success', data: customer });
}));

customerRoutes.put('/:customerId', authenticate, asyncHandler(async (req, res) => {
  const allowed = ['companyName', 'email', 'phone', 'taxNumber', 'creditLimit', 'paymentTerms', 'priceTier', 'status'];
  const data: any = {};

  for (const key of allowed) {
    if (req.body[key] !== undefined) data[key] = req.body[key];
  }

  const customer = await prisma.customer.updateMany({
    where: { id: req.params.customerId, vendorId: req.user!.vendorId },
    data,
  });

  if (customer.count === 0) throw new AppError(404, 'Customer not found', 'CUSTOMER_NOT_FOUND');

  res.json({ status: 'success', message: 'Customer updated' });
}));
