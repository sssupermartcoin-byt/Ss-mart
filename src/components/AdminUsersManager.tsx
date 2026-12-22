import React, { useState, useMemo, useEffect } from 'react';
import {
  AdminUser,
  AdminUserRole,
  AdminModulePermission,
  AdminUserStatus
} from '../types';
import {
  getAdminUsers,
  createAdminUser,
  updateAdminUser,
  deleteAdminUser,
  toggleAdminUserStatus,
  approveStaffUser,
  rejectStaffUser,
  ADMIN_MODULE_PERMISSIONS,
  ADMIN_ROLES,
  STORE_ADMIN_CONTACT
} from '../utils/adminUsers';
import {
  UserCheck,
  UserPlus,
  Shield,
  ShieldCheck,
  ShieldAlert,
  KeyRound,
  Eye,
  EyeOff,
  Copy,
  Check,
  Search,
  Filter,
  Trash2,
  Edit2,
  Lock,
  Phone,
  Mail,
  Calendar,
  Clock,
  Layers,
  Store,
  User,
  Heart,
  Sliders,
  Bell,
  Globe,
  Sparkles,
  AlertCircle,
  X,
  CheckCircle2,
  RotateCcw,
  PhoneCall,
  UserX
} from 'lucide-react';

interface AdminUsersManagerProps {
  currentAdmin?: AdminUser | null;
}

export const AdminUsersManager: React.FC<AdminUsersManagerProps> = ({ currentAdmin }) => {
  const [users, setUsers] = useState<AdminUser[]>(() => getAdminUsers());
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive' | 'pending_approval'>('all');

  // Create / Edit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);

  // Quick Password Reset Modal
  const [resetModalUser, setResetModalUser] = useState<AdminUser | null>(null);
  const [newPasswordValue, setNewPasswordValue] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(true);

  // Form states
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<AdminUserRole>('billing_staff');
  const [selectedPermissions, setSelectedPermissions] = useState<AdminModulePermission[]>([
    'bills',
    'customers',
    'tasks'
  ]);
  const [status, setStatus] = useState<AdminUserStatus>('active');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Password visibility on list
  const [visiblePasswords, setVisiblePasswords] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const refreshList = () => {
    setUsers(getAdminUsers());
  };

  // Sync when new staff registers or status changes
  useEffect(() => {
    const handleSync = () => {
      refreshList();
    };
    window.addEventListener('ss_staff_registered', handleSync);
    window.addEventListener('ss_staff_approved', handleSync);
    window.addEventListener('ss_staff_rejected', handleSync);
    return () => {
      window.removeEventListener('ss_staff_registered', handleSync);
      window.removeEventListener('ss_staff_approved', handleSync);
      window.removeEventListener('ss_staff_rejected', handleSync);
    };
  }, []);

  // Open Create Modal
  const handleOpenCreate = () => {
    setEditingUser(null);
    setUsername('');
    setFullName('');
    setPassword('');
    setShowPassword(true);
    setPhone('');
    setEmail('');
    setRole('billing_staff');
    setSelectedPermissions(['bills', 'customers', 'tasks']);
    setStatus('active');
    setNotes('');
    setFormError(null);
    setModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEdit = (user: AdminUser) => {
    setEditingUser(user);
    setUsername(user.username);
    setFullName(user.fullName);
    setPassword(user.password);
    setShowPassword(false);
    setPhone(user.phone || '');
    setEmail(user.email || '');
    setRole(user.role);
    setSelectedPermissions(user.permissions || []);
    setStatus(user.status);
    setNotes(user.notes || '');
    setFormError(null);
    setModalOpen(true);
  };

  // Open Quick Reset Password Modal
  const handleOpenResetPassword = (user: AdminUser) => {
    setResetModalUser(user);
    setNewPasswordValue('');
    setShowNewPassword(true);
  };

  const handleSaveResetPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetModalUser) return;
    if (!newPasswordValue.trim() || newPasswordValue.trim().length < 4) {
      alert('Password must be at least 4 characters long.');
      return;
    }

    const res = updateAdminUser(resetModalUser.id, { password: newPasswordValue.trim() });
    if (res.success) {
      showToast(`Password updated for ${resetModalUser.fullName}! (${newPasswordValue.trim()})`);
      setResetModalUser(null);
      refreshList();
    } else {
      alert(res.error || 'Failed to update password');
    }
  };

  // Handle Role Change -> auto-populate default permissions
  const handleRoleChange = (newRole: AdminUserRole) => {
    setRole(newRole);
    const roleMeta = ADMIN_ROLES.find((r) => r.role === newRole);
    if (roleMeta && roleMeta.defaultPermissions) {
      const defs = [...roleMeta.defaultPermissions];
      if (!defs.includes('tasks')) defs.push('tasks');
      setSelectedPermissions(defs);
    }
  };

  // Toggle permission
  const handleTogglePermission = (permId: AdminModulePermission) => {
    if (selectedPermissions.includes(permId)) {
      setSelectedPermissions(selectedPermissions.filter((p) => p !== permId));
    } else {
      setSelectedPermissions([...selectedPermissions, permId]);
    }
  };

  // Select all permissions
  const handleSelectAllPermissions = () => {
    setSelectedPermissions(ADMIN_MODULE_PERMISSIONS.map((p) => p.id));
  };

  // Clear permissions
  const handleClearPermissions = () => {
    setSelectedPermissions(['tasks']);
  };

  // Random password generator
  const handleGeneratePassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
    let result = '';
    for (let i = 0; i < 8; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setPassword(result);
    setShowPassword(true);
  };

  // Approve pending staff member
  const handleApproveStaff = (user: AdminUser) => {
    const res = approveStaffUser(user.id, currentAdmin?.username || 'admin');
    if (res.success) {
      showToast(`✅ பணியாளர் "${user.fullName}" அங்கீகரிக்கப்பட்டார் (Approved)! They can now login with password.`);
      refreshList();
    } else {
      alert(res.error || 'Failed to approve staff user.');
    }
  };

  // Reject / Remove pending staff request
  const handleRejectStaff = (user: AdminUser) => {
    if (confirm(`பணியாளர் விண்ணப்பத்தை "${user.fullName}" (${user.phone}) நிராகரிக்க விரும்புகிறீர்களா? (Reject application?)`)) {
      const res = rejectStaffUser(user.id);
      if (res.success) {
        showToast(`விண்ணப்பம் நீக்கப்பட்டது (Application rejected for ${user.fullName}).`);
        refreshList();
      } else {
        alert(res.error || 'Failed to reject staff user.');
      }
    }
  };

  // Submit Create / Edit form
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanUsername = username.trim().toLowerCase();
    if (!cleanUsername) {
      setFormError('User ID / Username is required.');
      return;
    }

    if (!fullName.trim()) {
      setFormError('Staff Full Name is required.');
      return;
    }

    if (!password.trim()) {
      setFormError('Password is required.');
      return;
    }

    if (selectedPermissions.length === 0) {
      setFormError('Please select at least one module access permission.');
      return;
    }

    if (editingUser) {
      // Update existing user
      const res = updateAdminUser(editingUser.id, {
        username: cleanUsername,
        fullName: fullName.trim(),
        password: password.trim(),
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
        role,
        permissions: selectedPermissions,
        status,
        notes: notes.trim() || undefined
      });

      if (!res.success) {
        setFormError(res.error || 'Failed to update user.');
        return;
      }

      showToast(`User @${cleanUsername} updated successfully!`);
      setModalOpen(false);
      refreshList();
    } else {
      // Create new user
      const res = createAdminUser({
        username: cleanUsername,
        fullName: fullName.trim(),
        password: password.trim(),
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
        role,
        permissions: selectedPermissions,
        status,
        notes: notes.trim() || undefined
      });

      if (!res.success) {
        setFormError(res.error || 'Failed to create user.');
        return;
      }

      showToast(`Staff user "${username}" created with assigned permissions!`);
      setModalOpen(false);
      refreshList();
    }
  };

  // Toggle Status (Active / Inactive)
  const handleToggleStatus = (user: AdminUser) => {
    if (user.status === 'pending_approval') {
      handleApproveStaff(user);
      return;
    }
    const res = toggleAdminUserStatus(user.id);
    if (!res.success) {
      alert(res.error || 'Failed to change status.');
      return;
    }
    showToast(`User "${user.username}" is now ${user.status === 'active' ? 'Inactive' : 'Active'}.`);
    refreshList();
  };

  // Delete User
  const handleDeleteUser = (user: AdminUser) => {
    if (user.isSuperAdmin) {
      alert('The Master Admin account cannot be deleted.');
      return;
    }

    if (confirm(`Are you sure you want to delete user "@${user.username}" (${user.fullName})? This action cannot be undone.`)) {
      const res = deleteAdminUser(user.id);
      if (!res.success) {
        alert(res.error || 'Failed to delete user.');
        return;
      }
      showToast(`User "@${user.username}" deleted successfully.`);
      refreshList();
    }
  };

  // Copy Credentials
  const handleCopyCredentials = (user: AdminUser) => {
    const text = `SS Super Market Admin/Staff Login Credentials:
• Login URL: ${window.location.origin}
• User ID / Phone: ${user.phone || user.username}
• Password: ${user.password}
• Role: ${ADMIN_ROLES.find((r) => r.role === user.role)?.name || user.role}
• Full Name: ${user.fullName}`;

    navigator.clipboard?.writeText(text);
    setCopiedId(user.id);
    showToast(`Login credentials for ${user.fullName} copied!`);
    setTimeout(() => setCopiedId(null), 2500);
  };

  // Pending staff users
  const pendingStaffUsers = useMemo(() => {
    return users.filter((u) => u.status === 'pending_approval');
  }, [users]);

  // Filtered users
  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        u.username.toLowerCase().includes(q) ||
        u.fullName.toLowerCase().includes(q) ||
        (u.phone && u.phone.includes(q)) ||
        (u.email && u.email.toLowerCase().includes(q));

      const matchesRole = roleFilter === 'all' || u.role === roleFilter;
      const matchesStatus = statusFilter === 'all' || u.status === statusFilter;

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [users, searchQuery, roleFilter, statusFilter]);

  // Statistics
  const totalCount = users.length;
  const activeCount = users.filter((u) => u.status === 'active').length;
  const pendingCount = pendingStaffUsers.length;
  const inactiveCount = users.filter((u) => u.status === 'inactive').length;

  const getPermissionIcon = (id: AdminModulePermission) => {
    switch (id) {
      case 'bills':
        return <Layers className="w-3.5 h-3.5" />;
      case 'ecommerce':
        return <Store className="w-3.5 h-3.5" />;
      case 'customers':
        return <User className="w-3.5 h-3.5" />;
      case 'napkins':
        return <Heart className="w-3.5 h-3.5" />;
      case 'slideshow':
        return <Sliders className="w-3.5 h-3.5" />;
      case 'notifications':
        return <Bell className="w-3.5 h-3.5" />;
      case 'subscribers':
        return <Phone className="w-3.5 h-3.5" />;
      case 'domain':
        return <Globe className="w-3.5 h-3.5" />;
      case 'users':
        return <ShieldCheck className="w-3.5 h-3.5" />;
      case 'pos':
        return <Store className="w-3.5 h-3.5" />;
      case 'tasks':
        return <Sparkles className="w-3.5 h-3.5" />;
      default:
        return <Check className="w-3.5 h-3.5" />;
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-5 py-3 rounded-2xl shadow-xl border border-slate-700 flex items-center gap-2.5 animate-fadeIn text-xs font-bold">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 sm:p-7 rounded-[2rem] border border-slate-800 shadow-md flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
              Staff &amp; Role-Based Access Control (RBAC)
            </span>
            <span className="text-[11px] text-slate-400 font-bold">
              SS Super Market
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight flex items-center gap-2.5">
            <ShieldCheck className="w-7 h-7 text-indigo-400" />
            <span>Staff Users &amp; Registration Approvals</span>
          </h2>
          <p className="text-xs text-slate-300 font-medium mt-1 max-w-2xl leading-relaxed">
            புதிய பணியாளர்கள் பதிவு (Name, Phone number, Password) செய்தவுடன் அட்மின் ஒப்புதல் அளிக்கலாம். ஒப்புதல் பெற்ற பணியாளர்கள் லாகின் செய்து தயாரிப்புகள் பதிவேற்றம் (₹2/product) மற்றும் பில்லிங் பணிகளை மேற்கொள்ளலாம்.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={handleOpenCreate}
            className="px-5 py-3 rounded-2xl bg-gradient-to-r from-indigo-600 to-fuchsia-600 hover:from-indigo-700 hover:to-fuchsia-700 text-white text-xs font-black shadow-lg shadow-indigo-500/25 flex items-center gap-2 transition-all cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>+ Add Staff Directly (பயனர் சேர்க்க)</span>
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* PENDING STAFF APPROVALS BANNER (HIGHLIGHTED)                             */}
      {/* ========================================================================= */}
      {pendingStaffUsers.length > 0 && (
        <div className="p-5 sm:p-6 rounded-[2rem] bg-gradient-to-br from-amber-500/10 via-amber-50 to-orange-50/50 border-2 border-amber-300 shadow-md">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-500 text-white flex items-center justify-center font-black text-xl shadow-sm shrink-0">
                ⏳
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base sm:text-lg font-black text-amber-950">
                    புதிய பணியாளர் ஒப்புதல் கோரிக்கைகள் (Staff Approvals)
                  </h3>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-amber-500 text-white animate-pulse">
                    {pendingStaffUsers.length} Pending
                  </span>
                </div>
                <p className="text-xs text-amber-800 font-medium mt-0.5">
                  விண்ணப்பித்த பணியாளர்களின் பெயர் மற்றும் தொலைபேசி எண்ணை சரிபார்த்து "Approve" செய்யவும்.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setStatusFilter('pending_approval')}
              className="text-xs font-black text-amber-900 bg-amber-200/80 hover:bg-amber-300 px-3 py-1.5 rounded-xl cursor-pointer transition-colors"
            >
              Filter Only Pending
            </button>
          </div>

          {/* Pending Staff Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {pendingStaffUsers.map((pendingUser) => (
              <div
                key={pendingUser.id}
                className="bg-white rounded-2xl p-4 border border-amber-200/80 shadow-xs flex flex-col justify-between gap-3 text-left relative overflow-hidden"
              >
                <div className="absolute top-0 right-0 left-0 h-1 bg-amber-400" />

                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <h4 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                        <User className="w-4 h-4 text-indigo-600" />
                        <span>{pendingUser.fullName}</span>
                      </h4>
                      <p className="text-xs font-mono font-bold text-slate-700 flex items-center gap-1.5 mt-0.5">
                        <Phone className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{pendingUser.phone || pendingUser.username}</span>
                      </p>
                    </div>

                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-amber-100 text-amber-800 border border-amber-200">
                      Approval Req
                    </span>
                  </div>

                  <div className="bg-slate-50 p-2.5 rounded-xl text-[11px] text-slate-600 space-y-1 mb-2">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Password:</span>
                      <span className="font-mono font-bold text-slate-800">
                        {visiblePasswords[pendingUser.id] ? pendingUser.password : '••••••••'}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setVisiblePasswords((prev) => ({
                            ...prev,
                            [pendingUser.id]: !prev[pendingUser.id]
                          }))
                        }
                        className="text-[10px] text-indigo-600 font-bold hover:underline cursor-pointer"
                      >
                        {visiblePasswords[pendingUser.id] ? 'Hide' : 'View'}
                      </button>
                    </div>

                    <div className="flex items-center justify-between text-[10px] text-slate-400">
                      <span>Applied:</span>
                      <span>
                        {new Date(pendingUser.createdAt).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Approve & Reject Actions */}
                <div className="flex items-center gap-2 pt-1 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => handleRejectStaff(pendingUser)}
                    className="flex-1 py-2 px-2.5 rounded-xl text-xs font-bold text-slate-600 bg-slate-100 hover:bg-rose-50 hover:text-rose-700 border border-slate-200 transition-colors cursor-pointer flex items-center justify-center gap-1"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Reject</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleApproveStaff(pendingUser)}
                    className="flex-2 py-2 px-3 rounded-xl text-xs font-black text-white bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 shadow-sm transition-all cursor-pointer flex items-center justify-center gap-1.5 active:scale-98"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Approve &amp; Activate (அனுமதி)</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Bento 4 Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-slate-400 text-xs font-bold mb-2">
            <span>Total Staff</span>
            <UserCheck className="w-4 h-4 text-indigo-600" />
          </div>
          <p className="text-2xl font-black text-slate-900">{totalCount}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">Registered accounts</p>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-slate-400 text-xs font-bold mb-2">
            <span>Active Users</span>
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
          </div>
          <p className="text-2xl font-black text-emerald-700">{activeCount}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">Approved &amp; active</p>
        </div>

        <div
          onClick={() => setStatusFilter(pendingCount > 0 ? 'pending_approval' : 'all')}
          className={`p-4 sm:p-5 rounded-2xl border shadow-2xs transition-all cursor-pointer ${
            pendingCount > 0
              ? 'bg-amber-50/60 border-amber-300 ring-2 ring-amber-300'
              : 'bg-white border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between text-slate-400 text-xs font-bold mb-2">
            <span className={pendingCount > 0 ? 'text-amber-800 font-black' : ''}>
              Pending Approvals
            </span>
            <span className={`w-2.5 h-2.5 rounded-full ${pendingCount > 0 ? 'bg-amber-500 animate-ping' : 'bg-slate-300'}`} />
          </div>
          <p className={`text-2xl font-black ${pendingCount > 0 ? 'text-amber-800' : 'text-slate-600'}`}>
            {pendingCount}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">New regulations requests</p>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-slate-400 text-xs font-bold mb-2">
            <span>Deactivated</span>
            <span className="w-2.5 h-2.5 rounded-full bg-slate-300"></span>
          </div>
          <p className="text-2xl font-black text-slate-600">{inactiveCount}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">Access disabled</p>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Search */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name, phone or user ID..."
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-xs text-slate-900 bg-slate-50 focus:bg-white focus:outline-hidden focus:border-indigo-500 font-medium"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap w-full md:w-auto">
          {/* Status Tabs */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-bold">
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                statusFilter === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              All ({totalCount})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('active')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                statusFilter === 'active' ? 'bg-white text-emerald-700 shadow-xs' : 'text-slate-600'
              }`}
            >
              Active ({activeCount})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('pending_approval')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1 ${
                statusFilter === 'pending_approval'
                  ? 'bg-amber-500 text-white shadow-xs'
                  : pendingCount > 0
                  ? 'text-amber-800 font-black'
                  : 'text-slate-600'
              }`}
            >
              <span>Pending</span>
              {pendingCount > 0 && (
                <span className="w-2 h-2 rounded-full bg-amber-400" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('inactive')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                statusFilter === 'inactive' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Inactive ({inactiveCount})
            </button>
          </div>

          {/* Role Filter */}
          <div className="flex items-center gap-1.5 text-xs">
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
            >
              <option value="all">All Roles</option>
              {ADMIN_ROLES.map((r) => (
                <option key={r.role} value={r.role}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Users List Table */}
      <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h3 className="font-black text-slate-900 text-sm sm:text-base">
              Authorized Staff &amp; Administrator Accounts ({filteredUsers.length})
            </h3>
          </div>
          <span className="text-xs text-slate-400 font-medium">
            Reset Password &amp; Approvals Configured
          </span>
        </div>

        {filteredUsers.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <ShieldAlert className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-700">No users match your filter criteria</p>
            <p className="text-xs text-slate-400">Try adjusting your search query or reset the filters.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 border-b border-slate-100 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3.5 px-4">Staff Member (Name &amp; Phone)</th>
                  <th className="py-3.5 px-4">Role &amp; Tasks</th>
                  <th className="py-3.5 px-4">Password (கடவுச்சொல்)</th>
                  <th className="py-3.5 px-4">Status &amp; Approval</th>
                  <th className="py-3.5 px-4">Activity</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                {filteredUsers.map((user) => {
                  const roleMeta = ADMIN_ROLES.find((r) => r.role === user.role);
                  const isPasswordShown = !!visiblePasswords[user.id];
                  const isMaster = user.isSuperAdmin || user.username.toLowerCase() === 'admin';
                  const isPending = user.status === 'pending_approval';

                  return (
                    <tr
                      key={user.id}
                      className={`hover:bg-slate-50/80 transition-colors ${
                        isPending ? 'bg-amber-50/40' : ''
                      }`}
                    >
                      {/* Name & Phone */}
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center font-black text-sm shrink-0 ${
                              isMaster
                                ? 'bg-fuchsia-100 text-fuchsia-700'
                                : isPending
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-indigo-50 text-indigo-700'
                            }`}
                          >
                            {isMaster ? '👑' : isPending ? '⏳' : user.fullName.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-slate-900 text-xs">
                                {user.fullName}
                              </span>
                              {isMaster && (
                                <span className="px-1.5 py-0.2 rounded-md bg-fuchsia-100 text-fuchsia-800 text-[9px] font-black uppercase">
                                  Master
                                </span>
                              )}
                            </div>
                            <p className="font-mono text-slate-500 text-[11px] flex items-center gap-1.5 mt-0.5">
                              <span>📞 {user.phone || user.username}</span>
                              <span className="text-slate-300">•</span>
                              <span className="text-slate-400">@{user.username}</span>
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Role & Tasks */}
                      <td className="py-4 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black border ${
                            roleMeta?.badge || 'bg-slate-100 text-slate-700 border-slate-200'
                          }`}
                        >
                          <Shield className="w-3 h-3" />
                          <span>{roleMeta?.name || user.role}</span>
                        </span>
                        <div className="flex items-center gap-1 mt-1 text-[10px] text-emerald-700 font-bold">
                          <Sparkles className="w-3 h-3 text-emerald-600" />
                          <span>Tasks (₹2/item, ₹50 bonus)</span>
                        </div>
                      </td>

                      {/* Password with View & Reset */}
                      <td className="py-4 px-4">
                        <div className="inline-flex items-center gap-1 bg-slate-100 px-2.5 py-1.5 rounded-xl border border-slate-200 font-mono text-xs">
                          <KeyRound className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="font-bold text-slate-800 tracking-wider">
                            {isPasswordShown ? user.password : '••••••••'}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setVisiblePasswords((prev) => ({
                                ...prev,
                                [user.id]: !isPasswordShown
                              }))
                            }
                            className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer ml-1"
                            title={isPasswordShown ? 'Hide' : 'View'}
                          >
                            {isPasswordShown ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCopyCredentials(user)}
                            className="p-1 text-slate-400 hover:text-indigo-600 cursor-pointer"
                            title="Copy credentials"
                          >
                            {copiedId === user.id ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                        {/* Reset Password Button (for Call to Admin) */}
                        <div className="mt-1">
                          <button
                            type="button"
                            onClick={() => handleOpenResetPassword(user)}
                            className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 hover:underline flex items-center gap-1 cursor-pointer"
                          >
                            <RotateCcw className="w-2.5 h-2.5" />
                            <span>Reset Password (கடவுச்சொல் மாற்று)</span>
                          </button>
                        </div>
                      </td>

                      {/* Status & Approval */}
                      <td className="py-4 px-4">
                        {isPending ? (
                          <div className="space-y-1">
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-amber-100 text-amber-900 border border-amber-300">
                              <Clock className="w-3 h-3 text-amber-700" />
                              <span>Pending Approval</span>
                            </span>
                            <div>
                              <button
                                type="button"
                                onClick={() => handleApproveStaff(user)}
                                className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-black cursor-pointer shadow-2xs flex items-center gap-1"
                              >
                                <Check className="w-3 h-3" />
                                <span>Approve Now</span>
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={isMaster}
                            onClick={() => handleToggleStatus(user)}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black border transition-all ${
                              user.status === 'active'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                            } ${isMaster ? 'cursor-default opacity-90' : 'cursor-pointer'}`}
                            title={isMaster ? 'Master admin cannot be deactivated' : 'Click to toggle status'}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                user.status === 'active' ? 'bg-emerald-500' : 'bg-rose-500'
                              }`}
                            />
                            <span>{user.status === 'active' ? 'Active' : 'Inactive'}</span>
                          </button>
                        )}
                      </td>

                      {/* Activity */}
                      <td className="py-4 px-4 text-slate-500 text-[11px]">
                        {user.lastLoginAt ? (
                          <div className="flex items-center gap-1">
                            <Clock className="w-3 h-3 text-slate-400" />
                            <span>
                              {new Date(user.lastLoginAt).toLocaleDateString('en-IN', {
                                day: 'numeric',
                                month: 'short',
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </span>
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">Not logged in yet</span>
                        )}
                        <p className="text-[10px] text-slate-400 mt-0.5">
                          Registered {new Date(user.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                        </p>
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {isPending && (
                            <button
                              type="button"
                              onClick={() => handleApproveStaff(user)}
                              className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 cursor-pointer"
                              title="Approve staff"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleOpenEdit(user)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer"
                            title="Edit user details"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

                          {!isMaster && (
                            <button
                              type="button"
                              onClick={() => handleDeleteUser(user)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                              title="Delete staff account"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* QUICK RESET PASSWORD MODAL (FOR CALL TO ADMIN REQUESTS)                  */}
      {/* ========================================================================= */}
      {resetModalUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white w-full max-w-sm rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="h-1.5 bg-gradient-to-r from-indigo-600 to-rose-600" />
            <div className="p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                    <RotateCcw className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-slate-900">
                      Reset Staff Password
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      {resetModalUser.fullName} ({resetModalUser.phone || resetModalUser.username})
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setResetModalUser(null)}
                  className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-[11px] text-amber-900 leading-relaxed">
                💡 பணியாளர் கடவுச்சொல்லை மறந்து நிர்வாகியை அழைத்திருந்தால் (Call to Admin), இங்கே புதிய கடவுச்சொல்லை அமைத்து அவர்களுக்கு தெரிவிக்கலாம்.
              </div>

              <form onSubmit={handleSaveResetPassword} className="space-y-3 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Current Password (தற்போதைய கடவுச்சொல்):
                  </label>
                  <div className="p-2.5 rounded-xl bg-slate-100 font-mono font-bold text-slate-800">
                    {resetModalUser.password}
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    New Password (புதிய கடவுச்சொல்) *
                  </label>
                  <div className="relative">
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      required
                      value={newPasswordValue}
                      onChange={(e) => setNewPasswordValue(e.target.value)}
                      placeholder="Enter new password (min 4 chars)"
                      className="w-full pl-3 pr-10 py-2.5 rounded-xl border border-slate-200 font-medium text-slate-900 focus:outline-hidden focus:border-indigo-600"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setResetModalUser(null)}
                    className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl text-xs font-black text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm cursor-pointer"
                  >
                    Save &amp; Update Password
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* CREATE / EDIT STAFF USER MODAL                                            */}
      {/* ========================================================================= */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto animate-fadeIn">
          <div className="bg-white w-full max-w-2xl rounded-3xl sm:rounded-[2rem] shadow-2xl border border-slate-200 overflow-hidden my-auto max-h-[92vh] flex flex-col">
            {/* Modal Header */}
            <div className="p-5 sm:p-6 bg-gradient-to-r from-slate-900 to-indigo-950 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center font-bold">
                  {editingUser ? <Edit2 className="w-5 h-5" /> : <UserPlus className="w-5 h-5" />}
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-black">
                    {editingUser ? 'Edit Staff User & Permissions' : 'Create New Staff Login (புதிய பயனர்)'}
                  </h3>
                  <p className="text-xs text-slate-300 font-medium">
                    Set User ID, password, role and fine-grained module access rights
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleFormSubmit} className="p-5 sm:p-6 space-y-5 text-xs overflow-y-auto">
              {formError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 flex items-center gap-2 font-bold">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* User ID & Full Name */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 flex items-center justify-between">
                    <span>User ID / Login Phone *</span>
                    <span className="text-[10px] text-slate-400 font-normal">e.g. 9842012345</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-mono font-bold">
                      @
                    </span>
                    <input
                      type="text"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_.-]/g, ''))}
                      placeholder="username or phone"
                      className="w-full pl-7 pr-3 py-2.5 rounded-xl border border-slate-200 font-mono font-bold text-slate-900 bg-white"
                    />
                  </div>
                  <p className="text-[10px] text-slate-400">
                    Used to log in to the admin console.
                  </p>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Staff Full Name (பெயர்) *</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Karthik Raja"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-bold text-slate-900 bg-white"
                  />
                  <p className="text-[10px] text-slate-400">Displayed in reports &amp; activity logs.</p>
                </div>
              </div>

              {/* Password with generator */}
              <div className="space-y-1 p-3.5 bg-slate-50 rounded-2xl border border-slate-200/80">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-700 flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Login Password (கடவுச்சொல்) *</span>
                  </label>
                  <button
                    type="button"
                    onClick={handleGeneratePassword}
                    className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Generate Secure Password</span>
                  </button>
                </div>
                <div className="relative mt-1">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter or generate password"
                    className="w-full px-3 pr-10 py-2.5 rounded-xl border border-slate-200 font-mono font-bold text-slate-900 bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Phone & Email */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Phone Number (தொலைபேசி எண்)</label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="10-digit Mobile Number"
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-slate-900 bg-white"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Email Address (மின்னஞ்சல்)</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="staff@sssmart.in"
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-slate-900 bg-white"
                    />
                  </div>
                </div>
              </div>

              {/* Role Preset Selector */}
              <div className="space-y-2">
                <label className="font-black text-slate-900 text-xs">
                  Designation / Role Preset (பதவி தேர்வு)
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {ADMIN_ROLES.map((r) => {
                    const isSelected = role === r.role;
                    return (
                      <button
                        key={r.role}
                        type="button"
                        onClick={() => handleRoleChange(r.role)}
                        className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-indigo-50 border-indigo-500 ring-2 ring-indigo-400/20 shadow-xs'
                            : 'bg-white border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <span className="font-bold text-slate-900 text-xs block truncate">
                          {r.name}
                        </span>
                        <p className="text-[10px] text-slate-500 mt-0.5">{r.tamilName.split(' ')[0]}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Module Access Permissions Matrix */}
              <div className="space-y-2.5 border-t border-slate-100 pt-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <label className="font-black text-slate-900 text-xs flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-indigo-600" />
                      <span>Module Access Permissions (அணுகல் உரிமைகள் தேர்வு) *</span>
                    </label>
                    <p className="text-[11px] text-slate-500">
                      Check which tabs &amp; tools this user is allowed to access in the store admin.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleSelectAllPermissions}
                      className="text-[10px] font-bold text-indigo-600 hover:underline cursor-pointer"
                    >
                      Select All
                    </button>
                    <span className="text-slate-300">|</span>
                    <button
                      type="button"
                      onClick={handleClearPermissions}
                      className="text-[10px] font-bold text-slate-500 hover:underline cursor-pointer"
                    >
                      Clear All
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-56 overflow-y-auto pr-1">
                  {ADMIN_MODULE_PERMISSIONS.map((p) => {
                    const isChecked = selectedPermissions.includes(p.id);
                    return (
                      <label
                        key={p.id}
                        className={`p-3 rounded-xl border flex items-start gap-2.5 cursor-pointer transition-all ${
                          isChecked
                            ? 'bg-indigo-50/50 border-indigo-300'
                            : 'bg-white border-slate-200 hover:bg-slate-50 opacity-70'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleTogglePermission(p.id)}
                          className="mt-0.5 w-4 h-4 text-indigo-600 rounded border-slate-300 cursor-pointer"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                              {getPermissionIcon(p.id)}
                              <span>{p.name}</span>
                            </span>
                            <span className="text-[9px] px-1.5 py-0.2 rounded bg-slate-100 text-slate-600 font-mono">
                              {p.category}
                            </span>
                          </div>
                          <p className="text-[10px] font-medium text-indigo-700 mt-0.5">
                            {p.tamilName}
                          </p>
                          <p className="text-[10px] text-slate-500 mt-0.5 leading-snug">
                            {p.description}
                          </p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Status & Shift Notes */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-slate-100 pt-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Account Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold text-slate-800 cursor-pointer"
                  >
                    <option value="active">Active (User can login immediately)</option>
                    <option value="inactive">Inactive / Deactivated (Login blocked)</option>
                    <option value="pending_approval">Pending Approval (Awaiting confirmation)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Shift / Counter Remarks (Notes)</label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g. Counter 1 Morning Shift, Products Upload"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-slate-900 bg-white"
                  />
                </div>
              </div>

              {/* Actions */}
              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-fuchsia-600 hover:from-indigo-700 hover:to-fuchsia-700 text-white font-black shadow-md shadow-indigo-200 transition-all cursor-pointer flex items-center gap-2"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>{editingUser ? 'Save Changes' : 'Create User & Access'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
