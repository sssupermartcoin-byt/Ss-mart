import React, { useState } from 'react';
import { AdminUser, StaffBankDetails } from '../../types';
import { getAdminUsers, updateAdminUser } from '../../utils/adminUsers';
import { openStaffWhatsAppShare } from '../../utils/staffSyncEngine';
import {
  CreditCard,
  Building2,
  Lock,
  KeyRound,
  Eye,
  EyeOff,
  Copy,
  Check,
  Phone,
  ShieldCheck,
  Edit2,
  X,
  ExternalLink,
  MessageCircle
} from 'lucide-react';

interface StaffAccountsTabProps {
  currentAdmin?: AdminUser | null;
  onRefresh: () => void;
  showToast: (msg: string) => void;
}

export const StaffAccountsTab: React.FC<StaffAccountsTabProps> = ({
  currentAdmin,
  onRefresh,
  showToast
}) => {
  const [users, setUsers] = useState<AdminUser[]>(() =>
    getAdminUsers().filter((u) => u.status === 'active')
  );
  const [visiblePasswords, setVisiblePasswords] = useState<Record<string, boolean>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Edit Bank Details Modal
  const [editingStaff, setEditingStaff] = useState<AdminUser | null>(null);
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [ifscCode, setIfscCode] = useState('');
  const [accountHolder, setAccountHolder] = useState('');
  const [branch, setBranch] = useState('');
  const [upiId, setUpiId] = useState('');
  const [aadhaarNumber, setAadhaarNumber] = useState('');

  const refreshList = () => {
    setUsers(getAdminUsers().filter((u) => u.status === 'active'));
    onRefresh();
  };

  const togglePasswordVisibility = (id: string) => {
    setVisiblePasswords((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCopy = (text: string, keyId: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(keyId);
    setTimeout(() => setCopiedKey(null), 2000);
    showToast('Copied to clipboard!');
  };

  const handleOpenEditBank = (user: AdminUser) => {
    setEditingStaff(user);
    setBankName(user.bankDetails?.bankName || '');
    setAccountNumber(user.bankDetails?.accountNumber || '');
    setIfscCode(user.bankDetails?.ifscCode || '');
    setAccountHolder(user.bankDetails?.accountHolder || user.fullName);
    setBranch(user.bankDetails?.branch || '');
    setUpiId(user.bankDetails?.upiId || '');
    setAadhaarNumber(user.aadhaarNumber || '');
  };

  const handleSaveBank = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStaff) return;

    const bankDetails: StaffBankDetails = {
      bankName: bankName.trim(),
      accountNumber: accountNumber.trim(),
      ifscCode: ifscCode.trim().toUpperCase(),
      accountHolder: accountHolder.trim(),
      branch: branch.trim() || undefined,
      upiId: upiId.trim() || undefined
    };

    const res = updateAdminUser(editingStaff.id, {
      bankDetails,
      aadhaarNumber: aadhaarNumber.trim() || undefined
    });

    if (res.success) {
      showToast(`Bank & Account details updated for ${editingStaff.fullName}!`);
      setEditingStaff(null);
      refreshList();
    } else {
      alert(res.error || 'Failed to update bank details');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header - Magenta Styled */}
      <div className="bg-gradient-to-r from-fuchsia-50 via-pink-50 to-fuchsia-50 p-5 rounded-2xl border border-fuchsia-200/90 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-2xs">
        <div>
          <h2 className="text-base font-black text-fuchsia-950 flex items-center gap-2">
            <Building2 className="w-5 h-5 text-fuchsia-700" />
            <span>Staff Account &amp; Bank Details (பணியாளர் வங்கிக் கணக்குகள்)</span>
          </h2>
          <p className="text-xs text-fuchsia-800/80 mt-1 font-medium">
            Bank account numbers, IFSC codes, UPI IDs, login credentials &amp; ID verification.
          </p>
        </div>
      </div>

      {/* Accounts Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {users.map((u) => {
          const isPassVisible = visiblePasswords[u.id] || false;
          const hasBank = Boolean(u.bankDetails?.accountNumber);

          return (
            <div
              key={u.id}
              className="bg-white rounded-2xl border border-slate-200 hover:border-fuchsia-300 p-5 shadow-xs space-y-4 transition-all"
            >
              {/* Top Row: Name, Avatar & Edit button */}
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-fuchsia-600 to-pink-500 text-white font-black flex items-center justify-center text-sm shadow-xs shrink-0">
                    {u.fullName.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-black text-sm text-slate-900">{u.fullName}</h3>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-fuchsia-50 text-fuchsia-700 border border-fuchsia-200">
                        {u.role}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 font-mono mt-0.5">
                      User ID: <span className="font-bold text-slate-700">@{u.username}</span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleOpenEditBank(u)}
                  className="py-1.5 px-2.5 rounded-xl bg-fuchsia-50 hover:bg-fuchsia-100 text-fuchsia-700 font-bold text-xs flex items-center gap-1 cursor-pointer border border-fuchsia-200/80 transition-colors"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  <span>Edit Details</span>
                </button>
              </div>

              {/* Login Credentials Box */}
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 space-y-2 text-xs">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Login Credentials (உள்நுழைவு விவரம்)
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5 text-slate-400" />
                    <span className="text-slate-600">Password:</span>
                    <span className="font-mono font-bold text-slate-900">
                      {isPassVisible ? u.password : '••••••••'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => togglePasswordVisibility(u.id)}
                      className="p-1 rounded-md hover:bg-slate-200 text-slate-500 cursor-pointer"
                    >
                      {isPassVisible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy(u.password, `p-${u.id}`)}
                      className="p-1 rounded-md hover:bg-slate-200 text-slate-500 cursor-pointer"
                    >
                      {copiedKey === `p-${u.id}` ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-between border-t border-slate-200">
                  <span className="text-[11px] text-slate-500 font-mono">User ID: +91 {u.phone || u.username}</span>
                  <button
                    type="button"
                    onClick={() => openStaffWhatsAppShare(u)}
                    className="py-1 px-2.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-bold border border-emerald-200 flex items-center gap-1.5 cursor-pointer transition-all active:scale-95 shadow-2xs"
                    title="Send Login ID & Password on WhatsApp"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                    <span>WhatsApp-ல் பகிரவும்</span>
                  </button>
                </div>
              </div>

              {/* Bank Account Details */}
              <div className="space-y-2 text-xs">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Bank Details (வங்கி விவரம்)
                </div>

                {hasBank ? (
                  <div className="bg-teal-50/50 p-3 rounded-xl border border-teal-100 space-y-1 text-slate-700">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Bank:</span>
                      <span className="font-bold text-slate-900">{u.bankDetails?.bankName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Account #:</span>
                      <span className="font-mono font-bold text-slate-900">{u.bankDetails?.accountNumber}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">IFSC Code:</span>
                      <span className="font-mono font-bold text-slate-900">{u.bankDetails?.ifscCode}</span>
                    </div>
                    {u.bankDetails?.upiId && (
                      <div className="flex justify-between pt-1 border-t border-teal-100">
                        <span className="text-slate-500">UPI / GPay:</span>
                        <div className="flex items-center gap-1 font-mono font-bold text-emerald-800">
                          <span>{u.bankDetails.upiId}</span>
                          <button
                            type="button"
                            onClick={() => handleCopy(u.bankDetails?.upiId || '', `u-${u.id}`)}
                            className="p-0.5 hover:text-emerald-950 cursor-pointer"
                          >
                            {copiedKey === `u-${u.id}` ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="p-3 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-center text-slate-400">
                    No bank details added yet.{' '}
                    <button
                      type="button"
                      onClick={() => handleOpenEditBank(u)}
                      className="text-teal-700 font-bold underline cursor-pointer"
                    >
                      Add Bank Info
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* EDIT BANK MODAL */}
      {editingStaff && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 border border-slate-200 shadow-xl my-8">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-slate-900">
                Update Bank &amp; Account Details
              </h3>
              <button
                type="button"
                onClick={() => setEditingStaff(null)}
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveBank} className="space-y-3.5 text-xs">
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 font-medium text-slate-700">
                Staff: <span className="font-bold">{editingStaff.fullName}</span> (@{editingStaff.username})
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Bank Name:</label>
                  <input
                    type="text"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    placeholder="e.g. HDFC, SBI, Canara"
                    className="w-full py-2 px-3 rounded-xl bg-slate-50 border border-slate-200 font-medium"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Account Holder Name:</label>
                  <input
                    type="text"
                    value={accountHolder}
                    onChange={(e) => setAccountHolder(e.target.value)}
                    className="w-full py-2 px-3 rounded-xl bg-slate-50 border border-slate-200 font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Account Number:</label>
                  <input
                    type="text"
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    placeholder="e.g. 501004928192"
                    className="w-full py-2 px-3 rounded-xl bg-slate-50 border border-slate-200 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">IFSC Code:</label>
                  <input
                    type="text"
                    value={ifscCode}
                    onChange={(e) => setIfscCode(e.target.value.toUpperCase())}
                    placeholder="e.g. HDFC0001829"
                    className="w-full py-2 px-3 rounded-xl bg-slate-50 border border-slate-200 font-mono font-bold uppercase"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">UPI ID / GPay Number:</label>
                  <input
                    type="text"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="e.g. 9842012345@upi"
                    className="w-full py-2 px-3 rounded-xl bg-slate-50 border border-slate-200 font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Aadhaar / ID Proof #:</label>
                  <input
                    type="text"
                    value={aadhaarNumber}
                    onChange={(e) => setAadhaarNumber(e.target.value)}
                    placeholder="XXXX-XXXX-XXXX"
                    className="w-full py-2 px-3 rounded-xl bg-slate-50 border border-slate-200 font-mono"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingStaff(null)}
                  className="py-2 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="py-2 px-5 rounded-xl bg-gradient-to-r from-fuchsia-600 to-pink-600 hover:from-fuchsia-700 hover:to-pink-700 text-white font-bold cursor-pointer shadow-md shadow-fuchsia-500/25 active:scale-95 transition-all"
                >
                  Save Account Details
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
