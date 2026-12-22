import React, { useState, useEffect } from 'react';
import {
  Lock,
  Eye,
  EyeOff,
  ShieldAlert,
  KeyRound,
  X,
  User,
  Phone,
  UserPlus,
  ArrowLeft,
  CheckCircle2,
  Clock,
  PhoneCall,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  FileText
} from 'lucide-react';
import { SSLogo } from './SSLogo';
import { AdminUser } from '../types';
import {
  authenticateAdminUser,
  registerStaffUser,
  STORE_ADMIN_CONTACT
} from '../utils/adminUsers';
import {
  registerStaffCloud,
  authenticateStaffCloud,
  openStaffWhatsAppShare,
  copyStaffCredentialsToClipboard
} from '../utils/staffSyncEngine';
import { Copy, Check } from 'lucide-react';

interface AdminAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (user?: AdminUser) => void;
  initialMode?: 'login' | 'register' | 'forgot_password';
}

export const AdminAuthModal: React.FC<AdminAuthModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  initialMode = 'login'
}) => {
  const [mode, setMode] = useState<'login' | 'register' | 'forgot_password'>(initialMode);

  // Login form state
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPendingApprovalNotice, setIsPendingApprovalNotice] = useState(false);
  const [shake, setShake] = useState(false);

  // Registration form state (Name, Phone number, Password)
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [regError, setRegError] = useState<string | null>(null);
  const [regSuccess, setRegSuccess] = useState<AdminUser | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [copiedCredentials, setCopiedCredentials] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode || 'login');
      setUserId('');
      setPassword('');
      setError(null);
      setIsPendingApprovalNotice(false);
      setShowPassword(false);
      setShake(false);

      // Reset register state
      setRegName('');
      setRegPhone('');
      setRegPassword('');
      setShowRegPassword(false);
      setRegError(null);
      setRegSuccess(null);
      setIsSubmitting(false);
      setCopiedCredentials(false);
    }
  }, [isOpen, initialMode]);

  if (!isOpen) return null;

  const triggerShake = () => {
    setShake(true);
    setTimeout(() => setShake(false), 500);
  };

  // Handle Login Submit (Cross-Device verification)
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsPendingApprovalNotice(false);

    const cleanInput = userId.trim() || 'admin';
    if (!password.trim()) {
      setError('கடவுச்சொல்லை உள்ளிடவும் (Please enter password).');
      triggerShake();
      return;
    }

    setIsSubmitting(true);
    try {
      // First try cloud authentication across all devices
      const authResult = await authenticateStaffCloud(cleanInput, password.trim());

      if (authResult.success && authResult.user) {
        setError(null);
        onSuccess(authResult.user);
        return;
      }

      // Check local storage fallback if cloud didn't find the user
      const localResult = authenticateAdminUser(cleanInput, password.trim());
      if (localResult.success && localResult.user) {
        setError(null);
        // Sync user to server store in background so future logins work across devices
        fetch('/api/staff/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(localResult.user)
        }).catch(() => {});
        onSuccess(localResult.user);
        return;
      }

      if (authResult.isPendingApproval || localResult.isPendingApproval) {
        setIsPendingApprovalNotice(true);
      }
      setError(
        authResult.error ||
        localResult.error ||
        'தவறான பயனர் ஐடி அல்லது கடவுச்சொல் (Invalid credentials).'
      );
      triggerShake();
    } catch (err: any) {
      // Fallback to local authentication
      const localResult = authenticateAdminUser(cleanInput, password.trim());
      if (localResult.success && localResult.user) {
        setError(null);
        onSuccess(localResult.user);
      } else {
        if (localResult.isPendingApproval) {
          setIsPendingApprovalNotice(true);
        }
        setError(localResult.error || err?.message || 'தவறான பயனர் ஐடி அல்லது கடவுச்சொல் (Invalid credentials).');
        triggerShake();
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Registration Submit (Cloud Firestore sync for instant real-time admin queue)
  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError(null);

    const cleanName = regName.trim();
    const cleanPhone = regPhone.replace(/[^0-9]/g, '').trim();
    const cleanPass = regPassword.trim();

    if (!cleanName) {
      setRegError('பணியாளர் பெயரை உள்ளிடவும் (Please enter your Full Name).');
      triggerShake();
      return;
    }

    if (!cleanPhone || cleanPhone.length < 10) {
      setRegError('சரியான 10 இலக்க மொபைல் எண்ணை உள்ளிடவும் (Enter valid 10-digit Phone Number).');
      triggerShake();
      return;
    }

    if (!cleanPass || cleanPass.length < 4) {
      setRegError('கடவுச்சொல் குறைந்தது 4 எழுத்துக்கள் இருக்க வேண்டும் (Password min 4 chars).');
      triggerShake();
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await registerStaffCloud({
        fullName: cleanName,
        phone: cleanPhone,
        password: cleanPass
      });

      if (res.success && res.user) {
        setRegSuccess(res.user);
        setRegError(null);
      } else {
        setRegError(res.error || 'பதிவு செய்வதில் பிழை ஏற்பட்டது. தயவுசெய்து மீண்டும் முயற்சிக்கவும்.');
        triggerShake();
      }
    } catch (err: any) {
      setRegError(err?.message || 'பதிவு செய்வதில் பிழை ஏற்பட்டது.');
      triggerShake();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/65 backdrop-blur-xs animate-fadeIn overflow-y-auto">
      <div
        className={`bg-white w-full max-w-md rounded-3xl sm:rounded-[2rem] shadow-2xl border border-slate-200 overflow-hidden relative my-auto transition-transform ${
          shake ? 'animate-bounce' : ''
        }`}
      >
        {/* Top Gradient Banner */}
        <div className="h-2 bg-gradient-to-r from-indigo-600 via-fuchsia-600 to-emerald-500" />

        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors cursor-pointer z-10"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="p-5 sm:p-7">
          {/* Top Mode Navigation Tabs */}
          <div className="flex items-center justify-center p-1 bg-slate-100 rounded-2xl mb-5 text-xs font-black">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`flex-1 py-2 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                mode === 'login'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Login (உள்நுழைவு)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMode('register');
                setRegError(null);
              }}
              className={`flex-1 py-2 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                mode === 'register'
                  ? 'bg-white text-emerald-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>New Staff Register (பதிவு)</span>
            </button>
          </div>

          {/* ========================================================================= */}
          {/* 1. LOGIN MODE                                                             */}
          {/* ========================================================================= */}
          {mode === 'login' && (
            <div className="animate-fadeIn">
              <div className="text-center mb-5">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 mb-3 shadow-xs">
                  <KeyRound className="w-7 h-7 text-indigo-600" />
                </div>
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                  Staff &amp; Admin Portal
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  பணியாளர் அல்லது நிர்வாகி உள்நுழைவு (Tasks, POS &amp; Management)
                </p>
              </div>

              {/* Pending Approval Notice Banner */}
              {isPendingApprovalNotice && (
                <div className="mb-4 p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
                  <div className="flex items-center gap-2 font-black mb-1 text-amber-800">
                    <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>நிர்வாகி அனுமதி தேவை (Pending Approval)</span>
                  </div>
                  <p className="text-[11px] leading-relaxed text-amber-700">
                    உங்கள் பதிவு சமர்ப்பிக்கப்பட்டது. நிர்வாகி ஒப்புதல் அளித்த பிறகு இந்த கடவுச்சொல் மூலம் உள்நுழையலாம்.
                  </p>
                  <button
                    type="button"
                    onClick={() => setMode('forgot_password')}
                    className="mt-2 text-[11px] font-black text-indigo-700 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <PhoneCall className="w-3 h-3" />
                    <span>நிர்வாகியை அழைக்கவும் (Call Store Admin)</span>
                  </button>
                </div>
              )}

              <form onSubmit={handleLoginSubmit} className="space-y-4 text-left">
                {/* User ID or Phone Number (Optional for Admin) */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    User ID / Phone (Admin-க்கு காலி விடலாம்)
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={userId}
                      onChange={(e) => {
                        setUserId(e.target.value);
                        if (error) setError(null);
                      }}
                      placeholder="Leave blank for Admin or enter Staff Phone"
                      className="w-full pl-10 pr-4 py-2.5 sm:py-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs sm:text-sm font-bold text-slate-900 transition-all focus:bg-white focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 focus:outline-hidden"
                    />
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  </div>
                </div>

                {/* Password Field */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-slate-700">
                      Password (கடவுச்சொல்)
                    </label>
                    <button
                      type="button"
                      onClick={() => setMode('forgot_password')}
                      className="text-[11px] font-bold text-rose-600 hover:text-rose-700 hover:underline cursor-pointer"
                    >
                      Forgot Password? (மறந்துவிட்டதா?)
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (error) setError(null);
                      }}
                      autoFocus
                      placeholder="Enter Admin / Staff Password"
                      className={`w-full pl-4 pr-11 py-2.5 sm:py-3 rounded-2xl bg-slate-50 border text-xs sm:text-sm font-medium transition-all focus:bg-white focus:outline-hidden ${
                        error
                          ? 'border-rose-400 focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10'
                          : 'border-slate-200 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer transition-colors"
                      title={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  {error && !isPendingApprovalNotice && (
                    <div className="flex items-center gap-1.5 mt-2 text-rose-600 text-xs font-semibold">
                      <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}
                </div>

                <div className="pt-2 flex flex-col sm:flex-row gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full sm:w-1/3 py-2.5 sm:py-3 px-3 rounded-xl text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer text-center"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="w-full sm:w-2/3 py-2.5 sm:py-3 px-4 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-indigo-600 to-fuchsia-600 hover:from-indigo-700 hover:to-fuchsia-700 shadow-md shadow-indigo-200 transition-all cursor-pointer flex items-center justify-center gap-2 active:scale-98"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>Login (உள்நுழைக)</span>
                  </button>
                </div>
              </form>

              {/* Forgot Password Quick Action Link */}
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
                <button
                  type="button"
                  onClick={() => setMode('forgot_password')}
                  className="text-slate-500 hover:text-rose-600 font-bold flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <PhoneCall className="w-3 h-3 text-rose-500" />
                  <span>Forgot Password? Call to Admin</span>
                </button>

                <button
                  type="button"
                  onClick={() => setMode('register')}
                  className="text-emerald-700 hover:text-emerald-800 font-bold flex items-center gap-1 cursor-pointer hover:underline"
                >
                  <UserPlus className="w-3 h-3" />
                  <span>New Staff Register</span>
                </button>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* 2. REGISTER NEW STAFF MODE                                                */}
          {/* ========================================================================= */}
          {mode === 'register' && (
            <div className="animate-fadeIn">
              {regSuccess ? (
                /* Registration Success & Pending Notice */
                <div className="text-center py-2 space-y-4">
                  <div className="w-16 h-16 mx-auto rounded-3xl bg-emerald-100 text-emerald-700 flex items-center justify-center shadow-md">
                    <CheckCircle2 className="w-9 h-9" />
                  </div>

                  <div className="space-y-1">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-amber-100 text-amber-900 border border-amber-300">
                      Approval Pending • அனுமதி தேவை
                    </span>
                    <h3 className="text-lg font-black text-slate-900">
                      பதிவு வெற்றிகரமாக சமர்ப்பிக்கப்பட்டது!
                    </h3>
                    <p className="text-xs text-slate-600 max-w-xs mx-auto leading-relaxed">
                      வணக்கம் <strong className="text-slate-900">{regSuccess.fullName}</strong>, உங்கள் பணியாளர் பதிவு நிர்வாகி ஒப்புதலுக்காக அனுப்பப்பட்டுள்ளது.
                    </p>
                  </div>

                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 text-left space-y-2.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">பணியாளர் பெயர் (Name):</span>
                      <span className="font-bold text-slate-800">{regSuccess.fullName}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">User ID / Mobile:</span>
                      <span className="font-mono font-bold text-slate-900">+91 {regSuccess.phone}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Password (கடவுச்சொல்):</span>
                      <span className="font-mono font-black text-indigo-700 bg-white px-2 py-0.5 rounded-md border border-slate-200">
                        {regSuccess.password}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">நிலை (Status):</span>
                      <span className="font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                        Pending Admin Approval ⏳
                      </span>
                    </div>
                  </div>

                  {/* 1. WHATSAPP SHARE CREDENTIALS BUTTON */}
                  <button
                    type="button"
                    onClick={() => openStaffWhatsAppShare(regSuccess)}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-600 via-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 text-white text-xs font-black shadow-md cursor-pointer transition-all flex items-center justify-center gap-2 active:scale-95"
                  >
                    <MessageCircle className="w-4 h-4 text-emerald-100" />
                    <span>WhatsApp-ல் விவரங்களை பகிரவும் (Share on WhatsApp)</span>
                  </button>

                  {/* 2. COPY CREDENTIALS BUTTON */}
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await copyStaffCredentialsToClipboard(regSuccess);
                      if (ok) {
                        setCopiedCredentials(true);
                        setTimeout(() => setCopiedCredentials(false), 2500);
                      }
                    }}
                    className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {copiedCredentials ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-slate-600" />
                    )}
                    <span>
                      {copiedCredentials ? 'விவரங்கள் நகலெடுக்கப்பட்டது! (Copied)' : 'விவரங்களை நகலெடு (Copy Details)'}
                    </span>
                  </button>

                  <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-100 text-[11px] text-indigo-900 leading-relaxed text-left space-y-1">
                    <p>
                      🌐 <strong>எல்லா சாதனங்களிலும் உள்நுழையலாம் (Works on Any Device):</strong> அட்மின் ஒப்புதல் அளித்ததும், இந்த மொபைல் எண் மற்றும் கடவுச்சொல் கொண்டு எந்த மொபைல் அல்லது கம்ப்யூட்டரிலும் லாகின் செய்யலாம்!
                    </p>
                    <p className="text-[10px] text-indigo-700">
                      ⚡ <strong>Real-time Admin Approval:</strong> அட்மின் பேனலில் உங்கள் விண்ணப்பம் உடனுக்குடன் காட்டப்படும்.
                    </p>
                  </div>

                  <div className="pt-2 flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setMode('login');
                        setUserId(regSuccess.phone || '');
                        setPassword('');
                      }}
                      className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white text-xs font-black shadow-md cursor-pointer transition-all"
                    >
                      Login பக்கத்திற்கு செல் (Go to Login)
                    </button>

                    <button
                      type="button"
                      onClick={() => setMode('forgot_password')}
                      className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <PhoneCall className="w-3.5 h-3.5 text-indigo-600" />
                      <span>நிர்வாகியை அழைக்க (Call Admin for Fast Approval)</span>
                    </button>
                  </div>
                </div>
              ) : (
                /* Registration Form with New Regulations */
                <div>
                  <div className="text-center mb-4">
                    <div className="w-12 h-12 mx-auto rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 mb-2 shadow-xs">
                      <UserPlus className="w-6 h-6 text-emerald-600" />
                    </div>
                    <h2 className="text-lg sm:text-xl font-black text-slate-900">
                      Add New Staff / User
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      புதிய பணியாளர் பதிவு மற்றும் விதிமுறைகள்
                    </p>
                  </div>

                  {/* New Regulations Box */}
                  <div className="mb-4 p-3 rounded-2xl bg-emerald-50/80 border border-emerald-200 text-[11px] text-emerald-950 space-y-1.5">
                    <div className="flex items-center gap-1.5 font-black text-emerald-900">
                      <FileText className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                      <span>New Regulations (பணியாளர் விதிமுறைகள்):</span>
                    </div>
                    <ul className="list-disc pl-4 space-y-1 text-emerald-800 font-medium">
                      <li>Name, Phone Number மற்றும் Password பூர்த்தி செய்து பதிவு செய்யவும்.</li>
                      <li>பதிவு செய்ததும் அட்மின் பேனலில் Approval கோரிக்கை செல்லும்.</li>
                      <li>அட்மின் Approve செய்த பிறகு அதே Password மூலம் Login செய்யலாம்.</li>
                      <li>Products Uploading: 1 பொருளுக்கு ₹2, ஒரு நாளில் 50 பொருட்கள் முடித்தால் ₹50 தினசரி சம்பளம்!</li>
                    </ul>
                  </div>

                  {regError && (
                    <div className="mb-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-1.5">
                      <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
                      <span>{regError}</span>
                    </div>
                  )}

                  <form onSubmit={handleRegisterSubmit} className="space-y-3 text-left">
                    {/* 1. Name */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        1. Staff Full Name (பணியாளர் பெயர்) *
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          required
                          value={regName}
                          onChange={(e) => {
                            setRegName(e.target.value);
                            if (regError) setRegError(null);
                          }}
                          placeholder="எ.கா: செந்தில் குமார் (Senthil Kumar)"
                          className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-hidden"
                        />
                        <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      </div>
                    </div>

                    {/* 2. Phone Number */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        2. Phone Number (தொலைபேசி எண்) *
                      </label>
                      <div className="relative">
                        <input
                          type="tel"
                          required
                          maxLength={10}
                          value={regPhone}
                          onChange={(e) => {
                            setRegPhone(e.target.value.replace(/[^0-9]/g, ''));
                            if (regError) setRegError(null);
                          }}
                          placeholder="10-digit Mobile Number (9842xxxxxx)"
                          className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs font-mono font-bold text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-hidden"
                        />
                        <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      </div>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        This phone number will be used for your Staff Login.
                      </p>
                    </div>

                    {/* 3. Password */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        3. Password (கடவுச்சொல்) *
                      </label>
                      <div className="relative">
                        <input
                          type={showRegPassword ? 'text' : 'password'}
                          required
                          value={regPassword}
                          onChange={(e) => {
                            setRegPassword(e.target.value);
                            if (regError) setRegError(null);
                          }}
                          placeholder="Choose password (min 4 characters)"
                          className="w-full pl-4 pr-10 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-hidden"
                        />
                        <button
                          type="button"
                          onClick={() => setShowRegPassword(!showRegPassword)}
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                        >
                          {showRegPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div className="pt-2 flex flex-col sm:flex-row gap-2">
                      <button
                        type="button"
                        onClick={() => setMode('login')}
                        className="w-full sm:w-1/3 py-2.5 px-3 rounded-xl text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer text-center"
                      >
                        Back
                      </button>

                      <button
                        type="submit"
                        className="w-full sm:w-2/3 py-2.5 px-4 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 shadow-md shadow-emerald-200 transition-all cursor-pointer flex items-center justify-center gap-2 active:scale-98"
                      >
                        <UserPlus className="w-4 h-4" />
                        <span>Register Staff (பதிவு செய்க)</span>
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          )}

          {/* ========================================================================= */}
          {/* 3. FORGOT PASSWORD -> CALL TO ADMIN                                      */}
          {/* ========================================================================= */}
          {mode === 'forgot_password' && (
            <div className="animate-fadeIn space-y-4 text-center">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600 shadow-xs">
                <PhoneCall className="w-7 h-7 text-rose-600" />
              </div>

              <div>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-rose-100 text-rose-800 border border-rose-200">
                  Password Assistance • உதவி
                </span>
                <h2 className="text-lg sm:text-xl font-black text-slate-900 mt-1">
                  Call to Admin
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  கடவுச்சொல் மீட்டமைக்க நிர்வாகியை அழைக்கவும்
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-left space-y-3">
                <p className="text-xs text-slate-600 leading-relaxed">
                  பணியாளர் கணக்கு மற்றும் கடை பாதுகாப்பிற்காக, நீங்கள் கடவுச்சொல்லை மறந்துவிட்டால் அல்லது புதிய கடவுச்சொல் பெற நிர்வாகியை நேரடியாக தொடர்பு கொள்ளவும்.
                </p>

                {/* Admin Contact Box */}
                <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs space-y-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-sm">
                      👑
                    </div>
                    <div>
                      <h4 className="text-xs font-black text-slate-900">
                        {STORE_ADMIN_CONTACT.name}
                      </h4>
                      <p className="text-[11px] text-slate-400">
                        {STORE_ADMIN_CONTACT.storeName}
                      </p>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
                    {/* Call Direct */}
                    <a
                      href={`tel:${STORE_ADMIN_CONTACT.phone}`}
                      className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow-xs transition-all flex items-center justify-center gap-2"
                    >
                      <PhoneCall className="w-4 h-4" />
                      <span>Call Admin: {STORE_ADMIN_CONTACT.formattedPhone}</span>
                    </a>

                    {/* WhatsApp */}
                    <a
                      href={`https://wa.me/${STORE_ADMIN_CONTACT.whatsappNumber}?text=${encodeURIComponent(
                        'வணக்கம் அட்மின்! எனது SS Super Market பணியாளர் கடவுச்சொல் மறந்துவிட்டது. தயவுசெய்து மீட்டமைக்க உதவவும்.'
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-2.5 px-4 rounded-xl bg-[#25D366] hover:bg-[#20bd5a] text-white font-black text-xs shadow-xs transition-all flex items-center justify-center gap-2"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>WhatsApp Admin (செய்தி அனுப்ப)</span>
                    </a>
                  </div>
                </div>
              </div>

              <div className="pt-1 flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="font-bold text-indigo-600 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Login (உள்நுழைவு)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setMode('register')}
                  className="font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  New Registration
                </button>
              </div>
            </div>
          )}

          {/* Footer Branding */}
          <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-center gap-2 text-[11px] text-slate-400 font-medium">
            <SSLogo size="sm" className="w-4 h-4 opacity-70" />
            <span>SS Super Market • Secure Staff &amp; Admin System</span>
          </div>
        </div>
      </div>
    </div>
  );
};
