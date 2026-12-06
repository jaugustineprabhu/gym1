import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Bell,
  Bot,
  Building2,
  CalendarPlus,
  CreditCard,
  Download,
  Package,
  Printer,
  Send,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { WorkspaceShell } from './WorkspaceShell';
import { apiRequest, formatUsd, getAuthToken, resolveApiUrl } from '../lib/api';
import { downloadAdminReportPdf } from '../lib/pdfExport';
import type {
  AuditLogEntry,
  Branch,
  DashboardAnalytics,
  EquipmentItem,
  FitnessClass,
  GymBrand,
  InventoryItem,
  LeadRecord,
  LeadStage,
  Membership,
  MembershipPlan,
  NotificationItem,
  PaymentRecord,
  PayrollRecord,
  UserProfile,
} from '../shared/types';

interface AdminOverviewResponse {
  brand: GymBrand;
  branches: Branch[];
  analytics: DashboardAnalytics;
  plans: MembershipPlan[];
  members: UserProfile[];
  staff: UserProfile[];
  memberships: Membership[];
  payments: PaymentRecord[];
  leads: LeadRecord[];
  equipment: EquipmentItem[];
  inventory: InventoryItem[];
  payroll: PayrollRecord[];
  classes: FitnessClass[];
  notifications: NotificationItem[];
  auditLogs: AuditLogEntry[];
}

interface AdminDashboardProps {
  user: UserProfile;
  onBackToWebsite: () => void;
  onSignOut: () => void;
  onSwitchDemoRole: (role: 'SUPER_ADMIN' | 'GYM_OWNER' | 'RECEPTIONIST' | 'TRAINER' | 'MEMBER') => Promise<void>;
  onBrandUpdated: () => Promise<void>;
}

const LEAD_STAGES: LeadStage[] = [
  'New Enquiry',
  'Contacted',
  'Gym Visit Scheduled',
  'Free Trial',
  'Membership Purchased',
  'Lost',
];

const QUICK_AI_QUESTIONS = [
  'What was our total revenue this month in USD?',
  'Which membership plan generated the most revenue?',
  'Which trainers have the highest bookings?',
  'Which members have not visited for 15 days?',
  'What is our membership renewal rate and peak crowd hour?',
];

export function AdminDashboard({
  user,
  onBackToWebsite,
  onSignOut,
  onSwitchDemoRole,
  onBrandUpdated,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState('analytics');
  const [branchId, setBranchId] = useState('ALL');
  const [data, setData] = useState<AdminOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Plan price inline editing state
  const [planPrices, setPlanPrices] = useState<Record<string, string>>({});

  // Brand form state
  const [brandForm, setBrandForm] = useState({
    businessName: '',
    tagline: '',
    accentColor: '#C6FF45',
    contactEmail: '',
    contactPhone: '',
    address: '',
    taxRatePercent: 8.5,
  });

  // New branch form
  const [newBranch, setNewBranch] = useState({
    name: '',
    city: '',
    address: '',
    phone: '',
    managerName: '',
    maxCapacity: 120,
  });

  // AI Analyst state
  const [aiQuestion, setAiQuestion] = useState('');
  const [aiAnalysis, setAiAnalysis] = useState<{
    summary: string;
    keyMetrics: { label: string; value: string }[];
    table: { title: string; columns: string[]; rows: string[][] };
    recommendations: { priority: string; title: string; action: string; expectedImpact: string }[];
  } | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  // Studio Class Creator state
  const [newClass, setNewClass] = useState({
    branchId: 'br_manhattan',
    title: '',
    category: 'HIIT' as FitnessClass['category'],
    instructorId: 'usr_trainer_1',
    dayOfWeek: 'Wed' as FitnessClass['dayOfWeek'],
    time: '18:00',
    durationMin: 50,
    studioRoom: 'Performance Turf',
    capacity: 18,
  });

  // Notification Broadcast state
  const [broadcast, setBroadcast] = useState({
    channel: 'WHATSAPP' as NotificationItem['channel'],
    category: 'PROMO' as NotificationItem['category'],
    recipientRole: 'ALL' as 'ALL' | 'MEMBER' | 'TRAINER' | 'RECEPTIONIST' | 'GYM_OWNER',
    title: '',
    message: '',
  });

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<AdminOverviewResponse>(`/api/admin/overview?branchId=${encodeURIComponent(branchId)}`);
      setData(res);
      setBrandForm({
        businessName: res.brand.businessName,
        tagline: res.brand.tagline,
        accentColor: res.brand.accentColor,
        contactEmail: res.brand.contactEmail,
        contactPhone: res.brand.contactPhone,
        address: res.brand.address,
        taxRatePercent: res.brand.taxRatePercent,
      });
      const prices: Record<string, string> = {};
      res.plans.forEach((p) => {
        prices[p.id] = String(p.priceUsd);
      });
      setPlanPrices(prices);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [branchId]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }

  async function handleExportCsv() {
    try {
      const token = getAuthToken();
      const res = await fetch(resolveApiUrl('/api/admin/export/revenue.csv'), {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error('Unable to export CSV report.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'fitnex-pro-revenue-usd.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      notify('USD Revenue CSV downloaded.');
    } catch (err) {
      notify((err as Error).message);
    }
  }

  function handleExportPdf() {
    if (!data) {
      notify('Dashboard data is still loading.');
      return;
    }
    try {
      const selectedBranch =
        branchId === 'ALL'
          ? 'All Branches'
          : data.branches.find((b) => b.id === branchId)?.name || branchId;
      downloadAdminReportPdf({
        brand: data.brand,
        branchScopeLabel: selectedBranch,
        analytics: data.analytics,
        payments: data.payments,
      });
      notify('Executive USD PDF report downloaded.');
    } catch (err) {
      notify((err as Error).message || 'Unable to generate PDF report.');
    }
  }

  async function handleSavePlanPrice(planId: string) {
    const val = Number(planPrices[planId]);
    if (!Number.isFinite(val) || val <= 0) return;
    await apiRequest(`/api/admin/plans/${planId}`, {
      method: 'PATCH',
      body: JSON.stringify({ priceUsd: val }),
    });
    notify('Plan USD pricing updated across website and billing.');
    await loadOverview();
    await onBrandUpdated();
  }

  async function handleRefund(paymentId: string) {
    await apiRequest(`/api/admin/payments/${paymentId}/refund`, { method: 'PATCH' });
    notify('Payment marked as refunded in USD ledger.');
    await loadOverview();
  }

  async function handleLeadStage(leadId: string, stage: LeadStage) {
    await apiRequest(`/api/crm/leads/${leadId}`, {
      method: 'PATCH',
      body: JSON.stringify({ stage }),
    });
    notify(`Lead moved to ${stage}.`);
    await loadOverview();
  }

  async function handleEquipmentStatus(id: string, status: EquipmentItem['status']) {
    await apiRequest(`/api/inventory/equipment/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    notify('Equipment maintenance status updated.');
    await loadOverview();
  }

  async function handleStockDelta(id: string, delta: number) {
    await apiRequest(`/api/inventory/stock/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ delta }),
    });
    await loadOverview();
  }

  async function handlePayStaff(payrollId: string) {
    await apiRequest(`/api/payroll/${payrollId}/pay`, { method: 'PATCH' });
    notify('Payroll disbursed and logged.');
    await loadOverview();
  }

  async function handleSaveBrand(e: React.FormEvent) {
    e.preventDefault();
    await apiRequest('/api/admin/brand', {
      method: 'PATCH',
      body: JSON.stringify({
        ...brandForm,
        taxRatePercent: Number(brandForm.taxRatePercent),
      }),
    });
    notify('White-label brand identity saved.');
    await loadOverview();
    await onBrandUpdated();
  }

  async function handleCreateBranch(e: React.FormEvent) {
    e.preventDefault();
    await apiRequest('/api/admin/branches', {
      method: 'POST',
      body: JSON.stringify({
        ...newBranch,
        maxCapacity: Number(newBranch.maxCapacity),
      }),
    });
    setNewBranch({ name: '', city: '', address: '', phone: '', managerName: '', maxCapacity: 120 });
    notify('New branch created.');
    await loadOverview();
    await onBrandUpdated();
  }

  async function handleAskAnalyst(questionText: string) {
    const q = questionText.trim();
    if (!q) return;
    setAiQuestion(q);
    setAiLoading(true);
    setAiAnalysis(null);
    setAiError(null);
    try {
      const res = await apiRequest<{
        answer: string;
        analysis?: {
          summary: string;
          keyMetrics: { label: string; value: string }[];
          table: { title: string; columns: string[]; rows: string[][] };
          recommendations: { priority: string; title: string; action: string; expectedImpact: string }[];
        };
      }>('/api/ai/business-analyst', {
        method: 'POST',
        body: JSON.stringify({ question: q, branchId }),
      });
      if (res.analysis) {
        setAiAnalysis(res.analysis);
      } else {
        setAiAnalysis({
          summary: res.answer,
          keyMetrics: [],
          table: { title: 'Analysis Output', columns: ['Detail'], rows: [[res.answer]] },
          recommendations: [],
        });
      }
    } catch (err) {
      setAiError((err as Error).message);
    } finally {
      setAiLoading(false);
    }
  }

  async function handleCreateClass(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/classes', {
        method: 'POST',
        body: JSON.stringify({
          ...newClass,
          durationMin: Number(newClass.durationMin),
          capacity: Number(newClass.capacity),
        }),
      });
      setNewClass((prev) => ({ ...prev, title: '' }));
      notify('New group fitness class published to public timetable & member portal.');
      await loadOverview();
      await onBrandUpdated();
    } catch (err) {
      notify((err as Error).message);
    }
  }

  async function handleBroadcastNotification(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/notifications/broadcast', {
        method: 'POST',
        body: JSON.stringify(broadcast),
      });
      setBroadcast((prev) => ({ ...prev, title: '', message: '' }));
      notify(`Dispatched ${broadcast.channel} notification to ${broadcast.recipientRole}.`);
      await loadOverview();
    } catch (err) {
      notify((err as Error).message);
    }
  }

  const navItems = [
    { id: 'analytics', label: 'Analytics & Revenue', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'billing', label: 'Plans & USD Billing', icon: <CreditCard className="w-4 h-4" /> },
    { id: 'crm', label: 'CRM Lead Pipeline', icon: <Users className="w-4 h-4" /> },
    { id: 'classes-comms', label: 'Classes & Comms', icon: <CalendarPlus className="w-4 h-4" /> },
    { id: 'operations', label: 'Inventory & Payroll', icon: <Package className="w-4 h-4" /> },
    { id: 'branches', label: 'Branches & Brand', icon: <Building2 className="w-4 h-4" /> },
    { id: 'ai-analyst', label: 'AI Business Analyst', icon: <Bot className="w-4 h-4" /> },
  ];

  const brandName = data?.brand.businessName || 'FITNEX PRO';
  const accentColor = data?.brand.accentColor || '#C6FF45';

  return (
    <WorkspaceShell
      brandName={brandName}
      accentColor={accentColor}
      portalLabel={user.role === 'SUPER_ADMIN' ? 'Super Admin Console' : 'Gym Owner Dashboard'}
      user={user}
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onBackToWebsite={onBackToWebsite}
      onSignOut={onSignOut}
      onSwitchDemoRole={onSwitchDemoRole}
      headerActions={
        <div className="flex items-center gap-2">
          <select
            aria-label="Filter dashboard branch"
            value={branchId}
            onChange={(e) => setBranchId(e.target.value)}
            className="max-w-[125px] sm:max-w-none truncate px-2.5 sm:px-3 py-1.5 text-xs font-medium bg-[#F5F5F0] border border-neutral-300 rounded-lg focus:outline-none"
          >
            <option value="ALL">All Branches</option>
            {data?.branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-medium bg-[#111315] text-white rounded-lg hover:bg-[#202428] whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-medium border border-neutral-300 rounded-lg hover:bg-neutral-100 whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>PDF</span>
          </button>
        </div>
      }
    >
      {toast && (
        <div className="mb-5 px-4 py-2.5 text-xs font-medium bg-[#111315] text-[#C6FF45] rounded-lg">
          {toast}
        </div>
      )}

      {loading && !data ? (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-28 bg-white border border-neutral-200 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : error || !data ? (
        <div className="p-6 bg-red-50 border border-red-200 text-red-800 rounded-xl text-sm">
          {error || 'Unable to load administrative analytics.'}
        </div>
      ) : (
        <>
          {/* TAB 1: EXECUTIVE ANALYTICS */}
          {activeTab === 'analytics' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
                {[
                  { label: 'Monthly Revenue (USD)', value: formatUsd(data.analytics.monthlyRevenueUsd), sub: 'Verified + recurring' },
                  { label: 'Active Memberships', value: data.analytics.activeMemberships.toLocaleString(), sub: `${data.analytics.expiredMemberships} expired` },
                  { label: 'Daily Attendance', value: data.analytics.dailyAttendance.toLocaleString(), sub: `${data.analytics.liveOccupancyTotal} inside now` },
                  { label: 'Pending Dues (USD)', value: formatUsd(data.analytics.pendingPaymentsUsd), sub: 'Awaiting collection' },
                  { label: 'Renewal Rate', value: `${data.analytics.renewalRatePercent}%`, sub: 'Auto-renew & active' },
                  { label: 'Lead Conversion', value: `${data.analytics.leadConversionPercent}%`, sub: `${data.leads.length} pipeline leads` },
                ].map((kpi) => (
                  <div key={kpi.label} className="bg-white border border-neutral-200 rounded-xl p-4">
                    <p className="text-xs text-neutral-500">{kpi.label}</p>
                    <p className="font-mono text-2xl font-semibold text-[#111315] tabular-nums mt-1.5">
                      {kpi.value}
                    </p>
                    <p className="text-[11px] text-neutral-500 mt-1">{kpi.sub}</p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 bg-white border border-neutral-200 rounded-xl p-5">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="text-lg font-display font-bold uppercase tracking-tight">
                        Monthly Revenue Growth (USD)
                      </h3>
                      <p className="text-xs text-neutral-500">6-month consolidated revenue trajectory</p>
                    </div>
                  </div>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={data.analytics.monthlyRevenueSeries}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
                        <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                        <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `$${Math.round(v / 1000)}k`} />
                        <Tooltip formatter={(value) => formatUsd(Number(value))} />
                        <Area
                          type="monotone"
                          dataKey="revenueUsd"
                          stroke="#111315"
                          fill="#C6FF45"
                          fillOpacity={0.55}
                          strokeWidth={2}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="lg:col-span-5 bg-white border border-neutral-200 rounded-xl p-5">
                  <h3 className="text-lg font-display font-bold uppercase tracking-tight">
                    Peak-Hour Occupancy Distribution
                  </h3>
                  <p className="text-xs text-neutral-500 mb-4">Check-ins by hour window</p>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.analytics.peakHoursSeries}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
                        <XAxis dataKey="hour" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Bar dataKey="visits" fill="#111315" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Trainer performance */}
                <div className="lg:col-span-6 min-w-0 bg-white border border-neutral-200 rounded-xl overflow-hidden">
                  <div className="px-4 sm:px-5 py-4 border-b border-neutral-200">
                    <h3 className="text-lg font-display font-bold uppercase tracking-tight">
                      Top Trainers &amp; Session Revenue
                    </h3>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[460px] text-left text-sm">
                      <thead className="bg-[#F5F5F0] text-xs text-neutral-500 border-b border-neutral-200">
                        <tr>
                          <th className="py-2.5 px-4 sm:px-5 font-medium">Coach</th>
                          <th className="py-2.5 px-4 sm:px-5 font-medium text-right whitespace-nowrap">Bookings</th>
                          <th className="py-2.5 px-4 sm:px-5 font-medium text-right whitespace-nowrap">Rating</th>
                          <th className="py-2.5 px-4 sm:px-5 font-medium text-right whitespace-nowrap">Revenue (USD)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-200">
                        {data.analytics.topTrainers.map((t) => (
                          <tr key={t.name} className="hover:bg-neutral-50">
                            <td className="py-3 px-4 sm:px-5 font-medium whitespace-nowrap">{t.name}</td>
                            <td className="py-3 px-4 sm:px-5 text-right font-mono tabular-nums whitespace-nowrap">{t.bookings}</td>
                            <td className="py-3 px-4 sm:px-5 text-right font-mono tabular-nums whitespace-nowrap">{t.rating.toFixed(2)}</td>
                            <td className="py-3 px-4 sm:px-5 text-right font-mono font-semibold tabular-nums whitespace-nowrap">
                              {formatUsd(t.revenueUsd)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Retention / Inactive >15 days alert */}
                <div className="lg:col-span-6 min-w-0 bg-white border border-neutral-200 rounded-xl overflow-hidden">
                  <div className="px-4 sm:px-5 py-4 border-b border-neutral-200 flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-display font-bold uppercase tracking-tight">
                        Retention Watch: Inactive 15+ Days
                      </h3>
                      <p className="text-xs text-neutral-500">Recommended for WhatsApp / concierge outreach</p>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[440px] text-left text-sm">
                      <thead className="bg-[#F5F5F0] text-xs text-neutral-500 border-b border-neutral-200">
                        <tr>
                          <th className="py-2.5 px-4 sm:px-5 font-medium">Member</th>
                          <th className="py-2.5 px-4 sm:px-5 font-medium whitespace-nowrap">Last Check-In</th>
                          <th className="py-2.5 px-4 sm:px-5 font-medium text-right whitespace-nowrap">Days Inactive</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-200">
                        {data.analytics.inactiveMembers.map((m) => (
                          <tr key={m.id} className="hover:bg-neutral-50">
                            <td className="py-3 px-4 sm:px-5">
                              <p className="font-medium whitespace-nowrap">{m.name}</p>
                              <p className="text-xs text-neutral-500">{m.email}</p>
                            </td>
                            <td className="py-3 px-4 sm:px-5 font-mono text-xs tabular-nums whitespace-nowrap">{m.lastVisitDate}</td>
                            <td className="py-3 px-4 sm:px-5 text-right font-mono font-semibold text-amber-700 tabular-nums whitespace-nowrap">
                              {m.daysInactive} days
                            </td>
                          </tr>
                        ))}
                        {data.analytics.inactiveMembers.length === 0 && (
                          <tr>
                            <td colSpan={3} className="py-6 text-center text-xs text-neutral-500">
                              All members visited within the last 15 days.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: PLANS & USD BILLING */}
          {activeTab === 'billing' && (
            <div className="space-y-6">
              <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-neutral-200">
                  <h3 className="text-lg font-display font-bold uppercase tracking-tight">
                    Configurable Membership Pricing (USD)
                  </h3>
                  <p className="text-xs text-neutral-500">
                    Price edits propagate immediately to the public website checkout and recurring invoices.
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#F5F5F0] text-xs text-neutral-500 border-b border-neutral-200">
                      <tr>
                        <th className="py-3 px-5 font-medium">Plan Name</th>
                        <th className="py-3 px-5 font-medium">Category</th>
                        <th className="py-3 px-5 font-medium">Duration</th>
                        <th className="py-3 px-5 font-medium text-right">Price (USD)</th>
                        <th className="py-3 px-5 font-medium text-right">Update</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-200">
                      {data.plans.map((plan) => (
                        <tr key={plan.id}>
                          <td className="py-3 px-5 font-medium">{plan.name}</td>
                          <td className="py-3 px-5 text-xs text-neutral-600">{plan.category}</td>
                          <td className="py-3 px-5 font-mono text-xs tabular-nums">{plan.durationDays} days</td>
                          <td className="py-3 px-5 text-right">
                            <input
                              type="number"
                              min={1}
                              value={planPrices[plan.id] ?? plan.priceUsd}
                              onChange={(e) =>
                                setPlanPrices((prev) => ({ ...prev, [plan.id]: e.target.value }))
                              }
                              className="w-24 px-2.5 py-1 text-right font-mono text-sm border border-neutral-300 rounded-md"
                            />
                          </td>
                          <td className="py-3 px-5 text-right">
                            <button
                              type="button"
                              onClick={() => handleSavePlanPrice(plan.id)}
                              className="px-3 py-1.5 text-xs font-semibold bg-[#111315] text-white rounded-md hover:bg-[#202428]"
                            >
                              Save USD
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-neutral-200">
                  <h3 className="text-lg font-display font-bold uppercase tracking-tight">
                    Payments, Multi-Currency FX &amp; Invoice Ledger
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#F5F5F0] text-xs text-neutral-500 border-b border-neutral-200">
                      <tr>
                        <th className="py-3 px-5 font-medium">Invoice</th>
                        <th className="py-3 px-5 font-medium">Member &amp; Item</th>
                        <th className="py-3 px-5 font-medium">Gateway</th>
                        <th className="py-3 px-5 font-medium text-right">Tx Charge</th>
                        <th className="py-3 px-5 font-medium text-right">Reporting USD</th>
                        <th className="py-3 px-5 font-medium">Status</th>
                        <th className="py-3 px-5 font-medium text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-200">
                      {data.payments.map((p) => (
                        <tr key={p.id} className="hover:bg-neutral-50">
                          <td className="py-3 px-5 font-mono text-xs font-semibold tabular-nums">
                            {p.invoiceNumber}
                          </td>
                          <td className="py-3 px-5">
                            <p className="font-medium">{p.userName}</p>
                            <p className="text-xs text-neutral-500">{p.description}</p>
                          </td>
                          <td className="py-3 px-5 text-xs font-mono">{p.gateway}</td>
                          <td className="py-3 px-5 text-right font-mono text-xs tabular-nums">
                            {p.transactionCurrency === 'INR'
                              ? `₹${p.transactionAmount.toLocaleString('en-IN')}`
                              : formatUsd(p.transactionAmount)}
                          </td>
                          <td className="py-3 px-5 text-right font-mono font-semibold tabular-nums">
                            {formatUsd(p.totalUsd)}
                          </td>
                          <td className="py-3 px-5 text-xs font-semibold">
                            <span
                              className={
                                p.status === 'VERIFIED'
                                  ? 'text-emerald-700'
                                  : p.status === 'PENDING'
                                    ? 'text-amber-700'
                                    : 'text-red-700'
                              }
                            >
                              {p.status}
                            </span>
                          </td>
                          <td className="py-3 px-5 text-right">
                            {p.status === 'VERIFIED' && (
                              <button
                                type="button"
                                onClick={() => handleRefund(p.id)}
                                className="text-xs font-medium text-red-700 hover:underline"
                              >
                                Refund
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: CRM LEAD PIPELINE */}
          {activeTab === 'crm' && (
            <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-neutral-200">
                <h3 className="text-lg font-display font-bold uppercase tracking-tight">
                  Sales &amp; Free Trial Lead Pipeline
                </h3>
                <p className="text-xs text-neutral-500">
                  New Enquiry → Contacted → Gym Visit Scheduled → Free Trial → Membership Purchased
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#F5F5F0] text-xs text-neutral-500 border-b border-neutral-200">
                    <tr>
                      <th className="py-3 px-5 font-medium">Prospect</th>
                      <th className="py-3 px-5 font-medium">Source &amp; Goal</th>
                      <th className="py-3 px-5 font-medium">Executive</th>
                      <th className="py-3 px-5 font-medium">Follow-Up</th>
                      <th className="py-3 px-5 font-medium text-right">Pipeline Stage</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200">
                    {data.leads.map((lead) => (
                      <tr key={lead.id} className="hover:bg-neutral-50">
                        <td className="py-3.5 px-5">
                          <p className="font-semibold">{lead.name}</p>
                          <p className="text-xs text-neutral-500">
                            {lead.email} · {lead.phone}
                          </p>
                        </td>
                        <td className="py-3.5 px-5 text-xs text-neutral-600">
                          {lead.source} · {lead.goal}
                        </td>
                        <td className="py-3.5 px-5 text-xs">{lead.assignedTo}</td>
                        <td className="py-3.5 px-5 font-mono text-xs tabular-nums">{lead.followUpDate}</td>
                        <td className="py-3.5 px-5 text-right">
                          <select
                            aria-label={`Change stage for ${lead.name}`}
                            value={lead.stage}
                            onChange={(e) => handleLeadStage(lead.id, e.target.value as LeadStage)}
                            className="px-2.5 py-1.5 text-xs font-medium border border-neutral-300 rounded-md bg-white"
                          >
                            {LEAD_STAGES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 4: INVENTORY, EQUIPMENT & PAYROLL */}
          {activeTab === 'operations' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Equipment Maintenance */}
                <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
                  <div className="px-5 py-4 border-b border-neutral-200">
                    <h3 className="text-lg font-display font-bold uppercase tracking-tight">
                      Equipment Asset &amp; Maintenance Log
                    </h3>
                  </div>
                  <div className="divide-y divide-neutral-200">
                    {data.equipment.map((eq) => (
                      <div key={eq.id} className="p-4 flex items-center justify-between gap-4">
                        <div>
                          <p className="text-sm font-semibold">{eq.name}</p>
                          <p className="text-xs text-neutral-500 font-mono">
                            {eq.serialNumber} · Next service {eq.nextServiceDue}
                          </p>
                        </div>
                        <select
                          aria-label={`Equipment status for ${eq.name}`}
                          value={eq.status}
                          onChange={(e) =>
                            handleEquipmentStatus(eq.id, e.target.value as EquipmentItem['status'])
                          }
                          className="px-2.5 py-1 text-xs font-medium border border-neutral-300 rounded-md"
                        >
                          <option value="OPERATIONAL">Operational</option>
                          <option value="MAINTENANCE_DUE">Maintenance Due</option>
                          <option value="IN_REPAIR">In Repair</option>
                        </select>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Supplement & Retail Stock */}
                <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
                  <div className="px-5 py-4 border-b border-neutral-200">
                    <h3 className="text-lg font-display font-bold uppercase tracking-tight">
                      Supplements &amp; Merchandise Inventory
                    </h3>
                  </div>
                  <div className="divide-y divide-neutral-200">
                    {data.inventory.map((item) => (
                      <div key={item.id} className="p-4 flex items-center justify-between gap-4">
                        <div>
                          <p className="text-sm font-semibold">{item.name}</p>
                          <p className="text-xs text-neutral-500">
                            {item.sku} · {formatUsd(item.unitPriceUsd)} ·{' '}
                            {item.stockQty <= item.reorderLevel ? 'Low stock — reorder' : item.supplier}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleStockDelta(item.id, -1)}
                            className="w-7 h-7 border border-neutral-300 rounded-md text-xs font-semibold hover:bg-neutral-100"
                          >
                            -1
                          </button>
                          <span className="font-mono text-sm font-semibold w-8 text-center tabular-nums">
                            {item.stockQty}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleStockDelta(item.id, 5)}
                            className="w-7 h-7 bg-[#111315] text-white rounded-md text-xs font-semibold hover:bg-[#202428]"
                          >
                            +5
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Staff Payroll & Commissions */}
              <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-neutral-200">
                  <h3 className="text-lg font-display font-bold uppercase tracking-tight">
                    Staff Payroll &amp; Trainer Commissions (USD)
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#F5F5F0] text-xs text-neutral-500 border-b border-neutral-200">
                      <tr>
                        <th className="py-3 px-5 font-medium">Employee</th>
                        <th className="py-3 px-5 font-medium">Month</th>
                        <th className="py-3 px-5 font-medium text-right">Base Salary</th>
                        <th className="py-3 px-5 font-medium text-right">Commissions</th>
                        <th className="py-3 px-5 font-medium text-right">Total USD</th>
                        <th className="py-3 px-5 font-medium">Status</th>
                        <th className="py-3 px-5 font-medium text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-200">
                      {data.payroll.map((pr) => (
                        <tr key={pr.id}>
                          <td className="py-3 px-5">
                            <p className="font-medium">{pr.staffName}</p>
                            <p className="text-xs text-neutral-500">{pr.role}</p>
                          </td>
                          <td className="py-3 px-5 font-mono text-xs">{pr.month}</td>
                          <td className="py-3 px-5 text-right font-mono tabular-nums">{formatUsd(pr.baseSalaryUsd)}</td>
                          <td className="py-3 px-5 text-right font-mono tabular-nums">
                            {formatUsd(pr.commissionUsd + pr.incentiveUsd)}
                          </td>
                          <td className="py-3 px-5 text-right font-mono font-semibold tabular-nums">
                            {formatUsd(pr.totalUsd)}
                          </td>
                          <td className="py-3 px-5 text-xs font-semibold">
                            <span className={pr.status === 'PAID' ? 'text-emerald-700' : 'text-amber-700'}>
                              {pr.status}
                            </span>
                          </td>
                          <td className="py-3 px-5 text-right">
                            {pr.status !== 'PAID' && (
                              <button
                                type="button"
                                onClick={() => handlePayStaff(pr.id)}
                                className="px-3 py-1 text-xs font-semibold bg-[#111315] text-white rounded-md"
                              >
                                Disburse
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: MULTI-BRANCH & WHITE-LABEL BRAND STUDIO */}
          {activeTab === 'branches' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form
                onSubmit={handleSaveBrand}
                className="lg:col-span-6 bg-white border border-neutral-200 rounded-xl p-6 space-y-4"
              >
                <div>
                  <h3 className="text-xl font-display font-bold uppercase tracking-tight">
                    White-Label Brand Customization
                  </h3>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    Configure business identity, brand accent color, contact info, and default tax percentage.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 mb-1">Business Name</label>
                    <input
                      type="text"
                      required
                      value={brandForm.businessName}
                      onChange={(e) => setBrandForm({ ...brandForm, businessName: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 mb-1">Accent Color (Hex)</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={brandForm.accentColor}
                        onChange={(e) => setBrandForm({ ...brandForm, accentColor: e.target.value })}
                        className="h-9 w-12 rounded border border-neutral-300 cursor-pointer"
                      />
                      <input
                        type="text"
                        value={brandForm.accentColor}
                        onChange={(e) => setBrandForm({ ...brandForm, accentColor: e.target.value })}
                        className="flex-1 px-3 py-2 text-sm font-mono border border-neutral-300 rounded-lg"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">Hero Tagline</label>
                  <input
                    type="text"
                    required
                    value={brandForm.tagline}
                    onChange={(e) => setBrandForm({ ...brandForm, tagline: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 mb-1">Contact Email</label>
                    <input
                      type="email"
                      required
                      value={brandForm.contactEmail}
                      onChange={(e) => setBrandForm({ ...brandForm, contactEmail: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 mb-1">Contact Phone</label>
                    <input
                      type="text"
                      required
                      value={brandForm.contactPhone}
                      onChange={(e) => setBrandForm({ ...brandForm, contactPhone: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-neutral-600 mb-1">HQ Address</label>
                    <input
                      type="text"
                      required
                      value={brandForm.address}
                      onChange={(e) => setBrandForm({ ...brandForm, address: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 mb-1">Tax / GST (%)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={brandForm.taxRatePercent}
                      onChange={(e) => setBrandForm({ ...brandForm, taxRatePercent: Number(e.target.value) })}
                      className="w-full px-3 py-2 text-sm font-mono border border-neutral-300 rounded-lg"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  style={{ backgroundColor: accentColor }}
                  className="px-5 py-2.5 text-sm font-semibold text-[#111315] rounded-lg hover:brightness-95"
                >
                  Save Brand Identity
                </button>
              </form>

              <div className="lg:col-span-6 space-y-6">
                <form
                  onSubmit={handleCreateBranch}
                  className="bg-white border border-neutral-200 rounded-xl p-6 space-y-3"
                >
                  <h3 className="text-xl font-display font-bold uppercase tracking-tight">
                    Register New Gym Branch
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      placeholder="Branch Name (e.g. London Soho)"
                      value={newBranch.name}
                      onChange={(e) => setNewBranch({ ...newBranch, name: e.target.value })}
                      className="px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                    />
                    <input
                      type="text"
                      required
                      placeholder="City"
                      value={newBranch.city}
                      onChange={(e) => setNewBranch({ ...newBranch, city: e.target.value })}
                      className="px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                    />
                  </div>
                  <input
                    type="text"
                    required
                    placeholder="Street Address"
                    value={newBranch.address}
                    onChange={(e) => setNewBranch({ ...newBranch, address: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      placeholder="Phone"
                      value={newBranch.phone}
                      onChange={(e) => setNewBranch({ ...newBranch, phone: e.target.value })}
                      className="px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Branch Manager Name"
                      value={newBranch.managerName}
                      onChange={(e) => setNewBranch({ ...newBranch, managerName: e.target.value })}
                      className="px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold bg-[#111315] text-white rounded-lg"
                  >
                    Add Branch Location
                  </button>
                </form>

                {/* Security Audit Trail */}
                <div className="bg-white border border-neutral-200 rounded-xl p-5">
                  <h3 className="text-lg font-display font-bold uppercase tracking-tight mb-3">
                    Recent Security &amp; Financial Audit Trail
                  </h3>
                  <div className="divide-y divide-neutral-200 max-h-56 overflow-y-auto text-xs">
                    {data.auditLogs.map((log) => (
                      <div key={log.id} className="py-2 flex items-center justify-between gap-2">
                        <div>
                          <span className="font-semibold text-[#111315]">{log.actorName}</span>{' '}
                          <span className="text-neutral-500">· {log.action} · {log.target}</span>
                        </div>
                        <span className="font-mono text-[11px] text-neutral-400 shrink-0">
                          {log.timestamp.slice(0, 10)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: AI GYM BUSINESS ANALYST */}
          {activeTab === 'ai-analyst' && (
            <div className="bg-white border border-neutral-200 rounded-xl p-6 sm:p-8 max-w-4xl">
              <p className="text-xs text-neutral-500">Authorized Tenant Intelligence · Reporting in USD ($)</p>
              <h3 className="text-3xl font-display font-bold uppercase tracking-tight mt-0.5">
                AI Gym Business Analyst
              </h3>
              <p className="text-sm text-neutral-600 mt-1.5">
                Query live multi-branch revenue, plan performance, trainer utilization, renewal rates, and member
                inactivity across your authorized club data.
              </p>

              <div className="mt-5 flex flex-wrap gap-2">
                {QUICK_AI_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    disabled={aiLoading}
                    onClick={() => handleAskAnalyst(q)}
                    className="px-3 py-1.5 text-xs font-medium bg-[#F5F5F0] hover:bg-neutral-200 border border-neutral-300 rounded-lg text-left transition-colors"
                  >
                    {q}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleAskAnalyst(aiQuestion);
                }}
                className="mt-5 flex gap-2"
              >
                <input
                  type="text"
                  value={aiQuestion}
                  onChange={(e) => setAiQuestion(e.target.value)}
                  placeholder="Ask about USD revenue, top trainers, inactive members, or renewal strategy..."
                  className="flex-1 px-4 py-2.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#111315]"
                />
                <button
                  type="submit"
                  disabled={aiLoading}
                  style={{ backgroundColor: accentColor }}
                  className="px-5 py-2.5 text-sm font-semibold text-[#111315] rounded-lg hover:brightness-95 inline-flex items-center gap-2 whitespace-nowrap shrink-0 disabled:opacity-60"
                >
                  <Send className="w-4 h-4" />
                  <span>{aiLoading ? 'Analyzing...' : 'Analyze'}</span>
                </button>
              </form>

              {aiError && (
                <div className="mt-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                  {aiError}
                </div>
              )}

              {aiAnalysis && (
                <div className="mt-6 rounded-xl bg-[#111315] text-[#F5F5F0] border border-white/10 p-5 space-y-5">
                  <div>
                    <p className="text-[11px] font-mono uppercase tracking-wider text-[#C6FF45]">
                      Executive Summary
                    </p>
                    <p className="mt-1.5 text-sm text-neutral-200 leading-relaxed">{aiAnalysis.summary}</p>
                  </div>

                  {aiAnalysis.keyMetrics.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {aiAnalysis.keyMetrics.map((metric) => (
                        <div
                          key={metric.label}
                          className="p-3 rounded-lg bg-[#202428] border border-white/10 min-w-0"
                        >
                          <p className="text-[11px] text-neutral-400 truncate">{metric.label}</p>
                          <p className="mt-1 text-base font-mono font-bold text-[#C6FF45] tabular-nums truncate">
                            {metric.value}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {aiAnalysis.table.columns.length > 0 && (
                    <div className="rounded-lg border border-white/10 overflow-hidden bg-[#181B1F]">
                      <div className="px-4 py-2.5 bg-[#202428] border-b border-white/10 flex items-center justify-between gap-2">
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-[#C6FF45]">
                          {aiAnalysis.table.title}
                        </h4>
                        <span className="text-[11px] font-mono text-neutral-400">
                          {aiAnalysis.table.rows.length} rows · scroll ↔ ↕
                        </span>
                      </div>
                      <div className="fitnex-scroll overflow-x-auto overflow-y-auto max-h-72">
                        <table className="w-full min-w-[620px] text-left text-xs border-collapse">
                          <thead className="sticky top-0 z-10 bg-[#202428] text-neutral-300 border-b border-white/10">
                            <tr>
                              {aiAnalysis.table.columns.map((col) => (
                                <th key={col} className="py-2.5 px-4 font-semibold whitespace-nowrap">
                                  {col}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/10">
                            {aiAnalysis.table.rows.map((row, rIdx) => (
                              <tr key={rIdx} className="hover:bg-white/5 transition-colors">
                                {row.map((cell, cIdx) => (
                                  <td
                                    key={cIdx}
                                    className={`py-2.5 px-4 whitespace-nowrap ${
                                      cIdx === 0 ? 'font-semibold text-white' : 'text-neutral-300'
                                    }`}
                                  >
                                    {cell}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {aiAnalysis.recommendations.length > 0 && (
                    <div className="rounded-lg border border-white/10 overflow-hidden bg-[#181B1F]">
                      <div className="px-4 py-2.5 bg-[#202428] border-b border-white/10 flex items-center justify-between gap-2">
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-[#C6FF45]">
                          Operational Recommendations
                        </h4>
                        <span className="text-[11px] font-mono text-neutral-400">
                          {aiAnalysis.recommendations.length} actions · scroll ↔ ↕
                        </span>
                      </div>
                      <div className="fitnex-scroll overflow-x-auto overflow-y-auto max-h-64">
                        <table className="w-full min-w-[680px] text-left text-xs border-collapse">
                          <thead className="sticky top-0 z-10 bg-[#202428] text-neutral-300 border-b border-white/10">
                            <tr>
                              <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Priority</th>
                              <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Initiative</th>
                              <th className="py-2.5 px-4 font-semibold">Recommended Action</th>
                              <th className="py-2.5 px-4 font-semibold">Expected Impact</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/10">
                            {aiAnalysis.recommendations.map((rec, idx) => (
                              <tr key={idx} className="hover:bg-white/5 transition-colors align-top">
                                <td className="py-2.5 px-4 whitespace-nowrap">
                                  <span
                                    className={`inline-block px-2 py-0.5 rounded font-mono text-[10px] font-bold uppercase ${
                                      rec.priority.toUpperCase() === 'HIGH'
                                        ? 'bg-[#C6FF45] text-[#111315]'
                                        : 'bg-white/10 text-neutral-200'
                                    }`}
                                  >
                                    {rec.priority}
                                  </span>
                                </td>
                                <td className="py-2.5 px-4 font-semibold text-white whitespace-nowrap">
                                  {rec.title}
                                </td>
                                <td className="py-2.5 px-4 text-neutral-300 leading-relaxed min-w-[240px]">
                                  {rec.action}
                                </td>
                                <td className="py-2.5 px-4 text-neutral-300 leading-relaxed min-w-[200px]">
                                  {rec.expectedImpact}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 7: STUDIO CLASS CREATOR & AUTOMATED NOTIFICATIONS */}
          {activeTab === 'classes-comms' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Studio Class Creator */}
                <form
                  onSubmit={handleCreateClass}
                  className="lg:col-span-5 bg-white border border-neutral-200 rounded-xl p-6 space-y-4"
                >
                  <div>
                    <h3 className="text-xl font-display font-bold uppercase tracking-tight">
                      Publish Group Fitness Class
                    </h3>
                    <p className="text-xs text-neutral-500 mt-0.5">
                      Classes sync live to the public timetable and member booking waitlist engine.
                    </p>
                  </div>

                  <input
                    type="text"
                    required
                    placeholder="Class Title (e.g. Olympic Lifting Foundations)"
                    value={newClass.title}
                    onChange={(e) => setNewClass({ ...newClass, title: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                  />

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-neutral-600 mb-1">Branch</label>
                      <select
                        value={newClass.branchId}
                        onChange={(e) => setNewClass({ ...newClass, branchId: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                      >
                        {data.branches.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-neutral-600 mb-1">Category</label>
                      <select
                        value={newClass.category}
                        onChange={(e) =>
                          setNewClass({ ...newClass, category: e.target.value as FitnessClass['category'] })
                        }
                        className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                      >
                        <option>HIIT</option>
                        <option>Strength Training</option>
                        <option>Yoga</option>
                        <option>Zumba</option>
                        <option>CrossFit</option>
                        <option>Pilates</option>
                        <option>Meditation</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-neutral-600 mb-1">Instructor</label>
                      <select
                        value={newClass.instructorId}
                        onChange={(e) => setNewClass({ ...newClass, instructorId: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                      >
                        {data.staff
                          .filter((s) => s.role === 'TRAINER' || s.role === 'DIETITIAN')
                          .map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.name}
                            </option>
                          ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-neutral-600 mb-1">Studio Room</label>
                      <input
                        type="text"
                        required
                        value={newClass.studioRoom}
                        onChange={(e) => setNewClass({ ...newClass, studioRoom: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-neutral-600 mb-1">Day</label>
                      <select
                        value={newClass.dayOfWeek}
                        onChange={(e) =>
                          setNewClass({ ...newClass, dayOfWeek: e.target.value as FitnessClass['dayOfWeek'] })
                        }
                        className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                      >
                        {(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const).map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-neutral-600 mb-1">Time (24h)</label>
                      <input
                        type="time"
                        required
                        value={newClass.time}
                        onChange={(e) => setNewClass({ ...newClass, time: e.target.value })}
                        className="w-full px-3 py-2 text-sm font-mono border border-neutral-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-neutral-600 mb-1">Capacity</label>
                      <input
                        type="number"
                        min={4}
                        max={60}
                        value={newClass.capacity}
                        onChange={(e) => setNewClass({ ...newClass, capacity: Number(e.target.value) })}
                        className="w-full px-3 py-2 text-sm font-mono border border-neutral-300 rounded-lg"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    style={{ backgroundColor: accentColor }}
                    className="w-full py-2.5 text-sm font-semibold text-[#111315] rounded-lg hover:brightness-95"
                  >
                    Publish Studio Class
                  </button>
                </form>

                {/* Active Class Roster */}
                <div className="lg:col-span-7 bg-white border border-neutral-200 rounded-xl overflow-hidden">
                  <div className="px-5 py-4 border-b border-neutral-200">
                    <h3 className="text-lg font-display font-bold uppercase tracking-tight">
                      Active Multi-Branch Class Schedule ({data.classes.length})
                    </h3>
                  </div>
                  <div className="overflow-x-auto max-h-96 overflow-y-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-[#F5F5F0] text-xs text-neutral-500 border-b border-neutral-200">
                        <tr>
                          <th className="py-2.5 px-4 font-medium">Class &amp; Studio</th>
                          <th className="py-2.5 px-4 font-medium">Coach</th>
                          <th className="py-2.5 px-4 font-medium">Slot</th>
                          <th className="py-2.5 px-4 font-medium text-right">Booked</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-200">
                        {data.classes.map((cls) => (
                          <tr key={cls.id}>
                            <td className="py-2.5 px-4">
                              <p className="font-semibold">{cls.title}</p>
                              <p className="text-xs text-neutral-500">
                                {cls.branchName} · {cls.studioRoom}
                              </p>
                            </td>
                            <td className="py-2.5 px-4 text-xs">{cls.instructorName}</td>
                            <td className="py-2.5 px-4 font-mono text-xs tabular-nums">
                              {cls.dayOfWeek} {cls.time}
                            </td>
                            <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums">
                              {cls.enrolledUserIds.length}/{cls.capacity}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Automated Notification Broadcast Engine */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <form
                  onSubmit={handleBroadcastNotification}
                  className="lg:col-span-5 bg-white border border-neutral-200 rounded-xl p-6 space-y-4"
                >
                  <div className="flex items-center gap-2">
                    <Bell className="w-4 h-4 text-[#111315]" />
                    <h3 className="text-xl font-display font-bold uppercase tracking-tight">
                      Notification &amp; WhatsApp Broadcast
                    </h3>
                  </div>
                  <p className="text-xs text-neutral-500">
                    Dispatch renewal alerts, inactivity reminders, or promotional broadcasts across channels.
                  </p>

                  <div className="grid grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-xs font-medium text-neutral-600 mb-1">Channel</label>
                      <select
                        value={broadcast.channel}
                        onChange={(e) =>
                          setBroadcast({ ...broadcast, channel: e.target.value as NotificationItem['channel'] })
                        }
                        className="w-full px-2.5 py-2 text-xs border border-neutral-300 rounded-lg"
                      >
                        <option value="WHATSAPP">WhatsApp</option>
                        <option value="EMAIL">Email</option>
                        <option value="SMS">SMS</option>
                        <option value="IN_APP">In-App</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-neutral-600 mb-1">Category</label>
                      <select
                        value={broadcast.category}
                        onChange={(e) =>
                          setBroadcast({ ...broadcast, category: e.target.value as NotificationItem['category'] })
                        }
                        className="w-full px-2.5 py-2 text-xs border border-neutral-300 rounded-lg"
                      >
                        <option value="PROMO">Promo</option>
                        <option value="RENEWAL">Renewal</option>
                        <option value="INACTIVITY">Inactivity</option>
                        <option value="APPOINTMENT">Appointment</option>
                        <option value="WORKOUT">Workout</option>
                        <option value="SYSTEM">System</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-neutral-600 mb-1">Audience</label>
                      <select
                        value={broadcast.recipientRole}
                        onChange={(e) =>
                          setBroadcast({
                            ...broadcast,
                            recipientRole: e.target.value as typeof broadcast.recipientRole,
                          })
                        }
                        className="w-full px-2.5 py-2 text-xs border border-neutral-300 rounded-lg"
                      >
                        <option value="ALL">All Users</option>
                        <option value="MEMBER">Members</option>
                        <option value="TRAINER">Trainers</option>
                        <option value="RECEPTIONIST">Reception</option>
                      </select>
                    </div>
                  </div>

                  <input
                    type="text"
                    required
                    placeholder="Notification Subject / Headline"
                    value={broadcast.title}
                    onChange={(e) => setBroadcast({ ...broadcast, title: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                  />

                  <textarea
                    rows={3}
                    required
                    placeholder="Write message copy (e.g. Renew your Annual Pro plan before Sunday with code PRO20 for 20% off USD pricing)."
                    value={broadcast.message}
                    onChange={(e) => setBroadcast({ ...broadcast, message: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                  />

                  <button
                    type="submit"
                    className="w-full py-2.5 text-sm font-semibold bg-[#111315] text-white rounded-lg hover:bg-[#202428]"
                  >
                    Dispatch Broadcast
                  </button>
                </form>

                <div className="lg:col-span-7 bg-white border border-neutral-200 rounded-xl overflow-hidden">
                  <div className="px-5 py-4 border-b border-neutral-200">
                    <h3 className="text-lg font-display font-bold uppercase tracking-tight">
                      Dispatched Notification History
                    </h3>
                  </div>
                  <div className="divide-y divide-neutral-200 max-h-80 overflow-y-auto text-sm">
                    {data.notifications.map((n) => (
                      <div key={n.id} className="px-5 py-3.5">
                        <div className="flex items-center justify-between gap-4">
                          <p className="font-semibold text-[#111315]">{n.title}</p>
                          <span className="font-mono text-[11px] text-neutral-500">
                            {n.channel} · {n.recipientRole}
                          </span>
                        </div>
                        <p className="text-xs text-neutral-600 mt-1">{n.message}</p>
                        <p className="text-[11px] font-mono text-neutral-400 mt-1">
                          {n.category} · {n.createdAt.slice(0, 10)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </WorkspaceShell>
  );
}
