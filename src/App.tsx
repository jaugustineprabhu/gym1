import React, { useCallback, useEffect, useState } from 'react';
import { PublicWebsite, type PublicBootstrapData } from './frontend/PublicWebsite';
import { AuthModal } from './frontend/AuthModal';
import { CheckoutModal } from './frontend/CheckoutModal';
import { AdminDashboard } from './admin/AdminDashboard';
import { ReceptionistPortal } from './portals/ReceptionistPortal';
import { TrainerPortal } from './portals/TrainerPortal';
import { MemberPortal } from './portals/MemberPortal';
import { apiRequest, setAuthToken } from './lib/api';
import type { MembershipPlan, UserProfile } from './shared/types';

export default function App() {
  const [bootstrap, setBootstrap] = useState<PublicBootstrapData | null>(null);
  const [bootError, setBootError] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [view, setView] = useState<'public' | 'workspace'>('public');

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [checkoutPlan, setCheckoutPlan] = useState<MembershipPlan | null>(null);

  const loadBootstrap = useCallback(async () => {
    try {
      const data = await apiRequest<PublicBootstrapData>('/api/public/bootstrap');
      setBootstrap(data);
      setBootError(null);
    } catch (err) {
      setBootError((err as Error).message);
    }
  }, []);

  useEffect(() => {
    void loadBootstrap();
  }, [loadBootstrap]);

  function handleAuthenticated(profile: UserProfile) {
    setUser(profile);
    if (!checkoutPlan) {
      setView('workspace');
    }
  }

  function handleSignOut() {
    setAuthToken(null);
    setUser(null);
    setView('public');
  }

  async function handleSwitchDemoRole(
    role: 'SUPER_ADMIN' | 'GYM_OWNER' | 'RECEPTIONIST' | 'TRAINER' | 'MEMBER'
  ) {
    const res = await apiRequest<{ token: string; user: UserProfile }>('/api/auth/demo-login', {
      method: 'POST',
      body: JSON.stringify({ role }),
    });
    setAuthToken(res.token);
    setUser(res.user);
    setView('workspace');
  }

  if (bootError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F5F0] p-6">
        <div className="max-w-md w-full bg-white border border-neutral-200 rounded-xl p-6 text-center space-y-3">
          <h1 className="text-2xl font-display font-bold uppercase">Connection Error</h1>
          <p className="text-sm text-neutral-600">{bootError}</p>
          <button
            type="button"
            onClick={() => void loadBootstrap()}
            className="px-4 py-2 text-xs font-semibold bg-[#111315] text-white rounded-lg"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  if (!bootstrap) {
    return (
      <div className="min-h-screen bg-[#111315] flex items-center justify-center text-[#F5F5F0]">
        <div className="text-center space-y-2">
          <p className="font-display text-3xl font-bold uppercase tracking-tight">FITNEX PRO</p>
          <p className="text-xs text-neutral-400">Loading platform...</p>
        </div>
      </div>
    );
  }

  const brandName = bootstrap.brand.businessName;
  const accentColor = bootstrap.brand.accentColor || '#C6FF45';

  const isAdminRole =
    user && ['SUPER_ADMIN', 'GYM_OWNER', 'BRANCH_MANAGER', 'ADMIN', 'ACCOUNTANT', 'INVENTORY_MANAGER'].includes(user.role);
  const isTrainerRole = user && (user.role === 'TRAINER' || user.role === 'DIETITIAN');
  const isReceptionRole = user && user.role === 'RECEPTIONIST';

  return (
    <>
      {view === 'workspace' && user ? (
        isAdminRole ? (
          <AdminDashboard
            user={user}
            onBackToWebsite={() => setView('public')}
            onSignOut={handleSignOut}
            onSwitchDemoRole={handleSwitchDemoRole}
            onBrandUpdated={loadBootstrap}
          />
        ) : isReceptionRole ? (
          <ReceptionistPortal
            brandName={brandName}
            accentColor={accentColor}
            user={user}
            onBackToWebsite={() => setView('public')}
            onSignOut={handleSignOut}
            onSwitchDemoRole={handleSwitchDemoRole}
          />
        ) : isTrainerRole ? (
          <TrainerPortal
            brandName={brandName}
            accentColor={accentColor}
            user={user}
            onBackToWebsite={() => setView('public')}
            onSignOut={handleSignOut}
            onSwitchDemoRole={handleSwitchDemoRole}
          />
        ) : (
          <MemberPortal
            brandName={brandName}
            accentColor={accentColor}
            user={user}
            onBackToWebsite={() => setView('public')}
            onSignOut={handleSignOut}
            onSelectPlan={(plan) => setCheckoutPlan(plan)}
            onSwitchDemoRole={handleSwitchDemoRole}
          />
        )
      ) : (
        <PublicWebsite
          data={bootstrap}
          user={user}
          onOpenAuth={() => setAuthModalOpen(true)}
          onOpenWorkspace={() => setView('workspace')}
          onSelectPlan={(plan) => setCheckoutPlan(plan)}
          onRefreshBootstrap={loadBootstrap}
        />
      )}

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        branches={bootstrap.branches}
        brandName={brandName}
        accentColor={accentColor}
        onAuthenticated={handleAuthenticated}
      />

      <CheckoutModal
        plan={checkoutPlan}
        branches={bootstrap.branches}
        taxRatePercent={bootstrap.brand.taxRatePercent}
        user={user}
        accentColor={accentColor}
        onClose={() => setCheckoutPlan(null)}
        onNeedAuth={() => setAuthModalOpen(true)}
        onSuccess={() => {
          void loadBootstrap();
        }}
      />
    </>
  );
}
