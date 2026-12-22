import React, { useState, useEffect } from 'react';
import {
  Lock,
  ShieldAlert,
  ShoppingBag,
  Gift,
  X,
  Clock,
  IndianRupee,
  KeyRound,
  Eye,
  EyeOff,
  Loader2,
  Unlock,
  AlertCircle
} from 'lucide-react';
import {
  getDailyScratchMaxAttemptsIST,
  isSundayIST,
  unlockPaidExtraScratchAttempt,
  type DailyScratchStatus
} from '../utils/prizeEngine';

interface DailyLimitModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenShopping?: () => void;
  onOpenHistory?: () => void;
  identifier?: string;
  onUnlockedExtraScratch?: (status: DailyScratchStatus) => void;
  message?: string;
  tamilMessage?: string;
  attemptsToday?: number;
  maxDailyAttempts?: number;
}

export const DailyLimitModal: React.FC<DailyLimitModalProps> = ({
  isOpen,
  onClose,
  onOpenShopping,
  onOpenHistory,
  identifier,
  onUnlockedExtraScratch,
  message,
  tamilMessage,
  attemptsToday,
  maxDailyAttempts
}) => {
  const [showPayPasswordStep, setShowPayPasswordStep] = useState(false);
  const [password, setPassword] = useState('');
  const [showPasswordText, setShowPasswordText] = useState(false);
  const [isVerifyingPassword, setIsVerifyingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setShowPayPasswordStep(false);
      setPassword('');
      setShowPasswordText(false);
      setIsVerifyingPassword(false);
      setPasswordError(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const isSun = isSundayIST();
  const maxLimit = maxDailyAttempts ?? getDailyScratchMaxAttemptsIST();
  const usedCount = attemptsToday ?? maxLimit;
  const slots = Array.from({ length: maxLimit }, (_, idx) => idx + 1);

  const handleVerifyPaidUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) {
      setPasswordError('கடவுச்சொல்லை உள்ளிடவும் (Please enter the password).');
      return;
    }

    setIsVerifyingPassword(true);
    setPasswordError(null);

    try {
      const res = await unlockPaidExtraScratchAttempt({
        identifier,
        password
      });

      if (!res.success || !res.status) {
        setPasswordError(
          res.tamilError || res.error || 'தவறான கடவுச்சொல் (Incorrect password).'
        );
        return;
      }

      setPassword('');
      setShowPayPasswordStep(false);
      onClose();
      if (onUnlockedExtraScratch) {
        onUnlockedExtraScratch(res.status);
      }
    } finally {
      setIsVerifyingPassword(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden border border-cyan-200 animate-scaleUp text-slate-800 my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Ribbon */}
        <div className="bg-gradient-to-r from-slate-800 via-cyan-900 to-slate-900 p-5 text-white relative">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-cyan-400/20 backdrop-blur-md flex items-center justify-center shrink-0 border border-cyan-300/40 shadow-inner">
              <Lock className="w-6 h-6 text-cyan-200" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-cyan-400/20 text-[10px] font-black uppercase tracking-wider text-cyan-200 mb-1">
                <ShieldAlert className="w-3 h-3" />
                <span>❄️ Scratch Card Frozen</span>
              </div>
              <h3 className="text-lg font-black leading-tight">
                Daily Limit Reached ({usedCount}/{maxLimit})
              </h3>
              <p className="text-xs text-cyan-100 font-medium">
                தினசரி ஸ்கிராட்ச் வரம்பு முடிந்தது • பூட்டப்பட்டது
              </p>
            </div>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 space-y-4">
          {/* Visual Attempt Progress Slots */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5">
            <div className="flex items-center justify-between text-xs font-black text-slate-900 mb-2">
              <span>{isSun ? "Sunday Special Chances (4/Day)" : "Today's Scratch Chances (3/Day)"}</span>
              <span className="text-rose-600 font-mono">
                {usedCount} of {maxLimit} Used
              </span>
            </div>

            <div className={`grid gap-2 ${maxLimit <= 1 ? 'grid-cols-1' : maxLimit === 2 ? 'grid-cols-2' : maxLimit === 3 ? 'grid-cols-3' : 'grid-cols-2 sm:grid-cols-4'}`}>
              {slots.map((num) => (
                <div
                  key={num}
                  className="bg-white border-2 border-rose-400 rounded-xl p-2 flex flex-col items-center justify-center shadow-xs"
                >
                  <div className="w-5 h-5 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center mb-0.5">
                    ✓
                  </div>
                  <span className="text-[10px] font-bold text-rose-800">Chance {num}</span>
                  <span className="text-[9px] text-rose-500 font-semibold">Completed</span>
                </div>
              ))}
            </div>
          </div>

          {/* Explanation Text */}
          <div className="space-y-1.5 text-xs text-slate-600 leading-relaxed">
            <p className="font-semibold text-slate-800">
              {message ||
                'Monday to Saturday: 3 free Scratch Cards per day • Sunday: 4 free Scratch Cards per day.'}
            </p>
            <p className="text-slate-500 italic">
              {tamilMessage ||
                'இன்றைய இலவச ஸ்கிராட்ச் வாய்ப்பு முடிந்தது. கூடுதல் 1 ஸ்கிராட்ச் கார்டுக்கு ₹2 செலுத்தித் திறக்கலாம்.'}
            </p>
          </div>

          {/* Pay ₹2 for 1 Extra Scratch Card + Password Verification */}
          <div className="rounded-2xl border-2 border-amber-300 bg-gradient-to-br from-amber-50 via-yellow-50 to-orange-50 p-4 space-y-3 shadow-xs">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                  <IndianRupee className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-black text-amber-950 leading-tight">
                    1 Extra Scratch Card • Pay ₹2
                  </h4>
                  <p className="text-[11px] font-semibold text-amber-800">
                    ₹2 செலுத்தி 1 கூடுதல் ஸ்கிராட்ச் கார்டு பெறலாம்
                  </p>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-amber-200/80 text-amber-950 text-[10px] font-black uppercase shrink-0">
                ₹2 / Card
              </span>
            </div>

            {!showPayPasswordStep ? (
              <button
                type="button"
                id="btn-pay-2-extra-scratch"
                onClick={() => {
                  setShowPayPasswordStep(true);
                  setPassword('');
                  setPasswordError(null);
                }}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 hover:from-amber-600 hover:to-rose-600 text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md shadow-amber-500/25 transition-all cursor-pointer active:scale-[0.99]"
              >
                <IndianRupee className="w-4 h-4" />
                <span>Pay ₹2 for 1 Scratch Card (₹2 செலுத்துக)</span>
              </button>
            ) : (
              <form onSubmit={handleVerifyPaidUnlock} className="space-y-2.5 pt-1 border-t border-amber-200/80 animate-fadeIn">
                <label
                  htmlFor="input-paid-scratch-password"
                  className="flex items-center gap-1.5 text-[11px] font-black text-slate-800 uppercase tracking-wider"
                >
                  <KeyRound className="w-3.5 h-3.5 text-amber-700" />
                  <span>Password Required (கடவுச்சொல் உள்ளிடவும்)</span>
                </label>

                <div className="relative">
                  <input
                    id="input-paid-scratch-password"
                    type={showPasswordText ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (passwordError) setPasswordError(null);
                    }}
                    autoComplete="off"
                    autoFocus
                    placeholder="Enter password"
                    className="w-full pl-3.5 pr-10 py-2.5 rounded-xl bg-white border-2 border-amber-300 focus:border-amber-600 focus:outline-none text-sm font-bold text-slate-900 placeholder:text-slate-400 placeholder:font-normal"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasswordText((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-slate-800 cursor-pointer"
                    aria-label={showPasswordText ? 'Hide password' : 'Show password'}
                  >
                    {showPasswordText ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {passwordError && (
                  <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-bold flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0 text-rose-600" />
                    <span>{passwordError}</span>
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowPayPasswordStep(false);
                      setPassword('');
                      setPasswordError(null);
                    }}
                    className="px-3.5 py-2.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 font-bold text-xs cursor-pointer transition-colors"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    id="btn-verify-paid-scratch-password"
                    disabled={isVerifyingPassword || !password}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 disabled:opacity-50 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-sm cursor-pointer transition-all"
                  >
                    {isVerifyingPassword ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Verifying...</span>
                      </>
                    ) : (
                      <>
                        <Unlock className="w-3.5 h-3.5" />
                        <span>Verify &amp; Unlock ₹2 Scratch</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Midnight Reset Banner */}
          <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200 text-slate-800 text-xs">
            <div className="w-8 h-8 rounded-lg bg-slate-200 text-slate-700 flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <p className="font-bold">Free Reset at Midnight (12:00 AM IST)</p>
              <p className="text-[11px] text-slate-500">
                நள்ளிரவு 12:00 மணிக்கு இலவச ஸ்கிராட்ச் வாய்ப்பு மீண்டும் திறக்கும்.
              </p>
            </div>
          </div>

          {/* Alternative Actions */}
          <div className="pt-1 space-y-2">
            {onOpenShopping && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenShopping();
                }}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-fuchsia-600 to-pink-600 hover:from-fuchsia-700 hover:to-pink-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-fuchsia-200 transition-all cursor-pointer active:scale-[0.99]"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Shop Groceries &amp; Earn SS Coins</span>
              </button>
            )}

            {onOpenHistory && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenHistory();
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Gift className="w-4 h-4 text-pink-600" />
                <span>View My Won Prizes &amp; Coupons</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="w-full py-2 text-center text-xs font-bold text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
            >
              Close (சரி)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
