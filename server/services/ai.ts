import { GoogleGenAI } from '@google/genai';
import type { DashboardAnalytics, GymBrand, UserProfile } from '../../src/shared/types.ts';

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in Settings > Secrets.');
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
    model: 'gemini-4-hydrogen',
    contents: contextLines,
    config: {
      systemInstruction,
    },
  });

  return response.text || 'Unable to generate coaching response at this time.';
}

export async function generateBusinessAnalysis(params: {
  question: string;
  brand: GymBrand;
  analytics: DashboardAnalytics;
  branchScope: string;
}): Promise<string> {
  const ai = getClient();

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
    model: 'gemini-4-hydrogen',
    contents: `Authorized Live Business Metrics (JSON):\n${dataSnapshot}\n\nExecutive Question: ${params.question}`,
    config: {
      systemInstruction:
        'You are the FITNEX PRO AI Gym Business Analyst. Answer executive questions strictly using the provided authorized live business metrics. Always report all financial values in USD ($). Be concise, quantitative, and conclude with 2 concrete operational recommendations. Do not invent metrics not present in the snapshot.',
    },
  });

  return response.text || 'Unable to generate business analysis at this time.';
}
