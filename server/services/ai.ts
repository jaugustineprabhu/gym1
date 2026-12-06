import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { DashboardAnalytics, GymBrand, UserProfile } from '../../src/shared/types.ts';

function stripMarkdown(text: string): string {
  return text
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .trim();
}

export interface StructuredBusinessAnalysis {
  summary: string;
  keyMetrics: { label: string; value: string }[];
  table: {
    title: string;
    columns: string[];
    rows: string[][];
  };
  recommendations: {
    priority: string;
    title: string;
    action: string;
    expectedImpact: string;
  }[];
}

function getClient(): GoogleGenAI {
  const apiKey = (
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    process.env.API_KEY ||
    ''
  ).trim();

  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    const isNetlify = Boolean(
      process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.LAMBDA_TASK_ROOT
    );
    throw new Error(
      isNetlify
        ? 'GEMINI_API_KEY is not configured in Netlify. Add GEMINI_API_KEY in Netlify → Site configuration → Environment variables and trigger a new deploy.'
        : 'GEMINI_API_KEY is not configured in Settings > Secrets (or in your hosting environment variables).'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export async function generateFitnessCoaching(params: {
  mode: 'COACH_CHAT' | 'WORKOUT_PLAN' | 'DIET_PLAN' | 'TRAINER_MATCH';
  prompt: string;
  goal?: string;
  dietPreference?: string;
  member: UserProfile;
  trainers?: { name: string; specializations: string[]; rating: number }[];
}): Promise<string> {
  const ai = getClient();

  let systemInstruction =
    'You are the FITNEX PRO Certified Performance & Nutrition Assistant. Give practical, structured, evidence-based fitness advice. Keep formatting crisp with clean headings and bullet points. Never give medical diagnoses; for diet/nutrition topics always include a brief note that nutrition guidance is informational and does not replace a licensed physician or registered dietitian.';

  if (params.mode === 'WORKOUT_PLAN') {
    systemInstruction +=
      ' Generate a structured 4-day weekly training split including exercise names, sets, rep ranges, rest periods in seconds, and progressive overload cues.';
  } else if (params.mode === 'DIET_PLAN') {
    systemInstruction +=
      ' Generate a practical daily meal schedule tailored to the user dietary preference (including Indian or international whole-food options as requested) with approximate calories, protein (g), carbs (g), fat (g), and daily hydration targets.';
  } else if (params.mode === 'TRAINER_MATCH') {
    systemInstruction +=
      ' Recommend the best-matched coach from the provided FITNEX PRO trainer roster and explain why based on specializations and member goals.';
  }

  const contextLines = [
    `Member: ${params.member.name}`,
    params.goal ? `Primary Goal: ${params.goal}` : '',
    params.dietPreference ? `Diet Preference: ${params.dietPreference}` : '',
    params.trainers?.length
      ? `Available FITNEX PRO Trainers: ${params.trainers
          .map((t) => `${t.name} (${t.specializations.join(', ')}, rating ${t.rating}/5)`)
          .join('; ')}`
      : '',
    `User Request: ${params.prompt}`,
  ]
    .filter(Boolean)
    .join('\n');

  const response = await ai.models.generateContent({
    model: 'gemini-3.1-flash-lite',
    contents: contextLines,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
      systemInstruction,
    },
  });

  return response.text || 'Unable to generate coaching response at this time.';
}

function buildFallbackAnalysis(params: {
  question: string;
  analytics: DashboardAnalytics;
  branchScope: string;
}): StructuredBusinessAnalysis {
  const { question, analytics, branchScope } = params;
  const q = question.toLowerCase();

  let table: StructuredBusinessAnalysis['table'];
  if (q.includes('trainer') || q.includes('coach')) {
    table = {
      title: 'Top Trainers & Session Revenue (USD)',
      columns: ['Trainer', 'Bookings', 'Rating', 'Session Revenue (USD)'],
      rows: analytics.topTrainers.map((t) => [
        t.name,
        String(t.bookings),
        `${t.rating.toFixed(2)} / 5`,
        `$${t.revenueUsd.toLocaleString('en-US')}`,
      ]),
    };
  } else if (q.includes('plan') || q.includes('revenue') || q.includes('pricing')) {
    table = {
      title: 'Revenue Breakdown by Membership Plan (USD)',
      columns: ['Membership Plan', 'Attributed Revenue (USD)'],
      rows: analytics.revenueByPlan.map((p) => [p.plan, `$${p.revenueUsd.toLocaleString('en-US')}`]),
    };
  } else if (q.includes('peak') || q.includes('hour') || q.includes('crowd') || q.includes('attendance')) {
    table = {
      title: 'Club Peak Hours & Visit Volume',
      columns: ['Time Window', 'Visits', 'Traffic Level'],
      rows: analytics.peakHoursSeries.map((h) => [
        h.hour,
        String(h.visits),
        h.visits >= 75 ? 'Peak' : h.visits >= 45 ? 'Moderate' : 'Off-Peak',
      ]),
    };
  } else {
    table = {
      title: 'Inactive Members Over 15 Days',
      columns: ['Member', 'Member ID', 'Email', 'Last Visit', 'Days Inactive'],
      rows:
        analytics.inactiveMembers.length > 0
          ? analytics.inactiveMembers.map((m) => [m.name, m.id, m.email, m.lastVisitDate, `${m.daysInactive} days`])
          : [['All members active', '-', '-', '-', '0 days']],
    };
  }

  return {
    summary: `Consolidated ${branchScope} snapshot: $${analytics.monthlyRevenueUsd.toLocaleString('en-US')} USD monthly revenue across ${analytics.activeMemberships} active memberships (${analytics.renewalRatePercent}% renewal rate) with ${analytics.inactiveMembers.length} members inactive for 15+ days.`,
    keyMetrics: [
      { label: 'Monthly Revenue (USD)', value: `$${analytics.monthlyRevenueUsd.toLocaleString('en-US')}` },
      { label: 'Active Memberships', value: String(analytics.activeMemberships) },
      { label: 'Renewal Rate', value: `${analytics.renewalRatePercent}%` },
      { label: 'Inactive (15+ Days)', value: String(analytics.inactiveMembers.length) },
    ],
    table,
    recommendations: [
      {
        priority: 'HIGH',
        title: 'Targeted Trainer Re-Engagement',
        action: 'Contact inactive members with a personalized check-in and complimentary trainer session during off-peak hours (11:00–14:00).',
        expectedImpact: `Protects $${analytics.monthlyRevenueUsd.toLocaleString('en-US')} USD monthly revenue and keeps renewal rate above ${analytics.renewalRatePercent}%.`,
      },
      {
        priority: 'MEDIUM',
        title: 'Shift Returning Visits to Off-Peak Windows',
        action: 'Encourage bookings at 11:00 and 14:00 instead of 17:00–19:00 peak hours.',
        expectedImpact: 'Reduces floor congestion and delivers a higher-touch retention experience.',
      },
    ],
  };
}

export async function generateBusinessAnalysis(params: {
  question: string;
  brand: GymBrand;
  analytics: DashboardAnalytics;
  branchScope: string;
}): Promise<StructuredBusinessAnalysis> {
  const ai = getClient();
  const fallback = buildFallbackAnalysis(params);

  const dataSnapshot = JSON.stringify(
    {
      businessName: params.brand.businessName,
      currency: 'USD ($)',
      branchScope: params.branchScope,
      monthlyRevenueUsd: params.analytics.monthlyRevenueUsd,
      pendingPaymentsUsd: params.analytics.pendingPaymentsUsd,
      totalMembers: params.analytics.totalMembers,
      activeMemberships: params.analytics.activeMemberships,
      expiredMemberships: params.analytics.expiredMemberships,
      renewalRatePercent: params.analytics.renewalRatePercent,
      leadConversionPercent: params.analytics.leadConversionPercent,
      dailyAttendance: params.analytics.dailyAttendance,
      liveOccupancyTotal: params.analytics.liveOccupancyTotal,
      revenueByPlanUsd: params.analytics.revenueByPlan,
      topTrainers: params.analytics.topTrainers,
      inactiveMembersOver15Days: params.analytics.inactiveMembers,
      peakHours: params.analytics.peakHoursSeries,
    },
    null,
    2
  );

  const response = await ai.models.generateContent({
    model: 'gemini-3.1-flash-lite',
    contents: `Authorized Live Business Metrics (JSON):\n${dataSnapshot}\n\nExecutive Question: ${params.question}`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
      systemInstruction:
        'You are the FITNEX PRO AI Gym Business Analyst. Answer executive questions strictly using the provided authorized live business metrics. Always report all financial values in USD ($). Return clean plain text in every JSON field (no **, no ###, no backticks). Provide 3-4 concise keyMetrics, a populated table matching the question (every row cells array must match columns length), and 2-3 concrete operational recommendations.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summary: { type: Type.STRING },
          keyMetrics: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                label: { type: Type.STRING },
                value: { type: Type.STRING },
              },
              required: ['label', 'value'],
            },
          },
          tableTitle: { type: Type.STRING },
          tableColumns: { type: Type.ARRAY, items: { type: Type.STRING } },
          tableRows: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                cells: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: ['cells'],
            },
          },
          recommendations: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                priority: { type: Type.STRING },
                title: { type: Type.STRING },
                action: { type: Type.STRING },
                expectedImpact: { type: Type.STRING },
              },
              required: ['priority', 'title', 'action', 'expectedImpact'],
            },
          },
        },
        required: ['summary', 'keyMetrics', 'tableTitle', 'tableColumns', 'tableRows', 'recommendations'],
      },
    },
  });

  try {
    const parsed = JSON.parse(response.text || '{}') as {
      summary?: string;
      keyMetrics?: { label: string; value: string }[];
      tableTitle?: string;
      tableColumns?: string[];
      tableRows?: { cells: string[] }[];
      recommendations?: { priority: string; title: string; action: string; expectedImpact: string }[];
    };

    const cleanMetrics = (parsed.keyMetrics || [])
      .filter(
        (m) =>
          m &&
          typeof m.label === 'string' &&
          m.label.trim() &&
          m.label.length < 48 &&
          typeof m.value === 'string' &&
          m.value.trim()
      )
      .map((m) => ({ label: stripMarkdown(m.label), value: stripMarkdown(m.value) }));

    const cols = (parsed.tableColumns || [])
      .filter((c) => typeof c === 'string' && c.trim())
      .map((c) => stripMarkdown(c));

    const rows = (parsed.tableRows || [])
      .map((r) => (Array.isArray(r?.cells) ? r.cells.map((v) => stripMarkdown(String(v ?? ''))) : []))
      .filter((r) => r.length > 0);

    const recs = (parsed.recommendations || [])
      .filter((r) => r && r.title?.trim() && r.action?.trim())
      .map((r) => ({
        priority: stripMarkdown(r.priority || 'MEDIUM').toUpperCase(),
        title: stripMarkdown(r.title),
        action: stripMarkdown(r.action),
        expectedImpact: stripMarkdown(r.expectedImpact || ''),
      }));

    return {
      summary: parsed.summary?.trim() ? stripMarkdown(parsed.summary) : fallback.summary,
      keyMetrics: cleanMetrics.length >= 2 ? cleanMetrics : fallback.keyMetrics,
      table:
        cols.length > 0 && rows.length > 0
          ? {
              title: parsed.tableTitle?.trim() ? stripMarkdown(parsed.tableTitle) : fallback.table.title,
              columns: cols,
              rows,
            }
          : fallback.table,
      recommendations: recs.length > 0 ? recs : fallback.recommendations,
    };
  } catch {
    return fallback;
  }
}
