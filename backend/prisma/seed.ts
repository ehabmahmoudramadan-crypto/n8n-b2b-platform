import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('[SEED] Starting database seed...');

  const platform = await prisma.platform.upsert({
    where: { slug: 'b2b-marketplace' },
    update: {},
    create: {
      name: 'B2B Multi-Vendor Marketplace',
      slug: 'b2b-marketplace',
      domain: 'localhost',
      settings: {
        currency: 'SAR',
        locale: 'ar-SA',
        timezone: 'Asia/Riyadh',
        taxRate: 15,
        commissionDefaults: { basic: 2, premium: 1.5, enterprise: 0.75 },
      },
    },
  });
  console.log(`[SEED] Platform created: ${platform.name}`);

  const passwordHash = await bcrypt.hash('Admin@123', 12);

  const vendor = await prisma.vendor.upsert({
    where: { email: 'vendor@demo.com' },
    update: {},
    create: {
      platformId: platform.id,
      companyName: 'الشركة التقنية للتجارة',
      email: 'vendor@demo.com',
      commercialRegistration: 'CR1234567890',
      taxNumber: 'TX310987654321',
      phone: '+966500000001',
      status: 'active',
      tier: 'premium',
      commissionRate: 1.50,
      apiKey: 'vnd_demo_api_key_0001',
      webhookSecret: 'whsec_demo_secret_0001',
      settings: {
        notifyOnOrder: true,
        autoConfirmOrders: false,
        shippingProviders: ['SMSA', 'Aramex'],
      },
    },
  });
  console.log(`[SEED] Vendor created: ${vendor.companyName}`);

  await prisma.vendorUser.upsert({
    where: { vendorId_email: { vendorId: vendor.id, email: 'admin@vendor.com' } },
    update: {},
    create: {
      vendorId: vendor.id,
      email: 'admin@vendor.com',
      passwordHash,
      fullName: 'أحمد المدير',
      role: 'admin',
      permissions: ['*'],
    },
  });

  const customer = await prisma.customer.upsert({
    where: { vendorId_email: { vendorId: vendor.id, email: 'buyer@company.com' } },
    update: {},
    create: {
      vendorId: vendor.id,
      companyName: 'مؤسسة البيع بالتجزئة',
      email: 'buyer@company.com',
      phone: '+966500000002',
      taxNumber: 'TX310987654322',
      creditLimit: 500000,
      paymentTerms: 'net30',
      priceTier: 'wholesale',
    },
  });
  console.log(`[SEED] Customer created: ${customer.companyName}`);

  const category = await prisma.category.upsert({
    where: { id: '00000000-0000-0000-0000-000000000001' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000001',
      platformId: platform.id,
      vendorId: vendor.id,
      nameAr: 'إلكترونيات',
      nameEn: 'Electronics',
      slug: 'electronics',
      icon: 'tv',
    },
  });

  const product1 = await prisma.product.upsert({
    where: { sku: 'TECH-LAP-001' },
    update: {},
    create: {
      vendorId: vendor.id,
      categoryId: category.id,
      sku: 'TECH-LAP-001',
      nameAr: 'لابتوب احترافي ProBook X1',
      nameEn: 'Professional Laptop ProBook X1',
      descriptionAr: 'لابتوب عالي الأداء للشركات، معالج i7، رام 32GB',
      images: ['https://placehold.co/600x400?text=Laptop'],
      attributes: { brand: 'TechPro', processor: 'i7', ram: '32GB', storage: '1TB SSD' },
      variants: [
        { color: 'فضي', sku: 'TECH-LAP-001-S', price: 5999 },
        { color: 'أسود', sku: 'TECH-LAP-001-B', price: 6199 },
      ],
      unit: 'piece',
      minOrderQty: 5,
      pricingTiers: {
        createMany: {
          data: [
            { tierName: 'قطاعي', minQty: 1, maxQty: 10, unitPrice: 6500, currency: 'SAR' },
            { tierName: 'جملة', minQty: 11, maxQty: 50, unitPrice: 5999, currency: 'SAR' },
            { tierName: 'تجزئة', minQty: 51, maxQty: null, unitPrice: 5499, currency: 'SAR' },
          ],
        },
      },
    },
  });
  console.log(`[SEED] Product created: ${product1.nameAr}`);

  console.log('[SEED] Seed completed successfully!');
  console.log('\n=== Demo Accounts ===');
  console.log('Vendor Admin: admin@vendor.com / Admin@123');
  console.log('API Key: vnd_demo_api_key_0001');
  console.log('=====================\n');
}

main()
  .catch((e) => {
    console.error('[SEED] Error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
