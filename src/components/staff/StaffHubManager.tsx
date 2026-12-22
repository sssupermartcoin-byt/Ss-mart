import React, { useState, useEffect } from 'react';
import { AdminUser } from '../../types';
import { getAdminUsers, getPendingStaffCount } from '../../utils/adminUsers';
import { StaffApprovalsTab } from './StaffApprovalsTab';
import { StaffSalaryTab } from './StaffSalaryTab';
import { StaffManagementTab } from './StaffManagementTab';
import { StaffPermissionsTab } from './StaffPermissionsTab';
import { StaffAccountsTab } from './StaffAccountsTab';
import { StaffTaskManager } from './StaffTaskManager';
import {
  Users,
  UserCheck,
  IndianRupee,
  ShieldCheck,
  Building2,
  PackagePlus,
  Sparkles,
  PhoneCall,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

interface StaffHubManagerProps {
  currentAdminUser?: AdminUser | null;
  initialSubTab?: StaffSubTab;
}

export type StaffSubTab =
  | 'approvals'
  | 'salary'
  | 'management'
  | 'permissions'
  | 'accounts'
  | 'tasks';

export const StaffHubManager: React.FC<StaffHubManagerProps> = ({
  currentAdminUser,
  initialSubTab = 'management'
}) => {
  const [activeSubTab, setActiveSubTab] = useState<StaffSubTab>(initialSubTab);
  const [pendingCount, setPendingCount] = useState<number>(() => getPendingStaffCount());
  const [totalStaffCount, setTotalStaffCount] = useState<number>(() => getAdminUsers().length);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const handleRefresh = () => {
    setPendingCount(getPendingStaffCount());
    setTotalStaffCount(getAdminUsers().length);
  };

  useEffect(() => {
    const handleSync = () => handleRefresh();
    window.addEventListener('ss_staff_registered', handleSync);
    window.addEventListener('ss_staff_approved', handleSync);
    window.addEventListener('ss_staff_rejected', handleSync);
    return () => {
      window.removeEventListener('ss_staff_registered', handleSync);
      window.removeEventListener('ss_staff_approved', handleSync);
      window.removeEventListener('ss_staff_rejected', handleSync);
    };
  }, []);

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 bg-slate-900 text-white text-xs font-bold px-4 py-3 rounded-2xl shadow-xl border border-slate-700 flex items-center gap-2 animate-bounce">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Main Staff Hub Bento Header - Magenta Theme */}
      <div className="bg-gradient-to-r from-slate-950 via-[#4a0435] to-slate-950 text-white p-6 sm:p-7 rounded-[2rem] border border-fuchsia-800/40 shadow-md relative overflow-hidden">
        <div className="absolute -right-10 -bottom-10 w-56 h-56 bg-fuchsia-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-0 left-1/4 w-32 h-32 bg-pink-500/15 rounded-full blur-2xl pointer-events-none" />

        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-fuchsia-500/20 text-fuchsia-300 border border-fuchsia-500/30 shadow-xs">
                Staff 360° Command Center (மஜெந்தா)
              </span>
              {pendingCount > 0 && (
                <span className="px-2.5 py-1 rounded-full text-[11px] font-black bg-amber-500 text-slate-950 animate-pulse flex items-center gap-1 shadow-xs">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>{pendingCount} New Staff Approvals</span>
                </span>
              )}
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight mt-2">
              Staff Portal &amp; Operations (பணியாளர் மையம்)
            </h1>
            <p className="text-xs text-fuchsia-200/80 font-medium mt-1 max-w-2xl leading-relaxed">
              Staff approval, salary payouts, management, granular RBAC permissions, bank account details &amp; task remuneration — all in one unified square.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="bg-fuchsia-950/60 backdrop-blur-md px-4 py-2.5 rounded-2xl border border-fuchsia-500/40 text-right shadow-sm">
              <div className="text-[10px] uppercase font-bold text-fuchsia-300">Total Staff Team</div>
              <div className="text-xl font-black text-white font-mono">{totalStaffCount} Members</div>
            </div>
          </div>
        </div>
      </div>

      {/* 5-in-1 Sub-Navigation Squares / Tabs */}
      <div className="bg-white p-2.5 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap gap-2">
        {/* 1. Staff Approval */}
        <button
          type="button"
          onClick={() => setActiveSubTab('approvals')}
          className={`flex-1 min-w-[150px] py-3 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
            activeSubTab === 'approvals'
              ? 'bg-amber-500 text-slate-950 shadow-sm font-black'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <UserCheck className="w-4 h-4 text-amber-600" />
          <span>Staff Approval</span>
          {pendingCount > 0 && (
            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-black bg-slate-950 text-amber-300">
              {pendingCount}
            </span>
          )}
        </button>

        {/* 2. Staff Salary */}
        <button
          type="button"
          onClick={() => setActiveSubTab('salary')}
          className={`flex-1 min-w-[150px] py-3 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
            activeSubTab === 'salary'
              ? 'bg-emerald-600 text-white shadow-sm font-black'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <IndianRupee className="w-4 h-4 text-emerald-600" />
          <span>Staff Salary (சம்பளம்)</span>
        </button>

        {/* 3. Staff Management / Staff Team */}
        <button
          type="button"
          onClick={() => setActiveSubTab('management')}
          className={`flex-1 min-w-[150px] py-3 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
            activeSubTab === 'management'
              ? 'bg-gradient-to-r from-fuchsia-600 to-pink-600 text-white shadow-md shadow-fuchsia-500/25 font-black ring-2 ring-fuchsia-300'
              : 'text-slate-600 hover:bg-fuchsia-50 hover:text-fuchsia-900'
          }`}
        >
          <Users className={`w-4 h-4 ${activeSubTab === 'management' ? 'text-white' : 'text-fuchsia-600'}`} />
          <span>Staff Team &amp; Profiles</span>
        </button>

        {/* 4. Staff Permissions */}
        <button
          type="button"
          onClick={() => setActiveSubTab('permissions')}
          className={`flex-1 min-w-[150px] py-3 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
            activeSubTab === 'permissions'
              ? 'bg-purple-600 text-white shadow-sm font-black'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <ShieldCheck className="w-4 h-4 text-purple-600" />
          <span>Permission Details (RBAC)</span>
        </button>

        {/* 5. Staff Accounts Details */}
        <button
          type="button"
          onClick={() => setActiveSubTab('accounts')}
          className={`flex-1 min-w-[150px] py-3 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
            activeSubTab === 'accounts'
              ? 'bg-teal-600 text-white shadow-sm font-black'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Building2 className="w-4 h-4 text-teal-600" />
          <span>Staff Accounts &amp; Bank</span>
        </button>

        {/* 6. Staff Tasks & Remuneration Tools */}
        <button
          type="button"
          onClick={() => setActiveSubTab('tasks')}
          className={`flex-1 min-w-[150px] py-3 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
            activeSubTab === 'tasks'
              ? 'bg-gradient-to-r from-amber-600 to-orange-600 text-white shadow-sm font-black'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <PackagePlus className="w-4 h-4 text-orange-500" />
          <span>Staff Tools &amp; Tasks (₹2)</span>
        </button>
      </div>

      {/* Tab Panels */}
      {activeSubTab === 'approvals' && (
        <StaffApprovalsTab
          currentAdmin={currentAdminUser}
          onRefresh={handleRefresh}
          showToast={showToast}
        />
      )}

      {activeSubTab === 'salary' && (
        <StaffSalaryTab currentAdmin={currentAdminUser} showToast={showToast} />
      )}

      {activeSubTab === 'management' && (
        <StaffManagementTab
          currentAdmin={currentAdminUser}
          onRefresh={handleRefresh}
          showToast={showToast}
        />
      )}

      {activeSubTab === 'permissions' && (
        <StaffPermissionsTab
          currentAdmin={currentAdminUser}
          onRefresh={handleRefresh}
          showToast={showToast}
        />
      )}

      {activeSubTab === 'accounts' && (
        <StaffAccountsTab
          currentAdmin={currentAdminUser}
          onRefresh={handleRefresh}
          showToast={showToast}
        />
      )}

      {activeSubTab === 'tasks' && (
        <StaffTaskManager currentAdminUser={currentAdminUser} />
      )}
    </div>
  );
};
