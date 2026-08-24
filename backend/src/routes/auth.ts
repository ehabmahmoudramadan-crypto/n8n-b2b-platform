import { Router, Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../index';
import { AppError } from '../middleware/errorHandler';
import { authenticate } from '../middleware/auth';
import { v4 as uuid } from 'uuid';

export const authRoutes = Router();

function asyncHandler(fn: (req: Request, res: Response, next: NextFunction) => Promise<any>) {
  return (req: Request, res: Response, next: NextFunction) => fn(req, res, next).catch(next);
}

function generateToken(payload: { userId: string; vendorId: string; role: string; tenant: string }) {
  return jwt.sign(payload, process.env.JWT_SECRET!, {
    expiresIn: process.env.JWT_EXPIRES_IN || '24h',
  });
}

// Vendor registration
authRoutes.post('/register', asyncHandler(async (req, res) => {
  const { companyName, email, password, commercialRegistration, taxNumber, phone } = req.body;

  const existing = await prisma.vendor.findUnique({ where: { email } });
  if (existing) throw new AppError(409, 'Email already registered', 'EMAIL_EXISTS');

  const passwordHash = await bcrypt.hash(password, 12);

  const platform = await prisma.platform.findFirst();
  if (!platform) {
    throw new AppError(503, 'Platform not initialized. Run the database seed first.', 'PLATFORM_NOT_INITIALIZED');
  }

  const vendor = await prisma.vendor.create({
    data: {
      platformId: platform.id,
      companyName,
      email,
      commercialRegistration,
      taxNumber,
      phone,
      status: 'pending',
      apiKey: `vnd_${uuid().replace(/-/g, '')}`,
      webhookSecret: uuid(),
    },
  });

  const user = await prisma.vendorUser.create({
    data: {
      vendorId: vendor.id,
      email,
      passwordHash,
      fullName: req.body.fullName || companyName,
      role: 'admin',
      permissions: ['*'],
    },
  });

  const token = generateToken({
    userId: user.id,
    vendorId: vendor.id,
    role: 'admin',
    tenant: vendor.id,
  });

  res.status(201).json({
    status: 'success',
    data: {
      token,
      vendor: {
        id: vendor.id,
        companyName: vendor.companyName,
        email: vendor.email,
        status: vendor.status,
        apiKey: vendor.apiKey,
      },
    },
  });
}));

// Login
authRoutes.post('/login', asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const vendor = await prisma.vendor.findUnique({ where: { email } });
  if (!vendor) throw new AppError(401, 'Invalid credentials', 'INVALID_CREDENTIALS');

  if (vendor.status === 'suspended') {
    throw new AppError(403, 'Account suspended', 'ACCOUNT_SUSPENDED');
  }

  const user = await prisma.vendorUser.findFirst({
    where: { vendorId: vendor.id, email },
  });
  if (!user) throw new AppError(401, 'Invalid credentials', 'INVALID_CREDENTIALS');

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) throw new AppError(401, 'Invalid credentials', 'INVALID_CREDENTIALS');

  await prisma.vendorUser.update({
    where: { id: user.id },
    data: { lastLogin: new Date() },
  });

  const token = generateToken({
    userId: user.id,
    vendorId: vendor.id,
    role: user.role,
    tenant: vendor.id,
  });

  res.json({
    status: 'success',
    data: {
      token,
      vendor: {
        id: vendor.id,
        companyName: vendor.companyName,
        email: vendor.email,
        status: vendor.status,
        tier: vendor.tier,
        logoUrl: vendor.logoUrl,
      },
      user: {
        id: user.id,
        fullName: user.fullName,
        role: user.role,
        permissions: user.permissions,
      },
    },
  });
}));

// Get current user
authRoutes.get('/me', authenticate, asyncHandler(async (req, res) => {
  const user = await prisma.vendorUser.findUnique({
    where: { id: req.user!.userId },
    include: { vendor: true },
  });

  if (!user) throw new AppError(404, 'User not found', 'USER_NOT_FOUND');

  res.json({
    status: 'success',
    data: {
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        permissions: user.permissions,
      },
      vendor: user.vendor,
    },
  });
}));
