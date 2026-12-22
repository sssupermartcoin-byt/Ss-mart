import React, { useState, useEffect, useCallback } from 'react';
import { CustomerAccount, AdminUser, AdminUserRole } from '../../types';
import {
  getAdminUsers,
  saveAdminUsers,
  ADMIN_ROLES,
  setCurrentAdminUser
} from '../../utils/adminUsers';
import {
  registerStaffCloud,
  initStaffRealtimeSync
} from '../../utils/staffSyncEngine';
import {
  UserCheck,
  Sparkles,
  Phone,
  Clock,
  CheckCircle2,
  Lock,
  ArrowRight,
  RefreshCw,
  PhoneCall,
  Sliders,
  DollarSign,
  PackagePlus,
  X,
  CreditCard,
  ShieldCheck,
  ChevronRight,
  Briefcase
} from 'lucide-react';

interface BecomeStaffSectionProps {
  customer: CustomerAccount | null;
  onOpenStaffWorkspace?: (staffUser: AdminUser) => void;
  onOpenLogin?: () => void;
}

export const BecomeStaffSection: React.FC<BecomeStaffSectionProps> = ({
  customer,
  onOpenStaffWorkspace,
  onOpenLogin
}) => {
  const [matchingStaff, setMatchingStaff] = useState<AdminUser | null>(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Form states
  const [formName, setFormName] = useState(customer?.name || '');
  const [formPhone, setFormPhone] = useState(customer?.whatsappNumber || '');
  const [formRole, setFormRole] = useState<AdminUserRole>('billing_staff');
  const [formPassword, setFormPassword] = useState(customer?.password || '1234');
  const [formNotes, setFormNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Find if customer phone has a corresponding staff record
  const checkStaffRecord = useCallback(() => {
    if (!customer?.whatsappNumber) {
      setMatchingStaff(null);
      return;
    }
    const cleanPhoneDigits = customer.whatsappNumber.replace(/[^0-9]/g, '').slice(-10);
    const users = getAdminUsers();

    const found = users.find((u) => {
      const p = (u.phone || '').replace(/[^0-9]/g, '').slice(-10);
      const un = (u.username || '').replace(/[^0-9]/g, '').slice(-10);
      const unRaw = (u.username || '').toLowerCase().trim();
      return (
        (cleanPhoneDigits.length >= 7 && (p === cleanPhoneDigits || un === cleanPhoneDigits)) ||
        unRaw === customer.whatsappNumber.toLowerCase().trim()
      );
    });

    if (found) {
      setMatchingStaff(found);
    }

    // Async server fallback check to ensure real-time cross-device updates
    if (typeof window !== 'undefined') {
      fetch('/api/staff/all')
        .then((r) => (r.ok ? r.json() : []))
        .then((serverList: any[]) => {
          if (Array.isArray(serverList)) {
            const serverFound = serverList.find((u) => {
              const p = (u.phone || '').replace(/[^0-9]/g, '').slice(-10);
              const un = (u.username || '').replace(/[^0-9]/g, '').slice(-10);
              const unRaw = (u.username || '').toLowerCase().trim();
              return (
                (cleanPhoneDigits.length >= 7 && (p === cleanPhoneDigits || un === cleanPhoneDigits)) ||
                unRaw === customer.whatsappNumber.toLowerCase().trim()
              );
            });
            if (serverFound) {
              const currentLocal = getAdminUsers();
              const idx = currentLocal.findIndex((x) => x.id === serverFound.id);
              // CRITICAL: Once approved active, it must remain active until admin explicitly sets inactive!
              const wasActive = (found && found.status === 'active') || (idx >= 0 && currentLocal[idx].status === 'active');
              if (wasActive && serverFound.status !== 'inactive') {
                serverFound.status = 'active';
              }
              setMatchingStaff(serverFound);
              if (idx >= 0) {
                currentLocal[idx] = { ...currentLocal[idx], ...serverFound };
                saveAdminUsers(currentLocal);
              } else {
                currentLocal.push(serverFound);
                saveAdminUsers(currentLocal);
              }
            } else if (found) {
              setMatchingStaff(found);
            } else {
              setMatchingStaff(null);
            }
          }
        })
        .catch(() => {});
    }
  }, [customer?.whatsappNumber]);

  // Sync on mount and listen to real-time events
  useEffect(() => {
    checkStaffRecord();

    const handleSync = () => {
      checkStaffRecord();
    };

    window.addEventListener('ss_staff_registered', handleSync);
    window.addEventListener('ss_staff_approved', handleSync);
    window.addEventListener('ss_staff_rejected', handleSync);
    window.addEventListener('ss_staff_users_synced', handleSync);

    // Live sync listener
    const unsubscribe = initStaffRealtimeSync(() => {
      checkStaffRecord();
    });

    return () => {
      window.removeEventListener('ss_staff_registered', handleSync);
      window.removeEventListener('ss_staff_approved', handleSync);
      window.removeEventListener('ss_staff_rejected', handleSync);
      window.removeEventListener('ss_staff_users_synced', handleSync);
      unsubscribe();
    };
  }, [checkStaffRecord]);

  // Reset form when customer changes
  useEffect(() => {
    if (customer) {
      setFormName(customer.name || '');
      setFormPhone(customer.whatsappNumber || '');
      setFormPassword(customer.password || '1234');
    }
  }, [customer]);

  const handleManualCheckStatus = async () => {
    setIsCheckingStatus(true);
    try {
      const res = await fetch('/api/staff/all');
      if (res.ok) {
        const list = await res.json();
        if (Array.isArray(list) && customer?.whatsappNumber) {
          const clean = customer.whatsappNumber.replace(/[^0-9]/g, '').slice(-10);
          const found = list.find((u: any) => {
            const p = (u.phone || '').replace(/[^0-9]/g, '').slice(-10);
            const un = (u.username || '').replace(/[^0-9]/g, '').slice(-10);
            return clean.length >= 7 && (p === clean || un === clean);
          });
          if (found) {
            setMatchingStaff(found);
            if (found.status === 'active') {
              showToast('🎉 உங்கள் விண்ணப்பம் அங்கீகரிக்கப்பட்டது (Approved by Admin)!');
            } else {
              showToast('⏳ விண்ணப்பம் அட்மினின் அனுமதிக்காக காத்திருக்கிறது (Pending).');
            }
          } else {
            showToast('விண்ணப்பம் இன்னும் சமர்ப்பிக்கப்படவில்லை.');
          }
        }
      }
    } catch {
      showToast('சர்வர் தொடர்பு கொள்ள முடியவில்லை. மீண்டும் முயற்சிக்கவும்.');
    } finally {
      setTimeout(() => setIsCheckingStatus(false), 500);
    }
  };

  const handleOpenSquare = () => {
    if (!customer) {
      if (onOpenLogin) onOpenLogin();
      return;
    }
    setFormError(null);
    setFormName(customer.name || '');
    setFormPhone(customer.whatsappNumber || '');
    setFormPassword(customer.password || '1234');
    setIsDetailsModalOpen(true);
  };

  const handleSubmitApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanName = formName.trim();
    const cleanPhone = formPhone.replace(/[^0-9]/g, '').trim();
    const cleanPass = formPassword.trim();

    if (!cleanName || cleanName.length < 2) {
      setFormError('தயவுசெய்து உங்கள் பெயரை உள்ளிடவும் (Full Name required).');
      return;
    }
    if (!cleanPhone || cleanPhone.length < 10) {
      setFormError('சரியான 10 இலக்க மொபைல் எண்ணை உள்ளிடவும் (10-digit Phone required).');
      return;
    }
    if (!cleanPass || cleanPass.length < 4) {
      setFormError('கடவுச்சொல் குறைந்தது 4 எழுத்துக்கள் இருக்க வேண்டும் (Password min 4 chars).');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await registerStaffCloud({
        fullName: cleanName,
        phone: cleanPhone,
        password: cleanPass,
        preferredRole: formRole,
        notes: formNotes.trim() || `Customer self-applied via Profile ("Become Staff")`
      });

      if (res.user) {
        setMatchingStaff(res.user);
        if (res.user.status === 'active') {
          showToast('🎉 உங்கள் பணியாளர் கணக்கு அங்கீகரிக்கப்பட்டுள்ளது (Approved)!');
        } else {
          showToast('✅ விண்ணப்பம் முதன்மை நிர்வாகிக்கு அனுப்பப்பட்டது! (Request sent to Admin)');
        }
      } else if (res.success && res.user) {
        setMatchingStaff(res.user);
        showToast('✅ விண்ணப்பம் முதன்மை நிர்வாகிக்கு அனுப்பப்பட்டது! (Request sent to Admin)');
      } else {
        setFormError(res.error || 'விண்ணப்பம் சமர்ப்பிப்பதில் பிழை ஏற்பட்டது.');
      }
    } catch (err: any) {
      setFormError(err?.message || 'விண்ணப்பம் சமர்ப்பிப்பதில் பிழை ஏற்பட்டது.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDirectToStaffAccount = () => {
    if (!matchingStaff) return;
    setCurrentAdminUser(matchingStaff);
    setIsDetailsModalOpen(false);
    if (onOpenStaffWorkspace) {
      onOpenStaffWorkspace(matchingStaff);
    }
  };

  const isStaffActive = matchingStaff && matchingStaff.status === 'active';
  const isStaffPending = matchingStaff && matchingStaff.status === 'pending_approval';

  return (
    <>
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 bg-slate-900 text-white text-xs font-bold px-4 py-3 rounded-2xl shadow-2xl border border-slate-700 flex items-center gap-2 animate-bounce">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SMALL SQUARE SHAPED COLUMN / TILE IN CUSTOMER PROFILE                     */}
      {/* "Account la profile la staff apply colum small square Shap la irukanum"   */}
      {/* ========================================================================= */}
      <div className="flex flex-col items-start gap-2">
        <span className="text-[11px] font-black uppercase tracking-wider text-slate-500">
          Staff Account Portal (பணியாளர் ஆப்ஷன்)
        </span>

        <button
          type="button"
          id="btn-become-staff-square"
          onClick={handleOpenSquare}
          className={`relative aspect-square w-32 h-32 sm:w-36 sm:h-36 rounded-3xl p-3 sm:p-4 flex flex-col items-center justify-between text-center transition-all cursor-pointer select-none border-2 shadow-md hover:scale-105 active:scale-95 group ${
            isStaffActive
              ? 'bg-gradient-to-br from-emerald-900 via-teal-900 to-slate-950 text-white border-emerald-400 shadow-emerald-900/20'
              : isStaffPending
              ? 'bg-gradient-to-br from-amber-50 via-orange-50 to-amber-100 text-amber-950 border-amber-400 shadow-amber-900/10'
              : 'bg-gradient-to-br from-fuchsia-950 via-[#4a0435] to-slate-950 text-white border-fuchsia-400/80 shadow-fuchsia-950/25'
          }`}
          title="Click to view all Staff details & apply / open account"
        >
          {/* Top Badge */}
          <div className="w-full flex items-center justify-center">
            {isStaffActive ? (
              <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-400 text-slate-950">
                <span className="w-1.5 h-1.5 rounded-full bg-slate-950 animate-ping" />
                Active 🟢
              </span>
            ) : isStaffPending ? (
              <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-amber-300 text-amber-950">
                <Clock className="w-2.5 h-2.5 animate-spin" />
                Pending ⏳
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-gradient-to-r from-fuchsia-400 to-pink-400 text-slate-950 shadow-xs">
                <Sparkles className="w-2.5 h-2.5" />
                Apply ⚡
              </span>
            )}
          </div>

          {/* Center Emoji / Icon */}
          <div
            className={`w-11 h-11 sm:w-12 sm:h-12 rounded-2xl flex items-center justify-center text-2xl transition-transform group-hover:scale-110 shadow-inner ${
              isStaffActive
                ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/30'
                : isStaffPending
                ? 'bg-amber-200/70 text-amber-800 border border-amber-300'
                : 'bg-fuchsia-500/30 text-fuchsia-200 border border-fuchsia-400/30'
            }`}
          >
            🧑‍💼
          </div>

          {/* Bottom Title & Click Prompt */}
          <div className="w-full leading-tight">
            <span className="text-[11px] sm:text-xs font-black block truncate">
              {isStaffActive ? 'Staff Portal' : isStaffPending ? 'Staff Request' : 'Become Staff'}
            </span>
            <span
              className={`text-[8px] sm:text-[9px] font-bold block opacity-80 ${
                isStaffPending ? 'text-amber-800' : 'text-slate-300'
              }`}
            >
              Click for Details →
            </span>
          </div>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* DETAILS MODAL (ALL DETAILS POPUP WHEN SQUARE IS CLICKED)                   */}
      {/* "details elamaa athaa click panunaa varanum"                              */}
      {/* ========================================================================= */}
      {isDetailsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-xs animate-fadeIn overflow-y-auto">
          <div className="bg-white w-full max-w-lg rounded-3xl sm:rounded-[2rem] shadow-2xl border border-slate-200 overflow-hidden relative my-auto max-h-[92vh] flex flex-col text-left">
            {/* Header Strip */}
            <div
              className={`p-5 sm:p-6 text-white shrink-0 relative ${
                isStaffActive
                  ? 'bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900'
                  : isStaffPending
                  ? 'bg-gradient-to-r from-amber-600 via-orange-600 to-amber-700'
                  : 'bg-gradient-to-r from-fuchsia-900 via-pink-900 to-slate-900'
              }`}
            >
              <button
                type="button"
                onClick={() => setIsDetailsModalOpen(false)}
                className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer transition-colors"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-xs flex items-center justify-center text-2xl shadow-inner shrink-0">
                  🧑‍💼
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-black tracking-wider uppercase px-2.5 py-0.5 rounded-full bg-white text-slate-950">
                      Staff Hub Details
                    </span>
                    {isStaffActive && (
                      <span className="text-[10px] font-bold text-emerald-300">Active 🟢</span>
                    )}
                    {isStaffPending && (
                      <span className="text-[10px] font-bold text-amber-200">Pending Approval ⏳</span>
                    )}
                  </div>
                  <h3 className="text-base sm:text-lg font-black text-white mt-1">
                    {isStaffActive
                      ? 'Staff Account Active (பணியாளர் கணக்கு)'
                      : isStaffPending
                      ? 'Staff Application Sent (விண்ணப்பம் அனுப்பப்பட்டது)'
                      : 'Become Staff (பணியாளராக சேரவும்)'}
                  </h3>
                </div>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-5 sm:p-6 overflow-y-auto space-y-4 text-xs">
              {/* How it works banner */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                <p className="font-bold text-slate-800 flex items-center gap-1.5 text-xs">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span>விதிமுறைகள் மற்றும் வருமான விவரங்கள் (Benefits &amp; Terms):</span>
                </p>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  • <strong>Product Upload:</strong> 1 பொருள் Upload செய்து Admin Approve செய்ததும் <strong>₹2.00</strong> உங்கள் கணக்கில் சேரும்.<br />
                  • <strong>Daily Bonus:</strong> 1 நாளில் 50 Products upload செய்தால் <strong>₹50.00</strong> தனி போனஸ் சம்பளம் கிடைக்கும்.<br />
                  • <strong>Admin Approval:</strong> Become Staff விண்ணப்பித்தவுடன் முதன்மை அட்மினுக்கு கோரிக்கை செல்லும். அட்மின் <strong>Yes</strong> கொடுத்தவுடன் கணக்கு உடனே இயக்கப்படும்!
                </p>
              </div>

              {/* CASE 1: ACTIVE STAFF */}
              {isStaffActive && (
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-950 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700 block">
                        Account Status
                      </span>
                      <h4 className="text-sm font-black text-emerald-900 mt-0.5">
                        அட்மின் ஒப்புதல் வழங்கியுள்ளார் (Approved Staff Member)
                      </h4>
                    </div>
                    <span className="px-2.5 py-1 rounded-xl bg-emerald-600 text-white font-bold text-xs">
                      Active 🟢
                    </span>
                  </div>

                  <div className="bg-white rounded-xl p-3 border border-emerald-200 text-xs space-y-1">
                    <p className="text-slate-600">
                      <strong>Name:</strong> {matchingStaff.fullName}
                    </p>
                    <p className="text-slate-600">
                      <strong>User ID / Phone:</strong> +91 {matchingStaff.phone || matchingStaff.username}
                    </p>
                    <p className="text-slate-600">
                      <strong>Role:</strong> {ADMIN_ROLES.find((r) => r.role === matchingStaff.role)?.name || matchingStaff.role}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleDirectToStaffAccount}
                    className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 hover:from-emerald-700 hover:to-teal-700 text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-emerald-600/25 active:scale-95 transition-all"
                  >
                    <PackagePlus className="w-4 h-4" />
                    <span>Direct to Staff Accounts / Workspace (பணியாளர் கணக்கிற்குச் செல்ல) →</span>
                  </button>
                </div>
              )}

              {/* CASE 2: PENDING APPROVAL */}
              {isStaffPending && (
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 space-y-3">
                  <div className="flex items-start gap-2.5">
                    <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5 animate-spin" />
                    <div>
                      <h4 className="text-sm font-black text-slate-900">
                        அட்மின் அனுமதிக்காக காத்திருக்கிறது (Waiting for Admin Approval)
                      </h4>
                      <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                        உங்கள் விண்ணப்பம் முதன்மை நிர்வாகிக்கு அனுப்பப்பட்டுள்ளது. அட்மின் திரையில் <strong>&quot;Yes (அனுமதி)&quot;</strong> கொடுத்தவுடன் உங்கள் கணக்கு உடனே இயங்கும்!
                      </p>
                    </div>
                  </div>

                  <div className="bg-white rounded-xl p-3 border border-amber-200 text-xs space-y-1">
                    <p className="text-slate-600">
                      <strong>விண்ணப்பித்த பெயர்:</strong> {matchingStaff.fullName}
                    </p>
                    <p className="text-slate-600">
                      <strong>மொபைல் எண்:</strong> +91 {matchingStaff.phone}
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleManualCheckStatus}
                      disabled={isCheckingStatus}
                      className="flex-1 py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-xs active:scale-95 transition-all"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isCheckingStatus ? 'animate-spin' : ''}`} />
                      <span>Check Status (நிலையை சரிபார்க்க)</span>
                    </button>

                    <a
                      href="tel:7299399199"
                      className="py-2.5 px-4 rounded-xl bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center justify-center gap-1.5 border border-slate-200"
                    >
                      <PhoneCall className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Call Admin (72993 99199)</span>
                    </a>
                  </div>
                </div>
              )}

              {/* CASE 3: NOT YET APPLIED (APPLICATION FORM) */}
              {!matchingStaff && (
                <div className="space-y-3">
                  {formError && (
                    <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold">
                      {formError}
                    </div>
                  )}

                  <form onSubmit={handleSubmitApplication} className="space-y-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Full Name (முழு பெயர்) *
                      </label>
                      <input
                        type="text"
                        required
                        value={formName}
                        onChange={(e) => setFormName(e.target.value)}
                        placeholder="Enter full name"
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-fuchsia-600 bg-slate-50"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Mobile Number / User ID (போன் எண்) *
                      </label>
                      <div className="relative">
                        <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                        <input
                          type="tel"
                          required
                          value={formPhone}
                          onChange={(e) => setFormPhone(e.target.value)}
                          placeholder="10-digit WhatsApp phone"
                          className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-fuchsia-600 bg-slate-50"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                        <Sliders className="w-3.5 h-3.5 text-slate-400" />
                        <span>Preferred Role (விருப்பமான பணி)</span>
                      </label>
                      <select
                        value={formRole}
                        onChange={(e) => setFormRole(e.target.value as AdminUserRole)}
                        className="w-full text-xs font-bold py-2 px-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 focus:outline-none focus:border-fuchsia-600"
                      >
                        <option value="billing_staff">
                          Products Uploading &amp; Billing Staff (பொருட்கள் பதிவேற்றம் ₹2/பொருள்)
                        </option>
                        <option value="store_manager">
                          Store Supervisor / Manager (மேற்பார்வையாளர்)
                        </option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                        <Lock className="w-3.5 h-3.5 text-slate-400" />
                        <span>Staff Login Password (கடவுச்சொல்) *</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={formPassword}
                        onChange={(e) => setFormPassword(e.target.value)}
                        placeholder="Enter password"
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-fuchsia-600 bg-slate-50"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Experience / Notes (குறிப்பு - Optional)
                      </label>
                      <textarea
                        rows={2}
                        value={formNotes}
                        onChange={(e) => setFormNotes(e.target.value)}
                        placeholder="e.g. Products upload experience, ready to work..."
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-900 focus:outline-none focus:border-fuchsia-600 bg-slate-50"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-fuchsia-600 via-pink-600 to-rose-600 hover:from-fuchsia-700 hover:to-rose-700 text-white font-black text-xs sm:text-sm shadow-md transition-all cursor-pointer flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50"
                    >
                      {isSubmitting ? (
                        <span>அனுப்புகிறது...</span>
                      ) : (
                        <>
                          <UserCheck className="w-4 h-4" />
                          <span>Send Approval Request to Main Admin (விண்ணப்பிக்கவும்) →</span>
                        </>
                      )}
                    </button>
                  </form>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
