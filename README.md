# FITNEX PRO — Multi-Tenant Gym Management SaaS Platform (MERN Stack)

**Tagline:** *BUILD YOUR STRONGEST SELF.*

FITNEX PRO is a production-oriented, multi-tenant Gym & Fitness Studio Management SaaS platform built with the **MERN stack** (MongoDB/Mongoose, Express.js, React 19, Node.js/TypeScript). It cleanly separates the **public fitness brand website**, **Express REST API backend**, and **role-based operational workspaces** (Super Admin, Gym Owner, Receptionist, Trainer/Dietitian, and Member).

All membership plans, PT bookings, invoices, payroll, and analytics default to **USD ($)** while explicitly tracking multi-currency FX metadata (`transactionCurrency`, `transactionAmount`, `exchangeRateToUsd`) for international and Indian payment gateways (Stripe, PayPal, Razorpay, Cashfree).

---

## Architecture & Directory Structure

```text
├── server.ts                         # Express + Vite dev / production static server (port 3000)
├── server/
│   ├── db/store.ts                   # Multi-tenant data layer + atomic local persistence + live USD analytics
│   ├── middleware/auth.ts            # scrypt salted hashing, HMAC-SHA256 JWT, RBAC middleware, rate limiter
│   ├── models/mongooseSchemas.ts     # Mongoose schemas (Gym, Branch, User, MembershipPlan, Payment, Appointment)
│   ├── routes/api.ts                 # Full REST API (/api/docs, /api/public, /api/auth, /api/admin, /api/ai, ...)
│   ├── services/ai.ts                # Server-side @google/genai fitness coach & business analyst
│   └── tests/api.test.ts             # Automated integration, RBAC, FX checkout, and double-booking test suite
├── src/
│   ├── shared/types.ts               # Shared TypeScript domain contracts
│   ├── lib/api.ts                    # Fetch client (in-memory Bearer JWT, USD formatter)
│   ├── frontend/                     # Public luxury fitness website, auth modal, USD/INR checkout modal
│   ├── admin/                        # Gym Owner & Super Admin Console + WorkspaceShell
│   └── portals/                      # Member Portal, Trainer Portal, Receptionist Front Desk
└── docs/
    └── ARCHITECTURE_AND_GUIDES.md    # Cloud deployment, Nginx/SSL, webhooks, WhatsApp, Flutter & Admin guide
```

---

## Quick Start

### 1. Configure Environment Variables
Copy `.env.example` to `.env` and populate your runtime secrets:

```bash
cp .env.example .env
```

Key environment variables:
- `GEMINI_API_KEY` — Server-side Google Gemini API key for AI Fitness Coach and AI Business Analyst.
- `MONGODB_URI` — Optional MongoDB Atlas / self-hosted MongoDB URI. When omitted, FITNEX PRO runs seamlessly on its zero-config atomic local JSON store (`data/fitnex-db.json`).
- `JWT_SECRET` — Cryptographically strong secret for signing session JWTs.
- `DISABLE_DEMO_MODE` — Set to `true` in production to disable demo role switching.

### 2. Install & Run Development Server

```bash
npm install
npm run dev
```

The application and REST API listen on `http://localhost:3000`. OpenAPI/Flutter endpoint metadata is exposed at `GET /api/docs`.

### 3. Build, Lint & Automated Testing

```bash
npm run lint    # TypeScript type-check (tsc --noEmit)
npm run build   # Production frontend bundle (Vite)
npm test        # Automated API integration, RBAC, FX checkout & double-booking tests
```

---

## Role-Based Workspaces

| Role | Workspace Capabilities |
| :--- | :--- |
| **Super Admin / Gym Owner** | Multi-branch USD revenue analytics, peak-hour occupancy charts, configurable USD plan pricing, multi-currency payment & refund ledger, CRM lead pipeline, studio class creator, WhatsApp/Email/SMS broadcast console, equipment maintenance & retail inventory, payroll disbursement, white-label brand customizer, security audit logs, AI Business Analyst. |
| **Receptionist** | Live branch occupancy monitor, instant member QR/code check-in & check-out, walk-in member registration, front-desk USD/cash membership POS, CRM lead follow-ups. |
| **Trainer / Dietitian** | 1-on-1 appointment schedule & completion workflow, workout plan builder, body composition assessments (BMI, body fat %, muscle mass), commission earnings tracker. |
| **Member** | Digital QR fitness passport, membership freeze/resume & USD renewals, concurrency-locked PT/consultation booking, assigned workouts with interactive rest timer, Indian & global food macro/water logger, body progression charts, community challenges & leaderboards, private locker reservations, digital guest pass generator, notifications center, AI Fitness Coach. |

---

## Additional Documentation

See [`docs/ARCHITECTURE_AND_GUIDES.md`](./docs/ARCHITECTURE_AND_GUIDES.md) for:
- Production deployment on DigitalOcean / AWS with PM2, Nginx, and Let's Encrypt SSL
- MongoDB Atlas indexing & automated backup scripts
- Stripe, PayPal, Razorpay, and Cashfree webhook signature verification
- WhatsApp Business Cloud API & Email notification worker integration
- Flutter mobile REST client authentication and booking examples
- Gym Owner & Staff User Manual
