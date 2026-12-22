import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import confetti from 'canvas-confetti';
import { CustomerAccount } from '../types';
import {
  BUILD_TO_WIN_PRIZE_TIERS,
  BuildToWinEntry,
  BillToWinLevelStatus,
  BillToWinCompletedLevel,
  getBuildToWinEntries,
  getBillToWinLevelStatus,
  addBuildToWinEntry,
  sendSSCoinsToBillToWin,
  claimBillToWinLevel,
  checkBillStatusAnywhere,
  isBillAlreadyRedeemed,
  verifyBillNotUsedOnServer,
  validateMinimumBillNumber,
  getActiveStartingBillNumber
} from '../utils/prizeEngine';
import { compressImageFile } from '../utils/imageCompressor';
import { soundEffects } from '../utils/audioEffects';
import { SSLogo } from './SSLogo';
import {
  ArrowLeft,
  Wifi,
  Eye,
  EyeOff,
  Camera,
  Image as ImageIcon,
  MessageCircle,
  Trophy,
  Gift,
  CheckCircle2,
  AlertCircle,
  Trash2,
  Share2,
  Receipt,
  Clock,
  Lock,
  Coins,
  Wallet
} from 'lucide-react';

interface BillToWinPageProps {
  isOpen: boolean;
  onClose: () => void;
  customer: CustomerAccount;
  onUpdateCustomer?: (updated: CustomerAccount) => void;
}

const STORE_WHATSAPP_NUMBER = '917299399199';

export const BillToWinPage: React.FC<BillToWinPageProps> = ({
  isOpen,
  onClose,
  customer,
  onUpdateCustomer
}) => {
  const [showFullPhone, setShowFullPhone] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [walletCoinInput, setWalletCoinInput] = useState('');
  const [walletMoveError, setWalletMoveError] = useState<string | null>(null);
  const [walletMoveSuccess, setWalletMoveSuccess] = useState<string | null>(null);

  const [entries, setEntries] = useState<BuildToWinEntry[]>(() =>
    getBuildToWinEntries(customer.whatsappNumber)
  );
  const [levelStatus, setLevelStatus] = useState<BillToWinLevelStatus>(() =>
    getBillToWinLevelStatus(customer.whatsappNumber)
  );

  // Full customer & bill details form state for WhatsApp (7299399199)
  const [senderName, setSenderName] = useState<string>(() => customer.name || '');
  const [senderPhone, setSenderPhone] = useState<string>(() => customer.whatsappNumber || '');
  const [purchaseDate, setPurchaseDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [billAmountInput, setBillAmountInput] = useState('');
  const [billNumberInput, setBillNumberInput] = useState('');
  const [billDetailsInput, setBillDetailsInput] = useState('');

  const [billPhotoDataUrl, setBillPhotoDataUrl] = useState<string | null>(null);
  const [billPhotoFile, setBillPhotoFile] = useState<File | null>(null);
  const [billPhotoName, setBillPhotoName] = useState<string | null>(null);
  const [isProcessingPhoto, setIsProcessingPhoto] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [recentClaim, setRecentClaim] = useState<BillToWinCompletedLevel | null>(null);
  const [isVerifyingBill, setIsVerifyingBill] = useState(false);
  const [serverBillError, setServerBillError] = useState<string | null>(null);

  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  const refreshData = () => {
    setEntries(getBuildToWinEntries(customer.whatsappNumber));
    setLevelStatus(getBillToWinLevelStatus(customer.whatsappNumber));
  };

  useEffect(() => {
    if (isOpen) {
      refreshData();
      setFormError(null);
      setSenderName(customer.name || '');
      setSenderPhone(customer.whatsappNumber || '');
    }
  }, [isOpen, customer.whatsappNumber, customer.name]);

  useEffect(() => {
    const handleSync = () => refreshData();
    window.addEventListener('ss_build_to_win_updated', handleSync);
    return () => window.removeEventListener('ss_build_to_win_updated', handleSync);
  }, [customer.whatsappNumber]);

  const activeMinBill = getActiveStartingBillNumber();
  const trimmedBillNo = billNumberInput.trim().toUpperCase();
  const billMinValidation = trimmedBillNo.length >= 1 ? validateMinimumBillNumber(trimmedBillNo, activeMinBill) : { isValid: true, numericVal: 0 };
  const isBillBelowMinimum = trimmedBillNo.length >= 1 && !billMinValidation.isValid;
  const localBillStatus = trimmedBillNo.length >= 3 && billMinValidation.isValid ? checkBillStatusAnywhere(trimmedBillNo) : { isUsed: false };
  const localRedeemedFallback = trimmedBillNo.length >= 3 && billMinValidation.isValid ? isBillAlreadyRedeemed(trimmedBillNo) : null;
  const activeBillUsedMessage =
    (isBillBelowMinimum ? (billMinValidation.message || `பில் எண் ${activeMinBill} அல்லது அதற்கு மேல் இருக்க வேண்டும்.`) : null) ||
    (localBillStatus.isUsed ? localBillStatus.message : null) ||
    (localRedeemedFallback ? localRedeemedFallback.prize.description : null) ||
    serverBillError;

  useEffect(() => {
    setServerBillError(null);
    if (!trimmedBillNo || trimmedBillNo.length < 3 || isBillBelowMinimum || localBillStatus.isUsed || localRedeemedFallback) {
      setIsVerifyingBill(false);
      return;
    }

    let cancelled = false;
    setIsVerifyingBill(true);
    const timer = setTimeout(() => {
      verifyBillNotUsedOnServer(trimmedBillNo)
        .then((res) => {
          if (!cancelled && res.isUsed) {
            setServerBillError(
              res.message ||
                `பில் எண் #${trimmedBillNo} ஏற்கனவே பயன்படுத்தப்பட்டுவிட்டது! ஒரு பில் ஒரு முறை மட்டுமே பயன்படுத்த முடியும்.`
            );
          }
        })
        .catch(() => {})
        .finally(() => {
          if (!cancelled) setIsVerifyingBill(false);
        });
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [trimmedBillNo, localBillStatus.isUsed, Boolean(localRedeemedFallback)]);

  if (!isOpen) return null;

  const {
    totalUploaded,
    activeBalance,
    currentLevelNumber,
    currentLevel,
    completedLevels,
    isReadyToClaim,
    isAllCompleted
  } = levelStatus;

  const completedMap = new Map<number, BillToWinCompletedLevel>(
    completedLevels.map((c) => [c.level, c])
  );

  const levelTarget = currentLevel.targetAmount || 1;
  const levelProgressPercent = currentLevel.isComingSoon
    ? 0
    : Math.min(100, Math.max(0, (activeBalance / levelTarget) * 100));
  const remainingForCurrentLevel = Math.max(0, levelTarget - activeBalance);

  const handlePhotoSelected = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFormError('தயவுசெய்து சரியான பில் புகைப்படத்தைத் தேர்ந்தெடுக்கவும் (Please select a valid image).');
      return;
    }

    setFormError(null);
    setIsProcessingPhoto(true);
    setBillPhotoFile(file);
    setBillPhotoName(file.name);

    try {
      const compressed = await compressImageFile(file, 1000, 0.78);
      setBillPhotoDataUrl(compressed.dataUrl);
    } catch {
      const reader = new FileReader();
      reader.onload = (ev) => {
        setBillPhotoDataUrl((ev.target?.result as string) || null);
      };
      reader.readAsDataURL(file);
    } finally {
      setIsProcessingPhoto(false);
    }
  };

  const buildWhatsAppText = (entry: BuildToWinEntry, updatedStatus: BillToWinLevelStatus) => {
    const lvlTarget = updatedStatus.currentLevel.targetAmount || 1;
    const pct = Math.min(100, (updatedStatus.activeBalance / lvlTarget) * 100).toFixed(1);
    const formattedDate = entry.purchaseDate
      ? new Date(entry.purchaseDate + 'T00:00:00').toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric'
        })
      : new Date().toLocaleDateString('en-IN');

    const origAmt = entry.originalBillAmount ?? entry.billAmount;
    return (
      `🏆 *SS SUPER MARKET — BILL TO WIN (0 to 4 Lakhs)* 🏆\n\n` +
      `வணக்கம் SS Super Market! எனது பில் விவரங்கள் கீழே உள்ளன:\n\n` +
      `👤 *பெயர் (Name):* ${entry.customerName}\n` +
      `📱 *போன் எண் (From Number):* +91 ${entry.customerPhone}\n` +
      `📅 *வாங்கிய தேதி (Purchase Date):* ${formattedDate}\n` +
      `🧾 *பில் எண் (Bill No):* #${entry.billNumber}\n` +
      `💵 *பில் மொத்த தொகை (Bill Total):* ₹${origAmt.toLocaleString('en-IN')}\n` +
      `✅ *Bill to Win-ல் சேர்க்கப்பட்டது (50%):* +₹${entry.billAmount.toLocaleString('en-IN')}\n` +
      (entry.billDetails ? `📝 *பில் விவரம் (Bill Details):* ${entry.billDetails}\n` : '') +
      `\n🎯 *Active Level:* Level ${updatedStatus.currentLevelNumber} (${updatedStatus.currentLevel.prizeTitle})\n` +
      `🌟 *Level Progress:* ₹${updatedStatus.activeBalance.toLocaleString('en-IN')} / ₹${lvlTarget.toLocaleString('en-IN')} (${pct}%)\n\n` +
      `📸 *(கேமராவில் எடுத்த பில் போட்டோவை இத்துடன் அனுப்பியுள்ளேன்)*\n` +
      `Store: sssmart.in | WhatsApp Support: 72993 99199`
    );
  };

  const handleUploadAndWhatsApp = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    const cleanSenderPhone = senderPhone.replace(/[^0-9]/g, '');
    if (!cleanSenderPhone || cleanSenderPhone.length < 10) {
      setFormError('சரியான 10 இலக்க போன் நம்பரை உள்ளிடவும் (Please enter a valid 10-digit phone number).');
      return;
    }

    const parsedAmount = parseFloat(billAmountInput);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setFormError('தயவுசெய்து பில் தொகையை (₹) உள்ளிடவும் (Please enter a valid bill amount).');
      return;
    }

    const cleanBillNo = billNumberInput.trim().toUpperCase();
    if (!cleanBillNo || cleanBillNo.length < 3) {
      setFormError('தயவுசெய்து பில் எண்ணை (Bill Number) உள்ளிடவும் — 1 பில் ஒரு முறை மட்டுமே பயன்படுத்த முடியும்.');
      return;
    }

    const minValidation = validateMinimumBillNumber(cleanBillNo, activeMinBill);
    if (!minValidation.isValid) {
      setFormError(
        minValidation.message ||
          `பில் எண் ${activeMinBill} அல்லது அதற்கு மேல் இருக்க வேண்டும் (Bill number must be ${activeMinBill} or above).`
      );
      return;
    }

    // Strict 1-Bill = 1-Time check across Scratch Card, Bill to Win, Bill to Points & Server DB
    if (activeBillUsedMessage) {
      setFormError(activeBillUsedMessage);
      return;
    }

    setIsVerifyingBill(true);
    const serverCheck = await verifyBillNotUsedOnServer(cleanBillNo);
    setIsVerifyingBill(false);
    if (serverCheck.isUsed) {
      const msg =
        serverCheck.message ||
        `பில் எண் #${cleanBillNo} ஏற்கனவே பயன்படுத்தப்பட்டுவிட்டது! ஒரு பில் ஒரு முறை மட்டுமே பயன்படுத்த முடியும்.`;
      setServerBillError(msg);
      setFormError(msg);
      return;
    }

    if (!billPhotoDataUrl) {
      setFormError('கேமரா மூலம் பில் போட்டோவை கிளிக் செய்து அப்லோட் செய்யவும் (Please capture or choose your bill photo first).');
      return;
    }

    const res = addBuildToWinEntry({
      customerPhone: customer.whatsappNumber,
      customerName: senderName.trim() || customer.name || 'Valued Member',
      purchaseDate,
      billNumber: cleanBillNo,
      billAmount: parsedAmount,
      billDetails: billDetailsInput,
      photoPreviewUrl: billPhotoDataUrl
    });

    if (!res.success || !res.entry) {
      setFormError(res.error || 'Failed to save bill.');
      return;
    }

    const whatsappEntry: BuildToWinEntry = {
      ...res.entry,
      customerPhone: cleanSenderPhone
    };

    const nextStatus = res.levelStatus || getBillToWinLevelStatus(customer.whatsappNumber);
    refreshData();

    try {
      soundEffects.playConfettiFanfare();
    } catch {}
    confetti({
      particleCount: 80,
      spread: 80,
      origin: { y: 0.5 }
    });

    const messageText = buildWhatsAppText(whatsappEntry, nextStatus);
    const waUrl = `https://wa.me/${STORE_WHATSAPP_NUMBER}?text=${encodeURIComponent(messageText)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');

    const creditedAmt = res.entry.billAmount;
    setFormSuccess(
      nextStatus.isReadyToClaim
        ? `₹${parsedAmount.toLocaleString('en-IN')} பில் தொகையில் 50% (₹${creditedAmt.toLocaleString('en-IN')}) சேர்க்கப்பட்டது! Level ${nextStatus.currentLevelNumber} (${nextStatus.currentLevel.prizeTitle}) இலக்கு நிறைவடைந்தது — கீழே Claim Gift அழுத்தி பரிசைப் பெறுங்கள்!`
        : `₹${parsedAmount.toLocaleString('en-IN')} பில் தொகையில் 50% (₹${creditedAmt.toLocaleString('en-IN')}) சேர்க்கப்பட்டது! Level ${nextStatus.currentLevelNumber} இருப்பில் தற்போது ₹${nextStatus.activeBalance.toLocaleString('en-IN')} உள்ளது. WhatsApp (72993 99199)-ல் போட்டோவை Attach செய்து அனுப்பவும்.`
    );
    setBillAmountInput('');
    setBillNumberInput('');
    setBillDetailsInput('');
  };

  const handleClaimLevel = (levelNum: number) => {
    setFormError(null);
    const res = claimBillToWinLevel(customer.whatsappNumber, levelNum);
    if (!res.success || !res.claimed) {
      setFormError(res.error || 'Unable to claim this level right now.');
      return;
    }

    setRecentClaim(res.claimed);
    refreshData();

    try {
      soundEffects.playConfettiFanfare();
    } catch {}
    confetti({
      particleCount: 110,
      spread: 95,
      origin: { y: 0.55 }
    });
  };

  const handleSendClaimToWhatsApp = (claimed: BillToWinCompletedLevel) => {
    const cleanPhone = (senderPhone || customer.whatsappNumber).replace(/[^0-9]/g, '');
    const msg =
      `🎁 *SS SUPER MARKET — BILL TO WIN GIFT CLAIM* 🎁\n\n` +
      `👤 *பெயர் (Name):* ${senderName || customer.name || 'Valued Member'}\n` +
      `📱 *போன் எண்:* +91 ${cleanPhone}\n` +
      `🏆 *Completed Level:* Level ${claimed.level} (Completed)\n` +
      `🎁 *Gift Prize:* ${claimed.prizeTitle}\n` +
      `🔖 *Claim Code:* ${claimed.claimCode}\n` +
      `💰 *Deducted Amount:* ₹${claimed.targetDeducted.toLocaleString('en-IN')}\n\n` +
      `இப்போது அடுத்த Level ${Math.min(20, claimed.level + 1)} முதலிலிருந்து (₹0) தொடங்கியுள்ளது!`;
    window.open(
      `https://wa.me/${STORE_WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  const handleSharePhotoViaSystem = async () => {
    if (!billPhotoDataUrl) return;
    try {
      let fileToShare = billPhotoFile;
      if (!fileToShare) {
        const blob = await fetch(billPhotoDataUrl).then((r) => r.blob());
        fileToShare = new File([blob], `SS_Bill_${Date.now()}.jpg`, { type: 'image/jpeg' });
      }
      if (navigator.share && navigator.canShare && navigator.canShare({ files: [fileToShare] })) {
        await navigator.share({
          title: 'SS Super Market — Bill to Win Bill Photo',
          text: `Name: ${senderName || customer.name || 'Member'} | Phone: +91 ${senderPhone} | Send to WhatsApp: 7299399199`,
          files: [fileToShare]
        });
      } else {
        const link = document.createElement('a');
        link.href = billPhotoDataUrl;
        link.download = `SS_BillToWin_${Date.now()}.jpg`;
        link.click();
      }
    } catch {
      // User dismissed native share dialog
    }
  };

  const milestoneMidLabel =
    levelTarget >= 1000
      ? `₹${Math.round(levelTarget / 2).toLocaleString('en-IN')}`
      : `₹${Math.round(levelTarget / 2)}`;

  return (
    <div
      className="fixed inset-0 z-50 w-full h-full overflow-y-auto bg-slate-50 text-slate-900 flex flex-col animate-fadeIn"
      role="main"
      aria-label="Bill to Win Full Page"
    >
      {/* FULL-SCREEN STICKY PAGE HEADER */}
      <header className="sticky top-0 z-30 bg-gradient-to-r from-emerald-950 via-teal-900 to-slate-950 text-white border-b border-amber-400/35 shadow-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>

          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-amber-400 text-slate-950 flex items-center justify-center shrink-0 shadow-xs">
              <Trophy className="w-4 h-4" />
            </div>
            <div className="text-center sm:text-left min-w-0">
              <h1 className="text-sm sm:text-lg font-black tracking-tight text-white truncate">
                Bill to Win
              </h1>
              <p className="text-[10px] sm:text-xs text-amber-200 font-medium truncate">
                0 to 4 Lakhs · 20 Levels · பில் போட்டு பரிசு வெல்லுங்கள்
              </p>
            </div>
          </div>

          <div className="shrink-0 flex items-center gap-2">
            <SSLogo size="xs" showText={false} className="p-0.5 bg-white rounded-lg" />
          </div>
        </div>
      </header>

      {/* FULL-PAGE CONTENT CONTAINER */}
      <div className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8">
        {/* LEVEL CLAIM CELEBRATION BANNER */}
        <AnimatePresence>
          {recentClaim && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-700 text-white p-4 sm:p-5 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-amber-300 shrink-0" />
                  <h2 className="text-sm sm:text-base font-black">
                    Level {recentClaim.level} Completed! ({recentClaim.prizeTitle})
                  </h2>
                </div>
                <p className="text-xs text-emerald-100">
                  Claim Code: <strong className="font-mono text-amber-200">{recentClaim.claimCode}</strong> ·
                  ₹{recentClaim.targetDeducted.toLocaleString('en-IN')} கழிக்கப்பட்டது. இப்போது Level{' '}
                  {currentLevelNumber} முதலிலிருந்து (₹0) தொடங்குகிறது!
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleSendClaimToWhatsApp(recentClaim)}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs flex items-center gap-2 cursor-pointer shadow-sm"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>WhatsApp Claim (72993 99199)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRecentClaim(null)}
                  className="min-h-[44px] px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold cursor-pointer"
                >
                  OK
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* TOP 2-COLUMN DESKTOP GRID: LEFT = BILL TO WIN ATM CARD, RIGHT = CAMERA & WHATSAPP UPLOAD */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* LEFT COLUMN: BILL TO WIN ATM CARD (NO SCRATCH DETAILS - BILL TO WIN LEVELS ONLY) */}
          <div className="lg:col-span-5 space-y-4">
            <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-br from-slate-950 via-[#0e0c22] to-[#22082f] border border-amber-400/60 shadow-2xl shadow-slate-950/30 p-4 sm:p-5 text-white select-none w-full">
              {/* Animated Metallic Sheen Sweep */}
              <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl sm:rounded-3xl">
                <div className="w-1/2 h-full bg-gradient-to-r from-transparent via-white/12 to-transparent animate-card-sheen" />
              </div>

              {/* Subtle Radial Glows */}
              <div className="pointer-events-none absolute -right-10 -bottom-10 w-48 h-48 rounded-full bg-gradient-to-br from-fuchsia-600/15 via-amber-500/15 to-transparent blur-2xl" />
              <div className="pointer-events-none absolute left-1/4 -top-8 w-40 h-40 rounded-full bg-gradient-to-br from-pink-500/10 via-indigo-500/10 to-transparent blur-2xl" />

              <div className="relative z-10 space-y-3">
                {/* Top Bar: EMV Chip + Contactless + Bill to Win Option + SS Super Market */}
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="relative w-9 h-6 rounded-md bg-gradient-to-br from-amber-200 via-amber-400 to-yellow-600 p-[1px] shadow-sm animate-chip-shine shrink-0"
                      title="EMV Smart Security Chip"
                    >
                      <div className="w-full h-full rounded-[4px] bg-gradient-to-br from-yellow-500 via-amber-300 to-yellow-600 border border-amber-100/60 relative overflow-hidden grid grid-cols-3 grid-rows-2 gap-[1px] p-[1px]">
                        <div className="border-r border-b border-amber-800/40 rounded-tl-[2px]" />
                        <div className="border-r border-b border-amber-800/40" />
                        <div className="border-b border-amber-800/40 rounded-tr-[2px]" />
                        <div className="border-r border-b border-amber-800/40 rounded-bl-[2px]" />
                        <div className="border-r border-b border-amber-800/40" />
                        <div className="border-amber-800/40 rounded-br-[2px]" />
                        <div className="absolute inset-[3px] rounded-[2px] border border-amber-800/40 bg-amber-400/25" />
                      </div>
                    </div>

                    <div className="flex items-center text-amber-300/80" title="Contactless Smart Card">
                      <Wifi className="w-4 h-4 rotate-90" />
                    </div>

                    <span className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[9px] font-black uppercase tracking-wider shadow-xs">
                      BILL TO WIN
                    </span>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-xs sm:text-sm font-black tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-pink-100 to-amber-300 block">
                      SS SUPER MARKET
                    </span>
                    <span className="text-[8px] sm:text-[9px] text-amber-300/90 font-mono tracking-widest uppercase block">
                      0 TO 4 LAKHS REWARDS
                    </span>
                  </div>
                </div>

                {/* Middle: Embossed Phone Number & Cardholder Name */}
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <div className="flex items-center gap-1.5 font-mono text-xs sm:text-sm font-black tracking-widest text-slate-100 drop-shadow-sm">
                    <span className="text-amber-300/90 font-bold">+91</span>
                    <span>{showFullPhone ? customer.whatsappNumber.slice(0, 5) : '••••'}</span>
                    <span>{customer.whatsappNumber.slice(-4)}</span>
                    <button
                      type="button"
                      onClick={() => setShowFullPhone(!showFullPhone)}
                      className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                      title={showFullPhone ? 'Hide phone' : 'Show full phone'}
                    >
                      {showFullPhone ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>

                  <div className="text-right">
                    <span className="text-[8px] uppercase font-bold text-slate-400 tracking-wider block">
                      CUSTOMER NAME
                    </span>
                    <span className="text-xs font-black text-white uppercase tracking-wider truncate max-w-[160px] sm:max-w-[200px] block drop-shadow-xs">
                      {customer.name || 'VALUED MEMBER'}
                    </span>
                  </div>
                </div>

                {/* Card Meta Row: Valid Thru, PIN & Bill to Win Level Meta ONLY */}
                <div className="flex items-center justify-between text-[10px] text-slate-300 border-t border-white/10 pt-1.5">
                  <span className="font-mono text-slate-400">
                    VALID: <strong className="text-slate-200">12/29</strong>
                  </span>

                  <span className="inline-flex items-center gap-1 font-mono">
                    <span className="text-slate-400">PIN:</span>
                    <strong className="text-pink-300">{showPassword ? customer.password : '••••'}</strong>
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="text-slate-400 hover:text-white p-0.5 cursor-pointer"
                      title="Toggle Password"
                    >
                      {showPassword ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                    </button>
                  </span>

                  <span className="font-mono text-[10px] text-amber-300 font-bold tabular-nums">
                    {completedLevels.length}/20 Levels Done
                  </span>
                </div>

                {/* Bill to Win Active Level Strip (NO Coins/Scratch stats) */}
                <div className="rounded-xl p-2.5 bg-white/5 border border-white/15 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Trophy className="w-4 h-4 text-amber-300 shrink-0" />
                    <div className="leading-tight min-w-0">
                      <span className="text-[11px] font-black text-amber-200 block truncate">
                        Level {currentLevelNumber} of 20 ·{' '}
                        {currentLevel.isComingSoon ? 'Coming Soon' : currentLevel.prizeTitle}
                      </span>
                      <span className="text-[10px] text-slate-300 font-mono tabular-nums block">
                        Active Balance: ₹{activeBalance.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono text-emerald-300 font-bold whitespace-nowrap tabular-nums">
                    {entries.length} Bills
                  </span>
                </div>

                {/* GOLDEN LEVEL PROGRESS LINE INSIDE ATM CARD (0 TO LEVEL TARGET / 0 TO 4 LAKHS) */}
                <div className="rounded-xl sm:rounded-2xl p-3 bg-gradient-to-r from-amber-500/15 via-yellow-500/15 to-amber-600/20 border border-amber-400/75 shadow-inner space-y-2">
                  <div className="flex items-baseline justify-between gap-2 text-[11px]">
                    <span className="font-black uppercase tracking-wider text-amber-200">
                      Level {currentLevelNumber} Goal
                    </span>
                    {currentLevel.isComingSoon ? (
                      <span className="font-mono font-bold text-amber-300">
                        {currentLevel.targetLabel} · Coming Soon
                      </span>
                    ) : (
                      <span className="font-mono font-black text-amber-300 tabular-nums">
                        ₹{activeBalance.toLocaleString('en-IN')}{' '}
                        <span className="text-amber-100/70 font-normal">
                          / {currentLevel.targetLabel}
                        </span>{' '}
                        <span className="text-yellow-300">({levelProgressPercent.toFixed(0)}%)</span>
                      </span>
                    )}
                  </div>

                  {/* Animated Golden Progress Bar (Resets from 0 on each claimed level) */}
                  <div className="relative h-3.5 w-full rounded-full bg-black/60 border border-amber-300/50 overflow-hidden p-[2px]">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${levelProgressPercent}%` }}
                      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                      className="h-full rounded-full bg-gradient-to-r from-amber-200 via-yellow-400 to-amber-500 shadow-[0_0_14px_rgba(251,191,36,0.75)] relative overflow-hidden"
                    >
                      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent animate-card-sheen" />
                    </motion.div>
                  </div>

                  {/* Golden Ticks: Starts at ₹0 up to Current Level Target */}
                  <div className="flex items-center justify-between text-[9px] font-mono font-bold tabular-nums">
                    <span className={activeBalance > 0 ? 'text-yellow-300 font-black' : 'text-amber-100/70'}>
                      ₹0 (Start)
                    </span>
                    <span
                      className={
                        levelProgressPercent >= 50 ? 'text-yellow-300 font-black' : 'text-amber-100/55'
                      }
                    >
                      {milestoneMidLabel}
                    </span>
                    <span
                      className={
                        levelProgressPercent >= 100 ? 'text-yellow-300 font-black' : 'text-amber-100/70'
                      }
                    >
                      {currentLevel.targetLabel} (Level {currentLevelNumber})
                    </span>
                  </div>

                  {isReadyToClaim ? (
                    <button
                      type="button"
                      onClick={() => handleClaimLevel(currentLevelNumber)}
                      className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 hover:from-amber-300 hover:to-yellow-200 text-slate-950 font-black text-xs shadow-md flex items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-[0.98]"
                    >
                      <Gift className="w-4 h-4" />
                      <span>
                        Claim Level {currentLevelNumber} Gift ({currentLevel.prizeTitle})
                      </span>
                    </button>
                  ) : (
                    <p className="text-[10px] text-amber-100/85 font-medium tabular-nums text-center">
                      {currentLevel.isComingSoon
                        ? `Level ${currentLevelNumber} (${currentLevel.targetLabel}) விரைவில் திறக்கப்படும்!`
                        : `Level ${currentLevelNumber} முடித்து "${currentLevel.prizeTitle}" பெற இன்னும் ₹${remainingForCurrentLevel.toLocaleString('en-IN')} தேவை (பரிசு கிளைம் செய்தவுடன் மீண்டும் ₹0-லிருந்து அடுத்த லெவல் தொடங்கும்)`}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Transfer Wallet SS Coins -> Bill to Win */}
            <div className="bg-white rounded-2xl border border-emerald-200 p-4 space-y-3 shadow-2xs">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                    <Wallet className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-xs sm:text-sm font-black text-slate-900">
                      Wallet Coin → Bill to Win
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Wallet SS Coins-ஐ நேரடியாக Bill to Win-க்கு மாற்றலாம்
                    </p>
                  </div>
                </div>
                <span className="text-xs font-mono font-black text-[#E6007E] tabular-nums shrink-0">
                  {(customer.points || 0).toLocaleString()} SS Coins
                </span>
              </div>

              {walletMoveSuccess && (
                <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{walletMoveSuccess}</span>
                </div>
              )}

              {walletMoveError && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{walletMoveError}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-1.5">
                {[50, 100, 250].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setWalletCoinInput(String(preset));
                      setWalletMoveError(null);
                    }}
                    className="min-h-[32px] px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-bold font-mono tabular-nums cursor-pointer"
                  >
                    +{preset}
                  </button>
                ))}
                {(customer.points || 0) > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setWalletCoinInput(String(customer.points || 0));
                      setWalletMoveError(null);
                    }}
                    className="min-h-[32px] px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 text-[11px] font-black font-mono tabular-nums cursor-pointer"
                  >
                    All ({(customer.points || 0).toLocaleString()})
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={Math.max(1, customer.points || 0)}
                  value={walletCoinInput}
                  onChange={(e) => {
                    setWalletCoinInput(e.target.value);
                    setWalletMoveError(null);
                  }}
                  placeholder="Enter SS Coins"
                  className="flex-1 min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-emerald-600"
                />
                <button
                  type="button"
                  id="btn-btw-move-wallet-coins"
                  disabled={(customer.points || 0) <= 0}
                  onClick={() => {
                    setWalletMoveError(null);
                    setWalletMoveSuccess(null);
                    const amt = Math.floor(Number(walletCoinInput) || 0);
                    const res = sendSSCoinsToBillToWin({
                      senderPhone: customer.whatsappNumber,
                      recipientPhone: customer.whatsappNumber,
                      recipientName: customer.name,
                      coins: amt,
                      note: 'Wallet Coin to Bill to Win',
                      channel: 'self_bill_to_win'
                    });
                    if (!res.success || !res.updatedSender) {
                      setWalletMoveError(res.error || 'Could not transfer coins.');
                      return;
                    }
                    if (onUpdateCustomer) onUpdateCustomer(res.updatedSender);
                    refreshData();
                    setWalletCoinInput('');
                    setWalletMoveSuccess(
                      `+${amt.toLocaleString()} SS Coins moved from Wallet to Bill to Win!`
                    );
                  }}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Coins className="w-3.5 h-3.5" />
                  <span>Transfer</span>
                </button>
              </div>
            </div>

            {/* Uploaded Bill History Card */}
            {entries.length > 0 && (
              <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5 shadow-2xs">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-800 flex items-center gap-1.5">
                    <Receipt className="w-4 h-4 text-emerald-600" />
                    <span>Uploaded Bills ({entries.length})</span>
                  </span>
                  <span className="font-mono font-bold text-amber-700 tabular-nums">
                    Active Balance: ₹{activeBalance.toLocaleString('en-IN')} · Total: ₹
                    {totalUploaded.toLocaleString('en-IN')}
                  </span>
                </div>

                <div className="divide-y divide-slate-100 max-h-52 overflow-y-auto">
                  {entries.slice(0, 8).map((item) => (
                    <div
                      key={item.id}
                      className="py-2 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {item.photoPreviewUrl ? (
                          <img
                            src={item.photoPreviewUrl}
                            alt={`Bill ${item.billNumber}`}
                            className="w-9 h-9 rounded-lg object-cover border border-slate-200 shrink-0"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-lg bg-slate-100 flex items-center justify-center text-slate-500 shrink-0">
                            <Receipt className="w-4 h-4" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <span className="font-mono font-bold text-slate-800 block truncate">
                            #{item.billNumber} · {item.purchaseDate}
                          </span>
                          <span className="text-[10px] text-slate-500 block truncate">
                            {item.billDetails || item.customerName}
                          </span>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="font-mono font-black text-emerald-700 tabular-nums block">
                          +₹{item.billAmount.toLocaleString('en-IN')}
                        </span>
                        {item.originalBillAmount !== undefined && (
                          <span className="text-[10px] font-mono text-slate-500 tabular-nums block">
                            50% of ₹{item.originalBillAmount.toLocaleString('en-IN')}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* RIGHT COLUMN: CAMERA CAPTURE & FULL WHATSAPP SUBMISSION FORM (TO 7299399199) */}
          <div className="lg:col-span-7">
            <form
              onSubmit={handleUploadAndWhatsApp}
              className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 p-4 sm:p-6 space-y-4 shadow-sm"
            >
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <h2 className="text-base sm:text-lg font-black text-slate-900">
                    Camera Bill Upload &amp; Send on WhatsApp
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    பில்லை போட்டோ எடுத்து உங்கள் பெயர், போன் நம்பர், வாங்கிய தேதி, தொகை &amp; பில் விவரங்களுடன் WhatsApp (72993 99199)-க்கு அனுப்பவும் (மொத்த பில் தொகையில் 50% மட்டுமே Bill to Win-ல் சேரும்)
                  </p>
                </div>
                <span className="text-xs font-mono font-bold text-emerald-700 whitespace-nowrap shrink-0">
                  72993 99199
                </span>
              </div>

              {/* Hidden file inputs for Camera & Gallery */}
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={(e) => handlePhotoSelected(e.target.files?.[0])}
                className="hidden"
              />
              <input
                ref={galleryInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => handlePhotoSelected(e.target.files?.[0])}
                className="hidden"
              />

              {/* Camera Capture Box */}
              {!billPhotoDataUrl ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="min-h-[56px] px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2.5 shadow-sm transition-colors cursor-pointer active:scale-[0.98]"
                  >
                    <Camera className="w-5 h-5 shrink-0" />
                    <span>📷 Camera — Click Bill Photo</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => galleryInputRef.current?.click()}
                    className="min-h-[56px] px-4 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs sm:text-sm border border-slate-200 flex items-center justify-center gap-2 transition-colors cursor-pointer active:scale-[0.98]"
                  >
                    <ImageIcon className="w-4 h-4 text-slate-600 shrink-0" />
                    <span>Choose Bill Photo</span>
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-emerald-50/70 border border-emerald-200">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={billPhotoDataUrl}
                      alt="Captured Bill Preview"
                      className="w-16 h-16 rounded-lg object-cover border border-emerald-300 shrink-0 bg-white"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-emerald-950 truncate">
                        {billPhotoName || 'Bill Photo Ready'}
                      </p>
                      <p className="text-[11px] text-emerald-700 font-medium">
                        {isProcessingPhoto ? 'Compressing photo...' : 'Photo ready to send to 72993 99199'}
                      </p>
                      <button
                        type="button"
                        onClick={handleSharePhotoViaSystem}
                        className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 hover:underline cursor-pointer"
                      >
                        <Share2 className="w-3 h-3" />
                        <span>Share / Save Photo</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => cameraInputRef.current?.click()}
                      className="min-h-[40px] px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      Retake
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setBillPhotoDataUrl(null);
                        setBillPhotoFile(null);
                        setBillPhotoName(null);
                      }}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg bg-white border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                      aria-label="Remove Photo"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* Customer Name, Phone Number, Purchase Date, Amount, Bill Number & Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="btw-name" className="block text-xs font-bold text-slate-700 mb-1">
                    Customer Name (பெயர்) *
                  </label>
                  <input
                    id="btw-name"
                    type="text"
                    required
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    placeholder="உங்கள் பெயர்"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label htmlFor="btw-phone" className="block text-xs font-bold text-slate-700 mb-1">
                    WhatsApp Number (போன் நம்பர்) *
                  </label>
                  <input
                    id="btw-phone"
                    type="tel"
                    required
                    value={senderPhone}
                    onChange={(e) => setSenderPhone(e.target.value)}
                    placeholder="10-digit mobile number"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label htmlFor="btw-date" className="block text-xs font-bold text-slate-700 mb-1">
                    Purchase Date (வாங்கிய தேதி) *
                  </label>
                  <input
                    id="btw-date"
                    type="date"
                    required
                    value={purchaseDate}
                    onChange={(e) => setPurchaseDate(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label htmlFor="btw-amount" className="block text-xs font-bold text-slate-700">
                      Bill Total Amount ₹ (மொத்த தொகை) *
                    </label>
                    <span className="text-[10px] font-black text-amber-800 bg-amber-100 border border-amber-200 px-1.5 py-0.5 rounded">
                      50% Credit Rule
                    </span>
                  </div>
                  <input
                    id="btw-amount"
                    type="number"
                    min={1}
                    step="any"
                    required
                    value={billAmountInput}
                    onChange={(e) => setBillAmountInput(e.target.value)}
                    placeholder="e.g. 400"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm font-bold text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  {(() => {
                    const amt = parseFloat(billAmountInput);
                    const credited = !isNaN(amt) && amt > 0 ? Math.round(amt * 0.5 * 100) / 100 : 0;
                    return credited > 0 ? (
                      <p className="mt-1 text-[11px] font-bold text-emerald-700 tabular-nums">
                        50% சேரும் தொகை: +₹{credited.toLocaleString('en-IN')} (₹{amt.toLocaleString('en-IN')} பில்லில் 50%)
                      </p>
                    ) : (
                      <p className="mt-1 text-[10px] font-medium text-slate-500">
                        மொத்த பில் தொகையில் 50% மட்டுமே Bill to Win கணக்கில் சேர்க்கப்படும்.
                      </p>
                    );
                  })()}
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label htmlFor="btw-billno" className="block text-xs font-bold text-slate-700">
                      Bill Number (பில் எண்) *
                    </label>
                    <span className="text-[10px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded">
                      Min 67800+ • 1 Bill = 1 Time
                    </span>
                  </div>
                  <input
                    id="btw-billno"
                    type="text"
                    required
                    value={billNumberInput}
                    onChange={(e) => {
                      setBillNumberInput(e.target.value.toUpperCase());
                      setFormError(null);
                    }}
                    placeholder="e.g. 67801 (Min 67800)"
                    className={`w-full min-h-[44px] px-3.5 py-2 rounded-xl border bg-white text-sm font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 ${
                      activeBillUsedMessage
                        ? 'border-rose-400 bg-rose-50/40 focus:ring-rose-500'
                        : trimmedBillNo.length >= 3 && !isVerifyingBill
                          ? 'border-emerald-400 focus:ring-emerald-500'
                          : 'border-slate-300 focus:ring-emerald-500'
                    }`}
                  />
                  {activeBillUsedMessage ? (
                    <p className="mt-1 text-[11px] font-bold text-rose-700 flex items-start gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-rose-600" />
                      <span>{activeBillUsedMessage}</span>
                    </p>
                  ) : trimmedBillNo.length >= 3 && !isVerifyingBill ? (
                    <p className="mt-1 text-[11px] font-bold text-emerald-700 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-600" />
                      <span>புதிய பில் (67800+) — Bill to Win-ல் பயன்படுத்தலாம்.</span>
                    </p>
                  ) : (
                    <p className="mt-1 text-[10px] font-medium text-slate-500">
                      67800 அல்லது அதற்கு மேல் உள்ள பில்கள் மட்டுமே ஏற்கப்படும். Scratch Card-ல் பயன்படுத்திய பில்லை Bill to Win-ல் மீண்டும் பயன்படுத்த முடியாது.
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="btw-details" className="block text-xs font-bold text-slate-700 mb-1">
                    Bill Details (பில் விவரங்கள்)
                  </label>
                  <input
                    id="btw-details"
                    type="text"
                    value={billDetailsInput}
                    onChange={(e) => setBillDetailsInput(e.target.value)}
                    placeholder="e.g. Grocery items / Monthly purchase"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <AnimatePresence>
                {formError && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-start gap-2"
                  >
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <span>{formError}</span>
                  </motion.div>
                )}

                {formSuccess && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-start gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{formSuccess}</span>
                  </motion.div>
                )}
              </AnimatePresence>

              <button
                type="submit"
                disabled={isProcessingPhoto || isVerifyingBill || Boolean(activeBillUsedMessage)}
                className="w-full min-h-[50px] px-5 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white font-black text-xs sm:text-sm shadow-md shadow-emerald-600/20 flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>
                  {isBillBelowMinimum
                    ? `பில் எண் ${activeMinBill} அல்லது அதற்கு மேல் இருக்க வேண்டும்`
                    : activeBillUsedMessage
                      ? 'இந்த பில் ஏற்கனவே பயன்படுத்தப்பட்டது (Already Used)'
                      : 'Submit Bill & Send on WhatsApp to 72993 99199'}
                </span>
              </button>
            </form>
          </div>
        </div>

        {/* FULL-WIDTH 20 LEVELS PRIZE TABLE (LEVEL 1 TO 15 ACTIVE GIFTS, LEVEL 16 TO 20 COMING SOON) */}
        <section className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="bg-gradient-to-r from-amber-50 via-orange-50/70 to-amber-50 px-4 py-4 sm:px-6 border-b border-amber-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                <Gift className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-black text-slate-900">
                  Prize Table (20 Levels · ₹0 to ₹4,00,000)
                </h2>
                <p className="text-xs text-slate-600 font-medium">
                  Level 1 முதல் 15 வரை நேரலைப் பரிசுகள் · Level 16 முதல் 20 வரை Coming Soon · ஒவ்வொரு Level கிஃப்ட்டையும் Claim செய்தவுடன் அந்த தொகை கழிக்கப்பட்டு அடுத்த Level ₹0-லிருந்து தொடங்கும்!
                </p>
              </div>
            </div>
            <span className="text-xs font-mono font-bold text-amber-900 whitespace-nowrap">
              {completedLevels.length} / 20 Completed
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-4 sm:px-6">Level</th>
                  <th className="py-3 px-3">Level Target</th>
                  <th className="py-3 px-3">Gift Prize (பரிசு)</th>
                  <th className="py-3 px-4 sm:px-6 text-right">Status / Claim</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                {BUILD_TO_WIN_PRIZE_TIERS.map((tier) => {
                  const completedEntry = completedMap.get(tier.level);
                  const isCompleted = Boolean(completedEntry);
                  const isActiveLevel = !isAllCompleted && tier.level === currentLevelNumber;
                  const canClaimNow =
                    isActiveLevel && !tier.isComingSoon && activeBalance >= tier.targetAmount;
                  const needed = Math.max(0, tier.targetAmount - activeBalance);

                  return (
                    <tr
                      key={tier.id}
                      className={
                        isCompleted
                          ? 'bg-emerald-50/70 transition-colors'
                          : isActiveLevel
                            ? 'bg-amber-50/65 transition-colors'
                            : tier.isComingSoon
                              ? 'bg-slate-50/60 text-slate-500'
                              : 'hover:bg-slate-50/80 transition-colors'
                      }
                    >
                      <td className="py-3 px-4 sm:px-6 font-mono font-bold text-slate-700 tabular-nums align-top whitespace-nowrap">
                        Level {tier.level}
                      </td>
                      <td className="py-3 px-3 font-mono font-black text-slate-900 tabular-nums whitespace-nowrap align-top">
                        {tier.targetLabel}
                      </td>
                      <td className="py-3 px-3 align-top">
                        {tier.isComingSoon ? (
                          <div>
                            <div className="font-bold text-amber-700">Coming Soon</div>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              {tier.tamilTitle} · {tier.highlightNote}
                            </div>
                          </div>
                        ) : (
                          <div>
                            <div className="font-bold text-slate-900">{tier.prizeTitle}</div>
                            <div className="text-xs font-semibold text-teal-700 mt-0.5">
                              {tier.tamilTitle}
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              {tier.highlightNote}
                            </div>
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 sm:px-6 text-right whitespace-nowrap align-top">
                        {isCompleted && completedEntry ? (
                          <div className="inline-flex flex-col items-end gap-0.5">
                            <span className="inline-flex items-center gap-1 font-black text-emerald-700">
                              <CheckCircle2 className="w-4 h-4" />
                              <span>Completed</span>
                            </span>
                            <span className="text-[10px] font-mono text-slate-500">
                              {completedEntry.claimCode}
                            </span>
                          </div>
                        ) : tier.isComingSoon ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700">
                            <Clock className="w-3.5 h-3.5" />
                            <span>Coming Soon</span>
                          </span>
                        ) : canClaimNow ? (
                          <button
                            type="button"
                            onClick={() => handleClaimLevel(tier.level)}
                            className="min-h-[38px] px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white font-black text-xs shadow-sm inline-flex items-center gap-1.5 cursor-pointer transition-all active:scale-[0.97]"
                          >
                            <Gift className="w-3.5 h-3.5" />
                            <span>Claim Gift</span>
                          </button>
                        ) : isActiveLevel ? (
                          <span className="font-mono text-xs font-bold text-amber-800 tabular-nums">
                            Active · ₹{needed.toLocaleString('en-IN')} left
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-slate-400 tabular-nums">
                            <Lock className="w-3 h-3" />
                            <span>Next Level</span>
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="px-4 py-3.5 sm:px-6 bg-slate-50 border-t border-slate-100 text-xs text-slate-600 flex items-center justify-between gap-2 flex-wrap">
            <span>
              குறிப்பு: ஒவ்வொரு Level இலக்கை அடைந்து பரிசை Claim செய்தவுடன் அந்த Level தொகை கழிக்கப்பட்டு அடுத்த Level மீண்டும் ₹0-லிருந்து தொடங்கும்!
            </span>
            <span className="font-mono font-bold text-slate-700">sssmart.in</span>
          </div>
        </section>
      </div>
    </div>
  );
};
