import React, { useState } from 'react';
import { AdminUser, AdminModulePermission, AdminUserRole } from '../../types';
import {
  getAdminUsers,
  updateAdminUser,
  ADMIN_MODULE_PERMISSIONS,
  ADMIN_ROLES
} from '../../utils/adminUsers';
import {
  ShieldCheck,
  ShieldAlert,
  Check,
  X,
  Sliders,
  Sparkles,
  Info
} from 'lucide-react';

interface StaffPermissionsTabProps {
  currentAdmin?: AdminUser | null;
  onRefresh: () => void;
  showToast: (msg: string) => void;
}

export const StaffPermissionsTab: React.FC<StaffPermissionsTabProps> = ({
  currentAdmin,
  onRefresh,
  showToast
}) => {
  const [users, setUsers] = useState<AdminUser[]>(() =>
    getAdminUsers().filter((u) => u.status === 'active')
  );
  const [selectedStaffId, setSelectedStaffId] = useState<string>(() => users[0]?.id || '');

  const activeStaff = users.find((u) => u.id === selectedStaffId) || users[0];

  const handleTogglePermission = (permId: AdminModulePermission) => {
    if (!activeStaff) return;
    if (activeStaff.isSuperAdmin) {
      alert('Master Super Admin retains full access to all modules.');
      return;
    }

    const currentPerms = activeStaff.permissions || [];
    const updatedPerms = currentPerms.includes(permId)
      ? currentPerms.filter((p) => p !== permId)
      : [...currentPerms, permId];

    // Ensure staff always has tasks
    if (!updatedPerms.includes('tasks')) {
      updatedPerms.push('tasks');
    }

    const res = updateAdminUser(activeStaff.id, { permissions: updatedPerms });
    if (res.success) {
      showToast(`Permissions updated for ${activeStaff.fullName}!`);
      setUsers(getAdminUsers().filter((u) => u.status === 'active'));
      onRefresh();
    }
  };

  const handleApplyRolePreset = (role: AdminUserRole) => {
    if (!activeStaff) return;
    if (activeStaff.isSuperAdmin) return;

    const roleMeta = ADMIN_ROLES.find((r) => r.role === role);
    if (!roleMeta) return;

    const perms = [...roleMeta.defaultPermissions];
    if (!perms.includes('tasks')) perms.push('tasks');

    const res = updateAdminUser(activeStaff.id, { role, permissions: perms });
    if (res.success) {
      showToast(`Applied ${roleMeta.name} permissions to ${activeStaff.fullName}!`);
      setUsers(getAdminUsers().filter((u) => u.status === 'active'));
      onRefresh();
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Info */}
      <div className="bg-gradient-to-r from-indigo-50 to-purple-50 p-5 rounded-2xl border border-indigo-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-indigo-600" />
            <span>Staff Permission Details (பணியாளர் அனுமதி & உரிமைகள்)</span>
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Configure granular access rights for each staff member across Billing, Inventory, Orders, and Marketing.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Staff Selector */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-3">
          <div className="text-xs font-black text-slate-800 uppercase tracking-wider mb-2">
            Select Staff Member:
          </div>
          <div className="space-y-2">
            {users.map((u) => {
              const isSelected = u.id === selectedStaffId;
              return (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => setSelectedStaffId(u.id)}
                  className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                    isSelected
                      ? 'bg-indigo-50/80 border-indigo-300 ring-2 ring-indigo-400'
                      : 'bg-slate-50 hover:bg-slate-100 border-slate-200'
                  }`}
                >
                  <div>
                    <div className="font-bold text-xs text-slate-900">{u.fullName}</div>
                    <div className="text-[11px] text-slate-500 font-mono">@{u.username}</div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white text-slate-700 border border-slate-200 font-mono">
                    {u.permissions?.length || 0} modules
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Column: Permission Matrix */}
        {activeStaff && (
          <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200 space-y-5">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <h3 className="font-black text-sm text-slate-900 flex items-center gap-2">
                  <span>{activeStaff.fullName}</span>
                  <span className="font-mono text-xs text-slate-400">(@{activeStaff.username})</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Current Role: <span className="font-bold text-indigo-700">{activeStaff.role}</span>
                </p>
              </div>

              {/* Role Presets */}
              {!activeStaff.isSuperAdmin && (
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[11px] font-bold text-slate-500">Apply Preset:</span>
                  <button
                    type="button"
                    onClick={() => handleApplyRolePreset('billing_staff')}
                    className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-bold border border-emerald-200 cursor-pointer"
                  >
                    Billing
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApplyRolePreset('store_manager')}
                    className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-800 text-[11px] font-bold border border-indigo-200 cursor-pointer"
                  >
                    Manager
                  </button>
                </div>
              )}
            </div>

            {/* Modules List */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {ADMIN_MODULE_PERMISSIONS.map((perm) => {
                const isEnabled =
                  activeStaff.isSuperAdmin ||
                  (activeStaff.permissions && activeStaff.permissions.includes(perm.id));

                return (
                  <div
                    key={perm.id}
                    onClick={() => !activeStaff.isSuperAdmin && handleTogglePermission(perm.id)}
                    className={`p-3.5 rounded-xl border transition-all cursor-pointer flex items-start justify-between gap-3 ${
                      isEnabled
                        ? 'bg-emerald-50/60 border-emerald-300'
                        : 'bg-slate-50/80 border-slate-200 opacity-60'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5">
                        <span className="font-black text-xs text-slate-900">{perm.name}</span>
                      </div>
                      <div className="text-[11px] font-medium text-slate-600">{perm.tamilName}</div>
                      <p className="text-[10px] text-slate-400 line-clamp-1">{perm.description}</p>
                    </div>

                    <div
                      className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 mt-0.5 ${
                        isEnabled ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-400'
                      }`}
                    >
                      {isEnabled ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
