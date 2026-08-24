import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../index';
import { authenticate, tenantGuard } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

export const productRoutes = Router();

function asyncHandler(fn: (req: Request, res: Response, next: NextFunction) => Promise<any>) {
  return (req: Request, res: Response, next: NextFunction) => fn(req, res, next).catch(next);
}

productRoutes.get('/', authenticate, asyncHandler(async (req, res) => {
  const { vendorId, categoryId, search, page = '1', limit = '20' } = req.query;

  const where: any = { isActive: true };

  if (vendorId) where.vendorId = vendorId;
  if (categoryId) where.categoryId = categoryId;
  if (search) {
    where.OR = [
      { nameAr: { contains: search as string, mode: 'insensitive' } },
      { nameEn: { contains: search as string, mode: 'insensitive' } },
      { sku: { contains: search as string, mode: 'insensitive' } },
    ];
  }

  if (req.user?.role !== 'superadmin') {
    where.vendorId = req.user!.vendorId;
  }

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      skip: (Number(page) - 1) * Number(limit),
      take: Number(limit),
      include: {
        pricingTiers: { orderBy: { minQty: 'asc' } },
        category: { select: { nameAr: true, nameEn: true, slug: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.product.count({ where }),
  ]);

  res.json({
    status: 'success',
    data: { products, total, page: Number(page), limit: Number(limit) },
  });
}));

productRoutes.get('/:productId', authenticate, asyncHandler(async (req, res) => {
  const product = await prisma.product.findUnique({
    where: { id: req.params.productId },
    include: {
      pricingTiers: { orderBy: { minQty: 'asc' } },
      category: { select: { nameAr: true, nameEn: true } },
      vendor: { select: { id: true, companyName: true, logoUrl: true } },
    },
  });

  if (!product) throw new AppError(404, 'Product not found', 'PRODUCT_NOT_FOUND');

  res.json({ status: 'success', data: product });
}));

productRoutes.post('/', authenticate, tenantGuard, asyncHandler(async (req, res) => {
  const { sku, nameAr, nameEn, descriptionAr, descriptionEn, categoryId, unit, minOrderQty, images, attributes, variants, pricingTiers } = req.body;

  const product = await prisma.product.create({
    data: {
      vendorId: req.user!.vendorId,
      sku,
      nameAr,
      nameEn,
      descriptionAr,
      descriptionEn,
      categoryId,
      unit,
      minOrderQty: minOrderQty || 1,
      images: images || [],
      attributes: attributes || {},
      variants: variants || [],
      pricingTiers: pricingTiers ? {
        createMany: { data: pricingTiers },
      } : undefined,
    },
    include: { pricingTiers: true },
  });

  res.status(201).json({ status: 'success', data: product });
}));

productRoutes.put('/:productId', authenticate, tenantGuard, asyncHandler(async (req, res) => {
  const existing = await prisma.product.findUnique({ where: { id: req.params.productId } });
  if (!existing) throw new AppError(404, 'Product not found', 'PRODUCT_NOT_FOUND');
  if (existing.vendorId !== req.user!.vendorId) throw new AppError(403, 'Forbidden', 'FORBIDDEN');

  const { pricingTiers, ...fields } = req.body;

  const product = await prisma.product.update({
    where: { id: req.params.productId },
    data: {
      ...fields,
      ...(pricingTiers && {
        pricingTiers: {
          deleteMany: {},
          createMany: { data: pricingTiers },
        },
      }),
    },
    include: { pricingTiers: true },
  });

  res.json({ status: 'success', data: product });
}));

productRoutes.delete('/:productId', authenticate, tenantGuard, asyncHandler(async (req, res) => {
  const existing = await prisma.product.findUnique({ where: { id: req.params.productId } });
  if (!existing) throw new AppError(404, 'Product not found', 'PRODUCT_NOT_FOUND');
  if (existing.vendorId !== req.user!.vendorId) throw new AppError(403, 'Forbidden', 'FORBIDDEN');

  await prisma.product.update({
    where: { id: req.params.productId },
    data: { isActive: false },
  });

  res.json({ status: 'success', message: 'Product deactivated' });
}));
