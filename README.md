# B2B Multi-Vendor Platform with n8n Automation

منصة تجارة بين الشركات (B2B) متعددة التجار، مبنية على معمارية Multi-Tenant مع تكامل كامل مع **n8n** لأتمتة دورة حياة التاجر والطلبات والفواتير.

## Overview

The platform lets multiple vendors onboard themselves, get approved by the platform owner, manage products and tiered pricing, receive orders from their own customers, and have invoices/notifications handled automatically by n8n workflows.

Every vendor operates in an isolated tenant: JWT-authenticated users only see their own vendors' data, and integrations use per-vendor API keys.

## Features

- Vendor self-registration with pending → active approval flow
- JWT authentication with role-based access control (`superadmin`, `vendor_admin`, `staff`)
- Tenant isolation enforced at the route level
- Products with quantity-based pricing tiers
- Orders with automatic order numbering and invoice generation events
- Customers, RFQs, shipments, payments, reports (frontend modules)
- n8n automations: vendor onboarding, order processing, invoicing, low-stock alerts
- Webhook endpoints protected by a shared secret header
- RTL Arabic dashboard that runs standalone against a mock data layer

## Architecture

See [ARCHITECTURE.md](ARCHITECTURE.md) for the full breakdown.

```
Frontend (HTML/CSS/JS, RTL)      Backend API (Express + Prisma)      Automation (n8n)
┌─────────────────────┐          ┌──────────────────────────┐        ┌──────────────────┐
│ login / register    │  JWT     │ auth · vendors · products│ events │ onboarding       │
│ vendor dashboard    │ ───────► │ orders · customers · ... │ ─────► │ order processing │
│ mock-api fallback   │          │ webhooks (secret header) │ ◄───── │ invoicing        │
└─────────────────────┘          └──────────────────────────┘        └──────────────────┘
                                            │
                          PostgreSQL (app + dedicated n8n DB) + Redis (queue)
```

## Tech Stack

| Layer     | Technology |
|-----------|------------|
| Frontend  | HTML, CSS, Vanilla JS (RTL Arabic) |
| Backend   | Node.js, Express, TypeScript |
| Database  | PostgreSQL + Prisma ORM |
| Queue     | Redis (n8n queue mode) |
| Automation| n8n (main instance + worker) |
| Infra     | Docker Compose |

## Project Structure

```
├── backend/            Express API (routes, middleware, services)
│   ├── prisma/         schema.prisma + seed script (14 tables)
│   └── src/
│       ├── middleware/ jwt auth, tenant guard, api keys, errors
│       ├── routes/     auth, vendors, products, orders, customers...
│       └── services/   n8n event bridge
├── frontend/           RTL dashboard + login (works with mock API)
├── db/init/            Postgres initialization SQL
├── n8n/workflows/      Importable workflow JSONs
└── docker-compose.yml  postgres · redis · n8n main · n8n worker · api
```

## Quick Start

```bash
cp .env.example .env        # then fill in real secrets
docker compose up -d --build
```

Then:

```bash
# apply schema and seed demo data
docker compose exec api npx prisma migrate deploy   # or: npx prisma db push
docker compose exec api npx prisma db seed
```

| Service | URL |
|---------|-----|
| Frontend | open `frontend/index.html` (or any static server) |
| API | http://localhost:3000/api/health |
| n8n | http://localhost:5678 |

**Demo credentials** (after seeding): `admin@vendor.com` / `demo123`

## Environment Variables

Key variables in `.env` (full list in [.env.example](.env.example)):

| Variable | Purpose |
|----------|---------|
| `DATABASE_URL` / `DB_*` | PostgreSQL connection for app and n8n |
| `JWT_SECRET`, `REFRESH_TOKEN_SECRET` | Auth tokens — set strong values |
| `N8N_ENCRYPTION_KEY` | Required by both n8n instances |
| `N8N_CALLBACK_SECRET` | Shared secret sent as `x-webhook-secret` header by n8n callbacks |
| `OWNER_EMAIL`, `OWNER_PASSWORD` | Platform owner seed account |

> Never commit `.env`. The committed `.env.example` contains placeholders only.

## n8n Workflows

Import the JSONs from [`n8n/workflows/`](n8n/workflows/) into your n8n instance:

1. **Vendor Onboarding** — approval emails, provisioning, welcome automation
2. **Order Processing** — validation, fulfillment handoff, notifications
3. **Invoice Generation** — PDF creation and delivery after order completion

Configure callbacks to point at `/api/webhooks/n8n/callback` with the `x-webhook-secret` header matching `N8N_CALLBACK_SECRET`.

## Roadmap

- [ ] Real payments gateway integration
- [ ] Per-vendor subdomains
- [ ] Analytics dashboards
- [ ] Email service provider abstraction

## License

Educational project built for the DEPI program.
