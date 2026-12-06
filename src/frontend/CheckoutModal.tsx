import React, { useState } from 'react';
import { X, CheckCircle2, CreditCard, Printer } from 'lucide-react';
import { apiRequest, formatUsd } from '../lib/api';
import { downloadInvoiceReceiptPdf } from '../lib/pdfExport';
import type { Branch, Membership, MembershipPlan, PaymentGateway, PaymentRecord, UserProfile } from '../shared/types';

interface CheckoutModalProps {
  plan: MembershipPlan | null;
  branches: Branch[];
  taxRatePercent: number;
  user: UserProfile | null;
  accentColor: string;
  onClose: () => void;
  onNeedAuth: () => void;
  onSuccess: (payment: PaymentRecord, membership: Membership) => void;
}

const INR_PER_USD = 84.0;

export function CheckoutModal({
  plan,
  branches,
  taxRatePercent,
  user,
  accentColor,
  onClose,
  onNeedAuth,
  onSuccess,
}: CheckoutModalProps) {
  const [branchId, setBranchId] = useState(branches[0]?.id || 'br_manhattan');
  const [gateway, setGateway] = useState<PaymentGateway>('STRIPE');
  const [couponCode, setCouponCode] = useState('');
  const [discountPercent, setDiscountPercent] = useState(0);
  const [couponMessage, setCouponMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<{ payment: PaymentRecord; membership: Membership } | null>(null);

  if (!plan) return null;

  const baseUsd = plan.priceUsd + plan.joiningFeeUsd;
  const discountUsd = Number(((baseUsd * discountPercent) / 100).toFixed(2));
  const taxableUsd = Math.max(0, baseUsd - discountUsd);
  const taxUsd = Number(((taxableUsd * taxRatePercent) / 100).toFixed(2));
  const totalUsd = Number((taxableUsd + taxUsd).toFixed(2));
  const isInr = gateway === 'RAZORPAY' || gateway === 'CASHFREE';
  const totalInr = Number((totalUsd * INR_PER_USD).toFixed(2));

  function applyCoupon() {
    const code = couponCode.trim().toUpperCase();
    if (code === 'FITNEX15') {
      setDiscountPercent(15);
      setCouponMessage('FITNEX15 applied — 15% savings.');
    } else if (code === 'WELCOME10') {
      setDiscountPercent(10);
      setCouponMessage('WELCOME10 applied — 10% savings.');
    } else if (code === 'CORP20') {
      setDiscountPercent(20);
      setCouponMessage('CORP20 applied — 20% corporate credit.');
    } else {
      setDiscountPercent(0);
      setCouponMessage('Invalid promo code. Try FITNEX15 or WELCOME10.');
    }
  }

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      onNeedAuth();
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res = await apiRequest<{ payment: PaymentRecord; membership: Membership }>('/api/memberships/checkout', {
        method: 'POST',
        body: JSON.stringify({
          planId: plan!.id,
          branchId,
          gateway,
          couponCode: discountPercent > 0 ? couponCode.trim().toUpperCase() : undefined,
        }),
      });
      setReceipt(res);
      onSuccess(res.payment, res.membership);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#111315]/75 backdrop-blur-sm">
      <div className="flex min-h-full items-start sm:items-center justify-center p-3 sm:p-4">
        <div className="w-full max-w-lg my-2 sm:my-4 bg-white text-[#111315] rounded-xl border border-neutral-200 shadow-2xl overflow-hidden">
          <div className="flex items-center justify-between gap-3 px-5 sm:px-6 py-4 border-b border-neutral-200 bg-[#F5F5F0]">
            <div className="min-w-0">
              <p className="text-xs text-neutral-500">USD Billing & Verification</p>
              <h3 className="text-xl sm:text-2xl font-display font-bold uppercase tracking-tight truncate">
                {receipt ? 'Payment Verified' : plan.name}
              </h3>
            </div>
            <button
              onClick={onClose}
              aria-label="Close checkout"
              className="p-2 rounded-lg text-neutral-500 hover:bg-neutral-200/70 shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

        {receipt ? (
          <div className="p-6 space-y-5">
            <div className="flex items-start gap-3 p-4 rounded-lg bg-emerald-50 border border-emerald-200">
              <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-emerald-900">
                  Membership Activated — {receipt.membership.planName}
                </p>
                <p className="text-xs text-emerald-800 mt-0.5">
                  Invoice {receipt.payment.invoiceNumber} verified via {receipt.payment.gateway}. Active through{' '}
                  {receipt.membership.endDate}.
                </p>
              </div>
            </div>

            <div className="border border-neutral-200 rounded-lg divide-y divide-neutral-200 text-sm">
              <div className="flex justify-between px-4 py-2.5">
                <span className="text-neutral-500">Member</span>
                <span className="font-medium">{receipt.payment.userName}</span>
              </div>
              <div className="flex justify-between px-4 py-2.5">
                <span className="text-neutral-500">Reporting Total (USD)</span>
                <span className="font-mono font-semibold tabular-nums">{formatUsd(receipt.payment.totalUsd)}</span>
              </div>
              {receipt.payment.transactionCurrency === 'INR' && (
                <div className="flex justify-between px-4 py-2.5 bg-neutral-50">
                  <span className="text-neutral-500">Gateway Charge (INR @ ₹{INR_PER_USD}/USD)</span>
                  <span className="font-mono font-semibold tabular-nums">
                    ₹{receipt.payment.transactionAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </span>
                </div>
              )}
              <div className="flex justify-between px-4 py-2.5">
                <span className="text-neutral-500">Valid Window</span>
                <span className="font-mono text-xs tabular-nums">
                  {receipt.membership.startDate} to {receipt.membership.endDate}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() =>
                  downloadInvoiceReceiptPdf({
                    payment: receipt.payment,
                    membership: receipt.membership,
                    inrPerUsd: INR_PER_USD,
                  })
                }
                className="flex-1 py-2.5 px-4 text-sm font-medium border border-neutral-300 rounded-lg hover:bg-neutral-50 flex items-center justify-center gap-2"
              >
                <Printer className="w-4 h-4" />
                <span>Download Invoice PDF</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                style={{ backgroundColor: accentColor }}
                className="flex-1 py-2.5 px-4 text-sm font-semibold text-[#111315] rounded-lg hover:brightness-95"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleCheckout} className="p-6 space-y-4">
            {!user && (
              <div className="p-3.5 rounded-lg bg-[#111315] text-[#F5F5F0] text-xs flex items-center justify-between gap-3">
                <span>Sign in or launch Demo Member account to activate your membership.</span>
                <button
                  type="button"
                  onClick={onNeedAuth}
                  style={{ backgroundColor: accentColor }}
                  className="px-3 py-1.5 text-xs font-semibold text-[#111315] rounded-md whitespace-nowrap shrink-0"
                >
                  Sign In
                </button>
              </div>
            )}

            {error && (
              <div className="px-3.5 py-2.5 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-neutral-600 mb-1">Home Club Branch</label>
              <select
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#111315]"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} — {b.city}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-600 mb-1.5">Payment Gateway</label>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'STRIPE', label: 'Stripe Card (USD)' },
                    { id: 'PAYPAL', label: 'PayPal (USD)' },
                    { id: 'RAZORPAY', label: 'Razorpay UPI (INR)' },
                    { id: 'CASHFREE', label: 'Cashfree NetBank (INR)' },
                  ] as const
                ).map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setGateway(g.id)}
                    className={`px-3 py-2 text-xs font-medium rounded-lg border text-left transition-colors ${
                      gateway === g.id
                        ? 'border-[#111315] bg-[#111315] text-white'
                        : 'border-neutral-300 text-neutral-700 hover:border-neutral-400'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-600 mb-1">Promo Coupon (Try FITNEX15)</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  placeholder="FITNEX15"
                  className="flex-1 px-3.5 py-2 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#111315]"
                />
                <button
                  type="button"
                  onClick={applyCoupon}
                  className="px-4 py-2 text-xs font-semibold border border-neutral-300 rounded-lg hover:bg-neutral-100 whitespace-nowrap shrink-0"
                >
                  Apply
                </button>
              </div>
              {couponMessage && <p className="text-xs text-neutral-600 mt-1">{couponMessage}</p>}
            </div>

            <div className="border-t border-b border-neutral-200 py-3 space-y-1.5 text-sm">
              <div className="flex justify-between text-neutral-600">
                <span>Plan Fee + Joining Fee</span>
                <span className="font-mono tabular-nums">{formatUsd(baseUsd)}</span>
              </div>
              {discountUsd > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Promo Discount ({discountPercent}%)</span>
                  <span className="font-mono tabular-nums">-{formatUsd(discountUsd)}</span>
                </div>
              )}
              <div className="flex justify-between text-neutral-600">
                <span>Tax / GST ({taxRatePercent}%)</span>
                <span className="font-mono tabular-nums">{formatUsd(taxUsd)}</span>
              </div>
              <div className="flex justify-between font-semibold text-base pt-1.5 border-t border-neutral-200">
                <span>Total Due (USD)</span>
                <span className="font-mono tabular-nums">{formatUsd(totalUsd)}</span>
              </div>
              {isInr && (
                <p className="text-xs text-neutral-500 pt-1">
                  Processed in INR: <span className="font-mono font-medium">₹{totalInr.toLocaleString('en-IN')}</span>{' '}
                  (FX rate 1 USD = ₹{INR_PER_USD.toFixed(2)}; ledger reports in USD).
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              style={{ backgroundColor: accentColor }}
              className="w-full py-2.5 px-4 text-sm font-semibold text-[#111315] rounded-lg hover:brightness-95 transition-all flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <CreditCard className="w-4 h-4" />
              <span>{loading ? 'Verifying Payment...' : `Pay ${formatUsd(totalUsd)} & Activate`}</span>
            </button>
          </form>
        )}
        </div>
      </div>
    </div>
  );
}
