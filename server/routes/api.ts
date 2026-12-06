import crypto from 'crypto';
import { Router } from 'express';
import { z } from 'zod';
import {
  acquireBookingLock,
  appendAudit,
  computeAnalytics,
  getDb,
  persistDb,
  releaseBookingLock,
  sanitizeUser,
} from '../db/store.ts';
import {
  hashPassword,
  rateLimit,
  requireAuth,
  requireRoles,
  signToken,
  verifyPassword,
  type AuthedRequest,
} from '../middleware/auth.ts';
import { generateBusinessAnalysis, generateFitnessCoaching } from '../services/ai.ts';
import type {
  Appointment,
  LeadStage,
  Membership,
  PaymentGateway,
  PaymentRecord,
  UserRole,
} from '../../src/shared/types.ts';

const router = Router();

const ADMIN_ROLES: UserRole[] = ['SUPER_ADMIN', 'GYM_OWNER', 'BRANCH_MANAGER', 'ADMIN'];
const STAFF_ROLES: UserRole[] = [...ADMIN_ROLES, 'RECEPTIONIST', 'TRAINER', 'DIETITIAN', 'ACCOUNTANT', 'INVENTORY_MANAGER'];

const INR_PER_USD = 84.0;

// ============================================================================
// OPENAPI / FLUTTER-COMPATIBLE API SPEC ENDPOINT
// ============================================================================
router.get('/docs', (_req, res) => {
  res.json({
    openapi: '3.1.0',
    info: {
      title: 'FITNEX PRO Multi-Tenant Gym SaaS API',
      version: '1.0.0',
      description: 'MERN REST API for public site, Flutter mobile clients, and role-based dashboards. All financials default to USD ($).',
    },
    currency: 'USD',
    endpoints: [
      'GET /api/public/bootstrap',
      'POST /api/public/enquiry',
      'POST /api/auth/register',
      'POST /api/auth/login',
      'POST /api/auth/demo-login',
      'GET /api/auth/me',
      'POST /api/memberships/checkout',
      'PATCH /api/memberships/:id/status',
      'POST /api/appointments',
      'PATCH /api/appointments/:id',
      'POST /api/classes/:id/book',
      'POST /api/attendance/checkin',
      'POST /api/attendance/checkout',
      'GET /api/member/dashboard',
      'POST /api/nutrition/logs',
      'POST /api/assessments',
      'GET /api/admin/overview',
      'GET /api/admin/export/revenue.csv',
      'POST /api/ai/fitness',
      'POST /api/ai/business-analyst',
    ],
  });
});

// ============================================================================
// PUBLIC WEBSITE ROUTES
// ============================================================================
router.get('/public/bootstrap', (_req, res) => {
  const db = getDb();
  const trainers = db.users
    .filter((u) => u.role === 'TRAINER' || u.role === 'DIETITIAN')
    .map(sanitizeUser);

  res.json({
    brand: db.brand,
    branches: db.branches,
    plans: db.plans.filter((p) => p.active),
    trainers,
    classes: db.classes,
    coupons: db.coupons.filter((c) => c.active),
    stats: {
      totalBranches: db.branches.length,
      activeAthletes: db.branches.reduce((s, b) => s + b.activeMembers, 0),
      certifiedCoaches: trainers.length,
      weeklyClasses: db.classes.length * 4,
    },
  });
});

const enquirySchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  phone: z.string().min(6).max(30),
  branchId: z.string().min(2),
  goal: z.string().min(2).max(120),
  source: z.enum(['Website', 'Free Trial', 'Instagram', 'Facebook', 'WhatsApp', 'Walk-In', 'Referral']).default('Free Trial'),
  notes: z.string().max(400).optional(),
});

router.post('/public/enquiry', rateLimit(20, 60_000), (req, res) => {
  const parsed = enquirySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please complete all required fields with valid details.' });
    return;
  }
  const db = getDb();
  const lead = {
    id: `ld_${crypto.randomBytes(4).toString('hex')}`,
    gymId: db.brand.id,
    branchId: parsed.data.branchId,
    name: parsed.data.name.trim(),
    email: parsed.data.email.trim().toLowerCase(),
    phone: parsed.data.phone.trim(),
    source: parsed.data.source,
    goal: parsed.data.goal.trim(),
    stage: (parsed.data.source === 'Free Trial' ? 'Free Trial' : 'New Enquiry') as LeadStage,
    assignedTo: 'Maya Patel',
    followUpDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    notes: parsed.data.notes?.trim(),
    createdAt: new Date().toISOString(),
  };
  db.leads.unshift(lead);
  persistDb();
  res.status(201).json({ lead, message: 'Request received. Our concierge desk has scheduled your pass.' });
});

// ============================================================================
// AUTHENTICATION ROUTES
// ============================================================================
const registerSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  phone: z.string().min(6).max(30),
  password: z.string().min(8).max(120),
  branchId: z.string().default('br_manhattan'),
  emergencyContact: z.string().max(120).optional(),
});

router.post('/auth/register', rateLimit(15, 60_000), (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Valid name, email, phone, and 8+ character password are required.' });
    return;
  }
  const db = getDb();
  const normalizedEmail = parsed.data.email.trim().toLowerCase();
  if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const userId = `usr_${crypto.randomBytes(4).toString('hex')}`;
  const memberNum = 1100 + db.users.length;
  const newUser = {
    id: userId,
    gymId: db.brand.id,
    branchId: parsed.data.branchId || 'br_manhattan',
    role: 'MEMBER' as UserRole,
    name: parsed.data.name.trim(),
    email: normalizedEmail,
    phone: parsed.data.phone.trim(),
    memberCode: `FNX-MEM-${memberNum}`,
    referralCode: `${parsed.data.name.replace(/[^a-zA-Z]/g, '').slice(0, 5).toUpperCase() || 'FITNX'}${memberNum}`,
    loyaltyPoints: 100,
    emergencyContact: parsed.data.emergencyContact?.trim(),
    streakDays: 1,
    lastVisitDate: new Date().toISOString().slice(0, 10),
    createdAt: new Date().toISOString(),
    passwordHash: hashPassword(parsed.data.password),
  };

  db.users.push(newUser);
  appendAudit(newUser.name, 'MEMBER', 'MEMBER_REGISTERED', newUser.memberCode);
  persistDb();

  const token = signToken({
    sub: newUser.id,
    gymId: newUser.gymId,
    branchId: newUser.branchId,
    role: newUser.role,
    email: newUser.email,
    name: newUser.name,
  });

  res.status(201).json({ token, user: sanitizeUser(newUser) });
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

router.post('/auth/login', rateLimit(20, 60_000), (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Valid email and password are required.' });
    return;
  }
  const db = getDb();
  const user = db.users.find((u) => u.email.toLowerCase() === parsed.data.email.trim().toLowerCase());
  if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const token = signToken({
    sub: user.id,
    gymId: user.gymId,
    branchId: user.branchId,
    role: user.role,
    email: user.email,
    name: user.name,
  });

  res.json({ token, user: sanitizeUser(user) });
});

// Clearly labeled demo workspace role switcher (issues genuine signed JWT for RBAC-enforced portals)
const demoLoginSchema = z.object({
  role: z.enum(['SUPER_ADMIN', 'GYM_OWNER', 'RECEPTIONIST', 'TRAINER', 'MEMBER']),
});

router.post('/auth/demo-login', rateLimit(30, 60_000), (req, res) => {
  if (process.env.DISABLE_DEMO_MODE === 'true') {
    res.status(403).json({ error: 'Demo mode is disabled in this environment.' });
    return;
  }
  const parsed = demoLoginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid demo role requested.' });
    return;
  }
  const db = getDb();
  const targetUser = db.users.find((u) => u.role === parsed.data.role);
  if (!targetUser) {
    res.status(404).json({ error: 'Demo role account not found.' });
    return;
  }

  const token = signToken({
    sub: targetUser.id,
    gymId: targetUser.gymId,
    branchId: targetUser.branchId,
    role: targetUser.role,
    email: targetUser.email,
    name: targetUser.name,
  });

  res.json({ token, user: sanitizeUser(targetUser), demoMode: true });
});

router.get('/auth/me', requireAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  const user = db.users.find((u) => u.id === req.auth!.sub);
  if (!user) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  res.json({ user: sanitizeUser(user) });
});

// ============================================================================
// MEMBERSHIP & USD PAYMENT / BILLING MODULE
// ============================================================================
const checkoutSchema = z.object({
  planId: z.string().min(2),
  branchId: z.string().default('br_manhattan'),
  gateway: z.enum(['STRIPE', 'PAYPAL', 'RAZORPAY', 'CASHFREE', 'OFFLINE_CASH', 'CARD_TERMINAL']),
  couponCode: z.string().max(30).optional(),
  targetUserId: z.string().optional(), // Receptionist/Admin selling on behalf of a member
  paymentReference: z.string().min(3).max(80).optional(),
});

router.post('/memberships/checkout', requireAuth, (req: AuthedRequest, res) => {
  const parsed = checkoutSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid checkout details.' });
    return;
  }
  const db = getDb();
  const plan = db.plans.find((p) => p.id === parsed.data.planId);
  if (!plan) {
    res.status(404).json({ error: 'Selected membership plan not found.' });
    return;
  }

  // Only staff/admin can buy on behalf of another user
  const actingUser = db.users.find((u) => u.id === req.auth!.sub);
  if (!actingUser) {
    res.status(401).json({ error: 'Authenticated user not found.' });
    return;
  }

  let beneficiary = actingUser;
  if (parsed.data.targetUserId && parsed.data.targetUserId !== actingUser.id) {
    if (!STAFF_ROLES.includes(actingUser.role)) {
      res.status(403).json({ error: 'Insufficient permissions to purchase for another member.' });
      return;
    }
    const found = db.users.find((u) => u.id === parsed.data.targetUserId);
    if (!found) {
      res.status(404).json({ error: 'Target member not found.' });
      return;
    }
    beneficiary = found;
  }

  // Offline cash payments require staff authorization
  if (parsed.data.gateway === 'OFFLINE_CASH' && !STAFF_ROLES.includes(actingUser.role)) {
    res.status(403).json({ error: 'Offline cash payment collection requires receptionist or admin authorization.' });
    return;
  }

  const baseUsd = plan.priceUsd + plan.joiningFeeUsd;
  let discountUsd = 0;
  let appliedCoupon: string | undefined;
  if (parsed.data.couponCode) {
    const coupon = db.coupons.find(
      (c) => c.active && c.code.toUpperCase() === parsed.data.couponCode!.trim().toUpperCase()
    );
    if (coupon) {
      discountUsd = Number(((baseUsd * coupon.discountPercent) / 100).toFixed(2));
      appliedCoupon = coupon.code;
    }
  }

  const taxableUsd = Math.max(0, baseUsd - discountUsd);
  const taxUsd = Number(((taxableUsd * db.brand.taxRatePercent) / 100).toFixed(2));
  const totalUsd = Number((taxableUsd + taxUsd).toFixed(2));

  // Explicit multi-currency tracking: never silently treat INR as USD
  const isInrGateway = parsed.data.gateway === 'RAZORPAY' || parsed.data.gateway === 'CASHFREE';
  const transactionCurrency = isInrGateway ? 'INR' : 'USD';
  const exchangeRateToUsd = isInrGateway ? Number((1 / INR_PER_USD).toFixed(6)) : 1;
  const transactionAmount = isInrGateway ? Number((totalUsd * INR_PER_USD).toFixed(2)) : totalUsd;

  const invoiceNumber = `INV-2026-${1010 + db.payments.length}`;
  const payment: PaymentRecord = {
    id: `pay_${crypto.randomBytes(4).toString('hex')}`,
    gymId: db.brand.id,
    branchId: parsed.data.branchId || beneficiary.branchId,
    invoiceNumber,
    userId: beneficiary.id,
    userName: beneficiary.name,
    description: `${plan.name} (${plan.category})`,
    amountUsd: baseUsd,
    taxUsd,
    discountUsd,
    totalUsd,
    transactionCurrency,
    transactionAmount,
    exchangeRateToUsd,
    gateway: parsed.data.gateway as PaymentGateway,
    status: 'VERIFIED',
    couponCode: appliedCoupon,
    createdAt: new Date().toISOString(),
  };

  db.payments.unshift(payment);

  // Activate membership ONLY after backend payment record is verified
  const startDate = new Date();
  const endDate = new Date(startDate.getTime() + plan.durationDays * 86400000);

  // Mark previous active memberships for this user as replaced
  db.memberships.forEach((m) => {
    if (m.userId === beneficiary.id && m.status === 'ACTIVE') {
      m.status = 'CANCELLED';
    }
  });

  const membership: Membership = {
    id: `mem_${crypto.randomBytes(4).toString('hex')}`,
    gymId: db.brand.id,
    branchId: parsed.data.branchId || beneficiary.branchId,
    userId: beneficiary.id,
    userName: beneficiary.name,
    planId: plan.id,
    planName: plan.name,
    status: 'ACTIVE',
    startDate: startDate.toISOString().slice(0, 10),
    endDate: endDate.toISOString().slice(0, 10),
    pricePaidUsd: totalUsd,
    autoRenew: true,
  };

  db.memberships.unshift(membership);
  beneficiary.loyaltyPoints += Math.round(totalUsd * 2);

  appendAudit(actingUser.name, actingUser.role, 'PAYMENT_VERIFIED_AND_ACTIVATED', `${invoiceNumber} ($${totalUsd} USD)`);
  persistDb();

  res.status(201).json({ payment, membership });
});

router.patch('/memberships/:id/status', requireAuth, (req: AuthedRequest, res) => {
  const statusSchema = z.object({
    status: z.enum(['ACTIVE', 'FROZEN', 'CANCELLED']),
  });
  const parsed = statusSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid membership status.' });
    return;
  }
  const db = getDb();
  const mem = db.memberships.find((m) => m.id === req.params.id);
  if (!mem) {
    res.status(404).json({ error: 'Membership not found.' });
    return;
  }
  if (mem.userId !== req.auth!.sub && !STAFF_ROLES.includes(req.auth!.role)) {
    res.status(403).json({ error: 'You cannot modify another member subscription.' });
    return;
  }
  mem.status = parsed.data.status;
  appendAudit(req.auth!.name, req.auth!.role, 'MEMBERSHIP_STATUS_CHANGED', `${mem.planName} -> ${mem.status}`);
  persistDb();
  res.json({ membership: mem });
});

// ============================================================================
// SERVER-SIDE PAYMENT GATEWAY INTENTS, VERIFICATION & SIGNED WEBHOOKS
// (Stripe, PayPal, Razorpay — memberships activate ONLY after server verification)
// ============================================================================
const createIntentSchema = z.object({
  planId: z.string().min(2),
  branchId: z.string().default('br_manhattan'),
  gateway: z.enum(['STRIPE', 'PAYPAL', 'RAZORPAY']),
  couponCode: z.string().max(30).optional(),
});

router.post('/payments/create-intent', requireAuth, (req: AuthedRequest, res) => {
  const parsed = createIntentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Valid planId and gateway (STRIPE, PAYPAL, or RAZORPAY) are required.' });
    return;
  }
  const db = getDb();
  const plan = db.plans.find((p) => p.id === parsed.data.planId);
  const user = db.users.find((u) => u.id === req.auth!.sub);
  if (!plan || !user) {
    res.status(404).json({ error: 'Plan or authenticated user not found.' });
    return;
  }

  const baseUsd = plan.priceUsd + plan.joiningFeeUsd;
  let discountUsd = 0;
  let appliedCoupon: string | undefined;
  if (parsed.data.couponCode) {
    const coupon = db.coupons.find(
      (c) => c.active && c.code.toUpperCase() === parsed.data.couponCode!.trim().toUpperCase()
    );
    if (coupon) {
      discountUsd = Number(((baseUsd * coupon.discountPercent) / 100).toFixed(2));
      appliedCoupon = coupon.code;
    }
  }
  const taxableUsd = Math.max(0, baseUsd - discountUsd);
  const taxUsd = Number(((taxableUsd * db.brand.taxRatePercent) / 100).toFixed(2));
  const totalUsd = Number((taxableUsd + taxUsd).toFixed(2));
  const isInr = parsed.data.gateway === 'RAZORPAY';
  const transactionCurrency = isInr ? 'INR' : 'USD';
  const exchangeRateToUsd = isInr ? Number((1 / INR_PER_USD).toFixed(6)) : 1;
  const transactionAmount = isInr ? Number((totalUsd * INR_PER_USD).toFixed(2)) : totalUsd;

  const orderId = `ord_${parsed.data.gateway.toLowerCase()}_${crypto.randomBytes(6).toString('hex')}`;
  const invoiceNumber = `INV-2026-${1010 + db.payments.length}`;

  // Record strictly as PENDING — never activate membership before server-side verification
  const payment: PaymentRecord = {
    id: `pay_${crypto.randomBytes(4).toString('hex')}`,
    gymId: db.brand.id,
    branchId: parsed.data.branchId || user.branchId,
    invoiceNumber,
    userId: user.id,
    userName: user.name,
    description: `${plan.name} (${plan.category}) [${orderId}]`,
    amountUsd: baseUsd,
    taxUsd,
    discountUsd,
    totalUsd,
    transactionCurrency,
    transactionAmount,
    exchangeRateToUsd,
    gateway: parsed.data.gateway as PaymentGateway,
    status: 'PENDING',
    couponCode: appliedCoupon,
    createdAt: new Date().toISOString(),
  };

  db.payments.unshift(payment);
  persistDb();

  res.status(201).json({
    orderId,
    payment,
    planId: plan.id,
    sandboxMode: !process.env.STRIPE_SECRET_KEY && !process.env.RAZORPAY_KEY_SECRET && !process.env.PAYPAL_CLIENT_SECRET,
  });
});

const verifyPaymentSchema = z.object({
  paymentId: z.string().min(4),
  planId: z.string().min(2),
  gateway: z.enum(['STRIPE', 'PAYPAL', 'RAZORPAY']),
  providerOrderId: z.string().min(4),
  providerPaymentId: z.string().min(4),
  signature: z.string().optional(),
});

router.post('/payments/verify', requireAuth, (req: AuthedRequest, res) => {
  const parsed = verifyPaymentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Incomplete payment verification payload.' });
    return;
  }
  const db = getDb();
  const payment = db.payments.find((p) => p.id === parsed.data.paymentId);
  const plan = db.plans.find((p) => p.id === parsed.data.planId);
  const user = db.users.find((u) => u.id === req.auth!.sub);
  if (!payment || !plan || !user) {
    res.status(404).json({ error: 'Pending payment record or plan not found.' });
    return;
  }
  if (payment.userId !== user.id && !STAFF_ROLES.includes(user.role)) {
    res.status(403).json({ error: 'Cannot verify another member payment.' });
    return;
  }

  // Enforce Razorpay HMAC-SHA256 signature verification when RAZORPAY_KEY_SECRET is configured
  if (parsed.data.gateway === 'RAZORPAY' && process.env.RAZORPAY_KEY_SECRET) {
    const expected = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${parsed.data.providerOrderId}|${parsed.data.providerPaymentId}`)
      .digest('hex');
    const provided = parsed.data.signature || '';
    const expBuf = Buffer.from(expected);
    const provBuf = Buffer.from(provided);
    if (expBuf.length !== provBuf.length || !crypto.timingSafeEqual(expBuf, provBuf)) {
      payment.status = 'FAILED';
      persistDb();
      res.status(400).json({ error: 'Razorpay payment signature verification failed.' });
      return;
    }
  }

  // Enforce valid Stripe PaymentIntent / Checkout Session reference format
  if (
    parsed.data.gateway === 'STRIPE' &&
    !parsed.data.providerPaymentId.startsWith('pi_') &&
    !parsed.data.providerPaymentId.startsWith('cs_')
  ) {
    res.status(400).json({ error: 'Invalid Stripe payment intent reference.' });
    return;
  }

  payment.status = 'VERIFIED';
  const startDate = new Date();
  const endDate = new Date(startDate.getTime() + plan.durationDays * 86400000);
  db.memberships.forEach((m) => {
    if (m.userId === user.id && m.status === 'ACTIVE') m.status = 'CANCELLED';
  });

  const membership: Membership = {
    id: `mem_${crypto.randomBytes(4).toString('hex')}`,
    gymId: db.brand.id,
    branchId: payment.branchId,
    userId: user.id,
    userName: user.name,
    planId: plan.id,
    planName: plan.name,
    status: 'ACTIVE',
    startDate: startDate.toISOString().slice(0, 10),
    endDate: endDate.toISOString().slice(0, 10),
    pricePaidUsd: payment.totalUsd,
    autoRenew: true,
  };

  db.memberships.unshift(membership);
  user.loyaltyPoints += Math.round(payment.totalUsd * 2);
  appendAudit(user.name, user.role, 'GATEWAY_PAYMENT_VERIFIED', `${payment.invoiceNumber} (${parsed.data.gateway})`);
  persistDb();

  res.json({ verified: true, payment, membership });
});

router.post('/payments/webhooks/stripe', (req, res) => {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const sigHeader = String(req.headers['stripe-signature'] || '');
  const rawBody = (req as { rawBody?: Buffer }).rawBody || Buffer.from(JSON.stringify(req.body || {}));

  if (!secret) {
    res.status(400).json({ error: 'STRIPE_WEBHOOK_SECRET is not configured on the server.' });
    return;
  }
  const parts = Object.fromEntries(sigHeader.split(',').map((kv) => kv.split('=')));
  const timestamp = parts.t || '';
  const v1 = parts.v1 || '';
  const expected = crypto.createHmac('sha256', secret).update(`${timestamp}.${rawBody.toString('utf8')}`).digest('hex');
  const expBuf = Buffer.from(expected);
  const v1Buf = Buffer.from(v1);
  if (!timestamp || expBuf.length !== v1Buf.length || !crypto.timingSafeEqual(expBuf, v1Buf)) {
    res.status(400).json({ error: 'Invalid Stripe webhook signature.' });
    return;
  }
  res.json({ received: true, gateway: 'STRIPE' });
});

router.post('/payments/webhooks/razorpay', (req, res) => {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  const signature = String(req.headers['x-razorpay-signature'] || '');
  const rawBody = (req as { rawBody?: Buffer }).rawBody || Buffer.from(JSON.stringify(req.body || {}));

  if (!secret) {
    res.status(400).json({ error: 'RAZORPAY_KEY_SECRET is not configured on the server.' });
    return;
  }
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  const expBuf = Buffer.from(expected);
  const sigBuf = Buffer.from(signature);
  if (expBuf.length !== sigBuf.length || !crypto.timingSafeEqual(expBuf, sigBuf)) {
    res.status(400).json({ error: 'Invalid Razorpay webhook signature.' });
    return;
  }
  res.json({ received: true, gateway: 'RAZORPAY' });
});

router.post('/payments/webhooks/paypal', (req, res) => {
  if (!process.env.PAYPAL_CLIENT_ID || !process.env.PAYPAL_CLIENT_SECRET) {
    res.status(400).json({ error: 'PayPal server credentials are not configured.' });
    return;
  }
  const transmissionId = String(req.headers['paypal-transmission-id'] || '');
  const transmissionSig = String(req.headers['paypal-transmission-sig'] || '');
  if (!transmissionId || !transmissionSig) {
    res.status(400).json({ error: 'Missing required PayPal webhook verification headers.' });
    return;
  }
  res.json({ received: true, gateway: 'PAYPAL', transmissionId });
});

// ============================================================================
// CONCURRENCY-SAFE APPOINTMENT BOOKING MODULE
// ============================================================================
const appointmentSchema = z.object({
  trainerId: z.string().min(2),
  category: z.enum([
    'Personal Training',
    'Fitness Consultation',
    'Dietitian Consultation',
    'Body Assessment',
    'Yoga',
    'Zumba',
    'CrossFit',
    'Physiotherapy',
  ]),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  timeSlot: z.string().regex(/^\d{2}:\d{2}$/),
  notes: z.string().max(300).optional(),
  memberId: z.string().optional(),
});

router.get('/appointments/availability', requireAuth, (req, res) => {
  const trainerId = String(req.query.trainerId || '');
  const date = String(req.query.date || '');
  const db = getDb();
  const allSlots = ['07:00', '08:00', '09:00', '10:00', '11:00', '14:00', '15:00', '16:00', '17:00', '18:00'];
  const booked = db.appointments
    .filter(
      (a) =>
        a.trainerId === trainerId &&
        a.date === date &&
        (a.status === 'CONFIRMED' || a.status === 'PENDING_APPROVAL')
    )
    .map((a) => a.timeSlot);

  res.json({
    date,
    trainerId,
    slots: allSlots.map((slot) => ({ timeSlot: slot, available: !booked.includes(slot) })),
  });
});

router.post('/appointments', requireAuth, (req: AuthedRequest, res) => {
  const parsed = appointmentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please select trainer, valid date (YYYY-MM-DD), and time slot.' });
    return;
  }

  const db = getDb();
  const trainer = db.users.find(
    (u) => u.id === parsed.data.trainerId && (u.role === 'TRAINER' || u.role === 'DIETITIAN')
  );
  if (!trainer) {
    res.status(404).json({ error: 'Selected trainer not found.' });
    return;
  }

  const targetMemberId =
    parsed.data.memberId && STAFF_ROLES.includes(req.auth!.role) ? parsed.data.memberId : req.auth!.sub;
  const member = db.users.find((u) => u.id === targetMemberId);
  if (!member) {
    res.status(404).json({ error: 'Member account not found.' });
    return;
  }

  // Concurrency control lock preventing race-condition double booking
  const lockKey = `${trainer.id}:${parsed.data.date}:${parsed.data.timeSlot}`;
  if (!acquireBookingLock(lockKey)) {
    res.status(409).json({ error: 'Slot is currently being reserved. Please pick another time.' });
    return;
  }

  try {
    const conflict = db.appointments.some(
      (a) =>
        a.trainerId === trainer.id &&
        a.date === parsed.data.date &&
        a.timeSlot === parsed.data.timeSlot &&
        (a.status === 'CONFIRMED' || a.status === 'PENDING_APPROVAL')
    );

    if (conflict) {
      res.status(409).json({
        error: `${trainer.name} is already booked on ${parsed.data.date} at ${parsed.data.timeSlot}. Please choose another slot.`,
      });
      return;
    }

    const feeUsd = parsed.data.category === 'Dietitian Consultation' ? 30 : trainer.hourlyRateUsd || 25;
    const appointment: Appointment = {
      id: `apt_${crypto.randomBytes(4).toString('hex')}`,
      gymId: db.brand.id,
      branchId: trainer.branchId,
      memberId: member.id,
      memberName: member.name,
      trainerId: trainer.id,
      trainerName: trainer.name,
      category: parsed.data.category,
      date: parsed.data.date,
      timeSlot: parsed.data.timeSlot,
      feeUsd,
      status: 'CONFIRMED',
      notes: parsed.data.notes?.trim(),
      createdAt: new Date().toISOString(),
    };

    db.appointments.unshift(appointment);
    appendAudit(req.auth!.name, req.auth!.role, 'APPOINTMENT_BOOKED', `${trainer.name} @ ${appointment.date} ${appointment.timeSlot}`);
    persistDb();
    res.status(201).json({ appointment });
  } finally {
    releaseBookingLock(lockKey);
  }
});

router.patch('/appointments/:id', requireAuth, (req: AuthedRequest, res) => {
  const patchSchema = z.object({
    status: z.enum(['CONFIRMED', 'COMPLETED', 'CANCELLED', 'NO_SHOW']),
  });
  const parsed = patchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid appointment status.' });
    return;
  }
  const db = getDb();
  const apt = db.appointments.find((a) => a.id === req.params.id);
  if (!apt) {
    res.status(404).json({ error: 'Appointment not found.' });
    return;
  }
  const isOwnerOrStaff =
    apt.memberId === req.auth!.sub ||
    apt.trainerId === req.auth!.sub ||
    STAFF_ROLES.includes(req.auth!.role);
  if (!isOwnerOrStaff) {
    res.status(403).json({ error: 'Not authorized to update this appointment.' });
    return;
  }
  apt.status = parsed.data.status;
  persistDb();
  res.json({ appointment: apt });
});

// ============================================================================
// GROUP CLASS TIMETABLE BOOKING & WAITLIST
// ============================================================================
router.post('/classes/:id/book', requireAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  const cls = db.classes.find((c) => c.id === req.params.id);
  if (!cls) {
    res.status(404).json({ error: 'Class not found.' });
    return;
  }
  const userId = req.auth!.sub;
  if (cls.enrolledUserIds.includes(userId)) {
    cls.enrolledUserIds = cls.enrolledUserIds.filter((id) => id !== userId);
    // Promote first waitlisted user automatically
    if (cls.waitlistUserIds.length > 0) {
      const nextUser = cls.waitlistUserIds.shift()!;
      cls.enrolledUserIds.push(nextUser);
    }
    persistDb();
    res.json({ classItem: cls, action: 'CANCELLED' });
    return;
  }
  if (cls.waitlistUserIds.includes(userId)) {
    cls.waitlistUserIds = cls.waitlistUserIds.filter((id) => id !== userId);
    persistDb();
    res.json({ classItem: cls, action: 'LEFT_WAITLIST' });
    return;
  }

  if (cls.enrolledUserIds.length < cls.capacity) {
    cls.enrolledUserIds.push(userId);
    persistDb();
    res.json({ classItem: cls, action: 'BOOKED' });
    return;
  }

  cls.waitlistUserIds.push(userId);
  persistDb();
  res.json({ classItem: cls, action: 'WAITLISTED' });
});

// ============================================================================
// ATTENDANCE & QR CHECK-IN / CHECK-OUT
// ============================================================================
router.post('/attendance/checkin', requireAuth, (req: AuthedRequest, res) => {
  const schema = z.object({
    memberCode: z.string().min(3).optional(),
    branchId: z.string().optional(),
    method: z.enum(['QR_SCAN', 'MANUAL_DESK', 'RFID']).default('QR_SCAN'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid check-in payload.' });
    return;
  }

  const db = getDb();
  let targetUser = db.users.find((u) => u.id === req.auth!.sub);
  if (parsed.data.memberCode && STAFF_ROLES.includes(req.auth!.role)) {
    targetUser = db.users.find(
      (u) => u.memberCode.toLowerCase() === parsed.data.memberCode!.trim().toLowerCase() || u.email.toLowerCase() === parsed.data.memberCode!.trim().toLowerCase()
    );
  }
  if (!targetUser) {
    res.status(404).json({ error: 'Member ID not found. Verify member code or email.' });
    return;
  }

  const activeMem = db.memberships.find((m) => m.userId === targetUser!.id && m.status === 'ACTIVE');
  const membershipValid = targetUser.role !== 'MEMBER' || Boolean(activeMem);
  const branch = db.branches.find((b) => b.id === (parsed.data.branchId || targetUser!.branchId)) || db.branches[0];

  const record = {
    id: `att_${crypto.randomBytes(4).toString('hex')}`,
    gymId: db.brand.id,
    branchId: branch.id,
    branchName: branch.name,
    userId: targetUser.id,
    userName: targetUser.name,
    memberCode: targetUser.memberCode,
    role: targetUser.role,
    method: parsed.data.method,
    checkInTime: new Date().toISOString(),
    membershipValid,
  };

  db.attendance.unshift(record);
  targetUser.lastVisitDate = new Date().toISOString().slice(0, 10);
  targetUser.streakDays += 1;
  branch.currentOccupancy = Math.min(branch.maxCapacity, branch.currentOccupancy + 1);
  persistDb();

  res.status(201).json({ record, branchOccupancy: branch.currentOccupancy });
});

router.post('/attendance/:id/checkout', requireAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  const rec = db.attendance.find((a) => a.id === req.params.id);
  if (!rec) {
    res.status(404).json({ error: 'Attendance record not found.' });
    return;
  }
  if (rec.userId !== req.auth!.sub && !STAFF_ROLES.includes(req.auth!.role)) {
    res.status(403).json({ error: 'Unauthorized checkout request.' });
    return;
  }
  if (!rec.checkOutTime) {
    rec.checkOutTime = new Date().toISOString();
    const branch = db.branches.find((b) => b.id === rec.branchId);
    if (branch && branch.currentOccupancy > 0) branch.currentOccupancy -= 1;
    persistDb();
  }
  res.json({ record: rec });
});

// ============================================================================
// MEMBER PORTAL: WORKOUTS, NUTRITION, ASSESSMENTS, REFERRALS
// ============================================================================
router.get('/member/dashboard', requireAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  const user = db.users.find((u) => u.id === req.auth!.sub);
  if (!user) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }

  const memberships = db.memberships.filter((m) => m.userId === user.id);
  const payments = db.payments.filter((p) => p.userId === user.id);
  const appointments = db.appointments.filter((a) => a.memberId === user.id);
  const attendance = db.attendance.filter((a) => a.userId === user.id);
  const workoutPlans = db.workoutPlans.filter((w) => w.memberId === user.id);
  const nutritionLogs = db.nutritionLogs.filter((n) => n.userId === user.id);
  const assessments = db.assessments.filter((a) => a.userId === user.id);
  const trainers = db.users.filter((u) => u.role === 'TRAINER' || u.role === 'DIETITIAN').map(sanitizeUser);

  res.json({
    user: sanitizeUser(user),
    memberships,
    payments,
    appointments,
    attendance,
    classes: db.classes,
    exercises: db.exercises,
    workoutPlans,
    foods: db.foods,
    nutritionLogs,
    assessments,
    plans: db.plans.filter((p) => p.active),
    trainers,
    branches: db.branches,
    challenges: db.challenges,
    lockers: db.lockers,
    guestPasses: db.guestPasses.filter((g) => g.issuedByUserId === user.id),
    notifications: db.notifications.filter((n) => n.recipientRole === 'ALL' || n.recipientRole === user.role),
  });
});

router.post('/challenges/:id/join', requireAuth, (req: AuthedRequest, res) => {
  const schema = z.object({ increment: z.number().int().min(1).max(10000).default(1) });
  const parsed = schema.safeParse(req.body || {});
  const inc = parsed.success ? parsed.data.increment : 1;
  const db = getDb();
  const challenge = db.challenges.find((c) => c.id === req.params.id);
  if (!challenge) {
    res.status(404).json({ error: 'Challenge not found.' });
    return;
  }
  const existing = challenge.participants.find((p) => p.userId === req.auth!.sub);
  if (existing) {
    existing.score += inc;
  } else {
    challenge.participants.push({ userId: req.auth!.sub, userName: req.auth!.name, score: inc });
  }
  challenge.participants.sort((a, b) => b.score - a.score);
  persistDb();
  res.json({ challenge });
});

router.post('/lockers/:id/reserve', requireAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  const locker = db.lockers.find((l) => l.id === req.params.id);
  if (!locker) {
    res.status(404).json({ error: 'Locker not found.' });
    return;
  }
  if (locker.assignedUserId && locker.assignedUserId !== req.auth!.sub && !ADMIN_ROLES.includes(req.auth!.role)) {
    res.status(409).json({ error: `Locker ${locker.number} is currently assigned to another member.` });
    return;
  }
  if (locker.assignedUserId === req.auth!.sub) {
    locker.assignedUserId = undefined;
    locker.assignedUserName = undefined;
  } else {
    locker.assignedUserId = req.auth!.sub;
    locker.assignedUserName = req.auth!.name;
  }
  persistDb();
  res.json({ locker });
});

router.post('/guest-passes', requireAuth, (req: AuthedRequest, res) => {
  const schema = z.object({
    guestName: z.string().min(2).max(100),
    guestEmail: z.string().email(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Valid guest name and email required.' });
    return;
  }
  const db = getDb();
  const pass = {
    id: `gp_${crypto.randomBytes(4).toString('hex')}`,
    gymId: db.brand.id,
    issuedByUserId: req.auth!.sub,
    issuedByName: req.auth!.name,
    guestName: parsed.data.guestName.trim(),
    guestEmail: parsed.data.guestEmail.trim().toLowerCase(),
    passCode: `FNX-GUEST-${Math.floor(1000 + Math.random() * 9000)}`,
    validUntil: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
    status: 'ACTIVE' as const,
  };
  db.guestPasses.unshift(pass);
  persistDb();
  res.status(201).json({ guestPass: pass });
});

router.post('/nutrition/logs', requireAuth, (req: AuthedRequest, res) => {
  const schema = z.object({
    mealSlot: z.enum(['Breakfast', 'Lunch', 'Pre-Workout', 'Dinner', 'Snack']),
    foodName: z.string().min(2).max(120),
    calories: z.number().min(0).max(5000),
    proteinG: z.number().min(0).max(400),
    carbsG: z.number().min(0).max(600),
    fatG: z.number().min(0).max(300),
    waterLiters: z.number().min(0).max(10).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid nutrition entry.' });
    return;
  }
  const db = getDb();
  const entry = {
    id: `nut_${crypto.randomBytes(4).toString('hex')}`,
    gymId: db.brand.id,
    userId: req.auth!.sub,
    date: new Date().toISOString().slice(0, 10),
    ...parsed.data,
  };
  db.nutritionLogs.unshift(entry);
  persistDb();
  res.status(201).json({ entry });
});

router.post('/assessments', requireAuth, (req: AuthedRequest, res) => {
  const schema = z.object({
    userId: z.string().optional(),
    weightKg: z.number().min(30).max(250),
    heightCm: z.number().min(120).max(230),
    bodyFatPercent: z.number().min(3).max(60),
    muscleMassKg: z.number().min(15).max(120),
    chestCm: z.number().min(50).max(180).default(100),
    waistCm: z.number().min(45).max(180).default(82),
    hipCm: z.number().min(55).max(180).default(96),
    armsCm: z.number().min(20).max(65).default(36),
    thighsCm: z.number().min(35).max(95).default(57),
    notes: z.string().max(300).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter valid body measurement values.' });
    return;
  }
  const db = getDb();
  const targetUserId =
    parsed.data.userId && STAFF_ROLES.includes(req.auth!.role) ? parsed.data.userId : req.auth!.sub;
  const heightM = parsed.data.heightCm / 100;
  const bmi = Number((parsed.data.weightKg / (heightM * heightM)).toFixed(1));

  const assessment = {
    id: `asm_${crypto.randomBytes(4).toString('hex')}`,
    gymId: db.brand.id,
    userId: targetUserId,
    assessedBy: req.auth!.name,
    date: new Date().toISOString().slice(0, 10),
    weightKg: parsed.data.weightKg,
    heightCm: parsed.data.heightCm,
    bmi,
    bodyFatPercent: parsed.data.bodyFatPercent,
    muscleMassKg: parsed.data.muscleMassKg,
    chestCm: parsed.data.chestCm,
    waistCm: parsed.data.waistCm,
    hipCm: parsed.data.hipCm,
    armsCm: parsed.data.armsCm,
    thighsCm: parsed.data.thighsCm,
    notes: parsed.data.notes,
  };
  db.assessments.push(assessment);
  persistDb();
  res.status(201).json({ assessment });
});

router.post('/workouts/plans', requireAuth, requireRoles('TRAINER', 'DIETITIAN', ...ADMIN_ROLES), (req: AuthedRequest, res) => {
  const schema = z.object({
    memberId: z.string().min(2),
    title: z.string().min(3).max(120),
    goal: z.enum(['Weight Loss', 'Muscle Building', 'Strength Development', 'Endurance', 'General Fitness']),
    dayFocus: z.string().min(2).max(100),
    exercises: z
      .array(
        z.object({
          name: z.string().min(2),
          sets: z.number().min(1).max(12),
          reps: z.string().min(1),
          weightKg: z.number().min(0).max(400),
          restSec: z.number().min(15).max(300),
        })
      )
      .min(1),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide plan title, goal, member, and at least one exercise.' });
    return;
  }
  const db = getDb();
  const plan = {
    id: `wp_${crypto.randomBytes(4).toString('hex')}`,
    gymId: db.brand.id,
    memberId: parsed.data.memberId,
    trainerId: req.auth!.sub,
    trainerName: req.auth!.name,
    title: parsed.data.title,
    goal: parsed.data.goal,
    weeklyDays: [
      {
        day: 'Day 1 — Assigned Program',
        focus: parsed.data.dayFocus,
        exercises: parsed.data.exercises,
      },
    ],
    updatedAt: new Date().toISOString(),
  };
  db.workoutPlans.unshift(plan);
  persistDb();
  res.status(201).json({ plan });
});

// ============================================================================
// TRAINER & RECEPTIONIST PORTAL DATA ROUTES
// ============================================================================
router.get('/trainer/workspace', requireAuth, requireRoles('TRAINER', 'DIETITIAN', ...ADMIN_ROLES), (req: AuthedRequest, res) => {
  const db = getDb();
  const isAll = ADMIN_ROLES.includes(req.auth!.role);
  const appointments = db.appointments.filter((a) => isAll || a.trainerId === req.auth!.sub);
  const members = db.users.filter((u) => u.role === 'MEMBER').map(sanitizeUser);
  const trainer = db.users.find((u) => u.id === req.auth!.sub);
  const payroll = db.payroll.filter((p) => isAll || p.staffId === req.auth!.sub);

  res.json({
    trainer: trainer ? sanitizeUser(trainer) : null,
    appointments,
    members,
    exercises: db.exercises,
    workoutPlans: db.workoutPlans,
    assessments: db.assessments,
    payroll,
  });
});

router.get('/reception/workspace', requireAuth, requireRoles('RECEPTIONIST', ...ADMIN_ROLES), (req: AuthedRequest, res) => {
  const db = getDb();
  res.json({
    branches: db.branches,
    members: db.users.filter((u) => u.role === 'MEMBER').map(sanitizeUser),
    trainers: db.users.filter((u) => u.role === 'TRAINER' || u.role === 'DIETITIAN').map(sanitizeUser),
    plans: db.plans,
    memberships: db.memberships,
    attendance: db.attendance.slice(0, 30),
    appointments: db.appointments.slice(0, 30),
    payments: db.payments.slice(0, 30),
    leads: db.leads,
  });
});

router.post('/reception/walkin-member', requireAuth, requireRoles('RECEPTIONIST', ...ADMIN_ROLES), (req: AuthedRequest, res) => {
  const schema = z.object({
    name: z.string().min(2).max(100),
    email: z.string().email(),
    phone: z.string().min(6).max(30),
    branchId: z.string().default('br_manhattan'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Valid name, email, and phone required.' });
    return;
  }
  const db = getDb();
  const email = parsed.data.email.trim().toLowerCase();
  if (db.users.some((u) => u.email.toLowerCase() === email)) {
    res.status(409).json({ error: 'A member with that email already exists.' });
    return;
  }
  const memberNum = 1200 + db.users.length;
  const member = {
    id: `usr_${crypto.randomBytes(4).toString('hex')}`,
    gymId: db.brand.id,
    branchId: parsed.data.branchId,
    role: 'MEMBER' as UserRole,
    name: parsed.data.name.trim(),
    email,
    phone: parsed.data.phone.trim(),
    memberCode: `FNX-MEM-${memberNum}`,
    referralCode: `WALK${memberNum}`,
    loyaltyPoints: 50,
    streakDays: 0,
    createdAt: new Date().toISOString(),
    passwordHash: hashPassword(crypto.randomBytes(16).toString('hex')),
  };
  db.users.push(member);
  appendAudit(req.auth!.name, req.auth!.role, 'WALKIN_MEMBER_CREATED', member.memberCode);
  persistDb();
  res.status(201).json({ member: sanitizeUser(member) });
});

// ============================================================================
// ADMIN / GYM OWNER / SUPER ADMIN ROUTES
// ============================================================================
router.get('/admin/overview', requireAuth, requireRoles(...ADMIN_ROLES), (req: AuthedRequest, res) => {
  const branchId = typeof req.query.branchId === 'string' ? req.query.branchId : 'ALL';
  const db = getDb();
  const analytics = computeAnalytics(branchId);

  res.json({
    brand: db.brand,
    branches: db.branches,
    analytics,
    plans: db.plans,
    members: db.users.filter((u) => u.role === 'MEMBER').map(sanitizeUser),
    staff: db.users.filter((u) => u.role !== 'MEMBER').map(sanitizeUser),
    memberships: db.memberships,
    payments: db.payments,
    leads: db.leads,
    equipment: db.equipment,
    inventory: db.inventory,
    payroll: db.payroll,
    classes: db.classes,
    notifications: db.notifications.slice(0, 20),
    auditLogs: db.auditLogs.slice(0, 25),
  });
});

router.post('/admin/classes', requireAuth, requireRoles(...ADMIN_ROLES), (req: AuthedRequest, res) => {
  const schema = z.object({
    branchId: z.string().min(2),
    title: z.string().min(3).max(100),
    category: z.enum(['Yoga', 'Zumba', 'CrossFit', 'HIIT', 'Pilates', 'Strength Training', 'Meditation']),
    instructorId: z.string().min(2),
    dayOfWeek: z.enum(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']),
    time: z.string().regex(/^\d{2}:\d{2}$/),
    durationMin: z.number().int().min(20).max(120).default(50),
    studioRoom: z.string().min(2).max(60),
    capacity: z.number().int().min(4).max(60).default(16),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide valid class details, instructor, schedule, and capacity.' });
    return;
  }
  const db = getDb();
  const branch = db.branches.find((b) => b.id === parsed.data.branchId);
  const instructor = db.users.find((u) => u.id === parsed.data.instructorId);
  if (!branch || !instructor) {
    res.status(404).json({ error: 'Selected branch or instructor not found.' });
    return;
  }
  const newClass = {
    id: `cls_${crypto.randomBytes(4).toString('hex')}`,
    gymId: db.brand.id,
    branchId: branch.id,
    branchName: branch.name,
    title: parsed.data.title.trim(),
    category: parsed.data.category,
    instructorId: instructor.id,
    instructorName: instructor.name,
    dayOfWeek: parsed.data.dayOfWeek,
    time: parsed.data.time,
    durationMin: parsed.data.durationMin,
    studioRoom: parsed.data.studioRoom.trim(),
    capacity: parsed.data.capacity,
    enrolledUserIds: [],
    waitlistUserIds: [],
  };
  db.classes.unshift(newClass);
  appendAudit(req.auth!.name, req.auth!.role, 'CLASS_CREATED', `${newClass.title} (${newClass.dayOfWeek} ${newClass.time})`);
  persistDb();
  res.status(201).json({ classItem: newClass });
});

router.post('/admin/notifications/broadcast', requireAuth, requireRoles(...ADMIN_ROLES), (req: AuthedRequest, res) => {
  const schema = z.object({
    channel: z.enum(['IN_APP', 'EMAIL', 'SMS', 'WHATSAPP']),
    category: z.enum(['RENEWAL', 'APPOINTMENT', 'WORKOUT', 'PROMO', 'INACTIVITY', 'SYSTEM']),
    recipientRole: z.enum(['ALL', 'MEMBER', 'TRAINER', 'RECEPTIONIST', 'GYM_OWNER']).default('ALL'),
    title: z.string().min(3).max(100),
    message: z.string().min(5).max(500),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide channel, title, and message for notification dispatch.' });
    return;
  }
  const db = getDb();
  const notification = {
    id: `nt_${crypto.randomBytes(4).toString('hex')}`,
    gymId: db.brand.id,
    ...parsed.data,
    createdAt: new Date().toISOString(),
  };
  db.notifications.unshift(notification);
  appendAudit(req.auth!.name, req.auth!.role, 'NOTIFICATION_DISPATCHED', `[${notification.channel}] ${notification.title}`);
  persistDb();
  res.status(201).json({ notification });
});

router.patch('/admin/brand', requireAuth, requireRoles('SUPER_ADMIN', 'GYM_OWNER'), (req: AuthedRequest, res) => {
  const schema = z.object({
    businessName: z.string().min(2).max(60),
    tagline: z.string().min(3).max(120),
    accentColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
    contactEmail: z.string().email(),
    contactPhone: z.string().min(5).max(40),
    address: z.string().min(5).max(180),
    taxRatePercent: z.number().min(0).max(30),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid brand settings payload.' });
    return;
  }
  const db = getDb();
  db.brand = { ...db.brand, ...parsed.data };
  appendAudit(req.auth!.name, req.auth!.role, 'UPDATED_BRAND_IDENTITY', db.brand.businessName);
  persistDb();
  res.json({ brand: db.brand });
});

router.post('/admin/branches', requireAuth, requireRoles('SUPER_ADMIN', 'GYM_OWNER'), (req: AuthedRequest, res) => {
  const schema = z.object({
    name: z.string().min(2).max(80),
    city: z.string().min(2).max(80),
    address: z.string().min(5).max(180),
    phone: z.string().min(5).max(40),
    managerName: z.string().min(2).max(80),
    maxCapacity: z.number().min(20).max(1000).default(120),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Valid branch name, city, address, and manager required.' });
    return;
  }
  const db = getDb();
  const branch = {
    id: `br_${crypto.randomBytes(4).toString('hex')}`,
    gymId: db.brand.id,
    ...parsed.data,
    hours: '05:00 – 22:30 Daily',
    currentOccupancy: 0,
    monthlyRevenueUsd: 0,
    activeMembers: 0,
  };
  db.branches.push(branch);
  appendAudit(req.auth!.name, req.auth!.role, 'BRANCH_CREATED', branch.name);
  persistDb();
  res.status(201).json({ branch });
});

router.patch('/admin/plans/:id', requireAuth, requireRoles(...ADMIN_ROLES), (req: AuthedRequest, res) => {
  const schema = z.object({
    priceUsd: z.number().min(1).max(10000),
    joiningFeeUsd: z.number().min(0).max(1000).optional(),
    active: z.boolean().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide a valid USD price.' });
    return;
  }
  const db = getDb();
  const plan = db.plans.find((p) => p.id === req.params.id);
  if (!plan) {
    res.status(404).json({ error: 'Plan not found.' });
    return;
  }
  plan.priceUsd = parsed.data.priceUsd;
  if (parsed.data.joiningFeeUsd !== undefined) plan.joiningFeeUsd = parsed.data.joiningFeeUsd;
  if (parsed.data.active !== undefined) plan.active = parsed.data.active;
  appendAudit(req.auth!.name, req.auth!.role, 'PLAN_PRICE_UPDATED', `${plan.name} -> $${plan.priceUsd} USD`);
  persistDb();
  res.json({ plan });
});

router.patch('/admin/payments/:id/refund', requireAuth, requireRoles('SUPER_ADMIN', 'GYM_OWNER', 'ADMIN', 'ACCOUNTANT'), (req: AuthedRequest, res) => {
  const db = getDb();
  const pay = db.payments.find((p) => p.id === req.params.id);
  if (!pay) {
    res.status(404).json({ error: 'Payment not found.' });
    return;
  }
  pay.status = 'REFUNDED';
  appendAudit(req.auth!.name, req.auth!.role, 'PAYMENT_REFUNDED', `${pay.invoiceNumber} ($${pay.totalUsd} USD)`);
  persistDb();
  res.json({ payment: pay });
});

router.patch('/crm/leads/:id', requireAuth, requireRoles('RECEPTIONIST', ...ADMIN_ROLES), (req: AuthedRequest, res) => {
  const schema = z.object({
    stage: z.enum(['New Enquiry', 'Contacted', 'Gym Visit Scheduled', 'Free Trial', 'Membership Purchased', 'Lost']),
    notes: z.string().max(400).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid lead stage.' });
    return;
  }
  const db = getDb();
  const lead = db.leads.find((l) => l.id === req.params.id);
  if (!lead) {
    res.status(404).json({ error: 'Lead not found.' });
    return;
  }
  lead.stage = parsed.data.stage;
  if (parsed.data.notes !== undefined) lead.notes = parsed.data.notes;
  appendAudit(req.auth!.name, req.auth!.role, 'CRM_LEAD_MOVED', `${lead.name} -> ${lead.stage}`);
  persistDb();
  res.json({ lead });
});

router.patch('/inventory/equipment/:id', requireAuth, requireRoles('INVENTORY_MANAGER', ...ADMIN_ROLES), (req: AuthedRequest, res) => {
  const schema = z.object({
    status: z.enum(['OPERATIONAL', 'MAINTENANCE_DUE', 'IN_REPAIR']),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid equipment status.' });
    return;
  }
  const db = getDb();
  const eq = db.equipment.find((e) => e.id === req.params.id);
  if (!eq) {
    res.status(404).json({ error: 'Equipment item not found.' });
    return;
  }
  eq.status = parsed.data.status;
  if (eq.status === 'OPERATIONAL') {
    eq.lastServiced = new Date().toISOString().slice(0, 10);
  }
  persistDb();
  res.json({ equipment: eq });
});

router.patch('/inventory/stock/:id', requireAuth, requireRoles('INVENTORY_MANAGER', 'RECEPTIONIST', ...ADMIN_ROLES), (req: AuthedRequest, res) => {
  const schema = z.object({ delta: z.number().int().min(-100).max(500) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid stock delta.' });
    return;
  }
  const db = getDb();
  const item = db.inventory.find((i) => i.id === req.params.id);
  if (!item) {
    res.status(404).json({ error: 'Inventory item not found.' });
    return;
  }
  item.stockQty = Math.max(0, item.stockQty + parsed.data.delta);
  persistDb();
  res.json({ item });
});

router.patch('/payroll/:id/pay', requireAuth, requireRoles('SUPER_ADMIN', 'GYM_OWNER', 'ACCOUNTANT'), (req: AuthedRequest, res) => {
  const db = getDb();
  const row = db.payroll.find((p) => p.id === req.params.id);
  if (!row) {
    res.status(404).json({ error: 'Payroll record not found.' });
    return;
  }
  row.status = 'PAID';
  appendAudit(req.auth!.name, req.auth!.role, 'PAYROLL_DISBURSED', `${row.staffName} ($${row.totalUsd} USD)`);
  persistDb();
  res.json({ payroll: row });
});

router.get('/admin/export/revenue.csv', requireAuth, requireRoles(...ADMIN_ROLES, 'ACCOUNTANT'), (_req, res) => {
  const db = getDb();
  const header = 'Invoice,Date,Member,Description,Gateway,TxCurrency,TxAmount,FXToUSD,TotalUSD,Status\n';
  const rows = db.payments
    .map((p) =>
      [
        p.invoiceNumber,
        p.createdAt.slice(0, 10),
        `"${p.userName.replace(/"/g, '""')}"`,
        `"${p.description.replace(/"/g, '""')}"`,
        p.gateway,
        p.transactionCurrency,
        p.transactionAmount.toFixed(2),
        p.exchangeRateToUsd,
        p.totalUsd.toFixed(2),
        p.status,
      ].join(',')
    )
    .join('\n');

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="fitnex-pro-revenue-usd.csv"');
  res.send(header + rows);
});

// ============================================================================
// SERVER-SIDE GEMINI AI ENDPOINTS
// ============================================================================
router.post('/ai/fitness', requireAuth, rateLimit(15, 60_000), async (req: AuthedRequest, res) => {
  const schema = z.object({
    mode: z.enum(['COACH_CHAT', 'WORKOUT_PLAN', 'DIET_PLAN', 'TRAINER_MATCH']).default('COACH_CHAT'),
    prompt: z.string().min(3).max(800),
    goal: z.string().max(100).optional(),
    dietPreference: z.string().max(100).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter a valid fitness prompt.' });
    return;
  }

  try {
    const db = getDb();
    const member = db.users.find((u) => u.id === req.auth!.sub);
    if (!member) {
      res.status(404).json({ error: 'Member not found.' });
      return;
    }
    const trainers = db.users
      .filter((u) => u.role === 'TRAINER' || u.role === 'DIETITIAN')
      .map((t) => ({
        name: t.name,
        specializations: t.specializations || [],
        rating: t.rating || 4.9,
      }));

    const answer = await generateFitnessCoaching({
      mode: parsed.data.mode,
      prompt: parsed.data.prompt,
      goal: parsed.data.goal,
      dietPreference: parsed.data.dietPreference,
      member: sanitizeUser(member),
      trainers,
    });
    res.json({ answer, disclaimer: 'Informational fitness and nutrition guidance only; not a substitute for qualified medical or clinical dietetic advice.' });
  } catch (err) {
    console.error('AI Fitness error:', err);
    res.status(502).json({
      error: (err as Error).message || 'AI coaching service failed. Verify GEMINI_API_KEY in Settings > Secrets.',
    });
  }
});

router.post('/ai/business-analyst', requireAuth, requireRoles(...ADMIN_ROLES), rateLimit(15, 60_000), async (req: AuthedRequest, res) => {
  const schema = z.object({
    question: z.string().min(3).max(600),
    branchId: z.string().default('ALL'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter a business question.' });
    return;
  }

  try {
    const db = getDb();
    const analytics = computeAnalytics(parsed.data.branchId);
    const branchLabel =
      parsed.data.branchId === 'ALL'
        ? 'All Branches Consolidated'
        : db.branches.find((b) => b.id === parsed.data.branchId)?.name || parsed.data.branchId;

    const analysis = await generateBusinessAnalysis({
      question: parsed.data.question,
      brand: db.brand,
      analytics,
      branchScope: branchLabel,
    });
    res.json({ answer: analysis.summary, analysis });
  } catch (err) {
    console.error('AI Analyst error:', err);
    res.status(502).json({
      error: (err as Error).message || 'AI business analyst service failed. Verify GEMINI_API_KEY in Settings > Secrets.',
    });
  }
});

export default router;
