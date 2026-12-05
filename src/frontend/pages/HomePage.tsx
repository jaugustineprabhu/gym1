import React from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  MapPin,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { FITNEX_IMAGES, SafeImage } from '../assets';
import { formatUsd } from '../../lib/api';
import {
  BLOG_ARTICLES,
  FAQS,
  STUDIO_SPECS,
  TRANSFORMATIONS,
  type PublicPageId,
} from '../siteData';
import type { PublicBootstrapData } from '../PublicWebsite';
import type { FitnessClass, MembershipPlan, UserProfile } from '../../shared/types';

interface HomePageProps {
  data: PublicBootstrapData;
  user: UserProfile | null;
  accent: string;
  onNavigate: (page: PublicPageId) => void;
  onOpenAuth: () => void;
  onOpenWorkspace: () => void;
  onSelectPlan: (plan: MembershipPlan) => void;
  planFilter: string;
  setPlanFilter: (v: string) => void;
  classFilter: string;
  setClassFilter: (v: string) => void;
  branchFilter: string;
  setBranchFilter: (v: string) => void;
  bookingClassId: string | null;
  classToast: string | null;
  setClassToast: (v: string | null) => void;
  handleClassBook: (cls: FitnessClass) => Promise<void>;
  copiedCoupon: string | null;
  handleCopyCoupon: (code: string) => void;
  openFaq: number | null;
  setOpenFaq: (v: number | null) => void;
  setActiveArticle: (art: (typeof BLOG_ARTICLES)[number]) => void;
  trialForm: {
    name: string;
    email: string;
    phone: string;
    branchId: string;
    goal: string;
    source: 'Free Trial' | 'Website';
    submitting: boolean;
    feedback: { type: 'ok' | 'err'; text: string } | null;
  };
  setTrialField: (field: string, value: string) => void;
  handleEnquirySubmit: (e: React.FormEvent) => Promise<void>;
}

export function HomePage({
  data,
  user,
  accent,
  onNavigate,
  onOpenAuth,
  onOpenWorkspace,
  onSelectPlan,
  planFilter,
  setPlanFilter,
  classFilter,
  setClassFilter,
  branchFilter,
  setBranchFilter,
  bookingClassId,
  classToast,
  setClassToast,
  handleClassBook,
  copiedCoupon,
  handleCopyCoupon,
  openFaq,
  setOpenFaq,
  setActiveArticle,
  trialForm,
  setTrialField,
  handleEnquirySubmit,
}: HomePageProps) {
  const { brand, branches, plans, trainers, classes, coupons, stats } = data;
  const filteredPlans = plans.filter((p) => planFilter === 'All' || p.category === planFilter);
  const filteredClasses = classes.filter((c) => {
    const matchCat = classFilter === 'All' || c.category === classFilter;
    const matchBranch = branchFilter === 'ALL' || c.branchId === branchFilter;
    return matchCat && matchBranch;
  });

  return (
    <>
      {/* HOME SECTION 1: FULL-BLEED ARCHITECTURAL HERO & PROOF STRIP */}
      <section className="relative bg-[#111315] text-[#F5F5F0] overflow-hidden">
        <div className="relative min-h-[640px] lg:min-h-[710px] flex items-center">
          <SafeImage
            src={FITNEX_IMAGES.heroGym}
            alt="Athlete preparing a heavy Olympic barbell deadlift inside FITNEX PRO dark architectural strength floor"
            priority
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#111315]/95 via-[#111315]/74 to-[#111315]/25" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#111315] via-transparent to-[#111315]/30" />

          <div className="relative z-10 max-w-[1360px] mx-auto px-6 py-20 w-full">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-neutral-300 tracking-wide mb-4">
                Manhattan · Austin · Bengaluru · Multi-Club Performance &amp; Coaching
              </p>
              <h1
                className="font-display font-bold uppercase tracking-tight text-white leading-[0.96] text-balance"
                style={{ fontSize: 'clamp(3rem, 6.2vw, 5.25rem)' }}
              >
                {brand.tagline}
              </h1>
              <p className="mt-6 text-base sm:text-lg text-neutral-200 leading-relaxed max-w-xl">
                Architectural strength floors, Olympic lifting bays, sunlit mobility studios, and certified 1-on-1
                coaching unified with intelligent member portals, live QR access, and AI-guided programming.
              </p>

              <div className="mt-9 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('memberships')}
                  style={{ backgroundColor: accent }}
                  className="px-6 py-3.5 text-sm font-semibold text-[#111315] rounded-lg hover:brightness-95 transition-all inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <span>Explore Memberships</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="px-6 py-3.5 text-sm font-semibold text-white border border-white/30 rounded-lg hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
                >
                  Book Free Trial
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-white/10 bg-[#111315]">
          <div className="max-w-[1360px] mx-auto px-6 py-8 grid grid-cols-2 lg:grid-cols-4 gap-8 lg:divide-x lg:divide-white/10">
            <div className="lg:pr-6">
              <p className="font-mono text-3xl sm:text-4xl font-semibold text-white tabular-nums">
                {stats.activeAthletes.toLocaleString()}+
              </p>
              <p className="text-xs text-neutral-400 mt-1">Active club members across global branches</p>
            </div>
            <div className="lg:px-6">
              <p className="font-mono text-3xl sm:text-4xl font-semibold text-white tabular-nums">
                {stats.totalBranches}
              </p>
              <p className="text-xs text-neutral-400 mt-1">Architectural flagship clubs with cross-branch passport</p>
            </div>
            <div className="lg:px-6">
              <p className="font-mono text-3xl sm:text-4xl font-semibold text-white tabular-nums">
                {stats.certifiedCoaches}
              </p>
              <p className="text-xs text-neutral-400 mt-1">NSCA, USAW, E-RYT &amp; RD CSSD specialists</p>
            </div>
            <div className="lg:pl-6">
              <p className="font-mono text-3xl sm:text-4xl font-semibold text-white tabular-nums">
                {stats.weeklyClasses}+
              </p>
              <p className="text-xs text-neutral-400 mt-1">Weekly small-group HIIT, strength &amp; yoga classes</p>
            </div>
          </div>
        </div>
      </section>

      {/* HOME SECTION 2: CLUB INTRODUCTION & ARCHITECTURAL PHILOSOPHY */}
      <section className="max-w-[1360px] mx-auto px-6 py-20 sm:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs font-medium text-neutral-500">01 · About {brand.businessName}</p>
            <h2 className="text-4xl sm:text-5xl font-display font-bold uppercase tracking-tight text-balance">
              Built Like a Performance Institute, Operated With Zero Friction
            </h2>
            <p className="text-sm sm:text-base text-neutral-600 leading-relaxed">
              Crowded commercial gyms force compromises between equipment quality, coaching expertise, and operational
              reliability. {brand.businessName} pairs competition-calibrated lifting floors and sunlit recovery studios
              with a unified digital platform covering QR entry, real-time trainer scheduling, macro nutrition, and
              transparent USD billing.
            </p>
            <div className="grid grid-cols-2 gap-6 pt-4 border-t border-neutral-300/80">
              <div>
                <p className="font-mono text-2xl font-semibold text-[#111315] tabular-nums">99.9%</p>
                <p className="text-xs text-neutral-500 mt-1">Equipment uptime with logged preventative maintenance</p>
              </div>
              <div>
                <p className="font-mono text-2xl font-semibold text-[#111315] tabular-nums">16 Max</p>
                <p className="text-xs text-neutral-500 mt-1">Strict athlete cap across all studio classes</p>
              </div>
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => onNavigate('about')}
                className="text-sm font-semibold text-[#111315] hover:underline inline-flex items-center gap-1.5"
              >
                <span>Read Our Full Story &amp; Standards</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-2 gap-4">
            <div className="aspect-[4/5] rounded-xl overflow-hidden bg-[#111315]">
              <SafeImage
                src={FITNEX_IMAGES.personalTraining}
                alt="Strength coach supervising athletic barbell mechanics"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="aspect-[4/5] rounded-xl overflow-hidden bg-[#111315] mt-8">
              <SafeImage
                src={FITNEX_IMAGES.cardioFacility}
                alt="Evening architectural cardio deck and reception"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* HOME SECTION 3: CORE FITNESS SERVICES & TRAINING SPACES (BENTO GRID) */}
      <section className="bg-white border-y border-neutral-200 py-20 sm:py-24">
        <div className="max-w-[1360px] mx-auto px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-neutral-500">02 · Training Disciplines &amp; Spaces</p>
              <h2 className="text-4xl sm:text-5xl font-display font-bold uppercase tracking-tight mt-1 text-balance">
                Engineered for Measurable Human Performance
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('programs')}
              className="text-sm font-semibold text-[#111315] hover:underline inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <span>Explore All Programs</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <article className="lg:col-span-7 bg-[#F5F5F0] border border-neutral-200 rounded-xl overflow-hidden flex flex-col">
              <div className="aspect-[16/10] w-full overflow-hidden bg-[#111315]">
                <SafeImage
                  src={FITNEX_IMAGES.personalTraining}
                  alt="Certified strength coach guiding athlete through kettlebell hinge form"
                  className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-300"
                />
              </div>
              <div className="p-6 sm:p-8 flex-1 flex flex-col justify-between">
                <div>
                  <p className="text-xs text-neutral-500">Personal Training · $25 / session · 1-on-1 Assessment</p>
                  <h3 className="text-2xl font-display font-bold uppercase tracking-tight mt-1.5">
                    Biomechanical Strength &amp; Hypertrophy Coaching
                  </h3>
                  <p className="text-sm text-neutral-600 mt-2 leading-relaxed">
                    Periodized barbell blocks, monthly DEXA &amp; tape measurements, and real-time workout logs synced
                    directly to your member passport.
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-neutral-300/70 flex items-center justify-between">
                  <span className="text-xs font-mono text-neutral-500">Live calendar · Zero double-booking</span>
                  <button
                    type="button"
                    onClick={() => (user ? onOpenWorkspace() : onOpenAuth())}
                    className="text-sm font-semibold text-[#111315] hover:underline inline-flex items-center gap-1.5"
                  >
                    <span>Book 1-on-1 Session</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </article>

            <article className="lg:col-span-5 bg-[#111315] text-[#F5F5F0] rounded-xl overflow-hidden flex flex-col">
              <div className="aspect-[4/3] w-full overflow-hidden">
                <SafeImage
                  src={FITNEX_IMAGES.groupHiit}
                  alt="Small group HIIT conditioning session with prowler sleds, Concept2 rowers, and battle ropes"
                  className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-300"
                />
              </div>
              <div className="p-6 sm:p-8 flex-1 flex flex-col justify-between">
                <div>
                  <p className="text-xs text-neutral-400">Metabolic Conditioning · Max 16 Athletes</p>
                  <h3 className="text-2xl font-display font-bold uppercase tracking-tight mt-1.5 text-white">
                    HIIT, Hyrox Turf &amp; Sled Performance Bay
                  </h3>
                  <p className="text-sm text-neutral-300 mt-2 leading-relaxed">
                    Structured 45–50 minute engine sessions combining turf prowlers, Concept2 ergometers, and battle
                    ropes with automated seat waitlists.
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between">
                  <span className="text-xs font-mono text-neutral-400">Included in Standard &amp; Premium</span>
                  <button
                    type="button"
                    onClick={() => onNavigate('timetable')}
                    style={{ color: accent }}
                    className="text-sm font-semibold hover:underline inline-flex items-center gap-1.5"
                  >
                    <span>View Timetable</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </article>

            <article className="lg:col-span-4 bg-[#F5F5F0] border border-neutral-200 rounded-xl overflow-hidden flex flex-col">
              <div className="aspect-[4/3] w-full overflow-hidden">
                <SafeImage
                  src={FITNEX_IMAGES.yogaStudio}
                  alt="Sunlit hardwood boutique yoga and mobility sanctuary studio"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <p className="text-xs text-neutral-500">Yoga &amp; Mobility Sanctuary</p>
                  <h3 className="text-xl font-display font-bold uppercase tracking-tight mt-1">
                    Architectural Vinyasa &amp; Pilates
                  </h3>
                  <p className="text-sm text-neutral-600 mt-2 leading-relaxed">
                    Natural oak floors, sunlit plaster architecture, and E-RYT 500 alignment coaching for joint longevity.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('programs')}
                  className="mt-5 text-xs font-semibold text-[#111315] hover:underline inline-flex items-center gap-1 w-fit"
                >
                  <span>Studio Details</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>

            <article className="lg:col-span-4 bg-[#F5F5F0] border border-neutral-200 rounded-xl overflow-hidden flex flex-col">
              <div className="aspect-[4/3] w-full overflow-hidden">
                <SafeImage
                  src={FITNEX_IMAGES.cardioFacility}
                  alt="Evening skyline cardio deck with matte-black curved runners and dark timber reception"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <p className="text-xs text-neutral-500">Cardio Deck &amp; Recovery Lounge</p>
                  <h3 className="text-xl font-display font-bold uppercase tracking-tight mt-1">
                    Skyline Runners &amp; Infrared Suites
                  </h3>
                  <p className="text-sm text-neutral-600 mt-2 leading-relaxed">
                    Curved slat-belt treadmills, biometric check-in reception, infrared saunas, and private lockers.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="mt-5 text-xs font-semibold text-[#111315] hover:underline inline-flex items-center gap-1 w-fit"
                >
                  <span>Club Locations</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>

            <article className="lg:col-span-4 bg-[#F5F5F0] border border-neutral-200 rounded-xl overflow-hidden flex flex-col">
              <div className="aspect-[4/3] w-full overflow-hidden">
                <SafeImage
                  src={FITNEX_IMAGES.nutritionPrep}
                  alt="High-protein athlete nutrition bowls with grilled salmon, spiced paneer tikka, quinoa, and avocado"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <p className="text-xs text-neutral-500">Clinical Nutrition · $30 / consult</p>
                  <h3 className="text-xl font-display font-bold uppercase tracking-tight mt-1">
                    Indian &amp; Global Macro Architecture
                  </h3>
                  <p className="text-sm text-neutral-600 mt-2 leading-relaxed">
                    Registered sports dietitians plus vegetarian &amp; non-vegetarian food logging with hydration targets.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => (user ? onOpenWorkspace() : onOpenAuth())}
                  className="mt-5 text-xs font-semibold text-[#111315] hover:underline inline-flex items-center gap-1 w-fit"
                >
                  <span>Open Nutrition Tracker</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* HOME SECTION 4: SIGNATURE MEMBERSHIP PLANS (USD DEFAULT) */}
      <section className="bg-[#111315] text-[#F5F5F0] py-20 sm:py-24">
        <div className="max-w-[1360px] mx-auto px-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div>
              <p className="text-xs font-medium text-neutral-400">03 · Transparent Pricing · Default Currency USD ($)</p>
              <h2 className="text-4xl sm:text-5xl font-display font-bold uppercase tracking-tight text-white mt-1">
                Membership Plans Built Around Your Commitment
              </h2>
            </div>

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
                  <h3 className="text-2xl font-display font-bold uppercase tracking-tight text-white mt-2">
                    {plan.name}
                  </h3>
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
                  className={`mt-8 w-full py-2.5 px-4 text-sm font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 ${
                    plan.featured
                      ? 'text-[#111315] hover:brightness-95'
                      : 'bg-white text-[#111315] hover:bg-neutral-200'
                  }`}
                >
                  Select {plan.name}
                </button>
              </div>
            ))}
          </div>

          {coupons.length > 0 && (
            <div className="mt-10 pt-8 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs text-neutral-400">Active Seasonal &amp; Corporate Promotions</p>
                <p className="text-sm text-neutral-200 mt-0.5">
                  Copy a verified code below or compare full tier perks on our{' '}
                  <button
                    type="button"
                    onClick={() => onNavigate('memberships')}
                    className="underline hover:text-white"
                  >
                    Memberships page
                  </button>
                  .
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                {coupons.map((c) => (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => handleCopyCoupon(c.code)}
                    className="px-3.5 py-2 rounded-lg bg-[#202428] border border-white/15 hover:border-white/35 text-xs flex items-center gap-2 transition-colors"
                  >
                    <span className="font-mono font-semibold text-white">{c.code}</span>
                    <span className="text-neutral-400">· {c.discountPercent}% off</span>
                    <Copy className="w-3.5 h-3.5 text-neutral-400" />
                    {copiedCoupon === c.code && <span className="text-[#C6FF45]">Copied</span>}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* HOME SECTION 5: COACHING FACULTY & SPORTS DIETITIANS */}
      <section className="max-w-[1360px] mx-auto px-6 py-20 sm:py-24">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <p className="text-xs font-medium text-neutral-500">04 · Coaching Faculty</p>
            <h2 className="text-4xl sm:text-5xl font-display font-bold uppercase tracking-tight mt-1">
              Accredited Coaches &amp; Sports Dietitians
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('trainers')}
            className="text-sm font-semibold text-[#111315] hover:underline inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <span>Meet Full Coaching Faculty</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {trainers.map((t, idx) => (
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
                  className="text-xs font-semibold text-[#111315] hover:underline whitespace-nowrap shrink-0"
                >
                  Book Slot →
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* HOME SECTION 6: LIVE WEEKLY GROUP CLASS TIMETABLE */}
      <section className="bg-white border-y border-neutral-200 py-20 sm:py-24">
        <div className="max-w-[1360px] mx-auto px-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
            <div>
              <p className="text-xs font-medium text-neutral-500">05 · Live Studio Capacity &amp; Waitlists</p>
              <h2 className="text-4xl sm:text-5xl font-display font-bold uppercase tracking-tight mt-1">
                Weekly Class Timetable
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <select
                aria-label="Filter timetable by branch"
                value={branchFilter}
                onChange={(e) => setBranchFilter(e.target.value)}
                className="px-3.5 py-2 text-xs font-medium bg-[#F5F5F0] border border-neutral-300 rounded-lg focus:outline-none focus:border-[#111315]"
              >
                <option value="ALL">All Branches</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>

              <div className="inline-flex flex-wrap gap-1 p-1 bg-[#F5F5F0] rounded-lg border border-neutral-200">
                {['All', 'HIIT', 'Yoga', 'Strength Training', 'CrossFit', 'Zumba', 'Pilates'].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setClassFilter(cat)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      classFilter === cat ? 'bg-[#111315] text-white' : 'text-neutral-600 hover:text-[#111315]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {classToast && (
            <div className="mb-6 px-4 py-3 text-sm bg-[#111315] text-[#F5F5F0] rounded-lg flex items-center justify-between">
              <span>{classToast}</span>
              <button type="button" onClick={() => setClassToast(null)} className="text-neutral-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className="overflow-x-auto border border-neutral-200 rounded-xl">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 bg-[#F5F5F0] text-xs text-neutral-500">
                  <th className="py-3.5 px-5 font-medium">Schedule</th>
                  <th className="py-3.5 px-5 font-medium">Class &amp; Discipline</th>
                  <th className="py-3.5 px-5 font-medium">Coach</th>
                  <th className="py-3.5 px-5 font-medium">Club &amp; Room</th>
                  <th className="py-3.5 px-5 font-medium text-right">Spots</th>
                  <th className="py-3.5 px-5 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 text-sm">
                {filteredClasses.slice(0, 6).map((cls) => {
                  const isEnrolled = user ? cls.enrolledUserIds.includes(user.id) : false;
                  const isWaitlisted = user ? cls.waitlistUserIds.includes(user.id) : false;
                  const spotsLeft = Math.max(0, cls.capacity - cls.enrolledUserIds.length);
                  return (
                    <tr key={cls.id} className="hover:bg-[#F5F5F0]/60 transition-colors">
                      <td className="py-4 px-5 font-mono text-xs tabular-nums whitespace-nowrap">
                        <span className="font-semibold text-[#111315]">{cls.dayOfWeek}</span> · {cls.time} ({cls.durationMin}m)
                      </td>
                      <td className="py-4 px-5">
                        <p className="font-semibold text-[#111315]">{cls.title}</p>
                        <p className="text-xs text-neutral-500">{cls.category}</p>
                      </td>
                      <td className="py-4 px-5 text-neutral-700">{cls.instructorName}</td>
                      <td className="py-4 px-5 text-xs text-neutral-600">
                        {cls.branchName} · {cls.studioRoom}
                      </td>
                      <td className="py-4 px-5 text-right font-mono text-xs tabular-nums">
                        {spotsLeft} / {cls.capacity} open
                      </td>
                      <td className="py-4 px-5 text-right">
                        <button
                          type="button"
                          disabled={bookingClassId === cls.id}
                          onClick={() => handleClassBook(cls)}
                          className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                            isEnrolled
                              ? 'bg-neutral-200 text-[#111315] hover:bg-neutral-300'
                              : isWaitlisted
                                ? 'bg-amber-100 text-amber-900'
                                : 'bg-[#111315] text-white hover:bg-[#202428]'
                          }`}
                        >
                          {bookingClassId === cls.id
                            ? 'Updating...'
                            : isEnrolled
                              ? 'Reserved (Cancel)'
                              : isWaitlisted
                                ? 'On Waitlist'
                                : spotsLeft > 0
                                  ? 'Reserve Spot'
                                  : 'Join Waitlist'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* HOME SECTION 7: ARCHITECTURAL FACILITIES & STUDIO SPECIFICATIONS */}
      <section className="max-w-[1360px] mx-auto px-6 py-20 sm:py-24">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-xs font-medium text-neutral-500">06 · Club Architecture &amp; Equipment</p>
            <h2 className="text-4xl sm:text-5xl font-display font-bold uppercase tracking-tight mt-1">
              Four Dedicated Performance Zones Under One Roof
            </h2>
          </div>
          <p className="text-sm text-neutral-600 max-w-md">
            Acoustically isolated training spaces calibrated for heavy lifting, metabolic intervals, mobility work, and
            thermal recovery.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {STUDIO_SPECS.map((zone, idx) => (
            <div key={zone.name} className="bg-white border border-neutral-200 rounded-xl p-6 flex flex-col justify-between">
              <div>
                <p className="font-mono text-xs text-neutral-400">ZONE 0{idx + 1} · {zone.area}</p>
                <h3 className="text-xl font-display font-bold uppercase tracking-tight mt-2">{zone.name}</h3>
                <p className="text-xs text-neutral-600 mt-3 leading-relaxed">{zone.equipment}</p>
              </div>
              <p className="mt-5 pt-4 border-t border-neutral-200 font-mono text-xs font-semibold text-[#111315]">
                {zone.capacity}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* HOME SECTION 8: DOCUMENTED MEMBER TRANSFORMATIONS & PROOF */}
      <section className="bg-[#111315] text-[#F5F5F0] py-20 sm:py-24">
        <div className="max-w-[1360px] mx-auto px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <p className="text-xs font-medium text-neutral-400">07 · Verified Member Outcomes</p>
              <h2 className="text-4xl sm:text-5xl font-display font-bold uppercase tracking-tight text-white mt-1">
                Documented Strength &amp; Body Composition Results
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('trainers')}
              style={{ color: accent }}
              className="text-sm font-semibold hover:underline inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <span>See Coaching Case Studies</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TRANSFORMATIONS.map((story) => (
              <div
                key={story.name}
                className="bg-[#171A1D] border border-white/10 rounded-xl p-6 flex flex-col justify-between"
              >
                <div>
                  <p className="font-mono text-xs font-semibold text-[#C6FF45] pb-3 border-b border-white/10">
                    {story.outcome}
                  </p>
                  <p className="text-sm text-neutral-200 leading-relaxed mt-4">“{story.quote}”</p>
                </div>
                <div className="mt-6 pt-4 border-t border-white/10">
                  <p className="text-sm font-semibold text-white">{story.name}</p>
                  <p className="text-xs text-neutral-400">{story.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOME SECTION 9: PERFORMANCE JOURNAL & FREQUENTLY ASKED QUESTIONS */}
      <section className="max-w-[1360px] mx-auto px-6 py-20 sm:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-7">
            <p className="text-xs font-medium text-neutral-500">08 · Performance Journal</p>
            <h2 className="text-4xl font-display font-bold uppercase tracking-tight mt-1 mb-8">
              Training Science &amp; Nutrition Dispatches
            </h2>
            <div className="divide-y divide-neutral-300/80 border-t border-b border-neutral-300/80">
              {BLOG_ARTICLES.map((art) => (
                <article key={art.id} className="py-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="max-w-xl">
                    <p className="text-xs text-neutral-500">
                      {art.category} · {art.date} · {art.readTime}
                    </p>
                    <h3 className="text-xl font-display font-bold uppercase tracking-tight mt-1 text-[#111315]">
                      {art.title}
                    </h3>
                    <p className="text-sm text-neutral-600 mt-1.5 leading-relaxed">{art.excerpt}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveArticle(art)}
                    className="text-xs font-semibold text-[#111315] hover:underline whitespace-nowrap shrink-0 mt-1"
                  >
                    Read Article →
                  </button>
                </article>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5">
            <p className="text-xs font-medium text-neutral-500">09 · Questions &amp; Policies</p>
            <h2 className="text-4xl font-display font-bold uppercase tracking-tight mt-1 mb-8">
              Frequently Asked
            </h2>
            <div className="divide-y divide-neutral-300/80 border-t border-b border-neutral-300/80">
              {FAQS.slice(0, 4).map((item, i) => (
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
        </div>
      </section>

      {/* HOME SECTION 10: FREE TRIAL REGISTRATION & GLOBAL CLUBS DIRECTORY */}
      <section className="bg-white border-t border-neutral-200 py-20 sm:py-24">
        <div className="max-w-[1360px] mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-6 space-y-6">
            <div>
              <p className="text-xs font-medium text-neutral-500">10 · Global Clubs &amp; Live Occupancy</p>
              <h2 className="text-4xl sm:text-5xl font-display font-bold uppercase tracking-tight mt-1">
                Visit Any Flagship Club
              </h2>
              <p className="text-sm text-neutral-600 mt-2 leading-relaxed">
                Every location runs real-time QR attendance monitoring, climate-controlled floors, and full locker
                amenities.
              </p>
            </div>

            <div className="divide-y divide-neutral-200 border border-neutral-200 rounded-xl overflow-hidden">
              {branches.map((b) => {
                const pct = Math.min(100, Math.round((b.currentOccupancy / b.maxCapacity) * 100));
                return (
                  <div key={b.id} className="p-5 bg-[#F5F5F0]/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-[#111315]" />
                        <h3 className="text-lg font-display font-bold uppercase tracking-tight">{b.name}</h3>
                      </div>
                      <p className="text-xs text-neutral-600 mt-1">{b.address}</p>
                      <p className="text-xs font-mono text-neutral-500 mt-1">
                        {b.hours} · {b.phone}
                      </p>
                    </div>
                    <div className="sm:text-right shrink-0">
                      <p className="font-mono text-sm font-semibold tabular-nums">
                        {b.currentOccupancy} / {b.maxCapacity} inside ({pct}%)
                      </p>
                      <p className="text-xs text-neutral-500 mt-0.5">Manager: {b.managerName}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-6 pt-2 text-xs text-neutral-600">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#111315]" />
                <span>Complimentary movement screen</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#111315]" />
                <span>AI Workout &amp; Diet Planner included</span>
              </span>
            </div>
          </div>

          <form
            onSubmit={handleEnquirySubmit}
            className="lg:col-span-6 bg-[#111315] text-[#F5F5F0] rounded-xl p-7 sm:p-9 space-y-4"
          >
            <div>
              <p className="text-xs text-neutral-400">Complimentary Day Pass &amp; Tour</p>
              <h3 className="text-3xl font-display font-bold uppercase tracking-tight text-white mt-1">
                Book Your Free Trial Session
              </h3>
              <p className="text-xs text-neutral-400 mt-1">
                Submissions route immediately into our Reception &amp; CRM desk for same-day scheduling.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <input
                type="text"
                required
                placeholder="Full Name"
                value={trialForm.name}
                onChange={(e) => setTrialField('name', e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#202428] border border-white/15 rounded-lg text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#C6FF45]"
              />
              <input
                type="email"
                required
                placeholder="Email Address"
                value={trialForm.email}
                onChange={(e) => setTrialField('email', e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#202428] border border-white/15 rounded-lg text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#C6FF45]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <input
                type="tel"
                required
                placeholder="Mobile Number"
                value={trialForm.phone}
                onChange={(e) => setTrialField('phone', e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#202428] border border-white/15 rounded-lg text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#C6FF45]"
              />
              <select
                value={trialForm.branchId}
                onChange={(e) => setTrialField('branchId', e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#202428] border border-white/15 rounded-lg text-white focus:outline-none focus:border-[#C6FF45]"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            <input
              type="text"
              required
              placeholder="Primary Fitness Goal"
              value={trialForm.goal}
              onChange={(e) => setTrialField('goal', e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#202428] border border-white/15 rounded-lg text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#C6FF45]"
            />

            {trialForm.feedback && (
              <div
                className={`p-3 rounded-lg text-xs ${
                  trialForm.feedback.type === 'ok'
                    ? 'bg-emerald-950/80 border border-emerald-500/40 text-emerald-200'
                    : 'bg-red-950/80 border border-red-500/40 text-red-200'
                }`}
              >
                {trialForm.feedback.text}
              </div>
            )}

            <button
              type="submit"
              disabled={trialForm.submitting}
              style={{ backgroundColor: accent }}
              className="w-full py-3 text-sm font-semibold text-[#111315] rounded-lg hover:brightness-95 transition-all disabled:opacity-60"
            >
              {trialForm.submitting ? 'Scheduling Pass...' : 'Claim Complimentary Trial Pass'}
            </button>
          </form>
        </div>
      </section>
    </>
  );
}
