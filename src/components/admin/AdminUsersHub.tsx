import React, { useState, useEffect, useMemo } from 'react';
import { CustomerAccount } from '../../types';
import { getCustomerAccounts, deleteCustomerAccount, adminIssuePinResetHelp } from '../../utils/prizeEngine';
import { fetchAllOnlineUsers } from '../../utils/customerBackupService';
import { AdminUserDetailModal } from './AdminUserDetailModal';
import {
  Users,
  Search,
  Phone,
  Lock,
  Eye,
  EyeOff,
  Coins,
  Gift,
  ShoppingBag,
  FileText,
  UserCheck,
  Trash2,
  ExternalLink,
  ShieldAlert,
  Sparkles,
  ArrowRight
} from 'lucide-react';

interface AdminUsersHubProps {
  onOpenWhatsAppModal?: (phone: string, name: string) => void;
  onImpersonateCustomer?: (cust: CustomerAccount) => void;
}

export const AdminUsersHub: React.FC<AdminUsersHubProps> = ({
  onOpenWhatsAppModal,
  onImpersonateCustomer
}) => {
  const [customers, setCustomers] = useState<CustomerAccount[]>(() => getCustomerAccounts());
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'online' | 'contacts' | 'top_points'>('all');
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerAccount | null>(null);
  const [visiblePasswords, setVisiblePasswords] = useState<Record<string, boolean>>({});

  // Live online users
  const [onlinePhoneSet, setOnlinePhoneSet] = useState<Set<string>>(new Set());

  const refreshUsers = () => {
    setCustomers(getCustomerAccounts());
  };

  useEffect(() => {
    refreshUsers();
    // Fetch live online users
    fetchAllOnlineUsers().then((res) => {
      const phones = new Set(res.onlineUsers.map((u) => u.phone.slice(-10)));
      setOnlinePhoneSet(phones);
    });

    const interval = setInterval(() => {
      fetchAllOnlineUsers().then((res) => {
        const phones = new Set(res.onlineUsers.map((u) => u.phone.slice(-10)));
        setOnlinePhoneSet(phones);
      });
    }, 15000);

    return () => clearInterval(interval);
  }, []);

  const togglePasswordVisibility = (phone: string) => {
    setVisiblePasswords((prev) => ({ ...prev, [phone]: !prev[phone] }));
  };

  const handleDeleteUser = (phone: string) => {
    if (window.confirm(`Are you sure you want to delete customer account for +91 ${phone}?`)) {
      deleteCustomerAccount(phone);
      refreshUsers();
      if (selectedCustomer?.whatsappNumber === phone) {
        setSelectedCustomer(null);
      }
    }
  };

  const filteredCustomers = useMemo(() => {
    return customers.filter((c) => {
      const cleanPhone = c.whatsappNumber.slice(-10);
      const isOnline = onlinePhoneSet.has(cleanPhone);
      const hasContacts = Boolean(c.contactsBackedUp || (c.contactsBackupData && c.contactsBackupData.totalContacts > 0));

      if (statusFilter === 'online' && !isOnline) return false;
      if (statusFilter === 'contacts' && !hasContacts) return false;

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();
      return (
        (c.name || '').toLowerCase().includes(q) ||
        c.whatsappNumber.includes(q) ||
        (c.address || '').toLowerCase().includes(q) ||
        (c.password || '').toLowerCase().includes(q)
      );
    }).sort((a, b) => {
      if (statusFilter === 'top_points') {
        return (b.points || 0) - (a.points || 0);
      }
      return new Date(b.lastLoginAt || b.createdAt).getTime() - new Date(a.lastLoginAt || a.createdAt).getTime();
    });
  }, [customers, searchQuery, statusFilter, onlinePhoneSet]);

  const totalContactsBackedUp = useMemo(() => {
    return customers.reduce((sum, c) => sum + (c.contactsBackupData?.totalContacts || 0), 0);
  }, [customers]);

  return (
    <div className="space-y-6">
      {/* Top Banner & Stats */}
      <div className="bg-gradient-to-r from-indigo-900 via-purple-900 to-slate-900 text-white p-5 sm:p-6 rounded-[2rem] border border-indigo-700/50 shadow-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center text-white border border-white/20 shadow-inner">
              <Users className="w-6 h-6 text-indigo-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg sm:text-xl font-black">
                  Users Management Hub (பயனர்கள் கட்டுப்பாட்டு மையம்)
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-indigo-500/30 text-indigo-200 border border-indigo-400/40">
                  {customers.length} Registered
                </span>
              </div>
              <p className="text-xs text-indigo-200/90 mt-0.5">
                Monitor online activity, dispatch notifications, backup contacts PDF &amp; manage loyalty points.
              </p>
            </div>
          </div>

          {/* Quick Stats Pill */}
          <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
            <span className="px-3 py-1.5 rounded-xl bg-white/10 border border-white/15 text-xs font-bold flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              <span>{onlinePhoneSet.size} Online Now</span>
            </span>
            <span className="px-3 py-1.5 rounded-xl bg-white/10 border border-white/15 text-xs font-bold flex items-center gap-1.5">
              <span>📇</span>
              <span>{totalContactsBackedUp} Total Backed Contacts</span>
            </span>
          </div>
        </div>
      </div>

      {/* Search and Filters Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by User Name, Mobile (+91), Password, or Address..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-indigo-400 outline-none transition-all"
          />
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none text-xs">
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`px-3 py-2 rounded-xl font-bold transition-all shrink-0 cursor-pointer ${
              statusFilter === 'all'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All Users ({customers.length})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('online')}
            className={`px-3 py-2 rounded-xl font-bold transition-all shrink-0 cursor-pointer flex items-center gap-1.5 ${
              statusFilter === 'online'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span>Online Now ({onlinePhoneSet.size})</span>
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('contacts')}
            className={`px-3 py-2 rounded-xl font-bold transition-all shrink-0 cursor-pointer ${
              statusFilter === 'contacts'
                ? 'bg-purple-600 text-white shadow-xs'
                : 'bg-purple-50 text-purple-800 hover:bg-purple-100'
            }`}
          >
            📇 Backed Up Contacts
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('top_points')}
            className={`px-3 py-2 rounded-xl font-bold transition-all shrink-0 cursor-pointer ${
              statusFilter === 'top_points'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'bg-amber-50 text-amber-800 hover:bg-amber-100'
            }`}
          >
            🪙 Highest Points
          </button>
        </div>
      </div>

      {/* Users Grid */}
      {filteredCustomers.length === 0 ? (
        <div className="bg-white p-12 rounded-3xl border border-slate-200 text-center space-y-2">
          <Users className="w-10 h-10 text-slate-300 mx-auto" />
          <h4 className="text-base font-black text-slate-700">No Customers Found</h4>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            {searchQuery
              ? `No user accounts match "${searchQuery}". Try a different name or phone number.`
              : 'Registered customer accounts will appear here automatically when users sign in.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredCustomers.map((cust) => {
            const clean = cust.whatsappNumber.slice(-10);
            const isOnline = onlinePhoneSet.has(clean);
            const isPasswordVisible = Boolean(visiblePasswords[cust.whatsappNumber]);
            const contactsCount = cust.contactsBackupData?.totalContacts || 0;

            return (
              <div
                key={cust.whatsappNumber}
                className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 hover:border-indigo-300 shadow-xs hover:shadow-md transition-all p-4 sm:p-5 flex flex-col justify-between space-y-4 group"
              >
                {/* Header Row */}
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-600 to-fuchsia-600 text-white flex items-center justify-center font-black text-lg shrink-0 shadow-sm">
                      {cust.name ? cust.name.charAt(0).toUpperCase() : 'U'}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h4 className="font-black text-sm text-slate-900 truncate">
                          {cust.name || 'Valued Customer'}
                        </h4>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-slate-500 font-mono mt-0.5">
                        <Phone className="w-3 h-3 text-pink-500 shrink-0" />
                        <span>+91 {cust.whatsappNumber}</span>
                      </div>
                    </div>
                  </div>

                  {/* Online Badge */}
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider shrink-0 ${
                      isOnline
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-200 animate-pulse'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${isOnline ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                    <span>{isOnline ? 'Online' : 'Offline'}</span>
                  </span>
                </div>

                {/* Password & Credentials Snippet (Req 6) */}
                <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-xs flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-500 flex items-center gap-1 font-medium">
                    <Lock className="w-3 h-3 text-slate-400" />
                    <span>Pass:</span>
                    <strong className="font-mono text-slate-800">
                      {isPasswordVisible ? cust.password : '••••••'}
                    </strong>
                  </span>
                  <div className="flex items-center gap-1.5">
                    {cust.pinResetStatus === 'pending' && (
                      <button
                        type="button"
                        onClick={() => {
                          adminIssuePinResetHelp(cust.whatsappNumber, 'clear_pin');
                          refreshUsers();
                        }}
                        className="px-2 py-0.5 rounded bg-amber-100 hover:bg-amber-200 text-amber-900 text-[10px] font-bold cursor-pointer"
                        title="Approve customer Transfer PIN reset request"
                      >
                        Approve PIN Reset
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => togglePasswordVisibility(cust.whatsappNumber)}
                      className="p-1 rounded text-slate-400 hover:text-slate-700 cursor-pointer transition-colors"
                      title="Toggle Password Visibility"
                    >
                      {isPasswordVisible ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                    </button>
                  </div>
                </div>

                {/* Badges / Metrics Row */}
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-2 bg-amber-50/70 rounded-xl border border-amber-100">
                    <span className="text-[9px] font-bold text-amber-700 uppercase block">Points</span>
                    <strong className="text-xs font-black text-amber-900 font-mono">
                      {cust.points.toLocaleString()}
                    </strong>
                  </div>

                  <div className="p-2 bg-pink-50/70 rounded-xl border border-pink-100">
                    <span className="text-[9px] font-bold text-pink-700 uppercase block">Scratches</span>
                    <strong className="text-xs font-black text-pink-900 font-mono">
                      {cust.scratchCount || 0}
                    </strong>
                  </div>

                  <div className="p-2 bg-indigo-50/70 rounded-xl border border-indigo-100">
                    <span className="text-[9px] font-bold text-indigo-700 uppercase block">Contacts</span>
                    <strong className="text-xs font-black text-indigo-900 font-mono">
                      {contactsCount > 0 ? `${contactsCount}` : 'None'}
                    </strong>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="pt-2 border-t border-slate-100 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedCustomer(cust)}
                    className="flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-sm shadow-indigo-200 transition-all cursor-pointer active:scale-95"
                  >
                    <span>Manage User (10 Actions)</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteUser(cust.whatsappNumber)}
                    className="p-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 transition-colors cursor-pointer shrink-0"
                    title="Delete Customer Account"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* User Detail Console Modal with all 10 features */}
      {selectedCustomer && (
        <AdminUserDetailModal
          isOpen={true}
          customer={selectedCustomer}
          onClose={() => setSelectedCustomer(null)}
          onCustomerUpdated={(updated) => {
            setSelectedCustomer(updated);
            refreshUsers();
          }}
        />
      )}
    </div>
  );
};
