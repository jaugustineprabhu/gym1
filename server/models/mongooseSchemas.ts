import mongoose, { Schema } from 'mongoose';

const GymSchema = new Schema(
  {
    businessName: { type: String, required: true },
    tagline: { type: String, required: true },
    accentColor: { type: String, default: '#C6FF45' },
    contactEmail: { type: String, required: true },
    contactPhone: { type: String, required: true },
    address: { type: String, required: true },
    instagramUrl: String,
    youtubeUrl: String,
    defaultCurrency: { type: String, default: 'USD' },
    taxRatePercent: { type: Number, default: 8.5 },
  },
  { timestamps: true }
);

const BranchSchema = new Schema(
  {
    gymId: { type: String, required: true, index: true },
    name: { type: String, required: true },
    city: { type: String, required: true },
    address: { type: String, required: true },
    phone: String,
    managerName: String,
    hours: String,
    maxCapacity: { type: Number, default: 120 },
  },
  { timestamps: true }
);

const UserSchema = new Schema(
  {
    gymId: { type: String, required: true, index: true },
    branchId: { type: String, required: true, index: true },
    role: { type: String, required: true, index: true },
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    passwordHash: { type: String, required: true },
    phone: String,
    memberCode: { type: String, unique: true },
    referralCode: { type: String, unique: true },
    loyaltyPoints: { type: Number, default: 0 },
    streakDays: { type: Number, default: 0 },
    lastVisitDate: String,
  },
  { timestamps: true }
);

const MembershipPlanSchema = new Schema(
  {
    gymId: { type: String, required: true, index: true },
    name: { type: String, required: true },
    category: { type: String, required: true },
    priceUsd: { type: Number, required: true },
    joiningFeeUsd: { type: Number, default: 0 },
    durationDays: { type: Number, required: true },
    ptSessionsIncluded: { type: Number, default: 0 },
    crossBranchAccess: { type: Boolean, default: false },
    benefits: [String],
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const PaymentSchema = new Schema(
  {
    gymId: { type: String, required: true, index: true },
    branchId: { type: String, required: true, index: true },
    invoiceNumber: { type: String, required: true, unique: true },
    userId: { type: String, required: true, index: true },
    totalUsd: { type: Number, required: true },
    transactionCurrency: { type: String, enum: ['USD', 'INR'], default: 'USD' },
    transactionAmount: { type: Number, required: true },
    exchangeRateToUsd: { type: Number, default: 1 },
    gateway: { type: String, required: true },
    status: { type: String, enum: ['VERIFIED', 'PENDING', 'REFUNDED', 'FAILED'], default: 'PENDING' },
  },
  { timestamps: true }
);

const AppointmentSchema = new Schema(
  {
    gymId: { type: String, required: true, index: true },
    branchId: { type: String, required: true },
    memberId: { type: String, required: true, index: true },
    trainerId: { type: String, required: true, index: true },
    category: { type: String, required: true },
    date: { type: String, required: true },
    timeSlot: { type: String, required: true },
    feeUsd: { type: Number, required: true },
    status: { type: String, default: 'CONFIRMED' },
  },
  { timestamps: true }
);

// Unique compound index preventing trainer double-booking at the MongoDB layer
AppointmentSchema.index(
  { gymId: 1, trainerId: 1, date: 1, timeSlot: 1 },
  { unique: true, partialFilterExpression: { status: { $in: ['CONFIRMED', 'PENDING_APPROVAL'] } } }
);

// Durable serverless state store in MongoDB Atlas so all mutations survive Netlify cold starts
const TenantStateSchema = new Schema(
  {
    gymId: { type: String, required: true, unique: true, index: true },
    payload: { type: Schema.Types.Mixed, required: true },
    updatedAtIso: { type: String, required: true },
  },
  { timestamps: true, collection: 'fitnex_tenant_states' }
);

export const GymModel = mongoose.models.Gym || mongoose.model('Gym', GymSchema);
export const BranchModel = mongoose.models.Branch || mongoose.model('Branch', BranchSchema);
export const UserModel = mongoose.models.User || mongoose.model('User', UserSchema);
export const MembershipPlanModel =
  mongoose.models.MembershipPlan || mongoose.model('MembershipPlan', MembershipPlanSchema);
export const PaymentModel = mongoose.models.Payment || mongoose.model('Payment', PaymentSchema);
export const AppointmentModel =
  mongoose.models.Appointment || mongoose.model('Appointment', AppointmentSchema);
export const TenantStateModel =
  mongoose.models.TenantState || mongoose.model('TenantState', TenantStateSchema);

// ============================================================================
// SERVERLESS-SAFE MONGODB ATLAS CONNECTION CACHE
// ============================================================================
interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose | null> | null;
  lastError: string | null;
  failedAt: number;
  consecutiveFailures: number;
  loggedFallback: boolean;
  listenerAttached: boolean;
}

const BASE_RETRY_COOLDOWN_MS = 60_000;
const MAX_RETRY_COOLDOWN_MS = 15 * 60_000;

const globalWithMongo = globalThis as typeof globalThis & {
  __fitnexMongooseCache?: MongooseCache;
};

const mongoCache: MongooseCache = globalWithMongo.__fitnexMongooseCache || {
  conn: null,
  promise: null,
  lastError: null,
  failedAt: 0,
  consecutiveFailures: 0,
  loggedFallback: false,
  listenerAttached: false,
};
globalWithMongo.__fitnexMongooseCache = mongoCache;

export interface DatabaseDiagnostics {
  configured: boolean;
  validFormat: boolean;
  maskedUri: string | null;
  protocol: string | null;
  host: string | null;
  databaseName: string | null;
  readyState: number;
  readyStateLabel: 'disconnected' | 'connected' | 'connecting' | 'disconnecting';
  pingMs: number | null;
  errorCategory:
    | 'NONE'
    | 'MISSING_ENV'
    | 'INVALID_URI_FORMAT'
    | 'AUTH_FAILED'
    | 'IP_NOT_WHITELISTED_OR_DNS'
    | 'TIMEOUT'
    | 'UNKNOWN';
  lastErrorSummary: string | null;
  consecutiveFailures: number;
  cooldownRemainingSec: number;
}

const READY_STATE_LABELS: Record<number, DatabaseDiagnostics['readyStateLabel']> = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

function sanitizeErrorMessage(raw: string | null): string | null {
  if (!raw) return null;
  // Strip any credentials or mongodb:// URIs from diagnostic error strings
  return raw
    .replace(/mongodb(\+srv)?:\/\/[^\s"'`]+/gi, '[REDACTED_MONGODB_URI]')
    .replace(/(password|pwd|secret|token)=([^&\s]+)/gi, '$1=***')
    .slice(0, 260);
}

export function inspectMongoUri(rawUri: string): {
  configured: boolean;
  validFormat: boolean;
  maskedUri: string | null;
  protocol: string | null;
  host: string | null;
  databaseName: string | null;
} {
  const trimmed = rawUri.trim();
  if (!trimmed) {
    return {
      configured: false,
      validFormat: false,
      maskedUri: null,
      protocol: null,
      host: null,
      databaseName: null,
    };
  }

  const protocolMatch = trimmed.match(/^(mongodb(?:\+srv)?):\/\//i);
  if (!protocolMatch) {
    return {
      configured: true,
      validFormat: false,
      maskedUri: '[INVALID_FORMAT: must start with mongodb:// or mongodb+srv://]',
      protocol: null,
      host: null,
      databaseName: null,
    };
  }

  const protocol = protocolMatch[1].toLowerCase();
  const withoutScheme = trimmed.slice(protocolMatch[0].length);
  // Split at the LAST '@' before the first '/' or '?' to safely separate credentials from host
  const firstDelimiter = withoutScheme.search(/[/?]/);
  const authorityPart = firstDelimiter === -1 ? withoutScheme : withoutScheme.slice(0, firstDelimiter);
  const pathAndQuery = firstDelimiter === -1 ? '' : withoutScheme.slice(firstDelimiter);
  const atIndex = authorityPart.lastIndexOf('@');
  const hasCredentials = atIndex !== -1;
  const hostPart = (hasCredentials ? authorityPart.slice(atIndex + 1) : authorityPart).trim();

  if (!hostPart || /\s/.test(hostPart)) {
    return {
      configured: true,
      validFormat: false,
      maskedUri: `${protocol}://${hasCredentials ? '***:***@' : ''}[INVALID_HOST]`,
      protocol,
      host: null,
      databaseName: null,
    };
  }

  const queryIndex = pathAndQuery.indexOf('?');
  const pathOnly = queryIndex === -1 ? pathAndQuery : pathAndQuery.slice(0, queryIndex);
  const queryOnly = queryIndex === -1 ? '' : pathAndQuery.slice(queryIndex);
  const cleanDbName = pathOnly.replace(/^\/+/, '').split('/')[0] || null;

  // Keep non-secret query option names while redacting any sensitive param values
  let safeQuery = '';
  if (queryOnly.length > 1) {
    const safePairs = queryOnly
      .slice(1)
      .split('&')
      .filter(Boolean)
      .map((pair) => {
        const eq = pair.indexOf('=');
        const key = eq === -1 ? pair : pair.slice(0, eq);
        const val = eq === -1 ? '' : pair.slice(eq + 1);
        if (/pass|secret|token|key|auth/i.test(key) && key.toLowerCase() !== 'authsource') {
          return `${key}=***`;
        }
        return eq === -1 ? key : `${key}=${val}`;
      });
    if (safePairs.length > 0) {
      safeQuery = `?${safePairs.join('&')}`;
    }
  }

  const maskedUri = `${protocol}://${hasCredentials ? '***:***@' : ''}${hostPart}${cleanDbName ? `/${cleanDbName}` : ''}${safeQuery}`;

  return {
    configured: true,
    validFormat: true,
    maskedUri,
    protocol,
    host: hostPart,
    databaseName: cleanDbName || '(default)',
  };
}

function classifyMongoError(
  configured: boolean,
  validFormat: boolean,
  errMsg: string | null
): { category: DatabaseDiagnostics['errorCategory']; hint: string } {
  if (!configured) {
    return {
      category: 'MISSING_ENV',
      hint: 'Set MONGODB_URI in Netlify Site Configuration → Environment Variables (Scopes: Functions) and redeploy.',
    };
  }
  if (!validFormat) {
    return {
      category: 'INVALID_URI_FORMAT',
      hint: 'MONGODB_URI is malformed. Verify it starts with mongodb+srv:// and URL-encode any special characters in the password (e.g., @ -> %40, # -> %23).',
    };
  }
  const lower = (errMsg || '').toLowerCase();
  if (lower.includes('authentication failed') || lower.includes('bad auth') || lower.includes('auth failed')) {
    return {
      category: 'AUTH_FAILED',
      hint: 'MongoDB Atlas rejected the username or password. Verify Database Access credentials and URL-encode special characters in MONGODB_URI.',
    };
  }
  if (
    lower.includes('whitelist') ||
    lower.includes('could not connect to any servers') ||
    lower.includes('enotfound') ||
    lower.includes('querysrv') ||
    lower.includes('econnrefused') ||
    lower.includes('tlsv1 alert internal error') ||
    lower.includes('ssl alert number 80')
  ) {
    return {
      category: 'IP_NOT_WHITELISTED_OR_DNS',
      hint: 'MongoDB Atlas rejected the TLS handshake (typically IP not whitelisted). Add 0.0.0.0/0 in MongoDB Atlas → Network Access, then call /api/health?refresh=1.',
    };
  }
  if (lower.includes('timed out') || lower.includes('timeout')) {
    return {
      category: 'TIMEOUT',
      hint: 'Connection to MongoDB Atlas timed out. Confirm the Atlas cluster is active (not paused) and 0.0.0.0/0 is whitelisted.',
    };
  }
  return {
    category: 'UNKNOWN',
    hint: 'Verify MONGODB_URI, Atlas cluster status, and 0.0.0.0/0 Network Access, then call /api/health?refresh=1.',
  };
}

function getValidMongoUri(): string | null {
  const uri = (process.env.MONGODB_URI || '').trim();
  const info = inspectMongoUri(uri);
  return info.configured && info.validFormat ? uri : null;
}

function getRetryCooldownMs(): number {
  const multiplier = Math.min(15, Math.pow(2, Math.max(0, mongoCache.consecutiveFailures - 1)));
  return Math.min(MAX_RETRY_COOLDOWN_MS, BASE_RETRY_COOLDOWN_MS * multiplier);
}

function getCooldownRemainingSec(): number {
  if (mongoCache.failedAt <= 0) return 0;
  const remaining = getRetryCooldownMs() - (Date.now() - mongoCache.failedAt);
  return remaining > 0 ? Math.ceil(remaining / 1000) : 0;
}

function attachConnectionListenersOnce(): void {
  if (mongoCache.listenerAttached) return;
  mongoCache.listenerAttached = true;

  mongoose.connection.on('error', (err: Error) => {
    mongoCache.lastError = err?.message || 'MongoDB connection error';
    mongoCache.conn = null;
    mongoCache.promise = null;
    mongoCache.failedAt = Date.now();
  });

  mongoose.connection.on('disconnected', () => {
    mongoCache.conn = null;
    mongoCache.promise = null;
  });
}

export async function connectMongoIfConfigured(forceRetry = false): Promise<boolean> {
  const uri = getValidMongoUri();
  if (!uri) {
    mongoCache.lastError = null;
    return false;
  }

  attachConnectionListenersOnce();

  if (mongoCache.conn && mongoose.connection.readyState === 1) {
    return true;
  }

  // Avoid stalling API requests with repeated connection timeouts when Atlas IP allowlist blocks the runtime
  if (!forceRetry && mongoCache.failedAt > 0 && Date.now() - mongoCache.failedAt < getRetryCooldownMs()) {
    return false;
  }

  if (!mongoCache.promise) {
    mongoCache.promise = mongoose
      .connect(uri, {
        bufferCommands: false,
        maxPoolSize: 5,
        serverSelectionTimeoutMS: 2500,
        connectTimeoutMS: 2500,
        socketTimeoutMS: 20000,
      })
      .then((conn) => {
        mongoCache.conn = conn;
        mongoCache.lastError = null;
        mongoCache.failedAt = 0;
        mongoCache.consecutiveFailures = 0;
        mongoCache.loggedFallback = false;
        return conn;
      })
      .catch((err: Error) => {
        mongoCache.promise = null;
        mongoCache.conn = null;
        mongoCache.failedAt = Date.now();
        mongoCache.consecutiveFailures += 1;
        mongoCache.lastError = err?.message || 'MongoDB Atlas unreachable';
        if (!mongoCache.loggedFallback) {
          mongoCache.loggedFallback = true;
          console.info(
            'FITNEX PRO: Active on local persistent store (MongoDB Atlas unreachable from current IP; add 0.0.0.0/0 in Atlas Network Access and visit /api/health?refresh=1 to reconnect).'
          );
        }
        return null;
      });
  }

  const conn = await mongoCache.promise;
  return Boolean(conn && mongoose.connection.readyState === 1);
}

export async function checkDatabaseHealth(forceRetry = false): Promise<{
  status: 'connected' | 'disconnected' | 'unconfigured';
  connected: boolean;
  hint?: string;
  diagnostics: DatabaseDiagnostics;
}> {
  const rawUri = (process.env.MONGODB_URI || '').trim();
  const uriInfo = inspectMongoUri(rawUri);
  const readyState = mongoose.connection.readyState;

  if (!uriInfo.configured || !uriInfo.validFormat) {
    const classified = classifyMongoError(uriInfo.configured, uriInfo.validFormat, null);
    return {
      status: uriInfo.configured ? 'disconnected' : 'unconfigured',
      connected: false,
      hint: classified.hint,
      diagnostics: {
        ...uriInfo,
        readyState,
        readyStateLabel: READY_STATE_LABELS[readyState] || 'disconnected',
        pingMs: null,
        errorCategory: classified.category,
        lastErrorSummary: uriInfo.configured ? 'MONGODB_URI failed format validation' : null,
        consecutiveFailures: mongoCache.consecutiveFailures,
        cooldownRemainingSec: 0,
      },
    };
  }

  const ok = await connectMongoIfConfigured(forceRetry);
  const currentReadyState = mongoose.connection.readyState;

  if (!ok || currentReadyState !== 1 || !mongoose.connection.db) {
    const classified = classifyMongoError(true, true, mongoCache.lastError);
    return {
      status: 'disconnected',
      connected: false,
      hint: classified.hint,
      diagnostics: {
        ...uriInfo,
        readyState: currentReadyState,
        readyStateLabel: READY_STATE_LABELS[currentReadyState] || 'disconnected',
        pingMs: null,
        errorCategory: classified.category,
        lastErrorSummary: sanitizeErrorMessage(mongoCache.lastError),
        consecutiveFailures: mongoCache.consecutiveFailures,
        cooldownRemainingSec: getCooldownRemainingSec(),
      },
    };
  }

  try {
    const started = Date.now();
    await mongoose.connection.db.admin().ping();
    const pingMs = Date.now() - started;
    return {
      status: 'connected',
      connected: true,
      diagnostics: {
        ...uriInfo,
        readyState: mongoose.connection.readyState,
        readyStateLabel: READY_STATE_LABELS[mongoose.connection.readyState] || 'connected',
        pingMs,
        errorCategory: 'NONE',
        lastErrorSummary: null,
        consecutiveFailures: 0,
        cooldownRemainingSec: 0,
      },
    };
  } catch (err) {
    mongoCache.conn = null;
    mongoCache.promise = null;
    mongoCache.failedAt = Date.now();
    mongoCache.consecutiveFailures += 1;
    mongoCache.lastError = (err as Error)?.message || 'MongoDB ping failed';
    const classified = classifyMongoError(true, true, mongoCache.lastError);
    return {
      status: 'disconnected',
      connected: false,
      hint: classified.hint,
      diagnostics: {
        ...uriInfo,
        readyState: mongoose.connection.readyState,
        readyStateLabel: READY_STATE_LABELS[mongoose.connection.readyState] || 'disconnected',
        pingMs: null,
        errorCategory: classified.category,
        lastErrorSummary: sanitizeErrorMessage(mongoCache.lastError),
        consecutiveFailures: mongoCache.consecutiveFailures,
        cooldownRemainingSec: getCooldownRemainingSec(),
      },
    };
  }
}
