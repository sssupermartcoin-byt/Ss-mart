import React, { useState, useEffect, useRef } from 'react';
import {
  isBillAlreadyRedeemed,
  checkBillStatusAnywhere,
  verifyBillNotUsedOnServer,
  getDailyScratchStatus,
  verifyScratchAttemptAllowed,
  getDailyScratchMaxAttemptsIST,
  validateMinimumBillNumber,
  type DailyScratchStatus
} from '../utils/prizeEngine';
import { RedeemedBill } from '../types';
import {
  Receipt,
  AlertCircle,
  ArrowRight,
  ShieldCheck,
  Ban,
  Clock,
  CheckCircle2,
  MessageCircle,
  Lock,
  Unlock,
  Loader2,
  Sparkles,
  QrCode,
  Camera
} from 'lucide-react';
import { BarcodeScannerModal } from './common/BarcodeScannerModal';
import { DailyLimitModal } from './DailyLimitModal';

export interface ParsedReceiptData {
  billNumber: string;
  phone?: string;
  amount?: number;
}

/**
 * Extracts and cleans Bill Number, Phone, and Amount from raw QR code content
 * Handles URLs, UPI strings, JSON, prefixed strings, or raw identifiers
 */
export function parseReceiptDataFromQR(raw: string): ParsedReceiptData {
  if (!raw) return { billNumber: '' };
  const text = raw.trim();

  let billNumber = '';
  let phone: string | undefined = undefined;
  let amount: number | undefined = undefined;

  // 1. URL pattern (e.g. https://sssmart.in/bill?no=SS-BILL-7892&phone=9840123456&amt=450 or /receipt/SS-1029)
  if (text.startsWith('http://') || text.startsWith('https://')) {
    try {
      const url = new URL(text);
      const possibleBillParams = ['bill', 'billNo', 'billNumber', 'bill_no', 'invoice', 'invoiceNo', 'ref', 'tr', 'id', 'receipt', 'code', 'b', 'docno'];
      for (const p of possibleBillParams) {
        const val = url.searchParams.get(p);
        if (val && val.trim().length >= 2) {
          billNumber = val.trim().toUpperCase();
          break;
        }
      }

      // Check phone param
      const possiblePhoneParams = ['phone', 'mobile', 'whatsapp', 'custPhone', 'customerPhone', 'tel', 'p'];
      for (const p of possiblePhoneParams) {
        const val = url.searchParams.get(p);
        if (val && val.replace(/[^0-9]/g, '').length >= 10) {
          phone = val.replace(/[^0-9]/g, '').slice(-10);
          break;
        }
      }

      // Check amount param
      const possibleAmtParams = ['amount', 'amt', 'total', 'billAmount', 'sum', 'am', 'a'];
      for (const p of possibleAmtParams) {
        const val = url.searchParams.get(p);
        if (val && !isNaN(parseFloat(val))) {
          amount = parseFloat(val);
          break;
        }
      }

      if (!billNumber) {
        const segments = url.pathname.split('/').filter(Boolean);
        if (segments.length > 0) {
          const last = segments[segments.length - 1];
          if (last && last.length >= 2 && !last.includes('.')) {
            billNumber = last.trim().toUpperCase();
          }
        }
      }

      if (billNumber) {
        return { billNumber, phone, amount };
      }
    } catch {
      // not a valid URL
    }
  }

  // 2. UPI Intent (e.g. upi://pay?pa=...&tr=SS-POS-10293&am=450)
  if (text.startsWith('upi://') || text.includes('upi://pay')) {
    try {
      const queryPart = text.split('?')[1];
      if (queryPart) {
        const params = new URLSearchParams(queryPart);
        const tr = params.get('tr') || params.get('tn') || params.get('ref');
        const am = params.get('am');
        if (am && !isNaN(parseFloat(am))) {
          amount = parseFloat(am);
        }
        if (tr && tr.trim().length >= 2) {
          return { billNumber: tr.trim().toUpperCase(), phone, amount };
        }
      }
    } catch {
      // continue
    }
  }

  // 3. JSON format (e.g. {"billNumber":"SS-BILL-7892", "phone":"9840123456", "billAmount": 450})
  if (text.startsWith('{') && text.endsWith('}')) {
    try {
      const parsed = JSON.parse(text);
      const candidate =
        parsed.billNumber ||
        parsed.billNo ||
        parsed.bill_number ||
        parsed.bill ||
        parsed.invoiceNumber ||
        parsed.invoiceNo ||
        parsed.DocNo ||
        parsed.id ||
        parsed.ref ||
        parsed.code;
      if (typeof candidate === 'string' && candidate.trim().length >= 2) {
        billNumber = candidate.trim().toUpperCase();
      }

      const pCandidate = parsed.phone || parsed.mobile || parsed.whatsapp || parsed.customerPhone;
      if (typeof pCandidate === 'string' && pCandidate.replace(/[^0-9]/g, '').length >= 10) {
        phone = pCandidate.replace(/[^0-9]/g, '').slice(-10);
      }

      const aCandidate = parsed.amount || parsed.billAmount || parsed.total || parsed.amt;
      if (typeof aCandidate === 'number' || (typeof aCandidate === 'string' && !isNaN(parseFloat(aCandidate)))) {
        amount = typeof aCandidate === 'number' ? aCandidate : parseFloat(aCandidate);
      }

      if (billNumber) {
        return { billNumber, phone, amount };
      }
    } catch {
      // continue
    }
  }

  // 4. Prefixed strings like "BILL: SS-BILL-7892", "Bill No: 12345", "INVOICE # 9821"
  const prefixMatch = text.match(/(?:bill(?:\s*no|\s*number)?|inv(?:oice)?(?:\s*no|\s*number)?|ref(?:\s*no)?)\s*[:#-]?\s*([A-Za-z0-9_-]+)/i);
  if (prefixMatch && prefixMatch[1] && prefixMatch[1].length >= 2) {
    return { billNumber: prefixMatch[1].trim().toUpperCase(), phone, amount };
  }

  // 5. Clean single string or first token
  const clean = text.replace(/[\r\n\t]+/g, ' ').trim();
  const firstWord = clean.split(/\s+/)[0];
  if (firstWord && firstWord.length >= 2) {
    return { billNumber: firstWord.toUpperCase(), phone, amount };
  }

  return { billNumber: clean.toUpperCase(), phone, amount };
}

/**
 * Extracts and cleans a Bill Number from raw QR code content
 */
export function parseBillNumberFromQR(raw: string): string {
  return parseReceiptDataFromQR(raw).billNumber;
}

interface BillEntryStepProps {
  whatsappNumber: string;
  setWhatsappNumber: (val: string) => void;
  billNumber: string;
  setBillNumber: (val: string) => void;
  onSuccess: () => void;
}

export const BillEntryStep: React.FC<BillEntryStepProps> = ({
  whatsappNumber,
  setWhatsappNumber,
  billNumber,
  setBillNumber,
  onSuccess
}) => {
  const [error, setError] = useState<string | null>(null);
  const [shakePhone, setShakePhone] = useState(false);
  const [verificationStatus, setVerificationStatus] = useState<'idle' | 'verifying' | 'valid' | 'used' | 'short'>('idle');
  const [isVerifying, setIsVerifying] = useState(false);
  const [alreadyUsedRecord, setAlreadyUsedRecord] = useState<RedeemedBill | null>(null);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [scanSuccessMessage, setScanSuccessMessage] = useState<string | null>(null);

  const phoneInputRef = useRef<HTMLInputElement>(null);
  const billInputRef = useRef<HTMLInputElement>(null);

  // Clean and validate WhatsApp number (exactly 10 digits required)
  const cleanPhone = whatsappNumber.replace(/[^0-9]/g, '').slice(0, 10);
  const isPhoneValid = cleanPhone.length === 10;

  const trimmedBill = billNumber.trim();

  // Real-time verification effect with debounce and visual loading state
  useEffect(() => {
    if (!isPhoneValid || !trimmedBill) {
      setIsVerifying(false);
      setAlreadyUsedRecord(null);
      setVerificationStatus('idle');
      return;
    }

    if (trimmedBill.length < 3) {
      setIsVerifying(false);
      setAlreadyUsedRecord(null);
      setVerificationStatus('short');
      return;
    }

    const minValidation = validateMinimumBillNumber(trimmedBill);
    if (!minValidation.isValid) {
      setIsVerifying(false);
      setAlreadyUsedRecord(null);
      setVerificationStatus('idle');
      return;
    }

    // Set loading indicator
    setIsVerifying(true);
    setVerificationStatus('verifying');

    const timer = setTimeout(() => {
      const existing = isBillAlreadyRedeemed(trimmedBill);
      if (existing) {
        setAlreadyUsedRecord(existing);
        setVerificationStatus('used');
        setIsVerifying(false);
        return;
      }

      verifyBillNotUsedOnServer(trimmedBill)
        .then((serverRes) => {
          if (serverRes.isUsed) {
            setAlreadyUsedRecord({
              billNumber: trimmedBill,
              billAmount: 0,
              redeemedAt: new Date().toISOString(),
              claimed: true,
              prize: {
                id: `${serverRes.source || 'used'}-bill`,
                name: serverRes.source === 'bill_to_win' ? 'Bill to Win' : 'Already Used',
                category: 'Used Bill',
                description: serverRes.message || 'Already used in another option.',
                minAmount: 0,
                maxAmount: 999999,
                iconName: 'Receipt'
              }
            });
            setVerificationStatus('used');
          } else {
            setAlreadyUsedRecord(null);
            setVerificationStatus('valid');
          }
        })
        .catch(() => {
          setAlreadyUsedRecord(null);
          setVerificationStatus('valid');
        })
        .finally(() => {
          setIsVerifying(false);
        });
    }, 450);

    return () => clearTimeout(timer);
  }, [trimmedBill, isPhoneValid]);

  const [dailyStatus, setDailyStatus] = useState<DailyScratchStatus | null>(null);
  const [isPayModalOpen, setIsPayModalOpen] = useState(false);

  // Fetch daily scratch attempts status when valid WhatsApp is entered
  useEffect(() => {
    if (isPhoneValid) {
      getDailyScratchStatus(cleanPhone)
        .then((status) => {
          setDailyStatus(status);
        })
        .catch(() => {});
    } else {
      setDailyStatus(null);
    }
  }, [isPhoneValid, cleanPhone]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // 1. Enforce WhatsApp number requirement FIRST
    if (!cleanPhone) {
      setError('WhatsApp Number is required! Please enter your 10-digit WhatsApp number.');
      triggerPhoneShake();
      phoneInputRef.current?.focus();
      return;
    }

    if (cleanPhone.length < 10) {
      setError(`WhatsApp Number must be 10 digits (currently ${cleanPhone.length}/10 digits).`);
      triggerPhoneShake();
      phoneInputRef.current?.focus();
      return;
    }

    // 2. Enforce Bill Number requirement
    if (!trimmedBill) {
      setError('Please enter your Reference Number or Bill Number.');
      billInputRef.current?.focus();
      return;
    }

    if (trimmedBill.length < 3) {
      setError('Bill Number should be at least 3 characters long.');
      billInputRef.current?.focus();
      return;
    }

    const billValidation = validateMinimumBillNumber(trimmedBill);
    if (!billValidation.isValid) {
      setError(billValidation.message || 'Bill number must start at 67800 or above.');
      billInputRef.current?.focus();
      return;
    }

    // 3. Instant synchronous check on submit if user pressed enter while verifying
    const anywhereStatus = checkBillStatusAnywhere(trimmedBill);
    const existing = isBillAlreadyRedeemed(trimmedBill);
    if (anywhereStatus.isUsed || existing) {
      if (existing) setAlreadyUsedRecord(existing);
      setVerificationStatus('used');
      setIsVerifying(false);
      setError(
        anywhereStatus.message ||
          existing?.prize?.description ||
          'Already Used! This bill number has already been used. 1 Bill = 1 Time Use Only.'
      );
      return;
    }

    // 4. Server-Side 1-Bill-1-Time & Daily Limit Check (Mon-Sat: 3/day, Sunday: 4/day)
    setIsVerifying(true);
    const serverCheck = await verifyBillNotUsedOnServer(trimmedBill);
    if (serverCheck.isUsed) {
      setIsVerifying(false);
      setVerificationStatus('used');
      setError(
        serverCheck.message ||
          'Already Used! This bill number has already been used. 1 Bill = 1 Time Use Only.'
      );
      return;
    }

    const limitCheck = await verifyScratchAttemptAllowed(cleanPhone, trimmedBill);
    setIsVerifying(false);
    if (!limitCheck.allowed) {
      if (limitCheck.isBillAlreadyUsed) {
        setVerificationStatus('used');
        setError(
          limitCheck.tamilError ||
            limitCheck.error ||
            'Already Used! This bill number has already been used. 1 Bill = 1 Time Use Only.'
        );
        return;
      }
      const maxNow = limitCheck.maxDailyAttempts || getDailyScratchMaxAttemptsIST();
      setError(
        limitCheck.error ||
          `Daily scratch limit reached (${maxNow}/${maxNow} used today). Scratch card is frozen until tomorrow!`
      );
      return;
    }

    setAlreadyUsedRecord(null);
    setVerificationStatus('valid');
    setIsVerifying(false);

    onSuccess();
  };

  const triggerPhoneShake = () => {
    setShakePhone(true);
    setTimeout(() => setShakePhone(false), 500);
  };

  const handlePhoneChange = (val: string) => {
    const digitsOnly = val.replace(/[^0-9]/g, '').slice(0, 10);
    setWhatsappNumber(digitsOnly);
    setError(null);
  };

  const handleScanSuccess = (scannedRaw: string) => {
    const data = parseReceiptDataFromQR(scannedRaw);
    const extracted = data.billNumber;
    if (extracted && extracted.length >= 2) {
      setBillNumber(extracted);
      setError(null);

      let msg = `Bill #${extracted} automatically scanned from QR code!`;

      // If phone was also in QR code and phone is not yet entered
      if (data.phone && !isPhoneValid) {
        const cleanExtractedPhone = data.phone.replace(/[^0-9]/g, '').slice(-10);
        if (cleanExtractedPhone.length === 10) {
          setWhatsappNumber(cleanExtractedPhone);
          msg += ` (WhatsApp +91 ${cleanExtractedPhone} auto-filled!)`;
        }
      }

      setScanSuccessMessage(msg);
      setTimeout(() => setScanSuccessMessage(null), 8000);

      // If WhatsApp number is not yet entered, gently focus and notify
      if (!isPhoneValid && (!data.phone || data.phone.replace(/[^0-9]/g, '').length < 10)) {
        phoneInputRef.current?.focus();
      }
    } else {
      setError('Could not extract a valid Bill Number from the scanned QR code. Please try again or type manually.');
    }
    setIsScannerOpen(false);
  };

  const handleLockedBillClick = () => {
    if (!isPhoneValid) {
      triggerPhoneShake();
      phoneInputRef.current?.focus();
      setError('Please enter a 10-digit WhatsApp number first to unlock bill number entry.');
    }
  };

  const minBillCheck: { isValid: boolean; numericVal?: number; message?: string } =
    trimmedBill.length >= 3 ? validateMinimumBillNumber(trimmedBill) : { isValid: true };
  const isBillBelowMinimum = trimmedBill.length >= 3 && !minBillCheck.isValid;
  const isBillInvalidOrUsed = Boolean(alreadyUsedRecord) || isBillBelowMinimum;
  const canProceed = isPhoneValid && trimmedBill.length >= 3 && !isBillInvalidOrUsed && !isVerifying;

  return (
    <section className="bg-white p-6 sm:p-8 rounded-[2rem] border border-slate-200 shadow-sm flex-1 flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <span className="w-2 h-6 bg-gradient-to-b from-fuchsia-600 to-pink-600 rounded-full"></span>
            <span>Customer & Bill Verification</span>
          </h2>
          <span className="text-xs font-bold text-fuchsia-700 bg-fuchsia-50 px-2.5 py-1 rounded-full border border-fuchsia-100">
            Step 1 of 3
          </span>
        </div>

        {/* New Year Special Offer Callout */}
        <div className="mb-4 p-3.5 rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-900 to-violet-800 text-white shadow-sm flex items-center gap-3 border border-amber-400/40">
          <span className="text-2xl shrink-0 animate-newyear-spark inline-block">🎆</span>
          <div className="text-xs">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-black text-amber-300 uppercase tracking-wide">
                🎆 NEW YEAR OFFER • புத்தாண்டு மெகா ஆஃபர்
              </span>
              <span className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black uppercase">
                Mega Scratch
              </span>
            </div>
            <p className="text-white/95 font-medium mt-0.5">
              புத்தாண்டு ஸ்பெஷல் ஸ்கிராட்ச் கார்டு! பில் பதிவு செய்து தங்கம், ரொக்கம் மற்றும் சிறப்பு பரிசுகளை வெல்லுங்கள்!
            </p>
          </div>
        </div>

        {/* HERO QR SCANNER ACTION CARD */}
        <div className="mb-5 p-4 rounded-2xl bg-gradient-to-r from-fuchsia-600 via-pink-600 to-rose-500 text-white shadow-lg shadow-fuchsia-200/50 flex flex-col sm:flex-row items-center justify-between gap-3.5 relative overflow-hidden">
          <div className="relative z-10 flex items-center gap-3 w-full sm:w-auto">
            <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-md border border-white/30 flex items-center justify-center shrink-0 shadow-inner">
              <QrCode className="w-6 h-6 text-white animate-pulse" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2 py-0.5 rounded-full bg-white text-fuchsia-700 text-[10px] font-black uppercase tracking-wider">
                  Camera QR Scanner
                </span>
                <span className="px-2 py-0.5 rounded-full bg-amber-400 text-amber-950 text-[10px] font-black uppercase tracking-wider">
                  Instant Auto-Fill
                </span>
              </div>
              <h3 className="text-sm sm:text-base font-black text-white tracking-tight mt-0.5">
                Scan Printed Receipt QR Code (பில் QR ஸ்கேனர்)
              </h3>
              <p className="text-[11px] text-fuchsia-100">
                Point phone camera at printed receipt QR to auto-fill Bill Number in 1 second!
              </p>
            </div>
          </div>

          <button
            type="button"
            id="hero-scan-bill-qr-btn"
            onClick={() => setIsScannerOpen(true)}
            className="w-full sm:w-auto px-4 py-2.5 bg-white hover:bg-fuchsia-50 text-fuchsia-800 rounded-xl font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md active:scale-95 transition-all cursor-pointer shrink-0 z-10"
          >
            <Camera className="w-4 h-4 text-fuchsia-600" />
            <span>📸 Scan Bill with Camera</span>
          </button>
        </div>

        {/* Form Container */}
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* FIELD 1: MANDATORY WHATSAPP NUMBER */}
          <div
            className={`p-4 rounded-2xl border transition-all ${
              shakePhone ? 'animate-bounce border-rose-400 bg-rose-50/50' : ''
            } ${
              isPhoneValid
                ? 'bg-emerald-50/50 border-emerald-200'
                : 'bg-slate-50/80 border-slate-200 focus-within:border-emerald-500 focus-within:ring-4 focus-within:ring-emerald-500/10'
            }`}
          >
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="whatsapp-input"
                className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase tracking-wider"
              >
                <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                <span>WhatsApp Mobile Number</span>
                <span className="text-rose-500 font-black text-sm">* (Required)</span>
              </label>

              {isPhoneValid ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-100/80 border border-emerald-300 px-2 py-0.5 rounded-full animate-fadeIn">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Verified</span>
                </span>
              ) : (
                <span className="text-[10px] font-mono font-bold text-slate-400">
                  {cleanPhone.length}/10 digits
                </span>
              )}
            </div>

            <div className="relative flex items-center">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500 font-bold text-xs sm:text-sm font-mono gap-1 border-r border-slate-200 pr-2.5 my-2">
                <span className="text-emerald-600 font-black">🇮🇳 +91</span>
              </div>
              <input
                ref={phoneInputRef}
                id="whatsapp-input"
                type="tel"
                inputMode="numeric"
                value={cleanPhone}
                onChange={(e) => handlePhoneChange(e.target.value)}
                placeholder="Enter 10-digit WhatsApp number"
                className={`w-full pl-24 pr-4 py-3 bg-white border rounded-xl text-base sm:text-lg font-mono font-bold transition-all focus:outline-none placeholder:font-sans placeholder:text-sm placeholder:text-slate-400 ${
                  isPhoneValid
                    ? 'border-emerald-400 text-slate-900 focus:ring-4 focus:ring-emerald-500/10'
                    : 'border-slate-200 text-slate-800 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10'
                }`}
                autoFocus
              />
            </div>

            <div className="flex items-center justify-between mt-2 text-[11px]">
              <p className="text-slate-500 font-medium">
                {isPhoneValid ? (
                  <span className="text-emerald-700 font-semibold flex items-center gap-1">
                    <Unlock className="w-3.5 h-3.5 text-emerald-600" />
                    WhatsApp verified! Bill number entry unlocked below.
                  </span>
                ) : (
                  <span className="text-amber-700 font-semibold flex items-center gap-1">
                    <Lock className="w-3.5 h-3.5 text-amber-600" />
                    WhatsApp number is required to unlock bill number entry.
                  </span>
                )}
              </p>

              {!isPhoneValid && (
                <button
                  type="button"
                  onClick={() => handlePhoneChange('9840123456')}
                  className="text-[10px] text-emerald-600 hover:text-emerald-700 font-bold hover:underline cursor-pointer"
                  title="Quick fill test number for cashier testing"
                >
                  Quick Fill
                </button>
              )}
            </div>
          </div>

          {/* DAILY SCRATCH ATTEMPTS LIMIT BANNER (MON-SAT: 1/DAY, SUNDAY: 2/DAY) */}
          {isPhoneValid && dailyStatus && (() => {
            const maxAttempts = dailyStatus.maxDailyAttempts || getDailyScratchMaxAttemptsIST();
            const slots = Array.from({ length: maxAttempts }, (_, idx) => idx + 1);
            return (
              <div
                className={`p-3.5 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
                  dailyStatus.isLimitReached
                    ? 'bg-slate-900 border-cyan-400/60 text-white'
                    : 'bg-emerald-50/80 border-emerald-200/90 text-emerald-950'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                      dailyStatus.isLimitReached
                        ? 'bg-cyan-400/20 text-cyan-200'
                        : 'bg-emerald-200 text-emerald-800'
                    }`}
                  >
                    {dailyStatus.isLimitReached ? <Lock className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-black text-xs">
                        {dailyStatus.isLimitReached
                          ? `❄️ Scratch Card Frozen (${dailyStatus.attemptsToday}/${maxAttempts} Used)`
                          : `Daily Scratch Limit: ${dailyStatus.attemptsToday}/${maxAttempts} Used (${dailyStatus.remainingAttempts} Left Today)`}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider ${
                          dailyStatus.isLimitReached
                            ? 'bg-cyan-300 text-slate-950'
                            : 'bg-emerald-200 text-emerald-900'
                        }`}
                      >
                        {dailyStatus.isLimitReached ? 'Frozen till 12 AM' : `${dailyStatus.remainingAttempts} Available`}
                      </span>
                    </div>
                    <p className={`text-[11px] mt-0.5 leading-snug ${dailyStatus.isLimitReached ? 'text-cyan-200' : 'text-slate-600'}`}>
                      {dailyStatus.isLimitReached
                        ? 'Monday–Saturday: 3/day · Sunday: 4/day. Resets at midnight (12:00 AM IST).'
                        : 'Monday–Saturday: 3 chances/day · Sunday Special: 4 chances/day.'}
                    </p>
                  </div>
                </div>

                {/* Dynamic Attempt Slots + Pay ₹2 */}
                <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0">
                  {dailyStatus.isLimitReached && (
                    <button
                      type="button"
                      onClick={() => setIsPayModalOpen(true)}
                      className="px-2.5 py-1 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-black text-[10px] shadow-sm cursor-pointer transition-all"
                    >
                      Pay ₹2
                    </button>
                  )}
                  {slots.map((dotIndex) => {
                    const isUsed = dotIndex <= dailyStatus.attemptsToday;
                    return (
                      <div
                        key={dotIndex}
                        title={`Attempt ${dotIndex} of ${maxAttempts}`}
                        className={`w-4 h-4 rounded-full border flex items-center justify-center text-[8px] font-black transition-all ${
                          isUsed
                            ? 'bg-rose-500 border-rose-600 text-white shadow-xs'
                            : 'bg-white border-emerald-400 text-emerald-700'
                        }`}
                      >
                        {isUsed ? '✓' : dotIndex}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* FIELD 2: REFERENCE / BILL NUMBER (LOCKED UNTIL WHATSAPP IS ENTERED) */}
          <div
            className={`p-4 rounded-2xl border transition-all ${
              !isPhoneValid
                ? 'bg-slate-50/50 border-slate-200 opacity-80 cursor-not-allowed'
                : isBillInvalidOrUsed
                ? 'bg-rose-50/40 border-rose-300 ring-2 ring-rose-400/20'
                : isVerifying
                ? 'bg-fuchsia-50/30 border-fuchsia-300 ring-2 ring-fuchsia-400/20'
                : verificationStatus === 'valid'
                ? 'bg-emerald-50/30 border-emerald-300 ring-2 ring-emerald-400/20'
                : 'bg-fuchsia-50/20 border-fuchsia-200'
            }`}
            onClick={!isPhoneValid ? handleLockedBillClick : undefined}
          >
            <div className="flex items-center justify-between mb-2">
              <label
                htmlFor="bill-number-input"
                className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase tracking-wider"
              >
                <Receipt className="w-3.5 h-3.5 text-fuchsia-600" />
                <span>Reference / Bill Number</span>
                <span className="text-rose-500 font-black text-sm">*</span>
              </label>

              {/* Status Badge with Loading & Feedback States */}
              {!isPhoneValid ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase text-amber-700 bg-amber-100 border border-amber-200 px-2.5 py-0.5 rounded-full">
                  <Lock className="w-3 h-3" />
                  <span>Locked</span>
                </span>
              ) : isVerifying ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-fuchsia-700 bg-fuchsia-100 border border-fuchsia-200 px-2.5 py-0.5 rounded-full animate-pulse">
                  <Loader2 className="w-3 h-3 animate-spin text-fuchsia-600" />
                  <span>Verifying...</span>
                </span>
              ) : isBillBelowMinimum ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase text-rose-700 bg-rose-100 border border-rose-200 px-2.5 py-0.5 rounded-full">
                  <Ban className="w-3 h-3" />
                  <span>Min 67800+</span>
                </span>
              ) : isBillInvalidOrUsed ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase text-rose-700 bg-rose-100 border border-rose-200 px-2.5 py-0.5 rounded-full animate-pulse">
                  <Ban className="w-3 h-3" />
                  <span>Already Used</span>
                </span>
              ) : verificationStatus === 'valid' ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 bg-emerald-100/90 border border-emerald-300 px-2.5 py-0.5 rounded-full shadow-xs animate-fadeIn">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                  <span>Verified & Unused</span>
                </span>
              ) : verificationStatus === 'short' ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                  <AlertCircle className="w-3 h-3 text-amber-600" />
                  <span>Min 3 chars</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-fuchsia-700 bg-fuchsia-50 border border-fuchsia-200 px-2.5 py-0.5 rounded-full">
                  <Unlock className="w-3 h-3" />
                  <span>Unlocked</span>
                </span>
              )}
            </div>

            <div className="flex items-stretch gap-2">
              <div className="relative flex-1">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  {!isPhoneValid ? (
                    <Lock className="w-5 h-5 text-slate-400" />
                  ) : isBillInvalidOrUsed ? (
                    <Ban className="w-5 h-5 text-rose-500" />
                  ) : verificationStatus === 'valid' ? (
                    <Receipt className="w-5 h-5 text-emerald-600" />
                  ) : (
                    <Receipt className="w-5 h-5 text-fuchsia-600" />
                  )}
                </div>
                <input
                  ref={billInputRef}
                  id="bill-number-input"
                  type="text"
                  disabled={!isPhoneValid}
                  value={billNumber}
                  onChange={(e) => {
                    setBillNumber(e.target.value.toUpperCase());
                    setError(null);
                  }}
                  placeholder={
                    !isPhoneValid
                      ? '🔒 Enter 10-digit WhatsApp number above to unlock...'
                      : 'e.g. 67801 or SS-67820 (Min 67800)'
                  }
                  className={`w-full pl-11 pr-24 py-3.5 bg-white border rounded-xl text-base sm:text-lg font-mono font-bold transition-all placeholder:font-sans placeholder:text-sm placeholder:text-slate-400 focus:outline-none ${
                    !isPhoneValid
                      ? 'border-slate-200 bg-slate-100/60 text-slate-400 cursor-not-allowed'
                      : isBillInvalidOrUsed
                      ? 'border-rose-400 text-rose-950 focus:border-rose-600 focus:ring-4 focus:ring-rose-500/15'
                      : isVerifying
                      ? 'border-fuchsia-400 text-slate-900 focus:border-fuchsia-600 focus:ring-4 focus:ring-fuchsia-500/15'
                      : verificationStatus === 'valid'
                      ? 'border-emerald-400 text-slate-900 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-500/15'
                      : 'border-slate-200 text-slate-800 focus:border-fuchsia-500 focus:ring-4 focus:ring-fuchsia-500/10'
                  }`}
                />

                {/* Right side verification state indicator inside input */}
                <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none">
                  {!isPhoneValid ? (
                    <Lock className="w-4 h-4 text-slate-400" />
                  ) : isVerifying ? (
                    <div className="flex items-center gap-1.5 text-fuchsia-600">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span className="text-[10px] font-bold uppercase tracking-wider hidden sm:inline">Checking</span>
                    </div>
                  ) : isBillBelowMinimum ? (
                    <div className="flex items-center gap-1 text-rose-500">
                      <Ban className="w-5 h-5" />
                      <span className="text-[10px] font-bold uppercase tracking-wider hidden sm:inline">67800+</span>
                    </div>
                  ) : isBillInvalidOrUsed ? (
                    <div className="flex items-center gap-1 text-rose-500">
                      <Ban className="w-5 h-5" />
                      <span className="text-[10px] font-bold uppercase tracking-wider hidden sm:inline">Used</span>
                    </div>
                  ) : verificationStatus === 'valid' ? (
                    <div className="flex items-center gap-1 text-emerald-600 animate-fadeIn">
                      <CheckCircle2 className="w-5 h-5" />
                      <span className="text-[10px] font-bold uppercase tracking-wider hidden sm:inline">Valid</span>
                    </div>
                  ) : verificationStatus === 'short' ? (
                    <span className="text-[10px] font-mono text-amber-600 font-bold">
                      {trimmedBill.length}/3
                    </span>
                  ) : null}
                </div>
              </div>

              {/* QR Code Scanner Button */}
              <button
                type="button"
                id="bill-qr-scan-button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsScannerOpen(true);
                }}
                title="Scan QR Code from physical receipt / bill using camera"
                className="px-3.5 sm:px-4 py-3 bg-gradient-to-r from-fuchsia-600 to-pink-600 hover:from-fuchsia-700 hover:to-pink-700 text-white rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md shadow-fuchsia-200 active:scale-95 transition-all cursor-pointer shrink-0"
              >
                <QrCode className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                <span className="hidden sm:inline font-bold">Scan QR</span>
                <span className="sm:hidden text-xs font-bold">Scan</span>
              </button>
            </div>

            {/* Quick QR Camera Helper Strip */}
            <div className="mt-2.5 pt-2 border-t border-slate-200/70 flex items-center justify-between flex-wrap gap-2 text-[11px]">
              <p className="text-slate-500 flex items-center gap-1.5">
                <Camera className="w-3.5 h-3.5 text-fuchsia-600 shrink-0" />
                <span>Printed bill receipt? Scan QR code to auto-fill Bill Number.</span>
              </p>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsScannerOpen(true);
                }}
                className="inline-flex items-center gap-1 font-bold text-fuchsia-700 hover:text-fuchsia-900 bg-fuchsia-100/70 hover:bg-fuchsia-200/70 border border-fuchsia-200/80 px-2 py-0.5 rounded-lg transition-colors cursor-pointer text-[10px]"
              >
                <QrCode className="w-3 h-3 text-fuchsia-600" />
                <span>📷 Scan Bill QR</span>
              </button>
            </div>

            <div className="mt-2 text-[11px] flex items-center justify-between gap-2 flex-wrap">
              <p className="text-slate-400 italic flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span>Min 67800+ • 1 number 1 time use only</span>
              </p>

              {isPhoneValid && isBillBelowMinimum ? (
                <span className="text-[11px] font-bold text-rose-700 flex items-center gap-1 animate-fadeIn">
                  <AlertCircle className="w-3 h-3 text-rose-600" />
                  <span>{minBillCheck.message || 'Bill number must be 67800 or above.'}</span>
                </span>
              ) : isPhoneValid && trimmedBill.length >= 3 && !isVerifying && verificationStatus === 'valid' ? (
                <span className="text-[11px] font-semibold text-emerald-700 flex items-center gap-1 animate-fadeIn">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                  <span>Available for redemption</span>
                </span>
              ) : null}
            </div>
          </div>

          {/* ACTIVE VERIFYING LOADING INDICATOR BANNER */}
          {isVerifying && (
            <div className="p-3.5 rounded-2xl bg-fuchsia-50/90 border border-fuchsia-200 text-fuchsia-950 text-xs flex items-center justify-between gap-3 animate-fadeIn shadow-xs">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-fuchsia-100 text-fuchsia-600 flex items-center justify-center shrink-0">
                  <Loader2 className="w-4 h-4 animate-spin" />
                </div>
                <div>
                  <p className="font-bold text-slate-900 flex items-center gap-1.5">
                    <span>Verifying Bill #{trimmedBill}</span>
                    <span className="text-[10px] text-fuchsia-600 animate-pulse font-normal">• checking database</span>
                  </p>
                  <p className="text-[11px] text-fuchsia-800/80">
                    Checking redemption history and single-use security policy...
                  </p>
                </div>
              </div>
              <span className="text-[10px] font-mono text-fuchsia-700 bg-fuchsia-100 px-2 py-1 rounded-md font-bold shrink-0">
                Verifying...
              </span>
            </div>
          )}

          {/* SUCCESS STATE FEEDBACK BANNER */}
          {!isVerifying && verificationStatus === 'valid' && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-950 text-xs flex items-center justify-between gap-3 animate-fadeIn shadow-xs">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-emerald-100 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-bold text-emerald-950 flex items-center gap-2 flex-wrap">
                    <span>Bill #{trimmedBill} Verified</span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-200/80 text-emerald-900 text-[10px] font-mono font-bold border border-emerald-300">
                      Unused & Valid
                    </span>
                  </p>
                  <p className="text-[11px] text-emerald-800 mt-0.5">
                    பில் வெற்றிகரமாக சரிபார்க்கப்பட்டது! நீங்கள் பரிசு மற்றும் ஸ்க்ராட்ச் கார்டை பெறலாம்.
                  </p>
                </div>
              </div>
              <div className="shrink-0 text-right">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold text-[11px] shadow-xs">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Ready</span>
                </span>
              </div>
            </div>
          )}

          {/* ALREADY USED NOTICE BANNER (ERROR STATE FEEDBACK) */}
          {alreadyUsedRecord && (
            <div className="p-4 sm:p-5 rounded-2xl bg-rose-50 border-2 border-rose-300 text-rose-950 text-xs animate-fadeIn shadow-xs">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-rose-200 text-rose-800 flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
                  <Ban className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-black text-white bg-rose-600 px-2 py-0.5 rounded-md uppercase tracking-wider text-[10px]">
                      Already Used
                    </span>
                    <span className="text-[11px] font-bold text-rose-800">
                      ஏற்கனவே பயன்படுத்தப்பட்டது
                    </span>
                  </div>

                  <p className="font-bold text-sm text-rose-950 mt-1.5 leading-snug">
                    This Bill Number has already been used!
                  </p>
                  <p className="text-xs text-rose-700 mt-0.5 leading-relaxed">
                    ஒவ்வொரு பில்லும் ஒரு முறை மட்டுமே பயன்படுத்த முடியும். Scratch Card அல்லது Bill to Claim SS Coin எதில் பயன்படுத்தினாலும், அதே பில்லை வேறு எந்த ஆப்ஷனிலும் மறுபடியும் பயன்படுத்த முடியாது (1 Bill = 1 Time Use across ALL options).
                  </p>

                  {/* Previous claim breakdown */}
                  <div className="mt-3 bg-white/95 p-3 rounded-xl border border-rose-200 text-[11px] space-y-1.5 font-mono shadow-xs">
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500 font-sans">Bill Number:</span>
                      <strong className="text-slate-900">{alreadyUsedRecord.billNumber}</strong>
                    </div>
                    {alreadyUsedRecord.customerPhone && (
                      <div className="flex justify-between items-center">
                        <span className="text-slate-500 font-sans">Registered Phone:</span>
                        <strong className="text-emerald-700">{alreadyUsedRecord.customerPhone}</strong>
                      </div>
                    )}
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500 font-sans">Previous Amount:</span>
                      <span className="font-bold text-fuchsia-700">₹{alreadyUsedRecord.billAmount}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500 font-sans">Prize Claimed:</span>
                      <span className="font-bold text-emerald-700 font-sans">{alreadyUsedRecord.prize.name}</span>
                    </div>
                    <div className="flex justify-between items-center border-t border-slate-100 pt-1 text-[10px]">
                      <span className="text-slate-400 font-sans flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        <span>Used On:</span>
                      </span>
                      <span className="text-slate-600">
                        {new Date(alreadyUsedRecord.redeemedAt).toLocaleString([], {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between">
                    <span className="text-[11px] text-rose-800 font-medium">
                      Please enter a different bill number:
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setBillNumber('');
                        setError(null);
                        billInputRef.current?.focus();
                      }}
                      className="px-2.5 py-1 rounded-lg text-xs font-bold text-rose-700 hover:text-rose-900 bg-rose-100 hover:bg-rose-200 transition-colors cursor-pointer"
                    >
                      Clear Bill Number
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* QR Scan Success Alert Banner */}
          {scanSuccessMessage && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-950 text-xs flex items-center justify-between gap-2 animate-fadeIn shadow-xs">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-xl bg-emerald-100 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                </div>
                <div>
                  <span className="font-bold text-emerald-900 block">{scanSuccessMessage}</span>
                  {!isPhoneValid && (
                    <span className="text-[11px] text-emerald-700">Now please enter your 10-digit WhatsApp number above to verify.</span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsScannerOpen(true)}
                  className="text-[10px] font-bold text-emerald-800 hover:text-emerald-950 px-2 py-1 rounded-md bg-emerald-200/80 hover:bg-emerald-300/80 transition-colors cursor-pointer"
                >
                  Rescan
                </button>
                <button
                  type="button"
                  onClick={() => setScanSuccessMessage(null)}
                  className="text-[10px] font-bold text-emerald-700 hover:text-emerald-900 px-2 py-1 rounded-md bg-emerald-100/60 hover:bg-emerald-200/60 cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          {/* Regular error notification */}
          {error && !alreadyUsedRecord && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span className="font-bold">{error}</span>
            </div>
          )}

          {/* Submit button */}
          <button
            id="bill-number-submit-btn"
            type="submit"
            disabled={!canProceed}
            className={`w-full py-4 rounded-2xl font-bold text-base sm:text-lg transition-all flex items-center justify-center gap-2 ${
              !canProceed
                ? 'bg-slate-200 text-slate-500 border border-slate-300 cursor-not-allowed shadow-none'
                : 'bg-gradient-to-r from-fuchsia-600 to-pink-600 hover:from-fuchsia-700 hover:to-pink-700 text-white shadow-lg shadow-fuchsia-200 active:scale-[0.98] cursor-pointer'
            }`}
          >
            {!isPhoneValid ? (
              <>
                <MessageCircle className="w-5 h-5 text-emerald-600" />
                <span>Enter WhatsApp Number First</span>
              </>
            ) : isVerifying ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin text-white" />
                <span>Verifying Bill Number...</span>
              </>
            ) : isBillBelowMinimum ? (
              <>
                <Ban className="w-5 h-5 text-rose-500" />
                <span>Bill Number Must Be 67800+</span>
              </>
            ) : isBillInvalidOrUsed ? (
              <>
                <Ban className="w-5 h-5 text-rose-500" />
                <span>Already Used - Cannot Proceed</span>
              </>
            ) : !trimmedBill ? (
              <>
                <Receipt className="w-5 h-5 text-fuchsia-400" />
                <span>Enter Reference / Bill Number</span>
              </>
            ) : (
              <>
                <span>Proceed to Bill Amount</span>
                <ArrowRight className="w-5 h-5" />
              </>
            )}
          </button>
        </form>
      </div>

      {/* QR Code Camera Scanner Modal */}
      {isScannerOpen && (
        <BarcodeScannerModal
          isOpen={isScannerOpen}
          onClose={() => setIsScannerOpen(false)}
          onScanSuccess={handleScanSuccess}
          title="Scan Bill QR Code (பில் QR ஸ்கேனர்)"
          subtitle="Point camera at the QR code on your printed receipt (பில்லில் உள்ள QR குறியீட்டை ஸ்கேன் செய்யவும்)"
          placeholder="Enter Bill Number manually (e.g. SS-BILL-7892)"
          isQRMode={true}
        />
      )}

      {/* Pay ₹2 Extra Scratch Unlock Modal */}
      <DailyLimitModal
        isOpen={isPayModalOpen}
        onClose={() => setIsPayModalOpen(false)}
        identifier={cleanPhone}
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

