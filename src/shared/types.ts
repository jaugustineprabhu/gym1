export type UserRole =
  | 'SUPER_ADMIN'
  | 'GYM_OWNER'
  | 'BRANCH_MANAGER'
  | 'ADMIN'
  | 'RECEPTIONIST'
  | 'TRAINER'
  | 'DIETITIAN'
  | 'ACCOUNTANT'
  | 'INVENTORY_MANAGER'
  | 'MEMBER';

export interface GymBrand {
  id: string;
  businessName: string;
  tagline: string;
  accentColor: string;
  contactEmail: string;
  contactPhone: string;
  address: string;
  instagramUrl: string;
  youtubeUrl: string;
  defaultCurrency: 'USD';
  taxRatePercent: number;
}

export interface Branch {
  id: string;
  gymId: string;
  name: string;
  city: string;
  address: string;
  phone: string;
  managerName: string;
  hours: string;
  maxCapacity: number;
  currentOccupancy: number;
  monthlyRevenueUsd: number;
  activeMembers: number;
}

export interface UserProfile {
  id: string;
  gymId: string;
  branchId: string;
  role: UserRole;
  name: string;
  email: string;
  phone: string;
  memberCode: string;
  referralCode: string;
  loyaltyPoints: number;
  emergencyContact?: string;
  medicalNotes?: string;
  specializations?: string[];
  certifications?: string[];
  experienceYears?: number;
  rating?: number;
  hourlyRateUsd?: number;
  commissionRatePercent?: number;
  salaryMonthlyUsd?: number;
  lastVisitDate?: string;
  streakDays: number;
  createdAt: string;
}

export interface MembershipPlan {
  id: string;
  gymId: string;
  name: string;
  category: 'Monthly' | 'Quarterly' | 'Six-Month' | 'Annual' | 'Student' | 'Corporate' | 'Couple' | 'Personal Training' | 'Consultation';
  audience: string;
  priceUsd: number;
  joiningFeeUsd: number;
  durationDays: number;
  ptSessionsIncluded: number;
  crossBranchAccess: boolean;
  benefits: string[];
  featured?: boolean;
  active: boolean;
}

export interface Membership {
  id: string;
  gymId: string;
  branchId: string;
  userId: string;
  userName: string;
  planId: string;
  planName: string;
  status: 'ACTIVE' | 'FROZEN' | 'EXPIRED' | 'CANCELLED' | 'PENDING_PAYMENT';
  startDate: string;
  endDate: string;
  pricePaidUsd: number;
  autoRenew: boolean;
}

export type PaymentGateway = 'STRIPE' | 'PAYPAL' | 'RAZORPAY' | 'CASHFREE' | 'OFFLINE_CASH' | 'CARD_TERMINAL';

export interface PaymentRecord {
  id: string;
  gymId: string;
  branchId: string;
  invoiceNumber: string;
  userId: string;
  userName: string;
  description: string;
  amountUsd: number;
  taxUsd: number;
  discountUsd: number;
  totalUsd: number;
  transactionCurrency: 'USD' | 'INR';
  transactionAmount: number;
  exchangeRateToUsd: number;
  gateway: PaymentGateway;
  status: 'VERIFIED' | 'PENDING' | 'REFUNDED' | 'FAILED';
  couponCode?: string;
  createdAt: string;
}

export interface Appointment {
  id: string;
  gymId: string;
  branchId: string;
  memberId: string;
  memberName: string;
  trainerId: string;
  trainerName: string;
  category:
    | 'Personal Training'
    | 'Fitness Consultation'
    | 'Dietitian Consultation'
    | 'Body Assessment'
    | 'Yoga'
    | 'Zumba'
    | 'CrossFit'
    | 'Physiotherapy';
  date: string; // YYYY-MM-DD
  timeSlot: string; // e.g. "09:00"
  feeUsd: number;
  status: 'CONFIRMED' | 'PENDING_APPROVAL' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW';
  notes?: string;
  createdAt: string;
}

export interface FitnessClass {
  id: string;
  gymId: string;
  branchId: string;
  branchName: string;
  title: string;
  category: 'Yoga' | 'Zumba' | 'CrossFit' | 'HIIT' | 'Pilates' | 'Strength Training' | 'Meditation';
  instructorId: string;
  instructorName: string;
  dayOfWeek: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';
  time: string;
  durationMin: number;
  studioRoom: string;
  capacity: number;
  enrolledUserIds: string[];
  waitlistUserIds: string[];
}

export interface AttendanceRecord {
  id: string;
  gymId: string;
  branchId: string;
  branchName: string;
  userId: string;
  userName: string;
  memberCode: string;
  role: UserRole;
  method: 'QR_SCAN' | 'MANUAL_DESK' | 'RFID';
  checkInTime: string;
  checkOutTime?: string;
  membershipValid: boolean;
}

export interface ExerciseItem {
  id: string;
  name: string;
  category: 'Strength' | 'Hypertrophy' | 'Conditioning' | 'Mobility' | 'Core';
  muscleGroup: string;
  equipment: string;
  defaultSets: number;
  defaultReps: string;
  restSeconds: number;
  coachingCue: string;
}

export interface WorkoutPlan {
  id: string;
  gymId: string;
  memberId: string;
  trainerId: string;
  trainerName: string;
  title: string;
  goal: 'Weight Loss' | 'Muscle Building' | 'Strength Development' | 'Endurance' | 'General Fitness';
  weeklyDays: {
    day: string;
    focus: string;
    exercises: {
      name: string;
      sets: number;
      reps: string;
      weightKg: number;
      restSec: number;
      completed?: boolean;
    }[];
  }[];
  updatedAt: string;
}

export interface FoodItem {
  id: string;
  name: string;
  cuisine: 'Indian' | 'International';
  dietType: 'Vegetarian' | 'Non-Vegetarian' | 'Vegan';
  serving: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export interface NutritionLog {
  id: string;
  gymId: string;
  userId: string;
  date: string;
  mealSlot: 'Breakfast' | 'Lunch' | 'Pre-Workout' | 'Dinner' | 'Snack';
  foodName: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  waterLiters?: number;
}

export interface BodyAssessment {
  id: string;
  gymId: string;
  userId: string;
  assessedBy: string;
  date: string;
  weightKg: number;
  heightCm: number;
  bmi: number;
  bodyFatPercent: number;
  muscleMassKg: number;
  chestCm: number;
  waistCm: number;
  hipCm: number;
  armsCm: number;
  thighsCm: number;
  notes?: string;
}

export type LeadStage =
  | 'New Enquiry'
  | 'Contacted'
  | 'Gym Visit Scheduled'
  | 'Free Trial'
  | 'Membership Purchased'
  | 'Lost';

export interface LeadRecord {
  id: string;
  gymId: string;
  branchId: string;
  name: string;
  email: string;
  phone: string;
  source: 'Website' | 'Free Trial' | 'Instagram' | 'Facebook' | 'WhatsApp' | 'Walk-In' | 'Referral';
  goal: string;
  stage: LeadStage;
  assignedTo: string;
  followUpDate: string;
  notes?: string;
  createdAt: string;
}

export interface EquipmentItem {
  id: string;
  gymId: string;
  branchId: string;
  name: string;
  category: 'Strength' | 'Cardio' | 'Functional' | 'Recovery';
  serialNumber: string;
  purchasePriceUsd: number;
  status: 'OPERATIONAL' | 'MAINTENANCE_DUE' | 'IN_REPAIR';
  lastServiced: string;
  nextServiceDue: string;
}

export interface InventoryItem {
  id: string;
  gymId: string;
  branchId: string;
  sku: string;
  name: string;
  category: 'Supplements' | 'Protein' | 'Merchandise' | 'Hydration';
  stockQty: number;
  reorderLevel: number;
  unitPriceUsd: number;
  supplier: string;
}

export interface PayrollRecord {
  id: string;
  gymId: string;
  branchId: string;
  staffId: string;
  staffName: string;
  role: UserRole;
  month: string;
  baseSalaryUsd: number;
  commissionUsd: number;
  incentiveUsd: number;
  totalUsd: number;
  status: 'PAID' | 'SCHEDULED';
}

export interface CouponCode {
  code: string;
  discountPercent: number;
  description: string;
  active: boolean;
}

export interface AuditLogEntry {
  id: string;
  gymId: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  target: string;
  timestamp: string;
}

export interface DashboardAnalytics {
  totalMembers: number;
  activeMemberships: number;
  expiredMemberships: number;
  newRegistrationsThisMonth: number;
  dailyAttendance: number;
  appointmentsToday: number;
  monthlyRevenueUsd: number;
  pendingPaymentsUsd: number;
  renewalRatePercent: number;
  leadConversionPercent: number;
  liveOccupancyTotal: number;
  monthlyRevenueSeries: { month: string; revenueUsd: number; members: number }[];
  peakHoursSeries: { hour: string; visits: number }[];
  revenueByPlan: { plan: string; revenueUsd: number }[];
  topTrainers: { name: string; bookings: number; rating: number; revenueUsd: number }[];
  inactiveMembers: { id: string; name: string; email: string; lastVisitDate: string; daysInactive: number }[];
}

export interface FitnessChallenge {
  id: string;
  gymId: string;
  title: string;
  metric: string;
  targetLabel: string;
  endsOn: string;
  rewardPoints: number;
  participants: { userId: string; userName: string; score: number }[];
}

export interface LockerUnit {
  id: string;
  gymId: string;
  branchId: string;
  number: string;
  zone: string;
  assignedUserId?: string;
  assignedUserName?: string;
}

export interface GuestPass {
  id: string;
  gymId: string;
  issuedByUserId: string;
  issuedByName: string;
  guestName: string;
  guestEmail: string;
  passCode: string;
  validUntil: string;
  status: 'ACTIVE' | 'REDEEMED';
}

export interface NotificationItem {
  id: string;
  gymId: string;
  channel: 'IN_APP' | 'EMAIL' | 'SMS' | 'WHATSAPP';
  category: 'RENEWAL' | 'APPOINTMENT' | 'WORKOUT' | 'PROMO' | 'INACTIVITY' | 'SYSTEM';
  recipientRole: 'ALL' | UserRole;
  title: string;
  message: string;
  createdAt: string;
}

