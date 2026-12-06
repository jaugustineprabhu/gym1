import React, { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { downloadStaticPdf } from '../lib/pdfExport';
import {
  BLOG_ARTICLES,
  PUBLIC_NAV_ITEMS,
  pathToPageId,
  type PublicPageId,
} from './siteData';
import { HomePage } from './pages/HomePage';
import { AboutPage, ProgramsPage } from './pages/AboutAndProgramsPages';
import { MembershipsPage, TrainersPage } from './pages/MembershipsAndTrainersPages';
import { ContactPage, TimetablePage } from './pages/TimetableAndContactPages';
import type {
  Branch,
  CouponCode,
  FitnessClass,
  GymBrand,
  MembershipPlan,
  UserProfile,
} from '../shared/types';

export interface PublicBootstrapData {
  brand: GymBrand;
  branches: Branch[];
  plans: MembershipPlan[];
  trainers: UserProfile[];
  classes: FitnessClass[];
  coupons: CouponCode[];
  stats: {
    totalBranches: number;
    activeAthletes: number;
    certifiedCoaches: number;
    weeklyClasses: number;
  };
}

interface PublicWebsiteProps {
  data: PublicBootstrapData;
  user: UserProfile | null;
  onOpenAuth: () => void;
  onOpenWorkspace: () => void;
  onSelectPlan: (plan: MembershipPlan) => void;
  onRefreshBootstrap: () => Promise<void>;
}

export function PublicWebsite({
  data,
  user,
  onOpenAuth,
  onOpenWorkspace,
  onSelectPlan,
  onRefreshBootstrap,
}: PublicWebsiteProps) {
  const { brand, branches } = data;
  const accent = brand.accentColor || '#C6FF45';

  // Multi-page URL router state synced with browser history
  const [activePage, setActivePage] = useState<PublicPageId>(() =>
    typeof window !== 'undefined' ? pathToPageId(window.location.pathname) : 'home'
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Shared interactive states across pages
  const [planFilter, setPlanFilter] = useState<string>('All');
  const [classFilter, setClassFilter] = useState<string>('All');
  const [branchFilter, setBranchFilter] = useState<string>('ALL');
  const [bookingClassId, setBookingClassId] = useState<string | null>(null);
  const [classToast, setClassToast] = useState<string | null>(null);
  const [copiedCoupon, setCopiedCoupon] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [activeArticle, setActiveArticle] = useState<(typeof BLOG_ARTICLES)[number] | null>(null);
  const [legalModal, setLegalModal] = useState<'privacy' | 'terms' | 'api' | null>(null);

  // Free trial / contact enquiry state
  const [trialForm, setTrialForm] = useState({
    name: '',
    email: '',
    phone: '',
    branchId: branches[0]?.id || 'br_manhattan',
    goal: 'Strength & Muscle Building',
    source: 'Free Trial' as 'Free Trial' | 'Website',
    submitting: false,
    feedback: null as { type: 'ok' | 'err'; text: string } | null,
  });

  useEffect(() => {
    const onPopState = () => {
      setActivePage(pathToPageId(window.location.pathname));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  function navigateTo(page: PublicPageId) {
    const target = PUBLIC_NAV_ITEMS.find((n) => n.id === page);
    if (target && typeof window !== 'undefined' && window.location.pathname !== target.path) {
      window.history.pushState({ page }, '', target.path);
    }
    setActivePage(page);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function setTrialField(field: string, value: string) {
    setTrialForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleClassBook(cls: FitnessClass) {
    if (!user) {
      onOpenAuth();
      return;
    }
    setBookingClassId(cls.id);
    setClassToast(null);
    try {
      const res = await apiRequest<{ action: string }>(`/api/classes/${cls.id}/book`, { method: 'POST' });
      await onRefreshBootstrap();
      const labels: Record<string, string> = {
        BOOKED: `Seat confirmed for ${cls.title} (${cls.dayOfWeek} ${cls.time}).`,
        WAITLISTED: `Added to priority waitlist for ${cls.title}.`,
        CANCELLED: `Cancelled reservation for ${cls.title}.`,
        LEFT_WAITLIST: `Removed from waitlist for ${cls.title}.`,
      };
      setClassToast(labels[res.action] || 'Timetable updated.');
    } catch (err) {
      setClassToast((err as Error).message);
    } finally {
      setBookingClassId(null);
    }
  }

  async function handleEnquirySubmit(e: React.FormEvent) {
    e.preventDefault();
    setTrialForm((prev) => ({ ...prev, submitting: true, feedback: null }));
    try {
      const res = await apiRequest<{ message: string }>('/api/public/enquiry', {
        method: 'POST',
        body: JSON.stringify({
          name: trialForm.name,
          email: trialForm.email,
          phone: trialForm.phone,
          branchId: trialForm.branchId,
          goal: trialForm.goal,
          source: trialForm.source,
        }),
      });
      setTrialForm((prev) => ({
        ...prev,
        name: '',
        email: '',
        phone: '',
        submitting: false,
        feedback: { type: 'ok', text: res.message },
      }));
    } catch (err) {
      setTrialForm((prev) => ({
        ...prev,
        submitting: false,
        feedback: { type: 'err', text: (err as Error).message },
      }));
    }
  }

  function handleCopyCoupon(code: string) {
    void navigator.clipboard?.writeText(code);
    setCopiedCoupon(code);
    setTimeout(() => setCopiedCoupon(null), 2000);
  }

  return (
    <div className="min-h-screen bg-[#F5F5F0] text-[#111315] flex flex-col">
      {/* 3-ZONE TOP BAR WITH 7 MULTIPAGE MENUS */}
      <header className="sticky top-0 z-40 bg-[#111315]/95 backdrop-blur-md border-b border-white/10 text-[#F5F5F0]">
        <div className="max-w-[1360px] mx-auto px-6 h-16 flex items-center justify-between gap-6">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => navigateTo('home')}
            className="font-display text-2xl font-bold tracking-tight uppercase text-white whitespace-nowrap shrink-0 text-left"
          >
            {brand.businessName}
          </button>

          {/* Zone 2: 7 Multipage Navigation Menus */}
          <nav aria-label="Primary site navigation" className="hidden lg:flex items-center gap-6 text-sm font-medium">
            {PUBLIC_NAV_ITEMS.map((item) => {
              const isActive = activePage === item.id;
              return (
                <a
                  key={item.id}
                  href={item.path}
                  onClick={(e) => {
                    e.preventDefault();
                    navigateTo(item.id);
                  }}
                  style={isActive ? { color: accent } : undefined}
                  className={`transition-colors whitespace-nowrap shrink-0 ${
                    isActive ? 'font-semibold' : 'text-neutral-300 hover:text-white'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action + Mobile Drawer Trigger */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={user ? onOpenWorkspace : onOpenAuth}
              style={{ backgroundColor: accent }}
              className="px-4 py-2 text-xs font-semibold text-[#111315] rounded-lg hover:brightness-95 transition-all whitespace-nowrap shrink-0"
            >
              {user ? 'Open Workspace' : 'Portal Login'}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="lg:hidden p-2 rounded-lg text-neutral-300 hover:text-white hover:bg-white/10"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile 7-Menu Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden px-6 py-4 bg-[#111315] border-t border-white/10 grid grid-cols-2 gap-2 text-sm">
            {PUBLIC_NAV_ITEMS.map((item) => {
              const isActive = activePage === item.id;
              return (
                <a
                  key={item.id}
                  href={item.path}
                  onClick={(e) => {
                    e.preventDefault();
                    navigateTo(item.id);
                  }}
                  style={isActive ? { color: accent } : undefined}
                  className={`py-2 px-2 rounded-md ${
                    isActive ? 'bg-white/10 font-semibold' : 'text-neutral-200 hover:bg-white/5'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </div>
        )}
      </header>

      {/* ACTIVE MULTIPAGE CONTENT */}
      <main className="flex-1">
        {activePage === 'home' && (
          <HomePage
            data={data}
            user={user}
            accent={accent}
            onNavigate={navigateTo}
            onOpenAuth={onOpenAuth}
            onOpenWorkspace={onOpenWorkspace}
            onSelectPlan={onSelectPlan}
            planFilter={planFilter}
            setPlanFilter={setPlanFilter}
            classFilter={classFilter}
            setClassFilter={setClassFilter}
            branchFilter={branchFilter}
            setBranchFilter={setBranchFilter}
            bookingClassId={bookingClassId}
            classToast={classToast}
            setClassToast={setClassToast}
            handleClassBook={handleClassBook}
            copiedCoupon={copiedCoupon}
            handleCopyCoupon={handleCopyCoupon}
            openFaq={openFaq}
            setOpenFaq={setOpenFaq}
            setActiveArticle={setActiveArticle}
            trialForm={trialForm}
            setTrialField={setTrialField}
            handleEnquirySubmit={handleEnquirySubmit}
          />
        )}

        {activePage === 'about' && (
          <AboutPage
            data={data}
            user={user}
            accent={accent}
            onNavigate={navigateTo}
            onOpenAuth={onOpenAuth}
            onOpenWorkspace={onOpenWorkspace}
          />
        )}

        {activePage === 'programs' && (
          <ProgramsPage
            data={data}
            user={user}
            accent={accent}
            onNavigate={navigateTo}
            onOpenAuth={onOpenAuth}
            onOpenWorkspace={onOpenWorkspace}
          />
        )}

        {activePage === 'memberships' && (
          <MembershipsPage
            data={data}
            accent={accent}
            onNavigate={navigateTo}
            onSelectPlan={onSelectPlan}
            planFilter={planFilter}
            setPlanFilter={setPlanFilter}
            copiedCoupon={copiedCoupon}
            handleCopyCoupon={handleCopyCoupon}
            openFaq={openFaq}
            setOpenFaq={setOpenFaq}
          />
        )}

        {activePage === 'trainers' && (
          <TrainersPage
            data={data}
            user={user}
            accent={accent}
            onNavigate={navigateTo}
            onOpenAuth={onOpenAuth}
            onOpenWorkspace={onOpenWorkspace}
          />
        )}

        {activePage === 'timetable' && (
          <TimetablePage
            data={data}
            user={user}
            accent={accent}
            onNavigate={navigateTo}
            classFilter={classFilter}
            setClassFilter={setClassFilter}
            branchFilter={branchFilter}
            setBranchFilter={setBranchFilter}
            bookingClassId={bookingClassId}
            classToast={classToast}
            setClassToast={setClassToast}
            handleClassBook={handleClassBook}
          />
        )}

        {activePage === 'contact' && (
          <ContactPage
            data={data}
            accent={accent}
            onNavigate={navigateTo}
            trialForm={trialForm}
            setTrialField={setTrialField}
            handleEnquirySubmit={handleEnquirySubmit}
          />
        )}
      </main>

      {/* SHARED MULTI-PAGE FOOTER */}
      <footer className="bg-[#111315] text-neutral-400 border-t border-white/10">
        <div className="max-w-[1360px] mx-auto px-6 py-16 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 text-sm">
          <div>
            <p className="font-display text-2xl font-bold uppercase tracking-tight text-white">{brand.businessName}</p>
            <p className="text-xs text-neutral-400 mt-3 leading-relaxed">
              {brand.tagline} Multi-branch fitness clubs and intelligent gym management SaaS with USD ($) default
              billing.
            </p>
            <p className="text-xs font-mono text-neutral-500 mt-4">{brand.address}</p>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-white mb-3">Website Pages</p>
            <ul className="space-y-2 text-xs">
              {PUBLIC_NAV_ITEMS.map((item) => (
                <li key={item.id}>
                  <a
                    href={item.path}
                    onClick={(e) => {
                      e.preventDefault();
                      navigateTo(item.id);
                    }}
                    className="hover:text-white transition-colors"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-white mb-3">Role Portals &amp; API</p>
            <ul className="space-y-2 text-xs">
              <li>
                <button type="button" onClick={user ? onOpenWorkspace : onOpenAuth} className="hover:text-white">
                  Member Performance Portal
                </button>
              </li>
              <li>
                <button type="button" onClick={user ? onOpenWorkspace : onOpenAuth} className="hover:text-white">
                  Trainer &amp; Dietitian Workspace
                </button>
              </li>
              <li>
                <button type="button" onClick={user ? onOpenWorkspace : onOpenAuth} className="hover:text-white">
                  Receptionist Front Desk
                </button>
              </li>
              <li>
                <button type="button" onClick={user ? onOpenWorkspace : onOpenAuth} className="hover:text-white">
                  Gym Owner &amp; Super Admin Console
                </button>
              </li>
              <li>
                <button type="button" onClick={() => setLegalModal('api')} className="hover:text-white">
                  Flutter / REST OpenAPI Spec
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => void downloadStaticPdf('/FITNEX_PRO_Documentation.pdf', 'FITNEX_PRO_Documentation.pdf')}
                  className="text-[#C6FF45] hover:underline font-medium"
                >
                  System Documentation (PDF)
                </button>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-white mb-3">Concierge &amp; Legal</p>
            <p className="text-xs text-neutral-300">{brand.contactEmail}</p>
            <p className="text-xs font-mono text-neutral-400 mt-1">{brand.contactPhone}</p>
            <div className="mt-4 flex flex-wrap gap-4 text-xs">
              <button type="button" onClick={() => setLegalModal('privacy')} className="hover:text-white underline">
                Privacy Policy
              </button>
              <button type="button" onClick={() => setLegalModal('terms')} className="hover:text-white underline">
                Terms &amp; Conditions
              </button>
            </div>
          </div>
        </div>

        <div className="border-t border-white/10">
          <div className="max-w-[1360px] mx-auto px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-neutral-500">
            <p>© {new Date().getFullYear()} {brand.businessName}. All rights reserved.</p>
            <p className="font-mono">Reporting Currency: USD ($) · Multi-Branch MERN SaaS</p>
          </div>
        </div>
      </footer>

      {/* BLOG ARTICLE READER MODAL */}
      {activeArticle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-2xl bg-[#F5F5F0] text-[#111315] rounded-xl border border-neutral-300 overflow-hidden">
            <div className="px-6 py-4 bg-[#111315] text-white flex items-center justify-between">
              <span className="text-xs font-mono text-neutral-400">
                {activeArticle.category} · {activeArticle.date} · {activeArticle.readTime}
              </span>
              <button type="button" onClick={() => setActiveArticle(null)} className="text-neutral-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 sm:p-8 space-y-4">
              <h3 className="text-2xl sm:text-3xl font-display font-bold uppercase tracking-tight">
                {activeArticle.title}
              </h3>
              <p className="text-sm text-neutral-700 leading-relaxed">{activeArticle.body}</p>
              <div className="pt-4 border-t border-neutral-300 flex justify-end">
                <button
                  type="button"
                  onClick={() => setActiveArticle(null)}
                  className="px-4 py-2 text-xs font-semibold bg-[#111315] text-white rounded-lg"
                >
                  Close Article
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* LEGAL & OPENAPI SPEC MODAL */}
      {legalModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-xl bg-[#F5F5F0] text-[#111315] rounded-xl border border-neutral-300 overflow-hidden">
            <div className="px-6 py-4 bg-[#111315] text-white flex items-center justify-between">
              <h3 className="font-display text-xl font-bold uppercase tracking-tight">
                {legalModal === 'privacy'
                  ? 'Privacy Policy'
                  : legalModal === 'terms'
                    ? 'Terms & Conditions'
                    : 'Flutter & REST API Spec'}
              </h3>
              <button type="button" onClick={() => setLegalModal(null)} className="text-neutral-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 text-sm text-neutral-700 space-y-3 leading-relaxed max-h-[70vh] overflow-y-auto">
              {legalModal === 'privacy' && (
                <>
                  <p>
                    {brand.businessName} protects member identity, body composition metrics, attendance records, and
                    payment invoices using salted scrypt password hashing, signed JWT authentication, and strict
                    role-based access control.
                  </p>
                  <p>
                    AI coaching prompts are routed exclusively through our secure backend and never expose private keys
                    or cross-tenant member records.
                  </p>
                </>
              )}
              {legalModal === 'terms' && (
                <>
                  <p>
                    All membership plans, personal training bookings, and corporate invoices are denominated in USD ($).
                    International transactions via INR gateways record the exact settlement currency and live FX rate.
                  </p>
                  <p>
                    Members may freeze active subscriptions inside the Member Portal and cancel 1-on-1 training slots
                    prior to session start to release trainer availability.
                  </p>
                </>
              )}
              {legalModal === 'api' && (
                <>
                  <p>
                    FITNEX PRO provides a Flutter-ready REST API on <span className="font-mono">/api/*</span> with live
                    OpenAPI metadata at <span className="font-mono">GET /api/docs</span>.
                  </p>
                  <p className="font-mono text-xs bg-white p-3 rounded-lg border border-neutral-200">
                    POST /api/auth/login · GET /api/member/dashboard · POST /api/attendance/checkin · POST
                    /api/appointments · POST /api/memberships/checkout
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
