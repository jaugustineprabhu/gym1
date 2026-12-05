import React, { useState } from 'react';
import {
  ArrowRight,
  Award,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  CreditCard,
  Gift,
  Globe,
  ShieldCheck,
} from 'lucide-react';
import { FITNEX_IMAGES, SafeImage } from '../assets';
import { formatUsd } from '../../lib/api';
import {
  FAQS,
  PLAN_COMPARISON_ROWS,
  TRANSFORMATIONS,
  type PublicPageId,
} from '../siteData';
import type { PublicBootstrapData } from '../PublicWebsite';
import type { MembershipPlan, UserProfile } from '../../shared/types';

interface MembershipsPageProps {
  data: PublicBootstrapData;
  accent: string;
  onNavigate: (page: PublicPageId) => void;
  onSelectPlan: (plan: MembershipPlan) => void;
  planFilter: string;
  setPlanFilter: (v: string) => void;
  copiedCoupon: string | null;
  handleCopyCoupon: (code: string) => void;
  openFaq: number | null;
  setOpenFaq: (v: number | null) => void;
}

/* ============================================================================
 * MEMBERSHIPS PAGE — 6 DISTINCT SECTIONS
 * ============================================================================ */
export function MembershipsPage({
  data,
  accent,
  onNavigate,
  onSelectPlan,
  planFilter,
  setPlanFilter,
  copiedCoupon,
  handleCopyCoupon,
  openFaq,
  setOpenFaq,
}: MembershipsPageProps) {
  const { plans, coupons, brand } = data;
  const filteredPlans = plans.filter((p) => planFilter === 'All' || p.category === planFilter);

  return (
    <>
      {/* MEMBERSHIPS SECTION 1: HERO & USD TRANSPARENCY HEADER */}
      <section className="bg-[#111315] text-[#F5F5F0] py-20 border-b border-white/10">
        <div className="max-w-[1360px] mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-8">
            <p className="text-xs font-medium text-neutral-400 mb-3">
              Memberships · Default Currency USD ($) · Instant Digital Passport
            </p>
            <h1
              className="font-display font-bold uppercase tracking-tight text-white leading-[0.98] text-balance"
              style={{ fontSize: 'clamp(2.75rem, 5vw, 4.5rem)' }}
            >
              Transparent USD Plans With Zero Desk Paperwork
            </h1>
            <p className="mt-4 text-base text-neutral-300 max-w-2xl leading-relaxed">
              Activate your digital QR membership immediately after verified checkout. Freeze, upgrade, or add personal
              training blocks directly from your Member Portal.
            </p>
          </div>
          <div className="lg:col-span-4 lg:text-right">
            <p className="font-mono text-xs text-neutral-400">TAX / GST RATE APPLIED AT CHECKOUT</p>
            <p className="font-mono text-2xl font-semibold text-[#C6FF45] tabular-nums mt-1">
              {brand.taxRatePercent}% Transparent Invoice
            </p>
          </div>
        </div>
      </section>

      {/* MEMBERSHIPS SECTION 2: INTERACTIVE PLAN SELECTOR & CARDS */}
      <section className="bg-[#111315] text-[#F5F5F0] py-16 pb-24">
        <div className="max-w-[1360px] mx-auto px-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-10">
            <p className="text-xs font-medium text-neutral-400">02 · Choose Your Billing Category</p>
            <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#202428] rounded-lg border border-white/10 w-fit">
              {['All', 'Monthly', 'Annual', 'Student', 'Couple'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setPlanFilter(cat)}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    planFilter === cat ? 'bg-white text-[#111315]' : 'text-neutral-300 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredPlans.map((plan) => (
              <div
                key={plan.id}
                className={`rounded-xl p-7 flex flex-col justify-between border transition-colors ${
                  plan.featured
                    ? 'bg-[#202428] border-[#C6FF45]/60'
                    : 'bg-[#171A1D] border-white/10 hover:border-white/25'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-neutral-400">
                    <span>
                      {plan.category} · {plan.durationDays} days
                    </span>
                    {plan.featured && (
                      <span style={{ color: accent }} className="font-semibold">
                        Most Popular
                      </span>
                    )}
                  </div>
                  <h2 className="text-2xl font-display font-bold uppercase tracking-tight text-white mt-2">
                    {plan.name}
                  </h2>
                  <p className="text-xs text-neutral-400 mt-1">{plan.audience}</p>
                  <div className="mt-6 pb-6 border-b border-white/10 flex items-baseline gap-2">
                    <span className="font-mono text-4xl font-semibold text-white tabular-nums">
                      {formatUsd(plan.priceUsd)}
                    </span>
                    <span className="text-xs text-neutral-400">
                      USD / {plan.durationDays >= 365 ? 'year' : 'month'}
                    </span>
                  </div>
                  <div className="mt-4 flex items-center justify-between text-xs text-neutral-400 font-mono">
                    <span>Joining fee: {plan.joiningFeeUsd === 0 ? '$0' : formatUsd(plan.joiningFeeUsd)}</span>
                    <span>PT sessions: {plan.ptSessionsIncluded}/cycle</span>
                  </div>
                  <ul className="mt-5 space-y-2.5 text-sm text-neutral-200">
                    {plan.benefits.map((b) => (
                      <li key={b} className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 text-[#C6FF45] shrink-0 mt-0.5" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectPlan(plan)}
                  style={plan.featured ? { backgroundColor: accent } : undefined}
                  className={`mt-8 w-full py-2.5 px-4 text-sm font-semibold rounded-lg transition-all ${
                    plan.featured
                      ? 'text-[#111315] hover:brightness-95'
                      : 'bg-white text-[#111315] hover:bg-neutral-200'
                  }`}
                >
                  Activate {plan.name}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* MEMBERSHIPS SECTION 3: FULL TIER COMPARISON MATRIX */}
      <section className="max-w-[1360px] mx-auto px-6 py-20 sm:py-24">
        <p className="text-xs font-medium text-neutral-500">03 · Side-by-Side Comparison</p>
        <h2 className="text-4xl font-display font-bold uppercase tracking-tight mt-1 mb-8">
          Compare Access, Classes, Coaching &amp; Recovery Perks
        </h2>
        <div className="overflow-x-auto bg-white border border-neutral-200 rounded-xl">
          <table className="w-full text-left text-sm border-collapse">
            <thead className="bg-[#F5F5F0] text-xs text-neutral-500 border-b border-neutral-200">
              <tr>
                <th className="py-3.5 px-5 font-medium">Club Entitlement</th>
                <th className="py-3.5 px-5 font-medium">Basic ($49)</th>
                <th className="py-3.5 px-5 font-medium">Standard ($79)</th>
                <th className="py-3.5 px-5 font-medium">Premium ($129)</th>
                <th className="py-3.5 px-5 font-medium">Annual Pro ($999)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {PLAN_COMPARISON_ROWS.map((r) => (
                <tr key={r.feature} className="hover:bg-neutral-50">
                  <td className="py-4 px-5 font-semibold text-[#111315]">{r.feature}</td>
                  <td className="py-4 px-5 text-xs text-neutral-600">{r.basic}</td>
                  <td className="py-4 px-5 text-xs text-neutral-700">{r.standard}</td>
                  <td className="py-4 px-5 text-xs font-medium text-[#111315]">{r.premium}</td>
                  <td className="py-4 px-5 text-xs font-semibold text-[#111315]">{r.annual}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* MEMBERSHIPS SECTION 4: MULTI-CURRENCY BILLING, CORPORATE & STUDENT PASSES */}
      <section className="bg-white border-y border-neutral-200 py-20 sm:py-24">
        <div className="max-w-[1360px] mx-auto px-6">
          <p className="text-xs font-medium text-neutral-500">04 · Global Payments &amp; Group Programs</p>
          <h2 className="text-4xl font-display font-bold uppercase tracking-tight mt-1 mb-10">
            Flexible Billing for Individuals, Students &amp; Corporate Teams
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 bg-[#F5F5F0] border border-neutral-200 rounded-xl space-y-2.5">
              <CreditCard className="w-5 h-5 text-[#111315]" />
              <h3 className="text-xl font-display font-bold uppercase tracking-tight">USD + Explicit INR FX</h3>
              <p className="text-sm text-neutral-600 leading-relaxed">
                Pay via Stripe or PayPal directly in USD ($), or settle via Razorpay / Cashfree in INR with live
                exchange rate transparency printed on every invoice.
              </p>
            </div>
            <div className="p-6 bg-[#F5F5F0] border border-neutral-200 rounded-xl space-y-2.5">
              <Globe className="w-5 h-5 text-[#111315]" />
              <h3 className="text-xl font-display font-bold uppercase tracking-tight">Corporate Wellness</h3>
              <p className="text-sm text-neutral-600 leading-relaxed">
                Consolidated quarterly USD invoicing for teams of 10+, dedicated executive onboarding, and branch
                utilization summaries for HR wellness stipends.
              </p>
            </div>
            <div className="p-6 bg-[#F5F5F0] border border-neutral-200 rounded-xl space-y-2.5">
              <ShieldCheck className="w-5 h-5 text-[#111315]" />
              <h3 className="text-xl font-display font-bold uppercase tracking-tight">Verified Student &amp; Couple</h3>
              <p className="text-sm text-neutral-600 leading-relaxed">
                Full university ID discounts starting at $39/month and shared Couple / Family memberships with zero
                joining fees and unified loyalty points.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* MEMBERSHIPS SECTION 5: PROMO OFFERS, REFERRALS & LOYALTY REWARDS */}
      <section className="max-w-[1360px] mx-auto px-6 py-20 sm:py-24">
        <div className="bg-[#111315] text-[#F5F5F0] rounded-xl p-8 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-3">
            <div className="flex items-center gap-2 text-[#C6FF45]">
              <Gift className="w-4 h-4" />
              <p className="text-xs font-medium">05 · Active Coupons &amp; Loyalty Perks</p>
            </div>
            <h2 className="text-3xl sm:text-4xl font-display font-bold uppercase tracking-tight text-white">
              Unlock Verified Discounts &amp; Earn 200 Pts Per Referral
            </h2>
            <p className="text-sm text-neutral-300 leading-relaxed">
              Every verified USD payment earns 2× loyalty points redeemable for PT sessions, protein shakes, and guest
              passes inside the Member Portal.
            </p>
          </div>
          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {coupons.map((c) => (
              <button
                key={c.code}
                type="button"
                onClick={() => handleCopyCoupon(c.code)}
                className="p-4 rounded-xl bg-[#202428] border border-white/15 hover:border-[#C6FF45]/70 text-left transition-colors"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-base font-semibold text-white">{c.code}</span>
                  <span className="font-mono text-xs font-semibold text-[#C6FF45]">{c.discountPercent}% OFF</span>
                </div>
                <p className="text-xs text-neutral-400 mt-1.5">{c.description}</p>
                <p className="text-[11px] font-mono text-neutral-300 mt-3 inline-flex items-center gap-1.5">
                  <Copy className="w-3 h-3" />
                  <span>{copiedCoupon === c.code ? 'Copied to clipboard' : 'Click to copy code'}</span>
                </p>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* MEMBERSHIPS SECTION 6: BILLING FAQ & FREE TRIAL CTA */}
      <section className="bg-white border-t border-neutral-200 py-20 sm:py-24">
        <div className="max-w-[1360px] mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-7">
            <p className="text-xs font-medium text-neutral-500">06 · Membership Policies</p>
            <h2 className="text-4xl font-display font-bold uppercase tracking-tight mt-1 mb-6">
              Billing, Freeze &amp; Upgrade Questions
            </h2>
            <div className="divide-y divide-neutral-300/80 border-t border-b border-neutral-300/80">
              {FAQS.map((item, i) => (
                <div key={item.q} className="py-4">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(openFaq === i ? null : i)}
                    className="w-full flex items-center justify-between gap-4 text-left"
                  >
                    <span className="text-sm font-semibold text-[#111315]">{item.q}</span>
                    {openFaq === i ? (
                      <ChevronUp className="w-4 h-4 text-neutral-500 shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-neutral-500 shrink-0" />
                    )}
                  </button>
                  {openFaq === i && (
                    <p className="mt-2.5 text-sm text-neutral-600 leading-relaxed">{item.a}</p>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#F5F5F0] border border-neutral-200 rounded-xl p-7 space-y-4">
            <h3 className="text-2xl font-display font-bold uppercase tracking-tight">
              Not Sure Which Tier Fits Your Schedule?
            </h3>
            <p className="text-sm text-neutral-600 leading-relaxed">
              Book a complimentary day pass and 20-minute club tour with our concierge desk before committing to a
              membership.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('contact')}
              style={{ backgroundColor: accent }}
              className="w-full py-3 text-sm font-semibold text-[#111315] rounded-lg hover:brightness-95 inline-flex items-center justify-center gap-2"
            >
              <span>Book Free Trial Pass</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>
    </>
  );
}

interface TrainersPageProps {
  data: PublicBootstrapData;
  user: UserProfile | null;
  accent: string;
  onNavigate: (page: PublicPageId) => void;
  onOpenAuth: () => void;
  onOpenWorkspace: () => void;
}

/* ============================================================================
 * TRAINERS PAGE — 6 DISTINCT SECTIONS
 * ============================================================================ */
export function TrainersPage({
  data,
  user,
  accent,
  onNavigate,
  onOpenAuth,
  onOpenWorkspace,
}: TrainersPageProps) {
  const { trainers } = data;
  const [roleFilter, setRoleFilter] = useState<'ALL' | 'TRAINER' | 'DIETITIAN'>('ALL');
  const filteredTrainers = trainers.filter((t) => roleFilter === 'ALL' || t.role === roleFilter);

  return (
    <>
      {/* TRAINERS SECTION 1: COACHING FACULTY HERO */}
      <section className="relative bg-[#111315] text-[#F5F5F0] overflow-hidden">
        <div className="relative min-h-[440px] flex items-center">
          <SafeImage
            src={FITNEX_IMAGES.personalTraining}
            alt="Master strength coach spotting athlete in dark studio"
            priority
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#111315]/95 via-[#111315]/78 to-[#111315]/30" />
          <div className="relative z-10 max-w-[1360px] mx-auto px-6 py-20 w-full">
            <p className="text-xs font-medium text-neutral-300 mb-3">
              Coaching Faculty · NSCA · USAW · E-RYT 500 · RD CSSD
            </p>
            <h1
              className="font-display font-bold uppercase tracking-tight text-white leading-[0.98] max-w-3xl text-balance"
              style={{ fontSize: 'clamp(2.75rem, 5vw, 4.5rem)' }}
            >
              Accredited Specialists Dedicated to Quantifiable Results
            </h1>
            <p className="mt-5 text-base text-neutral-200 max-w-2xl leading-relaxed">
              Less than 8% of coaching applicants pass our practical biomechanics evaluation. Every coach logs client
              workouts, body measurements, and session progressions transparently inside your portal.
            </p>
          </div>
        </div>
      </section>

      {/* TRAINERS SECTION 2: FILTERABLE COACH & DIETITIAN ROSTER */}
      <section className="max-w-[1360px] mx-auto px-6 py-20 sm:py-24">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-medium text-neutral-500">02 · Live Booking Roster</p>
            <h2 className="text-4xl font-display font-bold uppercase tracking-tight mt-1">
              Meet Our Coaches &amp; Clinical Dietitians
            </h2>
          </div>
          <div className="inline-flex gap-1 p-1 bg-white border border-neutral-200 rounded-lg w-fit">
            {(
              [
                { id: 'ALL', label: 'All Faculty' },
                { id: 'TRAINER', label: 'Strength & Conditioning' },
                { id: 'DIETITIAN', label: 'Sports Dietitians' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setRoleFilter(f.id)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  roleFilter === f.id ? 'bg-[#111315] text-white' : 'text-neutral-600 hover:text-[#111315]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {filteredTrainers.map((t, idx) => (
            <div
              key={t.id}
              className="bg-white border border-neutral-200 rounded-xl p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between pb-4 border-b border-neutral-200">
                  <div className="w-12 h-12 rounded-lg bg-[#111315] text-[#C6FF45] font-display text-xl font-bold flex items-center justify-center">
                    {t.name
                      .split(' ')
                      .map((n) => n[0])
                      .join('')
                      .slice(0, 2)}
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-sm font-semibold tabular-nums">{t.rating?.toFixed(2)} / 5.0</p>
                    <p className="text-xs text-neutral-500">{t.experienceYears} yrs exp</p>
                  </div>
                </div>
                <p className="text-xs text-neutral-500 mt-4">
                  0{idx + 1}. {t.role === 'DIETITIAN' ? 'Registered Dietitian' : 'Master Coach'}
                </p>
                <h3 className="text-2xl font-display font-bold uppercase tracking-tight mt-0.5">{t.name}</h3>
                <p className="text-xs text-neutral-600 mt-2 leading-relaxed">
                  {(t.specializations || []).join(' · ')}
                </p>
                <p className="text-xs font-mono text-neutral-500 mt-3">{(t.certifications || []).join(' / ')}</p>
              </div>
              <div className="mt-6 pt-4 border-t border-neutral-200 flex items-center justify-between">
                <span className="font-mono text-sm font-semibold tabular-nums">
                  {formatUsd(t.hourlyRateUsd || 25)}
                  <span className="text-xs font-sans font-normal text-neutral-500">/session</span>
                </span>
                <button
                  type="button"
                  onClick={() => (user ? onOpenWorkspace() : onOpenAuth())}
                  className="text-xs font-semibold text-[#111315] hover:underline"
                >
                  Book Slot →
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* TRAINERS SECTION 3: 4-STEP COACHING METHODOLOGY */}
      <section className="bg-white border-y border-neutral-200 py-20 sm:py-24">
        <div className="max-w-[1360px] mx-auto px-6">
          <p className="text-xs font-medium text-neutral-500">03 · Coaching Methodology</p>
          <h2 className="text-4xl font-display font-bold uppercase tracking-tight mt-1 mb-10">
            How Every Athlete Progresses Over 12 Weeks
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[
              { step: '01', title: 'Baseline Assessment', copy: 'Joint range-of-motion screen, resting biometrics, body fat %, and strength benchmarks.' },
              { step: '02', title: 'Custom Block Design', copy: '4-to-8 week periodized workout splits and tailored macro targets uploaded to your portal.' },
              { step: '03', title: 'Guided Execution', copy: '1-on-1 barbell cues, tempo control, and real-time load adjustments every session.' },
              { step: '04', title: 'Re-Test & Scale', copy: 'Monthly circumference & composition charts verify progress and calibrate your next cycle.' },
            ].map((m) => (
              <div key={m.step} className="p-6 bg-[#F5F5F0] border border-neutral-200 rounded-xl">
                <p className="font-mono text-2xl font-semibold text-[#111315] tabular-nums">{m.step}</p>
                <h3 className="text-xl font-display font-bold uppercase tracking-tight mt-3">{m.title}</h3>
                <p className="text-xs text-neutral-600 mt-2 leading-relaxed">{m.copy}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TRAINERS SECTION 4: 1-ON-1 PACKAGES & CONSULTATION RATES (USD) */}
      <section className="max-w-[1360px] mx-auto px-6 py-20 sm:py-24">
        <p className="text-xs font-medium text-neutral-500">04 · Transparent Coaching Rates (USD)</p>
        <h2 className="text-4xl font-display font-bold uppercase tracking-tight mt-1 mb-10">
          Private Coaching &amp; Clinical Consultations
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              name: 'Single PT Session',
              price: '$25',
              unit: 'USD / 60 min',
              desc: 'Targeted technique audit, strength coaching, or recovery programming with real-time slot booking.',
            },
            {
              name: 'Clinical Dietitian Consult',
              price: '$30',
              unit: 'USD / 45 min',
              desc: 'Complete Indian or global macro architecture, blood-marker review, and weekly hydration roadmap.',
            },
            {
              name: '10-Session Transformation Pack',
              price: '$220',
              unit: 'USD / 10 sessions',
              desc: 'Dedicated coach pairing, custom portal workout plans, and two complimentary body composition scans.',
            },
          ].map((pkg) => (
            <div key={pkg.name} className="bg-white border border-neutral-200 rounded-xl p-7 flex flex-col justify-between">
              <div>
                <h3 className="text-2xl font-display font-bold uppercase tracking-tight">{pkg.name}</h3>
                <div className="mt-4 pb-4 border-b border-neutral-200 flex items-baseline gap-2">
                  <span className="font-mono text-4xl font-semibold tabular-nums">{pkg.price}</span>
                  <span className="text-xs text-neutral-500">{pkg.unit}</span>
                </div>
                <p className="text-sm text-neutral-600 mt-4 leading-relaxed">{pkg.desc}</p>
              </div>
              <button
                type="button"
                onClick={() => (user ? onOpenWorkspace() : onOpenAuth())}
                className="mt-6 w-full py-2.5 text-sm font-semibold bg-[#111315] text-white rounded-lg hover:bg-[#202428]"
              >
                Schedule in Portal
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* TRAINERS SECTION 5: VERIFIED TRANSFORMATION CASE STUDIES */}
      <section className="bg-[#111315] text-[#F5F5F0] py-20 sm:py-24">
        <div className="max-w-[1360px] mx-auto px-6">
          <p className="text-xs font-medium text-neutral-400">05 · Documented Client Outcomes</p>
          <h2 className="text-4xl font-display font-bold uppercase tracking-tight text-white mt-1 mb-10">
            Coached Transformations Across Three Cities
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TRANSFORMATIONS.map((story) => (
              <div key={story.name} className="bg-[#171A1D] border border-white/10 rounded-xl p-6 flex flex-col justify-between">
                <div>
                  <p className="font-mono text-xs font-semibold text-[#C6FF45] pb-3 border-b border-white/10">
                    {story.outcome}
                  </p>
                  <p className="text-sm text-neutral-200 leading-relaxed mt-4">“{story.quote}”</p>
                </div>
                <div className="mt-6 pt-4 border-t border-white/10">
                  <p className="text-sm font-semibold text-white">{story.name}</p>
                  <p className="text-xs text-neutral-400">{story.coach} · {story.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TRAINERS SECTION 6: ACCREDITATION STANDARDS & AI TRAINER MATCHING CTA */}
      <section className="max-w-[1360px] mx-auto px-6 py-20 sm:py-24">
        <div className="bg-white border border-neutral-200 rounded-xl p-8 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8 space-y-3">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-[#111315]" />
              <p className="text-xs font-medium text-neutral-500">06 · Accreditation &amp; AI Matching</p>
            </div>
            <h2 className="text-3xl sm:text-4xl font-display font-bold uppercase tracking-tight">
              Not Sure Which Coach Matches Your Training Background?
            </h2>
            <p className="text-sm text-neutral-600 leading-relaxed">
              Sign into the Member Portal to run our Gemini-powered AI Trainer Matcher against your goals, injury
              history, and weekly schedule — or request a complimentary 1-on-1 discovery consultation.
            </p>
          </div>
          <div className="lg:col-span-4 flex flex-wrap lg:justify-end gap-3">
            <button
              type="button"
              onClick={() => (user ? onOpenWorkspace() : onOpenAuth())}
              style={{ backgroundColor: accent }}
              className="px-5 py-3 text-sm font-semibold text-[#111315] rounded-lg hover:brightness-95"
            >
              Match My Coach
            </button>
            <button
              type="button"
              onClick={() => onNavigate('contact')}
              className="px-5 py-3 text-sm font-semibold border border-neutral-300 rounded-lg hover:bg-neutral-100"
            >
              Contact Desk
            </button>
          </div>
        </div>
      </section>
    </>
  );
}
