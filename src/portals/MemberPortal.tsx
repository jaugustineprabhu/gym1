import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Bell,
  Bot,
  Calendar,
  Copy,
  CreditCard,
  Dumbbell,
  KeyRound,
  Play,
  Printer,
  QrCode,
  RotateCcw,
  Send,
  Ticket,
  Trophy,
  Utensils,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { WorkspaceShell } from '../admin/WorkspaceShell';
import { apiRequest, formatUsd } from '../lib/api';
import { downloadMemberSummaryPdf } from '../lib/pdfExport';
import type {
  Appointment,
  AttendanceRecord,
  BodyAssessment,
  Branch,
  ExerciseItem,
  FitnessChallenge,
  FitnessClass,
  FoodItem,
  GuestPass,
  LockerUnit,
  Membership,
  MembershipPlan,
  NotificationItem,
  NutritionLog,
  PaymentRecord,
  UserProfile,
  WorkoutPlan,
} from '../shared/types';

interface MemberDashboardResponse {
  user: UserProfile;
  memberships: Membership[];
  payments: PaymentRecord[];
  appointments: Appointment[];
  attendance: AttendanceRecord[];
  classes: FitnessClass[];
  exercises: ExerciseItem[];
  workoutPlans: WorkoutPlan[];
  foods: FoodItem[];
  nutritionLogs: NutritionLog[];
  assessments: BodyAssessment[];
  plans: MembershipPlan[];
  trainers: UserProfile[];
  branches: Branch[];
  challenges: FitnessChallenge[];
  lockers: LockerUnit[];
  guestPasses: GuestPass[];
  notifications: NotificationItem[];
}

interface MemberPortalProps {
  brandName: string;
  accentColor: string;
  user: UserProfile;
  onBackToWebsite: () => void;
  onSignOut: () => void;
  onSelectPlan: (plan: MembershipPlan) => void;
  onSwitchDemoRole: (role: 'SUPER_ADMIN' | 'GYM_OWNER' | 'RECEPTIONIST' | 'TRAINER' | 'MEMBER') => Promise<void>;
}

export function MemberPortal({
  brandName,
  accentColor,
  user,
  onBackToWebsite,
  onSignOut,
  onSelectPlan,
  onSwitchDemoRole,
}: MemberPortalProps) {
  const [activeTab, setActiveTab] = useState('passport');
  const [data, setData] = useState<MemberDashboardResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Appointment booking state
  const [trainerId, setTrainerId] = useState('usr_trainer_1');
  const [aptCategory, setAptCategory] = useState<Appointment['category']>('Personal Training');
  const [aptDate, setAptDate] = useState('2026-12-07');
  const [aptSlot, setAptSlot] = useState('09:00');
  const [aptNotes, setAptNotes] = useState('');
  const [slots, setSlots] = useState<{ timeSlot: string; available: boolean }[]>([]);

  // Workout rest timer state
  const [restRemaining, setRestRemaining] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);

  // Nutrition quick add
  const [mealSlot, setMealSlot] = useState<NutritionLog['mealSlot']>('Dinner');
  const [selectedFoodId, setSelectedFoodId] = useState('fd_02');
  const [waterAdd, setWaterAdd] = useState('0.5');

  // AI Fitness Coach state
  const [aiMode, setAiMode] = useState<'COACH_CHAT' | 'WORKOUT_PLAN' | 'DIET_PLAN' | 'TRAINER_MATCH'>('WORKOUT_PLAN');
  const [aiGoal, setAiGoal] = useState('Lean Muscle & Fat Loss');
  const [aiDietPref, setAiDietPref] = useState('High-Protein Indian Vegetarian');
  const [aiPrompt, setAiPrompt] = useState('Build a 4-day strength & conditioning plan for 60 minutes per day.');
  const [aiOutput, setAiOutput] = useState<{ answer: string; disclaimer: string } | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  // Guest pass state
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');

  const loadDashboard = useCallback(async () => {
    const res = await apiRequest<MemberDashboardResponse>('/api/member/dashboard');
    setData(res);
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    if (!timerRunning || restRemaining <= 0) {
      if (restRemaining <= 0 && timerRunning) setTimerRunning(false);
      return;
    }
    const id = setInterval(() => setRestRemaining((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [timerRunning, restRemaining]);

  const loadAvailability = useCallback(async () => {
    try {
      const res = await apiRequest<{ slots: { timeSlot: string; available: boolean }[] }>(
        `/api/appointments/availability?trainerId=${encodeURIComponent(trainerId)}&date=${encodeURIComponent(aptDate)}`
      );
      setSlots(res.slots);
      const firstOpen = res.slots.find((s) => s.available);
      if (firstOpen) setAptSlot(firstOpen.timeSlot);
    } catch {
      // ignore initial load error
    }
  }, [trainerId, aptDate]);

  useEffect(() => {
    if (activeTab === 'bookings') {
      void loadAvailability();
    }
  }, [activeTab, loadAvailability]);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }

  async function handleQuickCheckIn() {
    try {
      await apiRequest('/api/attendance/checkin', {
        method: 'POST',
        body: JSON.stringify({ method: 'QR_SCAN' }),
      });
      notify('QR Check-In recorded! Attendance streak incremented.');
      await loadDashboard();
    } catch (err) {
      notify((err as Error).message);
    }
  }

  async function handleToggleFreeze(mem: Membership) {
    const nextStatus = mem.status === 'FROZEN' ? 'ACTIVE' : 'FROZEN';
    await apiRequest(`/api/memberships/${mem.id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: nextStatus }),
    });
    notify(`Membership ${nextStatus === 'FROZEN' ? 'paused (frozen)' : 'resumed'}.`);
    await loadDashboard();
  }

  async function handleBookAppointment(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await apiRequest<{ appointment: Appointment }>('/api/appointments', {
        method: 'POST',
        body: JSON.stringify({
          trainerId,
          category: aptCategory,
          date: aptDate,
          timeSlot: aptSlot,
          notes: aptNotes,
        }),
      });
      notify(
        `Confirmed ${res.appointment.category} with ${res.appointment.trainerName} on ${res.appointment.date} at ${res.appointment.timeSlot}.`
      );
      setAptNotes('');
      await loadDashboard();
      await loadAvailability();
    } catch (err) {
      notify((err as Error).message);
    }
  }

  async function handleCancelAppointment(id: string) {
    await apiRequest(`/api/appointments/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'CANCELLED' }),
    });
    notify('Appointment cancelled; trainer slot released.');
    await loadDashboard();
    await loadAvailability();
  }

  async function handleLogMeal(e: React.FormEvent) {
    e.preventDefault();
    if (!data) return;
    const food = data.foods.find((f) => f.id === selectedFoodId);
    if (!food) return;
    await apiRequest('/api/nutrition/logs', {
      method: 'POST',
      body: JSON.stringify({
        mealSlot,
        foodName: food.name,
        calories: food.calories,
        proteinG: food.proteinG,
        carbsG: food.carbsG,
        fatG: food.fatG,
        waterLiters: Number(waterAdd) || 0,
      }),
    });
    notify(`Logged ${food.name} (${food.calories} kcal, ${food.proteinG}g protein).`);
    await loadDashboard();
  }

  async function handleAskAiCoach(e: React.FormEvent) {
    e.preventDefault();
    setAiLoading(true);
    setAiOutput(null);
    try {
      const res = await apiRequest<{ answer: string; disclaimer: string }>('/api/ai/fitness', {
        method: 'POST',
        body: JSON.stringify({
          mode: aiMode,
          prompt: aiPrompt,
          goal: aiGoal,
          dietPreference: aiDietPref,
        }),
      });
      setAiOutput(res);
    } catch (err) {
      setAiOutput({
        answer: (err as Error).message,
        disclaimer: 'Verify GEMINI_API_KEY in Settings > Secrets.',
      });
    } finally {
      setAiLoading(false);
    }
  }

  async function handleJoinChallenge(challenge: FitnessChallenge) {
    const increment = challenge.metric.toLowerCase().includes('meter') ? 2500 : 1;
    try {
      await apiRequest(`/api/challenges/${challenge.id}/join`, {
        method: 'POST',
        body: JSON.stringify({ increment }),
      });
      notify(`Logged +${increment.toLocaleString()} ${challenge.metric} in ${challenge.title}.`);
      await loadDashboard();
    } catch (err) {
      notify((err as Error).message);
    }
  }

  async function handleReserveLocker(locker: LockerUnit) {
    try {
      const res = await apiRequest<{ locker: LockerUnit }>(`/api/lockers/${locker.id}/reserve`, {
        method: 'POST',
      });
      notify(
        res.locker.assignedUserId === user.id
          ? `Locker ${locker.number} (${locker.zone}) reserved for your session.`
          : `Locker ${locker.number} released.`
      );
      await loadDashboard();
    } catch (err) {
      notify((err as Error).message);
    }
  }

  async function handleCreateGuestPass(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await apiRequest<{ guestPass: GuestPass }>('/api/guest-passes', {
        method: 'POST',
        body: JSON.stringify({ guestName, guestEmail }),
      });
      setGuestName('');
      setGuestEmail('');
      notify(`Issued digital guest pass ${res.guestPass.passCode} for ${res.guestPass.guestName}.`);
      await loadDashboard();
    } catch (err) {
      notify((err as Error).message);
    }
  }

  const navItems = [
    { id: 'passport', label: 'Digital Pass & Plan', icon: <QrCode className="w-4 h-4" /> },
    { id: 'bookings', label: 'PT & Consultations', icon: <Calendar className="w-4 h-4" /> },
    { id: 'workouts', label: 'Workouts & Rest Timer', icon: <Dumbbell className="w-4 h-4" /> },
    { id: 'nutrition', label: 'Diet & Macro Log', icon: <Utensils className="w-4 h-4" /> },
    { id: 'progress', label: 'Body Measurements', icon: <Activity className="w-4 h-4" /> },
    { id: 'community', label: 'Community & Perks', icon: <Trophy className="w-4 h-4" /> },
    { id: 'ai-coach', label: 'AI Fitness Coach', icon: <Bot className="w-4 h-4" /> },
  ];

  const activeMembership = data?.memberships.find((m) => m.status === 'ACTIVE' || m.status === 'FROZEN') || data?.memberships[0];
  const totals = (data?.nutritionLogs || []).reduce(
    (acc, n) => ({
      calories: acc.calories + n.calories,
      protein: acc.protein + n.proteinG,
      carbs: acc.carbs + n.carbsG,
      fat: acc.fat + n.fatG,
      water: acc.water + (n.waterLiters || 0),
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0, water: 0 }
  );

  return (
    <WorkspaceShell
      brandName={brandName}
      accentColor={accentColor}
      portalLabel="Member Performance Portal"
      user={data?.user || user}
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onBackToWebsite={onBackToWebsite}
      onSignOut={onSignOut}
      onSwitchDemoRole={onSwitchDemoRole}
    >
      {toast && (
        <div className="mb-5 px-4 py-2.5 text-xs font-medium bg-[#111315] text-[#C6FF45] rounded-lg">{toast}</div>
      )}

      {!data ? (
        <div className="h-44 bg-white border border-neutral-200 rounded-xl animate-pulse" />
      ) : (
        <>
          {/* TAB 1: DIGITAL PASSPORT & MEMBERSHIP */}
          {activeTab === 'passport' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Digital Membership Card */}
              <div className="lg:col-span-5 bg-[#111315] text-[#F5F5F0] rounded-xl p-6 flex flex-col justify-between border border-white/10">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-display text-xl font-bold uppercase tracking-tight">{brandName}</span>
                    <span className="font-mono text-xs text-[#C6FF45]">
                      {activeMembership?.status || 'NO ACTIVE PLAN'}
                    </span>
                  </div>

                  <div className="mt-6 flex items-center gap-5">
                    {/* Crisp SVG QR pattern */}
                    <div className="bg-white p-2.5 rounded-lg shrink-0">
                      <svg viewBox="0 0 64 64" className="w-20 h-20 text-[#111315]" fill="currentColor" aria-label="Member QR Code">
                        <rect x="4" y="4" width="18" height="18" rx="2" />
                        <rect x="8" y="8" width="10" height="10" fill="white" />
                        <rect x="11" y="11" width="4" height="4" />
                        <rect x="42" y="4" width="18" height="18" rx="2" />
                        <rect x="46" y="8" width="10" height="10" fill="white" />
                        <rect x="49" y="11" width="4" height="4" />
                        <rect x="4" y="42" width="18" height="18" rx="2" />
                        <rect x="8" y="46" width="10" height="10" fill="white" />
                        <rect x="11" y="49" width="4" height="4" />
                        <rect x="28" y="8" width="6" height="6" />
                        <rect x="28" y="20" width="8" height="8" />
                        <rect x="40" y="28" width="10" height="6" />
                        <rect x="28" y="36" width="6" height="12" />
                        <rect x="42" y="40" width="8" height="8" />
                        <rect x="52" y="50" width="8" height="8" />
                        <rect x="30" y="52" width="8" height="8" />
                      </svg>
                    </div>
                    <div>
                      <p className="text-xs text-neutral-400">Digital Fitness Passport</p>
                      <p className="text-xl font-semibold text-white mt-0.5">{data.user.name}</p>
                      <p className="font-mono text-xs text-neutral-300 mt-1">{data.user.memberCode}</p>
                      <p className="text-xs text-neutral-400 mt-1">
                        Streak: <span className="font-mono text-white">{data.user.streakDays} days</span> · Loyalty:{' '}
                        <span className="font-mono text-[#C6FF45]">{data.user.loyaltyPoints} pts</span>
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-5 border-t border-white/10 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={handleQuickCheckIn}
                    style={{ backgroundColor: accentColor }}
                    className="flex-1 py-2.5 px-4 text-xs font-semibold text-[#111315] rounded-lg hover:brightness-95 whitespace-nowrap"
                  >
                    Instant QR Check-In
                  </button>
                  {activeMembership && (
                    <button
                      type="button"
                      onClick={() => handleToggleFreeze(activeMembership)}
                      className="py-2.5 px-4 text-xs font-medium bg-[#202428] hover:bg-[#2a3036] text-white rounded-lg whitespace-nowrap"
                    >
                      {activeMembership.status === 'FROZEN' ? 'Resume Plan' : 'Freeze Membership'}
                    </button>
                  )}
                </div>
              </div>

              {/* Subscription & Referral */}
              <div className="lg:col-span-7 space-y-6">
                <div className="bg-white border border-neutral-200 rounded-xl p-6">
                  <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-neutral-200">
                    <div>
                      <p className="text-xs text-neutral-500">Current Subscription</p>
                      <h3 className="text-2xl font-display font-bold uppercase tracking-tight">
                        {activeMembership?.planName || 'No Active Membership'}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => data.plans[2] && onSelectPlan(data.plans[2])}
                      className="px-4 py-2 text-xs font-semibold bg-[#111315] text-white rounded-lg inline-flex items-center gap-1.5"
                    >
                      <CreditCard className="w-3.5 h-3.5" />
                      <span>Upgrade / Renew (USD)</span>
                    </button>
                  </div>

                  {activeMembership && (
                    <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
                      <div>
                        <p className="text-xs text-neutral-500">Status</p>
                        <p className="font-semibold mt-0.5">{activeMembership.status}</p>
                      </div>
                      <div>
                        <p className="text-xs text-neutral-500">Valid Until</p>
                        <p className="font-mono text-xs mt-1 tabular-nums">{activeMembership.endDate}</p>
                      </div>
                      <div>
                        <p className="text-xs text-neutral-500">Rate Paid</p>
                        <p className="font-mono font-semibold mt-0.5 tabular-nums">
                          {formatUsd(activeMembership.pricePaidUsd)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-neutral-500">Referral Code</p>
                        <button
                          type="button"
                          onClick={() => {
                            void navigator.clipboard?.writeText(data.user.referralCode);
                            notify(`Copied referral code ${data.user.referralCode} (+200 loyalty pts per friend).`);
                          }}
                          className="font-mono text-xs font-semibold inline-flex items-center gap-1 mt-1 hover:underline"
                        >
                          <span>{data.user.referralCode}</span>
                          <Copy className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Recent Invoices */}
                <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-neutral-200">
                    <h4 className="text-base font-display font-bold uppercase tracking-tight">
                      Payment History &amp; USD Invoices
                    </h4>
                  </div>
                  <div className="divide-y divide-neutral-200 text-sm">
                    {data.payments.map((p) => (
                      <div key={p.id} className="px-5 py-3 flex items-center justify-between gap-4">
                        <div>
                          <p className="font-medium">{p.description}</p>
                          <p className="text-xs font-mono text-neutral-500">
                            {p.invoiceNumber} · {p.gateway} · {p.createdAt.slice(0, 10)}
                          </p>
                        </div>
                        <span className="font-mono font-semibold tabular-nums">{formatUsd(p.totalUsd)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: PERSONAL TRAINING & CONSULTATION BOOKING */}
          {activeTab === 'bookings' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form
                onSubmit={handleBookAppointment}
                className="lg:col-span-6 bg-white border border-neutral-200 rounded-xl p-6 space-y-4"
              >
                <h3 className="text-2xl font-display font-bold uppercase tracking-tight">
                  Book 1-on-1 Session (Live Slot Lock)
                </h3>
                <p className="text-xs text-neutral-500">
                  Real-time trainer calendar prevents double booking. Personal Training $25 · Dietitian $30.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 mb-1">Coach / Specialist</label>
                    <select
                      value={trainerId}
                      onChange={(e) => setTrainerId(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                    >
                      {data.trainers.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name} ({formatUsd(t.hourlyRateUsd || 25)})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 mb-1">Session Category</label>
                    <select
                      value={aptCategory}
                      onChange={(e) => setAptCategory(e.target.value as Appointment['category'])}
                      className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                    >
                      <option>Personal Training</option>
                      <option>Fitness Consultation</option>
                      <option>Dietitian Consultation</option>
                      <option>Body Assessment</option>
                      <option>Yoga</option>
                      <option>CrossFit</option>
                      <option>Physiotherapy</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">Date</label>
                  <input
                    type="date"
                    required
                    value={aptDate}
                    onChange={(e) => setAptDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-neutral-300 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1.5">Available Time Slots</label>
                  <div className="grid grid-cols-5 gap-2">
                    {slots.map((s) => (
                      <button
                        key={s.timeSlot}
                        type="button"
                        disabled={!s.available}
                        onClick={() => setAptSlot(s.timeSlot)}
                        className={`py-2 text-xs font-mono rounded-lg border transition-colors ${
                          !s.available
                            ? 'bg-neutral-100 text-neutral-400 border-neutral-200 line-through cursor-not-allowed'
                            : aptSlot === s.timeSlot
                              ? 'bg-[#111315] text-white border-[#111315]'
                              : 'bg-white text-[#111315] border-neutral-300 hover:border-[#111315]'
                        }`}
                      >
                        {s.timeSlot}
                      </button>
                    ))}
                  </div>
                </div>

                <input
                  type="text"
                  value={aptNotes}
                  onChange={(e) => setAptNotes(e.target.value)}
                  placeholder="Optional focus notes (e.g. squat mobility, cutting macros)"
                  className="w-full px-3.5 py-2 text-sm border border-neutral-300 rounded-lg"
                />

                <button
                  type="submit"
                  style={{ backgroundColor: accentColor }}
                  className="w-full py-2.5 text-sm font-semibold text-[#111315] rounded-lg"
                >
                  Confirm Appointment
                </button>
              </form>

              <div className="lg:col-span-6 bg-white border border-neutral-200 rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-neutral-200">
                  <h3 className="text-lg font-display font-bold uppercase tracking-tight">My Bookings</h3>
                </div>
                <div className="divide-y divide-neutral-200">
                  {data.appointments.map((apt) => (
                    <div key={apt.id} className="p-4 flex items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-semibold">
                          {apt.category} · {apt.trainerName}
                        </p>
                        <p className="text-xs font-mono text-neutral-500">
                          {apt.date} at {apt.timeSlot} · {formatUsd(apt.feeUsd)} · {apt.status}
                        </p>
                      </div>
                      {apt.status !== 'CANCELLED' && apt.status !== 'COMPLETED' && (
                        <button
                          type="button"
                          onClick={() => handleCancelAppointment(apt.id)}
                          className="text-xs font-medium text-red-700 hover:underline"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  ))}
                  {data.appointments.length === 0 && (
                    <p className="p-6 text-xs text-neutral-500">No appointments booked yet.</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: WORKOUTS & INTERACTIVE REST TIMER */}
          {activeTab === 'workouts' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-8 space-y-6">
                {data.workoutPlans.map((plan) => (
                  <div key={plan.id} className="bg-white border border-neutral-200 rounded-xl p-6">
                    <p className="text-xs text-neutral-500">
                      Assigned by {plan.trainerName} · {plan.goal}
                    </p>
                    <h3 className="text-2xl font-display font-bold uppercase tracking-tight mt-0.5">{plan.title}</h3>
                    <div className="mt-5 space-y-5">
                      {plan.weeklyDays.map((day) => (
                        <div key={day.day} className="border-t border-neutral-200 pt-4">
                          <p className="text-sm font-semibold text-[#111315]">
                            {day.day} <span className="font-normal text-neutral-500">· {day.focus}</span>
                          </p>
                          <div className="mt-3 divide-y divide-neutral-100 text-sm">
                            {day.exercises.map((ex) => (
                              <div key={ex.name} className="py-2.5 flex items-center justify-between gap-4">
                                <div>
                                  <p className="font-medium">{ex.name}</p>
                                  <p className="text-xs font-mono text-neutral-500">
                                    {ex.sets} sets × {ex.reps} · {ex.weightKg > 0 ? `${ex.weightKg} kg` : 'Bodyweight'} ·{' '}
                                    {ex.restSec}s rest
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRestRemaining(ex.restSec);
                                    setTimerRunning(true);
                                  }}
                                  className="px-3 py-1 text-xs font-medium border border-neutral-300 rounded-md hover:bg-neutral-100 whitespace-nowrap"
                                >
                                  Start {ex.restSec}s Rest
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {/* Interactive Rest Timer + Exercise Library */}
              <div className="lg:col-span-4 space-y-6">
                <div className="bg-[#111315] text-white rounded-xl p-6">
                  <p className="text-xs text-neutral-400">Live Set Recovery</p>
                  <h4 className="text-xl font-display font-bold uppercase mt-0.5">Workout Rest Timer</h4>
                  <p className="font-mono text-5xl font-semibold text-[#C6FF45] tabular-nums my-5">
                    {String(Math.floor(restRemaining / 60)).padStart(2, '0')}:
                    {String(restRemaining % 60).padStart(2, '0')}
                  </p>
                  <div className="grid grid-cols-4 gap-2 mb-4">
                    {[60, 90, 120, 150].map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => {
                          setRestRemaining(sec);
                          setTimerRunning(true);
                        }}
                        className="py-1.5 text-xs font-mono bg-[#202428] hover:bg-[#2a3036] rounded-md"
                      >
                        {sec}s
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setTimerRunning((r) => !r)}
                      style={{ backgroundColor: accentColor }}
                      className="flex-1 py-2 text-xs font-semibold text-[#111315] rounded-lg inline-flex items-center justify-center gap-1.5"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>{timerRunning ? 'Pause' : 'Start'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTimerRunning(false);
                        setRestRemaining(0);
                      }}
                      className="px-3 py-2 text-xs bg-[#202428] rounded-lg"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="bg-white border border-neutral-200 rounded-xl p-5">
                  <h4 className="text-base font-display font-bold uppercase tracking-tight mb-3">
                    Exercise Form Library
                  </h4>
                  <div className="divide-y divide-neutral-200 text-xs">
                    {data.exercises.map((ex) => (
                      <div key={ex.id} className="py-2.5">
                        <p className="font-semibold text-[#111315]">{ex.name}</p>
                        <p className="text-neutral-500 mt-0.5">{ex.coachingCue}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: DIET & INDIAN/GLOBAL MACRO TRACKER */}
          {activeTab === 'nutrition' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                {[
                  { label: 'Calories', value: `${totals.calories} / 2,350 kcal` },
                  { label: 'Protein', value: `${totals.protein}g / 165g` },
                  { label: 'Carbs', value: `${totals.carbs}g / 240g` },
                  { label: 'Fats', value: `${totals.fat}g / 70g` },
                  { label: 'Hydration', value: `${totals.water.toFixed(1)}L / 3.5L` },
                ].map((m) => (
                  <div key={m.label} className="bg-white border border-neutral-200 rounded-xl p-4">
                    <p className="text-xs text-neutral-500">{m.label}</p>
                    <p className="font-mono text-lg font-semibold tabular-nums mt-1">{m.value}</p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <form
                  onSubmit={handleLogMeal}
                  className="lg:col-span-5 bg-white border border-neutral-200 rounded-xl p-6 space-y-4"
                >
                  <h3 className="text-xl font-display font-bold uppercase tracking-tight">
                    Log Meal (Indian &amp; Global Food DB)
                  </h3>
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 mb-1">Meal Slot</label>
                    <select
                      value={mealSlot}
                      onChange={(e) => setMealSlot(e.target.value as NutritionLog['mealSlot'])}
                      className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                    >
                      <option>Breakfast</option>
                      <option>Lunch</option>
                      <option>Pre-Workout</option>
                      <option>Dinner</option>
                      <option>Snack</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 mb-1">Select Food Item</label>
                    <select
                      value={selectedFoodId}
                      onChange={(e) => setSelectedFoodId(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                    >
                      {data.foods.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.name} ({f.cuisine} · {f.dietType} · {f.proteinG}g P / {f.calories} kcal)
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 mb-1">Water Intake Added (Liters)</label>
                    <input
                      type="number"
                      step="0.25"
                      min="0"
                      value={waterAdd}
                      onChange={(e) => setWaterAdd(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono border border-neutral-300 rounded-lg"
                    />
                  </div>
                  <button
                    type="submit"
                    style={{ backgroundColor: accentColor }}
                    className="w-full py-2.5 text-sm font-semibold text-[#111315] rounded-lg"
                  >
                    Add to Daily Nutrition Log
                  </button>
                </form>

                <div className="lg:col-span-7 bg-white border border-neutral-200 rounded-xl overflow-hidden">
                  <div className="px-5 py-4 border-b border-neutral-200">
                    <h3 className="text-lg font-display font-bold uppercase tracking-tight">Today’s Logged Meals</h3>
                  </div>
                  <div className="divide-y divide-neutral-200 text-sm">
                    {data.nutritionLogs.map((n) => (
                      <div key={n.id} className="px-5 py-3 flex items-center justify-between gap-4">
                        <div>
                          <p className="font-medium">{n.foodName}</p>
                          <p className="text-xs text-neutral-500">
                            {n.mealSlot} · P {n.proteinG}g · C {n.carbsG}g · F {n.fatG}g
                          </p>
                        </div>
                        <span className="font-mono font-semibold tabular-nums">{n.calories} kcal</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: BODY MEASUREMENTS & PROGRESS CHARTS */}
          {activeTab === 'progress' && (
            <div className="space-y-6">
              <div className="bg-white border border-neutral-200 rounded-xl p-6">
                <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
                  <div>
                    <h3 className="text-xl font-display font-bold uppercase tracking-tight">
                      Body Weight &amp; Body Fat % Progression
                    </h3>
                    <p className="text-xs text-neutral-500">Historical trainer-verified assessments</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      downloadMemberSummaryPdf({
                        brandName,
                        member: user,
                        membership:
                          data.memberships.find((m) => m.status === 'ACTIVE') || data.memberships[0] || null,
                        assessments: data.assessments,
                      });
                      notify('Member progress report PDF downloaded.');
                    }}
                    className="px-3 py-1.5 text-xs font-medium border border-neutral-300 rounded-lg hover:bg-neutral-100 inline-flex items-center gap-1.5"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Download PDF</span>
                  </button>
                </div>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data.assessments}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
                      <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                      <YAxis tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Line type="monotone" dataKey="weightKg" name="Weight (kg)" stroke="#111315" strokeWidth={2.5} />
                      <Line type="monotone" dataKey="bodyFatPercent" name="Body Fat (%)" stroke="#16A34A" strokeWidth={2.5} />
                      <Line type="monotone" dataKey="muscleMassKg" name="Muscle Mass (kg)" stroke="#2563EB" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[540px] text-left text-sm">
                    <thead className="bg-[#F5F5F0] text-xs text-neutral-500 border-b border-neutral-200">
                      <tr>
                        <th className="py-3 px-4 sm:px-5 font-medium whitespace-nowrap">Date</th>
                        <th className="py-3 px-4 sm:px-5 font-medium text-right whitespace-nowrap">Weight</th>
                        <th className="py-3 px-4 sm:px-5 font-medium text-right whitespace-nowrap">BMI</th>
                        <th className="py-3 px-4 sm:px-5 font-medium text-right whitespace-nowrap">Body Fat</th>
                        <th className="py-3 px-4 sm:px-5 font-medium text-right whitespace-nowrap">Muscle</th>
                        <th className="py-3 px-4 sm:px-5 font-medium text-right whitespace-nowrap">Waist</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-200 font-mono text-xs">
                      {data.assessments.map((a) => (
                        <tr key={a.id}>
                          <td className="py-3 px-4 sm:px-5 whitespace-nowrap">{a.date}</td>
                          <td className="py-3 px-4 sm:px-5 text-right tabular-nums whitespace-nowrap">{a.weightKg} kg</td>
                          <td className="py-3 px-4 sm:px-5 text-right tabular-nums whitespace-nowrap">{a.bmi}</td>
                          <td className="py-3 px-4 sm:px-5 text-right tabular-nums whitespace-nowrap">{a.bodyFatPercent}%</td>
                          <td className="py-3 px-4 sm:px-5 text-right tabular-nums whitespace-nowrap">{a.muscleMassKg} kg</td>
                          <td className="py-3 px-4 sm:px-5 text-right tabular-nums whitespace-nowrap">{a.waistCm} cm</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: AI FITNESS ASSISTANT / WORKOUT & DIET GENERATOR */}
          {activeTab === 'ai-coach' && (
            <div className="bg-white border border-neutral-200 rounded-xl p-6 sm:p-8 max-w-4xl space-y-5">
              <div>
                <p className="text-xs text-neutral-500">Personalized Performance &amp; Nutrition Guidance</p>
                <h3 className="text-3xl font-display font-bold uppercase tracking-tight mt-0.5">
                  AI Fitness Coach, Workout &amp; Diet Planner
                </h3>
              </div>

              <div className="inline-flex flex-wrap gap-1 p-1 bg-[#F5F5F0] rounded-lg border border-neutral-200">
                {(
                  [
                    { id: 'WORKOUT_PLAN', label: 'AI Workout Generator' },
                    { id: 'DIET_PLAN', label: 'AI Diet Planner' },
                    { id: 'TRAINER_MATCH', label: 'AI Trainer Matching' },
                    { id: 'COACH_CHAT', label: 'Fitness Q&A' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setAiMode(m.id)}
                    className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                      aiMode === m.id ? 'bg-[#111315] text-white' : 'text-neutral-600 hover:text-[#111315]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <form onSubmit={handleAskAiCoach} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 mb-1">Primary Fitness Goal</label>
                    <input
                      type="text"
                      value={aiGoal}
                      onChange={(e) => setAiGoal(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm border border-neutral-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 mb-1">Diet Preference</label>
                    <input
                      type="text"
                      value={aiDietPref}
                      onChange={(e) => setAiDietPref(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm border border-neutral-300 rounded-lg"
                    />
                  </div>
                </div>
                <textarea
                  rows={3}
                  required
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg"
                />
                <button
                  type="submit"
                  disabled={aiLoading}
                  style={{ backgroundColor: accentColor }}
                  className="px-5 py-2.5 text-sm font-semibold text-[#111315] rounded-lg inline-flex items-center gap-2 disabled:opacity-60"
                >
                  <Send className="w-4 h-4" />
                  <span>{aiLoading ? 'Generating Plan...' : 'Generate AI Coaching Plan'}</span>
                </button>
              </form>

              {aiOutput && (
                <div className="space-y-3">
                  <div className="p-5 rounded-xl bg-[#111315] text-[#F5F5F0] text-sm leading-relaxed whitespace-pre-wrap">
                    {aiOutput.answer}
                  </div>
                  <p className="text-xs text-neutral-500">{aiOutput.disclaimer}</p>
                </div>
              )}
            </div>
          )}

          {/* TAB 7: COMMUNITY CHALLENGES, LOCKERS, GUEST PASSES & NOTIFICATIONS */}
          {activeTab === 'community' && (
            <div className="space-y-6">
              {/* Fitness Challenges & Live Leaderboards */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {data.challenges.map((ch) => {
                  const increment = ch.metric.toLowerCase().includes('meter') ? 2500 : 1;
                  return (
                    <div key={ch.id} className="bg-white border border-neutral-200 rounded-xl p-6 flex flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <p className="text-xs text-neutral-500">
                              Ends {ch.endsOn} · Reward {ch.rewardPoints} loyalty pts
                            </p>
                            <h3 className="text-xl font-display font-bold uppercase tracking-tight mt-0.5">
                              {ch.title}
                            </h3>
                            <p className="text-xs text-neutral-600 mt-1">Target: {ch.targetLabel}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleJoinChallenge(ch)}
                            style={{ backgroundColor: accentColor }}
                            className="px-3.5 py-2 text-xs font-semibold text-[#111315] rounded-lg hover:brightness-95 whitespace-nowrap shrink-0"
                          >
                            Log +{increment.toLocaleString()} {ch.metric}
                          </button>
                        </div>

                        <div className="mt-5 divide-y divide-neutral-200 border-t border-neutral-200 text-sm">
                          {ch.participants.map((p, idx) => (
                            <div key={p.userId} className="py-2.5 flex items-center justify-between gap-4">
                              <div className="flex items-center gap-3">
                                <span className="font-mono text-xs text-neutral-400 w-5 tabular-nums">
                                  #{idx + 1}
                                </span>
                                <span className={p.userId === data.user.id ? 'font-semibold text-[#111315]' : 'text-neutral-700'}>
                                  {p.userName}
                                  {p.userId === data.user.id ? ' (You)' : ''}
                                </span>
                              </div>
                              <span className="font-mono text-xs font-semibold tabular-nums">
                                {p.score.toLocaleString()} {ch.metric}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Private Locker Reservations */}
                <div className="lg:col-span-5 bg-white border border-neutral-200 rounded-xl p-6">
                  <div className="flex items-center gap-2 mb-1">
                    <KeyRound className="w-4 h-4 text-[#111315]" />
                    <h3 className="text-lg font-display font-bold uppercase tracking-tight">
                      Private Locker Reservations
                    </h3>
                  </div>
                  <p className="text-xs text-neutral-500 mb-4">
                    Reserve a digital locker before arriving or release your current unit.
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    {data.lockers.map((locker) => {
                      const mine = locker.assignedUserId === data.user.id;
                      const occupiedOther = Boolean(locker.assignedUserId && !mine);
                      return (
                        <button
                          key={locker.id}
                          type="button"
                          disabled={occupiedOther}
                          onClick={() => handleReserveLocker(locker)}
                          className={`p-3.5 rounded-lg border text-left transition-colors ${
                            mine
                              ? 'bg-[#111315] text-white border-[#111315]'
                              : occupiedOther
                                ? 'bg-neutral-50 text-neutral-400 border-neutral-200 cursor-not-allowed'
                                : 'bg-white text-[#111315] border-neutral-300 hover:border-[#111315]'
                          }`}
                        >
                          <p className="font-mono text-sm font-semibold tabular-nums">{locker.number}</p>
                          <p className={`text-xs mt-0.5 ${mine ? 'text-neutral-300' : 'text-neutral-500'}`}>
                            {locker.zone}
                          </p>
                          <p className={`text-[11px] font-medium mt-2 ${mine ? 'text-[#C6FF45]' : ''}`}>
                            {mine ? 'Assigned to You · Release' : occupiedOther ? `Occupied` : 'Available · Reserve'}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Digital Guest Passes */}
                <div className="lg:col-span-7 bg-white border border-neutral-200 rounded-xl p-6 space-y-5">
                  <div>
                    <div className="flex items-center gap-2">
                      <Ticket className="w-4 h-4 text-[#111315]" />
                      <h3 className="text-lg font-display font-bold uppercase tracking-tight">
                        Digital Guest Pass Generator
                      </h3>
                    </div>
                    <p className="text-xs text-neutral-500 mt-0.5">
                      Invite friends or family for a complimentary 14-day single-entry club pass.
                    </p>
                  </div>

                  <form onSubmit={handleCreateGuestPass} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      required
                      placeholder="Guest full name"
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      className="px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                    />
                    <input
                      type="email"
                      required
                      placeholder="guest@email.com"
                      value={guestEmail}
                      onChange={(e) => setGuestEmail(e.target.value)}
                      className="px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                    />
                    <button
                      type="submit"
                      style={{ backgroundColor: accentColor }}
                      className="px-4 py-2 text-xs font-semibold text-[#111315] rounded-lg hover:brightness-95"
                    >
                      Issue Guest Pass
                    </button>
                  </form>

                  <div className="divide-y divide-neutral-200 border-t border-neutral-200 text-sm">
                    {data.guestPasses.map((gp) => (
                      <div key={gp.id} className="py-3 flex items-center justify-between gap-4">
                        <div>
                          <p className="font-medium">{gp.guestName}</p>
                          <p className="text-xs text-neutral-500">
                            {gp.guestEmail} · Valid until {gp.validUntil}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-mono text-xs font-semibold text-[#111315]">{gp.passCode}</p>
                          <p className="text-[11px] text-emerald-700 font-medium">{gp.status}</p>
                        </div>
                      </div>
                    ))}
                    {data.guestPasses.length === 0 && (
                      <p className="py-4 text-xs text-neutral-500">No guest passes issued yet.</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Member Notification Center */}
              <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-neutral-200 flex items-center gap-2">
                  <Bell className="w-4 h-4 text-[#111315]" />
                  <h3 className="text-lg font-display font-bold uppercase tracking-tight">
                    Automated Club Notifications &amp; Reminders
                  </h3>
                </div>
                <div className="divide-y divide-neutral-200 text-sm">
                  {data.notifications.map((n) => (
                    <div key={n.id} className="px-5 py-3.5 flex items-start justify-between gap-4">
                      <div>
                        <p className="font-semibold text-[#111315]">{n.title}</p>
                        <p className="text-xs text-neutral-600 mt-0.5">{n.message}</p>
                        <p className="text-[11px] font-mono text-neutral-400 mt-1">
                          {n.channel} · {n.category} · {n.createdAt.slice(0, 10)}
                        </p>
                      </div>
                    </div>
                  ))}
                  {data.notifications.length === 0 && (
                    <p className="p-5 text-xs text-neutral-500">No notifications at this time.</p>
                  )}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </WorkspaceShell>
  );
}
