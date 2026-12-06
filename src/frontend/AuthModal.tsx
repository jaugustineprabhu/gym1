import React, { useState } from 'react';
import { X, ShieldCheck, ArrowRight, UserCheck } from 'lucide-react';
import { apiRequest, setAuthToken } from '../lib/api';
import type { Branch, UserProfile, UserRole } from '../shared/types';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  branches: Branch[];
  brandName: string;
  accentColor: string;
  onAuthenticated: (user: UserProfile) => void;
}

const DEMO_ROLES: { role: Extract<UserRole, 'GYM_OWNER' | 'SUPER_ADMIN' | 'RECEPTIONIST' | 'TRAINER' | 'MEMBER'>; label: string; summary: string }[] = [
  { role: 'GYM_OWNER', label: 'Gym Owner', summary: 'Multi-branch USD revenue, CRM, brand studio & AI Analyst' },
  { role: 'SUPER_ADMIN', label: 'Super Admin', summary: 'Franchise oversight, payroll, pricing & audit logs' },
  { role: 'RECEPTIONIST', label: 'Receptionist', summary: 'Front-desk check-in, walk-ins, cash billing & enquiries' },
  { role: 'TRAINER', label: 'Trainer', summary: 'Client schedules, workout builder & body assessments' },
  { role: 'MEMBER', label: 'Member', summary: 'Digital QR card, class booking, nutrition & AI Coach' },
];

export function AuthModal({
  open,
  onClose,
  branches,
  brandName,
  accentColor,
  onAuthenticated,
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [branchId, setBranchId] = useState(branches[0]?.id || 'br_manhattan');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === 'login') {
        const res = await apiRequest<{ token: string; user: UserProfile }>('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        setAuthToken(res.token);
        onAuthenticated(res.user);
      } else {
        const res = await apiRequest<{ token: string; user: UserProfile }>('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({ name, email, phone, password, branchId }),
        });
        setAuthToken(res.token);
        onAuthenticated(res.user);
      }
      onClose();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function handleDemoRole(role: 'SUPER_ADMIN' | 'GYM_OWNER' | 'RECEPTIONIST' | 'TRAINER' | 'MEMBER') {
    setError(null);
    setLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: UserProfile }>('/api/auth/demo-login', {
        method: 'POST',
        body: JSON.stringify({ role }),
      });
      setAuthToken(res.token);
      onAuthenticated(res.user);
      onClose();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#111315]/75 backdrop-blur-sm">
      <div className="flex min-h-full items-start sm:items-center justify-center p-3 sm:p-4">
        <div className="w-full max-w-4xl my-2 sm:my-4 bg-[#F5F5F0] text-[#111315] rounded-xl overflow-hidden shadow-2xl border border-[#111315]/15 grid grid-cols-1 lg:grid-cols-12">
          {/* Left: Standard Credential Sign In / Register */}
          <div className="lg:col-span-7 p-5 sm:p-8 bg-white min-w-0">
            <div className="flex items-start justify-between gap-3 mb-5 sm:mb-6">
              <div className="min-w-0">
                <p className="text-xs font-medium text-neutral-500">Account Access</p>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight uppercase mt-0.5 leading-tight">
                  {mode === 'login' ? `Sign in to ${brandName}` : `Create Member Account`}
                </h2>
              </div>
              <button
                onClick={onClose}
                aria-label="Close sign in dialog"
                className="p-2 rounded-lg text-neutral-500 hover:text-[#111315] hover:bg-neutral-100 transition-colors shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

          <div className="inline-flex p-1 bg-neutral-100 rounded-lg mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                mode === 'login' ? 'bg-white text-[#111315] shadow-sm' : 'text-neutral-600 hover:text-[#111315]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                mode === 'register' ? 'bg-white text-[#111315] shadow-sm' : 'text-neutral-600 hover:text-[#111315]'
              }`}
            >
              New Registration
            </button>
          </div>

          {error && (
            <div className="mb-4 px-3.5 py-2.5 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Morgan"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-neutral-300 rounded-lg focus:outline-none focus:border-[#111315]"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 mb-1">Mobile Number</label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+1 (212) 555-0140"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-neutral-300 rounded-lg focus:outline-none focus:border-[#111315]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 mb-1">Home Branch</label>
                    <select
                      value={branchId}
                      onChange={(e) => setBranchId(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-neutral-300 rounded-lg focus:outline-none focus:border-[#111315]"
                    >
                      {branches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-medium text-neutral-600 mb-1">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="athlete@domain.com"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-neutral-300 rounded-lg focus:outline-none focus:border-[#111315]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-600 mb-1">Password</label>
              <input
                type="password"
                required
                minLength={mode === 'register' ? 8 : 1}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'register' ? 'Minimum 8 characters' : 'Enter password'}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-neutral-300 rounded-lg focus:outline-none focus:border-[#111315]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              style={{ backgroundColor: accentColor }}
              className="w-full py-2.5 px-4 text-sm font-semibold text-[#111315] rounded-lg hover:brightness-95 transition-all flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <span>{loading ? 'Verifying...' : mode === 'login' ? 'Sign In' : 'Create Member ID'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <p className="mt-4 text-xs text-neutral-500 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-neutral-400 shrink-0" />
            Passwords are salted and hashed with scrypt; sessions use signed Bearer JWTs in memory.
          </p>
        </div>

        {/* Right: Clearly Labeled Demo Workspace Role Switcher */}
        <div className="lg:col-span-5 p-6 sm:p-8 bg-[#111315] text-[#F5F5F0] flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-[#C6FF45]">Demo Workspace Access</p>
            <h3 className="text-2xl font-display font-bold uppercase tracking-tight mt-1">
              Explore Role Portals
            </h3>
            <p className="text-xs text-neutral-400 mt-2 leading-relaxed">
              Launch any role-based portal immediately with a real server-signed JWT and backend RBAC enforcement.
            </p>

            <div className="mt-5 space-y-2.5">
              {DEMO_ROLES.map((item) => (
                <button
                  key={item.role}
                  type="button"
                  disabled={loading}
                  onClick={() => handleDemoRole(item.role)}
                  className="w-full text-left px-4 py-3 rounded-lg bg-[#202428] hover:bg-[#2a3036] border border-white/10 transition-colors group flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-sm font-semibold text-white flex items-center gap-2">
                      <UserCheck className="w-4 h-4 text-[#C6FF45] shrink-0" />
                      <span>{item.label}</span>
                    </div>
                    <p className="text-xs text-neutral-400 mt-0.5">{item.summary}</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-neutral-400 group-hover:text-[#C6FF45] shrink-0 transition-colors" />
                </button>
              ))}
            </div>
          </div>

          <p className="mt-6 text-[11px] text-neutral-500 border-t border-white/10 pt-4">
            Demonstration mode records persist locally in the MERN backend store until reset.
          </p>
        </div>
        </div>
      </div>
    </div>
  );
}
