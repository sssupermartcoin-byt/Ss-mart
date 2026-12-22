import React, { useState } from 'react';
import { AdminUser } from '../../types';
import { clearCurrentAdminUser } from '../../utils/adminUsers';
import { StaffTaskManager } from './StaffTaskManager';
import { POSBillingSystem } from '../pos/POSBillingSystem';
import { StaffSalaryTab } from './StaffSalaryTab';
import {
  X,
  PackagePlus,
  CreditCard,
  IndianRupee,
  LogOut,
  Sparkles,
  ShieldCheck,
  CheckCircle2
} from 'lucide-react';

interface StaffWorkspaceModalProps {
  isOpen: boolean;
  onClose: () => void;
  staffUser: AdminUser;
}

export type StaffPortalTab = 'tasks' | 'pos' | 'salary';

export const StaffWorkspaceModal: React.FC<StaffWorkspaceModalProps> = ({
  isOpen,
  onClose,
  staffUser
}) => {
  const [activeTab, setActiveTab] = useState<StaffPortalTab>('tasks');

  if (!isOpen) return null;

  const handleLogout = () => {
    clearCurrentAdminUser();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/75 backdrop-blur-xs animate-fadeIn overflow-y-auto">
      <div className="bg-slate-50 w-full max-w-5xl rounded-3xl sm:rounded-[2rem] shadow-2xl border border-slate-200 overflow-hidden relative my-auto flex flex-col max-h-[92vh]">
        {/* Top Header Strip */}
        <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 text-white p-4 sm:p-5 flex items-center justify-between gap-3 shrink-0 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/30 border border-emerald-400/40 text-emerald-300 flex items-center justify-center text-xl shadow-xs">
              🧑‍💼
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-black text-white">
                  {staffUser.fullName} (Staff Workspace)
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-400 text-slate-950">
                  Approved Staff 🟢
                </span>
              </div>
              <p className="text-xs text-emerald-200/80 mt-0.5">
                User ID: {staffUser.username || staffUser.phone} • Products Uploading &amp; Remuneration
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleLogout}
              className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer border border-white/15"
              title="Staff Session Exit"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer border border-white/15"
              title="Close Workspace"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Workspace Navigation Tabs */}
        <div className="bg-white p-2 border-b border-slate-200 shrink-0 flex items-center gap-2 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('tasks')}
            className={`flex-1 min-w-[150px] py-2.5 px-3 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'tasks'
                ? 'bg-fuchsia-600 text-white shadow-md shadow-fuchsia-500/20'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <PackagePlus className="w-4 h-4" />
            <span>1. Product Upload (AI-Powered)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('salary')}
            className={`flex-1 min-w-[150px] py-2.5 px-3 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'salary'
                ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-400/20'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <IndianRupee className="w-4 h-4" />
            <span>2. Staff Wallet &amp; Money Earn</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('pos')}
            className={`flex-1 min-w-[150px] py-2.5 px-3 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'pos'
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-500/20'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <CreditCard className="w-4 h-4" />
            <span>POS Billing Counter</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1">
          {activeTab === 'tasks' && (
            <div className="animate-fadeIn">
              <StaffTaskManager currentAdminUser={staffUser} />
            </div>
          )}

          {activeTab === 'pos' && (
            <div className="animate-fadeIn">
              <POSBillingSystem
                cashierUser={staffUser}
                onExit={() => setActiveTab('tasks')}
              />
            </div>
          )}

          {activeTab === 'salary' && (
            <div className="animate-fadeIn">
              <StaffSalaryTab
                currentAdmin={staffUser}
                showToast={(m) => alert(m)}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
