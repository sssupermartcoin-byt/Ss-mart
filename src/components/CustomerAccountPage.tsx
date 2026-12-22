import React, { useState, useEffect, useRef } from 'react';
import { CustomerAccount, RedeemedBill, CashVoucher } from '../types';
import { CustomerWalletModal } from './CustomerWalletModal';
import { BillToEarnPointsModal } from './BillToEarnPointsModal';
import { WalletPage } from './WalletPage';
import { FestiveStatusCard } from './FestiveStatusCard';
import { NotificationModal } from './NotificationModal';
import { CustomerHistoryModal } from './CustomerHistoryModal';
import { CustomerGoogleReviewModal } from './CustomerGoogleReviewModal';
import { CustomerUnifiedProfileModal } from './CustomerUnifiedProfileModal';
import { BillToWinPage } from './BillToWinPage';
import { CustomerQRModal } from './CustomerQRModal';
import { QRCoinTransferModal } from './QRCoinTransferModal';
import { BarcodeScannerModal } from './common/BarcodeScannerModal';
import { parseReceiptDataFromQR } from './BillEntryStep';
import { compressImageFile } from '../utils/imageCompressor';
import { startCustomerHeartbeat, stopCustomerHeartbeat } from '../utils/customerBackupService';
import {
  getCashVouchers,
  convertPointsToCashVoucher,
  useCashVoucher,
  getCurrentCustomer,
  updateCustomerProfile,
  getPushNotifications,
  getDailyScratchStatus,
  getDailyScratchMaxAttemptsIST,
  parseMemberProfileFromQR,
  startCustomerTransferCloudSync,
  isAdminMasterPhone,
  type ScannedMemberProfile,
  type DailyScratchStatus
} from '../utils/prizeEngine';
import {
  Sparkles,
  User,
  Lock,
  Edit3,
  X,
  Wallet,
  QrCode,
  ScanLine,
  Share2,
  History,
  Trophy,
  Clock,
  LogOut,
  Camera,
  CheckCircle2,
  Receipt,
  Coins,
  Copy,
  Check,
  MessageCircle,
  ExternalLink
} from 'lucide-react';

interface CustomerAccountPageProps {
  customer: CustomerAccount;
  customerBills: RedeemedBill[];
  onStartScratchAndWin: (billNo?: string, amount?: number) => void;
  onOpenOnlineShopping?: (initialTab?: 'home' | 'catalogue' | 'orders' | 'sell' | 'profile') => void;
  onExitApp?: () => void;
  onLogout: () => void;
  onOpenAdmin?: () => void;
  onOpenLogin?: () => void;
  onUpdateCustomer: (updated: CustomerAccount) => void;
  initialOpenModal?: 'bill-to-points' | 'wallet' | 'profile' | 'scratch' | null;
  prefillBillNumber?: string;
  prefillBillAmount?: string;
}

export const CustomerAccountPage: React.FC<CustomerAccountPageProps> = ({
  customer,
  customerBills,
  onStartScratchAndWin,
  onOpenOnlineShopping,
  onLogout,
  onOpenAdmin,
  onUpdateCustomer,
  initialOpenModal,
  prefillBillNumber,
  prefillBillAmount
}) => {
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  const [dailyScratchStatus, setDailyScratchStatus] = useState<DailyScratchStatus | null>(null);
  const [isUpdatingPhoto, setIsUpdatingPhoto] = useState(false);

  // Modals matching sketch options & customer workflows
  const [isWalletComponentModalOpen, setIsWalletComponentModalOpen] = useState(false);
  const [isWalletModalOpen, setIsWalletModalOpen] = useState(false);
  const [isQRCodeModalOpen, setIsQRCodeModalOpen] = useState(false);
  const [isQRScannerOpen, setIsQRScannerOpen] = useState(false);
  const [scannedQRResult, setScannedQRResult] = useState<{
    raw: string;
    billNumber?: string;
    amount?: number;
  } | null>(null);
  const [scannedMemberProfile, setScannedMemberProfile] = useState<ScannedMemberProfile | null>(
    null
  );
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [copiedShareLink, setCopiedShareLink] = useState(false);

  const [isBillToWinPageOpen, setIsBillToWinPageOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [isBillToEarnModalOpen, setIsBillToEarnModalOpen] = useState(false);
  const [isNotificationModalOpen, setIsNotificationModalOpen] = useState(false);
  const [isGoogleReviewModalOpen, setIsGoogleReviewModalOpen] = useState(false);
  const [isUnifiedProfileModalOpen, setIsUnifiedProfileModalOpen] = useState(false);

  const [comingSoonFeature, setComingSoonFeature] = useState<{
    id: number;
    title: string;
    tamilTitle: string;
    description: string;
    tamilDescription: string;
    perks: string[];
  } | null>(null);

  const [cashVouchers, setCashVouchers] = useState<CashVoucher[]>([]);
  const [copiedVoucher, setCopiedVoucher] = useState<string | null>(null);
  const [claimNotice, setClaimNotice] = useState<string | null>(null);
  const [selectedStatusBill, setSelectedStatusBill] = useState<RedeemedBill | null>(null);

  const [scannedBillPrefill, setScannedBillPrefill] = useState<string>(prefillBillNumber || '');
  const [scannedAmtPrefill, setScannedAmtPrefill] = useState<string>(prefillBillAmount || '');

  // Keep heartbeat active for online indicator & real-time cloud wallet/transfer sync
  useEffect(() => {
    startCustomerHeartbeat(customer.whatsappNumber, customer.name);
    const stopTransferSync = startCustomerTransferCloudSync(
      customer.whatsappNumber,
      onUpdateCustomer
    );
    return () => {
      stopCustomerHeartbeat();
      stopTransferSync();
    };
  }, [customer.whatsappNumber, customer.name]);

  // Sync daily scratch quota (Mon-Sat: 3/day, Sunday: 4/day)
  useEffect(() => {
    const syncScratchQuota = () => {
      if (customer?.whatsappNumber && customer.whatsappNumber !== 'Guest') {
        getDailyScratchStatus(customer.whatsappNumber)
          .then(setDailyScratchStatus)
          .catch(() => {});
      }
    };
    syncScratchQuota();
    window.addEventListener('ss_daily_scratch_updated', syncScratchQuota);
    window.addEventListener('storage', syncScratchQuota);
    window.addEventListener('focus', syncScratchQuota);
    return () => {
      window.removeEventListener('ss_daily_scratch_updated', syncScratchQuota);
      window.removeEventListener('storage', syncScratchQuota);
      window.removeEventListener('focus', syncScratchQuota);
    };
  }, [customer.whatsappNumber, customerBills.length]);

  // Auto-open requested modal if passed from notification / external navigation
  useEffect(() => {
    if (initialOpenModal === 'bill-to-points') {
      setIsBillToEarnModalOpen(true);
    } else if (initialOpenModal === 'wallet') {
      setIsWalletComponentModalOpen(true);
    } else if (initialOpenModal === 'profile') {
      setIsUnifiedProfileModalOpen(true);
    } else if (initialOpenModal === 'scratch') {
      onStartScratchAndWin();
    }
  }, [initialOpenModal]);

  const refreshCashVouchers = () => {
    setCashVouchers(getCashVouchers(customer.whatsappNumber));
  };

  useEffect(() => {
    refreshCashVouchers();
  }, [customer.whatsappNumber, customer.points]);

  // Handle Customer Circular Photo Upload
  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUpdatingPhoto(true);
    try {
      const compressed = await compressImageFile(file, 360, 0.82);
      const res = updateCustomerProfile(customer.whatsappNumber, {
        profilePhoto: compressed.dataUrl
      });
      if (res.success && res.account) {
        onUpdateCustomer(res.account);
      }
    } catch {
      // ignore compression error
    } finally {
      setIsUpdatingPhoto(false);
      if (e.target) e.target.value = '';
    }
  };

  // Handle Share button (native Web Share if available, otherwise clean Share sheet)
  const handleShareApp = async () => {
    const shareUrl = 'https://sssmart.in';
    const shareText = `SS Super Market (sssmart.in) - Shop & win instant scratch prizes and mega Bill to Win rewards!`;

    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: 'SS Super Market · sssmart.in',
          text: shareText,
          url: shareUrl
        });
        return;
      } catch {
        // User cancelled or share unsupported in iframe -> open share dialog
      }
    }
    setIsShareModalOpen(true);
  };

  const handleCopyShareLink = () => {
    navigator.clipboard?.writeText('https://sssmart.in');
    setCopiedShareLink(true);
    setTimeout(() => setCopiedShareLink(false), 2000);
  };

  const handleQRScanSuccess = (rawCode: string) => {
    setIsQRScannerOpen(false);
    const memberMatch = parseMemberProfileFromQR(rawCode);
    if (memberMatch.isMemberQR) {
      setScannedQRResult(null);
      setScannedMemberProfile(memberMatch);
      return;
    }

    const parsed = parseReceiptDataFromQR(rawCode);
    setScannedMemberProfile(null);
    setScannedQRResult({
      raw: rawCode,
      billNumber: parsed.billNumber || undefined,
      amount: parsed.amount
    });
  };

  const handleQuickClaimCash = (pointsToRedeem: number = 1000) => {
    setClaimNotice(null);
    if ((customer.points || 0) < pointsToRedeem) {
      setIsWalletModalOpen(true);
      return;
    }

    const res = convertPointsToCashVoucher(customer.whatsappNumber, pointsToRedeem);
    if (res.success && res.voucher) {
      const updated = getCurrentCustomer() || { ...customer, points: res.remainingPoints || 0 };
      onUpdateCustomer(updated);
      refreshCashVouchers();
      setClaimNotice(
        `₹${res.voucher.cashAmount} Cash Discount Voucher claimed! Code: ${res.voucher.code}`
      );
      setTimeout(() => setClaimNotice(null), 5000);
    } else {
      alert(res.error || 'Failed to claim cash voucher');
    }
  };

  const handleUseCashVoucherAtCounter = (code: string) => {
    if (confirm(`Mark Cash Voucher ${code} as USED? (One-Time Use Only)`)) {
      const res = useCashVoucher(code);
      if (res.success) {
        refreshCashVouchers();
        setClaimNotice(`Cash voucher ${code} marked as USED.`);
        setTimeout(() => setClaimNotice(null), 4000);
      } else {
        alert(res.error || 'Failed to use voucher');
      }
    }
  };

  const handleSendCashVoucherWhatsApp = (v: CashVoucher) => {
    const text = encodeURIComponent(
      `SS Super Market Cash Discount Voucher\n\n` +
        `Cash Discount: ₹${v.cashAmount}.00\n` +
        `Voucher Code: ${v.code}\n` +
        `Customer Mobile: +91 ${customer.whatsappNumber}\n` +
        `Store: sssmart.in | Care: 72993 99199`
    );
    window.open(`https://wa.me/917299399199?text=${text}`, '_blank');
  };

  const handleCopyVoucherCode = (code: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedVoucher(code);
    setTimeout(() => setCopiedVoucher(null), 2000);
  };

  const handleOpenCashVoucherStatus = (v: CashVoucher) => {
    const dummyBill: RedeemedBill = {
      billNumber: v.code,
      billAmount: (v.pointsRedeemed / 5) * 100,
      redeemedAt: v.createdAt,
      customerPhone: customer.whatsappNumber,
      claimed: v.status === 'used',
      prize: {
        id: v.code,
        name: `₹${v.cashAmount} Cash Discount Voucher`,
        category: 'Cash Voucher',
        tag: 'CASH VOUCHER',
        description: `₹${v.cashAmount} Cash Discount Voucher redeemed using ${v.pointsRedeemed} SS Coins.`,
        minAmount: 0,
        maxAmount: 100000,
        iconName: 'Coins'
      }
    };
    setSelectedStatusBill(dummyBill);
  };

  const handleSendToWhatsApp = (bill: RedeemedBill) => {
    const voucherToken = `SS-${bill.billNumber}-${bill.prize.id.slice(0, 4).toUpperCase()}`;
    const text = encodeURIComponent(
      `SS Super Market Prize Claim\n\n` +
        `Prize Won: ${bill.prize.name}\n` +
        `Bill No: ${bill.billNumber}\n` +
        `Bill Amount: ₹${bill.billAmount.toFixed(2)}\n` +
        `Customer Phone: +91 ${customer.whatsappNumber}\n` +
        `Voucher Token: ${voucherToken}\n` +
        `Store: sssmart.in | Support: 7299399199`
    );
    window.open(`https://wa.me/917299399199?text=${text}`, '_blank');
  };

  const handleOpenComingSoon = (slot: 1 | 2) => {
    if (slot === 1) {
      setComingSoonFeature({
        id: 1,
        title: 'Online Grocery Store',
        tamilTitle: 'ஆன்லைன் மளிகை ஸ்டோர்',
        description:
          'Browse groceries and daily essentials from SS Super Market online with doorstep delivery.',
        tamilDescription: 'வீட்டு வாசலில் நேரடி டெலிவரியுடன் ஆன்லைன் மளிகை சாமான்கள்.',
        perks: [
          'Fresh groceries & household essentials',
          'Express home delivery from Valapady store',
          'Pay with cash, UPI, or SS Coins'
        ]
      });
    } else {
      setComingSoonFeature({
        id: 2,
        title: 'Play & Earn',
        tamilTitle: 'விளையாடி SS Coins வெல்லுங்கள்',
        description:
          'Weekly interactive challenges and bonus SS Coin rewards launching soon for SS Super Market members.',
        tamilDescription: 'வாராந்திர விளையாட்டுகள் மற்றும் போனஸ் SS Coin சலுகைகள் விரைவில்.',
        perks: [
          'Daily bonus SS Coins for loyal shoppers',
          'Festival special prize draws',
          'Instant SS Coin wallet credit'
        ]
      });
    }
  };

  const maxToday = dailyScratchStatus?.maxDailyAttempts ?? getDailyScratchMaxAttemptsIST();
  const attemptsUsed = dailyScratchStatus?.attemptsToday ?? 0;
  const remainingToday = Math.max(0, maxToday - attemptsUsed);
  const isScratchFrozen = Boolean(dailyScratchStatus?.isLimitReached);
  const cashValue = (((customer.points || 0) / 1000) * 100).toFixed(0);

  return (
    <div className="w-full max-w-5xl 2xl:max-w-6xl mx-auto space-y-6 text-slate-900 animate-fadeIn">
      {/* 1. PROFILE HEADER BAND (Circular Photo + Name + Phone number) */}
      <section
        aria-label="Customer Profile Summary"
        className="bg-white rounded-3xl border border-slate-200/90 p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs"
      >
        <div className="flex items-center gap-4 min-w-0">
          {/* Circular Photo */}
          <div className="relative shrink-0">
            <input
              ref={photoInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoUpload}
              className="hidden"
              aria-label="Upload profile photo"
            />
            <button
              type="button"
              onClick={() => photoInputRef.current?.click()}
              disabled={isUpdatingPhoto}
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-slate-100 hover:bg-slate-200 border-2 border-slate-200 overflow-hidden flex items-center justify-center transition-colors cursor-pointer relative group"
              title="Tap to change photo"
              aria-label="Change profile photo"
            >
              {customer.profilePhoto ? (
                <img
                  src={customer.profilePhoto}
                  alt={customer.name || 'Customer photo'}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="flex flex-col items-center justify-center text-slate-500">
                  <User className="w-6 h-6 sm:w-7 sm:h-7" />
                  <span className="text-[10px] font-bold mt-0.5">Photo</span>
                </div>
              )}
              <span className="absolute inset-0 bg-slate-900/35 text-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <Camera className="w-5 h-5" />
              </span>
            </button>
          </div>

          {/* Name & Phone Number */}
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2 min-w-0">
              <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight truncate">
                {customer.name || 'SS Member'}
              </h2>
              <button
                type="button"
                onClick={() => setIsUnifiedProfileModalOpen(true)}
                className="min-w-[32px] min-h-[32px] rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                title="Edit Name & Profile"
                aria-label="Edit Name and Profile"
              >
                <Edit3 className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm font-mono font-semibold text-slate-600 tabular-nums">
              +91 {customer.whatsappNumber}
            </p>
            <div className="flex items-center gap-2 text-xs text-slate-500 font-medium sm:hidden">
              <span className="font-mono font-bold text-[#E6007E] tabular-nums">
                {(customer.points || 0).toLocaleString()} SS Coins
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">₹{cashValue} Value</span>
            </div>
          </div>
        </div>

        {/* Desktop Wallet Balance Readout (unboxed clean typography) */}
        <div className="hidden sm:flex items-center gap-6 shrink-0 border-l border-slate-200 pl-6">
          <div className="text-right">
            <span className="text-xs text-slate-500 font-medium block">SS Coin Balance</span>
            <span className="text-xl font-black font-mono text-slate-900 tabular-nums">
              {(customer.points || 0).toLocaleString()} SS Coins
            </span>
          </div>
          <div className="text-right">
            <span className="text-xs text-slate-500 font-medium block">Cash Value</span>
            <span className="text-xl font-black font-mono text-[#E6007E] tabular-nums">
              ₹{cashValue}
            </span>
          </div>
        </div>
      </section>

      {claimNotice && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2 animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{claimNotice}</span>
        </div>
      )}

      {/* 2. ROW 1 — 4 UTILITY TILES (Wallet · QR code · QR Scan · Share) */}
      <section aria-label="Quick Actions" className="grid grid-cols-4 gap-2 sm:gap-4">
        <button
          type="button"
          id="btn-tile-wallet"
          onClick={() => setIsWalletComponentModalOpen(true)}
          className="min-h-[82px] sm:min-h-[96px] p-2.5 sm:p-4 rounded-2xl bg-white hover:bg-slate-50 border border-slate-200/90 hover:border-slate-300 flex flex-col items-center justify-center gap-2 text-slate-800 transition-all cursor-pointer active:scale-[0.98]"
        >
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
            <Wallet className="w-5 h-5" />
          </div>
          <span className="text-xs sm:text-sm font-bold text-slate-900 whitespace-nowrap">
            Wallet
          </span>
        </button>

        <button
          type="button"
          id="btn-tile-qr-code"
          onClick={() => setIsQRCodeModalOpen(true)}
          className="min-h-[82px] sm:min-h-[96px] p-2.5 sm:p-4 rounded-2xl bg-white hover:bg-slate-50 border border-slate-200/90 hover:border-slate-300 flex flex-col items-center justify-center gap-2 text-slate-800 transition-all cursor-pointer active:scale-[0.98]"
        >
          <div className="w-10 h-10 rounded-xl bg-pink-50 text-[#E6007E] flex items-center justify-center shrink-0">
            <QrCode className="w-5 h-5" />
          </div>
          <span className="text-xs sm:text-sm font-bold text-slate-900 whitespace-nowrap">
            QR code
          </span>
        </button>

        <button
          type="button"
          id="btn-tile-qr-scan"
          onClick={() => setIsQRScannerOpen(true)}
          className="min-h-[82px] sm:min-h-[96px] p-2.5 sm:p-4 rounded-2xl bg-white hover:bg-slate-50 border border-slate-200/90 hover:border-slate-300 flex flex-col items-center justify-center gap-2 text-slate-800 transition-all cursor-pointer active:scale-[0.98]"
        >
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
            <ScanLine className="w-5 h-5" />
          </div>
          <span className="text-xs sm:text-sm font-bold text-slate-900 whitespace-nowrap">
            QR Scan
          </span>
        </button>

        <button
          type="button"
          id="btn-tile-share"
          onClick={handleShareApp}
          className="min-h-[82px] sm:min-h-[96px] p-2.5 sm:p-4 rounded-2xl bg-white hover:bg-slate-50 border border-slate-200/90 hover:border-slate-300 flex flex-col items-center justify-center gap-2 text-slate-800 transition-all cursor-pointer active:scale-[0.98]"
        >
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <Share2 className="w-5 h-5" />
          </div>
          <span className="text-xs sm:text-sm font-bold text-slate-900 whitespace-nowrap">
            Share
          </span>
        </button>
      </section>

      {/* 3. PRIMARY & SECONDARY ACTION CARDS (Row 2: 3 Cards | Row 3: 2 Cards) */}
      <section aria-label="Rewards and Services" className="grid grid-cols-3 gap-2.5 sm:gap-5">
        {/* ROW 2 - CARD 1: Scratch Card */}
        <button
          type="button"
          id="btn-option-scratch-card"
          onClick={() => onStartScratchAndWin()}
          className={`min-h-[124px] sm:min-h-[164px] p-3 sm:p-6 rounded-2xl sm:rounded-3xl flex flex-col items-center justify-center text-center gap-2 transition-all cursor-pointer active:scale-[0.98] ${
            isScratchFrozen
              ? 'bg-slate-900 hover:bg-slate-800 text-white border border-slate-800'
              : 'bg-[#E6007E] hover:bg-[#c8006e] text-white shadow-sm'
          }`}
        >
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
            {isScratchFrozen ? (
              <Lock className="w-5 h-5 sm:w-6 sm:h-6 text-amber-300" />
            ) : (
              <Sparkles className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
            )}
          </div>
          <div className="space-y-0.5 min-w-0 w-full">
            <h3 className="text-xs sm:text-base font-black leading-tight text-balance">
              Scratch Card
            </h3>
            <p className="text-[11px] sm:text-xs font-medium text-white/85 truncate tabular-nums">
              {isScratchFrozen
                ? `Pay ₹2 (${attemptsUsed}/${maxToday})`
                : `${remainingToday}/${maxToday} left`}
            </p>
          </div>
        </button>

        {/* ROW 2 - CARD 2: Bill to Win */}
        <button
          type="button"
          id="btn-option-bill-to-win"
          onClick={() => setIsBillToWinPageOpen(true)}
          className="min-h-[124px] sm:min-h-[164px] p-3 sm:p-6 rounded-2xl sm:rounded-3xl bg-slate-900 hover:bg-slate-800 text-white border border-slate-800 flex flex-col items-center justify-center text-center gap-2 transition-all cursor-pointer active:scale-[0.98]"
        >
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
            <Trophy className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div className="space-y-0.5 min-w-0 w-full">
            <h3 className="text-xs sm:text-base font-black leading-tight text-balance">
              Bill to Win
            </h3>
            <p className="text-[11px] sm:text-xs font-medium text-amber-300 truncate tabular-nums">
              0 – 4 Lakhs
            </p>
          </div>
        </button>

        {/* ROW 2 - CARD 3: Coming Soon */}
        <button
          type="button"
          id="btn-option-coming-soon-1"
          onClick={() => handleOpenComingSoon(1)}
          className="min-h-[124px] sm:min-h-[164px] p-3 sm:p-6 rounded-2xl sm:rounded-3xl bg-white hover:bg-slate-50 border border-slate-200/90 hover:border-slate-300 text-slate-800 flex flex-col items-center justify-center text-center gap-2 transition-all cursor-pointer active:scale-[0.98]"
        >
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div className="space-y-0.5 min-w-0 w-full">
            <h3 className="text-xs sm:text-base font-black leading-tight text-slate-900 text-balance">
              Coming Soon
            </h3>
            <p className="text-[11px] sm:text-xs font-medium text-slate-500 truncate">
              Online Store
            </p>
          </div>
        </button>

        {/* ROW 3 - CARD 1: History */}
        <button
          type="button"
          id="btn-option-history"
          onClick={() => setIsHistoryModalOpen(true)}
          className="min-h-[124px] sm:min-h-[164px] p-3 sm:p-6 rounded-2xl sm:rounded-3xl bg-white hover:bg-slate-50 border border-slate-200/90 hover:border-slate-300 text-slate-800 flex flex-col items-center justify-center text-center gap-2 transition-all cursor-pointer active:scale-[0.98]"
        >
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
            <History className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div className="space-y-0.5 min-w-0 w-full">
            <h3 className="text-xs sm:text-base font-black leading-tight text-slate-900 text-balance">
              History
            </h3>
            <p className="text-[11px] sm:text-xs font-medium text-slate-500 truncate tabular-nums">
              {customerBills.length} {customerBills.length === 1 ? 'bill' : 'bills'}
            </p>
          </div>
        </button>

        {/* ROW 3 - CARD 2: Coming Soon */}
        <button
          type="button"
          id="btn-option-coming-soon-2"
          onClick={() => handleOpenComingSoon(2)}
          className="min-h-[124px] sm:min-h-[164px] p-3 sm:p-6 rounded-2xl sm:rounded-3xl bg-white hover:bg-slate-50 border border-slate-200/90 hover:border-slate-300 text-slate-800 flex flex-col items-center justify-center text-center gap-2 transition-all cursor-pointer active:scale-[0.98]"
        >
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
            <Coins className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div className="space-y-0.5 min-w-0 w-full">
            <h3 className="text-xs sm:text-base font-black leading-tight text-slate-900 text-balance">
              Coming Soon
            </h3>
            <p className="text-[11px] sm:text-xs font-medium text-slate-500 truncate">
              Play &amp; Earn
            </p>
          </div>
        </button>
      </section>

      {/* 4. BOTTOM ACTION ROW (Log out on Bottom Right matching sketch) */}
      <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4 text-xs text-slate-500">
            <button
            type="button"
            id="btn-option-bill-earn"
            onClick={() => setIsBillToEarnModalOpen(true)}
            className="min-h-[40px] font-semibold text-slate-600 hover:text-[#E6007E] hover:underline cursor-pointer whitespace-nowrap"
          >
            Bill to Claim SS Coin
          </button>
          <button
            type="button"
            id="btn-option-unified-profile"
            onClick={() => setIsUnifiedProfileModalOpen(true)}
            className="min-h-[40px] font-semibold text-slate-600 hover:text-[#E6007E] hover:underline cursor-pointer whitespace-nowrap"
          >
            Edit Profile
          </button>
          {onOpenAdmin && (
            <button
              type="button"
              id="btn-customer-open-admin-icon"
              onClick={onOpenAdmin}
              className={
                isAdminMasterPhone(customer.whatsappNumber)
                  ? 'min-h-[40px] px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 border border-slate-900 flex items-center justify-center gap-1.5 font-bold text-xs transition-colors cursor-pointer whitespace-nowrap'
                  : 'w-8 h-8 rounded-lg bg-white hover:bg-slate-100 text-slate-400 hover:text-slate-700 border border-slate-200 flex items-center justify-center transition-colors cursor-pointer'
              }
              title={
                isAdminMasterPhone(customer.whatsappNumber)
                  ? 'Open Full Admin Console'
                  : 'Admin Login Portal'
              }
              aria-label={
                isAdminMasterPhone(customer.whatsappNumber)
                  ? 'Open Full Admin Console'
                  : 'Admin Login Portal'
              }
            >
              <Lock className="w-3.5 h-3.5 shrink-0" />
              {isAdminMasterPhone(customer.whatsappNumber) && <span>Full Admin Console</span>}
            </button>
          )}
        </div>

        <button
          type="button"
          id="btn-customer-logout"
          onClick={onLogout}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 font-bold text-xs flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Log out</span>
        </button>
      </div>

      {/* ================= MODALS & DIALOGS ================= */}

      {/* Member QR Code Modal */}
      <CustomerQRModal
        isOpen={isQRCodeModalOpen}
        onClose={() => setIsQRCodeModalOpen(false)}
        customer={customer}
      />

      {/* QR Scanner Modal (Scan-Only Camera Mode) */}
      <BarcodeScannerModal
        isOpen={isQRScannerOpen}
        onClose={() => setIsQRScannerOpen(false)}
        onScanSuccess={handleQRScanSuccess}
        title="QR Scanner"
        subtitle="Point camera at QR code to scan"
        isQRMode={true}
        scanOnly={true}
      />

      {/* Scanned Member QR Coin Transfer Modal (Send to Wallet vs Send to Bill to Win + PIN) */}
      <QRCoinTransferModal
        isOpen={Boolean(scannedMemberProfile)}
        onClose={() => setScannedMemberProfile(null)}
        sender={customer}
        scannedMember={scannedMemberProfile}
        onUpdateSender={(updated) => {
          onUpdateCustomer(updated);
          refreshCashVouchers();
        }}
        onRescanQR={() => setIsQRScannerOpen(true)}
      />

      {/* Scanned QR Result Action Sheet */}
      {scannedQRResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-sm w-full p-6 space-y-4 text-left relative">
            <button
              type="button"
              onClick={() => setScannedQRResult(null)}
              className="absolute top-4 right-4 min-w-[36px] min-h-[36px] rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">QR Scanned</h3>
                <p className="text-xs text-slate-500">Choose where to apply this code</p>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono break-all text-slate-800">
              {scannedQRResult.billNumber ? `Bill #${scannedQRResult.billNumber}` : scannedQRResult.raw}
              {scannedQRResult.amount ? ` · ₹${scannedQRResult.amount}` : ''}
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  const billNo = scannedQRResult.billNumber || scannedQRResult.raw;
                  const amt = scannedQRResult.amount;
                  setScannedQRResult(null);
                  onStartScratchAndWin(billNo, amt);
                }}
                className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-[#E6007E] hover:bg-[#c8006e] text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>Use in Scratch Card</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const billNo = scannedQRResult.billNumber || scannedQRResult.raw;
                  const amt = scannedQRResult.amount;
                  setScannedBillPrefill(billNo);
                  if (amt) setScannedAmtPrefill(String(amt));
                  setScannedQRResult(null);
                  setIsBillToEarnModalOpen(true);
                }}
                className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Receipt className="w-4 h-4" />
                <span>Use in Bill to Claim SS Coin</span>
              </button>

              {scannedQRResult.raw.startsWith('http') && (
                <a
                  href={scannedQRResult.raw}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center justify-center gap-2"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Open Link</span>
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Share Sheet Fallback Modal */}
      {isShareModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-sm w-full p-6 space-y-4 text-left relative">
            <button
              type="button"
              onClick={() => setIsShareModalOpen(false)}
              className="absolute top-4 right-4 min-w-[36px] min-h-[36px] rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="space-y-1">
              <h3 className="text-base font-black text-slate-900">Share sssmart.in</h3>
              <p className="text-xs text-slate-500">
                Invite friends &amp; family to SS Super Market Rewards
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-700 truncate">
              https://sssmart.in
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleCopyShareLink}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {copiedShareLink ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                <span>{copiedShareLink ? 'Copied' : 'Copy Link'}</span>
              </button>

              <a
                href={`https://wa.me/?text=${encodeURIComponent(
                  'Join SS Super Market (https://sssmart.in) to scratch bills, earn SS Coins, and win prizes!'
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      )}

      {/* History Modal */}
      <CustomerHistoryModal
        isOpen={isHistoryModalOpen}
        onClose={() => setIsHistoryModalOpen(false)}
        customer={customer}
        customerBills={customerBills}
        cashVouchers={cashVouchers}
        onClaimCash={handleQuickClaimCash}
        onUseVoucher={handleUseCashVoucherAtCounter}
        onOpenStatusModal={(bill) => setSelectedStatusBill(bill)}
        onOpenCashVoucherStatus={handleOpenCashVoucherStatus}
        copiedVoucher={copiedVoucher}
        onCopyVoucher={handleCopyVoucherCode}
        onSendToWhatsApp={handleSendToWhatsApp}
        onSendCashVoucherWhatsApp={handleSendCashVoucherWhatsApp}
        onStartScratchAndWin={onStartScratchAndWin}
      />

      {/* Coming Soon Info Modal */}
      {comingSoonFeature && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl p-6 sm:p-8 max-w-md w-full text-center space-y-4 relative">
            <button
              type="button"
              onClick={() => setComingSoonFeature(null)}
              className="absolute top-4 right-4 min-w-[36px] min-h-[36px] text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-700 flex items-center justify-center mx-auto">
              <Clock className="w-7 h-7" />
            </div>

            <div className="space-y-1">
              <p className="text-xs font-bold text-[#E6007E]">Coming Soon</p>
              <h3 className="text-xl font-black text-slate-900">{comingSoonFeature.title}</h3>
              <p className="text-xs text-slate-500 font-semibold">{comingSoonFeature.tamilTitle}</p>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-3.5 rounded-2xl border border-slate-200/80 text-left">
              {comingSoonFeature.description}
            </p>

            <div className="space-y-1.5 text-left text-xs">
              {comingSoonFeature.perks.map((perk, i) => (
                <div key={i} className="flex items-center gap-2 text-slate-600">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>{perk}</span>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setComingSoonFeature(null)}
              className="w-full min-h-[44px] py-2.5 px-6 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition-colors cursor-pointer"
            >
              Back to Home
            </button>
          </div>
        </div>
      )}

      {/* Bill to Win Full-Screen Page */}
      <BillToWinPage
        isOpen={isBillToWinPageOpen}
        onClose={() => setIsBillToWinPageOpen(false)}
        customer={customer}
        onUpdateCustomer={onUpdateCustomer}
      />

      {/* Dedicated Separate Full-Screen SS Coin Wallet Page */}
      <WalletPage
        isOpen={isWalletComponentModalOpen}
        onClose={() => {
          setIsWalletComponentModalOpen(false);
          refreshCashVouchers();
        }}
        customer={customer}
        onUpdateCustomer={(updated) => {
          onUpdateCustomer(updated);
          refreshCashVouchers();
        }}
      />

      {/* Customer Cash Voucher Modal */}
      <CustomerWalletModal
        isOpen={isWalletModalOpen}
        onClose={() => {
          setIsWalletModalOpen(false);
          refreshCashVouchers();
        }}
        customer={customer}
        onUpdateCustomer={(updated) => {
          onUpdateCustomer(updated);
          refreshCashVouchers();
        }}
        onOpenBillToEarn={() => setIsBillToEarnModalOpen(true)}
      />

      {/* Bill to Earn Points Modal */}
      <BillToEarnPointsModal
        isOpen={isBillToEarnModalOpen}
        onClose={() => {
          setIsBillToEarnModalOpen(false);
          refreshCashVouchers();
        }}
        customer={customer}
        initialBillNumber={scannedBillPrefill}
        initialBillAmount={scannedAmtPrefill}
        onPointsUpdated={(updated) => {
          onUpdateCustomer(updated);
          refreshCashVouchers();
        }}
      />

      {/* WhatsApp Status Modal for Won Gift / Voucher */}
      {selectedStatusBill && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/75 backdrop-blur-xs animate-fadeIn overflow-y-auto">
          <div className="relative bg-white rounded-3xl border border-slate-200 shadow-2xl p-4 sm:p-6 max-w-2xl w-full my-auto space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-black text-slate-900">Put on WhatsApp Status</h3>
              <button
                type="button"
                onClick={() => setSelectedStatusBill(null)}
                className="min-w-[36px] min-h-[36px] rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-700 flex items-center justify-center cursor-pointer"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <FestiveStatusCard
              redeemedBill={selectedStatusBill}
              customerPhone={customer.whatsappNumber}
              storeWhatsApp="7299399199"
            />
          </div>
        </div>
      )}

      {/* Push Notifications Modal */}
      <NotificationModal
        isOpen={isNotificationModalOpen}
        onClose={() => setIsNotificationModalOpen(false)}
        customerPhone={customer.whatsappNumber}
        onNavigate={(action) => {
          if (action === 'scratch_and_win') onStartScratchAndWin();
          else if (action === 'bill_to_points') setIsBillToEarnModalOpen(true);
          else if (action === 'account_hub') setIsWalletComponentModalOpen(true);
        }}
      />

      {/* Google Review Modal */}
      <CustomerGoogleReviewModal
        isOpen={isGoogleReviewModalOpen}
        onClose={() => setIsGoogleReviewModalOpen(false)}
        customerPhone={customer.whatsappNumber}
        customerName={customer.name}
        onReviewSubmitted={() => {
          const updated = getCurrentCustomer();
          if (updated) onUpdateCustomer(updated);
        }}
      />

      {/* Unified Profile Modal */}
      <CustomerUnifiedProfileModal
        isOpen={isUnifiedProfileModalOpen}
        onClose={() => setIsUnifiedProfileModalOpen(false)}
        customer={customer}
        customerBills={customerBills}
        onUpdateCustomer={(updated) => {
          onUpdateCustomer(updated);
        }}
        onLogout={onLogout}
        onOpenOnlineShopping={onOpenOnlineShopping}
        onOpenGoogleReview={() => {
          setIsUnifiedProfileModalOpen(false);
          setIsGoogleReviewModalOpen(true);
        }}
      />
    </div>
  );
};
