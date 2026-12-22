import React, { useState, useEffect } from 'react';
import { IndianRupee, ArrowRight, ArrowLeft, Gift, AlertCircle, CheckCircle2, Ban, Sparkles, Lock } from 'lucide-react';
import {
  isBillAlreadyRedeemed,
  getDailyScratchStatus,
  verifyScratchAttemptAllowed,
  getDailyScratchMaxAttemptsIST,
  type DailyScratchStatus
} from '../utils/prizeEngine';
import { DailyLimitModal } from './DailyLimitModal';

interface BillAmountStepProps {
  billNumber: string;
  billAmount: string;
  setBillAmount: (val: string) => void;
  whatsappNumber?: string;
  onProceedToScratch: (amount: number) => void;
  onUnderAmount: (amount: number) => void;
  onBack: () => void;
}

export const BillAmountStep: React.FC<BillAmountStepProps> = ({
  billNumber,
  billAmount,
  setBillAmount,
  whatsappNumber,
  onProceedToScratch,
  onUnderAmount,
  onBack
}) => {
  const [error, setError] = useState<string | null>(null);
  const [dailyStatus, setDailyStatus] = useState<DailyScratchStatus | null>(null);
  const [isPayModalOpen, setIsPayModalOpen] = useState(false);
  const numAmount = parseFloat(billAmount) || 0;
  const isAlreadyUsed = isBillAlreadyRedeemed(billNumber);

  useEffect(() => {
    if (whatsappNumber) {
      getDailyScratchStatus(whatsappNumber).then(setDailyStatus).catch(() => {});
    }
  }, [whatsappNumber]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (isBillAlreadyRedeemed(billNumber)) {
      setError('This Bill Number has already been used! 1 bill = 1 time use only.');
      return;
    }

    if (!billAmount || isNaN(numAmount) || numAmount <= 0) {
      setError('Please enter a valid bill amount.');
      return;
    }

    if (numAmount < 99) {
      onUnderAmount(numAmount);
      return;
    }

    // Server-Side Daily Limit Check (Mon-Sat: 3/day, Sunday: 4/day)
    if (whatsappNumber) {
      const limitCheck = await verifyScratchAttemptAllowed(whatsappNumber, billNumber);
      if (!limitCheck.allowed) {
        const maxNow = limitCheck.maxDailyAttempts || getDailyScratchMaxAttemptsIST();
        setError(
          limitCheck.error ||
            `Daily scratch limit reached (${maxNow}/${maxNow} used today). Scratch card is frozen until tomorrow!`
        );
        return;
      }
    }

    onProceedToScratch(numAmount);
  };

  const getTierPreview = (amount: number) => {
    if (amount < 99) {
      return {
        text: 'Below minimum (Min ₹99 required for Scratch Card)',
        color: 'text-rose-600',
        eligible: false
      };
    } else if (amount <= 149) {
      return {
        text: '✓ Eligible for Scratch Card (₹99 - ₹149 Tier)',
        color: 'text-amber-600',
        eligible: true
      };
    } else if (amount <= 299) {
      return {
        text: '✓ Eligible for Scratch Card (₹150 - ₹299 Tier)',
        color: 'text-emerald-600',
        eligible: true
      };
    } else if (amount <= 699) {
      return {
        text: '✓ Eligible for Scratch Card (₹300 - ₹699 Tier)',
        color: 'text-blue-600',
        eligible: true
      };
    } else if (amount <= 999) {
      return {
        text: '✓ Eligible for Scratch Card (₹700 - ₹999 Tier)',
        color: 'text-indigo-600',
        eligible: true
      };
    } else if (amount <= 1499) {
      return {
        text: '✓ Eligible for Scratch Card (₹1000 - ₹1499 Tier)',
        color: 'text-fuchsia-600',
        eligible: true
      };
    } else if (amount <= 1999) {
      return {
        text: '✓ Eligible for Scratch Card (₹1500 - ₹1999 Tier)',
        color: 'text-purple-600',
        eligible: true
      };
    } else {
      return {
        text: '✓ Eligible for Mega Scratch Card (₹2000 - ₹4999+ Super Tier)',
        color: 'text-rose-600',
        eligible: true
      };
    }
  };

  const tier = getTierPreview(numAmount);

  return (
    <section className="bg-white p-6 sm:p-8 rounded-[2rem] border border-slate-200 shadow-sm flex-1 flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <span className="w-2 h-6 bg-gradient-to-b from-fuchsia-600 to-pink-600 rounded-full"></span>
            <span>Enter Bill Amount</span>
          </h2>
          <span className="text-xs font-bold text-fuchsia-700 bg-fuchsia-50 px-2.5 py-1 rounded-full border border-fuchsia-100">
            Step 2 of 3
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 mb-4 flex-wrap">
          <p className="text-xs text-slate-500">
            Bill ID: <strong className="font-mono text-slate-800 bg-slate-100 px-2 py-0.5 rounded-md">{billNumber}</strong>
          </p>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-indigo-950 bg-amber-200 border border-amber-300 px-2.5 py-0.5 rounded-full">
            <span className="animate-newyear-spark inline-block">🎆</span>
            <span>New Year Offer • புத்தாண்டு ஸ்பெஷல் ஸ்கிராட்ச்</span>
          </span>
          {isAlreadyUsed && (
            <span className="text-[10px] font-black uppercase text-rose-700 bg-rose-100 px-2 py-0.5 rounded-full border border-rose-200">
              Already Used
            </span>
          )}
        </div>

        {isAlreadyUsed && (
          <div className="mb-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Ban className="w-4 h-4 text-rose-600 shrink-0" />
              <span>This bill number is already used!</span>
            </div>
            <button
              type="button"
              onClick={onBack}
              className="text-xs font-bold text-rose-700 hover:text-rose-900 underline"
            >
              Change Bill Number
            </button>
          </div>
        )}

        {/* Bill Amount Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label
              htmlFor="bill-amount-input"
              className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2"
            >
              Bill Amount (₹) <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <IndianRupee className="w-5 h-5 text-fuchsia-600" />
              </div>
              <input
                id="bill-amount-input"
                type="number"
                min="1"
                step="any"
                value={billAmount}
                onChange={(e) => {
                  setBillAmount(e.target.value);
                  setError(null);
                }}
                placeholder="e.g. 1650"
                className="w-full pl-11 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xl sm:text-2xl font-mono font-bold text-slate-800 focus:outline-none focus:border-fuchsia-500 focus:ring-4 focus:ring-fuchsia-500/10 transition-all placeholder:text-sm placeholder:text-slate-400"
                autoFocus
              />
            </div>
            {numAmount > 0 && (
              <p className={`mt-2 text-xs font-semibold ${tier.color}`}>
                {tier.text}
              </p>
            )}
          </div>

          {/* Preset Buttons */}
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
              Quick Fill:
            </span>
            <div className="grid grid-cols-4 gap-1.5">
              {['99', '250', '650', '1650'].map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => {
                    setBillAmount(val);
                    setError(null);
                  }}
                  className={`py-1.5 px-2 text-center rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                    billAmount === val
                      ? 'bg-fuchsia-600 text-white border-fuchsia-600 shadow-xs'
                      : 'bg-slate-50 hover:bg-fuchsia-50 hover:text-fuchsia-700 text-slate-700 border-slate-200'
                  }`}
                >
                  ₹{val}
                </button>
              ))}
            </div>
          </div>

          {/* Error notification */}
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* DAILY SCRATCH LIMIT CARD (MON-SAT: 1/DAY, SUNDAY: 2/DAY) */}
          {dailyStatus && (() => {
            const maxAttempts = dailyStatus.maxDailyAttempts || getDailyScratchMaxAttemptsIST();
            const slots = Array.from({ length: maxAttempts }, (_, idx) => idx + 1);
            return (
              <div
                className={`p-3 rounded-xl border text-xs flex items-center justify-between transition-all ${
                  dailyStatus.isLimitReached
                    ? 'bg-slate-900 border-cyan-400/60 text-white'
                    : 'bg-emerald-50/80 border-emerald-200 text-emerald-950'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Sparkles className={`w-4 h-4 shrink-0 ${dailyStatus.isLimitReached ? 'text-cyan-300' : 'text-emerald-600'}`} />
                  <div>
                    <span className="font-bold">
                      {dailyStatus.isLimitReached
                        ? `❄️ Scratch Card Frozen (${dailyStatus.attemptsToday}/${maxAttempts} Used)`
                        : `Daily Scratch Limit: ${dailyStatus.attemptsToday}/${maxAttempts} Used (${dailyStatus.remainingAttempts} Left Today)`}
                    </span>
                    <p className={`text-[10px] ${dailyStatus.isLimitReached ? 'text-cyan-200' : 'text-slate-500'}`}>
                      {dailyStatus.isLimitReached
                        ? 'Monday–Saturday: 3/day · Sunday: 4/day. Resets at 12:00 AM!'
                        : 'Monday–Saturday: 3/day · Sunday Special: 4/day.'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {dailyStatus.isLimitReached && (
                    <button
                      type="button"
                      onClick={() => setIsPayModalOpen(true)}
                      className="px-2 py-1 rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-black text-[10px] shadow-xs cursor-pointer"
                    >
                      Pay ₹2
                    </button>
                  )}
                  {slots.map((num) => {
                    const isUsed = num <= dailyStatus.attemptsToday;
                    return (
                      <span
                        key={num}
                        className={`w-4 h-4 rounded-full flex items-center justify-center text-[8px] font-black border ${
                          isUsed
                            ? 'bg-rose-500 border-rose-600 text-white'
                            : 'bg-white border-emerald-300 text-emerald-700'
                        }`}
                      >
                        {isUsed ? '✓' : num}
                      </span>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* Action buttons */}
          <div className="flex items-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={onBack}
              className="py-3.5 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center justify-center gap-1 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>

            {dailyStatus?.isLimitReached ? (
              <button
                type="button"
                onClick={() => setIsPayModalOpen(true)}
                className="flex-1 py-4 rounded-2xl font-bold text-sm sm:text-base transition-all flex items-center justify-center gap-2 bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 hover:from-amber-600 hover:to-rose-600 text-white shadow-lg cursor-pointer active:scale-[0.98]"
              >
                <span>Pay ₹2 for 1 Extra Scratch</span>
                <ArrowRight className="w-5 h-5" />
              </button>
            ) : (
              <button
                id="bill-amount-submit-btn"
                type="submit"
                disabled={Boolean(isAlreadyUsed)}
                className={`flex-1 py-4 rounded-2xl font-bold text-base sm:text-lg transition-all flex items-center justify-center gap-2 ${
                  isAlreadyUsed
                    ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                    : 'bg-gradient-to-r from-fuchsia-600 to-pink-600 hover:from-fuchsia-700 hover:to-pink-700 text-white shadow-lg shadow-fuchsia-200 active:scale-[0.98] cursor-pointer'
                }`}
              >
                <span>Verify & Scratch</span>
                <ArrowRight className="w-5 h-5" />
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] text-slate-400 flex items-center justify-between">
        <span>Min ₹99 for Scratch Card</span>
        <span className="font-semibold text-fuchsia-600">sssmart.in</span>
      </div>

      <DailyLimitModal
        isOpen={isPayModalOpen}
        onClose={() => setIsPayModalOpen(false)}
        identifier={whatsappNumber}
        onUnlockedExtraScratch={(status) => {
          setDailyStatus(status);
          setError(null);
        }}
        message={dailyStatus?.message}
        tamilMessage={dailyStatus?.tamilMessage}
        attemptsToday={dailyStatus?.attemptsToday}
        maxDailyAttempts={dailyStatus?.maxDailyAttempts}
      />
    </section>
  );
};
