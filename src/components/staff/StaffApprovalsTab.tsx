import React, { useState, useEffect } from 'react';
import { AdminUser, AdminUserRole, AdminModulePermission } from '../../types';
import {
  getAdminUsers,
  ADMIN_ROLES,
  STORE_ADMIN_CONTACT
} from '../../utils/adminUsers';
import {
  initStaffRealtimeSync,
  approveStaffCloud,
  rejectStaffCloud,
  openStaffWhatsAppShare,
  copyStaffCredentialsToClipboard
} from '../../utils/staffSyncEngine';
import {
  UserCheck,
  UserX,
  Phone,
  Calendar,
  CheckCircle2,
  Clock,
  MessageCircle,
  FileText,
  Sliders,
  AlertCircle,
  KeyRound,
  Copy,
  Check,
  Radio,
  Share2,
  RefreshCw
} from 'lucide-react';

interface StaffApprovalsTabProps {
  currentAdmin?: AdminUser | null;
  onRefresh: () => void;
  showToast: (msg: string) => void;
}

export const StaffApprovalsTab: React.FC<StaffApprovalsTabProps> = ({
  currentAdmin,
  onRefresh,
  showToast
}) => {
  const [users, setUsers] = useState<AdminUser[]>(() => getAdminUsers());
  const [selectedRole, setSelectedRole] = useState<Record<string, AdminUserRole>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    try {
      const res = await fetch('/api/staff/all');
      if (res.ok) {
        const list = await res.json();
        if (Array.isArray(list)) {
          const local = getAdminUsers();
          const master = local.find((u) => u.isSuperAdmin) || local[0];
          const map = new Map<string, AdminUser>();
          if (master) map.set(master.id, master);
          list.forEach((u: AdminUser) => map.set(u.id, u));
          setUsers(Array.from(map.values()));
        }
      }
    } catch {}
    onRefresh();
    showToast('🔄 பணியாளர் பட்டியல் புதுப்பிக்கப்பட்டது! (Synced)');
    setTimeout(() => setIsRefreshing(false), 500);
  };

  // Real-time Firestore sync: updates approval queue live the second any staff registers on any device!
  useEffect(() => {
    const unsubscribe = initStaffRealtimeSync((updatedList) => {
      setUsers(updatedList);
    });

    const handleStaffEvent = () => {
      setUsers(getAdminUsers());
    };

    window.addEventListener('ss_staff_registered', handleStaffEvent);
    window.addEventListener('ss_staff_approved', handleStaffEvent);
    window.addEventListener('ss_staff_users_synced', handleStaffEvent);

    return () => {
      unsubscribe();
      window.removeEventListener('ss_staff_registered', handleStaffEvent);
      window.removeEventListener('ss_staff_approved', handleStaffEvent);
      window.removeEventListener('ss_staff_users_synced', handleStaffEvent);
    };
  }, []);

  const pendingStaff = users.filter((u) => u.status === 'pending_approval');
  const approvedStaff = users.filter((u) => u.status === 'active' && u.approvedAt);

  const handleApprove = async (user: AdminUser) => {
    const roleToAssign = selectedRole[user.id] || user.role || 'billing_staff';
    const res = await approveStaffCloud(user.id, currentAdmin?.username || 'admin', roleToAssign);
    if (res.success && res.user) {
      showToast(`✅ பணியாளர் "${user.fullName}" அங்கீகரிக்கப்பட்டார் (Approved)!`);
      setUsers(getAdminUsers());
      onRefresh();
      // Prompt admin to share credentials on WhatsApp
      openStaffWhatsAppShare(res.user);
    } else {
      alert(res.error || 'Failed to approve staff');
    }
  };

  const handleReject = async (user: AdminUser) => {
    if (confirm(`பணியாளர் விண்ணப்பத்தை "${user.fullName}" (${user.phone}) நிராகரிக்க விரும்புகிறீர்களா?`)) {
      const res = await rejectStaffCloud(user.id);
      if (res.success) {
        showToast(`விண்ணப்பம் நீக்கப்பட்டது (Application rejected).`);
        setUsers(getAdminUsers());
        onRefresh();
      } else {
        alert(res.error || 'Failed to reject');
      }
    }
  };

  const handleCopyCredentials = async (user: AdminUser) => {
    const ok = await copyStaffCredentialsToClipboard(user);
    if (ok) {
      setCopiedId(user.id);
      showToast(`📋 ${user.fullName} உள்நுழைவு விவரங்கள் நகலெடுக்கப்பட்டது!`);
      setTimeout(() => setCopiedId(null), 2500);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-base sm:text-lg font-black text-slate-900">
              Staff Approval Queue (பணியாளர் ஒப்புதல் வரிசை)
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-amber-200 text-amber-900 font-mono">
              {pendingStaff.length} Pending
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-300">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
              <span>Real-Time Live Sync</span>
            </span>
          </div>
          <p className="text-xs text-slate-600 mt-1">
            பணியாளர்கள் தங்கள் போனில் பதிவு செய்தவுடன், இந்த திரையில் உடனுக்குடன் (Real-time) தானாக தோன்றும்.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleManualRefresh}
            disabled={isRefreshing}
            className="flex items-center gap-1.5 text-xs text-indigo-700 bg-white hover:bg-indigo-50 px-3 py-1.5 rounded-xl border border-indigo-200 shadow-2xs font-bold cursor-pointer transition-all active:scale-95 disabled:opacity-50"
            title="Force refresh staff list"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-indigo-600 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{isRefreshing ? 'Syncing...' : 'Sync Now (புதுப்பி)'}</span>
          </button>

          <div className="flex items-center gap-2 text-xs text-emerald-800 bg-white px-3 py-1.5 rounded-xl border border-emerald-200 shadow-2xs font-bold">
            <Clock className="w-4 h-4 text-emerald-600 animate-pulse" />
            <span>Real-time Multi-Device Active</span>
          </div>
        </div>
      </div>

      {/* Pending List */}
      {pendingStaff.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-slate-800">
            எந்த புதிய பணியாளர் விண்ணப்பமும் நிலுவையில் இல்லை
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            All registered staff have been approved. As soon as a staff member registers on their mobile, they will appear here instantly in real time.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {pendingStaff.map((user) => (
            <div
              key={user.id}
              className="bg-white rounded-2xl border-2 border-amber-300 p-5 shadow-sm space-y-4 relative"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-fuchsia-600 to-pink-500 text-white font-black flex items-center justify-center text-sm shadow-xs shrink-0 mt-0.5">
                    {user.fullName.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-black text-sm text-slate-900">{user.fullName}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                        Pending Approval
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-500 mt-1 flex-wrap">
                      <div className="flex items-center gap-1 font-mono font-bold text-slate-800">
                        <Phone className="w-3.5 h-3.5 text-slate-400" />
                        <span>{user.phone}</span>
                      </div>
                      <span>•</span>
                      <span className="font-mono text-[11px] text-slate-600">ID: {user.username}</span>
                    </div>
                  </div>
                </div>

                <div className="text-[10px] text-slate-400 font-mono">
                  {user.createdAt ? new Date(user.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : 'Recent'}
                </div>
              </div>

              {/* Login Credentials Box with Password */}
              <div className="bg-slate-50 rounded-xl p-3 border border-slate-200 text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 text-[11px] flex items-center gap-1">
                    <KeyRound className="w-3 h-3 text-indigo-600" />
                    <span>User ID (Username):</span>
                  </span>
                  <span className="font-mono font-bold text-slate-900 bg-white px-2 py-0.5 rounded border border-slate-200">
                    {user.phone || user.username}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 text-[11px] flex items-center gap-1">
                    <KeyRound className="w-3 h-3 text-emerald-600" />
                    <span>Password (கடவுச்சொல்):</span>
                  </span>
                  <span className="font-mono font-black text-indigo-700 bg-white px-2 py-0.5 rounded border border-slate-200">
                    {user.password}
                  </span>
                </div>
              </div>

              {user.notes && (
                <div className="bg-amber-50/50 rounded-xl p-2.5 border border-amber-100 text-xs text-slate-600">
                  <span className="font-bold text-slate-800">விண்ணப்பக் குறிப்பு:</span> {user.notes}
                </div>
              )}

              {/* Role Selection Before Approval */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-slate-400" />
                  <span>Assign Designation / Role:</span>
                </label>
                <select
                  value={selectedRole[user.id] || user.role || 'billing_staff'}
                  onChange={(e) =>
                    setSelectedRole((prev) => ({
                      ...prev,
                      [user.id]: e.target.value as AdminUserRole
                    }))
                  }
                  className="w-full text-xs font-bold py-2 px-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 focus:outline-none focus:border-amber-400"
                >
                  {ADMIN_ROLES.map((r) => (
                    <option key={r.role} value={r.role}>
                      {r.name} ({r.tamilName})
                    </option>
                  ))}
                </select>
              </div>

              {/* WhatsApp Share & Action Buttons */}
              <div className="space-y-2 pt-2 border-t border-slate-100">
                {/* 1. WHATSAPP SHARE CREDENTIALS BUTTON */}
                <button
                  type="button"
                  onClick={() => openStaffWhatsAppShare(user)}
                  className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer shadow-xs active:scale-95 transition-all"
                  title="Share User ID & Password on WhatsApp"
                >
                  <MessageCircle className="w-4 h-4 text-emerald-100" />
                  <span>WhatsApp-ல் உள்நுழைவு விவரங்களை பகிரவும் (Share on WhatsApp)</span>
                </button>

                <div className="flex items-center gap-2">
                  {/* YES / APPROVE BUTTON */}
                  <button
                    type="button"
                    onClick={() => handleApprove(user)}
                    className="flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 text-white font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-md shadow-emerald-500/20 active:scale-95 transition-all"
                  >
                    <UserCheck className="w-4 h-4" />
                    <span>Yes (அனுமதி / Approve)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleCopyCredentials(user)}
                    className="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center gap-1 cursor-pointer border border-slate-200"
                    title="Copy Credentials to Clipboard"
                  >
                    {copiedId === user.id ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                    <span>{copiedId === user.id ? 'Copied' : 'Copy'}</span>
                  </button>

                  {/* NO / REJECT BUTTON */}
                  <button
                    type="button"
                    onClick={() => handleReject(user)}
                    className="py-2.5 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-black text-xs flex items-center justify-center gap-1 cursor-pointer border border-rose-200 active:scale-95 transition-all"
                    title="Reject staff request"
                  >
                    <UserX className="w-4 h-4" />
                    <span>No (நிராகரி / Reject)</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Recently Approved Staff Section */}
      {approvedStaff.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Approved Staff History (அங்கீகரிக்கப்பட்ட பணியாளர்கள் - {approvedStaff.length})</span>
          </h3>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase font-bold text-[10px] border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">Staff Name</th>
                  <th className="py-2.5 px-3">User ID / Phone</th>
                  <th className="py-2.5 px-3">Password</th>
                  <th className="py-2.5 px-3">Role</th>
                  <th className="py-2.5 px-3">Approved By</th>
                  <th className="py-2.5 px-3">Approved Date</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {approvedStaff.slice(0, 10).map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/60">
                    <td className="py-2.5 px-3 font-bold text-slate-900">{u.fullName}</td>
                    <td className="py-2.5 px-3 font-mono font-medium text-slate-700">{u.phone || u.username}</td>
                    <td className="py-2.5 px-3 font-mono text-slate-600 bg-slate-50/50 px-2 rounded">
                      {u.password}
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                        {ADMIN_ROLES.find((r) => r.role === u.role)?.name || u.role}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 font-mono text-[11px]">{u.approvedBy || 'admin'}</td>
                    <td className="py-2.5 px-3 text-slate-500 font-mono text-[11px]">
                      {u.approvedAt ? new Date(u.approvedAt).toLocaleDateString('en-IN') : '-'}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openStaffWhatsAppShare(u)}
                          className="py-1 px-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 cursor-pointer inline-flex items-center gap-1 text-[11px] font-bold transition-colors"
                          title="Share Login Credentials on WhatsApp"
                        >
                          <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                          <span>WhatsApp Share</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleCopyCredentials(u)}
                          className="p-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
                          title="Copy Credentials"
                        >
                          {copiedId === u.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

