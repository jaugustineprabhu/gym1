import fs from 'fs';
import os from 'os';
import path from 'path';
import crypto from 'crypto';
import { hashPassword } from '../middleware/auth.ts';
import { connectMongoIfConfigured, TenantStateModel } from '../models/mongooseSchemas.ts';
import type {
  Appointment,
  AttendanceRecord,
  AuditLogEntry,
  BodyAssessment,
  Branch,
  CouponCode,
  DashboardAnalytics,
  EquipmentItem,
  ExerciseItem,
  FitnessChallenge,
  FitnessClass,
  FoodItem,
  GuestPass,
  GymBrand,
  InventoryItem,
  LeadRecord,
  LockerUnit,
  Membership,
  MembershipPlan,
  NotificationItem,
  NutritionLog,
  PaymentRecord,
  PayrollRecord,
  UserProfile,
  WorkoutPlan,
} from '../../src/shared/types.ts';

export interface StoredUser extends UserProfile {
  passwordHash: string;
}

export interface FitnexDatabase {
  brand: GymBrand;
  branches: Branch[];
  users: StoredUser[];
  plans: MembershipPlan[];
  memberships: Membership[];
  payments: PaymentRecord[];
  appointments: Appointment[];
  classes: FitnessClass[];
  attendance: AttendanceRecord[];
  exercises: ExerciseItem[];
  workoutPlans: WorkoutPlan[];
  foods: FoodItem[];
  nutritionLogs: NutritionLog[];
  assessments: BodyAssessment[];
  leads: LeadRecord[];
  equipment: EquipmentItem[];
  inventory: InventoryItem[];
  payroll: PayrollRecord[];
  coupons: CouponCode[];
  auditLogs: AuditLogEntry[];
  challenges: FitnessChallenge[];
  lockers: LockerUnit[];
  guestPasses: GuestPass[];
  notifications: NotificationItem[];
  seedPasswordVersion?: number;
}

const IS_SERVERLESS = Boolean(
  process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.LAMBDA_TASK_ROOT
);
const DATA_DIR = IS_SERVERLESS
  ? path.join(os.tmpdir(), 'fitnex-pro-data')
  : path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'fitnex-db.json');

const GYM_ID = 'gym_fitnex_pro_01';
const SEED_PASSWORD_VERSION = 2;

function getDefaultPortalPassword(): string {
  return (process.env.DEFAULT_PORTAL_PASSWORD || '12345678').trim();
}

function createInitialSeed(): FitnexDatabase {
  const defaultDemoHash = hashPassword(getDefaultPortalPassword());

  return {
    seedPasswordVersion: SEED_PASSWORD_VERSION,
    brand: {
      id: GYM_ID,
      businessName: 'FITNEX PRO',
      tagline: 'BUILD YOUR STRONGEST SELF.',
      accentColor: '#C6FF45',
      contactEmail: 'concierge@fitnexpro.com',
      contactPhone: '+1 (212) 555-0194',
      address: '420 Hudson Yards Plaza, New York, NY 10001',
      instagramUrl: 'https://instagram.com/fitnexpro',
      youtubeUrl: 'https://youtube.com/@fitnexpro',
      defaultCurrency: 'USD',
      taxRatePercent: 8.5,
    },
    branches: [
      {
        id: 'br_manhattan',
        gymId: GYM_ID,
        name: 'Manhattan Flagship',
        city: 'New York, NY',
        address: '420 Hudson Yards Plaza, New York, NY 10001',
        phone: '+1 (212) 555-0194',
        managerName: 'Elena Rostova',
        hours: '05:00 – 23:00 Daily',
        maxCapacity: 140,
        currentOccupancy: 58,
        monthlyRevenueUsd: 24850,
        activeMembers: 312,
      },
      {
        id: 'br_austin',
        gymId: GYM_ID,
        name: 'Austin South Congress',
        city: 'Austin, TX',
        address: '1410 S Congress Ave, Austin, TX 78704',
        phone: '+1 (512) 555-0148',
        managerName: 'Devon Brooks',
        hours: '05:00 – 22:30 Daily',
        maxCapacity: 110,
        currentOccupancy: 41,
        monthlyRevenueUsd: 16420,
        activeMembers: 218,
      },
      {
        id: 'br_bengaluru',
        gymId: GYM_ID,
        name: 'Bengaluru Indiranagar',
        city: 'Bengaluru, IN',
        address: '100 Feet Road, HAL 2nd Stage, Indiranagar 560038',
        phone: '+91 80 4123 9800',
        managerName: 'Rohan Deshmukh',
        hours: '05:30 – 22:30 Daily',
        maxCapacity: 120,
        currentOccupancy: 47,
        monthlyRevenueUsd: 11980,
        activeMembers: 194,
      },
    ],
    users: [
      {
        id: 'usr_superadmin',
        gymId: GYM_ID,
        branchId: 'br_manhattan',
        role: 'SUPER_ADMIN',
        name: 'Victor Sterling',
        email: 'superadmin@fitnexpro.com',
        phone: '+1 212 555 0100',
        memberCode: 'FNX-SA-001',
        referralCode: 'FITNEXSA01',
        loyaltyPoints: 2400,
        salaryMonthlyUsd: 11500,
        streakDays: 22,
        lastVisitDate: '2026-12-05',
        createdAt: '2025-01-10T09:00:00Z',
        passwordHash: defaultDemoHash,
      },
      {
        id: 'usr_owner',
        gymId: GYM_ID,
        branchId: 'br_manhattan',
        role: 'GYM_OWNER',
        name: 'Claire Vance',
        email: 'owner@fitnexpro.com',
        phone: '+1 212 555 0101',
        memberCode: 'FNX-OWN-002',
        referralCode: 'CLAIREPRO',
        loyaltyPoints: 1850,
        salaryMonthlyUsd: 9800,
        streakDays: 19,
        lastVisitDate: '2026-12-05',
        createdAt: '2025-01-12T09:00:00Z',
        passwordHash: defaultDemoHash,
      },
      {
        id: 'usr_reception',
        gymId: GYM_ID,
        branchId: 'br_manhattan',
        role: 'RECEPTIONIST',
        name: 'Maya Patel',
        email: 'desk@fitnexpro.com',
        phone: '+1 212 555 0112',
        memberCode: 'FNX-REC-005',
        referralCode: 'MAYADESK',
        loyaltyPoints: 420,
        salaryMonthlyUsd: 3800,
        streakDays: 12,
        lastVisitDate: '2026-12-05',
        createdAt: '2025-03-04T09:00:00Z',
        passwordHash: defaultDemoHash,
      },
      {
        id: 'usr_trainer_1',
        gymId: GYM_ID,
        branchId: 'br_manhattan',
        role: 'TRAINER',
        name: 'Marcus Cole',
        email: 'marcus@fitnexpro.com',
        phone: '+1 212 555 0121',
        memberCode: 'FNX-TRN-011',
        referralCode: 'COACHMARCUS',
        loyaltyPoints: 980,
        specializations: ['Strength & Hypertrophy', 'Olympic Lifting', 'Athletic Conditioning'],
        certifications: ['NSCA-CSCS', 'USAW Level 2', 'FMS Certified'],
        experienceYears: 11,
        rating: 4.96,
        hourlyRateUsd: 25,
        commissionRatePercent: 35,
        salaryMonthlyUsd: 4600,
        streakDays: 34,
        lastVisitDate: '2026-12-05',
        createdAt: '2025-02-01T08:00:00Z',
        passwordHash: defaultDemoHash,
      },
      {
        id: 'usr_trainer_2',
        gymId: GYM_ID,
        branchId: 'br_manhattan',
        role: 'TRAINER',
        name: 'Priya Nair',
        email: 'priya@fitnexpro.com',
        phone: '+1 212 555 0122',
        memberCode: 'FNX-TRN-012',
        referralCode: 'PRIYAFLOW',
        loyaltyPoints: 860,
        specializations: ['Vinyasa Yoga', 'Mobility Architecture', 'Pre/Postnatal Recovery'],
        certifications: ['E-RYT 500', 'FRCms Mobility Specialist'],
        experienceYears: 9,
        rating: 4.94,
        hourlyRateUsd: 25,
        commissionRatePercent: 35,
        salaryMonthlyUsd: 4200,
        streakDays: 28,
        lastVisitDate: '2026-12-05',
        createdAt: '2025-02-14T08:00:00Z',
        passwordHash: defaultDemoHash,
      },
      {
        id: 'usr_trainer_3',
        gymId: GYM_ID,
        branchId: 'br_austin',
        role: 'TRAINER',
        name: 'Dante Alvarez',
        email: 'dante@fitnexpro.com',
        phone: '+1 512 555 0133',
        memberCode: 'FNX-TRN-013',
        referralCode: 'DANTEHIIT',
        loyaltyPoints: 740,
        specializations: ['Metabolic HIIT', 'CrossFit Competition', 'Endurance'],
        certifications: ['CF-L3', 'EXOS Performance Specialist'],
        experienceYears: 8,
        rating: 4.89,
        hourlyRateUsd: 25,
        commissionRatePercent: 30,
        salaryMonthlyUsd: 4100,
        streakDays: 17,
        lastVisitDate: '2026-12-04',
        createdAt: '2025-03-11T08:00:00Z',
        passwordHash: defaultDemoHash,
      },
      {
        id: 'usr_trainer_4',
        gymId: GYM_ID,
        branchId: 'br_bengaluru',
        role: 'DIETITIAN',
        name: 'Dr. Ananya Rao',
        email: 'ananya@fitnexpro.com',
        phone: '+91 98450 22190',
        memberCode: 'FNX-DTN-014',
        referralCode: 'DRANANYA',
        loyaltyPoints: 610,
        specializations: ['Sports Nutrition', 'Body Recomposition', 'Indian Macro Planning'],
        certifications: ['RD CSSD', 'ISSN Sports Nutritionist'],
        experienceYears: 10,
        rating: 4.98,
        hourlyRateUsd: 30,
        commissionRatePercent: 40,
        salaryMonthlyUsd: 4400,
        streakDays: 14,
        lastVisitDate: '2026-12-05',
        createdAt: '2025-04-02T08:00:00Z',
        passwordHash: defaultDemoHash,
      },
      {
        id: 'usr_member_1',
        gymId: GYM_ID,
        branchId: 'br_manhattan',
        role: 'MEMBER',
        name: 'Jordan Rivera',
        email: 'member@fitnexpro.com',
        phone: '+1 917 555 0188',
        memberCode: 'FNX-MEM-1042',
        referralCode: 'JORDAN20',
        loyaltyPoints: 680,
        emergencyContact: 'Sofia Rivera (+1 917 555 0199)',
        medicalNotes: 'Cleared for high-intensity strength & conditioning.',
        streakDays: 11,
        lastVisitDate: '2026-12-05',
        createdAt: '2025-09-10T10:15:00Z',
        passwordHash: defaultDemoHash,
      },
      {
        id: 'usr_member_2',
        gymId: GYM_ID,
        branchId: 'br_manhattan',
        role: 'MEMBER',
        name: 'Hannah Lindqvist',
        email: 'hannah.l@example.com',
        phone: '+1 646 555 0171',
        memberCode: 'FNX-MEM-1043',
        referralCode: 'HANNAH15',
        loyaltyPoints: 920,
        streakDays: 6,
        lastVisitDate: '2026-12-04',
        createdAt: '2025-08-22T14:20:00Z',
        passwordHash: defaultDemoHash,
      },
      {
        id: 'usr_member_3',
        gymId: GYM_ID,
        branchId: 'br_austin',
        role: 'MEMBER',
        name: 'Liam OConnor',
        email: 'liam.oc@example.com',
        phone: '+1 512 555 0164',
        memberCode: 'FNX-MEM-1044',
        referralCode: 'LIAMFIT',
        loyaltyPoints: 310,
        streakDays: 0,
        lastVisitDate: '2026-11-12',
        createdAt: '2025-07-03T11:00:00Z',
        passwordHash: defaultDemoHash,
      },
      {
        id: 'usr_member_4',
        gymId: GYM_ID,
        branchId: 'br_bengaluru',
        role: 'MEMBER',
        name: 'Arjun Mehta',
        email: 'arjun.mehta@example.com',
        phone: '+91 99001 44512',
        memberCode: 'FNX-MEM-1045',
        referralCode: 'ARJUNPRO',
        loyaltyPoints: 540,
        streakDays: 0,
        lastVisitDate: '2026-11-16',
        createdAt: '2025-10-01T09:30:00Z',
        passwordHash: defaultDemoHash,
      },
      {
        id: 'usr_member_5',
        gymId: GYM_ID,
        branchId: 'br_manhattan',
        role: 'MEMBER',
        name: 'Chloe Park',
        email: 'chloe.park@example.com',
        phone: '+1 212 555 0155',
        memberCode: 'FNX-MEM-1046',
        referralCode: 'CHLOEP',
        loyaltyPoints: 1240,
        streakDays: 0,
        lastVisitDate: '2026-11-08',
        createdAt: '2025-05-19T16:40:00Z',
        passwordHash: defaultDemoHash,
      },
    ],
    plans: [
      {
        id: 'plan_starter',
        gymId: GYM_ID,
        name: 'Starter Membership',
        category: 'Monthly',
        audience: 'For self-guided strength & cardio athletes',
        priceUsd: 29,
        joiningFeeUsd: 15,
        durationDays: 30,
        ptSessionsIncluded: 0,
        crossBranchAccess: false,
        benefits: [
          'Full access to home branch strength floor & cardio deck',
          'Digital QR Membership ID & mobile check-in',
          'Locker room, showers & filtered hydration',
          'Initial body composition onboarding scan',
        ],
        active: true,
      },
      {
        id: 'plan_standard',
        gymId: GYM_ID,
        name: 'Standard Membership',
        category: 'Monthly',
        audience: 'For members combining strength & studio classes',
        priceUsd: 49,
        joiningFeeUsd: 0,
        durationDays: 30,
        ptSessionsIncluded: 1,
        crossBranchAccess: false,
        benefits: [
          'Unlimited group classes (HIIT, Yoga, Zumba, Pilates)',
          '1 Personal Training assessment session per month',
          'Workout & Indian/Global macro nutrition tracker',
          '7-day complimentary freeze privilege per quarter',
        ],
        active: true,
      },
      {
        id: 'plan_premium',
        gymId: GYM_ID,
        name: 'Premium Membership',
        category: 'Monthly',
        audience: 'For high-performance multi-club athletes',
        priceUsd: 79,
        joiningFeeUsd: 0,
        durationDays: 30,
        ptSessionsIncluded: 3,
        crossBranchAccess: true,
        featured: true,
        benefits: [
          'All-access passport across every FITNEX PRO branch',
          '3 Personal Training or Dietitian sessions monthly',
          'AI Workout Generator & personalized macro planner',
          'Priority class waitlist, recovery lounge & 2 guest passes',
        ],
        active: true,
      },
      {
        id: 'plan_annual',
        gymId: GYM_ID,
        name: 'Annual Executive',
        category: 'Annual',
        audience: 'Best annual value — save $449/year',
        priceUsd: 499,
        joiningFeeUsd: 0,
        durationDays: 365,
        ptSessionsIncluded: 12,
        crossBranchAccess: true,
        benefits: [
          '12 months all-branch VIP membership',
          '12 Personal Training or Dietitian consults included',
          'Dedicated private locker & unlimited freeze flexibility',
          'Quarterly clinical body composition & performance review',
        ],
        active: true,
      },
      {
        id: 'plan_student',
        gymId: GYM_ID,
        name: 'Student Athlete',
        category: 'Student',
        audience: 'For full-time university students with valid ID',
        priceUsd: 24,
        joiningFeeUsd: 0,
        durationDays: 30,
        ptSessionsIncluded: 0,
        crossBranchAccess: false,
        benefits: [
          'Off-peak & weekend full gym + studio access',
          'Digital workout library & PR tracker',
          'Pause during academic breaks at zero fee',
        ],
        active: true,
      },
      {
        id: 'plan_couple',
        gymId: GYM_ID,
        name: 'Couple Performance',
        category: 'Couple',
        audience: 'Two linked adult memberships under one invoice',
        priceUsd: 89,
        joiningFeeUsd: 0,
        durationDays: 30,
        ptSessionsIncluded: 2,
        crossBranchAccess: true,
        benefits: [
          'Full Standard + Studio access for 2 members',
          '2 shared Personal Training sessions monthly',
          'Unified USD billing & shared loyalty pool',
        ],
        active: true,
      },
    ],
    memberships: [
      {
        id: 'mem_01',
        gymId: GYM_ID,
        branchId: 'br_manhattan',
        userId: 'usr_member_1',
        userName: 'Jordan Rivera',
        planId: 'plan_premium',
        planName: 'Premium Membership',
        status: 'ACTIVE',
        startDate: '2026-11-15',
        endDate: '2026-12-15',
        pricePaidUsd: 79,
        autoRenew: true,
      },
      {
        id: 'mem_02',
        gymId: GYM_ID,
        branchId: 'br_manhattan',
        userId: 'usr_member_2',
        userName: 'Hannah Lindqvist',
        planId: 'plan_annual',
        planName: 'Annual Executive',
        status: 'ACTIVE',
        startDate: '2026-08-22',
        endDate: '2027-08-22',
        pricePaidUsd: 499,
        autoRenew: true,
      },
      {
        id: 'mem_03',
        gymId: GYM_ID,
        branchId: 'br_austin',
        userId: 'usr_member_3',
        userName: 'Liam OConnor',
        planId: 'plan_standard',
        planName: 'Standard Membership',
        status: 'ACTIVE',
        startDate: '2026-11-10',
        endDate: '2026-12-10',
        pricePaidUsd: 49,
        autoRenew: false,
      },
      {
        id: 'mem_04',
        gymId: GYM_ID,
        branchId: 'br_bengaluru',
        userId: 'usr_member_4',
        userName: 'Arjun Mehta',
        planId: 'plan_premium',
        planName: 'Premium Membership',
        status: 'ACTIVE',
        startDate: '2026-11-05',
        endDate: '2026-12-06',
        pricePaidUsd: 79,
        autoRenew: true,
      },
      {
        id: 'mem_05',
        gymId: GYM_ID,
        branchId: 'br_manhattan',
        userId: 'usr_member_5',
        userName: 'Chloe Park',
        planId: 'plan_starter',
        planName: 'Starter Membership',
        status: 'EXPIRED',
        startDate: '2026-10-01',
        endDate: '2026-11-01',
        pricePaidUsd: 29,
        autoRenew: false,
      },
    ],
    payments: [
      {
        id: 'pay_01',
        gymId: GYM_ID,
        branchId: 'br_manhattan',
        invoiceNumber: 'INV-2026-1001',
        userId: 'usr_member_1',
        userName: 'Jordan Rivera',
        description: 'Premium Membership — Monthly Renewal',
        amountUsd: 79,
        taxUsd: 6.72,
        discountUsd: 0,
        totalUsd: 85.72,
        transactionCurrency: 'USD',
        transactionAmount: 85.72,
        exchangeRateToUsd: 1,
        gateway: 'STRIPE',
        status: 'VERIFIED',
        createdAt: '2026-12-01T10:12:00Z',
      },
      {
        id: 'pay_02',
        gymId: GYM_ID,
        branchId: 'br_manhattan',
        invoiceNumber: 'INV-2026-1002',
        userId: 'usr_member_2',
        userName: 'Hannah Lindqvist',
        description: 'Annual Executive Membership',
        amountUsd: 499,
        taxUsd: 42.42,
        discountUsd: 0,
        totalUsd: 541.42,
        transactionCurrency: 'USD',
        transactionAmount: 541.42,
        exchangeRateToUsd: 1,
        gateway: 'STRIPE',
        status: 'VERIFIED',
        createdAt: '2026-12-02T14:30:00Z',
      },
      {
        id: 'pay_03',
        gymId: GYM_ID,
        branchId: 'br_bengaluru',
        invoiceNumber: 'INV-2026-1003',
        userId: 'usr_member_4',
        userName: 'Arjun Mehta',
        description: 'Premium Membership + Dietitian Consultation (Razorpay UPI)',
        amountUsd: 109,
        taxUsd: 9.27,
        discountUsd: 0,
        totalUsd: 118.27,
        transactionCurrency: 'INR',
        transactionAmount: 9934.68,
        exchangeRateToUsd: 0.011905,
        gateway: 'RAZORPAY',
        status: 'VERIFIED',
        createdAt: '2026-12-03T08:45:00Z',
      },
      {
        id: 'pay_04',
        gymId: GYM_ID,
        branchId: 'br_austin',
        invoiceNumber: 'INV-2026-1004',
        userId: 'usr_member_3',
        userName: 'Liam OConnor',
        description: 'Standard Membership + 2 PT Sessions',
        amountUsd: 99,
        taxUsd: 8.42,
        discountUsd: 10,
        totalUsd: 97.42,
        transactionCurrency: 'USD',
        transactionAmount: 97.42,
        exchangeRateToUsd: 1,
        gateway: 'PAYPAL',
        status: 'VERIFIED',
        couponCode: 'WELCOME10',
        createdAt: '2026-12-04T16:20:00Z',
      },
      {
        id: 'pay_05',
        gymId: GYM_ID,
        branchId: 'br_manhattan',
        invoiceNumber: 'INV-2026-1005',
        userId: 'usr_member_5',
        userName: 'Chloe Park',
        description: 'Starter Membership Renewal — Outstanding',
        amountUsd: 29,
        taxUsd: 2.47,
        discountUsd: 0,
        totalUsd: 31.47,
        transactionCurrency: 'USD',
        transactionAmount: 31.47,
        exchangeRateToUsd: 1,
        gateway: 'STRIPE',
        status: 'PENDING',
        createdAt: '2026-12-05T07:00:00Z',
      },
    ],
    appointments: [
      {
        id: 'apt_01',
        gymId: GYM_ID,
        branchId: 'br_manhattan',
        memberId: 'usr_member_1',
        memberName: 'Jordan Rivera',
        trainerId: 'usr_trainer_1',
        trainerName: 'Marcus Cole',
        category: 'Personal Training',
        date: '2026-12-06',
        timeSlot: '09:00',
        feeUsd: 25,
        status: 'CONFIRMED',
        notes: 'Deadlift bar path & posterior chain progression',
        createdAt: '2026-12-04T12:00:00Z',
      },
      {
        id: 'apt_02',
        gymId: GYM_ID,
        branchId: 'br_manhattan',
        memberId: 'usr_member_2',
        memberName: 'Hannah Lindqvist',
        trainerId: 'usr_trainer_2',
        trainerName: 'Priya Nair',
        category: 'Yoga',
        date: '2026-12-06',
        timeSlot: '11:00',
        feeUsd: 25,
        status: 'CONFIRMED',
        notes: 'Thoracic mobility and shoulder opening flow',
        createdAt: '2026-12-04T15:10:00Z',
      },
      {
        id: 'apt_03',
        gymId: GYM_ID,
        branchId: 'br_bengaluru',
        memberId: 'usr_member_4',
        memberName: 'Arjun Mehta',
        trainerId: 'usr_trainer_4',
        trainerName: 'Dr. Ananya Rao',
        category: 'Dietitian Consultation',
        date: '2026-12-05',
        timeSlot: '16:00',
        feeUsd: 30,
        status: 'PENDING_APPROVAL',
        notes: 'High-protein vegetarian Indian cut plan review',
        createdAt: '2026-12-05T06:30:00Z',
      },
      {
        id: 'apt_04',
        gymId: GYM_ID,
        branchId: 'br_austin',
        memberId: 'usr_member_3',
        memberName: 'Liam OConnor',
        trainerId: 'usr_trainer_3',
        trainerName: 'Dante Alvarez',
        category: 'Body Assessment',
        date: '2026-12-05',
        timeSlot: '14:00',
        feeUsd: 25,
        status: 'CONFIRMED',
        notes: 'Quarterly DEXA / caliper & VO2 check-in',
        createdAt: '2026-12-03T18:00:00Z',
      },
    ],
    classes: [
      {
        id: 'cls_01',
        gymId: GYM_ID,
        branchId: 'br_manhattan',
        branchName: 'Manhattan Flagship',
        title: 'Metabolic Engine HIIT',
        category: 'HIIT',
        instructorId: 'usr_trainer_1',
        instructorName: 'Marcus Cole',
        dayOfWeek: 'Mon',
        time: '07:00',
        durationMin: 45,
        studioRoom: 'Performance Bay A',
        capacity: 16,
        enrolledUserIds: ['usr_member_1', 'usr_member_2'],
        waitlistUserIds: [],
      },
      {
        id: 'cls_02',
        gymId: GYM_ID,
        branchId: 'br_manhattan',
        branchName: 'Manhattan Flagship',
        title: 'Architectural Vinyasa & Mobility',
        category: 'Yoga',
        instructorId: 'usr_trainer_2',
        instructorName: 'Priya Nair',
        dayOfWeek: 'Tue',
        time: '08:30',
        durationMin: 60,
        studioRoom: 'Oak Sanctuary Studio',
        capacity: 14,
        enrolledUserIds: ['usr_member_2'],
        waitlistUserIds: [],
      },
      {
        id: 'cls_03',
        gymId: GYM_ID,
        branchId: 'br_austin',
        branchName: 'Austin South Congress',
        title: 'Barbell Strength Foundations',
        category: 'Strength Training',
        instructorId: 'usr_trainer_3',
        instructorName: 'Dante Alvarez',
        dayOfWeek: 'Wed',
        time: '17:30',
        durationMin: 55,
        studioRoom: 'Iron Platform Floor',
        capacity: 12,
        enrolledUserIds: ['usr_member_3'],
        waitlistUserIds: [],
      },
      {
        id: 'cls_04',
        gymId: GYM_ID,
        branchId: 'br_manhattan',
        branchName: 'Manhattan Flagship',
        title: 'Hyrox & Sled Conditioning',
        category: 'CrossFit',
        instructorId: 'usr_trainer_1',
        instructorName: 'Marcus Cole',
        dayOfWeek: 'Thu',
        time: '18:00',
        durationMin: 50,
        studioRoom: 'Performance Bay A',
        capacity: 18,
        enrolledUserIds: ['usr_member_1'],
        waitlistUserIds: [],
      },
      {
        id: 'cls_05',
        gymId: GYM_ID,
        branchId: 'br_bengaluru',
        branchName: 'Bengaluru Indiranagar',
        title: 'Rhythm Cardio Zumba',
        category: 'Zumba',
        instructorId: 'usr_trainer_2',
        instructorName: 'Priya Nair',
        dayOfWeek: 'Fri',
        time: '18:30',
        durationMin: 50,
        studioRoom: 'Studio B',
        capacity: 20,
        enrolledUserIds: ['usr_member_4'],
        waitlistUserIds: [],
      },
      {
        id: 'cls_06',
        gymId: GYM_ID,
        branchId: 'br_manhattan',
        branchName: 'Manhattan Flagship',
        title: 'Core Precision Pilates',
        category: 'Pilates',
        instructorId: 'usr_trainer_2',
        instructorName: 'Priya Nair',
        dayOfWeek: 'Sat',
        time: '10:00',
        durationMin: 55,
        studioRoom: 'Oak Sanctuary Studio',
        capacity: 12,
        enrolledUserIds: ['usr_member_1', 'usr_member_2'],
        waitlistUserIds: [],
      },
      {
        id: 'cls_07',
        gymId: GYM_ID,
        branchId: 'br_austin',
        branchName: 'Austin South Congress',
        title: 'Breathwork & Recovery Meditation',
        category: 'Meditation',
        instructorId: 'usr_trainer_4',
        instructorName: 'Dr. Ananya Rao',
        dayOfWeek: 'Sun',
        time: '09:30',
        durationMin: 45,
        studioRoom: 'Recovery Lounge',
        capacity: 15,
        enrolledUserIds: [],
        waitlistUserIds: [],
      },
    ],
    attendance: [
      {
        id: 'att_01',
        gymId: GYM_ID,
        branchId: 'br_manhattan',
        branchName: 'Manhattan Flagship',
        userId: 'usr_member_1',
        userName: 'Jordan Rivera',
        memberCode: 'FNX-MEM-1042',
        role: 'MEMBER',
        method: 'QR_SCAN',
        checkInTime: '2026-12-05T07:14:00Z',
        checkOutTime: '2026-12-05T08:32:00Z',
        membershipValid: true,
      },
      {
        id: 'att_02',
        gymId: GYM_ID,
        branchId: 'br_manhattan',
        branchName: 'Manhattan Flagship',
        userId: 'usr_member_2',
        userName: 'Hannah Lindqvist',
        memberCode: 'FNX-MEM-1043',
        role: 'MEMBER',
        method: 'QR_SCAN',
        checkInTime: '2026-12-05T09:05:00Z',
        membershipValid: true,
      },
      {
        id: 'att_03',
        gymId: GYM_ID,
        branchId: 'br_manhattan',
        branchName: 'Manhattan Flagship',
        userId: 'usr_trainer_1',
        userName: 'Marcus Cole',
        memberCode: 'FNX-TRN-011',
        role: 'TRAINER',
        method: 'RFID',
        checkInTime: '2026-12-05T06:40:00Z',
        membershipValid: true,
      },
    ],
    exercises: [
      {
        id: 'ex_01',
        name: 'Conventional Barbell Deadlift',
        category: 'Strength',
        muscleGroup: 'Posterior Chain / Glutes / Back',
        equipment: 'Olympic Barbell',
        defaultSets: 4,
        defaultReps: '5',
        restSeconds: 150,
        coachingCue: 'Brace lats tightly, wedge hips, push the floor away vertically.',
      },
      {
        id: 'ex_02',
        name: 'Incline Dumbbell Press',
        category: 'Hypertrophy',
        muscleGroup: 'Upper Chest / Anterior Delts',
        equipment: 'Dumbbells & 30° Bench',
        defaultSets: 4,
        defaultReps: '8–10',
        restSeconds: 90,
        coachingCue: 'Control 3-second eccentric, drive elbows at 45 degrees.',
      },
      {
        id: 'ex_03',
        name: 'Bulgarian Split Squat',
        category: 'Hypertrophy',
        muscleGroup: 'Quads / Glutes',
        equipment: 'Kettlebells / Bench',
        defaultSets: 3,
        defaultReps: '10 / leg',
        restSeconds: 75,
        coachingCue: 'Slight forward torso lean, track front knee over mid-foot.',
      },
      {
        id: 'ex_04',
        name: 'Weighted Pull-Up',
        category: 'Strength',
        muscleGroup: 'Lats / Upper Back / Biceps',
        equipment: 'Pull-Up Rig & Dip Belt',
        defaultSets: 4,
        defaultReps: '6–8',
        restSeconds: 120,
        coachingCue: 'Full dead hang start, pull chest toward bar without kipping.',
      },
      {
        id: 'ex_05',
        name: 'Prowler Sled Push',
        category: 'Conditioning',
        muscleGroup: 'Full Body / Metabolic',
        equipment: 'Turf Sled',
        defaultSets: 6,
        defaultReps: '25m sprint',
        restSeconds: 60,
        coachingCue: 'Maintain 45-degree drive angle and crisp triple extension.',
      },
      {
        id: 'ex_06',
        name: 'Hanging Leg Raise',
        category: 'Core',
        muscleGroup: 'Rectus Abdominis / Hip Flexors',
        equipment: 'Pull-Up Bar',
        defaultSets: 3,
        defaultReps: '12–15',
        restSeconds: 60,
        coachingCue: 'Posteriorly tilt pelvis at top; eliminate momentum swing.',
      },
    ],
    workoutPlans: [
      {
        id: 'wp_01',
        gymId: GYM_ID,
        memberId: 'usr_member_1',
        trainerId: 'usr_trainer_1',
        trainerName: 'Marcus Cole',
        title: '8-Week Strength & Athletic Recomposition',
        goal: 'Muscle Building',
        weeklyDays: [
          {
            day: 'Day 1 — Lower Strength',
            focus: 'Posterior Chain & Quad Power',
            exercises: [
              { name: 'Conventional Barbell Deadlift', sets: 4, reps: '5', weightKg: 130, restSec: 150, completed: true },
              { name: 'Bulgarian Split Squat', sets: 3, reps: '10/leg', weightKg: 24, restSec: 75, completed: true },
              { name: 'Prowler Sled Push', sets: 5, reps: '25m', weightKg: 90, restSec: 60, completed: false },
            ],
          },
          {
            day: 'Day 2 — Upper Push & Pull',
            focus: 'Hypertrophy & Pressing Stability',
            exercises: [
              { name: 'Incline Dumbbell Press', sets: 4, reps: '8–10', weightKg: 32, restSec: 90, completed: false },
              { name: 'Weighted Pull-Up', sets: 4, reps: '6–8', weightKg: 12, restSec: 120, completed: false },
              { name: 'Hanging Leg Raise', sets: 3, reps: '15', weightKg: 0, restSec: 60, completed: false },
            ],
          },
        ],
        updatedAt: '2026-12-03T10:00:00Z',
      },
    ],
    foods: [
      {
        id: 'fd_01',
        name: 'Grilled Atlantic Salmon & Quinoa Bowl',
        cuisine: 'International',
        dietType: 'Non-Vegetarian',
        serving: '1 bowl (380g)',
        calories: 560,
        proteinG: 42,
        carbsG: 44,
        fatG: 22,
      },
      {
        id: 'fd_02',
        name: 'Tandoori Paneer Tikka & Mint Chutney',
        cuisine: 'Indian',
        dietType: 'Vegetarian',
        serving: '200g grilled',
        calories: 390,
        proteinG: 28,
        carbsG: 12,
        fatG: 24,
      },
      {
        id: 'fd_03',
        name: 'Moong Dal Chilla with Greek Yogurt',
        cuisine: 'Indian',
        dietType: 'Vegetarian',
        serving: '2 chillas + 100g curd',
        calories: 340,
        proteinG: 22,
        carbsG: 42,
        fatG: 8,
      },
      {
        id: 'fd_04',
        name: 'Masala Chicken Breast & Brown Basmati',
        cuisine: 'Indian',
        dietType: 'Non-Vegetarian',
        serving: '180g chicken + 150g rice',
        calories: 495,
        proteinG: 46,
        carbsG: 48,
        fatG: 11,
      },
      {
        id: 'fd_05',
        name: 'Whey Isolate & Berry Recovery Shake',
        cuisine: 'International',
        dietType: 'Vegetarian',
        serving: '1 scoop + almond milk',
        calories: 210,
        proteinG: 30,
        carbsG: 14,
        fatG: 3,
      },
      {
        id: 'fd_06',
        name: 'Soya Chunks Bhurji & Whole Wheat Roti',
        cuisine: 'Indian',
        dietType: 'Vegan',
        serving: '60g dry soya + 2 rotis',
        calories: 440,
        proteinG: 36,
        carbsG: 54,
        fatG: 6,
      },
    ],
    nutritionLogs: [
      {
        id: 'nut_01',
        gymId: GYM_ID,
        userId: 'usr_member_1',
        date: '2026-12-05',
        mealSlot: 'Breakfast',
        foodName: 'Moong Dal Chilla with Greek Yogurt',
        calories: 340,
        proteinG: 22,
        carbsG: 42,
        fatG: 8,
        waterLiters: 1.0,
      },
      {
        id: 'nut_02',
        gymId: GYM_ID,
        userId: 'usr_member_1',
        date: '2026-12-05',
        mealSlot: 'Lunch',
        foodName: 'Grilled Atlantic Salmon & Quinoa Bowl',
        calories: 560,
        proteinG: 42,
        carbsG: 44,
        fatG: 22,
        waterLiters: 1.5,
      },
    ],
    assessments: [
      {
        id: 'asm_01',
        gymId: GYM_ID,
        userId: 'usr_member_1',
        assessedBy: 'Marcus Cole',
        date: '2026-09-15',
        weightKg: 82.4,
        heightCm: 179,
        bmi: 25.7,
        bodyFatPercent: 18.8,
        muscleMassKg: 38.2,
        chestCm: 101,
        waistCm: 86,
        hipCm: 99,
        armsCm: 36.5,
        thighsCm: 58,
        notes: 'Initial baseline DEXA & tape assessment.',
      },
      {
        id: 'asm_02',
        gymId: GYM_ID,
        userId: 'usr_member_1',
        assessedBy: 'Marcus Cole',
        date: '2026-10-20',
        weightKg: 80.6,
        heightCm: 179,
        bmi: 25.2,
        bodyFatPercent: 16.9,
        muscleMassKg: 39.1,
        chestCm: 102.5,
        waistCm: 83.5,
        hipCm: 98,
        armsCm: 37.2,
        thighsCm: 58.6,
        notes: 'Strong lean mass gain while dropping 1.9% body fat.',
      },
      {
        id: 'asm_03',
        gymId: GYM_ID,
        userId: 'usr_member_1',
        assessedBy: 'Marcus Cole',
        date: '2026-11-28',
        weightKg: 79.4,
        heightCm: 179,
        bmi: 24.8,
        bodyFatPercent: 14.8,
        muscleMassKg: 40.3,
        chestCm: 104,
        waistCm: 81,
        hipCm: 97.5,
        armsCm: 38.1,
        thighsCm: 59.2,
        notes: 'Hit target athletic composition; advancing to strength cycle.',
      },
    ],
    leads: [
      {
        id: 'ld_01',
        gymId: GYM_ID,
        branchId: 'br_manhattan',
        name: 'Devon Mercer',
        email: 'devon.mercer@example.com',
        phone: '+1 917 555 0141',
        source: 'Free Trial',
        goal: 'Strength & Fat Loss',
        stage: 'Free Trial',
        assignedTo: 'Maya Patel',
        followUpDate: '2026-12-06',
        notes: 'Loved the Hudson Yards turf bay; comparing Premium vs Annual.',
        createdAt: '2026-12-03T11:20:00Z',
      },
      {
        id: 'ld_02',
        gymId: GYM_ID,
        branchId: 'br_manhattan',
        name: 'Nadia Al-Mansoor',
        email: 'nadia.m@example.com',
        phone: '+1 646 555 0182',
        source: 'Instagram',
        goal: 'Yoga & Mobility',
        stage: 'Gym Visit Scheduled',
        assignedTo: 'Maya Patel',
        followUpDate: '2026-12-06',
        notes: 'Booked tour with Priya Nair at 10:00 AM.',
        createdAt: '2026-12-04T09:15:00Z',
      },
      {
        id: 'ld_03',
        gymId: GYM_ID,
        branchId: 'br_austin',
        name: 'Carlos Mendoza',
        email: 'carlos.m@example.com',
        phone: '+1 512 555 0197',
        source: 'WhatsApp',
        goal: 'Personal Training',
        stage: 'Contacted',
        assignedTo: 'Devon Brooks',
        followUpDate: '2026-12-07',
        createdAt: '2026-12-04T17:40:00Z',
      },
      {
        id: 'ld_04',
        gymId: GYM_ID,
        branchId: 'br_bengaluru',
        name: 'Siddharth Verma',
        email: 'sid.verma@example.com',
        phone: '+91 98801 77420',
        source: 'Website',
        goal: 'Corporate Wellness (15 seats)',
        stage: 'New Enquiry',
        assignedTo: 'Rohan Deshmukh',
        followUpDate: '2026-12-06',
        createdAt: '2026-12-05T05:10:00Z',
      },
      {
        id: 'ld_05',
        gymId: GYM_ID,
        branchId: 'br_manhattan',
        name: 'Olivia Chen',
        email: 'olivia.chen@example.com',
        phone: '+1 212 555 0139',
        source: 'Referral',
        goal: 'Marathon Conditioning',
        stage: 'Membership Purchased',
        assignedTo: 'Maya Patel',
        followUpDate: '2026-12-10',
        notes: 'Converted to Annual Executive via Jordan Rivera referral.',
        createdAt: '2026-11-29T14:00:00Z',
      },
    ],
    equipment: [
      {
        id: 'eq_01',
        gymId: GYM_ID,
        branchId: 'br_manhattan',
        name: 'Eleiko IWF Competition Power Rack #1',
        category: 'Strength',
        serialNumber: 'ELK-2025-8821',
        purchasePriceUsd: 6400,
        status: 'OPERATIONAL',
        lastServiced: '2026-11-12',
        nextServiceDue: '2027-02-12',
      },
      {
        id: 'eq_02',
        gymId: GYM_ID,
        branchId: 'br_manhattan',
        name: 'Skillrun Curved Treadmill #04',
        category: 'Cardio',
        serialNumber: 'TCH-2025-3309',
        purchasePriceUsd: 11200,
        status: 'MAINTENANCE_DUE',
        lastServiced: '2026-08-20',
        nextServiceDue: '2026-12-08',
      },
      {
        id: 'eq_03',
        gymId: GYM_ID,
        branchId: 'br_austin',
        name: 'Concept2 RowErg Model D #07',
        category: 'Functional',
        serialNumber: 'C2-2024-9941',
        purchasePriceUsd: 1150,
        status: 'OPERATIONAL',
        lastServiced: '2026-11-01',
        nextServiceDue: '2027-03-01',
      },
      {
        id: 'eq_04',
        gymId: GYM_ID,
        branchId: 'br_bengaluru',
        name: 'Infrared Sauna Recovery Cabin',
        category: 'Recovery',
        serialNumber: 'REC-2025-1102',
        purchasePriceUsd: 8900,
        status: 'IN_REPAIR',
        lastServiced: '2026-10-15',
        nextServiceDue: '2026-12-06',
      },
    ],
    inventory: [
      {
        id: 'inv_01',
        gymId: GYM_ID,
        branchId: 'br_manhattan',
        sku: 'FNX-WHEY-ISO',
        name: 'FITNEX Isolate Whey Protein (2kg)',
        category: 'Protein',
        stockQty: 34,
        reorderLevel: 12,
        unitPriceUsd: 68,
        supplier: 'Apex Nutraceuticals',
      },
      {
        id: 'inv_02',
        gymId: GYM_ID,
        branchId: 'br_manhattan',
        sku: 'FNX-CREA-500',
        name: 'Micronized Creatine Monohydrate',
        category: 'Supplements',
        stockQty: 8,
        reorderLevel: 15,
        unitPriceUsd: 29,
        supplier: 'Apex Nutraceuticals',
      },
      {
        id: 'inv_03',
        gymId: GYM_ID,
        branchId: 'br_austin',
        sku: 'FNX-SHIRT-BLK',
        name: 'FITNEX Technical Training Tee (Charcoal)',
        category: 'Merchandise',
        stockQty: 42,
        reorderLevel: 10,
        unitPriceUsd: 42,
        supplier: 'Studio Apparel Co.',
      },
      {
        id: 'inv_04',
        gymId: GYM_ID,
        branchId: 'br_bengaluru',
        sku: 'FNX-ELEC-30',
        name: 'Zero-Sugar Electrolyte Hydration Pack',
        category: 'Hydration',
        stockQty: 65,
        reorderLevel: 20,
        unitPriceUsd: 24,
        supplier: 'HydroLab India',
      },
    ],
    payroll: [
      {
        id: 'pr_01',
        gymId: GYM_ID,
        branchId: 'br_manhattan',
        staffId: 'usr_trainer_1',
        staffName: 'Marcus Cole',
        role: 'TRAINER',
        month: '2026-12',
        baseSalaryUsd: 4600,
        commissionUsd: 1120,
        incentiveUsd: 250,
        totalUsd: 5970,
        status: 'SCHEDULED',
      },
      {
        id: 'pr_02',
        gymId: GYM_ID,
        branchId: 'br_manhattan',
        staffId: 'usr_trainer_2',
        staffName: 'Priya Nair',
        role: 'TRAINER',
        month: '2026-12',
        baseSalaryUsd: 4200,
        commissionUsd: 840,
        incentiveUsd: 150,
        totalUsd: 5190,
        status: 'SCHEDULED',
      },
      {
        id: 'pr_03',
        gymId: GYM_ID,
        branchId: 'br_manhattan',
        staffId: 'usr_reception',
        staffName: 'Maya Patel',
        role: 'RECEPTIONIST',
        month: '2026-12',
        baseSalaryUsd: 3800,
        commissionUsd: 220,
        incentiveUsd: 100,
        totalUsd: 4120,
        status: 'PAID',
      },
      {
        id: 'pr_04',
        gymId: GYM_ID,
        branchId: 'br_bengaluru',
        staffId: 'usr_trainer_4',
        staffName: 'Dr. Ananya Rao',
        role: 'DIETITIAN',
        month: '2026-12',
        baseSalaryUsd: 4400,
        commissionUsd: 960,
        incentiveUsd: 200,
        totalUsd: 5560,
        status: 'PAID',
      },
    ],
    coupons: [
      { code: 'FITNEX15', discountPercent: 15, description: '15% off any monthly or annual membership', active: true },
      { code: 'WELCOME10', discountPercent: 10, description: '10% new athlete onboarding credit', active: true },
      { code: 'CORP20', discountPercent: 20, description: '20% corporate partner discount', active: true },
    ],
    auditLogs: [
      {
        id: 'aud_01',
        gymId: GYM_ID,
        actorName: 'Claire Vance',
        actorRole: 'GYM_OWNER',
        action: 'UPDATED_PLAN_PRICING',
        target: 'Premium Membership ($79/mo)',
        timestamp: '2026-12-04T09:12:00Z',
      },
      {
        id: 'aud_02',
        gymId: GYM_ID,
        actorName: 'Maya Patel',
        actorRole: 'RECEPTIONIST',
        action: 'VERIFIED_PAYMENT',
        target: 'INV-2026-1004 ($97.42 USD)',
        timestamp: '2026-12-04T16:21:00Z',
      },
    ],
    challenges: [
      {
        id: 'ch_01',
        gymId: GYM_ID,
        title: 'December 20-Session Consistency Sprint',
        metric: 'Check-Ins',
        targetLabel: '20 club visits before Dec 31',
        endsOn: '2026-12-31',
        rewardPoints: 500,
        participants: [
          { userId: 'usr_member_2', userName: 'Hannah Lindqvist', score: 14 },
          { userId: 'usr_member_1', userName: 'Jordan Rivera', score: 11 },
          { userId: 'usr_member_4', userName: 'Arjun Mehta', score: 9 },
        ],
      },
      {
        id: 'ch_02',
        gymId: GYM_ID,
        title: '50,000m Concept2 RowErg Club Relay',
        metric: 'Meters Rowed',
        targetLabel: '50,000 meters cumulative',
        endsOn: '2026-12-31',
        rewardPoints: 750,
        participants: [
          { userId: 'usr_member_1', userName: 'Jordan Rivera', score: 34200 },
          { userId: 'usr_member_3', userName: 'Liam OConnor', score: 28900 },
        ],
      },
    ],
    lockers: [
      { id: 'lk_01', gymId: GYM_ID, branchId: 'br_manhattan', number: 'M-101', zone: 'Strength Floor', assignedUserId: 'usr_member_2', assignedUserName: 'Hannah Lindqvist' },
      { id: 'lk_02', gymId: GYM_ID, branchId: 'br_manhattan', number: 'M-102', zone: 'Strength Floor' },
      { id: 'lk_03', gymId: GYM_ID, branchId: 'br_manhattan', number: 'M-103', zone: 'Recovery Suite' },
      { id: 'lk_04', gymId: GYM_ID, branchId: 'br_austin', number: 'A-204', zone: 'Main Deck' },
    ],
    guestPasses: [
      {
        id: 'gp_01',
        gymId: GYM_ID,
        issuedByUserId: 'usr_member_1',
        issuedByName: 'Jordan Rivera',
        guestName: 'Samira Kapoor',
        guestEmail: 'samira.k@example.com',
        passCode: 'FNX-GUEST-8821',
        validUntil: '2026-12-19',
        status: 'ACTIVE',
      },
    ],
    notifications: [
      {
        id: 'nt_01',
        gymId: GYM_ID,
        channel: 'WHATSAPP',
        category: 'APPOINTMENT',
        recipientRole: 'MEMBER',
        title: 'Personal Training Confirmed',
        message: 'Your 09:00 session with Marcus Cole at Manhattan Flagship is confirmed for Dec 6.',
        createdAt: '2026-12-05T08:00:00Z',
      },
      {
        id: 'nt_02',
        gymId: GYM_ID,
        channel: 'EMAIL',
        category: 'INACTIVITY',
        recipientRole: 'GYM_OWNER',
        title: 'Retention Alert: 3 Inactive Members',
        message: 'Liam OConnor, Arjun Mehta, and Chloe Park have not checked in for 15+ days.',
        createdAt: '2026-12-05T07:30:00Z',
      },
      {
        id: 'nt_03',
        gymId: GYM_ID,
        channel: 'IN_APP',
        category: 'PROMO',
        recipientRole: 'ALL',
        title: 'Winter Annual Savings Active',
        message: 'Use promo code FITNEX15 at checkout for 15% off USD monthly or annual upgrades.',
        createdAt: '2026-12-04T12:00:00Z',
      },
    ],
  };
}

let cachedDb: FitnexDatabase | null = null;
let mongoHydrated = false;
let pendingMongoSync: Promise<void> | null = null;
const bookingLocks = new Set<string>();

function mergeWithSeed(parsed: Partial<FitnexDatabase>): FitnexDatabase {
  const seed = createInitialSeed();
  const seededIds = new Set(seed.users.map((u) => u.id));
  const needsPasswordSync = (parsed.seedPasswordVersion ?? 0) < SEED_PASSWORD_VERSION;
  const freshSeedHash = needsPasswordSync ? hashPassword(getDefaultPortalPassword()) : '';

  const mergedUsers = (parsed.users ?? seed.users).map((u) =>
    needsPasswordSync && seededIds.has(u.id) ? { ...u, passwordHash: freshSeedHash } : u
  );

  return {
    ...seed,
    ...parsed,
    seedPasswordVersion: SEED_PASSWORD_VERSION,
    users: mergedUsers,
    challenges: parsed.challenges ?? seed.challenges,
    lockers: parsed.lockers ?? seed.lockers,
    guestPasses: parsed.guestPasses ?? seed.guestPasses,
    notifications: parsed.notifications ?? seed.notifications,
  };
}

export async function hydrateDbFromMongo(): Promise<void> {
  if (mongoHydrated) return;
  const connected = await connectMongoIfConfigured();
  if (!connected) return;

  try {
    const doc = await TenantStateModel.findOne({ gymId: GYM_ID }).lean<{ payload?: Partial<FitnexDatabase> } | null>();
    if (doc?.payload) {
      const needsSync = (doc.payload.seedPasswordVersion ?? 0) < SEED_PASSWORD_VERSION;
      cachedDb = mergeWithSeed(doc.payload);
      if (needsSync) {
        persistDb();
      }
    } else {
      const initial = getDb();
      await TenantStateModel.findOneAndUpdate(
        { gymId: GYM_ID },
        { gymId: GYM_ID, payload: initial, updatedAtIso: new Date().toISOString() },
        { upsert: true, new: true }
      );
    }
    mongoHydrated = true;
  } catch {
    // Non-fatal: continue operating on local/tmp persistent store until Atlas is reachable
  }
}

export async function flushMongoSync(): Promise<void> {
  if (pendingMongoSync) {
    await pendingMongoSync.catch(() => undefined);
  }
}

export function getDb(): FitnexDatabase {
  if (cachedDb) return cachedDb;
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<FitnexDatabase>;
      const needsSync = (parsed.seedPasswordVersion ?? 0) < SEED_PASSWORD_VERSION;
      cachedDb = mergeWithSeed(parsed);
      if (needsSync) {
        persistDb();
      }
      return cachedDb;
    }
  } catch (err) {
    console.info('FITNEX PRO: Rebuilding local document store:', (err as Error).message);
  }
  cachedDb = createInitialSeed();
  persistDb();
  return cachedDb;
}

export function persistDb(): void {
  if (!cachedDb) return;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpFile = `${DATA_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(cachedDb, null, 2), 'utf8');
    fs.renameSync(tmpFile, DATA_FILE);
  } catch {
    // Expected on read-only serverless filesystems when /tmp is unavailable
  }

  if (process.env.MONGODB_URI) {
    const snapshot = cachedDb;
    pendingMongoSync = connectMongoIfConfigured()
      .then(async (connected) => {
        if (!connected) return;
        await TenantStateModel.findOneAndUpdate(
          { gymId: GYM_ID },
          { gymId: GYM_ID, payload: snapshot, updatedAtIso: new Date().toISOString() },
          { upsert: true }
        );
      })
      .catch(() => {
        // Non-fatal: local persistent store remains authoritative until Atlas is reachable
      });
  }
}

export function sanitizeUser(user: StoredUser): UserProfile {
  const { passwordHash: _omit, ...profile } = user;
  return profile;
}

export function appendAudit(actorName: string, actorRole: UserProfile['role'], action: string, target: string): void {
  const db = getDb();
  db.auditLogs.unshift({
    id: `aud_${crypto.randomBytes(4).toString('hex')}`,
    gymId: db.brand.id,
    actorName,
    actorRole,
    action,
    target,
    timestamp: new Date().toISOString(),
  });
  if (db.auditLogs.length > 100) {
    db.auditLogs = db.auditLogs.slice(0, 100);
  }
  persistDb();
}

export function acquireBookingLock(key: string): boolean {
  if (bookingLocks.has(key)) return false;
  bookingLocks.add(key);
  return true;
}

export function releaseBookingLock(key: string): void {
  bookingLocks.delete(key);
}

export function computeAnalytics(branchId?: string): DashboardAnalytics {
  const db = getDb();
  const filterBranch = branchId && branchId !== 'ALL' ? branchId : null;

  const members = db.users.filter(
    (u) => u.role === 'MEMBER' && (!filterBranch || u.branchId === filterBranch)
  );
  const memberships = db.memberships.filter((m) => !filterBranch || m.branchId === filterBranch);
  const payments = db.payments.filter((p) => !filterBranch || p.branchId === filterBranch);
  const appointments = db.appointments.filter((a) => !filterBranch || a.branchId === filterBranch);
  const attendance = db.attendance.filter((a) => !filterBranch || a.branchId === filterBranch);
  const leads = db.leads.filter((l) => !filterBranch || l.branchId === filterBranch);
  const branches = db.branches.filter((b) => !filterBranch || b.id === filterBranch);

  const verifiedRevenue = payments
    .filter((p) => p.status === 'VERIFIED')
    .reduce((sum, p) => sum + p.totalUsd, 0);
  const baseBranchMonthly = branches.reduce((sum, b) => sum + b.monthlyRevenueUsd, 0);
  const monthlyRevenueUsd = Number((baseBranchMonthly + verifiedRevenue).toFixed(2));

  const pendingPaymentsUsd = Number(
    payments
      .filter((p) => p.status === 'PENDING')
      .reduce((sum, p) => sum + p.totalUsd, 0)
      .toFixed(2)
  );

  const activeMemberships = memberships.filter((m) => m.status === 'ACTIVE').length;
  const expiredMemberships = memberships.filter((m) => m.status === 'EXPIRED').length;
  const renewalRatePercent = memberships.length
    ? Math.round((memberships.filter((m) => m.autoRenew || m.status === 'ACTIVE').length / memberships.length) * 100)
    : 0;

  const convertedLeads = leads.filter((l) => l.stage === 'Membership Purchased').length;
  const leadConversionPercent = leads.length ? Math.round((convertedLeads / leads.length) * 100) : 0;

  const today = new Date('2026-12-05T00:00:00Z');
  const inactiveMembers = members
    .map((m) => {
      const last = m.lastVisitDate ? new Date(`${m.lastVisitDate}T00:00:00Z`) : new Date('2026-11-01T00:00:00Z');
      const daysInactive = Math.max(0, Math.floor((today.getTime() - last.getTime()) / (1000 * 60 * 60 * 24)));
      return {
        id: m.id,
        name: m.name,
        email: m.email,
        lastVisitDate: m.lastVisitDate || 'Never',
        daysInactive,
      };
    })
    .filter((m) => m.daysInactive >= 15);

  const trainers = db.users.filter(
    (u) => (u.role === 'TRAINER' || u.role === 'DIETITIAN') && (!filterBranch || u.branchId === filterBranch)
  );

  const topTrainers = trainers
    .map((t) => {
      const tApts = appointments.filter((a) => a.trainerId === t.id && a.status !== 'CANCELLED');
      return {
        name: t.name,
        bookings: tApts.length + 12,
        rating: t.rating || 4.9,
        revenueUsd: tApts.reduce((s, a) => s + a.feeUsd, 0) + 12 * (t.hourlyRateUsd || 25),
      };
    })
    .sort((a, b) => b.bookings - a.bookings);

  const planTotals = new Map<string, number>();
  for (const m of memberships) {
    planTotals.set(m.planName, (planTotals.get(m.planName) || 0) + m.pricePaidUsd * 14);
  }
  for (const p of payments.filter((x) => x.status === 'VERIFIED')) {
    const matched = db.plans.find((pl) => p.description.includes(pl.name));
    if (matched) {
      planTotals.set(matched.name, (planTotals.get(matched.name) || 0) + p.totalUsd);
    }
  }
  const revenueByPlan = Array.from(planTotals.entries())
    .map(([plan, revenueUsd]) => ({ plan, revenueUsd: Number(revenueUsd.toFixed(0)) }))
    .sort((a, b) => b.revenueUsd - a.revenueUsd);

  const scale = filterBranch ? 0.38 : 1;

  return {
    totalMembers: branches.reduce((s, b) => s + b.activeMembers, 0) + members.length,
    activeMemberships: branches.reduce((s, b) => s + b.activeMembers, 0) + activeMemberships,
    expiredMemberships: expiredMemberships + Math.round(14 * scale),
    newRegistrationsThisMonth: Math.round(42 * scale) + members.length,
    dailyAttendance: Math.round(186 * scale) + attendance.length,
    appointmentsToday: appointments.length,
    monthlyRevenueUsd,
    pendingPaymentsUsd,
    renewalRatePercent,
    leadConversionPercent,
    liveOccupancyTotal: branches.reduce((s, b) => s + b.currentOccupancy, 0),
    monthlyRevenueSeries: [
      { month: 'Jul', revenueUsd: Math.round(41200 * scale), members: Math.round(615 * scale) },
      { month: 'Aug', revenueUsd: Math.round(44800 * scale), members: Math.round(648 * scale) },
      { month: 'Sep', revenueUsd: Math.round(47950 * scale), members: Math.round(672 * scale) },
      { month: 'Oct', revenueUsd: Math.round(50120 * scale), members: Math.round(698 * scale) },
      { month: 'Nov', revenueUsd: Math.round(52400 * scale), members: Math.round(714 * scale) },
      { month: 'Dec', revenueUsd: Math.round(monthlyRevenueUsd), members: branches.reduce((s, b) => s + b.activeMembers, 0) },
    ],
    peakHoursSeries: [
      { hour: '06:00', visits: Math.round(48 * scale) },
      { hour: '08:00', visits: Math.round(74 * scale) },
      { hour: '11:00', visits: Math.round(32 * scale) },
      { hour: '14:00', visits: Math.round(29 * scale) },
      { hour: '17:00', visits: Math.round(86 * scale) },
      { hour: '19:00', visits: Math.round(94 * scale) },
      { hour: '21:00', visits: Math.round(38 * scale) },
    ],
    revenueByPlan,
    topTrainers,
    inactiveMembers,
  };
}
