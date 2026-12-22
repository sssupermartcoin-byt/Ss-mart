import React, { useState } from 'react';
import { Lock, User, Key, ArrowRight, X, AlertCircle } from 'lucide-react';
import { authenticateStaffCloud } from '../../utils/staffSyncEngine';
import { AdminUser } from '../../types';

interface POSAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthenticated: (user: AdminUser) => void;
}

export const POSAuthModal: React.FC<POSAuthModalProps> = ({ isOpen, onClose, onAuthenticated }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setError('Please enter both User ID and Password.');
      return;
    }

    setError(null);
    setLoading(true);

    try {
      const res = await authenticateStaffCloud(username, password);
      setLoading(false);

      if (!res.success || !res.user) {
        setError(res.error || 'Invalid credentials.');
        return;
      }

      // Check if user is active
      if (res.user.status === 'inactive') {
        setError('This staff account is currently deactivated. Contact Store Admin.');
        return;
      }

      // Check permission: super_admin or has pos, bills, or ecommerce
      const canAccessPos =
        res.user.isSuperAdmin ||
        res.user.permissions.includes('pos') ||
        res.user.permissions.includes('bills') ||
        res.user.permissions.includes('ecommerce');

      if (!canAccessPos) {
        setError('Access denied: You do not have POS Billing Counter permission. Contact Store Admin.');
        return;
      }

      onAuthenticated(res.user);
    } catch {
      setLoading(false);
      setError('Unable to verify credentials. Please try again.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white rounded-[2rem] border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden text-left relative animate-scaleUp">
        {/* Top Header Ribbon */}
        <div className="h-2 bg-gradient-to-r from-emerald-600 via-[#E6007E] to-blue-600" />

        <div className="p-6 sm:p-8 space-y-5">
          <div className="flex items-center justify-between">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center shadow-xs">
              <Lock className="w-6 h-6" />
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
              POS Billing Counter • Security Access
            </span>
            <h3 className="text-xl font-black text-slate-900 mt-1.5">
              Cashier & Staff Login (பில்லிங் லாகின்)
            </h3>
            <p className="text-xs text-slate-500 font-medium">
              Enter your Staff User ID and Password to open the counter register.
            </p>
          </div>

          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2 animate-shake">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 block">
                User ID / Username (பயனர் ஐடி)
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  required
                  autoFocus
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter User ID"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-900 focus:outline-hidden focus:border-emerald-600"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 block">
                Password (கடவுச்சொல்)
              </label>
              <div className="relative">
                <Key className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-900 focus:outline-hidden focus:border-emerald-600"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-black text-xs shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
            >
              <span>{loading ? 'Authenticating...' : 'Unlock POS Billing Counter'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
