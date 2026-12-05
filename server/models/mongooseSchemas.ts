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
  promise: Promise<typeof mongoose> | null;
  lastError: string | null;
  failedAt: number;
  loggedFallback: boolean;
}

const RETRY_COOLDOWN_MS = 60_000;

const globalWithMongo = globalThis as typeof globalThis & {
  __fitnexMongooseCache?: MongooseCache;
};

const mongoCache: MongooseCache = globalWithMongo.__fitnexMongooseCache || {
  conn: null,
  promise: null,
  lastError: null,
  failedAt: 0,
  loggedFallback: false,
};
globalWithMongo.__fitnexMongooseCache = mongoCache;

export async function connectMongoIfConfigured(forceRetry = false): Promise<boolean> {
  const uri = (process.env.MONGODB_URI || '').trim();
  if (!uri) {
    mongoCache.lastError = null;
    return false;
  }

  if (mongoCache.conn && mongoose.connection.readyState === 1) {
    return true;
  }

  // Avoid stalling every API request with 5s timeouts when Atlas IP allowlist blocks the runtime
  if (!forceRetry && mongoCache.failedAt > 0 && Date.now() - mongoCache.failedAt < RETRY_COOLDOWN_MS) {
    return false;
  }

  try {
    if (!mongoCache.promise) {
      mongoCache.promise = mongoose.connect(uri, {
        bufferCommands: false,
        maxPoolSize: 5,
        serverSelectionTimeoutMS: 3500,
        socketTimeoutMS: 20000,
      });
    }
    mongoCache.conn = await mongoCache.promise;
    mongoCache.lastError = null;
    mongoCache.failedAt = 0;
    mongoCache.loggedFallback = false;
    return mongoose.connection.readyState === 1;
  } catch (err) {
    mongoCache.promise = null;
    mongoCache.conn = null;
    mongoCache.failedAt = Date.now();
    mongoCache.lastError = (err as Error).message;
    if (!mongoCache.loggedFallback) {
      mongoCache.loggedFallback = true;
      console.info(
        'FITNEX PRO: Running on local persistent store (MongoDB Atlas unreachable from current IP; add 0.0.0.0/0 in Atlas Network Access to enable Atlas sync).'
      );
    }
    return false;
  }
}

export async function checkDatabaseHealth(): Promise<{
  status: 'connected' | 'disconnected' | 'unconfigured';
  connected: boolean;
  hint?: string;
}> {
  const uri = (process.env.MONGODB_URI || '').trim();
  if (!uri) {
    return { status: 'unconfigured', connected: false };
  }

  const ok = await connectMongoIfConfigured();
  if (!ok || mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
    return {
      status: 'disconnected',
      connected: false,
      hint: 'Whitelist 0.0.0.0/0 in MongoDB Atlas Network Access for cloud/serverless runtimes.',
    };
  }

  try {
    await mongoose.connection.db.admin().ping();
    return { status: 'connected', connected: true };
  } catch {
    mongoCache.conn = null;
    mongoCache.promise = null;
    mongoCache.failedAt = Date.now();
    return { status: 'disconnected', connected: false };
  }
}
