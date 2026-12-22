import React, { useState, useEffect } from 'react';
import {
  Store,
  Clock,
  Sparkles,
  CheckCircle2,
  ShieldCheck,
  TrendingUp,
  Truck,
  Send,
  Lock,
  User,
  Key,
  LogOut,
  ArrowRight,
  AlertCircle,
  Phone,
  Eye,
  EyeOff,
  MessageCircle
} from 'lucide-react';
import { AdminUser, CustomerAccount, RedeemedBill } from '../../types';
import {
  getCurrentAdminUser,
  setCurrentAdminUser,
  clearCurrentAdminUser,
  STORE_ADMIN_CONTACT
} from '../../utils/adminUsers';
import { authenticateStaffCloud } from '../../utils/staffSyncEngine';
import {
  getRedeemedBills,
  getCustomerAccounts
} from '../../utils/prizeEngine';
import { AdminPanel } from '../AdminPanel';
import { AdminEcommerceManager } from '../AdminEcommerceManager';

interface ShoppingSellTabProps {
  customerPhone?: string;
  customerName?: string;
}

export type SellPortalOption = 'seller' | 'admin';

export const ShoppingSellTab: React.FC<ShoppingSellTabProps> = ({
  customerPhone = '',
  customerName = ''
}) => {
  // 2 Primary Portal Options: Seller Hub (Seller accounts) | Admin Console (Full Admin Panel)
  const [activePortalOption, setActivePortalOption] = useState<SellPortalOption>('seller');

  // ---------- 1. SELLER (COMING SOON) STATE ----------
  const [businessName, setBusinessName] = useState('');
  const [contactName, setContactName] = useState(customerName);
  const [sellerPhone, setSellerPhone] = useState(customerPhone);
  const [category, setCategory] = useState('groceries');
  const [city, setCity] = useState('');
  const [description, setDescription] = useState('');
  const [isSellerFormSubmitted, setIsSellerFormSubmitted] = useState(false);

  // ---------- 2. ADMIN STATE ----------
  const [adminUser, setAdminUserState] = useState<AdminUser | null>(() => {
    const existing = getCurrentAdminUser();
    return existing && (existing.isSuperAdmin || existing.role === 'super_admin') ? existing : null;
  });
  const [adminUsername, setAdminUsername] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [showAdminPassword, setShowAdminPassword] = useState(false);
  const [adminLoginError, setAdminLoginError] = useState<string | null>(null);
  const [adminActiveView, setAdminActiveView] = useState<'console' | 'ecommerce'>('console');
  const [redeemedBills, setRedeemedBills] = useState<RedeemedBill[]>(() => getRedeemedBills());
  const [allCustomers, setAllCustomers] = useState<CustomerAccount[]>(() => getCustomerAccounts());
  const [successToast, setSuccessToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setSuccessToast(msg);
    setTimeout(() => setSuccessToast(null), 3500);
  };

  // Sync state if session changes
  useEffect(() => {
    const cur = getCurrentAdminUser();
    if (cur && (cur.isSuperAdmin || cur.role === 'super_admin')) {
      setAdminUserState(cur);
    }
  }, []);

  // ---------- SELLER FORM SUBMIT ----------
  const handleSellerFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!businessName || !sellerPhone) return;
    setIsSellerFormSubmitted(true);
  };

  // ---------- ADMIN AUTH HANDLERS ----------
  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminLoginError(null);

    const u = adminUsername.trim() || 'admin';
    const p = adminPassword.trim();

    if (!p) {
      setAdminLoginError('Please enter Admin Password.');
      return;
    }

    const res = await authenticateStaffCloud(u, p);
    if (res.success && res.user) {
      if (res.user.isSuperAdmin || res.user.role === 'super_admin') {
        setCurrentAdminUser(res.user);
        setAdminUserState(res.user);
        setAdminPassword('');
        showToast(`Welcome, ${res.user.fullName}!`);
      } else {
        setAdminLoginError('This account does not have Super Admin privileges. Please use Staff Login.');
      }
    } else {
      setAdminLoginError(res.error || 'Invalid Admin credentials. Contact Super Admin.');
    }
  };

  const handleAdminLogout = () => {
    clearCurrentAdminUser();
    setAdminUserState(null);
    showToast('Admin logged out safely.');
  };

  return (
    <div className="w-full flex flex-col gap-5 text-left max-w-5xl mx-auto">
      {/* Toast Notification */}
      {successToast && (
        <div className="fixed top-4 right-4 z-50 p-3.5 rounded-2xl bg-slate-900 text-white text-xs font-bold shadow-2xl flex items-center gap-2 border border-slate-700 animate-slideDown">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{successToast}</span>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TOP NAVIGATION: 2 SQUARE SHAPED & COMPACT BUTTONS                         */}
      {/* 1. Seller (coming soon)  |  2. Admin (Full Panel)                         */}
      {/* ========================================================================= */}
      <section className="bg-white rounded-3xl border border-slate-200 shadow-xs p-4 sm:p-5">
        <div className="text-center mb-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-slate-100 text-slate-700 border border-slate-200">
            <Store className="w-3.5 h-3.5 text-[#E6007E]" />
            <span>Select Management & Sales Portal</span>
          </span>
          <p className="text-xs text-slate-500 font-semibold mt-1">
            விற்பனையாளர் மற்றும் நிர்வாகி போர்ட்டல் (Seller & Admin Portals)
          </p>
        </div>

        {/* 2 Square Shaped, Small / Compact Options Grid */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 max-w-xs sm:max-w-sm mx-auto">
          {/* OPTION 1: SELLER (COMING SOON) */}
          <button
            type="button"
            id="portal-opt-seller"
            onClick={() => setActivePortalOption('seller')}
            className={`aspect-square p-3 sm:p-4 rounded-2xl flex flex-col items-center justify-center text-center transition-all cursor-pointer relative border ${
              activePortalOption === 'seller'
                ? 'bg-gradient-to-b from-amber-500 to-amber-600 border-amber-600 text-white shadow-lg shadow-amber-200 scale-102 ring-2 ring-amber-400 ring-offset-2'
                : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700 hover:border-slate-300'
            }`}
          >
            <div
              className={`w-11 h-11 rounded-xl flex items-center justify-center text-2xl mb-1.5 transition-transform ${
                activePortalOption === 'seller'
                  ? 'bg-white/20 text-white scale-110'
                  : 'bg-amber-100 text-amber-700'
              }`}
            >
              🏬
            </div>
            <span className="text-xs sm:text-sm font-black leading-tight">Seller Hub</span>
            <span
              className={`text-[9px] sm:text-[10px] font-bold mt-1 px-1.5 py-0.5 rounded-full ${
                activePortalOption === 'seller'
                  ? 'bg-amber-400/40 text-white border border-white/20'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              Coming Soon
            </span>
          </button>

          {/* OPTION 2: ADMIN */}
          <button
            type="button"
            id="portal-opt-admin"
            onClick={() => setActivePortalOption('admin')}
            className={`aspect-square p-3 sm:p-4 rounded-2xl flex flex-col items-center justify-center text-center transition-all cursor-pointer relative border ${
              activePortalOption === 'admin'
                ? 'bg-gradient-to-b from-slate-900 to-slate-800 border-slate-900 text-white shadow-lg shadow-slate-300 scale-102 ring-2 ring-slate-800 ring-offset-2'
                : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700 hover:border-slate-300'
            }`}
          >
            <div
              className={`w-11 h-11 rounded-xl flex items-center justify-center text-2xl mb-1.5 transition-transform ${
                activePortalOption === 'admin'
                  ? 'bg-white/20 text-white scale-110'
                  : 'bg-fuchsia-100 text-fuchsia-700'
              }`}
            >
              🛡️
            </div>
            <span className="text-xs sm:text-sm font-black leading-tight">Admin Console</span>
            <span
              className={`text-[9px] sm:text-[10px] font-bold mt-1 px-1.5 py-0.5 rounded-full ${
                activePortalOption === 'admin'
                  ? 'bg-white/20 text-white border border-white/20'
                  : 'bg-fuchsia-100 text-fuchsia-800'
              }`}
            >
              {adminUser ? 'Active 🟢' : 'Full Panel'}
            </span>
          </button>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 1. SELLER (COMING SOON) CONTENT                                           */}
      {/* ========================================================================= */}
      {activePortalOption === 'seller' && (
        <div className="flex flex-col gap-6 animate-fadeIn">
          {/* Hero Coming Soon Notice Card */}
          <div className="relative rounded-3xl bg-gradient-to-br from-slate-900 via-purple-950 to-slate-900 text-white p-6 sm:p-10 shadow-xl overflow-hidden border border-purple-500/30">
            <div className="absolute -right-12 -bottom-12 w-64 h-64 rounded-full bg-[#E6007E]/20 blur-3xl pointer-events-none" />
            <div className="absolute -left-12 -top-12 w-64 h-64 rounded-full bg-amber-500/20 blur-3xl pointer-events-none" />

            <div className="relative z-10 flex flex-col gap-4">
              <div className="inline-flex items-center gap-2 self-start px-3 py-1 rounded-full bg-amber-400 text-slate-950 text-xs font-black uppercase tracking-wider shadow-sm">
                <Clock className="w-3.5 h-3.5" />
                <span>Coming Soon • விரைவில் வருகிறது!</span>
              </div>

              <h2 className="text-xl sm:text-3xl font-black leading-tight tracking-tight">
                உங்கள் Product-ஐ SS Super Market-ல் sales பண்ணணுமா?{' '}
                <span className="text-amber-400 block sm:inline">Wait பண்ணுங்க!</span>
              </h2>

              <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
                SS Super Market-ன் புதிய <strong className="text-white">Seller & Merchant Hub</strong> விரைவில் நேரலையாக உள்ளது. உள்ளூர் விவசாயிகள், வீட்டு தயாரிப்பாளர்கள், மளிகை மற்றும் சொந்த பிராண்ட் வைத்திருப்பவர்கள் உங்கள் பொருட்களை எங்கள் 50,000+ வாடிக்கையாளர்களுக்கு நேரடியாக விற்பனை செய்யலாம்!
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <a
                  href={`https://wa.me/917299399199?text=${encodeURIComponent(
                    'வணக்கம்! எனது தயாரிப்புகளை SS Super Market-ல் விற்பனை செய்ய பதிவு செய்ய விரும்புகிறேன்.'
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-black transition-all shadow-md active:scale-95 cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Contact Merchant Team on WhatsApp</span>
                </a>

                <span className="text-xs text-slate-400 font-mono">
                  Helpline: +91 72993 99199
                </span>
              </div>
            </div>
          </div>

          {/* Seller Benefits Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex flex-col gap-2">
              <div className="w-10 h-10 rounded-xl bg-pink-50 text-[#E6007E] flex items-center justify-center font-black text-xl">
                🎁
              </div>
              <h4 className="text-xs sm:text-sm font-black text-slate-900">
                0% Commission (3 Months)
              </h4>
              <p className="text-xs text-slate-500 leading-relaxed">
                முதல் 90 நாட்களுக்கு எந்தவித கமிஷனும் இல்லாமல் உங்கள் மொத்த லாபத்தையும் பெற்றுக்கொள்ளலாம்.
              </p>
            </div>

            <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex flex-col gap-2">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-black text-xl">
                <Truck className="w-5 h-5" />
              </div>
              <h4 className="text-xs sm:text-sm font-black text-slate-900">
                Express 2-Hr Delivery
              </h4>
              <p className="text-xs text-slate-500 leading-relaxed">
                பொருட்களை பேக்கிங் செய்து வாடிக்கையாளர்களின் வீடு தேடி டெலிவரி செய்யும் பொறுப்பு எங்கள் குழுவுடையது.
              </p>
            </div>

            <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex flex-col gap-2">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-black text-xl">
                <TrendingUp className="w-5 h-5" />
              </div>
              <h4 className="text-xs sm:text-sm font-black text-slate-900">
                24-Hr Daily Settlements
              </h4>
              <p className="text-xs text-slate-500 leading-relaxed">
                விற்பனையான பொருட்களுக்கான பணம் நேரடியாக உங்கள் வங்கிக் கணக்கிற்கு 24 மணிநேரத்தில் வரவு வைக்கப்படும்.
              </p>
            </div>

            <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex flex-col gap-2">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-black text-xl">
                <Store className="w-5 h-5" />
              </div>
              <h4 className="text-xs sm:text-sm font-black text-slate-900">
                50,000+ Local Reach
              </h4>
              <p className="text-xs text-slate-500 leading-relaxed">
                எங்கள் ஆப் மற்றும் சூப்பர் மார்க்கெட் மூலம் உங்கள் தயாரிப்புகளை பல்லாயிரக்கணக்கான குடும்பங்கள் வாங்குவார்கள்.
              </p>
            </div>
          </div>

          {/* Pre-Registration Form */}
          <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs p-5 sm:p-8">
            <div className="mb-6 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="text-2xl">📝</span>
                <h3 className="text-base sm:text-lg font-black text-slate-900">
                  Pre-Register Your Interest • விற்பனையாளர் முன்பதிவு
                </h3>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                உங்கள் வணிக விவரங்களை கீழே பதிவு செய்யுங்கள். போர்ட்டல் துவங்கப்பட்டவுடன் முன்னுரிமை அடிப்படையில் உங்களுக்கு அழைப்பு வரும்.
              </p>
            </div>

            {isSellerFormSubmitted ? (
              <div className="p-8 rounded-2xl bg-emerald-50 border border-emerald-200 text-center flex flex-col items-center gap-3">
                <div className="w-14 h-14 rounded-full bg-emerald-500 text-white flex items-center justify-center text-2xl shadow-sm">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h4 className="text-base font-black text-emerald-900">
                  முன்பதிவு வெற்றிகரமாக பெறப்பட்டது!
                </h4>
                <p className="text-xs text-emerald-700 max-w-md">
                  வணிகப் பெயர்: <strong className="font-bold">{businessName}</strong>. எங்கள் விற்பனையாளர் ஆதரவு குழு விரைவிலேயே <strong>{sellerPhone}</strong> எண்ணில் உங்களை தொடர்புகொள்ளும்.
                </p>
                <button
                  type="button"
                  onClick={() => setIsSellerFormSubmitted(false)}
                  className="mt-2 text-xs font-bold text-emerald-800 underline cursor-pointer"
                >
                  Submit another business details (மற்றொரு விண்ணப்பம்)
                </button>
              </div>
            ) : (
              <form onSubmit={handleSellerFormSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-black text-slate-700 mb-1">
                      Brand / Business Name (வணிகம் அல்லது தயாரிப்பு பெயர்) *
                    </label>
                    <input
                      type="text"
                      required
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      placeholder="எ.கா: ஸ்ரீ கிருஷ்ணா ஆர்கானிக்ஸ் / பாட்டி மசாலா"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#E6007E] focus:outline-hidden text-xs text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-black text-slate-700 mb-1">
                      Contact Person Name (தொடர்பு கொள்ள வேண்டியவர்) *
                    </label>
                    <input
                      type="text"
                      required
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder="உங்கள் பெயர்"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#E6007E] focus:outline-hidden text-xs text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-black text-slate-700 mb-1">
                      Phone / WhatsApp Number (வாட்ஸ்அப் எண்) *
                    </label>
                    <input
                      type="tel"
                      required
                      value={sellerPhone}
                      onChange={(e) => setSellerPhone(e.target.value)}
                      placeholder="9876543210"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#E6007E] focus:outline-hidden text-xs font-mono text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-black text-slate-700 mb-1">
                      Product Category (பொருட்கள் வகை)
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#E6007E] focus:outline-hidden text-xs text-slate-900 bg-white"
                    >
                      <option value="groceries">மளிகை & தானியங்கள் (Groceries & Staples)</option>
                      <option value="snacks_sweets">கார வகைகள் & இனிப்புகள் (Snacks & Sweets)</option>
                      <option value="organic_farm">பண்ணை காய்கறிகள் & ஆர்கானிக் (Farm & Organics)</option>
                      <option value="pooja_divine">பூஜை பொருட்கள் (Pooja Items)</option>
                      <option value="masala_spices">மசாலா & ஊறுகாய் (Spices & Pickles)</option>
                      <option value="household">வீட்டு உபயோக பொருட்கள் (Household Products)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-black text-slate-700 mb-1">
                      City / Location (நகரம் / ஊர்)
                    </label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="எ.கா: சென்னை, கோயம்புத்தூர், மதுரை"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#E6007E] focus:outline-hidden text-xs text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-black text-slate-700 mb-1">
                      Brief description of your products (தயாரிப்புகள் பற்றிய சுருக்கம்)
                    </label>
                    <input
                      type="text"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="எ.கா: சொந்த ஆலை செக்கு நல்லெண்ணெய், அப்பளம் தயாரிப்பு"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#E6007E] focus:outline-hidden text-xs text-slate-900"
                    />
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-end">
                  <button
                    type="submit"
                    className="px-6 py-3 rounded-2xl bg-gradient-to-r from-[#E6007E] to-rose-600 hover:from-[#c8006e] hover:to-rose-700 text-white text-xs font-black shadow-md transition-all flex items-center gap-2 cursor-pointer active:scale-95"
                  >
                    <Send className="w-4 h-4" />
                    <span>Submit Interest (முன்பதிவு செய்ய)</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. ADMIN (LOGIN & FULL ADMIN PANEL)                                       */}
      {/* ========================================================================= */}
      {activePortalOption === 'admin' && (
        <div className="flex flex-col gap-5 animate-fadeIn">
          {!adminUser ? (
            /* ADMIN LOGIN CARD */
            <div className="bg-white rounded-3xl border border-slate-200 shadow-xl max-w-md w-full mx-auto overflow-hidden">
              <div className="h-2 bg-gradient-to-r from-slate-900 via-fuchsia-600 to-rose-600" />
              <div className="p-6 sm:p-8 space-y-5">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center text-xl shadow-md">
                    🛡️
                  </div>
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-fuchsia-700 bg-fuchsia-50 px-2.5 py-0.5 rounded-full border border-fuchsia-200">
                      Super Admin Access
                    </span>
                    <h3 className="text-lg font-black text-slate-900 mt-1">
                      Admin Login (நிர்வாகி உள்நுழைவு)
                    </h3>
                  </div>
                </div>

                <p className="text-xs text-slate-500">
                  Enter your Administrator credentials to unlock the complete store control panel.
                </p>

                {adminLoginError && (
                  <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <span>{adminLoginError}</span>
                  </div>
                )}

                <form onSubmit={handleAdminLogin} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Admin Username
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                      <input
                        type="text"
                        required
                        value={adminUsername}
                        onChange={(e) => setAdminUsername(e.target.value)}
                        placeholder="e.g. admin"
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-900 focus:outline-hidden focus:border-slate-900"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Password (கடவுச்சொல்)
                    </label>
                    <div className="relative">
                      <Key className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                      <input
                        type={showAdminPassword ? 'text' : 'password'}
                        required
                        value={adminPassword}
                        onChange={(e) => setAdminPassword(e.target.value)}
                        placeholder="Enter admin password"
                        className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-900 focus:outline-hidden focus:border-slate-900"
                      />
                      <button
                        type="button"
                        onClick={() => setShowAdminPassword(!showAdminPassword)}
                        className="absolute right-3 top-3 text-slate-400 hover:text-slate-700 cursor-pointer"
                      >
                        {showAdminPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-black text-xs shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
                  >
                    <Lock className="w-4 h-4" />
                    <span>Unlock Full Admin Panel</span>
                  </button>
                </form>
              </div>
            </div>
          ) : (
            /* FULL ADMIN PANEL VIEW */
            <div className="flex flex-col gap-4">
              {/* Admin Header Strip */}
              <div className="bg-slate-900 text-white rounded-3xl p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-lg">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-red-500 text-white flex items-center justify-center font-black text-lg">
                    🛡️
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm sm:text-base font-black">
                        {adminUser.fullName || 'Master Administrator'}
                      </h3>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-red-600 text-white">
                        Super Admin
                      </span>
                    </div>
                    <p className="text-xs text-slate-400">
                      Full Store System & Database Access • SS Super Market
                    </p>
                  </div>
                </div>

                {/* Sub-view switcher & Logout */}
                <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                  <div className="p-1 bg-slate-800 rounded-xl flex items-center gap-1 border border-slate-700 text-xs">
                    <button
                      type="button"
                      onClick={() => setAdminActiveView('console')}
                      className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                        adminActiveView === 'console'
                          ? 'bg-fuchsia-600 text-white shadow-xs'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      Admin Console
                    </button>
                    <button
                      type="button"
                      onClick={() => setAdminActiveView('ecommerce')}
                      className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                        adminActiveView === 'ecommerce'
                          ? 'bg-fuchsia-600 text-white shadow-xs'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      Products & Orders
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleAdminLogout}
                    className="p-2 rounded-xl bg-slate-800 hover:bg-rose-900/60 text-slate-300 hover:text-rose-200 border border-slate-700 transition-colors cursor-pointer"
                    title="Logout Admin"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* RENDER EMBEDDED ADMIN MODULE */}
              {adminActiveView === 'console' ? (
                <div className="bg-white rounded-3xl border border-slate-200 p-2 sm:p-4 shadow-xs">
                  <AdminPanel
                    currentAdminUser={adminUser}
                    onBackToScratch={() => setActivePortalOption('seller')}
                    onRefreshData={() => {
                      setRedeemedBills(getRedeemedBills());
                      setAllCustomers(getCustomerAccounts());
                    }}
                    onLogout={handleAdminLogout}
                  />
                </div>
              ) : (
                <div className="bg-white rounded-3xl border border-slate-200 p-2 sm:p-4 shadow-xs">
                  <AdminEcommerceManager />
                </div>
              )}
            </div>
          )}
        </div>
      )}

    </div>
  );
};
