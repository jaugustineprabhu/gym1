import React, { useState } from 'react';
import {
  ArrowRight,
  Building2,
  Calendar,
  Check,
  Clock,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  X,
} from 'lucide-react';
import { FITNEX_IMAGES, SafeImage } from '../assets';
import {
  BRANCH_DIRECTIONS,
  FAQS,
  STUDIO_SPECS,
  type PublicPageId,
} from '../siteData';
import type { PublicBootstrapData } from '../PublicWebsite';
import type { FitnessClass, UserProfile } from '../../shared/types';

interface TimetablePageProps {
  data: PublicBootstrapData;
  user: UserProfile | null;
  accent: string;
  onNavigate: (page: PublicPageId) => void;
  classFilter: string;
  setClassFilter: (v: string) => void;
  branchFilter: string;
  setBranchFilter: (v: string) => void;
  bookingClassId: string | null;
  classToast: string | null;
  setClassToast: (v: string | null) => void;
  handleClassBook: (cls: FitnessClass) => Promise<void>;
}

const WEEKDAYS: FitnessClass['dayOfWeek'][] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/* ============================================================================
 * TIMETABLE PAGE — 6 DISTINCT SECTIONS
 * ============================================================================ */
export function TimetablePage({
  data,
  user,
  accent,
  onNavigate,
  classFilter,
  setClassFilter,
  branchFilter,
  setBranchFilter,
  bookingClassId,
  classToast,
  setClassToast,
  handleClassBook,
}: TimetablePageProps) {
  const { branches, classes, stats } = data;
  const filteredClasses = classes.filter((c) => {
    const matchCat = classFilter === 'All' || c.category === classFilter;
    const matchBranch = branchFilter === 'ALL' || c.branchId === branchFilter;
    return matchCat && matchBranch;
  });

  return (
    <>
      {/* TIMETABLE SECTION 1: HERO & LIVE CAPACITY OVERVIEW */}
      <section className="relative bg-[#111315] text-[#F5F5F0] overflow-hidden">
        <div className="relative min-h-[420px] flex items-center">
          <SafeImage
            src={FITNEX_IMAGES.yogaStudio}
            alt="Sunlit FITNEX PRO group fitness and yoga studio"
            priority
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#111315]/95 via-[#111315]/80 to-[#111315]/35" />
          <div className="relative z-10 max-w-[1360px] mx-auto px-6 py-20 w-full">
            <p className="text-xs font-medium text-neutral-300 mb-3">
              Group Classes · {stats.weeklyClasses}+ Weekly Sessions · Automated Waitlists
            </p>
            <h1
              className="font-display font-bold uppercase tracking-tight text-white leading-[0.98] max-w-3xl text-balance"
              style={{ fontSize: 'clamp(2.75rem, 5vw, 4.5rem)' }}
            >
              Live Multi-Branch Studio Timetable
            </h1>
            <p className="mt-5 text-base text-neutral-200 max-w-2xl leading-relaxed">
              Filter by club and discipline, view live seat counts, and reserve your spot or join our automated
              priority waitlist in one click.
            </p>
          </div>
        </div>
      </section>

      {/* TIMETABLE SECTION 2: LIVE INTERACTIVE SCHEDULE & INSTANT BOOKING */}
      <section className="bg-white border-b border-neutral-200 py-20 sm:py-24">
        <div className="max-w-[1360px] mx-auto px-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
            <div>
              <p className="text-xs font-medium text-neutral-500">02 · Live Seat Inventory</p>
              <h2 className="text-4xl font-display font-bold uppercase tracking-tight mt-1">
                Book Your Studio Session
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
                {filteredClasses.map((cls) => {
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
                {filteredClasses.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-sm text-neutral-500">
                      No classes match this filter combination. Select All Branches or All disciplines.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* TIMETABLE SECTION 3: 7-DAY WEEKLY RHYTHM OVERVIEW */}
      <section className="max-w-[1360px] mx-auto px-6 py-20 sm:py-24">
        <p className="text-xs font-medium text-neutral-500">03 · Weekly Cadence</p>
        <h2 className="text-4xl font-display font-bold uppercase tracking-tight mt-1 mb-10">
          Sessions Organized Across Every Day of the Week
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-4">
          {WEEKDAYS.map((day) => {
            const dayClasses = classes.filter((c) => c.dayOfWeek === day);
            return (
              <div key={day} className="bg-white border border-neutral-200 rounded-xl p-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between pb-2.5 border-b border-neutral-200">
                    <span className="font-display text-xl font-bold uppercase">{day}</span>
                    <span className="font-mono text-xs text-neutral-400 tabular-nums">{dayClasses.length}</span>
                  </div>
                  <div className="mt-3 space-y-2.5">
                    {dayClasses.map((c) => (
                      <div key={c.id} className="text-xs">
                        <p className="font-mono font-semibold text-[#111315] tabular-nums">{c.time}</p>
                        <p className="font-medium text-neutral-700 leading-snug">{c.title}</p>
                        <p className="text-[11px] text-neutral-500">{c.studioRoom}</p>
                      </div>
                    ))}
                    {dayClasses.length === 0 && (
                      <p className="text-xs text-neutral-400">Open Strength &amp; Recovery</p>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* TIMETABLE SECTION 4: STUDIO ROOMS & GEAR SPECIFICATIONS */}
      <section className="bg-[#111315] text-[#F5F5F0] py-20 sm:py-24">
        <div className="max-w-[1360px] mx-auto px-6">
          <p className="text-xs font-medium text-neutral-400">04 · Dedicated Studio Spaces</p>
          <h2 className="text-4xl font-display font-bold uppercase tracking-tight text-white mt-1 mb-10">
            Room Capacities &amp; Acoustic Engineering
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {STUDIO_SPECS.map((s) => (
              <div key={s.name} className="bg-[#171A1D] border border-white/10 rounded-xl p-6 flex flex-col justify-between">
                <div>
                  <p className="font-mono text-xs text-[#C6FF45]">{s.area}</p>
                  <h3 className="text-xl font-display font-bold uppercase tracking-tight text-white mt-2">{s.name}</h3>
                  <p className="text-xs text-neutral-300 mt-2.5 leading-relaxed">{s.equipment}</p>
                </div>
                <p className="mt-5 pt-4 border-t border-white/10 font-mono text-xs text-neutral-400">{s.capacity}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TIMETABLE SECTION 5: WAITLIST AUTO-PROMOTION & STUDIO ETIQUETTE */}
      <section className="bg-white border-b border-neutral-200 py-20 sm:py-24">
        <div className="max-w-[1360px] mx-auto px-6">
          <p className="text-xs font-medium text-neutral-500">05 · Booking Policies</p>
          <h2 className="text-4xl font-display font-bold uppercase tracking-tight mt-1 mb-10">
            Fair Access, Waitlists &amp; Arrival Guidelines
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                icon: <Calendar className="w-5 h-5" />,
                title: 'Instant Waitlist Promotion',
                copy: 'When a booked athlete cancels, the first waitlisted member is automatically promoted into the roster and notified immediately.',
              },
              {
                icon: <Clock className="w-5 h-5" />,
                title: '10-Minute QR Arrival Window',
                copy: 'Scan your digital QR passport at reception at least 10 minutes before start time so coaches can calibrate equipment heights.',
              },
              {
                icon: <ShieldCheck className="w-5 h-5" />,
                title: '4-Hour Free Cancellation',
                copy: 'Cancel directly from this timetable or your Member Portal up to 4 hours prior so fellow members on the waitlist can claim the spot.',
              },
            ].map((rule) => (
              <div key={rule.title} className="p-6 bg-[#F5F5F0] border border-neutral-200 rounded-xl space-y-2.5">
                <div className="text-[#111315]">{rule.icon}</div>
                <h3 className="text-xl font-display font-bold uppercase tracking-tight">{rule.title}</h3>
                <p className="text-sm text-neutral-600 leading-relaxed">{rule.copy}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TIMETABLE SECTION 6: COMPLIMENTARY TRIAL CLASS CTA */}
      <section className="max-w-[1360px] mx-auto px-6 py-20 sm:py-24">
        <div className="bg-white border border-neutral-200 rounded-xl p-8 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-neutral-500">06 · First-Time Guests</p>
            <h2 className="text-3xl sm:text-4xl font-display font-bold uppercase tracking-tight mt-1">
              Experience Any Group Class With a Complimentary Trial Pass
            </h2>
            <p className="text-sm text-neutral-600 mt-2 leading-relaxed">
              Request a day pass through our Contact desk and our front reception will reserve your mat or turf bay.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('contact')}
              style={{ backgroundColor: accent }}
              className="px-6 py-3 text-sm font-semibold text-[#111315] rounded-lg hover:brightness-95 inline-flex items-center gap-2"
            >
              <span>Request Trial Class</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('memberships')}
              className="px-5 py-3 text-sm font-semibold border border-neutral-300 rounded-lg hover:bg-neutral-100"
            >
              Explore Unlimited Plans
            </button>
          </div>
        </div>
      </section>
    </>
  );
}

interface ContactPageProps {
  data: PublicBootstrapData;
  accent: string;
  onNavigate: (page: PublicPageId) => void;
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

/* ============================================================================
 * CONTACT PAGE — 6 DISTINCT SECTIONS
 * ============================================================================ */
export function ContactPage({
  data,
  accent,
  onNavigate,
  trialForm,
  setTrialField,
  handleEnquirySubmit,
}: ContactPageProps) {
  const { brand, branches } = data;
  const [selectedBranchId, setSelectedBranchId] = useState(branches[0]?.id || 'br_manhattan');
  const activeBranch = branches.find((b) => b.id === selectedBranchId) || branches[0];
  const dirInfo =
    (activeBranch && BRANCH_DIRECTIONS[activeBranch.id]) || {
      neighborhood: activeBranch?.city || 'City Center',
      transit: 'Direct metro and bus access within 5 minutes walking distance',
      parking: 'Validated on-site garage parking available for members and guests',
      coordinates: 'Multi-Branch Flagship Location',
      amenities: 'Strength floor · Group studios · Digital lockers · Recovery lounge',
    };

  return (
    <>
      {/* CONTACT SECTION 1: CONCIERGE HERO & DIRECT CHANNELS */}
      <section className="bg-[#111315] text-[#F5F5F0] py-20 border-b border-white/10">
        <div className="max-w-[1360px] mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-7">
            <p className="text-xs font-medium text-neutral-400 mb-3">
              Contact &amp; Concierge · Manhattan · Austin · Bengaluru
            </p>
            <h1
              className="font-display font-bold uppercase tracking-tight text-white leading-[0.98] text-balance"
              style={{ fontSize: 'clamp(2.75rem, 5vw, 4.5rem)' }}
            >
              Book a Free Trial, Tour a Club, or Connect With Our Team
            </h1>
            <p className="mt-4 text-base text-neutral-300 max-w-2xl leading-relaxed">
              Whether you want a complimentary day pass, corporate wellness pricing, or franchise SaaS licensing, our
              concierge team responds within 2 business hours.
            </p>
          </div>
          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="p-4 rounded-xl bg-[#171A1D] border border-white/10">
              <div className="flex items-center gap-2 text-[#C6FF45] text-xs font-mono">
                <Mail className="w-3.5 h-3.5" />
                <span>CONCIERGE EMAIL</span>
              </div>
              <p className="mt-1.5 font-medium text-white break-all">{brand.contactEmail}</p>
            </div>
            <div className="p-4 rounded-xl bg-[#171A1D] border border-white/10">
              <div className="flex items-center gap-2 text-[#C6FF45] text-xs font-mono">
                <Phone className="w-3.5 h-3.5" />
                <span>GLOBAL DESK</span>
              </div>
              <p className="mt-1.5 font-mono font-medium text-white">{brand.contactPhone}</p>
            </div>
          </div>
        </div>
      </section>

      {/* CONTACT SECTION 2: FREE TRIAL & ENQUIRY FORM (LIVE CRM INTEGRATION) */}
      <section className="max-w-[1360px] mx-auto px-6 py-20 sm:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5 space-y-5">
            <p className="text-xs font-medium text-neutral-500">02 · Live CRM Intake</p>
            <h2 className="text-4xl font-display font-bold uppercase tracking-tight">
              Schedule Your Visit or Send an Enquiry
            </h2>
            <p className="text-sm text-neutral-600 leading-relaxed">
              Every request submitted here enters our Receptionist and Gym Owner CRM pipeline immediately so our
              branch team can confirm your preferred time slot and coach introduction.
            </p>
            <ul className="space-y-2.5 text-sm text-neutral-700 pt-2">
              {[
                'Complimentary 1-day full floor & recovery pass',
                'Optional 20-minute movement & body composition baseline',
                'Zero sales pressure — transparent USD plan walkthrough',
              ].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-[#111315] shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <form
            onSubmit={handleEnquirySubmit}
            className="lg:col-span-7 bg-white border border-neutral-200 rounded-xl p-7 sm:p-9 space-y-4"
          >
            <div className="flex flex-wrap gap-2 pb-2">
              {(['Free Trial', 'Website'] as const).map((src) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => setTrialField('source', src)}
                  className={`px-4 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                    trialForm.source === src
                      ? 'bg-[#111315] text-white border-[#111315]'
                      : 'bg-[#F5F5F0] text-neutral-700 border-neutral-300'
                  }`}
                >
                  {src === 'Free Trial' ? 'Book Free Trial Pass' : 'General / Corporate Enquiry'}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-neutral-600 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="Alex Morgan"
                  value={trialForm.name}
                  onChange={(e) => setTrialField('name', e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#111315]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-600 mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="alex@company.com"
                  value={trialForm.email}
                  onChange={(e) => setTrialField('email', e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#111315]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-neutral-600 mb-1">Phone / WhatsApp</label>
                <input
                  type="tel"
                  required
                  placeholder="+1-212-555-0188"
                  value={trialForm.phone}
                  onChange={(e) => setTrialField('phone', e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#111315]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-600 mb-1">Preferred Club Branch</label>
                <select
                  value={trialForm.branchId}
                  onChange={(e) => setTrialField('branchId', e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#111315]"
                >
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.city})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-600 mb-1">
                Training Goal or Enquiry Details
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Strength coaching, Indian vegetarian fat-loss plan, or 25-seat corporate pass"
                value={trialForm.goal}
                onChange={(e) => setTrialField('goal', e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#111315]"
              />
            </div>

            {trialForm.feedback && (
              <div
                className={`p-3.5 rounded-lg text-xs font-medium ${
                  trialForm.feedback.type === 'ok'
                    ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                    : 'bg-red-50 border border-red-200 text-red-800'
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
              {trialForm.submitting
                ? 'Submitting to Concierge Desk...'
                : trialForm.source === 'Free Trial'
                  ? 'Confirm Complimentary Trial Pass'
                  : 'Submit Enquiry'}
            </button>
          </form>
        </div>
      </section>

      {/* CONTACT SECTION 3: GLOBAL CLUB LOCATIONS & LIVE OCCUPANCY */}
      <section className="bg-white border-y border-neutral-200 py-20 sm:py-24">
        <div className="max-w-[1360px] mx-auto px-6">
          <p className="text-xs font-medium text-neutral-500">03 · Multi-Branch Directory</p>
          <h2 className="text-4xl font-display font-bold uppercase tracking-tight mt-1 mb-10">
            Our Flagship Clubs &amp; Live Occupancy
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {branches.map((b) => {
              const pct = Math.min(100, Math.round((b.currentOccupancy / b.maxCapacity) * 100));
              return (
                <div
                  key={b.id}
                  className="bg-[#F5F5F0] border border-neutral-200 rounded-xl p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-neutral-500">
                      <span>{b.city}</span>
                      <span className="font-mono tabular-nums">{pct}% capacity</span>
                    </div>
                    <h3 className="text-2xl font-display font-bold uppercase tracking-tight mt-2">{b.name}</h3>
                    <p className="text-sm text-neutral-600 mt-2">{b.address}</p>
                    <p className="text-xs font-mono text-neutral-500 mt-3">{b.hours}</p>
                    <p className="text-xs font-mono text-neutral-600 mt-1">{b.phone}</p>
                  </div>
                  <div className="mt-6 pt-4 border-t border-neutral-300/70 flex items-center justify-between text-xs">
                    <span className="text-neutral-600">Manager: {b.managerName}</span>
                    <button
                      type="button"
                      onClick={() => setSelectedBranchId(b.id)}
                      className="font-semibold text-[#111315] hover:underline"
                    >
                      Arrival Info ↓
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CONTACT SECTION 4: INTERACTIVE BRANCH ARRIVAL, TRANSIT & PARKING GUIDE */}
      <section className="max-w-[1360px] mx-auto px-6 py-20 sm:py-24">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-medium text-neutral-500">04 · Arrival &amp; Parking</p>
            <h2 className="text-4xl font-display font-bold uppercase tracking-tight mt-1">
              Directions, Transit &amp; Amenities by Club
            </h2>
          </div>
          <div className="inline-flex flex-wrap gap-1 p-1 bg-white border border-neutral-200 rounded-lg">
            {branches.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setSelectedBranchId(b.id)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  selectedBranchId === b.id ? 'bg-[#111315] text-white' : 'text-neutral-600 hover:text-[#111315]'
                }`}
              >
                {b.name}
              </button>
            ))}
          </div>
        </div>

        {activeBranch && (
          <div className="bg-[#111315] text-[#F5F5F0] rounded-xl p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="flex items-center gap-2 text-[#C6FF45] font-mono text-xs">
                <MapPin className="w-4 h-4" />
                <span>{dirInfo.coordinates}</span>
              </div>
              <h3 className="text-3xl font-display font-bold uppercase tracking-tight text-white">
                {activeBranch.name} — {dirInfo.neighborhood}
              </h3>
              <p className="text-sm text-neutral-300">{activeBranch.address}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-white/10 text-xs">
                <div>
                  <p className="text-neutral-400 font-mono">PUBLIC TRANSIT</p>
                  <p className="text-neutral-200 mt-1 leading-relaxed">{dirInfo.transit}</p>
                </div>
                <div>
                  <p className="text-neutral-400 font-mono">PARKING &amp; VALET</p>
                  <p className="text-neutral-200 mt-1 leading-relaxed">{dirInfo.parking}</p>
                </div>
              </div>
              <p className="text-xs text-neutral-400 pt-2">On-site highlights: {dirInfo.amenities}</p>
            </div>
            <div className="lg:col-span-5 rounded-xl overflow-hidden border border-white/10">
              <SafeImage
                src={FITNEX_IMAGES.cardioFacility}
                alt={`${activeBranch.name} club entrance and interior`}
                className="w-full h-64 object-cover"
              />
            </div>
          </div>
        )}
      </section>

      {/* CONTACT SECTION 5: DEPARTMENT DESKS & FRANCHISE / ENTERPRISE INQUIRIES */}
      <section className="bg-white border-y border-neutral-200 py-20 sm:py-24">
        <div className="max-w-[1360px] mx-auto px-6">
          <p className="text-xs font-medium text-neutral-500">05 · Direct Department Contacts</p>
          <h2 className="text-4xl font-display font-bold uppercase tracking-tight mt-1 mb-10">
            Reach the Right Specialist Team
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 text-sm">
            {[
              {
                dept: 'Member Concierge',
                email: brand.contactEmail,
                sla: 'Response < 2 hrs',
                desc: 'Membership freezes, upgrades, locker reservations, and billing invoices.',
              },
              {
                dept: 'Personal Training Desk',
                email: 'coaching@fitnexpro.com',
                sla: 'Daily 06:00 – 21:00',
                desc: 'Coach pairings, movement screens, and 10-session transformation packs.',
              },
              {
                dept: 'Corporate Wellness',
                email: 'corporate@fitnexpro.com',
                sla: 'Teams of 10–500+',
                desc: 'Employer-subsidized memberships, quarterly USD billing, and team challenges.',
              },
              {
                dept: 'Franchise & SaaS Licensing',
                email: 'enterprise@fitnexpro.com',
                sla: 'Multi-branch onboarding',
                desc: 'White-label FITNEX PRO software deployments for independent gyms and chains.',
              },
            ].map((d) => (
              <div key={d.dept} className="p-6 bg-[#F5F5F0] border border-neutral-200 rounded-xl flex flex-col justify-between">
                <div>
                  <Building2 className="w-4 h-4 text-[#111315]" />
                  <h3 className="text-xl font-display font-bold uppercase tracking-tight mt-3">{d.dept}</h3>
                  <p className="text-xs text-neutral-600 mt-2 leading-relaxed">{d.desc}</p>
                </div>
                <div className="mt-5 pt-4 border-t border-neutral-300/70">
                  <p className="font-mono text-xs font-semibold text-[#111315] break-all">{d.email}</p>
                  <p className="text-[11px] text-neutral-500 mt-0.5">{d.sla}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CONTACT SECTION 6: VISIT PREPARATION CHECKLIST & FAQ */}
      <section className="max-w-[1360px] mx-auto px-6 py-20 sm:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-4">
            <p className="text-xs font-medium text-neutral-500">06 · First Visit Checklist</p>
            <h2 className="text-4xl font-display font-bold uppercase tracking-tight">
              What to Expect on Your First Day at {brand.businessName}
            </h2>
            <div className="space-y-3 pt-2">
              {FAQS.slice(2, 5).map((f) => (
                <div key={f.q} className="p-5 bg-white border border-neutral-200 rounded-xl">
                  <p className="text-sm font-semibold text-[#111315]">{f.q}</p>
                  <p className="text-xs text-neutral-600 mt-1.5 leading-relaxed">{f.a}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="lg:col-span-5 bg-[#111315] text-[#F5F5F0] rounded-xl p-8 space-y-4">
            <p className="font-mono text-xs text-[#C6FF45]">READY TO START TODAY?</p>
            <h3 className="text-3xl font-display font-bold uppercase tracking-tight text-white">
              Skip the Desk &amp; Activate Online in 60 Seconds
            </h3>
            <p className="text-sm text-neutral-300 leading-relaxed">
              Select a monthly, annual, student, or couple plan in USD and receive your active QR passport immediately.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('memberships')}
              style={{ backgroundColor: accent }}
              className="w-full py-3 text-sm font-semibold text-[#111315] rounded-lg hover:brightness-95 inline-flex items-center justify-center gap-2"
            >
              <span>Browse Membership Plans</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>
    </>
  );
}
