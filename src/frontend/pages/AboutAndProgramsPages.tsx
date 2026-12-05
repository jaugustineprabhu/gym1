import React from 'react';
import {
  ArrowRight,
  Award,
  Check,
  Cpu,
  HeartPulse,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { FITNEX_IMAGES, SafeImage } from '../assets';
import {
  ABOUT_TIMELINE,
  LEADERSHIP_TEAM,
  STUDIO_SPECS,
  type PublicPageId,
} from '../siteData';
import type { PublicBootstrapData } from '../PublicWebsite';
import type { UserProfile } from '../../shared/types';

interface SharedPageProps {
  data: PublicBootstrapData;
  user: UserProfile | null;
  accent: string;
  onNavigate: (page: PublicPageId) => void;
  onOpenAuth: () => void;
  onOpenWorkspace: () => void;
}

/* ============================================================================
 * ABOUT US PAGE — 6 DISTINCT SECTIONS
 * ============================================================================ */
export function AboutPage({ data, accent, onNavigate }: SharedPageProps) {
  const { brand, stats, branches } = data;

  return (
    <>
      {/* ABOUT SECTION 1: HERO & BRAND MANIFESTO */}
      <section className="relative bg-[#111315] text-[#F5F5F0] overflow-hidden">
        <div className="relative min-h-[460px] flex items-center">
          <SafeImage
            src={FITNEX_IMAGES.cardioFacility}
            alt="Architectural cardio floor and timber reception at FITNEX PRO"
            priority
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#111315]/95 via-[#111315]/80 to-[#111315]/35" />
          <div className="relative z-10 max-w-[1360px] mx-auto px-6 py-20 w-full">
            <p className="text-xs font-medium text-neutral-300 tracking-wide mb-3">
              About {brand.businessName} · Global Performance Clubs &amp; Intelligent Gym Platform
            </p>
            <h1
              className="font-display font-bold uppercase tracking-tight text-white leading-[0.98] max-w-3xl text-balance"
              style={{ fontSize: 'clamp(2.75rem, 5vw, 4.5rem)' }}
            >
              Architecture, Exercise Science, and Software Built as One System
            </h1>
            <p className="mt-5 text-base text-neutral-200 max-w-2xl leading-relaxed">
              Founded in 2021, {brand.businessName} reimagines what a serious training club looks and operates like —
              combining competition-grade floors, accredited sports science faculty, and a real-time multi-branch SaaS
              backbone.
            </p>
          </div>
        </div>
      </section>

      {/* ABOUT SECTION 2: FOUNDING STORY & MULTI-CLUB TIMELINE */}
      <section className="max-w-[1360px] mx-auto px-6 py-20 sm:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-5 space-y-4">
            <p className="text-xs font-medium text-neutral-500">02 · Our Evolution</p>
            <h2 className="text-4xl font-display font-bold uppercase tracking-tight">
              From One Lifting Floor to Three Global Cities
            </h2>
            <p className="text-sm text-neutral-600 leading-relaxed">
              We started with a simple observation: high-performing individuals deserve spaces where Olympic barbells,
              mobility studios, clinical dietitians, and frictionless digital scheduling coexist without big-box
              overcrowding.
            </p>
            <div className="pt-4 grid grid-cols-2 gap-6 border-t border-neutral-300">
              <div>
                <p className="font-mono text-3xl font-semibold text-[#111315] tabular-nums">
                  {stats.activeAthletes.toLocaleString()}+
                </p>
                <p className="text-xs text-neutral-500 mt-1">Active members across {branches.length} clubs</p>
              </div>
              <div>
                <p className="font-mono text-3xl font-semibold text-[#111315] tabular-nums">4.94 / 5</p>
                <p className="text-xs text-neutral-500 mt-1">Verified coaching &amp; facility rating</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 divide-y divide-neutral-300/80 border-t border-b border-neutral-300/80">
            {ABOUT_TIMELINE.map((item) => (
              <div key={item.year} className="py-6 grid grid-cols-1 sm:grid-cols-12 gap-3">
                <p className="sm:col-span-2 font-mono text-lg font-semibold text-[#111315] tabular-nums">{item.year}</p>
                <div className="sm:col-span-10">
                  <h3 className="text-xl font-display font-bold uppercase tracking-tight">{item.title}</h3>
                  <p className="text-sm text-neutral-600 mt-1.5 leading-relaxed">{item.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ABOUT SECTION 3: FOUR ARCHITECTURAL & COACHING PILLARS */}
      <section className="bg-white border-y border-neutral-200 py-20 sm:py-24">
        <div className="max-w-[1360px] mx-auto px-6">
          <p className="text-xs font-medium text-neutral-500">03 · Core Pillars</p>
          <h2 className="text-4xl sm:text-5xl font-display font-bold uppercase tracking-tight mt-1 mb-12">
            What Sets Every {brand.businessName} Club Apart
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                icon: <Award className="w-5 h-5" />,
                title: 'Competition Equipment',
                copy: 'Calibrated steel plates, Eleiko racks, Woodway curved runners, and Concept2 ergometers maintained on a strict preventative cycle.',
              },
              {
                icon: <HeartPulse className="w-5 h-5" />,
                title: 'Clinical Sports Science',
                copy: 'Every trainer holds accredited strength or dietetics credentials; programming is backed by quarterly body composition scans.',
              },
              {
                icon: <Cpu className="w-5 h-5" />,
                title: 'Intelligent SaaS Platform',
                copy: 'Unified QR check-in, live occupancy telemetry, double-booking prevention, and Gemini-powered workout & diet coaching.',
              },
              {
                icon: <ShieldCheck className="w-5 h-5" />,
                title: 'Transparent USD Billing',
                copy: 'Clear pricing in USD ($) with explicit FX conversion on international gateways, self-serve membership freeze, and zero hidden traps.',
              },
            ].map((pillar) => (
              <div key={pillar.title} className="bg-[#F5F5F0] border border-neutral-200 rounded-xl p-6">
                <div className="w-10 h-10 rounded-lg bg-[#111315] text-[#C6FF45] flex items-center justify-center">
                  {pillar.icon}
                </div>
                <h3 className="text-xl font-display font-bold uppercase tracking-tight mt-4">{pillar.title}</h3>
                <p className="text-sm text-neutral-600 mt-2 leading-relaxed">{pillar.copy}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ABOUT SECTION 4: EXECUTIVE LEADERSHIP & ADVISORY BOARD */}
      <section className="max-w-[1360px] mx-auto px-6 py-20 sm:py-24">
        <p className="text-xs font-medium text-neutral-500">04 · Leadership &amp; Clinical Advisory</p>
        <h2 className="text-4xl sm:text-5xl font-display font-bold uppercase tracking-tight mt-1 mb-12">
          The Team Guiding Our Clubs &amp; Methodology
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {LEADERSHIP_TEAM.map((leader) => (
            <div key={leader.name} className="bg-white border border-neutral-200 rounded-xl p-6 flex flex-col justify-between">
              <div>
                <div className="w-12 h-12 rounded-lg bg-[#111315] text-[#C6FF45] font-display text-xl font-bold flex items-center justify-center">
                  {leader.name
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)}
                </div>
                <h3 className="text-xl font-display font-bold uppercase tracking-tight mt-4">{leader.name}</h3>
                <p className="text-xs font-semibold text-neutral-700 mt-0.5">{leader.title}</p>
                <p className="text-[11px] font-mono text-neutral-500 mt-2">{leader.credentials}</p>
                <p className="text-xs text-neutral-600 mt-3 leading-relaxed">{leader.bio}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ABOUT SECTION 5: TECHNOLOGY & MULTI-BRANCH OPERATING SYSTEM */}
      <section className="bg-[#111315] text-[#F5F5F0] py-20 sm:py-24">
        <div className="max-w-[1360px] mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs font-medium text-neutral-400">05 · Proprietary Platform</p>
            <h2 className="text-4xl sm:text-5xl font-display font-bold uppercase tracking-tight text-white">
              Powered by Our Own Multi-Tenant Gym Operating System
            </h2>
            <p className="text-sm text-neutral-300 leading-relaxed">
              Every member, coach, receptionist, and club owner runs on the same real-time MERN architecture. From
              instant QR gate scans to trainer commission payroll and AI executive analytics, our software removes
              administrative friction so coaches can focus on human performance.
            </p>
            <ul className="space-y-2.5 text-sm text-neutral-200 pt-2">
              {[
                'Role-based portals for Members, Trainers, Receptionists, Gym Owners & Super Admins',
                'Transactional slot locking prevents double-booked Personal Training sessions',
                'White-label branding engine supports independent studios and multi-city franchises',
                'Flutter-ready REST API & OpenAPI documentation at /api/docs',
              ].map((pt) => (
                <li key={pt} className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#C6FF45] shrink-0 mt-0.5" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="lg:col-span-6 rounded-xl overflow-hidden border border-white/10">
            <SafeImage
              src={FITNEX_IMAGES.heroGym}
              alt="FITNEX PRO strength floor engineered with acoustic lighting"
              className="w-full h-[380px] object-cover"
            />
          </div>
        </div>
      </section>

      {/* ABOUT SECTION 6: SAFETY, SANITATION STANDARDS & VISIT CTA */}
      <section className="max-w-[1360px] mx-auto px-6 py-20 sm:py-24">
        <div className="bg-white border border-neutral-200 rounded-xl p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8 space-y-3">
            <p className="text-xs font-medium text-neutral-500">06 · Club Standards &amp; Hospitality</p>
            <h2 className="text-3xl sm:text-4xl font-display font-bold uppercase tracking-tight">
              Hospital-Grade Air Exchange, Logged Equipment Inspections &amp; Private Tours
            </h2>
            <p className="text-sm text-neutral-600 leading-relaxed max-w-2xl">
              All clubs maintain MERV-15 HEPA filtration, 90-minute floor sanitation cycles, audited equipment service
              logs, and complimentary towel and electrolyte hydration stations. Experience a flagship club in person.
            </p>
          </div>
          <div className="lg:col-span-4 flex flex-wrap lg:justify-end gap-3">
            <button
              type="button"
              onClick={() => onNavigate('contact')}
              style={{ backgroundColor: accent }}
              className="px-6 py-3 text-sm font-semibold text-[#111315] rounded-lg hover:brightness-95 inline-flex items-center gap-2"
            >
              <span>Schedule a Club Tour</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('memberships')}
              className="px-5 py-3 text-sm font-semibold border border-neutral-300 rounded-lg hover:bg-neutral-100"
            >
              View Plans
            </button>
          </div>
        </div>
      </section>
    </>
  );
}

/* ============================================================================
 * PROGRAMS PAGE — 6 DISTINCT SECTIONS
 * ============================================================================ */
export function ProgramsPage({ user, accent, onNavigate, onOpenAuth, onOpenWorkspace }: SharedPageProps) {
  return (
    <>
      {/* PROGRAMS SECTION 1: HERO BANNER */}
      <section className="relative bg-[#111315] text-[#F5F5F0] overflow-hidden">
        <div className="relative min-h-[440px] flex items-center">
          <SafeImage
            src={FITNEX_IMAGES.groupHiit}
            alt="Athletes training with prowler sleds and ergometers inside FITNEX PRO"
            priority
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#111315]/95 via-[#111315]/78 to-[#111315]/30" />
          <div className="relative z-10 max-w-[1360px] mx-auto px-6 py-20 w-full">
            <p className="text-xs font-medium text-neutral-300 mb-3">
              Training Programs · 5 Core Disciplines · All Fitness Levels
            </p>
            <h1
              className="font-display font-bold uppercase tracking-tight text-white leading-[0.98] max-w-3xl text-balance"
              style={{ fontSize: 'clamp(2.75rem, 5vw, 4.5rem)' }}
            >
              Structured Training Systems Engineered for Real Progression
            </h1>
            <p className="mt-5 text-base text-neutral-200 max-w-2xl leading-relaxed">
              Whether your objective is barbell strength, fat recomposition, marathon engine, or joint longevity, every
              program pairs hands-on coaching with measurable progress logs.
            </p>
          </div>
        </div>
      </section>

      {/* PROGRAMS SECTION 2: 1-ON-1 PERSONAL TRAINING & BIOMECHANICS */}
      <section className="max-w-[1360px] mx-auto px-6 py-20 sm:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 rounded-xl overflow-hidden bg-[#111315]">
            <SafeImage
              src={FITNEX_IMAGES.personalTraining}
              alt="Personal trainer guiding kettlebell mechanics"
              className="w-full h-[400px] object-cover"
            />
          </div>
          <div className="lg:col-span-6 space-y-4">
            <p className="text-xs font-medium text-neutral-500">02 · Personal Training · $25 / Session</p>
            <h2 className="text-4xl font-display font-bold uppercase tracking-tight">
              1-on-1 Strength, Hypertrophy &amp; Movement Coaching
            </h2>
            <p className="text-sm text-neutral-600 leading-relaxed">
              Every private training client begins with a 45-minute mobility, squat/hinge biomechanics, and body
              composition baseline. Your coach assigns structured 8-week workout blocks directly inside your Member
              Portal with live rest timers and progressive load targets.
            </p>
            <ul className="space-y-2 text-sm text-neutral-700 pt-2">
              {[
                'Dedicated NSCA-CSCS or USAW certified strength coach',
                'Concurrency-locked time slots — zero scheduling conflicts',
                'Monthly circumference, body fat %, and lean mass assessments',
              ].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-[#111315] shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div className="pt-3 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => (user ? onOpenWorkspace() : onOpenAuth())}
                style={{ backgroundColor: accent }}
                className="px-5 py-2.5 text-sm font-semibold text-[#111315] rounded-lg hover:brightness-95"
              >
                Book 1-on-1 Assessment
              </button>
              <button
                type="button"
                onClick={() => onNavigate('trainers')}
                className="px-5 py-2.5 text-sm font-semibold border border-neutral-300 rounded-lg hover:bg-neutral-100"
              >
                Browse Coaches
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* PROGRAMS SECTION 3: HIIT, CROSSFIT & METABOLIC CONDITIONING */}
      <section className="bg-[#111315] text-[#F5F5F0] py-20 sm:py-24">
        <div className="max-w-[1360px] mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-4">
            <p className="text-xs font-medium text-neutral-400">03 · Group Conditioning · Max 16 Athletes</p>
            <h2 className="text-4xl font-display font-bold uppercase tracking-tight text-white">
              Hyrox Turf, Sled Conditioning &amp; Metabolic HIIT
            </h2>
            <p className="text-sm text-neutral-300 leading-relaxed">
              Engineered 45–50 minute sessions blending Zone 2 aerobic intervals, heavy prowler pushes, SkiErgs,
              RowErgs, and kettlebell complexes. Strict athlete caps ensure every participant gets dedicated equipment
              and real-time form cues.
            </p>
            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-white/10 font-mono">
              <div>
                <p className="text-2xl font-semibold text-[#C6FF45] tabular-nums">50m</p>
                <p className="text-[11px] font-sans text-neutral-400 mt-0.5">Session length</p>
              </div>
              <div>
                <p className="text-2xl font-semibold text-white tabular-nums">16</p>
                <p className="text-[11px] font-sans text-neutral-400 mt-0.5">Max turf spots</p>
              </div>
              <div>
                <p className="text-2xl font-semibold text-white tabular-nums">Auto</p>
                <p className="text-[11px] font-sans text-neutral-400 mt-0.5">Waitlist promotion</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('timetable')}
              style={{ backgroundColor: accent }}
              className="mt-4 px-5 py-2.5 text-sm font-semibold text-[#111315] rounded-lg hover:brightness-95 inline-flex items-center gap-2"
            >
              <span>Reserve a Turf Class</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          <div className="lg:col-span-6 rounded-xl overflow-hidden border border-white/10">
            <SafeImage
              src={FITNEX_IMAGES.groupHiit}
              alt="Group HIIT and Hyrox turf conditioning bay"
              className="w-full h-[380px] object-cover"
            />
          </div>
        </div>
      </section>

      {/* PROGRAMS SECTION 4: YOGA, PILATES & MOBILITY SANCTUARY */}
      <section className="bg-white border-b border-neutral-200 py-20 sm:py-24">
        <div className="max-w-[1360px] mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 rounded-xl overflow-hidden">
            <SafeImage
              src={FITNEX_IMAGES.yogaStudio}
              alt="Sunlit hardwood boutique yoga sanctuary studio"
              className="w-full h-[380px] object-cover"
            />
          </div>
          <div className="lg:col-span-6 space-y-4">
            <p className="text-xs font-medium text-neutral-500">04 · Mind, Breath &amp; Joint Longevity</p>
            <h2 className="text-4xl font-display font-bold uppercase tracking-tight">
              Sunlit Vinyasa, Athletic Pilates &amp; Mobility Flow
            </h2>
            <p className="text-sm text-neutral-600 leading-relaxed">
              Strength without range of motion plateaus fast. Our acoustic oak studios host E-RYT 500 vinyasa flows,
              reformer core conditioning, and guided nervous-system down-regulation sessions designed specifically to
              complement heavy resistance training.
            </p>
            <div className="grid grid-cols-2 gap-4 pt-3 text-xs text-neutral-600">
              <div className="p-4 bg-[#F5F5F0] rounded-lg border border-neutral-200">
                <p className="font-semibold text-[#111315]">Power Vinyasa &amp; Breathwork</p>
                <p className="mt-1">Thoracic rotation, hip opening, and diaphragmatic recovery.</p>
              </div>
              <div className="p-4 bg-[#F5F5F0] rounded-lg border border-neutral-200">
                <p className="font-semibold text-[#111315]">Core Pilates &amp; Prehab</p>
                <p className="mt-1">Deep stabilizer endurance and spinal decompression protocols.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PROGRAMS SECTION 5: CLINICAL NUTRITION & INDIAN/GLOBAL MACRO LAB */}
      <section className="max-w-[1360px] mx-auto px-6 py-20 sm:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-4">
            <p className="text-xs font-medium text-neutral-500">05 · Clinical Dietetics · $30 / Consultation</p>
            <h2 className="text-4xl font-display font-bold uppercase tracking-tight">
              Indian &amp; Global Sports Nutrition Architecture
            </h2>
            <p className="text-sm text-neutral-600 leading-relaxed">
              Forget generic one-size-fits-all meal PDFs. Our registered sports dietitians build practical calorie,
              protein, and hydration protocols spanning high-protein Indian vegetarian cuisine (paneer tikka, moong dal
              chilla, soya bhurji) as well as Mediterranean and Western athletic prep.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => (user ? onOpenWorkspace() : onOpenAuth())}
                className="px-5 py-2.5 text-sm font-semibold bg-[#111315] text-white rounded-lg hover:bg-[#202428] inline-flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4 text-[#C6FF45]" />
                <span>Try AI Diet &amp; Macro Planner</span>
              </button>
            </div>
          </div>
          <div className="lg:col-span-6 rounded-xl overflow-hidden">
            <SafeImage
              src={FITNEX_IMAGES.nutritionPrep}
              alt="High-protein athlete nutrition bowls with grilled salmon and spiced paneer"
              className="w-full h-[380px] object-cover"
            />
          </div>
        </div>
      </section>

      {/* PROGRAMS SECTION 6: RECOVERY SUITES & PROGRAM-TO-GOAL MATRIX */}
      <section className="bg-white border-t border-neutral-200 py-20 sm:py-24">
        <div className="max-w-[1360px] mx-auto px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div>
              <p className="text-xs font-medium text-neutral-500">06 · Program Matrix &amp; Recovery</p>
              <h2 className="text-4xl font-display font-bold uppercase tracking-tight mt-1">
                Match Your Fitness Goal to the Right Track
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('memberships')}
              className="text-sm font-semibold text-[#111315] hover:underline inline-flex items-center gap-1.5"
            >
              <span>Compare Membership Plans</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="overflow-x-auto border border-neutral-200 rounded-xl">
            <table className="w-full text-left text-sm border-collapse">
              <thead className="bg-[#F5F5F0] text-xs text-neutral-500 border-b border-neutral-200">
                <tr>
                  <th className="py-3.5 px-5 font-medium">Primary Goal</th>
                  <th className="py-3.5 px-5 font-medium">Recommended Weekly Split</th>
                  <th className="py-3.5 px-5 font-medium">Nutrition &amp; Recovery Pair</th>
                  <th className="py-3.5 px-5 font-medium text-right">Best Tier</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {[
                  {
                    goal: 'Fat Loss & Lean Recomposition',
                    split: '3× Strength + 2× HIIT Turf + 1× Vinyasa',
                    pair: '350 kcal deficit · 2.0g/kg protein · Infrared sauna',
                    tier: 'Standard ($79/mo)',
                  },
                  {
                    goal: 'Hypertrophy & Barbell Strength',
                    split: '4× Periodized Strength + 1× 1-on-1 PT',
                    pair: 'Progressive load logs · Quarterly DEXA · Cold plunge',
                    tier: 'Premium ($129/mo)',
                  },
                  {
                    goal: 'Endurance & Hyrox Conditioning',
                    split: '2× Zone 2 Skyline Runners + 2× Sled Conditioning',
                    pair: 'Electrolyte hydration target · Carbohydrate timing',
                    tier: 'Annual Pro ($999/yr)',
                  },
                  {
                    goal: 'Posture, Mobility & Stress Recovery',
                    split: '3× Yoga / Pilates Sanctuary + 2× Guided Strength',
                    pair: 'Breathwork · Monthly movement assessment',
                    tier: 'Standard ($79/mo)',
                  },
                ].map((row) => (
                  <tr key={row.goal} className="hover:bg-[#F5F5F0]/60">
                    <td className="py-4 px-5 font-semibold text-[#111315]">{row.goal}</td>
                    <td className="py-4 px-5 text-neutral-700">{row.split}</td>
                    <td className="py-4 px-5 text-xs text-neutral-600">{row.pair}</td>
                    <td className="py-4 px-5 text-right font-mono text-xs font-semibold tabular-nums">{row.tier}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-4 gap-4 text-xs text-neutral-600">
            {STUDIO_SPECS.map((s) => (
              <div key={s.name} className="p-4 bg-[#F5F5F0] border border-neutral-200 rounded-lg">
                <p className="font-semibold text-[#111315]">{s.name}</p>
                <p className="font-mono text-[11px] text-neutral-500 mt-1">{s.area} · {s.capacity}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
