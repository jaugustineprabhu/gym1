import { jsPDF } from 'jspdf';
import type {
  BodyAssessment,
  DashboardAnalytics,
  GymBrand,
  Membership,
  PaymentRecord,
  PayrollRecord,
  UserProfile,
} from '../shared/types';
import { formatUsd } from './api';

const CHARCOAL: [number, number, number] = [17, 19, 21];
const LIME: [number, number, number] = [198, 255, 69];
const MUTED: [number, number, number] = [95, 103, 111];
const TEXT: [number, number, number] = [28, 32, 36];
const BORDER: [number, number, number] = [220, 220, 214];
const ROW_ALT: [number, number, number] = [247, 247, 243];

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function saveJsPdf(doc: jsPDF, filename: string): void {
  const blob = doc.output('blob');
  triggerBlobDownload(blob, filename);
}

export async function downloadStaticPdf(url: string, filename: string): Promise<void> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Unable to download ${filename} (${res.status}).`);
  }
  const blob = await res.blob();
  triggerBlobDownload(blob, filename);
}

function drawReportHeader(doc: jsPDF, brandName: string, title: string, subtitle: string): number {
  const pageW = doc.internal.pageSize.getWidth();
  doc.setFillColor(...CHARCOAL);
  doc.rect(0, 0, pageW, 34, 'F');
  doc.setFillColor(...LIME);
  doc.rect(0, 0, pageW, 3, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(255, 255, 255);
  doc.text(brandName.toUpperCase(), 14, 15);

  doc.setFontSize(10);
  doc.setTextColor(...LIME);
  doc.text(title.toUpperCase(), 14, 23);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(195, 202, 210);
  doc.text(subtitle, 14, 29.5);

  const generated = `Generated ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC`;
  doc.text(generated, pageW - 14, 15, { align: 'right' });

  return 44;
}

function drawSectionTitle(doc: jsPDF, y: number, title: string): number {
  const pageH = doc.internal.pageSize.getHeight();
  if (y > pageH - 30) {
    doc.addPage();
    y = 20;
  }
  doc.setFillColor(...LIME);
  doc.rect(14, y - 4, 2.5, 6.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...CHARCOAL);
  doc.text(title, 19, y + 1);
  return y + 7;
}

function drawSimpleTable(
  doc: jsPDF,
  startY: number,
  headers: string[],
  rows: string[][],
  colWidths: number[]
): number {
  const pageH = doc.internal.pageSize.getHeight();
  const totalW = colWidths.reduce((s, w) => s + w, 0);
  let y = startY;

  const renderHeader = () => {
    doc.setFillColor(...CHARCOAL);
    doc.rect(14, y, totalW, 7.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.8);
    doc.setTextColor(...LIME);
    let x = 14;
    headers.forEach((h, i) => {
      doc.text(h, x + 2, y + 5);
      x += colWidths[i];
    });
    y += 7.5;
  };

  if (y > pageH - 28) {
    doc.addPage();
    y = 20;
  }
  renderHeader();

  rows.forEach((row, idx) => {
    const wrappedCells = row.map((cell, i) =>
      doc.splitTextToSize(String(cell || ''), Math.max(12, colWidths[i] - 4)) as string[]
    );
    const maxLines = Math.max(1, ...wrappedCells.map((c) => c.length));
    const rowH = Math.max(6.5, maxLines * 3.8 + 3);

    if (y + rowH > pageH - 16) {
      doc.addPage();
      y = 20;
      renderHeader();
    }

    if (idx % 2 === 1) {
      doc.setFillColor(...ROW_ALT);
      doc.rect(14, y, totalW, rowH, 'F');
    }

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.6);
    doc.setTextColor(...TEXT);
    let x = 14;
    wrappedCells.forEach((lines, i) => {
      doc.text(lines, x + 2, y + 4.3);
      x += colWidths[i];
    });

    doc.setDrawColor(...BORDER);
    doc.setLineWidth(0.2);
    doc.line(14, y + rowH, 14 + totalW, y + rowH);
    y += rowH;
  });

  return y + 7;
}

function drawFooterPages(doc: jsPDF, label: string): void {
  const count = doc.getNumberOfPages();
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  for (let i = 1; i <= count; i++) {
    doc.setPage(i);
    doc.setDrawColor(...BORDER);
    doc.setLineWidth(0.25);
    doc.line(14, pageH - 12, pageW - 14, pageH - 12);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...MUTED);
    doc.text(label, 14, pageH - 7.5);
    doc.text(`Page ${i} of ${count}`, pageW - 14, pageH - 7.5, { align: 'right' });
  }
}

export function downloadAdminReportPdf(params: {
  brand: GymBrand;
  branchScopeLabel: string;
  analytics: DashboardAnalytics;
  payments: PaymentRecord[];
}): void {
  const { brand, branchScopeLabel, analytics, payments } = params;
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });

  let y = drawReportHeader(
    doc,
    brand.businessName,
    'Executive Revenue & Operations Report (USD)',
    `Scope: ${branchScopeLabel}  |  Default Reporting Currency: USD ($)`
  );

  // KPI Grid (2 rows x 3 cols)
  y = drawSectionTitle(doc, y, 'Key Performance Indicators');
  const kpis = [
    ['Monthly Revenue (USD)', formatUsd(analytics.monthlyRevenueUsd)],
    ['Active Memberships', String(analytics.activeMemberships)],
    ['Daily Attendance', String(analytics.dailyAttendance)],
    ['Renewal Rate', `${analytics.renewalRatePercent}%`],
    ['Lead Conversion', `${analytics.leadConversionPercent}%`],
    ['Pending Payments (USD)', formatUsd(analytics.pendingPaymentsUsd)],
  ];
  const cardW = 58;
  const cardH = 16;
  kpis.forEach(([label, value], i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = 14 + col * (cardW + 4);
    const cy = y + row * (cardH + 4);
    doc.setFillColor(...ROW_ALT);
    doc.roundedRect(x, cy, cardW, cardH, 2, 2, 'F');
    doc.setDrawColor(...BORDER);
    doc.roundedRect(x, cy, cardW, cardH, 2, 2, 'S');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...MUTED);
    doc.text(label, x + 3, cy + 5.5);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(...CHARCOAL);
    doc.text(value, x + 3, cy + 12.5);
  });
  y += 42;

  // Top Trainers Table
  y = drawSectionTitle(doc, y, 'Top Trainers & Session Revenue');
  y = drawSimpleTable(
    doc,
    y,
    ['Coach Name', 'Bookings', 'Rating', 'Session Revenue (USD)'],
    analytics.topTrainers.map((t) => [t.name, String(t.bookings), t.rating.toFixed(2), formatUsd(t.revenueUsd)]),
    [72, 30, 30, 50]
  );

  // Inactive Members Table
  y = drawSectionTitle(doc, y, 'Retention Watch: Inactive 15+ Days');
  y = drawSimpleTable(
    doc,
    y,
    ['Member', 'Email', 'Last Check-In', 'Days Inactive'],
    analytics.inactiveMembers.length > 0
      ? analytics.inactiveMembers.map((m) => [m.name, m.email, m.lastVisitDate, `${m.daysInactive} days`])
      : [['All active', 'No members inactive 15+ days', '-', '0 days']],
    [48, 66, 36, 32]
  );

  // Payments Ledger Table
  y = drawSectionTitle(doc, y, 'USD Financial & Invoice Ledger');
  drawSimpleTable(
    doc,
    y,
    ['Invoice', 'Member', 'Gateway', 'Status', 'Total (USD)'],
    payments.slice(0, 40).map((p) => [
      p.invoiceNumber,
      p.userName,
      p.gateway,
      p.status,
      formatUsd(p.totalUsd),
    ]),
    [34, 60, 28, 28, 32]
  );

  drawFooterPages(doc, `${brand.businessName} — Executive Operations Report (USD)`);
  saveJsPdf(doc, 'fitnex-pro-executive-report-usd.pdf');
}

export function downloadReceptionLedgerPdf(params: {
  brandName: string;
  staffName: string;
  todayTotalUsd: number;
  payments: PaymentRecord[];
}): void {
  const { brandName, staffName, todayTotalUsd, payments } = params;
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });

  let y = drawReportHeader(
    doc,
    brandName,
    'Front-Desk Billing & Cash Ledger (USD)',
    `Prepared by: ${staffName}  |  Verified Ledger Total: ${formatUsd(todayTotalUsd)} USD`
  );

  y = drawSectionTitle(doc, y, 'Verified Payment Transactions');
  drawSimpleTable(
    doc,
    y,
    ['Invoice', 'Member', 'Description', 'Method', 'Amount (USD)'],
    payments.map((p) => [p.invoiceNumber, p.userName, p.description, p.gateway, formatUsd(p.totalUsd)]),
    [30, 38, 62, 24, 28]
  );

  drawFooterPages(doc, `${brandName} — Front-Desk Shift Ledger`);
  saveJsPdf(doc, 'fitnex-pro-frontdesk-ledger-usd.pdf');
}

export function downloadInvoiceReceiptPdf(params: {
  brandName?: string;
  payment: PaymentRecord;
  membership: Membership;
  inrPerUsd?: number;
}): void {
  const { brandName = 'FITNEX PRO', payment, membership, inrPerUsd = 84 } = params;
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });

  let y = drawReportHeader(
    doc,
    brandName,
    'Verified Tax Invoice & Membership Receipt',
    `Invoice #${payment.invoiceNumber}  |  Status: ${payment.status}`
  );

  y = drawSectionTitle(doc, y, 'Membership & Billing Details');
  const rows: string[][] = [
    ['Invoice Number', payment.invoiceNumber],
    ['Member Name', payment.userName],
    ['Membership Plan', membership.planName],
    ['Valid Window', `${membership.startDate} to ${membership.endDate}`],
    ['Payment Gateway', payment.gateway],
    ['Subtotal (USD)', formatUsd(payment.amountUsd)],
    ['Tax (USD)', formatUsd(payment.taxUsd)],
    ['Reporting Total (USD)', formatUsd(payment.totalUsd)],
  ];

  if (payment.transactionCurrency === 'INR') {
    rows.push([
      `Gateway Charge (INR @ Rs ${inrPerUsd}/USD)`,
      `INR ${payment.transactionAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`,
    ]);
  }

  drawSimpleTable(doc, y, ['Field', 'Verified Value'], rows, [72, 110]);
  drawFooterPages(doc, `${brandName} — Official USD Billing Receipt`);
  saveJsPdf(doc, `fitnex-invoice-${payment.invoiceNumber}.pdf`);
}

export function downloadTrainerPayrollPdf(params: {
  brandName: string;
  trainer: UserProfile;
  payroll: PayrollRecord[];
}): void {
  const { brandName, trainer, payroll } = params;
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });

  let y = drawReportHeader(
    doc,
    brandName,
    'Trainer Salary & Commission Statement (USD)',
    `Coach: ${trainer.name} (${trainer.email})`
  );

  y = drawSectionTitle(doc, y, 'Monthly Payout Statements');
  drawSimpleTable(
    doc,
    y,
    ['Month', 'Base Salary', 'PT Commissions', 'Total Payout (USD)', 'Status'],
    payroll.map((pr) => [
      pr.month,
      formatUsd(pr.baseSalaryUsd),
      formatUsd(pr.commissionUsd + pr.incentiveUsd),
      formatUsd(pr.totalUsd),
      pr.status,
    ]),
    [32, 38, 42, 42, 28]
  );

  drawFooterPages(doc, `${brandName} — Trainer Compensation Statement`);
  saveJsPdf(doc, `fitnex-payroll-${trainer.memberCode || 'trainer'}.pdf`);
}

export function downloadMemberSummaryPdf(params: {
  brandName: string;
  member: UserProfile;
  membership: Membership | null;
  assessments: BodyAssessment[];
}): void {
  const { brandName, member, membership, assessments } = params;
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });

  let y = drawReportHeader(
    doc,
    brandName,
    'Member Performance & Body Composition Report',
    `Member: ${member.name} (${member.memberCode})  |  Streak: ${member.streakDays} Days`
  );

  y = drawSectionTitle(doc, y, 'Membership Profile');
  y = drawSimpleTable(
    doc,
    y,
    ['Attribute', 'Details'],
    [
      ['Member Name', member.name],
      ['Member ID', member.memberCode],
      ['Email', member.email],
      ['Active Plan', membership ? `${membership.planName} (${membership.status})` : 'No active plan'],
      ['Valid Window', membership ? `${membership.startDate} to ${membership.endDate}` : '-'],
      ['Loyalty Points', `${member.loyaltyPoints} pts`],
    ],
    [60, 122]
  );

  y = drawSectionTitle(doc, y, 'Body Composition History');
  drawSimpleTable(
    doc,
    y,
    ['Date', 'Weight (kg)', 'BMI', 'Body Fat %', 'Muscle (kg)', 'Waist (cm)'],
    assessments.length > 0
      ? assessments.map((a) => [
          a.date,
          String(a.weightKg),
          String(a.bmi),
          `${a.bodyFatPercent}%`,
          String(a.muscleMassKg),
          String(a.waistCm),
        ])
      : [['-', '-', '-', '-', '-', '-']],
    [34, 30, 26, 30, 32, 30]
  );

  drawFooterPages(doc, `${brandName} — Member Performance Summary`);
  saveJsPdf(doc, `fitnex-member-report-${member.memberCode || 'summary'}.pdf`);
}
