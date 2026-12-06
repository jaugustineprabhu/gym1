import React, { useCallback, useEffect, useState } from 'react';
import { CreditCard, Printer, QrCode, UserPlus, Users } from 'lucide-react';
import { WorkspaceShell } from '../admin/WorkspaceShell';
import { apiRequest, formatUsd } from '../lib/api';
import { downloadReceptionLedgerPdf } from '../lib/pdfExport';
import type {
  Appointment,
  AttendanceRecord,
  Branch,
  LeadRecord,
  LeadStage,
  Membership,
  MembershipPlan,
  PaymentGateway,
  PaymentRecord,
  UserProfile,
} from '../shared/types';

interface ReceptionWorkspaceData {
  branches: Branch[];
  members: UserProfile[];
  trainers: UserProfile[];
  plans: MembershipPlan[];
  memberships: Membership[];
  attendance: AttendanceRecord[];
  appointments: Appointment[];
  payments: PaymentRecord[];
  leads: LeadRecord[];
}

interface ReceptionistPortalProps {
  brandName: string;
  accentColor: string;
  user: UserProfile;
  onBackToWebsite: () => void;
  onSignOut: () => void;
  onSwitchDemoRole: (role: 'SUPER_ADMIN' | 'GYM_OWNER' | 'RECEPTIONIST' | 'TRAINER' | 'MEMBER') => Promise<void>;
}

export function ReceptionistPortal({
  brandName,
  accentColor,
  user,
  onBackToWebsite,
  onSignOut,
  onSwitchDemoRole,
}: ReceptionistPortalProps) {
  const [activeTab, setActiveTab] = useState('checkin');
  const [data, setData] = useState<ReceptionWorkspaceData | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Check-in form
  const [memberCode, setMemberCode] = useState('FNX-MEM-1042');
  const [checkinBranch, setCheckinBranch] = useState('br_manhattan');

  // Walk-in registration form
  const [walkName, setWalkName] = useState('');
  const [walkEmail, setWalkEmail] = useState('');
  const [walkPhone, setWalkPhone] = useState('');

  // Front-desk payment collection form
  const [saleMemberId, setSaleMemberId] = useState('');
  const [salePlanId, setSalePlanId] = useState('');
  const [saleGateway, setSaleGateway] = useState<PaymentGateway>('OFFLINE_CASH');

  const loadWorkspace = useCallback(async () => {
    const res = await apiRequest<ReceptionWorkspaceData>('/api/reception/workspace');
    setData(res);
    if (!saleMemberId && res.members[0]) setSaleMemberId(res.members[0].id);
    if (!salePlanId && res.plans[0]) setSalePlanId(res.plans[0].id);
  }, [saleMemberId, salePlanId]);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }

  async function handleCheckIn(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await apiRequest<{ record: AttendanceRecord }>('/api/attendance/checkin', {
        method: 'POST',
        body: JSON.stringify({ memberCode, branchId: checkinBranch, method: 'QR_SCAN' }),
      });
      notify(
        res.record.membershipValid
          ? `${res.record.userName} checked in — Active membership verified.`
          : `${res.record.userName} checked in — WARNING: Expired membership, collect renewal.`
      );
      await loadWorkspace();
    } catch (err) {
      notify((err as Error).message);
    }
  }

  async function handleCheckOut(id: string) {
    await apiRequest(`/api/attendance/${id}/checkout`, { method: 'POST' });
    notify('Member checked out; live occupancy updated.');
    await loadWorkspace();
  }

  async function handleWalkIn(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await apiRequest<{ member: UserProfile }>('/api/reception/walkin-member', {
        method: 'POST',
        body: JSON.stringify({
          name: walkName,
          email: walkEmail,
          phone: walkPhone,
          branchId: checkinBranch,
        }),
      });
      notify(`Registered ${res.member.name} (${res.member.memberCode}).`);
      setWalkName('');
      setWalkEmail('');
      setWalkPhone('');
      await loadWorkspace();
    } catch (err) {
      notify((err as Error).message);
    }
  }

  async function handleDeskPayment(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await apiRequest<{ payment: PaymentRecord }>('/api/memberships/checkout', {
        method: 'POST',
        body: JSON.stringify({
          planId: salePlanId,
          targetUserId: saleMemberId,
          branchId: checkinBranch,
          gateway: saleGateway,
        }),
      });
      notify(`Collected ${formatUsd(res.payment.totalUsd)} (${res.payment.invoiceNumber}). Membership activated.`);
      await loadWorkspace();
    } catch (err) {
      notify((err as Error).message);
    }
  }

  async function handleAdvanceLead(leadId: string, stage: LeadStage) {
    await apiRequest(`/api/crm/leads/${leadId}`, {
      method: 'PATCH',
      body: JSON.stringify({ stage }),
    });
    notify(`Enquiry status updated to ${stage}.`);
    await loadWorkspace();
  }

  const navItems = [
    { id: 'checkin', label: 'QR Check-In Desk', icon: <QrCode className="w-4 h-4" /> },
    { id: 'walkin', label: 'Walk-In & Sales', icon: <UserPlus className="w-4 h-4" /> },
    { id: 'payments', label: 'Daily Cash & Invoices', icon: <CreditCard className="w-4 h-4" /> },
    { id: 'enquiries', label: 'Enquiry Queue', icon: <Users className="w-4 h-4" /> },
  ];

  const todayCashTotal = (data?.payments || [])
    .filter((p) => p.status === 'VERIFIED')
    .reduce((sum, p) => sum + p.totalUsd, 0);

  return (
    <WorkspaceShell
      brandName={brandName}
      accentColor={accentColor}
      portalLabel="Receptionist Front Desk"
      user={user}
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
        <div className="h-40 bg-white border border-neutral-200 rounded-xl animate-pulse" />
      ) : (
        <>
          {activeTab === 'checkin' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form
                onSubmit={handleCheckIn}
                className="lg:col-span-5 bg-white border border-neutral-200 rounded-xl p-6 space-y-4"
              >
                <h3 className="text-2xl font-display font-bold uppercase tracking-tight">
                  Member QR / ID Check-In
                </h3>
                <p className="text-xs text-neutral-500">
                  Verifies active membership status automatically and updates real-time branch occupancy.
                </p>

                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">
                    Member ID or Email (Try FNX-MEM-1042 or FNX-MEM-1046)
                  </label>
                  <input
                    type="text"
                    required
                    value={memberCode}
                    onChange={(e) => setMemberCode(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm font-mono border border-neutral-300 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">Club Branch</label>
                  <select
                    value={checkinBranch}
                    onChange={(e) => setCheckinBranch(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg"
                  >
                    {data.branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} ({b.currentOccupancy}/{b.maxCapacity} inside)
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="submit"
                  style={{ backgroundColor: accentColor }}
                  className="w-full py-2.5 px-4 text-sm font-semibold text-[#111315] rounded-lg hover:brightness-95"
                >
                  Verify &amp; Check In
                </button>
              </form>

              <div className="lg:col-span-7 bg-white border border-neutral-200 rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between">
                  <h3 className="text-lg font-display font-bold uppercase tracking-tight">
                    Today’s Attendance Log
                  </h3>
                  <span className="font-mono text-xs text-neutral-500 tabular-nums">
                    {data.attendance.length} recent entries
                  </span>
                </div>
                <div className="divide-y divide-neutral-200 max-h-96 overflow-y-auto">
                  {data.attendance.map((att) => (
                    <div key={att.id} className="px-5 py-3 flex items-center justify-between gap-4 text-sm">
                      <div>
                        <p className="font-semibold text-[#111315]">
                          {att.userName}{' '}
                          <span className="font-mono text-xs font-normal text-neutral-500">· {att.memberCode}</span>
                        </p>
                        <p className="text-xs text-neutral-500">
                          {att.branchName} · {att.method} ·{' '}
                          <span className={att.membershipValid ? 'text-emerald-700 font-medium' : 'text-red-700 font-medium'}>
                            {att.membershipValid ? 'Valid Pass' : 'Expired Pass'}
                          </span>
                        </p>
                      </div>
                      {att.checkOutTime ? (
                        <span className="text-xs font-mono text-neutral-400">Checked Out</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleCheckOut(att.id)}
                          className="px-3 py-1 text-xs font-medium border border-neutral-300 rounded-md hover:bg-neutral-100"
                        >
                          Check Out
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'walkin' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <form onSubmit={handleWalkIn} className="bg-white border border-neutral-200 rounded-xl p-6 space-y-4">
                <h3 className="text-2xl font-display font-bold uppercase tracking-tight">
                  Walk-In Member Registration
                </h3>
                <input
                  type="text"
                  required
                  placeholder="Full Name"
                  value={walkName}
                  onChange={(e) => setWalkName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg"
                />
                <input
                  type="email"
                  required
                  placeholder="Email Address"
                  value={walkEmail}
                  onChange={(e) => setWalkEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg"
                />
                <input
                  type="tel"
                  required
                  placeholder="Mobile Number"
                  value={walkPhone}
                  onChange={(e) => setWalkPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg"
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 text-sm font-semibold bg-[#111315] text-white rounded-lg"
                >
                  Issue Member ID
                </button>
              </form>

              <form onSubmit={handleDeskPayment} className="bg-white border border-neutral-200 rounded-xl p-6 space-y-4">
                <h3 className="text-2xl font-display font-bold uppercase tracking-tight">
                  Desk Membership Sale &amp; Collection (USD)
                </h3>
                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">Member</label>
                  <select
                    value={saleMemberId}
                    onChange={(e) => setSaleMemberId(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg"
                  >
                    {data.members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.memberCode})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">Membership Plan</label>
                  <select
                    value={salePlanId}
                    onChange={(e) => setSalePlanId(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg"
                  >
                    {data.plans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} — {formatUsd(p.priceUsd)} USD
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">Collection Method</label>
                  <select
                    value={saleGateway}
                    onChange={(e) => setSaleGateway(e.target.value as PaymentGateway)}
                    className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg"
                  >
                    <option value="OFFLINE_CASH">Authorized Offline Cash (USD)</option>
                    <option value="CARD_TERMINAL">Front-Desk Card Terminal (USD)</option>
                    <option value="STRIPE">Stripe Payment Link (USD)</option>
                    <option value="RAZORPAY">Razorpay UPI (INR → USD)</option>
                  </select>
                </div>
                <button
                  type="submit"
                  style={{ backgroundColor: accentColor }}
                  className="w-full py-2.5 text-sm font-semibold text-[#111315] rounded-lg"
                >
                  Verify Collection &amp; Activate Membership
                </button>
              </form>
            </div>
          )}

          {activeTab === 'payments' && (
            <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-display font-bold uppercase tracking-tight">
                    Desk Receipts &amp; Daily Collection
                  </h3>
                  <p className="text-xs text-neutral-500">
                    Verified ledger total: <span className="font-mono font-semibold text-[#111315]">{formatUsd(todayCashTotal)} USD</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    downloadReceptionLedgerPdf({
                      brandName,
                      staffName: user.name,
                      todayTotalUsd: todayCashTotal,
                      payments: data.payments,
                    });
                    notify('Front-desk USD ledger PDF downloaded.');
                  }}
                  className="px-3.5 py-1.5 text-xs font-medium border border-neutral-300 rounded-lg hover:bg-neutral-100 inline-flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Download PDF</span>
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] text-left text-sm">
                  <thead className="bg-[#F5F5F0] text-xs text-neutral-500 border-b border-neutral-200">
                    <tr>
                      <th className="py-3 px-4 sm:px-5 font-medium whitespace-nowrap">Invoice</th>
                      <th className="py-3 px-4 sm:px-5 font-medium">Member</th>
                      <th className="py-3 px-4 sm:px-5 font-medium whitespace-nowrap">Method</th>
                      <th className="py-3 px-4 sm:px-5 font-medium text-right whitespace-nowrap">Amount (USD)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200">
                    {data.payments.map((p) => (
                      <tr key={p.id}>
                        <td className="py-3 px-4 sm:px-5 font-mono text-xs whitespace-nowrap">{p.invoiceNumber}</td>
                        <td className="py-3 px-4 sm:px-5">
                          <p className="font-medium whitespace-nowrap">{p.userName}</p>
                          <p className="text-xs text-neutral-500">{p.description}</p>
                        </td>
                        <td className="py-3 px-4 sm:px-5 font-mono text-xs whitespace-nowrap">{p.gateway}</td>
                        <td className="py-3 px-4 sm:px-5 text-right font-mono font-semibold tabular-nums whitespace-nowrap">
                          {formatUsd(p.totalUsd)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'enquiries' && (
            <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-neutral-200">
                <h3 className="text-lg font-display font-bold uppercase tracking-tight">
                  Active Enquiries &amp; Free Trial Visitors
                </h3>
              </div>
              <div className="divide-y divide-neutral-200">
                {data.leads.map((l) => (
                  <div key={l.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold">{l.name}</p>
                      <p className="text-xs text-neutral-500">
                        {l.email} · {l.phone} · {l.source} · {l.goal}
                      </p>
                    </div>
                    <select
                      value={l.stage}
                      onChange={(e) => handleAdvanceLead(l.id, e.target.value as LeadStage)}
                      className="px-3 py-1.5 text-xs font-medium border border-neutral-300 rounded-md bg-white w-fit"
                    >
                      {(['New Enquiry', 'Contacted', 'Gym Visit Scheduled', 'Free Trial', 'Membership Purchased', 'Lost'] as LeadStage[]).map(
                        (st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        )
                      )}
                    </select>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </WorkspaceShell>
  );
}
