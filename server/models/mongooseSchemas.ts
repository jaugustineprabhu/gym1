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

export const GymModel = mongoose.models.Gym || mongoose.model('Gym', GymSchema);
export const BranchModel = mongoose.models.Branch || mongoose.model('Branch', BranchSchema);
export const UserModel = mongoose.models.User || mongoose.model('User', UserSchema);
export const MembershipPlanModel = mongoose.models.MembershipPlan || mongoose.model('MembershipPlan', MembershipPlanSchema);
export const PaymentModel = mongoose.models.Payment || mongoose.model('Payment', PaymentSchema);
export const AppointmentModel = mongoose.models.Appointment || mongoose.model('Appointment', AppointmentSchema);

let mongoConnected = false;

export async function connectMongoIfConfigured(): Promise<boolean> {
  const uri = process.env.MONGODB_URI;
  if (!uri || mongoConnected) return mongoConnected;
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 4000 });
    mongoConnected = true;
    console.log('Connected to MongoDB via MONGODB_URI');
    return true;
  } catch (err) {
    console.warn('MongoDB connection unavailable; running with persistent local document store.', (err as Error).message);
    return false;
  }
}
