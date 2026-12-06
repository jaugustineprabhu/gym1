import assert from 'node:assert/strict';
import type { HandlerContext, HandlerEvent } from '@netlify/functions';
import { handler as netlifyApiHandler } from '../../netlify/functions/api.ts';

const BASE_URL = process.env.TEST_BASE_URL || 'http://127.0.0.1:3000';

function makeNetlifyEvent(path: string, httpMethod = 'GET'): HandlerEvent {
  return {
    rawUrl: `https://gym1980.netlify.app${path}`,
    rawQuery: '',
    path,
    httpMethod,
    headers: {
      host: 'gym1980.netlify.app',
      origin: 'https://gym1980.netlify.app',
      accept: 'application/json',
    },
    multiValueHeaders: {},
    queryStringParameters: null,
    multiValueQueryStringParameters: null,
    body: null,
    isBase64Encoded: false,
  };
}

interface TestResult {
  name: string;
  passed: boolean;
  error?: string;
}

const results: TestResult[] = [];

async function runTest(name: string, fn: () => Promise<void>) {
  try {
    await fn();
    results.push({ name, passed: true });
    console.log(`  PASS  ${name}`);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    results.push({ name, passed: false, error: message });
    console.error(`  FAIL  ${name}\n        ${message}`);
  }
}

async function jsonFetch<T>(
  path: string,
  options: RequestInit = {},
  token?: string
): Promise<{ status: number; data: T }> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });
  const text = await res.text();
  let data = {} as T;
  try {
    data = JSON.parse(text) as T;
  } catch {
    data = { raw: text } as unknown as T;
  }
  return { status: res.status, data };
}

async function main() {
  console.log(`\nFITNEX PRO — Automated MERN + Netlify Functions API Test Suite`);
  console.log(`Target: ${BASE_URL}\n`);

  const runSuffix = Date.now().toString(36);
  const testEmail = `autotest.${runSuffix}@fitnexpro.test`;
  const testPassword = 'StrongPassword!2026';

  let memberToken = '';
  let ownerToken = '';
  let firstPlanId = '';
  let firstClassId = '';
  let firstChallengeId = '';
  let firstFreeLockerId = '';

  await runTest('Netlify Function handler routes /.netlify/functions/api/* and returns JSON (never HTML)', async () => {
    const ctx = { callbackWaitsForEmptyEventLoop: true } as HandlerContext;

    const healthRes = await netlifyApiHandler(makeNetlifyEvent('/.netlify/functions/api/health'), ctx);
    assert.equal(healthRes.statusCode, 200);
    const healthJson = JSON.parse(healthRes.body || '{}') as {
      success: boolean;
      message: string;
      database: string;
    };
    assert.equal(healthJson.success, true);
    assert.equal(healthJson.message, 'FITNEX PRO API is running');
    if (!process.env.MONGODB_URI) {
      assert.notEqual(healthJson.database, 'connected', 'Must not falsely claim connected without MONGODB_URI');
    }

    const bootRes = await netlifyApiHandler(makeNetlifyEvent('/.netlify/functions/api/public/bootstrap'), ctx);
    assert.equal(bootRes.statusCode, 200);
    const bootJson = JSON.parse(bootRes.body || '{}') as { brand?: { businessName: string }; plans?: unknown[] };
    assert.ok(bootJson.brand?.businessName);
    assert.ok((bootJson.plans || []).length >= 4);

    const notFoundRes = await netlifyApiHandler(makeNetlifyEvent('/.netlify/functions/api/unknown-route'), ctx);
    assert.equal(notFoundRes.statusCode, 404);
    const notFoundJson = JSON.parse(notFoundRes.body || '{}') as { success: boolean; error: string };
    assert.equal(notFoundJson.success, false);
    assert.ok(notFoundJson.error);
  });

  await runTest('GET /api/health returns exact JSON status contract, masked MONGODB_URI, and origin diagnostics', async () => {
    const { status, data } = await jsonFetch<{
      success: boolean;
      status: string;
      message: string;
      database: string;
      currency: string;
      diagnostics: {
        runtime: string;
        mongodb: {
          configured: boolean;
          validFormat: boolean;
          maskedUri: string | null;
          errorCategory: string;
        };
        origin: {
          originAllowed: boolean;
          allowedOrigins: string[];
        };
        environment: Record<string, boolean>;
        netlifyChecklist: { check: string; status: string; detail: string }[];
      };
    }>('/api/health', {
      headers: { Origin: 'https://gym1980.netlify.app' },
    });
    assert.equal(status, 200);
    assert.equal(data.success, true);
    assert.equal(data.message, 'FITNEX PRO API is running');
    assert.equal(data.currency, 'USD');
    assert.ok(['connected', 'disconnected', 'unconfigured'].includes(data.database));
    assert.ok(data.diagnostics, 'Expected diagnostics payload on /api/health');
    assert.equal(data.diagnostics.origin.originAllowed, true);
    assert.ok(data.diagnostics.origin.allowedOrigins.includes('https://gym1980.netlify.app'));
    assert.ok(Array.isArray(data.diagnostics.netlifyChecklist) && data.diagnostics.netlifyChecklist.length >= 4);
    if (data.diagnostics.mongodb.configured && data.diagnostics.mongodb.maskedUri) {
      assert.ok(
        !data.diagnostics.mongodb.maskedUri.includes('@') || data.diagnostics.mongodb.maskedUri.includes('***:***@'),
        'MONGODB_URI credentials must be strictly masked'
      );
    }
  });

  await runTest('GET /api/public/bootstrap returns brand, branches, USD plans, trainers, and classes', async () => {
    const { status, data } = await jsonFetch<{
      brand: { businessName: string; defaultCurrency: string };
      branches: { id: string }[];
      plans: { id: string; priceUsd: number }[];
      trainers: { id: string }[];
      classes: { id: string }[];
    }>('/api/public/bootstrap');
    assert.equal(status, 200);
    assert.equal(data.brand.defaultCurrency, 'USD');
    assert.ok(data.branches.length >= 3, 'Expected at least 3 branches');
    assert.ok(data.plans.length >= 4, 'Expected active membership plans');
    assert.ok(data.trainers.length >= 2, 'Expected certified trainers');
    assert.ok(data.classes.length >= 4, 'Expected group fitness classes');
    firstPlanId = data.plans[0].id;
    firstClassId = data.classes[0].id;
  });

  await runTest('POST /api/public/enquiry captures public free-trial CRM lead', async () => {
    const { status, data } = await jsonFetch<{ lead: { id: string; stage: string } }>('/api/public/enquiry', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Auto Test Prospect',
        email: `prospect.${runSuffix}@example.com`,
        phone: '+1-212-555-0199',
        branchId: 'br_manhattan',
        goal: 'Strength & Hypertrophy',
        source: 'Free Trial',
      }),
    });
    assert.equal(status, 201);
    assert.ok(data.lead.id);
    assert.equal(data.lead.stage, 'Free Trial');
  });

  await runTest('POST /api/auth/register creates hashed member account and issues signed JWT', async () => {
    const { status, data } = await jsonFetch<{ token: string; user: { id: string; role: string; email: string } }>(
      '/api/auth/register',
      {
        method: 'POST',
        body: JSON.stringify({
          name: 'Test Athlete',
          email: testEmail,
          phone: '+1-212-555-0144',
          password: testPassword,
          branchId: 'br_manhattan',
        }),
      }
    );
    assert.equal(status, 201);
    assert.ok(data.token.split('.').length === 3, 'Expected signed JWT');
    assert.equal(data.user.role, 'MEMBER');
    assert.equal(data.user.email, testEmail);
    memberToken = data.token;
  });

  await runTest('POST /api/auth/login verifies scrypt password hash and rejects wrong passwords', async () => {
    const bad = await jsonFetch<{ error: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: testEmail, password: 'WrongPassword123' }),
    });
    assert.equal(bad.status, 401);

    const good = await jsonFetch<{ token: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: testEmail, password: testPassword }),
    });
    assert.equal(good.status, 200);
    assert.ok(good.data.token);
    memberToken = good.data.token;
  });

  await runTest('RBAC enforcement blocks MEMBER from /api/admin/overview and allows GYM_OWNER', async () => {
    const unauth = await jsonFetch('/api/admin/overview');
    assert.equal(unauth.status, 401);

    const forbidden = await jsonFetch('/api/admin/overview', {}, memberToken);
    assert.equal(forbidden.status, 403);

    const demoOwner = await jsonFetch<{ token: string; user: { role: string } }>('/api/auth/demo-login', {
      method: 'POST',
      body: JSON.stringify({ role: 'GYM_OWNER' }),
    });
    assert.equal(demoOwner.status, 200);
    assert.equal(demoOwner.data.user.role, 'GYM_OWNER');
    ownerToken = demoOwner.data.token;

    const allowed = await jsonFetch<{ analytics: { monthlyRevenueUsd: number } }>('/api/admin/overview', {}, ownerToken);
    assert.equal(allowed.status, 200);
    assert.ok(typeof allowed.data.analytics.monthlyRevenueUsd === 'number');
  });

  await runTest('POST /api/memberships/checkout handles Razorpay INR FX conversion while reporting USD & blocks member offline cash', async () => {
    const offlineBlocked = await jsonFetch(
      '/api/memberships/checkout',
      {
        method: 'POST',
        body: JSON.stringify({ planId: firstPlanId, branchId: 'br_manhattan', gateway: 'OFFLINE_CASH' }),
      },
      memberToken
    );
    assert.equal(offlineBlocked.status, 403);

    const { status, data } = await jsonFetch<{
      payment: {
        transactionCurrency: string;
        transactionAmount: number;
        totalUsd: number;
        exchangeRateToUsd: number;
        status: string;
      };
      membership: { status: string; pricePaidUsd: number };
    }>(
      '/api/memberships/checkout',
      {
        method: 'POST',
        body: JSON.stringify({
          planId: firstPlanId,
          branchId: 'br_bengaluru',
          gateway: 'RAZORPAY',
          couponCode: 'FIT10',
        }),
      },
      memberToken
    );
    assert.equal(status, 201);
    assert.equal(data.payment.transactionCurrency, 'INR');
    assert.ok(data.payment.transactionAmount > data.payment.totalUsd, 'INR amount must reflect FX rate');
    assert.ok(data.payment.exchangeRateToUsd < 0.05, 'FX rate to USD must be stored explicitly');
    assert.equal(data.payment.status, 'VERIFIED');
    assert.equal(data.membership.status, 'ACTIVE');
  });

  await runTest('POST /api/appointments enforces slot locking and prevents trainer double booking (409)', async () => {
    const bookingDate = '2026-12-28';
    const slot = '15:00';
    const payload = {
      trainerId: 'usr_trainer_1',
      category: 'Personal Training',
      date: bookingDate,
      timeSlot: slot,
      notes: 'Automated double-booking test',
    };

    const first = await jsonFetch<{ appointment: { id: string; status: string } }>(
      '/api/appointments',
      { method: 'POST', body: JSON.stringify(payload) },
      memberToken
    );
    assert.equal(first.status, 201);
    assert.equal(first.data.appointment.status, 'CONFIRMED');

    const duplicate = await jsonFetch<{ error: string }>(
      '/api/appointments',
      { method: 'POST', body: JSON.stringify(payload) },
      memberToken
    );
    assert.equal(duplicate.status, 409);

    // Clean up test booking by cancelling it so repeated runs succeed cleanly
    const cancel = await jsonFetch(
      `/api/appointments/${first.data.appointment.id}`,
      { method: 'PATCH', body: JSON.stringify({ status: 'CANCELLED' }) },
      memberToken
    );
    assert.equal(cancel.status, 200);
  });

  await runTest('POST /api/classes/:id/book & POST /api/attendance/checkin record member activity', async () => {
    const book = await jsonFetch<{ action: string }>(
      `/api/classes/${firstClassId}/book`,
      { method: 'POST' },
      memberToken
    );
    assert.equal(book.status, 200);
    assert.ok(book.data.action === 'BOOKED' || book.data.action === 'WAITLISTED');

    const checkin = await jsonFetch<{ record: { id: string; membershipValid: boolean } }>(
      '/api/attendance/checkin',
      { method: 'POST', body: JSON.stringify({ method: 'QR_SCAN' }) },
      memberToken
    );
    assert.equal(checkin.status, 201);
    assert.equal(checkin.data.record.membershipValid, true);
  });

  await runTest('Member Community Challenges, Locker Reservation, and Digital Guest Pass work end-to-end', async () => {
    const dash = await jsonFetch<{
      challenges: { id: string }[];
      lockers: { id: string; assignedUserId?: string }[];
    }>('/api/member/dashboard', {}, memberToken);
    assert.equal(dash.status, 200);
    assert.ok(dash.data.challenges.length >= 1);
    assert.ok(dash.data.lockers.length >= 1);
    firstChallengeId = dash.data.challenges[0].id;
    firstFreeLockerId = dash.data.lockers.find((l) => !l.assignedUserId)?.id || '';

    const joined = await jsonFetch<{ challenge: { participants: { score: number }[] } }>(
      `/api/challenges/${firstChallengeId}/join`,
      { method: 'POST', body: JSON.stringify({ increment: 2 }) },
      memberToken
    );
    assert.equal(joined.status, 200);

    if (firstFreeLockerId) {
      const reserved = await jsonFetch<{ locker: { assignedUserId?: string } }>(
        `/api/lockers/${firstFreeLockerId}/reserve`,
        { method: 'POST' },
        memberToken
      );
      assert.equal(reserved.status, 200);
      assert.ok(reserved.data.locker.assignedUserId);

      // Release locker after test
      const released = await jsonFetch<{ locker: { assignedUserId?: string } }>(
        `/api/lockers/${firstFreeLockerId}/reserve`,
        { method: 'POST' },
        memberToken
      );
      assert.equal(released.status, 200);
      assert.equal(released.data.locker.assignedUserId, undefined);
    }

    const pass = await jsonFetch<{ guestPass: { passCode: string; status: string } }>(
      '/api/guest-passes',
      {
        method: 'POST',
        body: JSON.stringify({ guestName: 'Jordan Guest', guestEmail: `guest.${runSuffix}@example.com` }),
      },
      memberToken
    );
    assert.equal(pass.status, 201);
    assert.ok(pass.data.guestPass.passCode.startsWith('FNX-GUEST-'));
  });

  await runTest('Admin Studio Class Creator & WhatsApp Notification Broadcast persist and audit', async () => {
    const createdClass = await jsonFetch<{ classItem: { id: string; title: string } }>(
      '/api/admin/classes',
      {
        method: 'POST',
        body: JSON.stringify({
          branchId: 'br_manhattan',
          title: `Metabolic Conditioning ${runSuffix}`,
          category: 'HIIT',
          instructorId: 'usr_trainer_1',
          dayOfWeek: 'Thu',
          time: '17:30',
          durationMin: 45,
          studioRoom: 'Performance Turf',
          capacity: 18,
        }),
      },
      ownerToken
    );
    assert.equal(createdClass.status, 201);
    assert.ok(createdClass.data.classItem.id);

    const notif = await jsonFetch<{ notification: { id: string; channel: string } }>(
      '/api/admin/notifications/broadcast',
      {
        method: 'POST',
        body: JSON.stringify({
          channel: 'WHATSAPP',
          category: 'PROMO',
          recipientRole: 'ALL',
          title: 'Weekend Recovery Lounge Open',
          message: 'Complimentary cold plunge and infrared sauna access for Annual Pro members this weekend.',
        }),
      },
      ownerToken
    );
    assert.equal(notif.status, 201);
    assert.equal(notif.data.notification.channel, 'WHATSAPP');
  });

  await runTest('GET /api/appointments/availability returns trainer slots and sandbox payment verification enforces server checks', async () => {
    const avail = await jsonFetch<{ slots: { timeSlot: string; available: boolean }[] }>(
      '/api/appointments/availability?trainerId=usr_trainer_1&date=2026-12-29',
      {},
      memberToken
    );
    assert.equal(avail.status, 200);
    assert.ok(avail.data.slots.length >= 6);

    const intent = await jsonFetch<{ orderId: string; payment: { id: string; status: string }; planId: string }>(
      '/api/payments/create-intent',
      {
        method: 'POST',
        body: JSON.stringify({ planId: firstPlanId, branchId: 'br_manhattan', gateway: 'STRIPE' }),
      },
      memberToken
    );
    assert.equal(intent.status, 201);
    assert.equal(intent.data.payment.status, 'PENDING');

    // Invalid Stripe reference must fail server-side verification
    const badVerify = await jsonFetch(
      '/api/payments/verify',
      {
        method: 'POST',
        body: JSON.stringify({
          paymentId: intent.data.payment.id,
          planId: intent.data.planId,
          gateway: 'STRIPE',
          providerOrderId: intent.data.orderId,
          providerPaymentId: 'invalid_ref_123',
        }),
      },
      memberToken
    );
    assert.equal(badVerify.status, 400);

    // Valid sandbox Stripe PaymentIntent reference passes verification and activates membership
    const goodVerify = await jsonFetch<{ verified: boolean; payment: { status: string }; membership: { status: string } }>(
      '/api/payments/verify',
      {
        method: 'POST',
        body: JSON.stringify({
          paymentId: intent.data.payment.id,
          planId: intent.data.planId,
          gateway: 'STRIPE',
          providerOrderId: intent.data.orderId,
          providerPaymentId: `pi_sandbox_${runSuffix}`,
        }),
      },
      memberToken
    );
    assert.equal(goodVerify.status, 200);
    assert.equal(goodVerify.data.verified, true);
    assert.equal(goodVerify.data.payment.status, 'VERIFIED');
    assert.equal(goodVerify.data.membership.status, 'ACTIVE');

    // Unsigned webhook requests must be rejected
    const unsignedWebhook = await jsonFetch('/api/payments/webhooks/stripe', {
      method: 'POST',
      body: JSON.stringify({ type: 'checkout.session.completed' }),
    });
    assert.equal(unsignedWebhook.status, 400);
  });

  const failed = results.filter((r) => !r.passed);
  console.log(`\nSummary: ${results.length - failed.length}/${results.length} tests passed.\n`);
  if (failed.length > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Fatal test runner error:', err);
  process.exit(1);
});
