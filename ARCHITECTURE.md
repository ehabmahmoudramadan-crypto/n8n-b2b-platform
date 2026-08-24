# Architecture: Multi-Vendor B2B Platform on n8n

## Overview
```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│   Vendor Portal │────▶│   Backend API    │────▶│   PostgreSQL    │
│  (React/Vue)    │     │  (Express/Prisma)│     │   (Multi-tenant)│
└─────────────────┘     └────────┬─────────┘     └─────────────────┘
                                 │
                    ┌────────────┴────────────┐
                    │                         │
            ┌───────▼──────┐          ┌───────▼──────┐
            │  n8n Platform│          │  n8n Workers │
            │  (Orchestr)  │          │  (Per Vendor)│
            └───────┬──────┘          └───────┬──────┘
                    │                         │
            ┌───────▼─────────────────────────▼──────┐
            │         Redis (Queue/Cache)             │
            └─────────────────────────────────────────┘
```

## Multi-Tenancy Strategy
- **Database Level**: Each vendor_id scopes all rows (schema-per-tenant or shared DB with tenant isolation)
- **API Level**: JWT + `tenantGuard` middleware enforce vendor isolation
- **n8n Level**: Each vendor gets a dedicated webhook URL + API key
- **Worker Level**: Vendor workflows run on isolated n8n workers

## Data Flow
```
Vendor creates order
  → POST /api/v1/orders (JWT auth, tenantGuard)
  → Prisma saves to PostgreSQL
  → n8n webhook triggered (triggerVendorWorkflow)
  → n8n processes: email, invoice, SMS, inventory update
  → n8n calls back to API (webhooks/callback)
  → API updates order status
```

## Key Components

### 1. Backend API (Express + Prisma)
- `src/middleware/auth.ts` - JWT + API key + tenant isolation
- `src/middleware/errorHandler.ts` - Unified error handling
- `src/services/n8n.service.ts` - Webhook triggers to n8n
- `src/routes/` - RESTful endpoints for all entities

### 2. n8n Workflows
- `vendor-onboarding.json` - New vendor registration pipeline
- `order-processing.json` - Order lifecycle automation
- `invoice-automation.json` - PDF + email invoice generation

### 3. Database
- 14 tables covering vendors, products, customers, orders, invoices
- Full RLS-ready schema with vendor_id on every entity
- Pricing tiers per product (retail/wholesale/distributor)

## Getting Started

```bash
# 1. Clone and setup
cp .env.example .env
# Edit .env with your values (especially JWT_SECRET & N8N_ENCRYPTION_KEY)

# 2. Start infrastructure
docker compose up -d postgres redis

# 3. Setup database
cd backend
npm install
npx prisma migrate dev --name init
npx prisma db seed

# 4. Start API (dev)
npm run dev

# 5. Start n8n
docker compose up -d n8n-platform

# 6. Import workflows to n8n
# Open http://localhost:5678 → Workflows → Import
# Select files from n8n/workflows/
```

## API Endpoints

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/v1/auth/register | Vendor registration |
| POST | /api/v1/auth/login | Vendor login |
| GET | /api/v1/auth/me | Current user info |

### Vendors
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/v1/vendors | List vendors (admin) |
| GET | /api/v1/vendors/:id | Vendor details |
| PUT | /api/v1/vendors/:id | Update vendor |
| PATCH | /api/v1/vendors/:id/approve | Approve vendor |
| POST | /api/v1/vendors/:id/regenerate-key | New API key |

### Products
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/v1/products | List products (filtered by vendor) |
| GET | /api/v1/products/:id | Product details with pricing |
| POST | /api/v1/products | Create product |
| PUT | /api/v1/products/:id | Update product + pricing tiers |
| DELETE | /api/v1/products/:id | Soft-delete product |

### Orders
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/v1/orders | List orders (scoped to vendor) |
| GET | /api/v1/orders/:id | Order details |
| POST | /api/v1/orders | Create order (triggers n8n) |
| PATCH | /api/v1/orders/:id/status | Update status |

### Customers
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/v1/customers | List customers |
| GET | /api/v1/customers/:id | Customer details |
| POST | /api/v1/customers | Create customer |
| PUT | /api/v1/customers/:id | Update customer |

### Webhooks
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/v1/webhooks/n8n/callback | n8n → API callbacks |
| POST | /api/v1/webhooks/vendor/:id/:event | External → vendor webhooks |

### Settings
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/v1/settings/vendor | Vendor settings |
| PUT | /api/v1/settings/vendor | Update settings |
| GET | /api/v1/settings/dashboard | Dashboard stats |

## n8n Webhook Workflow Integration

Each vendor's n8n workflow receives:
```json
{
  "event": "order.created",
  "payload": { ... order data ... },
  "timestamp": "2026-01-01T00:00:00.000Z"
}
```

Headers:
- `x-vendor-secret`: Vendor's webhook secret
- `x-event`: Event type
- `x-vendor-api-key`: Vendor's API key

## Production Deployment

```bash
# Full stack
docker compose up -d

# Scale workers
docker compose up -d --scale n8n-worker=3

# Monitoring
docker compose logs -f api n8n-platform
```
