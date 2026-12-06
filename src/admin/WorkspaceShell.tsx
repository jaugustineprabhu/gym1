import React, { useState } from 'react';
import { ArrowLeft, LogOut, Menu, X } from 'lucide-react';
import { downloadStaticPdf } from '../lib/pdfExport';
import type { UserProfile, UserRole } from '../shared/types';

export interface WorkspaceNavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
}

interface WorkspaceShellProps {
  brandName: string;
  accentColor: string;
  portalLabel: string;
  user: UserProfile;
  navItems: WorkspaceNavItem[];
  activeTab: string;
  onSelectTab: (id: string) => void;
  onBackToWebsite: () => void;
  onSignOut: () => void;
  onSwitchDemoRole: (role: 'SUPER_ADMIN' | 'GYM_OWNER' | 'RECEPTIONIST' | 'TRAINER' | 'MEMBER') => Promise<void>;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
}

const ROLE_LABELS: Record<UserRole, string> = {
  SUPER_ADMIN: 'Super Admin',
  GYM_OWNER: 'Gym Owner',
  BRANCH_MANAGER: 'Branch Manager',
  ADMIN: 'Administrator',
  RECEPTIONIST: 'Receptionist',
  TRAINER: 'Trainer',
  DIETITIAN: 'Dietitian',
  ACCOUNTANT: 'Accountant',
  INVENTORY_MANAGER: 'Inventory Manager',
  MEMBER: 'Member',
};

export function WorkspaceShell({
  brandName,
  accentColor,
  portalLabel,
  user,
  navItems,
  activeTab,
  onSelectTab,
  onBackToWebsite,
  onSignOut,
  onSwitchDemoRole,
  headerActions,
  children,
}: WorkspaceShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [switching, setSwitching] = useState(false);

  const activeItem = navItems.find((n) => n.id === activeTab);

  async function handleRoleChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const nextRole = e.target.value as 'SUPER_ADMIN' | 'GYM_OWNER' | 'RECEPTIONIST' | 'TRAINER' | 'MEMBER';
    setSwitching(true);
    try {
      await onSwitchDemoRole(nextRole);
    } finally {
      setSwitching(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F5F5F0] text-[#111315] flex">
      {/* Desktop Sidebar (256px) */}
      <aside className="hidden lg:flex w-64 shrink-0 bg-[#111315] text-[#F5F5F0] flex-col justify-between border-r border-white/10 no-print">
        <div>
          <div className="px-6 h-16 flex items-center justify-between border-b border-white/10">
            <span className="font-display text-2xl font-bold uppercase tracking-tight text-white whitespace-nowrap">
              {brandName}
            </span>
          </div>

          <div className="px-4 py-4 border-b border-white/10">
            <p className="text-[11px] text-neutral-400">Active Workspace</p>
            <p className="text-sm font-semibold text-white mt-0.5">{portalLabel}</p>
            <p className="text-xs text-neutral-400 mt-0.5 truncate">{user.name}</p>
          </div>

          <nav className="p-3 space-y-1">
            {navItems.map((item) => {
              const isActive = item.id === activeTab;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  style={isActive ? { backgroundColor: accentColor, color: '#111315' } : undefined}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors text-left ${
                    isActive ? 'font-semibold' : 'text-neutral-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <span className="shrink-0">{item.icon}</span>
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-white/10 space-y-3">
          <div>
            <label className="block text-[11px] text-neutral-400 mb-1">Switch Role Portal (Demo)</label>
            <select
              disabled={switching}
              value={
                (['SUPER_ADMIN', 'GYM_OWNER', 'RECEPTIONIST', 'TRAINER', 'MEMBER'].includes(user.role)
                  ? user.role
                  : 'MEMBER')
              }
              onChange={handleRoleChange}
              className="w-full px-2.5 py-1.5 text-xs bg-[#202428] text-white border border-white/15 rounded-lg focus:outline-none"
            >
              <option value="GYM_OWNER">Gym Owner Dashboard</option>
              <option value="SUPER_ADMIN">Super Admin Console</option>
              <option value="RECEPTIONIST">Receptionist Desk</option>
              <option value="TRAINER">Trainer Workspace</option>
              <option value="MEMBER">Member Portal</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => void downloadStaticPdf('/FITNEX_PRO_Documentation.pdf', 'FITNEX_PRO_Documentation.pdf')}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-[#C6FF45] bg-[#202428] hover:bg-[#2a3036] rounded-lg transition-colors"
          >
            <span>System Docs (PDF)</span>
          </button>

          <button
            type="button"
            onClick={onBackToWebsite}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-neutral-200 bg-[#202428] hover:bg-[#2a3036] rounded-lg transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Public Website</span>
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 max-w-[85vw] bg-[#111315] text-white flex flex-col justify-between p-4 shadow-2xl overflow-y-auto">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-white/10">
                <span className="font-display text-xl font-bold uppercase">{brandName}</span>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  aria-label="Close navigation"
                  className="p-1.5 text-neutral-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="py-3 border-b border-white/10">
                <p className="text-[11px] text-neutral-400">{portalLabel}</p>
                <p className="text-sm font-semibold text-white truncate">{user.name}</p>
                <p className="text-[11px] text-neutral-400 truncate">
                  {ROLE_LABELS[user.role]} · {user.memberCode}
                </p>
              </div>
              <nav className="mt-3 space-y-1">
                {navItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectTab(item.id);
                      setSidebarOpen(false);
                    }}
                    style={item.id === activeTab ? { backgroundColor: accentColor, color: '#111315' } : undefined}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-left ${
                      item.id === activeTab ? 'font-semibold' : 'text-neutral-300 hover:bg-white/10'
                    }`}
                  >
                    <span className="shrink-0">{item.icon}</span>
                    <span className="truncate">{item.label}</span>
                  </button>
                ))}
              </nav>
            </div>
            <div className="pt-4 mt-4 border-t border-white/10 space-y-2.5">
              <div>
                <label className="block text-[11px] text-neutral-400 mb-1">Switch Role Portal (Demo)</label>
                <select
                  disabled={switching}
                  value={
                    (['SUPER_ADMIN', 'GYM_OWNER', 'RECEPTIONIST', 'TRAINER', 'MEMBER'].includes(user.role)
                      ? user.role
                      : 'MEMBER')
                  }
                  onChange={async (e) => {
                    await handleRoleChange(e);
                    setSidebarOpen(false);
                  }}
                  className="w-full px-2.5 py-2 text-xs bg-[#202428] text-white border border-white/15 rounded-lg focus:outline-none"
                >
                  <option value="GYM_OWNER">Gym Owner Dashboard</option>
                  <option value="SUPER_ADMIN">Super Admin Console</option>
                  <option value="RECEPTIONIST">Receptionist Desk</option>
                  <option value="TRAINER">Trainer Workspace</option>
                  <option value="MEMBER">Member Portal</option>
                </select>
              </div>
              <button
                type="button"
                onClick={() => void downloadStaticPdf('/FITNEX_PRO_Documentation.pdf', 'FITNEX_PRO_Documentation.pdf')}
                className="w-full block text-center py-2 text-xs font-medium bg-[#202428] rounded-lg text-[#C6FF45]"
              >
                Download System Docs (PDF)
              </button>
              <button
                type="button"
                onClick={onBackToWebsite}
                className="w-full py-2 text-xs font-medium bg-[#202428] rounded-lg text-neutral-200"
              >
                Back to Public Website
              </button>
            </div>
          </div>
          <div className="flex-1 bg-black/50" onClick={() => setSidebarOpen(false)} />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 max-w-full flex flex-col">
        <header className="min-h-16 bg-white border-b border-neutral-200 px-3 sm:px-6 py-2 flex items-center justify-between gap-2 sm:gap-4 shrink-0 no-print">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-2 rounded-lg text-neutral-600 hover:bg-neutral-100 shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="text-xs text-neutral-500 flex items-center gap-1.5 truncate">
                <span className="font-medium text-[#111315] truncate">{portalLabel}</span>
                <span aria-hidden="true" className="hidden sm:inline">/</span>
                <span className="hidden sm:inline truncate">{activeItem?.label || 'Overview'}</span>
              </div>
              <p className="sm:hidden text-[11px] font-medium text-neutral-600 truncate">
                {user.name} · {ROLE_LABELS[user.role]}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {headerActions}
            <div className="hidden sm:block text-right pr-2 border-r border-neutral-200">
              <p className="text-xs font-semibold text-[#111315] leading-tight">{user.name}</p>
              <p className="text-[11px] text-neutral-500 leading-tight">
                {ROLE_LABELS[user.role]} · {user.memberCode}
              </p>
            </div>
            <button
              type="button"
              onClick={onSignOut}
              aria-label="Sign Out"
              className="px-2.5 sm:px-3 py-1.5 text-xs font-medium text-neutral-700 border border-neutral-300 rounded-lg hover:bg-neutral-100 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </header>

        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
