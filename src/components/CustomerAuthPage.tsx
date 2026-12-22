import React, { useState, useEffect, useRef } from 'react';
import { SSLogo } from './SSLogo';
import { CustomerAccount } from '../types';
import { PWAInstallButton } from './PWAInstallButton';
import {
  loginCustomerWithPhoneOnly,
  getCustomerAccounts,
  isAdminMasterPhone
} from '../utils/prizeEngine';
import {
  Phone,
  User,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Lock,
  Eye,
  EyeOff
} from 'lucide-react';

interface CustomerAuthPageProps {
  onLoginSuccess: (
    account: CustomerAccount,
    destination?: 'scratch' | 'bill-to-points',
    prefillBill?: string,
    prefillAmt?: string
  ) => void;
  onOpenAdmin: () => void;
}

const LAST_PHONE_KEY = 'ss_last_customer_phone';

export const CustomerAuthPage: React.FC<CustomerAuthPageProps> = ({
  onLoginSuccess,
  onOpenAdmin
}) => {
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const hasAutoSubmittedRef = useRef<string | null>(null);
  const passwordInputRef = useRef<HTMLInputElement | null>(null);

  const [lastSavedPhone] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const saved = localStorage.getItem(LAST_PHONE_KEY);
      return saved && saved.replace(/[^0-9]/g, '').length === 10 ? saved : null;
    } catch {
      return null;
    }
  });

  const cleanPhone = phone.replace(/[^0-9]/g, '').slice(0, 10);
  const isPasswordProtectedPhone = isAdminMasterPhone(cleanPhone);

  const performDirectAuth = (
    targetPhone: string,
    customerName?: string,
    enteredPassword?: string
  ) => {
    if (isSubmitting) return;
    const digits = targetPhone.replace(/[^0-9]/g, '').slice(0, 10);
    if (digits.length !== 10) {
      setError('சரியான 10 இலக்க மொபைல் நம்பரை உள்ளிடவும் (Please enter a valid 10-digit mobile number).');
      return;
    }

    if (authMode === 'signup' && customerName !== undefined && !customerName.trim()) {
      setError('உங்கள் பெயரை உள்ளிடவும் (Please enter your Name to Sign Up).');
      return;
    }

    if (isAdminMasterPhone(digits) && !(enteredPassword || '').trim()) {
      setError('இந்த நம்பருக்கு பாஸ்வேர்டு அவசியம் (Please enter the password for this number).');
      passwordInputRef.current?.focus();
      return;
    }

    setError(null);
    setIsSubmitting(true);

    const res = loginCustomerWithPhoneOnly(
      digits,
      customerName?.trim() || undefined,
      isAdminMasterPhone(digits) ? enteredPassword : undefined
    );
    if (res.success && res.account) {
      try {
        localStorage.setItem(LAST_PHONE_KEY, digits);
      } catch {
        // ignore
      }
      setSuccessMessage(
        isAdminMasterPhone(digits)
          ? 'வரவேற்கிறோம் Nawaz (Admin)! 50,000 SS Coins & Full Admin Access இயக்கப்பட்டது...'
          : res.isNew
          ? 'வரவேற்கிறோம்! +50 Welcome SS Coins சேர்க்கப்பட்டது — முகப்புப் பக்கத்திற்குச் செல்கிறது...'
          : `வரவேற்கிறோம் ${res.account.name || ''}! முகப்புப் பக்கத்திற்குச் செல்கிறது...`
      );
      setTimeout(() => {
        onLoginSuccess(res.account!);
      }, 180);
    } else {
      setIsSubmitting(false);
      hasAutoSubmittedRef.current = null;
      setError(res.error || 'உள்நுழைய முடியவில்லை. மீண்டும் முயற்சிக்கவும்.');
      if (isAdminMasterPhone(digits)) {
        passwordInputRef.current?.focus();
      }
    }
  };

  // In Login mode, go straight to Home Page without password as soon as 10 digits are entered
  // Exception: 7299399199 strictly requires password entry before login
  useEffect(() => {
    if (authMode !== 'login') {
      hasAutoSubmittedRef.current = null;
      return;
    }
    if (cleanPhone.length < 10) {
      hasAutoSubmittedRef.current = null;
      if (password) setPassword('');
      return;
    }
    if (isAdminMasterPhone(cleanPhone)) {
      hasAutoSubmittedRef.current = null;
      const focusTimer = setTimeout(() => {
        passwordInputRef.current?.focus();
      }, 60);
      return () => clearTimeout(focusTimer);
    }
    if (cleanPhone.length === 10 && !isSubmitting && hasAutoSubmittedRef.current !== cleanPhone) {
      const timer = setTimeout(() => {
        hasAutoSubmittedRef.current = cleanPhone;
        performDirectAuth(cleanPhone);
      }, 250);
      return () => clearTimeout(timer);
    }
  }, [cleanPhone, isSubmitting, authMode]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    hasAutoSubmittedRef.current = cleanPhone;
    performDirectAuth(
      cleanPhone,
      authMode === 'signup' ? name : undefined,
      isPasswordProtectedPhone ? password : undefined
    );
  };

  const existingMember =
    cleanPhone.length === 10
      ? getCustomerAccounts().find((a) => a.whatsappNumber === cleanPhone) || null
      : null;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between p-4 sm:p-6 text-slate-900 antialiased selection:bg-pink-100 selection:text-[#E6007E]">
      {/* Clean Single-Row Top Header */}
      <header className="w-full max-w-5xl mx-auto bg-white px-4 py-3 rounded-2xl border border-slate-200/90 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <SSLogo size="sm" showText={false} className="shrink-0" />
          <span className="text-base sm:text-lg font-black tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            sssmart.in
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <PWAInstallButton />

          <button
            type="button"
            id="btn-open-admin-portal"
            onClick={onOpenAdmin}
            className="min-w-[40px] min-h-[40px] w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 border border-slate-200 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            title="Admin Login Portal"
            aria-label="Admin Login Portal"
          >
            <Lock className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Login / Sign Up Card */}
      <main className="w-full max-w-md mx-auto my-auto py-8 flex flex-col items-center animate-fadeIn">
        <div className="text-center mb-6 space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight text-balance">
            Login / Sign Up
          </h1>
          <p className="text-sm text-slate-500 font-medium">
            SS Super Market · sssmart.in
          </p>
        </div>

        <div className="w-full bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 text-left space-y-5">
          {/* Segmented Mode Control: Login | Sign Up */}
          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl" role="tablist" aria-label="Authentication mode">
            <button
              type="button"
              role="tab"
              aria-selected={authMode === 'login'}
              onClick={() => {
                setAuthMode('login');
                setError(null);
              }}
              className={`min-h-[42px] py-2 px-4 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                authMode === 'login'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Login
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={authMode === 'signup'}
              onClick={() => {
                setAuthMode('signup');
                setError(null);
              }}
              className={`min-h-[42px] py-2 px-4 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                authMode === 'signup'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sign Up
            </button>
          </div>

          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2 animate-fadeIn">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
              <span>{error}</span>
            </div>
          )}

          {successMessage && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2 animate-fadeIn">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>{successMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {authMode === 'signup' && (
              <div>
                <label
                  htmlFor="signup-name-input"
                  className="text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5"
                >
                  <User className="w-3.5 h-3.5 text-[#E6007E]" />
                  <span>Full Name (பெயர்)</span>
                </label>
                <input
                  id="signup-name-input"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setError(null);
                  }}
                  placeholder="Enter your name"
                  disabled={isSubmitting}
                  className="w-full min-h-[50px] px-4 py-3 bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#E6007E] focus:outline-none rounded-2xl text-sm font-semibold text-slate-900 transition-all placeholder:text-slate-400"
                  required
                />
              </div>
            )}

            <div>
              <label
                htmlFor="login-mobile-input"
                className="text-xs font-bold text-slate-700 mb-1.5 flex items-center justify-between"
              >
                <span className="flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-[#E6007E]" />
                  <span>Mobile Number (மொபைல் எண்)</span>
                </span>
                <span className="text-xs font-mono font-semibold text-slate-500 tabular-nums">
                  {cleanPhone.length}/10
                </span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-600 font-bold text-sm">
                  +91
                </div>
                <input
                  id="login-mobile-input"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value.replace(/[^0-9]/g, '').slice(0, 10));
                    setError(null);
                  }}
                  placeholder="10-digit mobile number"
                  maxLength={10}
                  disabled={isSubmitting}
                  className="w-full min-h-[52px] pl-14 pr-11 py-3 bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#E6007E] focus:outline-none rounded-2xl text-base font-mono font-bold text-slate-900 tracking-wider transition-all placeholder:font-sans placeholder:text-sm placeholder:font-normal placeholder:text-slate-400 tabular-nums"
                  autoFocus={authMode === 'login'}
                  required
                />
                {cleanPhone.length === 10 && (
                  <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-emerald-600">
                    {isSubmitting ? (
                      <Loader2 className="w-5 h-5 animate-spin text-[#E6007E]" />
                    ) : (
                      <CheckCircle2 className="w-5 h-5" />
                    )}
                  </div>
                )}
              </div>
            </div>

            {isPasswordProtectedPhone && (
              <div className="animate-fadeIn">
                <label
                  htmlFor="login-admin-password-input"
                  className="text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5"
                >
                  <Lock className="w-3.5 h-3.5 text-[#E6007E]" />
                  <span>Password Required (பாஸ்வேர்டு)</span>
                </label>
                <div className="relative">
                  <input
                    ref={passwordInputRef}
                    id="login-admin-password-input"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setError(null);
                    }}
                    placeholder="Enter password"
                    disabled={isSubmitting}
                    className="w-full min-h-[52px] pl-4 pr-12 py-3 bg-slate-50 border border-pink-300 focus:bg-white focus:border-[#E6007E] focus:outline-none rounded-2xl text-base font-semibold text-slate-900 transition-all placeholder:text-slate-400"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-500 hover:text-slate-800 cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            {cleanPhone.length === 10 && (
              <div className="text-xs text-slate-600 font-medium px-1">
                {existingMember ? (
                  <span>
                    Member found: <strong className="text-slate-900">{existingMember.name}</strong> ·{' '}
                    <span className="tabular-nums">{existingMember.points} SS Coins</span>
                  </span>
                ) : (
                  <span>New member account · +50 Welcome SS Coins included</span>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={
                isSubmitting ||
                cleanPhone.length !== 10 ||
                (isPasswordProtectedPhone && !password.trim())
              }
              className="w-full min-h-[52px] py-3 px-6 rounded-2xl bg-[#E6007E] hover:bg-[#c8006e] text-white font-bold text-sm shadow-sm transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98]"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Opening Home Page...</span>
                </>
              ) : (
                <>
                  <span>{authMode === 'signup' ? 'Sign Up & Continue' : 'Login'}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            {lastSavedPhone && cleanPhone.length === 0 && !isSubmitting && (
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                <span className="text-slate-500 font-medium">Last number:</span>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setPhone(lastSavedPhone);
                    setError(null);
                    if (isAdminMasterPhone(lastSavedPhone)) {
                      setPassword('');
                      setTimeout(() => passwordInputRef.current?.focus(), 60);
                    } else {
                      hasAutoSubmittedRef.current = lastSavedPhone;
                      performDirectAuth(lastSavedPhone);
                    }
                  }}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-mono font-bold transition-colors cursor-pointer tabular-nums"
                >
                  +91 {lastSavedPhone} →
                </button>
              </div>
            )}
          </form>

          <p className="pt-2 border-t border-slate-100 text-xs text-slate-500 text-center">
            {isPasswordProtectedPhone
              ? 'Password required for this account'
              : 'No password required · Direct mobile access'}
          </p>
        </div>
      </main>

      {/* Clean Minimal Footer */}
      <footer className="w-full max-w-5xl mx-auto pt-4 border-t border-slate-200/70 flex flex-wrap items-center justify-between text-xs text-slate-500 gap-2">
        <span>SS Super Market · sssmart.in</span>
        <span>WhatsApp Support: 72993 99199</span>
      </footer>
    </div>
  );
};
