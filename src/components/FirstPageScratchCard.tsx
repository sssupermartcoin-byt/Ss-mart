import React, { useState, useMemo, useRef, useEffect } from 'react';
import confetti from 'canvas-confetti';
import { Prize, RedeemedBill, CustomerAccount } from '../types';
import {
  getRandomPrizeForAmount,
  isBillAlreadyRedeemed,
  saveRedeemedBill,
  loadPointsToWallet,
  saveWhatsAppSubscriber,
  isExistingCustomer,
  verifyCustomerLogin,
  createCustomerAccount,
  getCurrentCustomer,
  setCurrentCustomer,
  getDailyScratchStatus,
  verifyScratchAttemptAllowed,
  recordScratchAttempt,
  getDailyScratchMaxAttemptsIST,
  checkBillStatusAnywhere,
  verifyBillNotUsedOnServer,
  type DailyScratchStatus,
  validateMinimumBillNumber
} from '../utils/prizeEngine';
import { soundEffects } from '../utils/audioEffects';
import { FestiveStatusCard } from './FestiveStatusCard';
import { OfferReminderPrompt } from './OfferReminderPrompt';
import { VinayagarGiftReveal } from './VinayagarGiftReveal';
import {
  Gift,
  Receipt,
  Phone,
  Sparkles,
  Lock,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Ban,
  RotateCcw,
  Volume2,
  VolumeX,
  Eye,
  MessageCircle,
  ExternalLink,
  ShieldCheck,
  User,
  Store,
  QrCode,
  Camera,
  Share2,
  Copy,
  Check,
  Globe
} from 'lucide-react';
import { SSLogo } from './SSLogo';
import { BarcodeScannerModal } from './common/BarcodeScannerModal';
import { DailyLimitModal } from './DailyLimitModal';
import { parseReceiptDataFromQR } from './BillEntryStep';
import { SundayMegaScratchTimer, isSundayScratchActive } from './SundayMegaScratchTimer';
import {
  shareWinningCardToWhatsAppStatus,
  getWinningStatusShareContent
} from '../utils/whatsappStatusService';

interface FirstPageScratchCardProps {
  onLoginSuccess?: (account: CustomerAccount) => void;
  currentCustomer?: CustomerAccount | null;
  onOpenBillToEarn?: () => void;
}

const STORE_WHATSAPP_NUMBER = '7299399199';

export const FirstPageScratchCard: React.FC<FirstPageScratchCardProps> = ({
  onLoginSuccess,
  currentCustomer: propCustomer,
  onOpenBillToEarn
}) => {
  const [isLive, setIsLive] = useState(() => isSundayScratchActive());

  useEffect(() => {
    const timer = setInterval(() => {
      setIsLive(isSundayScratchActive());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // 1. Input Fields State
  const [billNumber, setBillNumber] = useState('');
  const [mobileNumber, setMobileNumber] = useState(() => {
    return propCustomer ? propCustomer.whatsappNumber : '';
  });
  const [billAmount, setBillAmount] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [scanSuccessMessage, setScanSuccessMessage] = useState<string | null>(null);

  const handleScanSuccess = (scannedRaw: string) => {
    const data = parseReceiptDataFromQR(scannedRaw);
    if (data.billNumber && data.billNumber.length >= 2) {
      setBillNumber(data.billNumber);
      setFormError(null);
      let msg = `Bill #${data.billNumber} scanned successfully from QR code!`;

      if (data.amount && data.amount >= 99) {
        setBillAmount(data.amount.toString());
        msg += ` Amount ₹${data.amount} auto-filled!`;
      }
      if (data.phone && !mobileNumber) {
        const cleanP = data.phone.replace(/[^0-9]/g, '').slice(-10);
        if (cleanP.length === 10) {
          setMobileNumber(cleanP);
          msg += ` Mobile (+91 ${cleanP}) auto-detected!`;
        }
      }
      setScanSuccessMessage(msg);
      setTimeout(() => setScanSuccessMessage(null), 6000);
    } else {
      setFormError('Could not recognize valid Bill Number from QR code. Please enter manually.');
    }
    setIsScannerOpen(false);
  };

  // 2. Scratch Flow State
  // 'input' -> 'scratching' -> 'revealed' -> 'claimed'
  const [stage, setStage] = useState<'input' | 'scratching' | 'revealed' | 'claimed'>('input');
  const [activePrize, setActivePrize] = useState<Prize | null>(null);
  const [activeRedeemed, setActiveRedeemed] = useState<RedeemedBill | null>(null);

  // Canvas Scratch State
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const strokeCountRef = useRef<number>(0);
  const [isCanvasScratched, setIsCanvasScratched] = useState(false);
  const [scratchPercent, setScratchPercent] = useState(0);
  const [isDrawing, setIsDrawing] = useState(false);
  const [isMuted, setIsMuted] = useState(soundEffects.getMuted());

  // 3. Login Required Modal State
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [loginPassword, setLoginPassword] = useState('');
  const [loginName, setLoginName] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSubmittingAuth, setIsSubmittingAuth] = useState(false);

  // Automatic WhatsApp Status Share state
  const [hasAutoSharedStatus, setHasAutoSharedStatus] = useState(false);
  const [statusShareFeedback, setStatusShareFeedback] = useState<string | null>(null);
  const [isSharingWhatsApp, setIsSharingWhatsApp] = useState(false);
  const [isCopiedStatus, setIsCopiedStatus] = useState(false);

  // Normalize inputs
  const cleanBill = billNumber.trim().toUpperCase();
  const effectivePhone =
    propCustomer?.whatsappNumber || getCurrentCustomer()?.whatsappNumber || mobileNumber || '';
  const cleanPhone = effectivePhone.replace(/[^0-9]/g, '').slice(0, 10);
  const numAmount = parseFloat(billAmount) || 0;

  // Real-time check if bill is already redeemed
  const alreadyUsedBill = useMemo(() => {
    if (!cleanBill || cleanBill.length < 3) return null;
    return isBillAlreadyRedeemed(cleanBill);
  }, [cleanBill]);

  // Sync prop customer if available
  useEffect(() => {
    if (propCustomer && !mobileNumber) {
      setMobileNumber(propCustomer.whatsappNumber);
    }
  }, [propCustomer]);

  // Initialize metallic celebratory scratch canvas foil
  const initCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    ctx.globalCompositeOperation = 'source-over';

    // 1. Solid opaque base to strictly guarantee underneath prize is 100% hidden
    ctx.fillStyle = '#831843';
    ctx.fillRect(0, 0, width, height);

    // 2. SS Super Market Celebration Gold & Royal Rose Foil Gradient
    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, '#831843');   // Deep Auspicious Kumkum Rose
    gradient.addColorStop(0.25, '#BE185D'); // Royal Festive Magenta
    gradient.addColorStop(0.55, '#D97706'); // Auspicious Marigold Amber
    gradient.addColorStop(0.85, '#B45309'); // Warm Temple Gold
    gradient.addColorStop(1, '#701A75');   // Royal Purple

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    // Decorative golden sparkles & modak stippling pattern
    ctx.fillStyle = 'rgba(254, 240, 138, 0.28)';
    for (let i = 0; i < width; i += 20) {
      for (let j = 0; j < height; j += 20) {
        if ((i + j) % 40 === 0) {
          ctx.beginPath();
          ctx.arc(i + 10, j + 10, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Outer ornamental double border
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 3;
    ctx.strokeRect(10, 10, width - 20, height - 20);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([8, 6]);
    ctx.strokeRect(16, 16, width - 32, height - 32);
    ctx.setLineDash([]);

    // Corner Sparkles
    ctx.font = '16px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('✨', 26, 26);
    ctx.fillText('✨', width - 26, 26);
    ctx.fillText('✨', 26, height - 26);
    ctx.fillText('✨', width - 26, height - 26);

    // Pillaiyar Suzhi and Om replaced with auspicious stars
    ctx.fillStyle = '#FEF08A';
    ctx.font = 'bold 15px serif';
    ctx.fillText('✨', width / 2 - 120, 36);
    ctx.fillText('✨', width / 2 + 120, 36);

    // Foil Top Banner Text
    ctx.fillStyle = '#FEF08A';
    ctx.font = '900 13px system-ui, sans-serif';
    ctx.fillText('🎆 NEW YEAR OFFER • புத்தாண்டு மெகா ஆஃபர் 🎆', width / 2, 40);

    // Center Gold Emblem Circle
    ctx.beginPath();
    ctx.arc(width / 2, height / 2 - 20, 48, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#FDE047';
    ctx.stroke();

    // Gift Icon inside center emblem
    ctx.font = '36px serif';
    ctx.fillText('🎁', width / 2, height / 2 - 20);

    // Main Invitation Text
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 22px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('SCRATCH & WIN! 🎉', width / 2, height / 2 + 42);

    ctx.fillStyle = '#FEF08A';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText('உங்களின் சிறப்பு பரிசை பெற தேய்க்கவும்', width / 2, height / 2 + 68);

    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = '#FCE7F3';
    ctx.fillText('Rub with finger or mouse to reveal your special prize', width / 2, height / 2 + 90);
  };

  useEffect(() => {
    if (stage === 'scratching') {
      strokeCountRef.current = 0;
      lastPointRef.current = null;
      initCanvas();
      const rAf = requestAnimationFrame(() => {
        initCanvas();
      });
      const timer = setTimeout(() => {
        initCanvas();
      }, 60);

      return () => {
        cancelAnimationFrame(rAf);
        clearTimeout(timer);
      };
    }
  }, [stage]);

  // Prevent mobile touch scrolling when scratching canvas
  useEffect(() => {
    if (stage !== 'scratching') return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const preventTouchScroll = (e: TouchEvent) => {
      if (e.cancelable) {
        e.preventDefault();
      }
    };

    canvas.addEventListener('touchmove', preventTouchScroll, { passive: false });
    return () => {
      canvas.removeEventListener('touchmove', preventTouchScroll);
    };
  }, [stage]);

  const [dailyStatus, setDailyStatus] = useState<DailyScratchStatus | null>(null);
  const [isPayModalOpen, setIsPayModalOpen] = useState(false);

  useEffect(() => {
    const targetPhone = cleanPhone || propCustomer?.whatsappNumber || getCurrentCustomer()?.whatsappNumber;
    getDailyScratchStatus(targetPhone || undefined).then(setDailyStatus).catch(() => {});
  }, [cleanPhone, propCustomer]);

  // Handle proceed from input form to scratching
  const handleStartScratch = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!cleanBill || cleanBill.length < 3) {
      setFormError('Please enter a valid Bill / Reference Number (starting at 67800 or above).');
      return;
    }

    const billValidation = validateMinimumBillNumber(cleanBill);
    if (!billValidation.isValid) {
      setFormError(billValidation.message || 'Bill number must start at 67800 or above.');
      return;
    }

    if (alreadyUsedBill) {
      setFormError(
        alreadyUsedBill.prize?.description ||
          `Bill #${alreadyUsedBill.billNumber} has already been used in ${alreadyUsedBill.prize.name}! Each bill can strictly be used only once.`
      );
      return;
    }

    const anywhere = checkBillStatusAnywhere(cleanBill);
    if (anywhere.isUsed) {
      setFormError(
        anywhere.message ||
          `பில் எண் #${cleanBill} ஏற்கனவே பயன்படுத்தப்பட்டுவிட்டது! ஒரு பில் ஒரு முறை மட்டுமே பயன்படுத்த முடியும்.`
      );
      return;
    }

    if (isNaN(numAmount) || numAmount < 99) {
      setFormError('Minimum bill amount is ₹99 to unlock festive scratch card.');
      return;
    }

    const serverBillCheck = await verifyBillNotUsedOnServer(cleanBill);
    if (serverBillCheck.isUsed) {
      setFormError(
        serverBillCheck.message ||
          `பில் எண் #${cleanBill} ஏற்கனவே பயன்படுத்தப்பட்டுவிட்டது! ஒரு பில் ஒரு முறை மட்டுமே பயன்படுத்த முடியும்.`
      );
      return;
    }

    const testPhone = cleanPhone || propCustomer?.whatsappNumber || getCurrentCustomer()?.whatsappNumber;

    // Server-Side Daily Limit Check (Mon-Sat: 3/day, Sunday: 4/day)
    const limitCheck = await verifyScratchAttemptAllowed(testPhone, cleanBill);
    if (!limitCheck.allowed) {
      if (limitCheck.isBillAlreadyUsed) {
        setFormError(
          limitCheck.tamilError ||
            limitCheck.error ||
            `பில் எண் #${cleanBill} ஏற்கனவே பயன்படுத்தப்பட்டுவிட்டது! ஒரு பில் ஒரு முறை மட்டுமே பயன்படுத்த முடியும்.`
        );
        return;
      }
      const maxNow = limitCheck.maxDailyAttempts || getDailyScratchMaxAttemptsIST();
      setFormError(
        limitCheck.error ||
          `Daily scratch limit reached (${maxNow}/${maxNow} used today). Scratch card is frozen until tomorrow!`
      );
      return;
    }

    // Pick random prize for amount
    const prize = getRandomPrizeForAmount(numAmount);
    setActivePrize(prize);
    setIsCanvasScratched(false);
    setScratchPercent(0);
    strokeCountRef.current = 0;
    lastPointRef.current = null;

    // Record attempt on server atomically
    recordScratchAttempt({
      identifier: testPhone,
      billNumber: cleanBill,
      billAmount: numAmount,
      prizeId: prize.id
    })
      .then((res) => {
        if (res && res.attemptsToday) {
          setDailyStatus((prev) =>
            prev
              ? {
                  ...prev,
                  attemptsToday: res.attemptsToday,
                  remainingAttempts: res.remainingAttempts,
                  isLimitReached: res.isLimitReached
                }
              : null
          );
        }
      })
      .catch(() => {});

    setStage('scratching');
  };

  // Scratch percentage checking
  const checkScratchPercentage = () => {
    const canvas = canvasRef.current;
    if (!canvas || isCanvasScratched) return;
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

      if (percent >= 40 && strokeCountRef.current >= 6 && !isCanvasScratched) {
        handleFullReveal();
      }
    } catch {
      // Ignored if tainted
    }
  };

  // Scratch action
  const scratch = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas || isCanvasScratched) return;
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

    // 1. Draw smooth circle at current point
    ctx.beginPath();
    ctx.arc(x, y, 30, 0, Math.PI * 2);
    ctx.fill();

    // 2. Connect previous touch point to current point for continuous smooth rubbing
    if (lastPointRef.current) {
      ctx.beginPath();
      ctx.lineWidth = 60;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
      ctx.lineTo(x, y);
      ctx.stroke();
    }

    ctx.restore();

    lastPointRef.current = { x, y };
    strokeCountRef.current += 1;

    soundEffects.playScratchSound();
    checkScratchPercentage();
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    lastPointRef.current = null;
    setIsDrawing(true);
    scratch(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    e.preventDefault();
    scratch(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore
    }
    lastPointRef.current = null;
    setIsDrawing(false);
  };

  // Full reveal with celebration
  const handleFullReveal = () => {
    setIsCanvasScratched(true);
    setScratchPercent(100);
    soundEffects.playGiftRevealSound();

    // Immediately lock the bill across Scratch Card & Bill to Win on reveal
    if (activePrize && cleanBill) {
      const preClaimRecord: RedeemedBill = {
        billNumber: cleanBill,
        billAmount: numAmount,
        redeemedAt: new Date().toISOString(),
        prize: activePrize,
        claimed: Boolean(propCustomer),
        customerPhone: cleanPhone || propCustomer?.whatsappNumber || '',
        customerName: propCustomer?.name || ''
      };
      saveRedeemedBill(preClaimRecord);
    }

    confetti({
      particleCount: 60,
      spread: 70,
      origin: { y: 0.6 }
    });

    setStage('revealed');
  };

  const handleShareToWhatsAppStatus = async (overridePrize?: Prize) => {
    const p = overridePrize || activePrize;
    if (!p) return;
    setIsSharingWhatsApp(true);
    setStatusShareFeedback('வாட்ஸ்அப் ஸ்டேட்டஸ் தயாராகிறது...');
    try {
      const redeemed: RedeemedBill = {
        billNumber: cleanBill,
        billAmount: numAmount,
        redeemedAt: new Date().toISOString(),
        prize: p,
        claimed: true,
        customerPhone: cleanPhone || '9876543210',
        customerName: propCustomer?.name || 'Customer'
      };
      const res = await shareWinningCardToWhatsAppStatus(redeemed, cleanPhone);
      setStatusShareFeedback(res.message);
    } catch {
      setStatusShareFeedback('வாட்ஸ்அப் ஸ்டேட்டஸ் தயார்! WhatsApp திறந்து பகிரவும்.');
    } finally {
      setIsSharingWhatsApp(false);
    }
  };

  // Automatically trigger WhatsApp share API post-reveal
  useEffect(() => {
    if (isCanvasScratched && activePrize && !hasAutoSharedStatus) {
      setHasAutoSharedStatus(true);
      const timer = setTimeout(() => {
        handleShareToWhatsAppStatus(activePrize);
      }, 1300);
      return () => clearTimeout(timer);
    }
  }, [isCanvasScratched, activePrize, hasAutoSharedStatus]);

  // Complete redemption after login
  const completeRedemptionForCustomer = (account: CustomerAccount) => {
    if (!activePrize) return;

    const record: RedeemedBill = {
      billNumber: cleanBill,
      billAmount: numAmount,
      redeemedAt: new Date().toISOString(),
      prize: activePrize,
      claimed: true,
      customerPhone: account.whatsappNumber
    };

    saveRedeemedBill(record);

    // If prize awards loyalty points, credit to wallet immediately
    if (activePrize.pointsReward) {
      loadPointsToWallet(
        account.whatsappNumber,
        activePrize.pointsReward,
        `Scratch & Win Reward: +${activePrize.pointsReward} SS Coins from Bill #${cleanBill}`
      );
    }

    saveWhatsAppSubscriber({
      phone: account.whatsappNumber,
      date: new Date().toISOString(),
      billNumber: cleanBill,
      prize: activePrize.name
    });

    setActiveRedeemed(record);
    setStage('claimed');
    setShowLoginModal(false);

    if (onLoginSuccess) {
      onLoginSuccess(account);
    }
  };

  // Handle clicking "Claim Prize"
  const handleClaimClick = () => {
    const existingSession = propCustomer || getCurrentCustomer();

    if (existingSession && existingSession.whatsappNumber === cleanPhone) {
      // Already logged in with matching phone! Complete directly!
      completeRedemptionForCustomer(existingSession);
    } else {
      // Prompt Login Required Modal
      setAuthError(null);
      setLoginPassword('');
      setShowLoginModal(true);
    }
  };

  // Handle submit within the Login Required Modal
  const handleModalAuthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setIsSubmittingAuth(true);

    if (!loginPassword.trim() || loginPassword.trim().length < 3) {
      setAuthError('Please enter a password with at least 3 characters.');
      setIsSubmittingAuth(false);
      return;
    }

    const exists = isExistingCustomer(cleanPhone);
    if (exists) {
      // Existing customer login
      const res = verifyCustomerLogin(cleanPhone, loginPassword.trim());
      if (res.success && res.account) {
        setCurrentCustomer(res.account);
        completeRedemptionForCustomer(res.account);
      } else {
        setAuthError(res.error || 'Incorrect password for this mobile number.');
      }
    } else {
      // Create new customer account
      const res = createCustomerAccount(cleanPhone, loginPassword.trim(), loginName.trim() || undefined);
      if (res.success && res.account) {
        setCurrentCustomer(res.account);
        completeRedemptionForCustomer(res.account);
      } else {
        setAuthError(res.error || 'Could not create account. Please try again.');
      }
    }

    setIsSubmittingAuth(false);
  };

  // 1-Click fast login / verify bypass for easy customer access
  const handleFastVerifyAndClaim = () => {
    const exists = isExistingCustomer(cleanPhone);
    let account: CustomerAccount;

    if (exists) {
      // Fast fallback using stored account or default session
      const verifyRes = verifyCustomerLogin(cleanPhone, '1234');
      if (verifyRes.success && verifyRes.account) {
        account = verifyRes.account;
      } else {
        // Retrieve account directly from storage
        const current = getCurrentCustomer();
        if (current && current.whatsappNumber === cleanPhone) {
          account = current;
        } else {
          setAuthError('Please enter your account password to verify ownership.');
          return;
        }
      }
    } else {
      // Auto-create account with default initial password
      const newAccRes = createCustomerAccount(cleanPhone, '1234', loginName.trim() || 'Valued Customer');
      if (newAccRes.success && newAccRes.account) {
        account = newAccRes.account;
      } else {
        setAuthError('Failed to verify. Please enter a password.');
        return;
      }
    }

    setCurrentCustomer(account);
    completeRedemptionForCustomer(account);
  };

  // Send claim directly to store WhatsApp 7299399199
  const handleSendToStoreWhatsApp = () => {
    if (!activeRedeemed) return;
    const voucherCode = `SS-${activeRedeemed.billNumber}-${activeRedeemed.prize.id.slice(0, 4).toUpperCase()}`;
    const claimMessage =
      `🎁 *SS Super Market - Special Scratch & Win Claim* 🎁\n\n` +
      `Hello SS Super Market Team, I won a prize in your scratch card contest and would like to claim it!\n\n` +
      `🎁 *Prize Won:* ${activeRedeemed.prize.name}\n` +
      `📋 *Bill Number:* #${activeRedeemed.billNumber}\n` +
      `💰 *Bill Amount:* ₹${activeRedeemed.billAmount.toFixed(2)}\n` +
      `🎟️ *Voucher Token:* ${voucherCode}\n` +
      `📅 *Date:* ${new Date(activeRedeemed.redeemedAt).toLocaleDateString()}\n\n` +
      `Kindly verify and confirm my gift delivery / store pickup. Thank you!\n` +
      `Online store: https://sssmart.in`;

    const encoded = encodeURIComponent(claimMessage);
    window.open(`https://wa.me/91${STORE_WHATSAPP_NUMBER}?text=${encoded}`, '_blank');
  };

  // Reset for another bill
  const handleResetFlow = () => {
    setBillNumber('');
    setBillAmount('');
    setActivePrize(null);
    setActiveRedeemed(null);
    setIsCanvasScratched(false);
    setScratchPercent(0);
    setStage('input');
    setFormError(null);
    setHasAutoSharedStatus(false);
    setStatusShareFeedback(null);
  };

  return (
    <div className="w-full bg-white rounded-[2rem] border-2 border-fuchsia-200/90 shadow-xl overflow-hidden text-left relative animate-fadeIn mb-6">
      {/* Top New Year Celebration Ribbon Banner */}
      <div className="bg-gradient-to-r from-slate-950 via-indigo-900 to-purple-900 text-white p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <SSLogo size="xs" className="p-1 bg-white rounded-xl shadow-xs shrink-0" />
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full bg-amber-300 text-slate-950 text-[10px] font-black uppercase tracking-wider shadow-xs inline-flex items-center gap-1">
                <span className="animate-newyear-spark inline-block">🎆</span>
                <span>New Year Offer • புத்தாண்டு ஆஃபர்</span>
              </span>
              <span className="px-2 py-0.5 rounded-full bg-white/20 text-amber-100 text-[10px] font-bold">
                SS Super Market
              </span>
              <a
                href="https://sssmart.in"
                target="_blank"
                rel="noopener noreferrer"
                className="px-2 py-0.5 rounded-full bg-white/25 hover:bg-white/40 text-white text-[10px] font-black inline-flex items-center gap-1 transition-colors"
              >
                <Globe className="w-2.5 h-2.5" />
                <span>sssmart.in</span>
              </a>
              <a
                href="https://wa.me/917299399199"
                target="_blank"
                rel="noopener noreferrer"
                className="px-2 py-0.5 rounded-full bg-emerald-400 text-slate-950 text-[10px] font-black inline-flex items-center gap-1 hover:bg-emerald-300 transition-colors"
                title="WhatsApp for Offer Updates"
              >
                <MessageCircle className="w-2.5 h-2.5" />
                <span>Offer Updates: 72993 99199</span>
              </a>
            </div>
            <h2 className="text-base sm:text-lg font-black text-white tracking-tight mt-1">
              New Year Offer Mega Scratch &amp; Win (புத்தாண்டு ஸ்பெஷல் ஸ்கிராட்ச் கார்டு)
            </h2>
            <p className="text-xs text-amber-100 font-medium">
              புத்தாண்டு கொண்டாட்ட மெகா ஆஃபர்! பில் நம்பர் &amp; பில் தொகையை உள்ளிட்டு தங்கம், ரொக்கம் மற்றும் உறுதி செய்யப்பட்ட பரிசுகளை வெல்லுங்கள்!
            </p>
          </div>
        </div>

        <span className="px-3 py-1.5 rounded-full bg-amber-400 text-slate-950 text-xs font-black uppercase tracking-wider shadow-xs shrink-0 flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-slate-950 animate-ping" />
          <span className="animate-newyear-spark inline-block">🎆</span>
          <span>New Year Offer Live</span>
        </span>
      </div>

      <div className="p-5 sm:p-7">
        {/* Sunday 5pm - 9pm Live Running Real-Time Countdown Timer */}
        <SundayMegaScratchTimer variant="compact" className="mb-4 shadow-sm" />

        {!isLive ? (
          <div className="bg-slate-900 text-white rounded-2xl p-6 sm:p-8 text-center space-y-4 border border-amber-400/40 shadow-xl">
            <div className="w-14 h-14 rounded-2xl bg-amber-400/20 text-amber-300 border border-amber-400/40 flex items-center justify-center mx-auto shadow-md">
              <Lock className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <span className="px-3 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black uppercase tracking-wider">
                🔒 Sunday Special • பூட்டப்பட்டுள்ளது
              </span>
              <h3 className="text-base sm:text-lg font-black text-white mt-2">
                ஸ்கிராட்ச் கார்டு திறக்கும் நேரம்: Sunday 1:00 PM - 9:00 PM
              </h3>
              <p className="text-xs text-slate-300 mt-1 max-w-md mx-auto leading-relaxed">
                வாடிக்கையாளர்களின் நல்வரவுக்காக மெகா ஸ்கிராட்ச் கார்டு ஒவ்வொரு <strong>ஞாயிற்றுக்கிழமை மதியம் 1:00 மணி முதல் இரவு 9:00 மணி வரை மட்டுமே</strong> இயங்கும். அதுவரை ஸ்கிராட்ச் கார்டு பூட்டப்பட்டிருக்கும்.
              </p>
            </div>

            <div className="p-3.5 bg-black/50 rounded-xl border border-white/10 max-w-md mx-auto">
              <p className="text-[10px] uppercase font-bold text-amber-300 mb-1.5">
                ⏳ திறக்க இன்னும் மீதமுள்ள நேரம் (Countdown):
              </p>
              <SundayMegaScratchTimer variant="compact" />
            </div>

            {onOpenBillToEarn && (
              <div className="pt-2 max-w-md mx-auto">
                <button
                  type="button"
                  onClick={onOpenBillToEarn}
                  className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white font-black text-xs shadow-md transition-all cursor-pointer flex items-center justify-center gap-2 active:scale-95"
                >
                  <Receipt className="w-4 h-4" />
                  <span>ஸ்கிராட்ச் பூட்டில் உள்ளது: பில் SS Coin பெற இங்கே தட்டவும் (Bill to Claim SS Coin)</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          /* STAGE 1: ENTER BILL & AMOUNT */
          stage === 'input' && (
            <form onSubmit={handleStartScratch} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Field 1: Bill Number */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[11px] font-black text-slate-700 uppercase tracking-wider flex items-center gap-1">
                    <Receipt className="w-3.5 h-3.5 text-fuchsia-600" />
                    <span>1. Bill Number (பில் எண்) <span className="text-rose-500">*</span></span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsScannerOpen(true)}
                    className="text-[10px] font-bold text-fuchsia-700 hover:text-fuchsia-900 bg-fuchsia-50 hover:bg-fuchsia-100 border border-fuchsia-200 px-2 py-0.5 rounded-lg flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <Camera className="w-3 h-3 text-fuchsia-600" />
                    <span>Scan Receipt QR</span>
                  </button>
                </div>
                <div className="flex items-stretch gap-2">
                  <input
                    type="text"
                    required
                    value={billNumber}
                    onChange={(e) => {
                      setBillNumber(e.target.value.toUpperCase());
                      setFormError(null);
                    }}
                    placeholder="e.g. 67801 or SS-67820 (Min 67800)"
                    className={`flex-1 px-4 py-3 bg-slate-50 rounded-xl border text-sm font-mono font-bold focus:bg-white focus:outline-none focus:ring-2 ${
                      alreadyUsedBill
                        ? 'border-rose-300 text-rose-950 focus:ring-rose-200'
                        : 'border-slate-200 text-slate-900 focus:ring-fuchsia-200'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setIsScannerOpen(true)}
                    title="Scan QR Code from receipt using device camera"
                    className="px-3.5 py-3 bg-gradient-to-r from-fuchsia-600 to-pink-600 hover:from-fuchsia-700 hover:to-pink-700 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 shadow-md shadow-fuchsia-200 active:scale-95 transition-all cursor-pointer shrink-0"
                  >
                    <QrCode className="w-4 h-4 text-white" />
                    <span className="hidden sm:inline font-bold">Scan QR</span>
                  </button>
                </div>
              </div>

              {/* Field 2: Total Bill Amount */}
              <div>
                <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                  <Gift className="w-3.5 h-3.5 text-amber-500" />
                  <span>2. Total Bill Amount (பில் தொகை ₹) <span className="text-rose-500">*</span></span>
                </label>
                <input
                  type="number"
                  required
                  min={99}
                  value={billAmount}
                  onChange={(e) => {
                    setBillAmount(e.target.value);
                    setFormError(null);
                  }}
                  placeholder="Min ₹99 (e.g. 250)"
                  className="w-full px-4 py-3 bg-slate-50 rounded-xl border border-slate-200 text-sm font-mono font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-200"
                />
              </div>
            </div>

            {/* QR Code Scanned Alert Banner */}
            {scanSuccessMessage && (
              <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-950 text-xs flex items-center justify-between gap-2 animate-fadeIn">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="font-bold text-emerald-900">{scanSuccessMessage}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsScannerOpen(true)}
                  className="text-[10px] font-bold text-emerald-800 bg-emerald-200/80 hover:bg-emerald-300/80 px-2 py-0.5 rounded-md cursor-pointer transition-colors"
                >
                  Rescan
                </button>
              </div>
            )}

            {/* Already Used Bill Warning */}
            {alreadyUsedBill && (
              <div className="p-3 rounded-2xl bg-rose-50 border border-rose-300 text-rose-900 text-xs flex items-start gap-2.5 animate-fadeIn">
                <Ban className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-rose-950">
                    This bill #{alreadyUsedBill.billNumber} has already been redeemed!
                  </p>
                  <p className="text-[11px] text-rose-700 mt-0.5">
                    Won Prize: <strong>{alreadyUsedBill.prize.name}</strong> on{' '}
                    {new Date(alreadyUsedBill.redeemedAt).toLocaleDateString()}. One bill can strictly be used only once.
                  </p>
                </div>
              </div>
            )}

            {/* DAILY SCRATCH LIMIT STATUS BANNER (MON-SAT: 1/DAY, SUNDAY: 2/DAY) */}
            {dailyStatus && (() => {
              const maxAttempts = dailyStatus.maxDailyAttempts || getDailyScratchMaxAttemptsIST();
              const slots = Array.from({ length: maxAttempts }, (_, idx) => idx + 1);
              return (
                <div
                  className={`p-3.5 rounded-2xl border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 transition-all animate-fadeIn ${
                    dailyStatus.isLimitReached
                      ? 'bg-slate-900 border-cyan-400/60 text-white'
                      : 'bg-emerald-50/80 border-emerald-200 text-emerald-950'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 ${
                        dailyStatus.isLimitReached ? 'bg-cyan-400/20 text-cyan-200' : 'bg-emerald-200 text-emerald-800'
                      }`}
                    >
                      {dailyStatus.isLimitReached ? <Lock className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-black">
                          {dailyStatus.isLimitReached
                            ? `❄️ Scratch Card Frozen (${dailyStatus.attemptsToday}/${maxAttempts} Used)`
                            : `Daily Scratch Limit: ${dailyStatus.attemptsToday}/${maxAttempts} Used (${dailyStatus.remainingAttempts} Left Today)`}
                        </span>
                        <span
                          className={`px-2 py-0.2 rounded-full text-[9px] font-black uppercase tracking-wider ${
                            dailyStatus.isLimitReached ? 'bg-cyan-300 text-slate-950' : 'bg-emerald-200 text-emerald-900'
                          }`}
                        >
                          {dailyStatus.isLimitReached ? 'Frozen Till 12 AM' : `${dailyStatus.remainingAttempts} Left`}
                        </span>
                      </div>
                      <p className={`text-[10px] mt-0.5 ${dailyStatus.isLimitReached ? 'text-cyan-200' : 'text-slate-500'}`}>
                        {dailyStatus.isLimitReached
                          ? 'இன்றைய வாய்ப்பு முடிந்ததால் ஸ்கிராட்ச் கார்டு பூட்டப்பட்டுள்ளது. நாளை மீண்டும் திறக்கும்!'
                          : 'Monday–Saturday: 3 scratches/day · Sunday Special: 4 scratches/day.'}
                      </p>
                    </div>
                  </div>

                  {/* Dynamic Visual Slot Meter + Pay ₹2 */}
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
                    {slots.map((num) => {
                      const isUsed = num <= dailyStatus.attemptsToday;
                      return (
                        <span
                          key={num}
                          title={`Attempt ${num} of ${maxAttempts}`}
                          className={`w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-black border transition-all ${
                            isUsed
                              ? 'bg-rose-500 border-rose-600 text-white shadow-xs'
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

            {/* General Form Error */}
            {formError && (
              <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2 animate-fadeIn">
                <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            {/* Submit to Scratch Button (Or Pay ₹2 Unlock when frozen) */}
            <div className="pt-1 flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="text-xs text-slate-500 font-medium text-center sm:text-left">
                🎁 Special Offer: Scratch your card to reveal your surprise reward!
              </p>

              {dailyStatus?.isLimitReached ? (
                <button
                  type="button"
                  onClick={() => setIsPayModalOpen(true)}
                  className="w-full sm:w-auto px-7 py-3 rounded-2xl font-black text-sm shadow-md transition-all flex items-center justify-center gap-2 bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 hover:from-amber-600 hover:to-rose-600 text-white cursor-pointer active:scale-95"
                >
                  <span>₹2 செலுத்தி 1 கூடுதல் ஸ்கிராட்ச் பெற (Pay ₹2)</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={Boolean(alreadyUsedBill)}
                  className={`w-full sm:w-auto px-7 py-3 rounded-2xl font-black text-sm shadow-md transition-all flex items-center justify-center gap-2 ${
                    alreadyUsedBill
                      ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                      : 'bg-gradient-to-r from-fuchsia-600 via-pink-600 to-rose-600 hover:from-fuchsia-700 hover:to-rose-700 text-white shadow-fuchsia-200 cursor-pointer active:scale-95'
                  }`}
                >
                  <span>Ready to Scratch (ஸ்கிராட்ச் பண்ணுங்கள்)</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </form>
        )
      )}

        {/* STAGE 2 & 3: INTERACTIVE SCRATCH CARD & PRIZE REVEAL */}
        {(stage === 'scratching' || stage === 'revealed') && activePrize && (
          <div className="flex flex-col items-center animate-fadeIn space-y-4">
            {/* Header info badge without customer whatsapp number */}
            <div className="w-full flex items-center justify-between bg-slate-50 px-4 py-2 rounded-xl border border-slate-200 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-700">Bill #{cleanBill}</span>
                <span>•</span>
                <span className="font-bold text-fuchsia-700">₹{numAmount.toFixed(2)}</span>
              </div>
              <button
                type="button"
                onClick={handleResetFlow}
                className="text-slate-500 hover:text-slate-700 font-bold text-[11px] flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Change Bill</span>
              </button>
            </div>

            {/* Interactive Scratch Area */}
            <div className="relative w-full max-w-md h-80 sm:h-96 rounded-3xl overflow-hidden shadow-2xl border-4 border-amber-400 bg-slate-950 select-none">
              {/* HIDDEN PRIZE BEHIND CANVAS: Celebration Prize Reveal (Hidden under foil) */}
              <div className="absolute inset-0 z-0 pointer-events-none select-none isolate">
                <VinayagarGiftReveal
                  prize={activePrize}
                  billNumber={cleanBill}
                  isRevealed={isCanvasScratched}
                  variant="scratch"
                />
              </div>

              {/* SCRATCH CANVAS FOIL (Foil covering prize completely) */}
              <canvas
                ref={canvasRef}
                width={440}
                height={380}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                onPointerLeave={handlePointerUp}
                className={`absolute inset-0 w-full h-full touch-none z-20 select-none cursor-grab active:cursor-grabbing transition-opacity duration-700 ${
                  isCanvasScratched ? 'opacity-0 pointer-events-none' : 'opacity-100'
                }`}
              />
            </div>

            {/* Scratch Controls & Sound */}
            <div className="w-full max-w-md flex items-center justify-between text-xs text-slate-500 px-1">
              <div className="flex items-center gap-2">
                <span>
                  {isCanvasScratched ? (
                    <strong className="text-emerald-700 flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                      <span>Card Fully Revealed!</span>
                    </strong>
                  ) : (
                    <span>Scratched: <strong className="text-fuchsia-600">{scratchPercent}%</strong></span>
                  )}
                </span>

                <button
                  type="button"
                  onClick={() => setIsMuted(soundEffects.toggleMute())}
                  className="p-1 rounded-lg text-[11px] font-bold text-slate-500 hover:text-fuchsia-700 cursor-pointer flex items-center gap-1"
                >
                  {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                  <span>{isMuted ? 'Muted' : 'Sound ON'}</span>
                </button>
              </div>

              {!isCanvasScratched && (
                <button
                  type="button"
                  onClick={handleFullReveal}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-fuchsia-50 hover:bg-fuchsia-100 text-fuchsia-700 font-bold text-xs border border-fuchsia-200 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Quick Reveal</span>
                </button>
              )}
            </div>

            {/* CLAIM PRIZE BUTTON: Triggered once scratched */}
            {isCanvasScratched && (
              <div className="w-full max-w-md pt-2 space-y-2 animate-fadeIn">
                {activePrize.name === 'Better Luck Next Time' ? (
                  <div className="space-y-2">
                    <div className="p-3 bg-amber-50 rounded-2xl border border-amber-200 text-center">
                      <p className="text-xs font-bold text-amber-950">
                        அடுத்த முறை பெரிய பரிசுகளை வெல்ல தொடர்ந்து SS Super Market-ல் ஷாப்பிங் செய்யுங்கள்! 🎆
                      </p>
                      <p className="text-[11px] text-amber-800 mt-0.5">
                        ₹180 மற்றும் அதற்கு மேற்பட்ட பில்களுக்கு உத்திரவாத பரிசுகள் காத்திருக்கின்றன!
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={handleResetFlow}
                      className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-amber-500 via-rose-500 to-amber-600 hover:from-amber-600 hover:to-rose-600 text-white font-black text-sm sm:text-base shadow-lg shadow-amber-200 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Try Another Bill Number (மற்றொரு பில் எண்)</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleClaimClick}
                      className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                      <span>Record Entry & Share WhatsApp Status</span>
                    </button>
                  </div>
                ) : (
                  <>
                    {/* WhatsApp Status Auto-Share Card with Referral Link */}
                    {(() => {
                      const shareContent = getWinningStatusShareContent(
                        { billNumber: cleanBill, billAmount: numAmount, prize: activePrize, customerPhone: cleanPhone },
                        cleanPhone
                      );
                      return (
                        <div className="p-3.5 rounded-2xl bg-gradient-to-br from-emerald-950 via-slate-900 to-emerald-900 border-2 border-emerald-500/70 text-white shadow-xl text-left space-y-2">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1.5">
                              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping shrink-0" />
                              <span className="text-[11px] font-black uppercase tracking-wider text-emerald-300 flex items-center gap-1">
                                <Share2 className="w-3.5 h-3.5 text-emerald-400" />
                                <span>WhatsApp Status Auto-Share</span>
                              </span>
                            </div>
                            <span className="px-2 py-0.5 rounded-full bg-emerald-500/30 text-emerald-300 text-[10px] font-extrabold border border-emerald-400/40">
                              Pre-filled
                            </span>
                          </div>

                          {statusShareFeedback && (
                            <div className="px-2.5 py-1.5 rounded-lg bg-emerald-900/80 border border-emerald-500/40 text-[11px] font-bold text-emerald-200">
                              {statusShareFeedback}
                            </div>
                          )}

                          <div className="p-2.5 rounded-xl bg-black/40 border border-emerald-500/30 text-[11px] space-y-1 font-medium text-slate-200">
                            <p className="font-bold text-amber-300">
                              🎁 Prize Won: <span className="text-white">{activePrize.name}</span>
                            </p>
                            <p className="text-[10px] text-emerald-300 truncate font-mono">
                              🔗 Referral: <span className="text-slate-300">{shareContent.referralLink}</span>
                            </p>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => handleShareToWhatsAppStatus()}
                              disabled={isSharingWhatsApp}
                              className="w-full py-2.5 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-white font-black text-xs shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                            >
                              <Share2 className="w-4 h-4 shrink-0" />
                              <span>{isSharingWhatsApp ? 'பகிர்கிறது...' : 'Post to Status 📲'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard?.writeText(shareContent.statusText);
                                setIsCopiedStatus(true);
                                setTimeout(() => setIsCopiedStatus(false), 2500);
                              }}
                              className="w-full py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-200 font-bold text-xs border border-slate-700 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              {isCopiedStatus ? (
                                <>
                                  <Check className="w-4 h-4 text-emerald-400" />
                                  <span>Copied! ✓</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-4 h-4 text-slate-300" />
                                  <span>Copy Status</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })()}

                    <button
                      type="button"
                      onClick={handleClaimClick}
                      className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-emerald-600 via-fuchsia-600 to-pink-600 hover:from-emerald-700 hover:to-pink-700 text-white font-black text-sm sm:text-base shadow-lg shadow-fuchsia-200 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
                    >
                      <Gift className="w-5 h-5 text-white" />
                      <span>Claim Gift (பரிசைப் பெறுக)</span>
                      <ArrowRight className="w-4 h-4 ml-1" />
                    </button>
                    <p className="text-center text-[11px] text-slate-500 font-medium">
                      Click to claim your prize and send voucher directly to store WhatsApp <strong className="text-emerald-700 font-mono">{STORE_WHATSAPP_NUMBER}</strong>!
                    </p>
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {/* STAGE 4: PRIZE CLAIMED -> WHATSAPP 7299399199 & WHATSAPP STATUS SUITE */}
        {stage === 'claimed' && activeRedeemed && (
          <div className="space-y-5 animate-fadeIn">
            {/* Voucher Congratulation Hero */}
            <div className="p-5 sm:p-6 rounded-2xl bg-gradient-to-br from-emerald-900 via-emerald-800 to-slate-900 text-white text-left shadow-lg border-2 border-emerald-500/40 relative overflow-hidden">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500 text-white text-[10px] font-black uppercase tracking-wider">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Prize Successfully Claimed</span>
                    </span>
                    <span className="text-emerald-300 text-xs font-semibold">
                      SS Super Market Official
                    </span>
                  </div>

                  <h3 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2">
                    <span>Send Voucher to WhatsApp</span>
                    <span className="text-emerald-300 font-mono underline underline-offset-4">
                      {STORE_WHATSAPP_NUMBER}
                    </span>
                  </h3>
                  <p className="text-xs sm:text-sm text-emerald-100/90 max-w-xl">
                    பரிசைப் பெற கீழே உள்ள பட்டனை கிளிக் செய்து உங்கள் வவுச்சரை SS Super Market வாட்ஸ்அப் எண் <strong>{STORE_WHATSAPP_NUMBER}</strong>-க்கு அனுப்பவும்.
                  </p>
                  <p className="text-xs text-amber-300 font-bold">
                    Won Prize: {activeRedeemed.prize.name} • Bill #{activeRedeemed.billNumber}
                  </p>
                </div>

                <div className="flex flex-col gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleSendToStoreWhatsApp}
                    className="px-6 py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-white font-black text-sm sm:text-base shadow-lg shadow-emerald-950/40 transition-all flex items-center justify-center gap-2.5 cursor-pointer"
                  >
                    <MessageCircle className="w-5 h-5 text-white" />
                    <span>Send to Store WhatsApp ({STORE_WHATSAPP_NUMBER})</span>
                    <ExternalLink className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* REMIND ME LATER NOTIFICATION OPT-IN PROMPT */}
            <OfferReminderPrompt
              wonPrizeName={activeRedeemed.prize.name}
              customerPhone={cleanPhone}
              billNumber={activeRedeemed.billNumber}
            />

            {/* CUSTOMER WHATSAPP STATUS POST SUITE */}
            <FestiveStatusCard
              redeemedBill={activeRedeemed}
              customerPhone={cleanPhone}
              storeWhatsApp={STORE_WHATSAPP_NUMBER}
            />

            {/* Button to Scratch Another Bill */}
            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={handleResetFlow}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm shadow-md transition-all cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Scratch for Another Bill Number</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* LOGIN REQUIRED MODAL (Triggered when user clicks "Claim Gift" without active session) */}
      {showLoginModal && activePrize && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fadeIn">
          <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200 shadow-2xl p-6 text-left relative overflow-hidden animate-scaleIn">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-fuchsia-100 text-fuchsia-700 flex items-center justify-center font-black">
                  🔐
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">
                    Login Required to Claim Prize
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    பரிசை உங்கள் கணக்கில் இணைக்க உள்நுழையவும்
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowLoginModal(false)}
                className="p-1 rounded-full text-slate-400 hover:text-slate-600 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            {/* Summary of Won Prize */}
            <div className="mb-4 p-3 rounded-2xl bg-fuchsia-50 border border-fuchsia-200 flex items-center justify-between gap-3">
              <div>
                <span className="text-[10px] font-bold text-fuchsia-700 uppercase tracking-wider block">
                  Won Prize for Bill #{cleanBill}
                </span>
                <p className="text-sm font-black text-fuchsia-950">
                  {activePrize.name}
                </p>
              </div>
              <span className="text-2xl">🎁</span>
            </div>

            {/* Auth Form */}
            <form onSubmit={handleModalAuthSubmit} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  WhatsApp Number
                </label>
                <div className="px-3 py-2 bg-slate-100 rounded-xl border border-slate-200 text-sm font-mono font-bold text-slate-700 flex items-center justify-between">
                  <span>+91 {cleanPhone}</span>
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                </div>
              </div>

              {!isExistingCustomer(cleanPhone) && (
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Your Name (Optional)
                  </label>
                  <input
                    type="text"
                    value={loginName}
                    onChange={(e) => setLoginName(e.target.value)}
                    placeholder="e.g. Ramesh"
                    className="w-full px-3 py-2 bg-slate-50 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-fuchsia-200"
                  />
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  {isExistingCustomer(cleanPhone) ? 'Account Password' : 'Set Account Password'} <span className="text-rose-500">*</span>
                </label>
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => {
                    setLoginPassword(e.target.value);
                    setAuthError(null);
                  }}
                  placeholder="Enter your password (e.g. 1234)"
                  className="w-full px-3 py-2 bg-slate-50 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-fuchsia-200"
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  {isExistingCustomer(cleanPhone)
                    ? 'Enter your account password to verify identity.'
                    : 'Set a password (min 3 chars) to activate your rewards wallet.'}
                </p>
              </div>

              {authError && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 text-rose-500" />
                  <span>{authError}</span>
                </div>
              )}

              <div className="pt-2 space-y-2">
                <button
                  type="submit"
                  disabled={isSubmittingAuth}
                  className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-fuchsia-600 hover:from-emerald-700 hover:to-fuchsia-700 text-white font-black text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Confirm & Claim Prize</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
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
        identifier={cleanPhone || propCustomer?.whatsappNumber || getCurrentCustomer()?.whatsappNumber}
        onUnlockedExtraScratch={(status) => {
          setDailyStatus(status);
          setFormError(null);
        }}
        message={dailyStatus?.message}
        tamilMessage={dailyStatus?.tamilMessage}
        attemptsToday={dailyStatus?.attemptsToday}
        maxDailyAttempts={dailyStatus?.maxDailyAttempts}
      />
    </div>
  );
};
