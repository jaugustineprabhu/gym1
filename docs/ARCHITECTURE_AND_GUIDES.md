# FITNEX PRO — Technical Architecture, Deployment & Integration Guides

This document provides production deployment instructions, payment gateway webhook patterns, WhatsApp/Email automation hooks, Flutter mobile API integration examples, and an operations guide for gym owners and staff.

---

## 1. Production Deployment (DigitalOcean / AWS + Nginx + SSL)

### Recommended Topology
- **Compute:** Ubuntu 24.04 LTS droplet or EC2 instance (`t3.medium` or higher) running Node.js 22 LTS under `pm2`.
- **Database:** MongoDB Atlas M10+ cluster (with automated daily snapshots and point-in-time recovery) connected via `MONGODB_URI`.
- **Reverse Proxy & TLS:** Nginx terminating HTTPS (Let's Encrypt Certbot) and forwarding traffic to `127.0.0.1:3000`.

### Build & Process Management (PM2)

```bash
git clone <your-repo-url> /var/www/fitnex-pro
cd /var/www/fitnex-pro
npm ci
npm run build

# Configure production environment
cat << 'EOF' > .env
NODE_ENV=production
PORT=3000
MONGODB_URI="mongodb+srv://<user>:<password>@cluster.mongodb.net/fitnex_pro"
JWT_SECRET="<64-char-random-hex>"
GEMINI_API_KEY="<your-gemini-api-key>"
DISABLE_DEMO_MODE=true
EOF

pm2 start "npx tsx server.ts" --name fitnex-pro
pm2 save
pm2 startup
```

### Nginx Reverse Proxy Configuration (`/etc/nginx/sites-available/fitnex-pro`)

```nginx
server {
    listen 80;
    server_name app.fitnexpro.com;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name app.fitnexpro.com;

    ssl_certificate /etc/letsencrypt/live/app.fitnexpro.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/app.fitnexpro.com/privkey.pem;

    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

### Automated MongoDB Backups (Cron)

```bash
# /etc/cron.d/fitnex-backup — runs daily at 02:30 UTC
30 2 * * * root mongodump --uri="$MONGODB_URI" --gzip --archive=/var/backups/fitnex-$(date +\%F).gz
```

---

## 2. Database Integrity & Concurrency Controls

- **Multi-Tenant Isolation:** Every entity (`Branch`, `User`, `MembershipPlan`, `Payment`, `Appointment`, `FitnessClass`) carries `gymId` and `branchId`.
- **Appointment Double-Booking Prevention:**
  - At the application layer, `acquireBookingLock(trainerId:date:timeSlot)` serializes concurrent requests.
  - At the MongoDB layer (`/server/models/mongooseSchemas.ts`), a **unique partial compound index** on `{ trainerId: 1, date: 1, timeSlot: 1 }` filtered to `{ status: { $in: ['CONFIRMED', 'PENDING_APPROVAL'] } }` guarantees zero duplicate bookings across horizontal Node.js replicas.
- **Multi-Currency Ledger:** All reporting and invoice totals are denominated in **USD ($)**. When processing INR gateways (`RAZORPAY`, `CASHFREE`), the ledger stores `transactionCurrency: "INR"`, `transactionAmount`, and `exchangeRateToUsd` alongside `totalUsd` so finance teams never mix INR and USD figures.

---

## 3. Payment Gateway Webhook Integration Guide

In production, keep all provider secret keys in server environment variables and verify cryptographic webhook signatures on raw request bodies before activating memberships.

### Stripe (USD Primary)
1. Set `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` in `.env`.
2. Mount a raw-body route `POST /api/webhooks/stripe` using `express.raw({ type: 'application/json' })`.
3. Verify `stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET)`.
4. On `checkout.session.completed` or `invoice.paid`, mark the matching payment `VERIFIED` and activate the member subscription inside a database transaction.

### Razorpay / Cashfree (INR -> USD Settlement)
1. Set `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET`.
2. Compute `crypto.createHmac('sha256', webhookSecret).update(rawBody).digest('hex')` and compare against `x-razorpay-signature` using `crypto.timingSafeEqual`.
3. Store `transactionCurrency: 'INR'`, `transactionAmount` (paise / 100), and the captured FX rate into `totalUsd`.

---

## 4. WhatsApp Business Cloud API & Email Automation

The Admin Dashboard's **Classes & Comms** tab dispatches broadcasts through `POST /api/admin/notifications/broadcast`. To deliver real outbound WhatsApp messages:

1. Obtain a Meta WhatsApp Cloud API permanent token (`WHATSAPP_TOKEN`) and Phone Number ID (`WHATSAPP_PHONE_NUMBER_ID`).
2. Inside the broadcast handler (or a BullMQ/Redis background worker), post approved templates to:
   ```text
   POST https://graph.facebook.com/v21.0/{WHATSAPP_PHONE_NUMBER_ID}/messages
   Authorization: Bearer {WHATSAPP_TOKEN}
   ```
3. Schedule automated daily cron jobs for:
   - **7-day & 1-day membership renewal reminders**
   - **15+ day inactivity alerts** (driven by `computeAnalytics().inactiveMembers`)
   - **2-hour PT appointment & studio class reminders**

---

## 5. Flutter Mobile App Integration Guide

FITNEX PRO exposes a clean JSON REST API (`GET /api/docs`) designed for Flutter Member and Trainer mobile apps.

### Authentication & Secure Storage
- Authenticate via `POST /api/auth/login` or `POST /api/auth/register`.
- Store the returned JWT inside `flutter_secure_storage` (iOS Keychain / Android EncryptedSharedPreferences).
- Pass `Authorization: Bearer <token>` on all protected requests.

### Example Dart Client (`lib/services/fitnex_api.dart`)

```dart
import 'dart:convert';
import 'package:http/http.dart' as http;

class FitnexApiClient {
  final String baseUrl;
  String? _token;

  FitnexApiClient(this.baseUrl);

  Future<Map<String, dynamic>> login(String email, String password) async {
    final res = await http.post(
      Uri.parse('$baseUrl/api/auth/login'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({'email': email, 'password': password}),
    );
    final data = jsonDecode(res.body) as Map<String, dynamic>;
    if (res.statusCode == 200) {
      _token = data['token'] as String;
      return data;
    }
    throw Exception(data['error'] ?? 'Login failed');
  }

  Future<Map<String, dynamic>> qrCheckIn() async {
    final res = await http.post(
      Uri.parse('$baseUrl/api/attendance/checkin'),
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer $_token',
      },
      body: jsonEncode({'method': 'QR_SCAN'}),
    );
    return jsonDecode(res.body) as Map<String, dynamic>;
  }
}
```

---

## 6. Admin & Operations User Manual

1. **Multi-Branch Analytics (`Analytics & Revenue`):** Filter KPIs, 6-month revenue charts, peak-hour occupancy, top trainers, and 15-day inactivity watchlists by branch or consolidated across all locations. Export financial data via the top-bar **CSV** or **PDF** buttons.
2. **USD Pricing & Refunds (`Plans & USD Billing`):** Adjust any plan's USD rate inline to update public checkout immediately. Review USD and INR-FX invoices and trigger audited refunds.
3. **Sales CRM (`CRM Lead Pipeline`):** Track website enquiries and free trials from `New Enquiry` through `Free Trial` to `Membership Purchased`.
4. **Studio Classes & Comms (`Classes & Comms`):** Publish new branch classes with capacity limits directly to the public timetable, and dispatch WhatsApp, Email, SMS, or In-App alerts.
5. **Inventory & Payroll (`Inventory & Payroll`):** Log equipment maintenance status, update supplement stock levels, and disburse trainer base salaries and PT commissions in USD.
6. **White-Label Branding (`Branches & Brand`):** Customize the club business name, accent hex color, tagline, tax/GST percentage, add new branch locations, and inspect the security audit log.
7. **AI Business Analyst (`AI Business Analyst`):** Ask natural-language executive questions grounded exclusively in your tenant's live USD analytics.
