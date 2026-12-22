import React, { useState, useRef, useEffect, useCallback } from 'react';
import confetti from 'canvas-confetti';
import { CustomerAccount, Prize, RedeemedBill } from '../types';
import { SSLogo } from './SSLogo';
import {
  getRandomPrizeForAmount,
  isBillAlreadyRedeemed,
  checkBillStatusAnywhere,
  verifyBillNotUsedOnServer,
  saveRedeemedBill,
  saveWhatsAppSubscriber,
  loadPointsToWallet,
  getDailyScratchStatus,
  verifyScratchAttemptAllowed,
  recordScratchAttempt,
  getDailyScratchMaxAttemptsIST,
  isSundayIST,
  validateMinimumBillNumber,
  getActiveStartingBillNumber,
  DailyScratchStatus
} from '../utils/prizeEngine';
import { soundEffects } from '../utils/audioEffects';
import { BarcodeScannerModal } from './common/BarcodeScannerModal';
import { DailyLimitModal } from './DailyLimitModal';
import { parseReceiptDataFromQR } from './BillEntryStep';
import {
  Sparkles,
  User,
  CheckCircle2,
  AlertCircle,
  MessageCircle,
  Check,
  ArrowLeft,
  ArrowRight,
  Flame,
  Award,
  RotateCcw,
  QrCode,
  Receipt,
  IndianRupee
} from 'lucide-react';

interface DiwaliMegaScratchPageProps {
  customer: CustomerAccount | null;
  onBackToAccount?: () => void;
  onOpenProfile?: () => void;
  onRedeemSuccess?: (bill: RedeemedBill) => void;
  prefillBillNumber?: string;
  prefillBillAmount?: string;
}

const STORE_WHATSAPP_NUMBER = '917299399199';

export type ScratchFlowStep = 'bill_number' | 'bill_amount' | 'scratch_card';

export const DiwaliMegaScratchPage: React.FC<DiwaliMegaScratchPageProps> = ({
  customer,
  onBackToAccount,
  onOpenProfile,
  onRedeemSuccess,
  prefillBillNumber = '',
  prefillBillAmount = ''
}) => {
  // Current screen / page in the multi-step flow:
  // Step 1: Bill Number (>= 67800) -> Next
  // Step 2: Total Amount (No suggestions) -> Process
  // Step 3: Scratch Card -> (After scratch) WhatsApp Button
  const [currentStep, setCurrentStep] = useState<ScratchFlowStep>('bill_number');

  // Input states
  const [userName, setUserName] = useState<string>(() => {
    return customer?.name || 'Valued Member';
  });
  const [billNumber, setBillNumber] = useState<string>(prefillBillNumber);
  const [billAmount, setBillAmount] = useState<string>(prefillBillAmount);
  const [mobileNumber, setMobileNumber] = useState<string>(() => {
    return customer?.whatsappNumber && customer.whatsappNumber !== 'Guest'
      ? customer.whatsappNumber
      : '';
  });

  // UI notifications
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);
  const [isClaimed, setIsClaimed] = useState(false);
  const [, setActiveRedeemed] = useState<RedeemedBill | null>(null);

  // Daily Scratch Attempts Limit State
  const [dailyStatus, setDailyStatus] = useState<DailyScratchStatus | null>(null);
  const [isValidatingLimit, setIsValidatingLimit] = useState(false);
  const [isPayModalOpen, setIsPayModalOpen] = useState(false);

  // Scratch Canvas state
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const strokeCountRef = useRef<number>(0);
  const [isDrawing, setIsDrawing] = useState(false);
  const [isScratched, setIsScratched] = useState(false);
  const [scratchPercent, setScratchPercent] = useState(0);

  // Prize determination
  const numAmount = parseFloat(billAmount) || 0;
  const [activePrize, setActivePrize] = useState<Prize>(() => {
    return getRandomPrizeForAmount(numAmount > 0 ? numAmount : 500);
  });

  // Keep prize synchronized when amount is confirmed
  useEffect(() => {
    if (!isScratched && numAmount >= 99) {
      setActivePrize(getRandomPrizeForAmount(numAmount));
    }
  }, [numAmount, isScratched]);

  // Sync customer prop
  useEffect(() => {
    if (customer?.name) {
      setUserName(customer.name);
    }
    if (customer?.whatsappNumber && customer.whatsappNumber !== 'Guest') {
      setMobileNumber(customer.whatsappNumber);
    }
  }, [customer]);

  // Current customer identifier for daily scratch quota check
  const effectivePhone = mobileNumber.trim() || customer?.whatsappNumber || 'Customer';

  // Load and refresh daily scratch attempt status (3 / day limit)
  const refreshDailyStatus = useCallback(async () => {
    try {
      const status = await getDailyScratchStatus(effectivePhone);
      setDailyStatus(status);
    } catch {
      // Fallback handled in getDailyScratchStatus
    }
  }, [effectivePhone]);

  useEffect(() => {
    refreshDailyStatus();
    const handleRefresh = () => {
      refreshDailyStatus();
    };
    window.addEventListener('ss_daily_scratch_updated', handleRefresh);
    return () => window.removeEventListener('ss_daily_scratch_updated', handleRefresh);
  }, [refreshDailyStatus]);

  // Clean bill number & token (using live Admin daily starting bill number)
  const activeMinBill = getActiveStartingBillNumber();
  const cleanBillNo = billNumber.trim().toUpperCase() || String(activeMinBill);
  const voucherCode = `SS-${cleanBillNo}-${activePrize.id.slice(0, 4).toUpperCase()}`;

  // Helper: validate bill number is >= active daily starting bill number
  const validateBillNumberAboveMin = (val: string): { isValid: boolean; numericVal: number; message?: string } => {
    return validateMinimumBillNumber(val, activeMinBill);
  };

  // Canvas drawing initializer
  const initCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    ctx.globalCompositeOperation = 'source-over';

    // 1. Rich Midnight Navy & Royal Violet New Year Fireworks gradient base
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, '#0F172A');
    grad.addColorStop(0.35, '#1E1B4B');
    grad.addColorStop(0.7, '#4C1D95');
    grad.addColorStop(1, '#312E81');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // 2. Sparkling gold border inside canvas
    ctx.strokeStyle = '#FDE047';
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, width - 16, height - 16);

    // 3. New Year Firework Shimmer Particles
    const sparkles = [
      { x: 35, y: 35, r: 3 },
      { x: width - 35, y: 35, r: 3.5 },
      { x: 40, y: height - 40, r: 3 },
      { x: width - 40, y: height - 40, r: 3.5 },
      { x: width / 2, y: 30, r: 4 },
      { x: 70, y: height / 2, r: 2.5 },
      { x: width - 70, y: height / 2, r: 2.5 }
    ];
    ctx.fillStyle = '#FEF08A';
    sparkles.forEach((s) => {
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    });

    // 4. Center New Year Firework Motif & Typography
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.font = '34px sans-serif';
    ctx.fillText('🎆', width / 2, height / 2 - 42);

    ctx.fillStyle = '#FEF08A';
    ctx.font = '900 18px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('NEW YEAR MEGA SCRATCH CARD', width / 2, height / 2 - 5);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText('புத்தாண்டு சிறப்பு மெகா ஸ்கிராட்ச்', width / 2, height / 2 + 18);

    ctx.fillStyle = '#E0E7FF';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText('✨ Rub with finger or mouse to reveal ✨', width / 2, height / 2 + 38);
  }, []);

  // Initialize canvas whenever we navigate to the scratch_card step
  useEffect(() => {
    if (currentStep === 'scratch_card' && !isScratched) {
      const timer = setTimeout(() => {
        initCanvas();
      }, 60);
      return () => clearTimeout(timer);
    }
  }, [currentStep, isScratched, initCanvas]);

  // Scratch progress tracker
  const checkScratchPercentage = () => {
    const canvas = canvasRef.current;
    if (!canvas || isScratched) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    try {
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const pixels = imageData.data;
      let transparentPixels = 0;
      const totalPixels = pixels.length / 4;

      for (let i = 3; i < pixels.length; i += 16) {
        if (pixels[i] < 128) {
          transparentPixels += 4;
        }
      }

      const percent = Math.min(100, Math.round((transparentPixels / totalPixels) * 100));
      setScratchPercent(percent);

      if (percent >= 38 && !isScratched) {
        handleFullReveal();
      }
    } catch {
      // ignore
    }
  };

  const scratch = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas || isScratched) return;

    if (dailyStatus?.isLimitReached) {
      const maxNow = dailyStatus.maxDailyAttempts || getDailyScratchMaxAttemptsIST();
      setErrorMessage(
        dailyStatus.tamilMessage ||
        `இன்றைய தினசரி ஸ்கிராட்ச் வரம்பு முடிந்தது (${maxNow}/${maxNow}). நாளை மீண்டும் முயற்சிக்கவும்! (Daily scratch limit reached).`
      );
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (clientX - rect.left) * scaleX;
    const y = (clientY - rect.top) * scaleY;

    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';

    ctx.beginPath();
    ctx.arc(x, y, 26, 0, Math.PI * 2);
    ctx.fill();

    if (lastPointRef.current) {
      ctx.beginPath();
      ctx.lineWidth = 52;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
      ctx.lineTo(x, y);
      ctx.stroke();
    }

    ctx.restore();

    lastPointRef.current = { x, y };
    strokeCountRef.current += 1;

    try {
      soundEffects.playScratchSound();
    } catch {}

    checkScratchPercentage();
  };

  // Full reveal triggered when scratched or via 1-tap button
  const handleFullReveal = () => {
    if (isScratched) return;

    const phone = mobileNumber.trim() || customer?.whatsappNumber || 'Customer';
    const cleanBill = billNumber.trim().toUpperCase() || String(activeMinBill);

    if (dailyStatus?.isLimitReached) {
      const maxNow = dailyStatus.maxDailyAttempts || getDailyScratchMaxAttemptsIST();
      setErrorMessage(
        dailyStatus.tamilMessage ||
        `இன்றைய தினசரி ஸ்கிராட்ச் வரம்பு முடிந்தது (${maxNow}/${maxNow}). நாளை மீண்டும் முயற்சிக்கவும்!`
      );
      return;
    }

    setIsScratched(true);
    setScratchPercent(100);

    // 1 Bill = 1 Time Use: Consume & record immediately upon scratch reveal
    const record: RedeemedBill = {
      billNumber: cleanBill,
      billAmount: numAmount,
      redeemedAt: new Date().toISOString(),
      prize: activePrize,
      claimed: true,
      customerPhone: phone,
      customerName: userName.trim() || 'Valued Member'
    };

    saveRedeemedBill(record);
    setIsClaimed(true);
    setActiveRedeemed(record);

    // Record server & local daily attempt (1 user ku 3 / day)
    recordScratchAttempt({
      identifier: phone,
      billNumber: cleanBill,
      billAmount: numAmount,
      prizeId: activePrize.id
    }).then(() => {
      refreshDailyStatus();
    });

    if (activePrize.pointsReward && phone && phone !== 'Guest') {
      loadPointsToWallet(
        phone,
        activePrize.pointsReward,
        `Mega Scratch: +${activePrize.pointsReward} SS Coins from Bill #${cleanBill}`
      );
    }

    if (phone && phone !== 'Customer' && phone !== 'Guest') {
      saveWhatsAppSubscriber({
        phone,
        date: new Date().toISOString(),
        billNumber: cleanBill,
        prize: activePrize.name
      });
    }

    onRedeemSuccess?.(record);

    try {
      soundEffects.playGiftRevealSound();
    } catch {}

    confetti({
      particleCount: 85,
      spread: 85,
      origin: { y: 0.6 },
      colors: ['#F59E0B', '#E11D48', '#10B981', '#6366F1', '#EC4899', '#FBBF24']
    });
  };

  // =========================================================================
  // STEP 1 TRANSITION: Validate Bill Number (67800 or above & 1-Time Use) -> Next Page
  // =========================================================================
  const handleNextFromBillNumber = async () => {
    setErrorMessage(null);
    const validation = validateBillNumberAboveMin(billNumber);
    if (!validation.isValid) {
      setErrorMessage(validation.message || `பில் எண் ${activeMinBill} அல்லது அதற்கு மேல் இருக்க வேண்டும் (Bill number must start at ${activeMinBill} or above).`);
      return;
    }

    const cleanBill = billNumber.trim().toUpperCase();

    // 1 Bill = 1 Time Use Strict Enforcement (Scratch Card, Bill to Win, Bill to Points, Cash Vouchers)
    const already = isBillAlreadyRedeemed(cleanBill);
    const anywhereStatus = checkBillStatusAnywhere(cleanBill);
    if (already || anywhereStatus.isUsed) {
      setErrorMessage(
        anywhereStatus.message ||
          `பில் எண் #${cleanBill} ஏற்கனவே பயன்படுத்தப்பட்டுவிட்டது! 1 பில் ஒரு முறை மட்டுமே பயன்படுத்த முடியும் (Bill #${cleanBill} has already been used! 1 bill = 1 time use only).`
      );
      return;
    }

    // Daily Scratch Limit + Server-Side 1-Bill-1-Time Check
    setIsValidatingLimit(true);
    try {
      const serverCheck = await verifyBillNotUsedOnServer(cleanBill);
      if (serverCheck.isUsed) {
        setErrorMessage(
          serverCheck.message ||
            `பில் எண் #${cleanBill} ஏற்கனவே பயன்படுத்தப்பட்டுவிட்டது! ஒரு பில் ஒரு முறை மட்டுமே பயன்படுத்த முடியும்.`
        );
        return;
      }

      const attemptCheck = await verifyScratchAttemptAllowed(effectivePhone, cleanBill);
      if (!attemptCheck.allowed) {
        if (attemptCheck.isBillAlreadyUsed) {
          setErrorMessage(
            attemptCheck.tamilError ||
              attemptCheck.error ||
              `பில் எண் #${cleanBill} ஏற்கனவே பயன்படுத்தப்பட்டுவிட்டது! ஒரு பில் ஒரு முறை மட்டுமே பயன்படுத்த முடியும்.`
          );
          return;
        }
        const maxNow = attemptCheck.maxDailyAttempts || getDailyScratchMaxAttemptsIST();
        setErrorMessage(
          attemptCheck.tamilError ||
          `இன்றைய தினசரி ஸ்கிராட்ச் வரம்பு முடிந்தது (${maxNow}/${maxNow}). நாளை மீண்டும் முயற்சிக்கவும்! (Scratch card frozen until tomorrow).`
        );
        refreshDailyStatus();
        return;
      }
    } finally {
      setIsValidatingLimit(false);
    }

    // Advance to Step 2: Total Amount
    setCurrentStep('bill_amount');
  };

  // =========================================================================
  // STEP 2 TRANSITION: Validate Total Amount (>= 99) -> Process -> Scratch Card Page
  // =========================================================================
  const handleProcessFromBillAmount = async () => {
    setErrorMessage(null);

    // Re-verify bill has not been used
    const cleanBill = billNumber.trim().toUpperCase();
    const already = isBillAlreadyRedeemed(cleanBill);
    const anywhereStatus = checkBillStatusAnywhere(cleanBill);
    if (already || anywhereStatus.isUsed) {
      setErrorMessage(
        anywhereStatus.message ||
          `பில் எண் #${cleanBill} ஏற்கனவே பயன்படுத்தப்பட்டுவிட்டது! 1 பில் ஒரு முறை மட்டுமே பயன்படுத்த முடியும்.`
      );
      setCurrentStep('bill_number');
      return;
    }

    const amountVal = parseFloat(billAmount);
    if (isNaN(amountVal) || amountVal < 99) {
      setErrorMessage('குறைந்தபட்ச பில் தொகை ₹99 ஆகும் (Minimum Bill Amount is ₹99).');
      return;
    }

    // Daily Scratch Limit + Server Bill Check
    setIsValidatingLimit(true);
    try {
      const serverCheck = await verifyBillNotUsedOnServer(cleanBill);
      if (serverCheck.isUsed) {
        setErrorMessage(
          serverCheck.message ||
            `பில் எண் #${cleanBill} ஏற்கனவே பயன்படுத்தப்பட்டுவிட்டது! ஒரு பில் ஒரு முறை மட்டுமே பயன்படுத்த முடியும்.`
        );
        setCurrentStep('bill_number');
        return;
      }

      const attemptCheck = await verifyScratchAttemptAllowed(effectivePhone, cleanBill);
      if (!attemptCheck.allowed) {
        if (attemptCheck.isBillAlreadyUsed) {
          setErrorMessage(
            attemptCheck.tamilError ||
              attemptCheck.error ||
              `பில் எண் #${cleanBill} ஏற்கனவே பயன்படுத்தப்பட்டுவிட்டது! ஒரு பில் ஒரு முறை மட்டுமே பயன்படுத்த முடியும்.`
          );
          setCurrentStep('bill_number');
          return;
        }
        const maxNow = attemptCheck.maxDailyAttempts || getDailyScratchMaxAttemptsIST();
        setErrorMessage(
          attemptCheck.tamilError ||
          `இன்றைய தினசரி ஸ்கிராட்ச் வரம்பு முடிந்தது (${maxNow}/${maxNow}). நாளை மீண்டும் முயற்சிக்கவும்! (Daily scratch limit reached).`
        );
        refreshDailyStatus();
        return;
      }
    } finally {
      setIsValidatingLimit(false);
    }

    // Determine prize based on confirmed amount
    const prize = getRandomPrizeForAmount(amountVal);
    setActivePrize(prize);

    // Advance to Step 3: Scratch Card Page
    setCurrentStep('scratch_card');
  };

  // =========================================================================
  // STEP 3 ACTIONS: Send to WhatsApp (AFTER SCRATCH) & Claim
  // =========================================================================
  const handleSendToWhatsApp = () => {
    setErrorMessage(null);

    const phone = mobileNumber.trim() || customer?.whatsappNumber || 'Customer';
    const cleanBill = billNumber.trim().toUpperCase() || String(activeMinBill);

    // Auto record claim if not already claimed
    if (!isClaimed) {
      const record: RedeemedBill = {
        billNumber: cleanBill,
        billAmount: numAmount,
        redeemedAt: new Date().toISOString(),
        prize: activePrize,
        claimed: true,
        customerPhone: phone,
        customerName: userName.trim() || 'Valued Member'
      };
      saveRedeemedBill(record);
      if (activePrize.pointsReward && phone && phone !== 'Guest') {
        loadPointsToWallet(
          phone,
          activePrize.pointsReward,
          `Mega Scratch: +${activePrize.pointsReward} SS Coins from Bill #${cleanBill}`
        );
      }
      setIsClaimed(true);
      setActiveRedeemed(record);
      onRedeemSuccess?.(record);
    }

    const text = encodeURIComponent(
      `🎆 *SS Super Market - New Year Mega Scratch Card Claim* 🎆\n\n` +
      `வணக்கம்! நான் மெகா ஸ்கிராட்ச் கார்டில் பரிசு வென்றுள்ளேன்:\n\n` +
      `🧾 *Bill Number:* #${cleanBill}\n` +
      `💵 *Bill Amount:* ₹${numAmount}\n` +
      `🎁 *Won Prize:* ${activePrize.name} (${activePrize.tag || 'Special Prize'})\n` +
      `👤 *Customer Name:* ${userName.trim() || 'Valued Member'}\n` +
      `📱 *Customer Mobile:* +91 ${phone}\n` +
      `🎟️ *Voucher Token:* ${voucherCode}\n\n` +
      `தயவுசெய்து எனது பரிசை சரிபார்த்து வழங்கவும். நன்றி!\n` +
      `SS Super Market • sssmart.in • Support: 72993 99199`
    );

    window.open(`https://wa.me/${STORE_WHATSAPP_NUMBER}?text=${text}`, '_blank');
  };

  const handleSendToClaim = async () => {
    setErrorMessage(null);

    const effectivePhone = mobileNumber.trim() || customer?.whatsappNumber || '9876543210';
    const cleanBill = billNumber.trim().toUpperCase();

    const already = isBillAlreadyRedeemed(cleanBill);
    if (already && already.billNumber === cleanBill && isClaimed) {
      setErrorMessage(`Bill #${cleanBill} ஏற்கனவே கிளைம் செய்யப்பட்டுள்ளது (Already claimed)!`);
      return;
    }

    const record: RedeemedBill = {
      billNumber: cleanBill,
      billAmount: numAmount,
      redeemedAt: new Date().toISOString(),
      prize: activePrize,
      claimed: true,
      customerPhone: effectivePhone,
      customerName: userName.trim() || 'Valued Member'
    };

    saveRedeemedBill(record);

    if (activePrize.pointsReward && effectivePhone) {
      loadPointsToWallet(
        effectivePhone,
        activePrize.pointsReward,
        `New Year Mega Scratch: +${activePrize.pointsReward} SS Coins from Bill #${cleanBill}`
      );
    }

    if (effectivePhone) {
      saveWhatsAppSubscriber({
        phone: effectivePhone,
        date: new Date().toISOString(),
        billNumber: cleanBill,
        prize: activePrize.name
      });
    }

    setIsClaimed(true);
    setActiveRedeemed(record);
    setSuccessNotice(`🎉 வாழ்த்துகள்! பரிசு கிளைம் செய்யப்பட்டது. டோக்கன்: ${voucherCode}`);
    onRedeemSuccess?.(record);

    try {
      soundEffects.playGiftRevealSound();
    } catch {}

    confetti({
      particleCount: 110,
      spread: 90,
      origin: { y: 0.5 }
    });
  };

  const handleScanSuccess = (rawScanned: string) => {
    setIsScannerOpen(false);
    const parsed = parseReceiptDataFromQR(rawScanned);
    const scannedBill = parsed.billNumber || rawScanned.trim().toUpperCase();
    setBillNumber(scannedBill);

    if (parsed.amount) {
      setBillAmount(parsed.amount.toString());
    }
    if (parsed.phone && !mobileNumber) {
      setMobileNumber(parsed.phone);
    }

    const validation = validateBillNumberAboveMin(scannedBill);
    if (!validation.isValid) {
      setErrorMessage(validation.message || `பில் எண் ${activeMinBill} அல்லது அதற்கு மேல் இருக்க வேண்டும்.`);
    } else {
      const already = isBillAlreadyRedeemed(scannedBill);
      const anywhere = checkBillStatusAnywhere(scannedBill);
      if (already || anywhere.isUsed) {
        setErrorMessage(`பில் எண் #${scannedBill} ஏற்கனவே பயன்படுத்தப்பட்டுவிட்டது! 1 பில் ஒரு முறை மட்டுமே பயன்படுத்த முடியும்.`);
      } else {
        setSuccessNotice(`✅ Bill #${scannedBill} scanned! Proceed to amount.`);
        setTimeout(() => setSuccessNotice(null), 3000);
      }
    }
  };

  const handleResetCardAndRestart = () => {
    setIsScratched(false);
    setIsClaimed(false);
    setScratchPercent(0);
    setErrorMessage(null);
    setSuccessNotice(null);
    setActiveRedeemed(null);
    strokeCountRef.current = 0;
    lastPointRef.current = null;
    setBillNumber('');
    setBillAmount('');
    refreshDailyStatus();
    setCurrentStep('bill_number');
  };

  return (
    <div className="w-full max-w-md mx-auto p-3 sm:p-5 bg-gradient-to-b from-amber-50 via-rose-50/40 to-slate-100 rounded-[2.5rem] border-2 border-amber-300/80 shadow-2xl space-y-4 font-sans text-slate-800 relative select-none">
      {/* ========================================================================= */}
      {/* 1. TOP HEADER (New Year Mega Scratch Card | SS Logo | Profile)            */}
      {/* ========================================================================= */}
      <div className="flex items-center justify-between gap-2 border-b border-amber-200/80 pb-3 pt-1">
        {/* Top Left: New Year Mega Scratch Card Title */}
        <div className="flex items-center gap-1.5 flex-1 min-w-0">
          <span className="text-xl shrink-0 animate-newyear-spark inline-block">🎆</span>
          <div className="leading-tight truncate">
            <h1 className="text-xs sm:text-sm font-black text-indigo-950 uppercase tracking-tight truncate">
              New Year Mega
            </h1>
            <p className="text-[10px] sm:text-[11px] font-black text-amber-600 truncate">
              Scratch Card
            </p>
          </div>
        </div>

        {/* Top Center: Official SS Logo */}
        <div className="shrink-0 flex items-center justify-center p-1 bg-white rounded-2xl border border-amber-200 shadow-xs">
          <SSLogo size="sm" showText={false} />
        </div>

        {/* Top Right: Profile Button */}
        <div className="flex items-center justify-end flex-1">
          <button
            type="button"
            id="btn-scratch-header-profile"
            onClick={onOpenProfile}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-amber-100 border border-amber-300 text-slate-900 text-xs font-black shadow-xs transition-transform active:scale-95 cursor-pointer"
            title="Customer Profile (சுயவிவரம்)"
          >
            <div className="w-5 h-5 rounded-full bg-gradient-to-tr from-amber-500 to-rose-500 text-white flex items-center justify-center text-[10px] font-black">
              {userName.charAt(0).toUpperCase()}
            </div>
            <span className="text-[11px] font-black uppercase tracking-wider">profile</span>
          </button>
        </div>
      </div>

      {/* Return to Store Hub button */}
      {onBackToAccount && (
        <div className="flex items-center justify-between text-[11px] -mt-1 px-1">
          <button
            type="button"
            onClick={onBackToAccount}
            className="text-slate-600 hover:text-rose-600 font-bold flex items-center gap-1 cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Store Hub</span>
          </button>
          <span className="text-[10px] font-black text-indigo-800 bg-amber-100 px-2 py-0.5 rounded-full border border-amber-300">
            New Year Special • புத்தாண்டு பரிசு
          </span>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. MULTI-PAGE STEP PROGRESS BREADCRUMB INDICATOR                         */}
      {/* "ithalaam Vera Vera page la irukanum same page vendaam"                  */}
      {/* ========================================================================= */}
      <div className="bg-white/80 backdrop-blur-xs rounded-2xl p-2 border border-amber-200/80 shadow-2xs">
        <div className="grid grid-cols-3 gap-1.5 text-center text-[10px] font-black uppercase tracking-tight">
          {/* Step 1: Bill Number */}
          <div
            className={`py-1.5 px-1 rounded-xl transition-all ${
              currentStep === 'bill_number'
                ? 'bg-gradient-to-r from-amber-500 to-rose-500 text-white shadow-xs'
                : 'bg-slate-100 text-slate-500'
            }`}
          >
            <div className="flex items-center justify-center gap-1">
              <span className="w-4 h-4 rounded-full bg-black/20 flex items-center justify-center text-[9px]">
                1
              </span>
              <span className="truncate">Bill Number</span>
            </div>
          </div>

          {/* Step 2: Total Amount */}
          <div
            className={`py-1.5 px-1 rounded-xl transition-all ${
              currentStep === 'bill_amount'
                ? 'bg-gradient-to-r from-amber-500 to-rose-500 text-white shadow-xs'
                : 'bg-slate-100 text-slate-500'
            }`}
          >
            <div className="flex items-center justify-center gap-1">
              <span className="w-4 h-4 rounded-full bg-black/20 flex items-center justify-center text-[9px]">
                2
              </span>
              <span className="truncate">Amount</span>
            </div>
          </div>

          {/* Step 3: Scratch Card */}
          <div
            className={`py-1.5 px-1 rounded-xl transition-all ${
              currentStep === 'scratch_card'
                ? 'bg-gradient-to-r from-amber-500 to-rose-500 text-white shadow-xs'
                : 'bg-slate-100 text-slate-500'
            }`}
          >
            <div className="flex items-center justify-center gap-1">
              <span className="w-4 h-4 rounded-full bg-black/20 flex items-center justify-center text-[9px]">
                3
              </span>
              <span className="truncate">Scratch Card</span>
            </div>
          </div>
        </div>
      </div>

      {/* Notifications / Alerts */}
      {errorMessage && (
        <div className="p-3 rounded-2xl bg-rose-50 border-2 border-rose-300 text-rose-800 text-xs font-bold flex items-center gap-2 animate-shake shadow-xs">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span className="leading-tight">{errorMessage}</span>
        </div>
      )}

      {successNotice && (
        <div className="p-3 rounded-2xl bg-emerald-50 border-2 border-emerald-300 text-emerald-800 text-xs font-bold flex items-center gap-2 animate-fadeIn shadow-xs">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          <span className="leading-tight">{successNotice}</span>
        </div>
      )}

      {/* Customer Name info */}
      <div className="flex items-center justify-between bg-white/90 rounded-2xl border border-amber-200 px-3.5 py-1.5 shadow-2xs text-xs">
        <div className="flex items-center gap-2">
          <User className="w-3.5 h-3.5 text-amber-600 shrink-0" />
          <span className="font-bold text-slate-800 truncate max-w-[170px]">
            {userName || 'Valued Member'}
          </span>
          {customer?.whatsappNumber && customer.whatsappNumber !== 'Guest' && (
            <span className="text-[10px] font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full font-bold">
              +91 {customer.whatsappNumber}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onOpenProfile}
          className="text-[10px] font-black text-rose-600 hover:underline cursor-pointer"
        >
          Profile
        </button>
      </div>

      {/* Daily Scratch Limit Status (Mon-Sat: 3/day, Sunday: 4/day) */}
      {(() => {
        const maxAttempts = dailyStatus?.maxDailyAttempts ?? getDailyScratchMaxAttemptsIST();
        const used = dailyStatus?.attemptsToday ?? 0;
        const left = Math.max(0, maxAttempts - used);
        const slots = Array.from({ length: maxAttempts }, (_, idx) => idx + 1);
        const isSun = dailyStatus?.isSunday ?? isSundayIST();

        return (
          <div
            className={`px-3 py-2 rounded-2xl border text-xs flex items-center justify-between shadow-2xs transition-all ${
              dailyStatus?.isLimitReached
                ? 'bg-slate-900 border-cyan-400/60 text-white'
                : 'bg-white/95 border-amber-300 text-slate-800'
            }`}
          >
            <div className="flex items-center gap-2">
              <div
                className={`w-7 h-7 rounded-xl flex items-center justify-center text-sm font-black shrink-0 ${
                  dailyStatus?.isLimitReached
                    ? 'bg-cyan-400/20 text-cyan-200 border border-cyan-300/40'
                    : 'bg-amber-100 text-amber-900 border border-amber-300'
                }`}
              >
                {dailyStatus?.isLimitReached ? '❄️' : '🎯'}
              </div>
              <div>
                <div className="flex items-center gap-1.5 leading-tight">
                  <span className="font-black text-xs">
                    Daily Scratch: {used}/{maxAttempts}
                  </span>
                  {dailyStatus?.isLimitReached ? (
                    <span className="text-[10px] font-black bg-cyan-300 text-slate-950 px-1.5 py-0.5 rounded-full">
                      ❄️ Frozen Till 12 AM
                    </span>
                  ) : (
                    <span className="text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-300 px-1.5 py-0.5 rounded-full">
                      {left} left today
                    </span>
                  )}
                </div>
                <p className={`text-[10px] leading-tight mt-0.5 ${dailyStatus?.isLimitReached ? 'text-cyan-200' : 'text-slate-600'}`}>
                  {dailyStatus?.isLimitReached
                    ? `இன்றைய ${maxAttempts}/${maxAttempts} வாய்ப்பு முடிந்தது — ஸ்கிராட்ச் பூட்டப்பட்டது`
                    : isSun
                      ? 'Sunday Special: ஞாயிறு மட்டும் 4 முறை ஸ்கிராட்ச் செய்யலாம்'
                      : 'திங்கள் - சனி: தினமும் 3 முறை (ஞாயிறு 4 முறை)'}
                </p>
              </div>
            </div>

            {/* Dynamic Visual Slots & Pay ₹2 Button when frozen */}
            <div className="flex items-center gap-1.5 shrink-0">
              {dailyStatus?.isLimitReached && (
                <button
                  type="button"
                  onClick={() => setIsPayModalOpen(true)}
                  className="px-2.5 py-1 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-black text-[10px] shadow-sm cursor-pointer transition-all"
                >
                  Pay ₹2
                </button>
              )}
              {slots.map((slot) => {
                const isUsed = slot <= used;
                return (
                  <div
                    key={slot}
                    className={`w-5 h-5 rounded-lg flex items-center justify-center text-[10px] font-mono font-black border transition-all ${
                      isUsed
                        ? 'bg-rose-500 border-rose-600 text-white'
                        : 'bg-amber-50 border-amber-300 text-amber-800'
                    }`}
                    title={`Attempt slot ${slot} of ${maxAttempts}`}
                  >
                    {isUsed ? '✓' : slot}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* ========================================================================= */}
      {/* SCREEN 1: BILL NUMBER PAGE (MUST START AT 67800 OR ABOVE)                 */}
      {/* ========================================================================= */}
      {currentStep === 'bill_number' && (
        <div className="bg-white rounded-3xl border-2 border-amber-400 p-4 sm:p-5 shadow-lg space-y-4 animate-fadeIn">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 border border-amber-300 text-amber-900 text-xs font-black uppercase tracking-wider">
              <Receipt className="w-3.5 h-3.5 text-amber-700" />
              <span>Step 1: Bill Number (பில் எண்)</span>
            </div>
            <h2 className="text-base sm:text-lg font-black text-slate-900">
              Enter Your Store Receipt Number
            </h2>
            <p className="text-xs text-slate-600">
              பில் எண் உள்ளிடவும். குறைந்தபட்சம் எண் <strong className="text-rose-600 font-mono font-black">67800</strong> அல்லது அதற்கு மேல் இருக்க வேண்டும்.
            </p>
          </div>

          {/* Validation Rule Callout */}
          <div className="p-3 rounded-2xl bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-300/80 flex items-start gap-2.5">
            <div className="w-6 h-6 rounded-full bg-amber-500 text-white flex items-center justify-center text-xs font-black shrink-0 mt-0.5">
              ✓
            </div>
            <div className="text-xs space-y-0.5">
              <span className="font-black text-amber-950 block">
                Rule: Bill Number starts at 67800 (67800 or above)
              </span>
              <span className="text-[11px] text-amber-800 leading-tight block">
                எடுத்துக்காட்டு: 67801, 68000, 69500 (SS-67800+)
              </span>
            </div>
          </div>

          {/* Input Field with Scanner Button */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="input-bill-number" className="text-xs font-black text-slate-800 uppercase tracking-wider">
                Bill Number (பில் எண்)
              </label>
              <button
                type="button"
                onClick={() => setIsScannerOpen(true)}
                className="inline-flex items-center gap-1 text-[11px] font-black text-amber-900 bg-amber-100 hover:bg-amber-200 px-2.5 py-1 rounded-lg border border-amber-300 transition-colors cursor-pointer"
                title="Scan QR / Barcode"
              >
                <QrCode className="w-3.5 h-3.5 text-amber-700" />
                <span>Scan Receipt</span>
              </button>
            </div>

            <div className="relative">
              <input
                type="text"
                id="input-bill-number"
                value={billNumber}
                onChange={(e) => {
                  setBillNumber(e.target.value.toUpperCase());
                  setErrorMessage(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleNextFromBillNumber();
                  }
                }}
                placeholder="Enter Bill Number (e.g. 67801 or SS-67850)"
                className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-300 focus:bg-white focus:border-amber-500 focus:outline-none rounded-2xl text-base font-mono font-black text-slate-900 uppercase placeholder:text-slate-400 placeholder:normal-case placeholder:font-sans placeholder:text-xs"
                autoFocus
              />
            </div>
          </div>

          {/* Action Button: Next (Opens Pay ₹2 modal when frozen) */}
          <button
            type="button"
            id="btn-bill-number-next"
            disabled={isValidatingLimit}
            onClick={() => {
              if (dailyStatus?.isLimitReached) {
                setIsPayModalOpen(true);
              } else {
                handleNextFromBillNumber();
              }
            }}
            className={`w-full py-3.5 px-4 rounded-2xl font-black text-sm border-2 shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98 disabled:opacity-60 ${
              dailyStatus?.isLimitReached
                ? 'text-white bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 hover:from-amber-600 hover:to-rose-600 border-amber-300 shadow-amber-500/25'
                : 'text-white bg-gradient-to-r from-amber-600 via-rose-600 to-pink-600 hover:from-amber-700 hover:to-pink-700 border-amber-400 shadow-rose-600/30'
            }`}
          >
            <span>
              {dailyStatus?.isLimitReached
                ? '₹2 செலுத்தி 1 கூடுதல் ஸ்கிராட்ச் பெற (Pay ₹2 Unlock)'
                : isValidatingLimit
                  ? 'சரிபார்க்கிறது (Checking...)'
                  : 'Next (அடுத்த பக்கம்)'}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SCREEN 2: TOTAL AMOUNT PAGE (NO SUGGESTIONS) -> PROCESS BUTTON            */}
      {/* ========================================================================= */}
      {currentStep === 'bill_amount' && (
        <div className="bg-white rounded-3xl border-2 border-amber-400 p-4 sm:p-5 shadow-lg space-y-4 animate-fadeIn">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 border border-amber-300 text-amber-900 text-xs font-black uppercase tracking-wider">
              <IndianRupee className="w-3.5 h-3.5 text-amber-700" />
              <span>Step 2: Total Amount (மொத்த தொகை)</span>
            </div>
            <h2 className="text-base sm:text-lg font-black text-slate-900">
              Enter Total Bill Amount
            </h2>
            <p className="text-xs text-slate-600">
              உங்கள் பில்லின் மொத்த தொகையை உள்ளிடவும் (குறைந்தபட்சம் ₹99).
            </p>
          </div>

          {/* Confirmed Bill Number Badge with Edit Option */}
          <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Receipt className="w-4 h-4 text-emerald-600 shrink-0" />
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">
                  Confirmed Bill Number
                </span>
                <span className="text-sm font-mono font-black text-slate-900">
                  #{cleanBillNo}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setErrorMessage(null);
                setCurrentStep('bill_number');
              }}
              className="px-2.5 py-1 text-xs font-black text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg border border-rose-200 cursor-pointer"
            >
              Change (மாற்ற)
            </button>
          </div>

          {/* Clean Total Amount Input - NO SUGGESTIONS */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="input-bill-amount" className="text-xs font-black text-slate-800 uppercase tracking-wider">
                Total Amount (மொத்த தொகை)
              </label>
              <span className="text-[10px] font-black text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">
                Min ₹99
              </span>
            </div>
            <div className="relative flex items-center">
              <span className="absolute left-4 text-base font-black text-slate-400">₹</span>
              <input
                type="number"
                id="input-bill-amount"
                min="99"
                value={billAmount}
                onChange={(e) => {
                  setBillAmount(e.target.value);
                  setErrorMessage(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleProcessFromBillAmount();
                  }
                }}
                placeholder="Enter bill amount (e.g. 500)"
                className="w-full pl-9 pr-4 py-3 bg-slate-50 border-2 border-slate-300 focus:bg-white focus:border-amber-500 focus:outline-none rounded-2xl text-base font-mono font-black text-slate-900 placeholder:text-slate-400 placeholder:font-sans placeholder:text-xs"
                autoFocus
              />
            </div>
          </div>

          {/* Action Buttons: Back & Process */}
          <div className="grid grid-cols-3 gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setErrorMessage(null);
                setCurrentStep('bill_number');
              }}
              className="col-span-1 py-3 px-3 rounded-2xl font-black text-xs text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 flex items-center justify-center gap-1 cursor-pointer transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>

            <button
              type="button"
              id="btn-process-amount"
              disabled={isValidatingLimit}
              onClick={handleProcessFromBillAmount}
              className="col-span-2 py-3 px-4 rounded-2xl font-black text-sm text-white bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 hover:from-emerald-700 hover:to-teal-800 border-2 border-emerald-400 shadow-lg shadow-emerald-600/30 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98 disabled:opacity-60"
            >
              <span>{isValidatingLimit ? 'சரிபார்க்கிறது...' : 'Process (தொடர)'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SCREEN 3: SCRATCH CARD PAGE (WHATSAPP BUTTON APPEARS ONLY AFTER SCRATCH)  */}
      {/* ========================================================================= */}
      {currentStep === 'scratch_card' && (
        <div className="space-y-4 animate-fadeIn">
          {/* Bill Summary Banner */}
          <div className="bg-white rounded-2xl border border-amber-300 px-3.5 py-2 shadow-xs flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 truncate">
              <span className="font-mono font-black text-slate-900 truncate">
                Bill #{cleanBillNo}
              </span>
              <span className="text-slate-300">•</span>
              <span className="font-mono font-black text-rose-600">
                ₹{numAmount}
              </span>
            </div>
            {!isScratched && (
              <button
                type="button"
                onClick={() => {
                  setErrorMessage(null);
                  setCurrentStep('bill_amount');
                }}
                className="text-[10px] font-black text-slate-500 hover:text-slate-800 underline cursor-pointer"
              >
                Edit
              </button>
            )}
          </div>

          {/* Main New Year Scratch Card Container */}
          <div className="relative rounded-3xl p-3.5 sm:p-4 bg-gradient-to-br from-slate-950 via-indigo-950 to-violet-950 border-3 border-amber-400 shadow-xl text-white text-center overflow-hidden">
            {/* Shimmer background */}
            <div className="absolute -top-12 -right-12 w-32 h-32 rounded-full bg-amber-400/20 blur-2xl pointer-events-none animate-pulse" />
            <div className="absolute -bottom-12 -left-12 w-32 h-32 rounded-full bg-indigo-500/25 blur-2xl pointer-events-none animate-pulse" />

            <div className="mb-2 space-y-0.5">
              <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-200 text-[10px] font-black uppercase tracking-wider">
                <Sparkles className="w-3 h-3 text-amber-300 animate-newyear-spark" />
                <span>Step 3: Scratch Card (கார்டை தேய்க்கவும்)</span>
              </div>
              <h2 className="text-base sm:text-lg font-black text-amber-100 tracking-tight">
                🎆 New Year Mega Scratch Card
              </h2>
              <p className="text-[11px] text-indigo-200/90 font-medium">
                100% Guaranteed Surprise Gifts on Every Bill! (நிச்சயம் பரிசு உண்டு)
              </p>
            </div>

            {/* Scratch Surface Canvas Container */}
            <div className="relative w-full aspect-[4/3] max-h-56 rounded-2xl overflow-hidden bg-slate-900 border-2 border-amber-300/60 shadow-inner flex items-center justify-center mx-auto">
              {/* Prize Details Underneath Canvas */}
              <div className="absolute inset-0 p-3 sm:p-4 bg-gradient-to-b from-amber-100 via-white to-pink-50 text-slate-900 flex flex-col items-center justify-center text-center space-y-1.5 select-none animate-fadeIn">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-400 to-rose-500 text-white flex items-center justify-center text-2xl shadow-md border border-white">
                  {activePrize.name === 'Better Luck Next Time'
                    ? '🙏'
                    : activePrize.pointsReward
                      ? '🪙'
                      : '🎁'}
                </div>

                <div className="space-y-0.5">
                  <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-200 text-amber-950 font-mono">
                    {activePrize.tag || 'New Year Winner'}
                  </span>
                  <h3 className="text-sm sm:text-base font-black text-slate-950 leading-tight">
                    {activePrize.name}
                  </h3>
                  {activePrize.tamilName && (
                    <p className="text-[11px] font-bold text-rose-700 leading-tight">
                      {activePrize.tamilName}
                    </p>
                  )}
                </div>

                {/* Token Badge */}
                <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-900 text-amber-300 font-mono text-[10px] font-black shadow-xs">
                  <span>Token: {voucherCode}</span>
                </div>
              </div>

              {/* Gold Festive Scratch Canvas Overlay (Hidden once scratched) */}
              {!isScratched && (
                <canvas
                  ref={canvasRef}
                  width={340}
                  height={230}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    setIsDrawing(true);
                    scratch(e.clientX, e.clientY);
                  }}
                  onPointerMove={(e) => {
                    if (!isDrawing) return;
                    e.preventDefault();
                    scratch(e.clientX, e.clientY);
                  }}
                  onPointerUp={() => {
                    setIsDrawing(false);
                    lastPointRef.current = null;
                  }}
                  onPointerLeave={() => {
                    setIsDrawing(false);
                    lastPointRef.current = null;
                  }}
                  className="absolute inset-0 w-full h-full cursor-crosshair touch-none z-10"
                />
              )}
            </div>

            {/* Scratch Progress & 1-Tap Reveal */}
            <div className="mt-3">
              <div className="relative max-w-[260px] mx-auto h-7 rounded-full bg-black/40 border border-amber-300/60 overflow-hidden flex items-center justify-center px-3 shadow-inner">
                <div
                  className="absolute top-0 bottom-0 left-0 bg-gradient-to-r from-amber-400 via-rose-500 to-amber-300 transition-all duration-200"
                  style={{ width: `${isScratched ? 100 : scratchPercent}%` }}
                />
                <div className="relative z-10 flex items-center gap-1.5 text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-white drop-shadow-sm">
                  {isScratched ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
                      <span>Prize Unlocked! (திறக்கப்பட்டது)</span>
                    </>
                  ) : scratchPercent > 0 ? (
                    <>
                      <Sparkles className="w-3 h-3 text-amber-200 animate-spin" />
                      <span>Loading: {scratchPercent}% (தேய்க்கவும்)</span>
                    </>
                  ) : (
                    <>
                      <Flame className="w-3 h-3 text-amber-300 animate-pulse" />
                      <span>Rub Card to Open (தேய்க்கவும்)</span>
                    </>
                  )}
                </div>
              </div>

              {!isScratched && (
                <button
                  type="button"
                  onClick={handleFullReveal}
                  className="mt-2 text-xs text-amber-200 hover:text-white underline font-black cursor-pointer inline-flex items-center gap-1"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>1-Tap Fast Reveal (நேரடியாக திறக்க)</span>
                </button>
              )}
            </div>
          </div>

          {/* ========================================================================= */}
          {/* WHATSAPP BUTTON (APPEARS ONLY AFTER SCRATCHING)                           */}
          {/* "scratch panunathum whatsapp button varanum"                              */}
          {/* ========================================================================= */}
          {isScratched ? (
            <div className="space-y-3 pt-1 animate-fadeIn">
              <div className="p-3 rounded-2xl bg-emerald-50 border-2 border-emerald-300 text-center space-y-1">
                <span className="text-xs font-black text-emerald-900 block">
                  {activePrize.name === 'Better Luck Next Time'
                    ? '🙏 நன்றி! அடுத்த முறை நிச்சயம் வெற்றி பெறுவீர்கள்!'
                    : '🎉 வாழ்த்துகள்! நீங்கள் பரிசு வென்றுள்ளீர்கள்!'}
                </span>
                <span className="text-[11px] text-emerald-700 font-bold block">
                  Click below to send your scratch card details to WhatsApp (917299399199)
                </span>
              </div>

              {/* Big prominent Send to WhatsApp Button */}
              <button
                type="button"
                id="btn-send-to-whatsapp"
                onClick={handleSendToWhatsApp}
                className="w-full py-3.5 px-4 rounded-2xl font-black text-sm text-white bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 hover:from-emerald-700 hover:to-teal-800 border-2 border-emerald-400 shadow-xl shadow-emerald-600/30 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98 animate-bounceOnce"
                title="Send to WhatsApp (வாட்ஸ்அப் பகிர்வு)"
              >
                <MessageCircle className="w-5 h-5 text-white animate-pulse" />
                <span>Send to WhatsApp (வாட்ஸ்அப்பில் அனுப்பவும்)</span>
              </button>

              {/* Secondary Actions */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  id="btn-send-to-claim"
                  onClick={handleSendToClaim}
                  className={`py-2.5 px-3 rounded-xl font-black text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer border ${
                    isClaimed
                      ? 'bg-emerald-600 text-white border-emerald-500 shadow-xs'
                      : 'bg-amber-100 hover:bg-amber-200 text-amber-950 border-amber-300 shadow-xs'
                  }`}
                  title="Send to Claim (பரிசை கிளைம் செய்)"
                >
                  {isClaimed ? (
                    <Check className="w-3.5 h-3.5 text-white" />
                  ) : (
                    <Award className="w-3.5 h-3.5 text-amber-700" />
                  )}
                  <span className="truncate">
                    {isClaimed ? 'Claimed ✓' : 'Send to Claim (கவுண்டர்)'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (dailyStatus?.isLimitReached) {
                      setIsPayModalOpen(true);
                    } else {
                      handleResetCardAndRestart();
                    }
                  }}
                  className={`py-2.5 px-3 rounded-xl font-black text-xs border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    dailyStatus?.isLimitReached
                      ? 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white border-amber-400 shadow-sm'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300'
                  }`}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span className="truncate">
                    {dailyStatus?.isLimitReached ? 'Pay ₹2 for Extra Scratch' : 'Scratch Another Bill'}
                  </span>
                </button>
              </div>
            </div>
          ) : (
            /* Helper notice while user has not scratched yet */
            <div className="p-3 rounded-2xl bg-white border border-amber-200 text-center space-y-1">
              <span className="text-xs font-bold text-slate-700 block">
                👆 கார்டை விரலால் தேய்க்கவும் அல்லது &quot;1-Tap Fast Reveal&quot; கொடுக்கவும்.
              </span>
              <span className="text-[11px] text-slate-500 block">
                கார்டை தேய்த்தவுடன் வாட்ஸ்அப் பட்டன் தோன்றும் (WhatsApp button appears after scratch).
              </span>
            </div>
          )}
        </div>
      )}

      {/* Barcode / QR Scanner Modal for Bill Number */}
      <BarcodeScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onScanSuccess={handleScanSuccess}
        title="Scan Bill QR Code (பில் QR ஸ்கேனர்)"
        subtitle="Point camera at your SS Super Market receipt barcode or QR code"
        isQRMode={true}
      />

      {/* Pay ₹2 Extra Scratch Unlock Modal */}
      <DailyLimitModal
        isOpen={isPayModalOpen}
        onClose={() => setIsPayModalOpen(false)}
        identifier={effectivePhone}
        onUnlockedExtraScratch={(status) => {
          setDailyStatus(status);
          setErrorMessage(null);
          if (currentStep === 'scratch_card' && isScratched) {
            handleResetCardAndRestart();
          }
        }}
        message={dailyStatus?.message}
        tamilMessage={dailyStatus?.tamilMessage}
        attemptsToday={dailyStatus?.attemptsToday}
        maxDailyAttempts={dailyStatus?.maxDailyAttempts}
      />
    </div>
  );
};
