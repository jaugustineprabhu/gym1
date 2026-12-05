export type PublicPageId =
  | 'home'
  | 'about'
  | 'programs'
  | 'memberships'
  | 'trainers'
  | 'timetable'
  | 'contact';

export const PUBLIC_NAV_ITEMS: { id: PublicPageId; label: string; path: string }[] = [
  { id: 'home', label: 'Home', path: '/' },
  { id: 'about', label: 'About Us', path: '/about' },
  { id: 'programs', label: 'Programs', path: '/programs' },
  { id: 'memberships', label: 'Memberships', path: '/memberships' },
  { id: 'trainers', label: 'Trainers', path: '/trainers' },
  { id: 'timetable', label: 'Timetable', path: '/timetable' },
  { id: 'contact', label: 'Contact', path: '/contact' },
];

export function pathToPageId(pathname: string): PublicPageId {
  const clean = pathname.replace(/\/+$/, '') || '/';
  const found = PUBLIC_NAV_ITEMS.find((item) => item.path === clean);
  return found ? found.id : 'home';
}

export const BLOG_ARTICLES = [
  {
    id: 'art_1',
    category: 'Strength Physiology',
    date: 'Nov 2026',
    readTime: '5 min read',
    title: 'Progressive Overload Without Joint Fatigue: Structuring 8-Week Strength Blocks',
    excerpt:
      'How RPE autoregulation, tempo eccentrics, and deload intervals produce measurable barbell gains for busy professionals.',
    body: 'Sustainable strength gains depend on managing systemic fatigue alongside mechanical tension. Across our Manhattan and Austin clubs, athletes following an 8-week wave loading block (3 weeks progressive overload followed by a 1-week 40% volume deload) recorded a 14% average increase in compound lift output while cutting tendon irritation reports in half. Track every working set inside the FITNEX PRO Member Portal and pair heavy lower-body days with 45 minutes of thoracic and hip mobility work.',
  },
  {
    id: 'art_2',
    category: 'Sports Nutrition',
    date: 'Nov 2026',
    readTime: '6 min read',
    title: 'High-Protein Vegetarian & Indian Meal Architecture for Lean Recomposition',
    excerpt:
      'Hitting 1.8g–2.2g of protein per kilogram using grilled paneer, moong dal chilla, soya bhurji, and Greek yogurt without excess calories.',
    body: 'Vegetarian athletes often struggle to clear 130g of daily protein without overshooting total calories. Pairing lean dairy (low-fat paneer, hung curd, whey isolate) with legumes and textured soy protein bridges the leucine gap cleanly. Our clinical dietitians recommend anchoring each meal around 30–40g of complete protein, timing complex carbohydrates around training windows, and maintaining 3.2L+ daily electrolyte hydration.',
  },
  {
    id: 'art_3',
    category: 'Conditioning',
    date: 'Oct 2026',
    readTime: '4 min read',
    title: 'Zone 2 Aerobic Base vs. High-Output Sled Intervals: Finding the 80/20 Ratio',
    excerpt:
      'Why pairing low-intensity ergometer sessions with two weekly Hyrox-style sled blocks accelerates fat loss and cardiac recovery.',
    body: 'High-intensity interval training delivers sharp VO2 max improvements, yet stacking five all-out sessions per week elevates resting cortisol and stalls recovery. At FITNEX PRO, we program 80% of conditioning volume in conversational Zone 2 (65–72% max heart rate) on curved treadmills and RowErgs, reserving 20% for structured sled pushes, ski ergs, and battle rope thresholds.',
  },
];

export const TRANSFORMATIONS = [
  {
    name: 'Karan Malhotra',
    role: 'Product Director · Bengaluru Indiranagar',
    coach: 'Coach Marcus Vance & Dr. Ananya Rao',
    outcome: '-11.4 kg fat mass & +3.2 kg lean muscle in 16 weeks',
    quote:
      'Pairing Coach Marcus strength programming with Dr. Ananya Indian macro plan transformed my energy at work and dropped my body fat from 24% to 14.5%.',
  },
  {
    name: 'Elena Gallagher',
    role: 'Architect · Manhattan Flagship',
    coach: 'Coach Elena Rostova',
    outcome: '1.75x bodyweight deadlift & zero chronic lower-back stiffness',
    quote:
      'Before joining FITNEX PRO I bounced between crowded big-box gyms. Here every session has clear intent, real coaching cues, and spotless strength platforms.',
  },
  {
    name: 'David Chen',
    role: 'Founder · Austin South Congress',
    coach: 'Coach Marcus Vance',
    outcome: '-6 min off half-marathon PR while adding 18 kg to back squat',
    quote:
      'The digital QR access, instant class booking, and quarterly body composition tracking keep me accountable even during heavy travel months.',
  },
];

export const FAQS = [
  {
    q: 'Are all membership plans billed in USD ($) with transparent taxes?',
    a: 'Yes. USD ($) is our default pricing and reporting currency across all clubs. For international members paying via Indian gateways such as Razorpay or Cashfree, checkout displays both the USD invoice total and the exact INR charge with the live conversion rate.',
  },
  {
    q: 'Can I pause or freeze my membership when traveling?',
    a: 'Standard, Premium, and Annual members can freeze their subscription directly inside the Member Portal with zero desk paperwork. Your billing cycle extends automatically by the paused days.',
  },
  {
    q: 'How does double-booking prevention work for Personal Training?',
    a: 'Every trainer calendar syncs in real time with transactional slot locking in our backend. Once a 1-on-1 time slot is confirmed, it immediately clears from availability across web and reception desks.',
  },
  {
    q: 'Does FITNEX PRO support multi-branch clubs and franchise white-labeling?',
    a: 'Yes. Gym Owners and Super Admins can customize business name, brand accent color, contact details, tax rates, plan pricing, and create unlimited branches from the Admin Dashboard.',
  },
  {
    q: 'What should I bring to my complimentary Free Trial session?',
    a: 'Bring clean athletic training shoes and a reusable bottle. Towels, filtered electrolyte water, digital lockers, and a 20-minute baseline movement screen are included at check-in.',
  },
];

export const ABOUT_TIMELINE = [
  {
    year: '2021',
    title: 'Manhattan Flagship Groundbreaking',
    detail:
      'Opened our first 18,000 sq ft architectural strength and conditioning club in Hudson Yards with competition-calibrated lifting platforms.',
  },
  {
    year: '2023',
    title: 'Austin South Congress & Recovery Suites',
    detail:
      'Expanded to Texas with sunlit timber yoga sanctuaries, Hyrox performance turf, infrared saunas, and cold plunge recovery bays.',
  },
  {
    year: '2024',
    title: 'Bengaluru Indiranagar & Global Nutrition Lab',
    detail:
      'Launched our international club in India alongside registered sports dietitians specializing in Indian and global macro programming.',
  },
  {
    year: '2026',
    title: 'FITNEX PRO Multi-Tenant SaaS & AI Platform',
    detail:
      'Unified QR access control, multi-currency USD/INR billing, real-time occupancy telemetry, and Gemini-powered athlete coaching across every club.',
  },
];

export const LEADERSHIP_TEAM = [
  {
    name: 'Vikram Deshmukh',
    title: 'Founder & Chief Executive Officer',
    credentials: 'Ex-Olympic Weightlifting Coach · MBA Wharton',
    bio: 'Architected FITNEX PRO to bridge luxury athletic spaces with enterprise-grade multi-branch gym software.',
  },
  {
    name: 'Dr. Claire Bennett',
    title: 'VP of Exercise Science & Coaching',
    credentials: 'PhD Kinesiology · CSCS*D',
    bio: 'Oversees trainer accreditation, biomechanical screening protocols, and periodized programming standards across all clubs.',
  },
  {
    name: 'Dr. Ananya Rao',
    title: 'Director of Clinical Sports Nutrition',
    credentials: 'RD, CSSD · MSc Human Nutrition',
    bio: 'Leads our nutrition database covering Indian vegetarian, global athletic, and metabolic recomposition protocols.',
  },
  {
    name: 'Daniel Brooks',
    title: 'Head of Club Architecture & Operations',
    credentials: 'AIA · 14 yrs Hospitality & Wellness Design',
    bio: 'Designs acoustic zoning, lighting ergonomics, air-filtration standards, and preventative equipment maintenance schedules.',
  },
];

export const STUDIO_SPECS = [
  {
    name: 'Architectural Strength Floor',
    capacity: '48 concurrent athletes',
    area: '7,400 sq ft',
    equipment: '14 Eleiko competition power racks, calibrated steel plates, dumbbells up to 60 kg, Pit Shark belt squat',
  },
  {
    name: 'Hyrox & Performance Turf',
    capacity: '16 athletes / class',
    area: '3,200 sq ft',
    equipment: '40m shock-absorbing turf lane, Torque Tank sleds, Concept2 RowErgs, SkiErgs, assault bikes, battle ropes',
  },
  {
    name: 'Sunlit Yoga & Mobility Sanctuary',
    capacity: '18 mats / class',
    area: '2,100 sq ft',
    equipment: 'Radiant-heated white oak floor, cork blocks, aerial silk anchors, acoustic plaster walls, HEPA air exchange',
  },
  {
    name: 'Skyline Cardio & Infrared Recovery',
    capacity: '26 stations + 4 suites',
    area: '3,800 sq ft',
    equipment: 'Woodway slat-belt curved runners, Wattbike Pro trainers, full-spectrum infrared saunas, 6°C cold plunge pools',
  },
];

export const BRANCH_DIRECTIONS: Record<
  string,
  { neighborhood: string; transit: string; parking: string; coordinates: string; amenities: string }
> = {
  br_manhattan: {
    neighborhood: 'Hudson Yards / West Chelsea, New York',
    transit: '3 min walk from 34th St–Hudson Yards (7 Train) & Penn Station',
    parking: 'Validated underground valet garage on W 33rd St ($8 for 2 hrs)',
    coordinates: '40.7536° N, 74.0018° W',
    amenities: 'Olympic platforms · Infrared sauna · Private lockers · Protein bar',
  },
  br_austin: {
    neighborhood: 'South Congress (SoCo), Austin, TX',
    transit: 'CapMetro Rapid 801 stop directly outside S Congress Ave entrance',
    parking: 'Complimentary 3-hour covered member garage & EV charging',
    coordinates: '30.2489° N, 97.7501° W',
    amenities: '40m outdoor/indoor turf · Cold plunge · Sunlit yoga loft · Towel service',
  },
  br_bengaluru: {
    neighborhood: '100 Feet Road, Indiranagar, Bengaluru',
    transit: '4 min walk from Indiranagar Metro Station (Purple Line)',
    parking: 'Dedicated basement parking with 2-wheeler & valet bays',
    coordinates: '12.9784° N, 77.6408° E',
    amenities: 'Indian clinical nutrition desk · Competition racks · Pilates reformer studio',
  },
};

export const PLAN_COMPARISON_ROWS = [
  { feature: 'Strength Floor & Skyline Cardio Access', basic: 'Home Club', standard: 'Home Club', premium: 'All Global Clubs', annual: 'All Global Clubs' },
  { feature: 'Small-Group HIIT, Yoga & CrossFit Classes', basic: 'Pay-per-drop-in', standard: 'Unlimited', premium: 'Priority Waitlist', annual: 'Priority Waitlist' },
  { feature: '1-on-1 Personal Training Sessions', basic: '$25 / session', standard: '1 / month', premium: '4 / month', annual: '12 / year' },
  { feature: 'Clinical Dietitian & Body Composition Scans', basic: '$30 / consult', standard: 'Quarterly Scan', premium: 'Monthly + Diet Plan', annual: 'Monthly + Diet Plan' },
  { feature: 'Infrared Sauna, Cold Plunge & Private Lockers', basic: '—', standard: 'Day Lockers', premium: 'Full Recovery Access', annual: 'Dedicated Locker' },
  { feature: 'Digital Guest Passes & Membership Freeze', basic: '1 Freeze / yr', standard: '2 Guest Passes', premium: '4 Guest Passes', annual: 'Unlimited Freeze + 6 Passes' },
];
