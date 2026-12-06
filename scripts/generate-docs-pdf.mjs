import fs from 'fs';
import path from 'path';
import PDFDocument from 'pdfkit';

const OUTPUT_PATH = path.resolve(process.cwd(), 'public', 'FITNEX_PRO_Documentation.pdf');

// FITNEX PRO Brand Palette
const COLORS = {
  charcoal: '#111315',
  graphite: '#202428',
  lime: '#C6FF45',
  offWhite: '#F5F5F0',
  text: '#1C2024',
  muted: '#5A626A',
  border: '#DCDCD4',
  white: '#FFFFFF',
  limeDark: '#4B6B00',
  softRow: '#F9F9F6',
};

const doc = new PDFDocument({
  size: 'A4',
  margins: { top: 58, bottom: 54, left: 48, right: 48 },
  bufferPages: true,
  info: {
    Title: 'FITNEX PRO — Complete System Architecture & Functional Documentation',
    Author: 'FITNEX PRO Engineering',
    Subject: 'Multi-Tenant Gym Management SaaS Platform Documentation',
    Keywords: 'FITNEX PRO, MERN, Netlify Functions, MongoDB Atlas, Gym SaaS, REST API',
  },
});

fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
const writeStream = fs.createWriteStream(OUTPUT_PATH);
doc.pipe(writeStream);

const PAGE_W = doc.page.width;
const PAGE_H = doc.page.height;
const CONTENT_W = PAGE_W - doc.page.margins.left - doc.page.margins.right;
const LEFT = doc.page.margins.left;

function ensureSpace(heightNeeded) {
  if (doc.y + heightNeeded > PAGE_H - doc.page.margins.bottom - 14) {
    doc.addPage();
  }
}

function drawSectionHeader(num, title, subtitle) {
  ensureSpace(64);
  doc.moveDown(0.5);
  const startY = doc.y;

  // Accent vertical bar
  doc.rect(LEFT, startY, 4, 28).fill(COLORS.lime);

  doc
    .font('Helvetica-Bold')
    .fontSize(9)
    .fillColor(COLORS.muted)
    .text(`SECTION ${num}`, LEFT + 12, startY + 1, { characterSpacing: 1.2 });

  doc
    .font('Helvetica-Bold')
    .fontSize(16)
    .fillColor(COLORS.charcoal)
    .text(title, LEFT + 12, startY + 12);

  doc.y = startY + 34;

  if (subtitle) {
    doc
      .font('Helvetica')
      .fontSize(9.5)
      .fillColor(COLORS.muted)
      .text(subtitle, LEFT, doc.y, { width: CONTENT_W, lineGap: 2 });
    doc.moveDown(0.4);
  }

  doc
    .moveTo(LEFT, doc.y)
    .lineTo(LEFT + CONTENT_W, doc.y)
    .lineWidth(0.75)
    .strokeColor(COLORS.border)
    .stroke();
  doc.moveDown(0.6);
}

function drawSubheading(title) {
  ensureSpace(68);
  doc.moveDown(0.35);
  doc
    .font('Helvetica-Bold')
    .fontSize(11.5)
    .fillColor(COLORS.charcoal)
    .text(title, LEFT, doc.y, { width: CONTENT_W });
  doc.moveDown(0.25);
}

function drawParagraph(text) {
  ensureSpace(30);
  doc
    .font('Helvetica')
    .fontSize(9.5)
    .fillColor(COLORS.text)
    .text(text, LEFT, doc.y, { width: CONTENT_W, lineGap: 3 });
  doc.moveDown(0.45);
}

function drawBullets(items) {
  for (const item of items) {
    ensureSpace(22);
    const y = doc.y;
    doc.circle(LEFT + 5, y + 4.5, 2.2).fill(COLORS.charcoal);

    if (typeof item === 'string') {
      doc
        .font('Helvetica')
        .fontSize(9.3)
        .fillColor(COLORS.text)
        .text(item, LEFT + 14, y, { width: CONTENT_W - 14, lineGap: 2.5 });
    } else {
      doc
        .font('Helvetica-Bold')
        .fontSize(9.3)
        .fillColor(COLORS.charcoal)
        .text(`${item.label}: `, LEFT + 14, y, {
          width: CONTENT_W - 14,
          continued: true,
          lineGap: 2.5,
        })
        .font('Helvetica')
        .fillColor(COLORS.text)
        .text(item.detail, { lineGap: 2.5 });
    }
    doc.moveDown(0.25);
  }
  doc.moveDown(0.2);
}

function drawCallout(title, body) {
  const padding = 12;
  doc.font('Helvetica').fontSize(9);
  const textHeight = doc.heightOfString(body, { width: CONTENT_W - padding * 2 - 6, lineGap: 2.5 });
  const boxHeight = textHeight + 34;
  ensureSpace(boxHeight + 10);

  const y = doc.y;
  doc.roundedRect(LEFT, y, CONTENT_W, boxHeight, 5).fill(COLORS.offWhite);
  doc.rect(LEFT, y, 4, boxHeight).fill(COLORS.charcoal);

  doc
    .font('Helvetica-Bold')
    .fontSize(9.5)
    .fillColor(COLORS.charcoal)
    .text(title, LEFT + padding + 4, y + 9, { width: CONTENT_W - padding * 2 - 6 });

  doc
    .font('Helvetica')
    .fontSize(8.8)
    .fillColor(COLORS.text)
    .text(body, LEFT + padding + 4, y + 23, { width: CONTENT_W - padding * 2 - 6, lineGap: 2.5 });

  doc.y = y + boxHeight + 10;
}

function drawTable(headers, rows, colRatios) {
  const colWidths = colRatios.map((r) => CONTENT_W * r);
  const headerH = 22;

  const renderHeader = () => {
    const y = doc.y;
    doc.rect(LEFT, y, CONTENT_W, headerH).fill(COLORS.charcoal);
    let x = LEFT;
    headers.forEach((h, i) => {
      doc
        .font('Helvetica-Bold')
        .fontSize(8.3)
        .fillColor(COLORS.lime)
        .text(h, x + 6, y + 6.5, { width: colWidths[i] - 12, ellipsis: true });
      x += colWidths[i];
    });
    doc.y = y + headerH;
  };

  ensureSpace(headerH + 30);
  renderHeader();

  rows.forEach((row, idx) => {
    doc.font('Helvetica').fontSize(8.3);
    let maxH = 18;
    row.forEach((cell, i) => {
      const h = doc.heightOfString(String(cell), { width: colWidths[i] - 12, lineGap: 1.5 });
      if (h + 10 > maxH) maxH = h + 10;
    });

    if (doc.y + maxH > PAGE_H - doc.page.margins.bottom - 14) {
      doc.addPage();
      renderHeader();
    }

    const y = doc.y;
    if (idx % 2 === 1) {
      doc.rect(LEFT, y, CONTENT_W, maxH).fill(COLORS.softRow);
    }

    let x = LEFT;
    row.forEach((cell, i) => {
      doc
        .font(i === 0 ? 'Helvetica-Bold' : 'Helvetica')
        .fontSize(8.2)
        .fillColor(i === 0 ? COLORS.charcoal : COLORS.text)
        .text(String(cell), x + 6, y + 5, { width: colWidths[i] - 12, lineGap: 1.5 });
      x += colWidths[i];
    });

    doc
      .moveTo(LEFT, y + maxH)
      .lineTo(LEFT + CONTENT_W, y + maxH)
      .lineWidth(0.4)
      .strokeColor(COLORS.border)
      .stroke();

    doc.y = y + maxH;
  });

  doc.moveDown(0.6);
}

// ============================================================================
// PAGE 1 — COVER PAGE
// ============================================================================
doc.rect(0, 0, PAGE_W, PAGE_H).fill(COLORS.charcoal);

// Top accent band
doc.rect(0, 0, PAGE_W, 10).fill(COLORS.lime);

// Brand badge
doc.roundedRect(LEFT, 64, 184, 24, 4).fill(COLORS.graphite);
doc
  .font('Helvetica-Bold')
  .fontSize(9)
  .fillColor(COLORS.lime)
  .text('SAAS TECHNICAL MANUAL', LEFT + 14, 72, { characterSpacing: 1.2, lineBreak: false });

// Hero Title
doc
  .font('Helvetica-Bold')
  .fontSize(46)
  .fillColor(COLORS.white)
  .text('FITNEX PRO', LEFT, 118);

doc
  .font('Helvetica-Bold')
  .fontSize(14)
  .fillColor(COLORS.lime)
  .text('BUILD YOUR STRONGEST SELF.', LEFT, 174, { characterSpacing: 2 });

doc
  .moveTo(LEFT, 206)
  .lineTo(LEFT + 110, 206)
  .lineWidth(3)
  .strokeColor(COLORS.lime)
  .stroke();

doc
  .font('Helvetica-Bold')
  .fontSize(22)
  .fillColor(COLORS.white)
  .text('Complete System Architecture,\nFunctional & Operations Guide', LEFT, 228, {
    width: CONTENT_W,
    lineGap: 5,
  });

doc
  .font('Helvetica')
  .fontSize(11)
  .fillColor('#B9C0C7')
  .text(
    'End-to-end engineering documentation covering the 7-menu multipage public website, 5 role-based portals, MERN + Netlify Serverless Functions backend, MongoDB Atlas hybrid persistence, USD/INR payment processing, Gemini AI modules, and production diagnostics.',
    LEFT,
    305,
    { width: CONTENT_W - 20, lineGap: 4 }
  );

// Architecture Highlights Grid on Cover
const coverCards = [
  ['ARCHITECTURE', 'MERN Stack + Netlify Serverless Functions (100% Netlify full-stack)'],
  ['PUBLIC WEBSITE', '7 Multipage Menus · 46 Total Sections · Ultra-Realistic Photography'],
  ['ROLE PORTALS', 'Super Admin, Gym Owner, Receptionist, Trainer/Dietitian & Member'],
  ['BILLING & AI', 'USD ($) Reporting, INR FX Gateways, Gemini AI Coach & Business Analyst'],
];

let cardY = 415;
coverCards.forEach(([label, desc], i) => {
  const col = i % 2;
  const row = Math.floor(i / 2);
  const w = (CONTENT_W - 14) / 2;
  const h = 72;
  const x = LEFT + col * (w + 14);
  const y = cardY + row * (h + 14);

  doc.roundedRect(x, y, w, h, 6).fill(COLORS.graphite);
  doc.rect(x, y, 3, h).fill(COLORS.lime);
  doc
    .font('Helvetica-Bold')
    .fontSize(8.5)
    .fillColor(COLORS.lime)
    .text(label, x + 12, y + 12, { characterSpacing: 1 });
  doc
    .font('Helvetica')
    .fontSize(9.2)
    .fillColor(COLORS.white)
    .text(desc, x + 12, y + 27, { width: w - 22, lineGap: 2.5 });
});

// Cover Footer Metadata
doc
  .moveTo(LEFT, PAGE_H - 110)
  .lineTo(LEFT + CONTENT_W, PAGE_H - 110)
  .lineWidth(0.6)
  .strokeColor('#2F353B')
  .stroke();

doc
  .font('Helvetica-Bold')
  .fontSize(8.5)
  .fillColor(COLORS.lime)
  .text('DOCUMENT METADATA', LEFT, PAGE_H - 96, { characterSpacing: 1 });

doc
  .font('Helvetica')
  .fontSize(9)
  .fillColor('#C8CFD6')
  .text(
    'Platform: FITNEX PRO Multi-Tenant Gym Management SaaS   |   Stack: MongoDB, Express, React 19, Vite 8, TypeScript\n' +
      'Deployment Target: https://gym1980.netlify.app (Netlify SPA + Netlify Functions)   |   Version: 1.0 Production Build',
    LEFT,
    PAGE_H - 80,
    { width: CONTENT_W, lineGap: 4 }
  );

// ============================================================================
// PAGE 2 — SECTION 1: PLATFORM OVERVIEW & TECHNOLOGY STACK
// ============================================================================
doc.addPage();

drawSectionHeader(
  '01',
  'Executive Overview & Technology Stack',
  'FITNEX PRO is a multi-tenant, multi-branch Gym Management SaaS platform built on the MERN stack and engineered to run seamlessly in both local Node/Vite development and 100% Netlify serverless production.'
);

drawParagraph(
  'The platform unifies a luxury fitness club marketing website with full club operations software under a single codebase. Gym owners can manage multiple physical branches (Manhattan Flagship, Austin Domain, Miami Brickell, plus new branches created dynamically), customize white-label brand identity in real time, track member check-ins and retention, process USD and INR gateway payments, prevent trainer double-bookings, and generate AI workout/nutrition plans and executive business insights.'
);

drawTable(
  ['Layer', 'Technology', 'Primary Responsibility'],
  [
    ['Frontend SPA', 'React 19, TypeScript, Vite 8, Tailwind CSS v4', '7-menu multipage website, 5 role portals, mobile-responsive modals & tables'],
    ['Charts & Motion', 'Recharts, Lucide React, Motion', 'Revenue series, peak-hour occupancy histograms, body composition trends'],
    ['Backend API', 'Express.js 4, TypeScript, Zod Validation', '40+ REST endpoints, RBAC middleware, rate limiting, CSV exports, webhooks'],
    ['Serverless Adapter', 'serverless-http, @netlify/functions', 'Wraps shared Express app into netlify/functions/api.ts with zero app.listen()'],
    ['Primary Database', 'MongoDB Atlas + Mongoose ODM', 'Tenant state persistence (fitnex_tenant_states) + structured Mongoose schemas'],
    ['Fallback Store', 'Atomic Local /tmp JSON Persistence', 'Automatic resilience when MongoDB Atlas is unconfigured or IP-blocked'],
    ['Auth & Security', 'scrypt Salted Hashes + HMAC-SHA256 JWT', 'In-memory Bearer tokens (no localStorage), strict CORS allowlist, audit logs'],
    ['AI Intelligence', '@google/genai (Gemini Server-Side Proxy)', 'Personalized workout/diet coach for members & executive KPI analyst for owners'],
  ],
  [0.2, 0.34, 0.46]
);

drawSubheading('Multi-Tenant & Currency Architecture');
drawBullets([
  {
    label: 'Single Source of Truth in USD ($)',
    detail:
      'All membership plans, PT fees, branch revenue metrics, payroll payouts, and CSV exports are normalized and reported in US Dollars ($).',
  },
  {
    label: 'Explicit INR FX Conversion for Indian Gateways',
    detail:
      'When a member selects Razorpay or Cashfree at checkout, the backend converts the USD total to INR using the configured FX rate (84.0 INR/USD), records both transactionCurrency ("INR") and totalUsd, and keeps financial reporting unified in USD.',
  },
  {
    label: 'White-Label Brand Engine',
    detail:
      'Gym Owners and Super Admins can customize business name, tagline, accent color, contact email/phone, address, tax rate, and social links live via PATCH /api/admin/brand.',
  },
]);

// ============================================================================
// SECTION 2: SYSTEM ARCHITECTURE & REQUEST LIFECYCLE
// ============================================================================
drawSectionHeader(
  '02',
  'System Architecture & Request Lifecycle',
  'How requests flow from the browser through same-origin routing, the shared Express application factory, RBAC middleware, and the hybrid MongoDB Atlas / local persistence layer.'
);

drawSubheading('Dual-Runtime Entry Points (Zero Logic Duplication)');
drawBullets([
  {
    label: 'Production on Netlify (netlify/functions/api.ts)',
    detail:
      'Imports createExpressApp() from server/app.ts and wraps it with serverless-http. Sets context.callbackWaitsForEmptyEventLoop = false so warm Lambda containers reuse cached Mongoose connections, and calls await flushMongoSync() before returning responses.',
  },
  {
    label: 'Local & AI Studio Development (server.ts)',
    detail:
      'Imports the exact same createExpressApp(), mounts Vite middleware in dev mode (or serves dist/ in production), and listens on port 3000.',
  },
  {
    label: 'Netlify Path Normalization (netlify.toml + server/app.ts)',
    detail:
      'netlify.toml forces /api/* -> /.netlify/functions/api/:splat (status 200, force = true) ahead of the SPA fallback /* -> /index.html. Inside server/app.ts, middleware normalizes /.netlify/functions/api/* back to /api/* so every Express route works identically everywhere.',
  },
]);

drawSubheading('Smart Same-Origin API Client (src/lib/api.ts)');
drawParagraph(
  'All frontend network calls pass through apiRequest() and resolveApiUrl(). On full-stack same-origin hosts (localhost, *.run.app, *.netlify.app), the client automatically resolves to same-origin /api even if a stale cross-origin VITE_API_BASE_URL secret is present—preventing CORS failures and duplicate /api/api/ URLs. It holds Bearer JWTs strictly in JavaScript memory, rejects accidental HTML responses on /api/*, and performs automatic fallback + retry on transient network interruptions.'
);

drawSubheading('Hybrid MongoDB Atlas + Local Persistence (server/models/mongooseSchemas.ts & server/db/store.ts)');
drawBullets([
  {
    label: 'Serverless Global Connection Cache',
    detail:
      'Stores the Mongoose connection promise on globalThis.__fitnexMongooseCache with a 2.5s serverSelectionTimeoutMS, single-attach error/disconnect listeners, and exponential backoff (60s up to 15m) if Atlas is unreachable.',
  },
  {
    label: 'Cold-Start Hydration & Atomic Writes',
    detail:
      'On the first API request of a cold start, hydrateDbFromMongo() pulls the latest TenantStateModel document from MongoDB Atlas (collection fitnex_tenant_states). Every mutation writes atomically to local/tmp storage (data/fitnex-db.json locally, /tmp/fitnex-pro-data/fitnex-db.json on Netlify) and syncs to MongoDB Atlas.',
  },
  {
    label: 'Zero-Downtime Fallback',
    detail:
      'If MONGODB_URI is unset or MongoDB Atlas blocks the runtime IP, the application remains 100% functional on the local/tmp store without stalling requests, while /api/health truthfully reports "database": "disconnected" along with diagnostic hints.',
  },
]);

// ============================================================================
// SECTION 3: PUBLIC MULTIPAGE WEBSITE (7 MENUS, 46 SECTIONS)
// ============================================================================
drawSectionHeader(
  '03',
  'Public Multipage Website Architecture',
  'Client-side History API routing powers 7 dedicated pages with clean URLs (/ , /about, /programs, /memberships, /trainers, /timetable, /contact) and zero page-reload flicker.'
);

drawTable(
  ['Menu Route', 'Sections', 'Key Interactive Capabilities'],
  [
    ['/ (Home)', '10 Sections', 'Full-bleed Hero, Live Branch Occupancy Ticker, Core Disciplines, Interactive BMI & Calorie Calculator, USD Membership Preview, Coaching Roster, Weekly Class Preview, Member Transformations, Performance Journal Reader, Free-Trial CTA'],
    ['/about', '6 Sections', 'Brand Philosophy, Multi-Branch Locations & Live Capacity, Performance Equipment Specs, Club Standards, Leadership & Accreditation, Tour Booking CTA'],
    ['/programs', '6 Sections', 'Strength & Hypertrophy, Athletic Conditioning, Recovery & Mobility, Small-Group Studios, Discipline Comparison Table, Program Trial Enquiry'],
    ['/memberships', '6 Sections', 'Interactive USD Plan Cards with 1-click Checkout Modal, Plan Comparison Matrix, Promo Code Copy (FITNEX15 / WELCOME10 / CORP20), Corporate Wellness, Freeze/Upgrade Policy, Membership FAQ'],
    ['/trainers', '6 Sections', 'Certified Coach & Dietitian Profiles, Specialties & USD Hourly Rates, Training Methodology, Client Results, 1-on-1 Assessment Overview, Book Session CTA'],
    ['/timetable', '6 Sections', 'Live Filterable Weekly Studio Schedule (by Branch & Category), Capacity/Seat Counters, Studio Etiquette, Peak Hours Guide, Recovery Suite Hours, Reserve Class CTA'],
    ['/contact', '6 Sections', 'Live CRM Free-Trial & Tour Enquiry Form (POST /api/public/enquiry), Branch Addresses & Hours, Concierge Directory, Corporate Partnerships, Map/Parking Info, Direct Support FAQ'],
  ],
  [0.18, 0.14, 0.68]
);

drawCallout(
  'Mobile-First Modal & Navigation Design',
  'Both AuthModal and CheckoutModal use top-aligned scrollable overlays (overflow-y-auto, items-start on mobile) so email/username inputs, close controls, and payment options are always reachable on small viewports. All 14 data tables across public pages and portals are wrapped in overflow-x-auto containers.'
);

// ============================================================================
// SECTION 4: AUTHENTICATION, RBAC & ALL 5 ROLE PORTALS
// ============================================================================
drawSectionHeader(
  '04',
  'Authentication, RBAC & Role-Based Portals',
  'Every protected route enforces server-side Bearer JWT verification (requireAuth) and explicit role guards (requireRoles). Passwords are salted and hashed with Node crypto.scryptSync and verified via timing-safe comparison.'
);

drawSubheading('Built-In Portal Credentials & Role Matrix');
drawTable(
  ['Role', 'Portal Email (Username)', 'Password', 'Primary Portal Capabilities'],
  [
    ['Super Admin', 'superadmin@fitnexpro.com', '12345678', 'Full franchise analytics, branches, payroll, pricing, branding, audit logs'],
    ['Gym Owner', 'owner@fitnexpro.com', '12345678', 'Multi-branch USD revenue, CRM pipeline, class creator, broadcasts, AI Analyst'],
    ['Receptionist', 'desk@fitnexpro.com', '12345678', 'Walk-in registration, QR check-in/out, cash/POS ledger, active enquiries'],
    ['Trainer / Dietitian', 'marcus@fitnexpro.com', '12345678', 'Appointment approvals, workout plan builder, body assessments, earnings'],
    ['Member', 'member@fitnexpro.com', '12345678', 'Digital QR card, class/PT booking, nutrition, challenges, lockers, AI Coach'],
  ],
  [0.17, 0.27, 0.13, 0.43]
);

drawParagraph(
  'Note: Additional seeded trainer accounts (priya@fitnexpro.com, dante@fitnexpro.com, ananya@fitnexpro.com) and member accounts (hannah.l@example.com, liam.oc@example.com, arjun.mehta@example.com, chloe.park@example.com) also accept password 12345678 (overridable via DEFAULT_PORTAL_PASSWORD). Users can also register new Member accounts via POST /api/auth/register or switch workspaces instantly via the demo role switcher.'
);

drawSubheading('How Each Role Portal Functions');
drawBullets([
  {
    label: 'Member Portal (src/portals/MemberPortal.tsx)',
    detail:
      'Displays active membership status (with freeze/resume controls), scannable digital QR member code, live attendance streak & loyalty points, 1-click studio class booking, personal trainer appointment scheduler with real-time slot availability, daily calorie/macro nutrition logger, Recharts body-composition progress tracker, Community Challenges leaderboard, Locker reservation, Digital Guest Pass generator, Notifications inbox, and interactive Gemini AI Fitness Coach.',
  },
  {
    label: 'Trainer & Dietitian Portal (src/portals/TrainerPortal.tsx)',
    detail:
      'Manages upcoming client appointments (confirm, complete, or cancel), builds structured multi-exercise Workout Plans assigned directly to members, logs client Body Assessments (weight, BMI, body fat %, muscle mass, waist), and views monthly USD salary + PT commission statements.',
  },
  {
    label: 'Receptionist Front-Desk Portal (src/portals/ReceptionistPortal.tsx)',
    detail:
      'Handles rapid walk-in member registration (issuing member ID, activating membership, and recording cash/POS USD payment in one transaction), front-desk QR/member-code check-in and check-out (updating live branch occupancy), printable daily cash/payment ledger, and lead follow-up updates.',
  },
  {
    label: 'Gym Owner & Super Admin Dashboard (src/admin/AdminDashboard.tsx)',
    detail:
      'Branch-filterable executive KPI overview with Recharts monthly revenue & peak-hour charts, Top Trainers leaderboard, 15+ day Inactive Member Retention Watch, Member & Membership registry, Payment & Refund ledger with CSV/PDF export, CRM Lead pipeline stage controls, Studio Class Creator, WhatsApp/Email/In-App Broadcast engine, Equipment maintenance & Supplement stock inventory, Staff Payroll disbursement, White-Label Brand Studio, immutable Audit Log trail, and Gemini AI Business Analyst.',
  },
]);

// ============================================================================
// SECTION 5: CORE BUSINESS WORKFLOWS (PAYMENTS, BOOKINGS & AI)
// ============================================================================
drawSectionHeader(
  '05',
  'Core Workflows: Payments, Slot Locking & Gemini AI',
  'Production-oriented backend business rules enforce financial accuracy, concurrency safety, and secure server-side AI orchestration.'
);

drawSubheading('1. Membership Checkout & Multi-Gateway Payments');
drawBullets([
  {
    label: 'Server-Calculated Pricing & Taxes',
    detail:
      'The backend calculates plan price + joining fee, validates coupon codes (FITNEX15, WELCOME10, CORP20), applies branch tax rate (default 8.5%), and prevents client-side price tampering. Offline CASH/POS gateways are strictly blocked for self-service MEMBER checkouts (allowed only for Receptionist/Admin roles).',
  },
  {
    label: 'Payment Intents, Verification & Webhooks',
    detail:
      'Supports POST /api/payments/create-intent and POST /api/payments/verify across Stripe (validating pi_/cs_ IDs), PayPal, Razorpay (HMAC-SHA256 signature verification), and Cashfree. Raw request bytes are captured in server/app.ts (req.rawBody) for Stripe/Razorpay webhook signature verification.',
  },
]);

drawSubheading('2. Concurrency-Safe Trainer Appointment Booking');
drawParagraph(
  'To prevent trainer double-booking under concurrent requests, POST /api/appointments acquires an in-process atomic slot lock keyed by (gymId, trainerId, date, timeSlot) via acquireBookingLock(), verifies no existing CONFIRMED or PENDING_APPROVAL booking occupies the slot, persists the booking, and releases the lock in a finally block. Duplicate slot attempts receive HTTP 409 Conflict. At the MongoDB layer, AppointmentSchema also enforces a partial unique compound index on { gymId, trainerId, date, timeSlot }.'
);

drawSubheading('3. Server-Side Gemini AI Modules');
drawBullets([
  {
    label: 'AI Fitness & Nutrition Coach (POST /api/ai/fitness)',
    detail:
      'Authenticated members submit goals, workout days, dietary preferences, and equipment. The server calls Google Gemini (gemini-2.5-flash) using server-side GEMINI_API_KEY (never exposed to the browser) with rate limiting (15 req/min) and deterministic structured fallback if the API key is absent.',
  },
  {
    label: 'AI Executive Business Analyst (POST /api/ai/business-analyst)',
    detail:
      'Restricted to Admin/Owner roles. Feeds live computed branch KPIs (USD revenue, renewal rate, inactive member count, lead conversion, top trainers) to Gemini to produce actionable retention and revenue recommendations.',
  },
]);

// ============================================================================
// SECTION 6: COMPLETE REST API REFERENCE
// ============================================================================
drawSectionHeader(
  '06',
  'Complete REST API Endpoint Reference',
  'All endpoints are served under /api/* (automatically rewritten to /.netlify/functions/api/* on Netlify) and always return JSON (including explicit JSON 404 responses for unknown API routes).'
);

drawTable(
  ['Method & Endpoint', 'Access', 'Function / Description'],
  [
    ['GET /api/health  |  /api/diagnostics', 'Public', 'Verified DB ping, masked MONGODB_URI, CORS origin check, env flags (?refresh=1 forces retry)'],
    ['GET /api/docs', 'Public', 'OpenAPI-style endpoint manifest for web & Flutter mobile clients'],
    ['GET /api/public/bootstrap', 'Public', 'Loads brand config, branches, USD plans, trainers, classes, coupons & stats'],
    ['POST /api/public/enquiry', 'Public', 'Captures Free-Trial / Contact form lead into CRM pipeline (rate-limited)'],
    ['POST /api/auth/register', 'Public', 'Creates salted scrypt Member account, issues memberCode & signed JWT'],
    ['POST /api/auth/login', 'Public', 'Verifies scrypt password hash and issues signed Bearer JWT'],
    ['POST /api/auth/demo-login', 'Public', 'Issues real RBAC JWT for demo role switcher (disable via DISABLE_DEMO_MODE=true)'],
    ['GET /api/auth/me', 'Auth', 'Returns current authenticated user profile'],
    ['POST /api/memberships/checkout', 'Auth', 'Purchases plan in USD (with INR FX for Razorpay/Cashfree) & activates membership'],
    ['PATCH /api/memberships/:id/status', 'Auth', 'Freezes, resumes, or cancels a membership (owner/member authorized)'],
    ['POST /api/payments/create-intent', 'Auth', 'Initializes gateway checkout intent (Stripe, PayPal, Razorpay, Cashfree)'],
    ['POST /api/payments/verify', 'Auth', 'Verifies gateway payment ID/signature and marks invoice VERIFIED'],
    ['POST /api/payments/webhooks/*', 'Webhook', 'Signed webhook receivers for /stripe, /razorpay, and /paypal'],
    ['GET /api/appointments/availability', 'Auth', 'Returns available & booked time slots for a trainer on a given date'],
    ['POST /api/appointments', 'Auth', 'Books PT/dietitian session with atomic double-booking lock (409 on conflict)'],
    ['PATCH /api/appointments/:id', 'Auth', 'Approves, completes, or cancels appointment'],
    ['POST /api/classes/:id/book', 'Auth', 'Reserves a seat in a group studio class enforcing capacity limits'],
    ['POST /api/attendance/checkin', 'Auth', 'Records member check-in, updates streak/loyalty points & live occupancy'],
    ['POST /api/attendance/:id/checkout', 'Auth', 'Records member check-out and decrements live branch occupancy'],
    ['GET /api/member/dashboard', 'Auth', 'Aggregates member plans, bookings, nutrition, assessments, challenges, lockers & passes'],
    ['POST /api/challenges/:id/join', 'Auth', 'Enrolls member into active fitness challenge leaderboard'],
    ['POST /api/lockers/:id/reserve', 'Auth', 'Reserves an available branch locker for the authenticated member'],
    ['POST /api/guest-passes', 'Auth', 'Issues a 14-day digital guest pass code for a friend'],
    ['POST /api/nutrition/logs', 'Auth', 'Logs daily meal calories, protein, carbs, fats & water intake'],
    ['POST /api/assessments', 'Auth', 'Records body composition measurements & calculates BMI'],
    ['POST /api/workouts/plans', 'Trainer+', 'Creates & assigns structured workout program to a member'],
    ['GET /api/trainer/workspace', 'Trainer+', 'Loads trainer appointments, clients, workout plans & payroll statements'],
    ['GET /api/reception/workspace', 'Reception+', 'Loads front-desk attendance log, payments ledger, members & enquiries'],
    ['POST /api/reception/walkin-member', 'Reception+', 'Onboards walk-in member + activates plan + logs cash/POS USD invoice'],
    ['GET /api/admin/overview', 'Admin+', 'Full multi-branch analytics, charts, retention watch, CRM, inventory & logs'],
    ['POST /api/admin/classes', 'Admin+', 'Creates a new recurring studio class on the timetable'],
    ['POST /api/admin/notifications/broadcast', 'Admin+', 'Broadcasts WhatsApp / Email / In-App announcement to members or staff'],
    ['PATCH /api/admin/brand', 'Owner+', 'Updates white-label brand name, tagline, accent color, tax rate & contact info'],
    ['POST /api/admin/branches', 'Owner+', 'Creates a new physical gym branch with capacity & manager details'],
    ['PATCH /api/admin/plans/:id', 'Admin+', 'Updates membership plan USD pricing, benefits, or active status'],
    ['PATCH /api/admin/payments/:id/refund', 'Admin+', 'Processes invoice refund and appends immutable audit log'],
    ['PATCH /api/crm/leads/:id', 'Reception+', 'Advances CRM lead stage (New -> Trial -> Membership Purchased)'],
    ['PATCH /api/inventory/equipment/:id', 'Inventory+', 'Updates gym equipment maintenance status'],
    ['PATCH /api/inventory/stock/:id', 'Inventory+', 'Adjusts retail/supplement inventory stock quantities'],
    ['PATCH /api/payroll/:id/pay', 'Owner+', 'Marks staff monthly salary + commission payout as PAID'],
    ['GET /api/admin/export/revenue.csv', 'Admin+', 'Streams downloadable USD financial ledger CSV file'],
    ['POST /api/ai/fitness', 'Auth', 'Gemini AI personalized workout & diet plan generator'],
    ['POST /api/ai/business-analyst', 'Admin+', 'Gemini AI executive KPI analysis & retention strategy generator'],
  ],
  [0.34, 0.13, 0.53]
);

// ============================================================================
// SECTION 7: DEPLOYMENT, DIAGNOSTICS & VERIFICATION
// ============================================================================
drawSectionHeader(
  '07',
  'Netlify Production Deployment & Diagnostics',
  'Step-by-step operations guide for hosting the complete React frontend and Express serverless backend on Netlify with MongoDB Atlas.'
);

drawSubheading('Netlify Configuration (netlify.toml)');
drawBullets([
  { label: 'Build Command & Publish Dir', detail: 'npm run build outputs the Vite production bundle to dist/.' },
  {
    label: 'Serverless Functions Bundling',
    detail:
      'directory = "netlify/functions", node_bundler = "esbuild", external_node_modules = ["express", "mongoose"].',
  },
  {
    label: 'Redirect Priority Order',
    detail:
      'Rule 1 (force = true): /api/* -> /.netlify/functions/api/:splat (HTTP 200). Rule 2: /* -> /index.html (HTTP 200) so direct reloads on all 7 multipage routes work cleanly.',
  },
]);

drawSubheading('Required Netlify Environment Variables');
drawTable(
  ['Variable', 'Scope', 'Purpose / Recommended Value'],
  [
    ['VITE_API_BASE_URL', 'Builds (Public)', 'Set to /api so frontend always calls same-origin Netlify Functions'],
    ['MONGODB_URI', 'Functions (Secret)', 'MongoDB Atlas SRV string (mongodb+srv://user:pass@cluster.../fitnex)'],
    ['JWT_SECRET', 'Functions (Secret)', 'Strong 32+ character random secret for signing Bearer JWTs'],
    ['FRONTEND_URL & CORS_ORIGINS', 'Functions', 'https://gym1980.netlify.app (comma-separated if using custom domains)'],
    ['GEMINI_API_KEY', 'Functions (Secret)', 'Google Gemini API key for AI Fitness Coach & Business Analyst'],
    ['STRIPE_SECRET_KEY / RAZORPAY_*', 'Functions (Secret)', 'Optional live/sandbox gateway credentials & webhook secrets'],
    ['DEFAULT_PORTAL_PASSWORD', 'Functions (Secret)', 'Optional override for seeded portal accounts (defaults to 12345678)'],
  ],
  [0.3, 0.2, 0.5]
);

drawSubheading('MongoDB Atlas & Live Troubleshooting Checklist');
drawBullets([
  {
    label: '1. Whitelist Serverless IPs in MongoDB Atlas',
    detail:
      'Because Netlify Functions and Cloud Run use dynamic outbound IPs, open MongoDB Atlas -> Network Access -> Add IP Address -> Allow Access from Anywhere (0.0.0.0/0). Without this, Atlas rejects the TLS handshake (SSL alert 80).',
  },
  {
    label: '2. Verify Live Diagnostics Endpoint',
    detail:
      'Open https://gym1980.netlify.app/api/health?refresh=1. Confirm diagnostics.mongodb.maskedUri shows your cluster host, database equals "connected", and diagnostics.origin.originAllowed is true.',
  },
  {
    label: '3. Check Netlify Site Access / Protection',
    detail:
      'Ensure Netlify Site Protection / Edge Access login wall is disabled for public visitors so browser API requests to /api/* receive JSON instead of an edge-access HTML redirect.',
  },
  {
    label: '4. Automated Test Suite (npm test)',
    detail:
      'Runs 13 automated integration tests (server/tests/api.test.ts) verifying direct Netlify Function invocation, /api/health diagnostics, registration, scrypt login, RBAC enforcement, INR FX checkout, 409 double-booking prevention, community features, and admin mutations.',
  },
]);

// ============================================================================
// HEADER & FOOTER PASS ON ALL CONTENT PAGES (SKIPPING PAGE 1 COVER)
// ============================================================================
const range = doc.bufferedPageRange();
const totalPages = range.count;

for (let i = 1; i < totalPages; i++) {
  doc.switchToPage(i);
  const savedBottom = doc.page.margins.bottom;
  doc.page.margins.bottom = 0;

  // Top subtle running header
  doc
    .font('Helvetica-Bold')
    .fontSize(8)
    .fillColor(COLORS.charcoal)
    .text('FITNEX PRO', LEFT, 26, { lineBreak: false });

  doc
    .font('Helvetica')
    .fontSize(8)
    .fillColor(COLORS.muted)
    .text('System Architecture & Functional Documentation', LEFT + 64, 26, { lineBreak: false });

  doc
    .moveTo(LEFT, 40)
    .lineTo(LEFT + CONTENT_W, 40)
    .lineWidth(0.5)
    .strokeColor(COLORS.border)
    .stroke();

  // Bottom running footer
  doc
    .moveTo(LEFT, PAGE_H - 42)
    .lineTo(LEFT + CONTENT_W, PAGE_H - 42)
    .lineWidth(0.5)
    .strokeColor(COLORS.border)
    .stroke();

  doc
    .font('Helvetica')
    .fontSize(8)
    .fillColor(COLORS.muted)
    .text('FITNEX PRO Multi-Tenant Gym Management SaaS  ·  MERN + Netlify Functions', LEFT, PAGE_H - 33, {
      lineBreak: false,
    });

  doc
    .font('Helvetica-Bold')
    .fontSize(8)
    .fillColor(COLORS.charcoal)
    .text(`Page ${i + 1} of ${totalPages}`, LEFT, PAGE_H - 33, {
      width: CONTENT_W,
      align: 'right',
      lineBreak: false,
    });

  doc.page.margins.bottom = savedBottom;
}

doc.end();

writeStream.on('finish', () => {
  const stats = fs.statSync(OUTPUT_PATH);
  console.log(`Generated ${OUTPUT_PATH} (${totalPages} pages, ${stats.size} bytes)`);
});
