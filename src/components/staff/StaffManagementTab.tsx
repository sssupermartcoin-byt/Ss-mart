import React, { useState, useMemo } from 'react';
import { AdminUser, AdminUserRole, AdminUserStatus } from '../../types';
import {
  getAdminUsers,
  createAdminUser,
  updateAdminUser,
  deleteAdminUser,
  toggleAdminUserStatus,
  ADMIN_ROLES
} from '../../utils/adminUsers';
import {
  UserPlus,
  Search,
  Filter,
  Edit2,
  Trash2,
  KeyRound,
  Eye,
  EyeOff,
  Copy,
  Check,
  Phone,
  Mail,
  ShieldCheck,
  Calendar,
  X
} from 'lucide-react';

interface StaffManagementTabProps {
  currentAdmin?: AdminUser | null;
  onRefresh: () => void;
  showToast: (msg: string) => void;
}

export const StaffManagementTab: React.FC<StaffManagementTabProps> = ({
  currentAdmin,
  onRefresh,
  showToast
}) => {
  const [users, setUsers] = useState<AdminUser[]>(() => getAdminUsers());
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);

  // Form Fields
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<AdminUserRole>('billing_staff');
  const [department, setDepartment] = useState('Billing Counter');
  const [shift, setShift] = useState('Morning Shift (8 AM - 4 PM)');
  const [baseSalary, setBaseSalary] = useState<number>(14000);
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Reset Password Modal
  const [resetModalUser, setResetModalUser] = useState<AdminUser | null>(null);
  const [newPasswordVal, setNewPasswordVal] = useState('');

  const refreshList = () => {
    setUsers(getAdminUsers());
    onRefresh();
  };

  const filteredUsers = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return users.filter((u) => {
      const matchesSearch =
        u.fullName.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q) ||
        (u.phone && u.phone.includes(q)) ||
        (u.department && u.department.toLowerCase().includes(q));

      const matchesRole = roleFilter === 'all' || u.role === roleFilter;
      return matchesSearch && matchesRole;
    });
  }, [users, searchQuery, roleFilter]);

  const handleOpenAdd = () => {
    setEditingUser(null);
    setUsername('');
    setFullName('');
    setPassword('');
    setPhone('');
    setEmail('');
    setRole('billing_staff');
    setDepartment('Billing Counter');
    setShift('Morning Shift (8 AM - 4 PM)');
    setBaseSalary(14000);
    setNotes('');
    setFormError(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (user: AdminUser) => {
    setEditingUser(user);
    setUsername(user.username);
    setFullName(user.fullName);
    setPassword(user.password);
    setPhone(user.phone || '');
    setEmail(user.email || '');
    setRole(user.role);
    setDepartment(user.department || 'General Store');
    setShift(user.shift || 'General Shift (9 AM - 9 PM)');
    setBaseSalary(user.baseSalary || 14000);
    setNotes(user.notes || '');
    setFormError(null);
    setModalOpen(true);
  };

  const handleToggleStatus = (u: AdminUser) => {
    const res = toggleAdminUserStatus(u.id);
    if (res.success) {
      showToast(`Status updated for ${u.fullName}!`);
      refreshList();
    } else {
      alert(res.error || 'Failed to toggle status');
    }
  };

  const handleDelete = (u: AdminUser) => {
    if (confirm(`Are you sure you want to remove staff member "${u.fullName}"?`)) {
      const res = deleteAdminUser(u.id);
      if (res.success) {
        showToast(`Staff record removed.`);
        refreshList();
      } else {
        alert(res.error || 'Failed to delete');
      }
    }
  };

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanUsername = username.trim().toLowerCase();
    if (!cleanUsername) {
      setFormError('User ID is required');
      return;
    }
    if (!fullName.trim()) {
      setFormError('Staff name is required');
      return;
    }

    if (editingUser) {
      const res = updateAdminUser(editingUser.id, {
        username: cleanUsername,
        fullName: fullName.trim(),
        password: password.trim(),
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
        role,
        department,
        shift,
        baseSalary: Number(baseSalary) || 12000,
        notes: notes.trim() || undefined
      });
      if (res.success) {
        showToast(`Staff profile updated for ${fullName}!`);
        setModalOpen(false);
        refreshList();
      } else {
        setFormError(res.error || 'Failed to update');
      }
    } else {
      const res = createAdminUser({
        username: cleanUsername,
        fullName: fullName.trim(),
        password: password.trim(),
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
        role,
        permissions: ['pos', 'bills', 'customers', 'tasks'],
        status: 'active',
        department,
        shift,
        baseSalary: Number(baseSalary) || 12000,
        notes: notes.trim() || undefined
      });
      if (res.success) {
        showToast(`✅ New staff member "${fullName}" added!`);
        setModalOpen(false);
        refreshList();
      } else {
        setFormError(res.error || 'Failed to create');
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Search and Action Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search staff name, phone, user ID, department..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium focus:outline-none focus:border-fuchsia-500"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="py-2 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 focus:outline-none focus:border-fuchsia-500"
          >
            <option value="all">All Roles</option>
            {ADMIN_ROLES.map((r) => (
              <option key={r.role} value={r.role}>
                {r.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleOpenAdd}
            className="py-2 px-3.5 rounded-xl bg-gradient-to-r from-fuchsia-600 to-pink-600 hover:from-fuchsia-700 hover:to-pink-700 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-md shadow-fuchsia-500/20 shrink-0 active:scale-95 transition-all"
          >
            <UserPlus className="w-4 h-4" />
            <span>Add Staff (புதிய பணியாளர்)</span>
          </button>
        </div>
      </div>

      {/* Staff Roster Table - Magenta Profile Styling */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-xs">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-black text-fuchsia-950 uppercase tracking-wider flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-fuchsia-600 animate-pulse" />
            <span>Staff Team &amp; Profiles ({filteredUsers.length})</span>
          </h3>
          <span className="text-[11px] text-slate-500">
            Active: {users.filter((u) => u.status === 'active').length} • Pending:{' '}
            {users.filter((u) => u.status === 'pending_approval').length}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-fuchsia-50/60 text-fuchsia-900 uppercase font-bold text-[10px] border-b border-fuchsia-100">
              <tr>
                <th className="py-2.5 px-3">Staff Profile (பணியாளர் விவரம்)</th>
                <th className="py-2.5 px-3">Designation / Role</th>
                <th className="py-2.5 px-3">Department &amp; Shift</th>
                <th className="py-2.5 px-3">Base Salary</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredUsers.map((u) => (
                <tr key={u.id} className="hover:bg-fuchsia-50/30 transition-colors">
                  <td className="py-3 px-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-fuchsia-600 to-pink-500 text-white shadow-xs flex items-center justify-center font-black text-xs shrink-0">
                        {u.fullName.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="font-bold text-slate-900 flex items-center gap-1.5">
                          <span>{u.fullName}</span>
                          {u.isSuperAdmin && (
                            <span className="px-1.5 py-0.2 rounded-md bg-fuchsia-100 text-fuchsia-800 text-[9px] font-black uppercase">
                              Admin
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono">
                          @{u.username} {u.phone && `• ${u.phone}`}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-3">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-fuchsia-50 text-fuchsia-700 border border-fuchsia-200">
                      {ADMIN_ROLES.find((r) => r.role === u.role)?.name || u.role}
                    </span>
                  </td>
                  <td className="py-3 px-3">
                    <div className="text-slate-800 font-medium">{u.department || 'Store General'}</div>
                    <div className="text-[10px] text-slate-400">{u.shift || 'General Shift'}</div>
                  </td>
                  <td className="py-3 px-3 font-mono font-bold text-slate-900">
                    ₹{(u.baseSalary || 14000).toLocaleString()}
                    <span className="text-[10px] text-slate-400 font-normal"> /mo</span>
                  </td>
                  <td className="py-3 px-3">
                    <button
                      type="button"
                      onClick={() => !u.isSuperAdmin && handleToggleStatus(u)}
                      disabled={u.isSuperAdmin}
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${
                        u.status === 'active'
                          ? 'bg-emerald-100 text-emerald-800'
                          : u.status === 'pending_approval'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {u.status === 'active' ? 'Active' : u.status === 'pending_approval' ? 'Pending' : 'Inactive'}
                    </button>
                  </td>
                  <td className="py-3 px-3 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(u)}
                        className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                        title="Edit profile"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      {!u.isSuperAdmin && (
                        <button
                          type="button"
                          onClick={() => handleDelete(u)}
                          className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer"
                          title="Delete staff"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* CREATE / EDIT STAFF MODAL */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 border border-slate-200 shadow-xl my-8">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-slate-900">
                {editingUser ? 'Edit Staff Profile' : 'Add New Staff Member (புதிய பணியாளர்)'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs border border-rose-200">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmitForm} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Full Name (முழு பெயர்):</label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                    placeholder="e.g. Karthik Raja"
                    className="w-full py-2 px-3 rounded-xl bg-slate-50 border border-slate-200 font-bold"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">User ID / Username:</label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                    placeholder="e.g. karthik_pos or mobile"
                    className="w-full py-2 px-3 rounded-xl bg-slate-50 border border-slate-200 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Password:</label>
                  <input
                    type="text"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    placeholder="Minimum 4 characters"
                    className="w-full py-2 px-3 rounded-xl bg-slate-50 border border-slate-200 font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Phone Number:</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="10-digit mobile"
                    className="w-full py-2 px-3 rounded-xl bg-slate-50 border border-slate-200 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Designation / Role:</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as AdminUserRole)}
                    className="w-full py-2 px-3 rounded-xl bg-slate-50 border border-slate-200 font-bold"
                  >
                    {ADMIN_ROLES.map((r) => (
                      <option key={r.role} value={r.role}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Monthly Base Salary (₹):</label>
                  <input
                    type="number"
                    value={baseSalary}
                    onChange={(e) => setBaseSalary(Number(e.target.value))}
                    className="w-full py-2 px-3 rounded-xl bg-slate-50 border border-slate-200 font-mono font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Department:</label>
                  <input
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder="Billing, Floor, Inventory..."
                    className="w-full py-2 px-3 rounded-xl bg-slate-50 border border-slate-200"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Shift Timing:</label>
                  <input
                    type="text"
                    value={shift}
                    onChange={(e) => setShift(e.target.value)}
                    placeholder="e.g. 8 AM - 4 PM"
                    className="w-full py-2 px-3 rounded-xl bg-slate-50 border border-slate-200"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="py-2 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="py-2 px-5 rounded-xl bg-gradient-to-r from-fuchsia-600 to-pink-600 hover:from-fuchsia-700 hover:to-pink-700 text-white font-bold cursor-pointer shadow-md shadow-fuchsia-500/25 active:scale-95 transition-all"
                >
                  {editingUser ? 'Save Profile Changes' : 'Create Staff Profile'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
