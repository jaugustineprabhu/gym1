import React, { useCallback, useEffect, useState } from 'react';
import { Activity, Calendar, DollarSign, Dumbbell, Printer } from 'lucide-react';
import { WorkspaceShell } from '../admin/WorkspaceShell';
import { apiRequest, formatUsd } from '../lib/api';
import { downloadTrainerPayrollPdf } from '../lib/pdfExport';
import type {
  Appointment,
  BodyAssessment,
  ExerciseItem,
  PayrollRecord,
  UserProfile,
  WorkoutPlan,
} from '../shared/types';

interface TrainerWorkspaceData {
  trainer: UserProfile | null;
  appointments: Appointment[];
  members: UserProfile[];
  exercises: ExerciseItem[];
  workoutPlans: WorkoutPlan[];
  assessments: BodyAssessment[];
  payroll: PayrollRecord[];
}

interface TrainerPortalProps {
  brandName: string;
  accentColor: string;
  user: UserProfile;
  onBackToWebsite: () => void;
  onSignOut: () => void;
  onSwitchDemoRole: (role: 'SUPER_ADMIN' | 'GYM_OWNER' | 'RECEPTIONIST' | 'TRAINER' | 'MEMBER') => Promise<void>;
}

export function TrainerPortal({
  brandName,
  accentColor,
  user,
  onBackToWebsite,
  onSignOut,
  onSwitchDemoRole,
}: TrainerPortalProps) {
  const [activeTab, setActiveTab] = useState('schedule');
  const [data, setData] = useState<TrainerWorkspaceData | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Workout builder form
  const [selectedMemberId, setSelectedMemberId] = useState('usr_member_1');
  const [planTitle, setPlanTitle] = useState('6-Week Hypertrophy & Core Foundation');
  const [planGoal, setPlanGoal] = useState<WorkoutPlan['goal']>('Muscle Building');
  const [dayFocus, setDayFocus] = useState('Full-Body Compound Strength');
  const [selectedExNames, setSelectedExNames] = useState<string[]>([
    'Conventional Barbell Deadlift',
    'Incline Dumbbell Press',
    'Weighted Pull-Up',
  ]);

  // Body assessment form
  const [assessMemberId, setAssessMemberId] = useState('usr_member_1');
  const [weightKg, setWeightKg] = useState('78.5');
  const [heightCm, setHeightCm] = useState('179');
  const [bodyFat, setBodyFat] = useState('14.2');
  const [muscleMass, setMuscleMass] = useState('40.8');
  const [waistCm, setWaistCm] = useState('80');
  const [assessNotes, setAssessNotes] = useState('Consistent lean mass gain; strong barbell velocity.');

  const loadWorkspace = useCallback(async () => {
    const res = await apiRequest<TrainerWorkspaceData>('/api/trainer/workspace');
    setData(res);
  }, []);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }

  async function handleAptStatus(id: string, status: Appointment['status']) {
    await apiRequest(`/api/appointments/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    notify(`Appointment marked ${status}.`);
    await loadWorkspace();
  }

  async function handleAssignPlan(e: React.FormEvent) {
    e.preventDefault();
    if (!data) return;
    const exercisesPayload = selectedExNames.map((name) => {
      const ref = data.exercises.find((ex) => ex.name === name);
      return {
        name,
        sets: ref?.defaultSets || 4,
        reps: ref?.defaultReps || '8–10',
        weightKg: 40,
        restSec: ref?.restSeconds || 90,
      };
    });
    await apiRequest('/api/workouts/plans', {
      method: 'POST',
      body: JSON.stringify({
        memberId: selectedMemberId,
        title: planTitle,
        goal: planGoal,
        dayFocus,
        exercises: exercisesPayload,
      }),
    });
    notify('Workout plan assigned directly to member portal.');
    await loadWorkspace();
  }

  async function handleLogAssessment(e: React.FormEvent) {
    e.preventDefault();
    await apiRequest('/api/assessments', {
      method: 'POST',
      body: JSON.stringify({
        userId: assessMemberId,
        weightKg: Number(weightKg),
        heightCm: Number(heightCm),
        bodyFatPercent: Number(bodyFat),
        muscleMassKg: Number(muscleMass),
        waistCm: Number(waistCm),
        notes: assessNotes,
      }),
    });
    notify('Fitness assessment logged and synced to client progress charts.');
    await loadWorkspace();
  }

  const navItems = [
    { id: 'schedule', label: 'Sessions & Approvals', icon: <Calendar className="w-4 h-4" /> },
    { id: 'workouts', label: 'Workout Builder', icon: <Dumbbell className="w-4 h-4" /> },
    { id: 'assessments', label: 'Body Assessments', icon: <Activity className="w-4 h-4" /> },
    { id: 'earnings', label: 'Commissions & Pay', icon: <DollarSign className="w-4 h-4" /> },
  ];

  return (
    <WorkspaceShell
      brandName={brandName}
      accentColor={accentColor}
      portalLabel="Trainer & Coach Portal"
      user={user}
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onBackToWebsite={onBackToWebsite}
      onSignOut={onSignOut}
      onSwitchDemoRole={onSwitchDemoRole}
    >
      {toast && (
        <div className="mb-5 px-4 py-2.5 text-xs font-medium bg-[#111315] text-[#C6FF45] rounded-lg">{toast}</div>
      )}

      {!data ? (
        <div className="h-40 bg-white border border-neutral-200 rounded-xl animate-pulse" />
      ) : (
        <>
          {activeTab === 'schedule' && (
            <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-neutral-200">
                <h3 className="text-xl font-display font-bold uppercase tracking-tight">
                  1-on-1 Personal Training &amp; Consultation Schedule
                </h3>
                <p className="text-xs text-neutral-500">
                  Approve pending bookings, mark completed sessions, or log no-shows.
                </p>
              </div>
              <div className="divide-y divide-neutral-200">
                {data.appointments.map((apt) => (
                  <div key={apt.id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <p className="font-mono text-xs text-neutral-500 tabular-nums">
                        {apt.date} · {apt.timeSlot} · {formatUsd(apt.feeUsd)} USD · {apt.status}
                      </p>
                      <p className="text-base font-semibold text-[#111315] mt-0.5">
                        {apt.memberName} — {apt.category}
                      </p>
                      {apt.notes && <p className="text-xs text-neutral-600 mt-1">{apt.notes}</p>}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {apt.status === 'PENDING_APPROVAL' && (
                        <button
                          type="button"
                          onClick={() => handleAptStatus(apt.id, 'CONFIRMED')}
                          style={{ backgroundColor: accentColor }}
                          className="px-3 py-1.5 text-xs font-semibold text-[#111315] rounded-md"
                        >
                          Approve
                        </button>
                      )}
                      {apt.status !== 'COMPLETED' && apt.status !== 'CANCELLED' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleAptStatus(apt.id, 'COMPLETED')}
                            className="px-3 py-1.5 text-xs font-semibold bg-[#111315] text-white rounded-md"
                          >
                            Mark Completed
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAptStatus(apt.id, 'NO_SHOW')}
                            className="px-3 py-1.5 text-xs font-medium border border-neutral-300 rounded-md hover:bg-neutral-100"
                          >
                            No-Show
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'workouts' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form
                onSubmit={handleAssignPlan}
                className="lg:col-span-7 bg-white border border-neutral-200 rounded-xl p-6 space-y-4"
              >
                <h3 className="text-2xl font-display font-bold uppercase tracking-tight">
                  Assign Structured Workout Plan
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 mb-1">Client</label>
                    <select
                      value={selectedMemberId}
                      onChange={(e) => setSelectedMemberId(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                    >
                      {data.members.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 mb-1">Training Goal</label>
                    <select
                      value={planGoal}
                      onChange={(e) => setPlanGoal(e.target.value as WorkoutPlan['goal'])}
                      className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                    >
                      <option>Muscle Building</option>
                      <option>Strength Development</option>
                      <option>Weight Loss</option>
                      <option>Endurance</option>
                      <option>General Fitness</option>
                    </select>
                  </div>
                </div>
                <input
                  type="text"
                  required
                  value={planTitle}
                  onChange={(e) => setPlanTitle(e.target.value)}
                  placeholder="Program Title"
                  className="w-full px-3.5 py-2 text-sm border border-neutral-300 rounded-lg"
                />
                <input
                  type="text"
                  required
                  value={dayFocus}
                  onChange={(e) => setDayFocus(e.target.value)}
                  placeholder="Session Focus"
                  className="w-full px-3.5 py-2 text-sm border border-neutral-300 rounded-lg"
                />
                <div>
                  <p className="text-xs font-medium text-neutral-600 mb-2">Select Exercises from Library</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {data.exercises.map((ex) => {
                      const checked = selectedExNames.includes(ex.name);
                      return (
                        <label
                          key={ex.id}
                          className={`p-3 rounded-lg border text-xs cursor-pointer flex items-start gap-2 ${
                            checked ? 'border-[#111315] bg-[#F5F5F0]' : 'border-neutral-200'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setSelectedExNames((prev) =>
                                prev.includes(ex.name) ? prev.filter((x) => x !== ex.name) : [...prev, ex.name]
                              )
                            }
                            className="mt-0.5"
                          />
                          <span>
                            <strong className="block text-[#111315]">{ex.name}</strong>
                            <span className="text-neutral-500">
                              {ex.defaultSets}×{ex.defaultReps} · {ex.muscleGroup}
                            </span>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={selectedExNames.length === 0}
                  style={{ backgroundColor: accentColor }}
                  className="px-5 py-2.5 text-sm font-semibold text-[#111315] rounded-lg disabled:opacity-50"
                >
                  Publish Plan to Client
                </button>
              </form>

              <div className="lg:col-span-5 bg-white border border-neutral-200 rounded-xl p-6">
                <h3 className="text-lg font-display font-bold uppercase tracking-tight mb-4">
                  Active Assigned Plans
                </h3>
                <div className="space-y-3">
                  {data.workoutPlans.map((wp) => (
                    <div key={wp.id} className="p-4 rounded-lg border border-neutral-200">
                      <p className="text-sm font-semibold">{wp.title}</p>
                      <p className="text-xs text-neutral-500 mt-0.5">
                        {wp.goal} · Updated {wp.updatedAt.slice(0, 10)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'assessments' && (
            <form
              onSubmit={handleLogAssessment}
              className="bg-white border border-neutral-200 rounded-xl p-6 max-w-2xl space-y-4"
            >
              <h3 className="text-2xl font-display font-bold uppercase tracking-tight">
                Log Monthly Body Composition Assessment
              </h3>
              <div>
                <label className="block text-xs font-medium text-neutral-600 mb-1">Client</label>
                <select
                  value={assessMemberId}
                  onChange={(e) => setAssessMemberId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                >
                  {data.members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.memberCode})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-neutral-500 mb-1">Weight (kg)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={weightKg}
                    onChange={(e) => setWeightKg(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-neutral-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-500 mb-1">Height (cm)</label>
                  <input
                    type="number"
                    value={heightCm}
                    onChange={(e) => setHeightCm(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-neutral-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-500 mb-1">Body Fat (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={bodyFat}
                    onChange={(e) => setBodyFat(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-neutral-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-500 mb-1">Muscle Mass (kg)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={muscleMass}
                    onChange={(e) => setMuscleMass(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-neutral-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-500 mb-1">Waist (cm)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={waistCm}
                    onChange={(e) => setWaistCm(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-neutral-300 rounded-lg"
                  />
                </div>
              </div>
              <textarea
                rows={2}
                value={assessNotes}
                onChange={(e) => setAssessNotes(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-neutral-300 rounded-lg"
              />
              <button
                type="submit"
                style={{ backgroundColor: accentColor }}
                className="px-5 py-2.5 text-sm font-semibold text-[#111315] rounded-lg"
              >
                Save Client Assessment
              </button>
            </form>
          )}

          {activeTab === 'earnings' && (
            <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-neutral-200 flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-lg font-display font-bold uppercase tracking-tight">
                  Salary &amp; Commission Statements (USD)
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    downloadTrainerPayrollPdf({
                      brandName,
                      trainer: user,
                      payroll: data.payroll,
                    });
                    notify('Trainer payroll statement PDF downloaded.');
                  }}
                  className="px-3 py-1.5 text-xs font-medium border border-neutral-300 rounded-lg hover:bg-neutral-100 inline-flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Download PDF</span>
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[540px] text-left text-sm">
                  <thead className="bg-[#F5F5F0] text-xs text-neutral-500 border-b border-neutral-200">
                    <tr>
                      <th className="py-3 px-4 sm:px-5 font-medium whitespace-nowrap">Month</th>
                      <th className="py-3 px-4 sm:px-5 font-medium text-right whitespace-nowrap">Base Salary</th>
                      <th className="py-3 px-4 sm:px-5 font-medium text-right whitespace-nowrap">PT Commissions</th>
                      <th className="py-3 px-4 sm:px-5 font-medium text-right whitespace-nowrap">Total Payout (USD)</th>
                      <th className="py-3 px-4 sm:px-5 font-medium whitespace-nowrap">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200">
                    {data.payroll.map((pr) => (
                      <tr key={pr.id}>
                        <td className="py-3 px-4 sm:px-5 font-mono text-xs whitespace-nowrap">{pr.month}</td>
                        <td className="py-3 px-4 sm:px-5 text-right font-mono tabular-nums whitespace-nowrap">{formatUsd(pr.baseSalaryUsd)}</td>
                        <td className="py-3 px-4 sm:px-5 text-right font-mono tabular-nums whitespace-nowrap">
                          {formatUsd(pr.commissionUsd + pr.incentiveUsd)}
                        </td>
                        <td className="py-3 px-4 sm:px-5 text-right font-mono font-semibold tabular-nums whitespace-nowrap">
                          {formatUsd(pr.totalUsd)}
                        </td>
                        <td className="py-3 px-4 sm:px-5 text-xs font-semibold whitespace-nowrap">{pr.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </WorkspaceShell>
  );
}
