import React, { useState, useEffect, useCallback } from 'react';
import confetti from 'canvas-confetti';
import { motion, AnimatePresence } from 'motion/react';
import { RedeemedBill } from '../types';
import { SSLogo } from './SSLogo';
import { FestiveStatusCard } from './FestiveStatusCard';
import { OfferReminderPrompt } from './OfferReminderPrompt';
import { soundEffects } from '../utils/audioEffects';
import {
  Gift,
  ShoppingBag,
  MessageCircle,
  CheckCircle2,
  Printer,
  RotateCcw,
  Sparkles,
  Ticket,
  Store,
  Phone,
  Copy,
  ExternalLink,
  ArrowLeft,
  PartyPopper,
  Trophy,
  Crown,
  Globe
} from 'lucide-react';

interface PrizeResultScreenProps {
  redeemedBill: RedeemedBill;
  onReset: () => void;
  onBackToAccount?: () => void;
}

const STORE_WHATSAPP_DISPLAY = '72993 99199';
const STORE_WHATSAPP_NUMBER = '7299399199';
const STORE_WHATSAPP_INTL = '917299399199';

export const PrizeResultScreen: React.FC<PrizeResultScreenProps> = ({
  redeemedBill,
  onReset,
  onBackToAccount
}) => {

  const [copied, setCopied] = useState(false);
  const [messageCopied, setMessageCopied] = useState(false);
  const [isExcitementFiring, setIsExcitementFiring] = useState(false);

  const isWinner = redeemedBill.prize.name !== 'Better Luck Next Time' && !redeemedBill.prize.name.toLowerCase().includes('better luck');
  const voucherCode = `SS-${redeemedBill.billNumber}-${redeemedBill.prize.id.slice(0, 4).toUpperCase()}`;

  // Check if won prize is a high-value tier prize (e.g. ₹500+, 50+ points, Slab 4/5/6/7 or premium gifts)
  const isHighValue = isWinner && (() => {
    const prize = redeemedBill.prize;
    if (!prize) return false;
    const name = (prize.name || '').toLowerCase();
    const tag = (prize.tag || '').toLowerCase();
    if (name.includes('better luck')) return false;

    // Bill or Tier threshold
    if ((prize.minAmount && prize.minAmount >= 500) || (redeemedBill.billAmount && redeemedBill.billAmount >= 500)) {
      return true;
    }
    // High loyalty point rewards
    if ((prize.pointsReward ?? 0) >= 50) {
      return true;
    }
    // Key high-tier markers in tag or name
    const highMarkers = [
      '700', '999', '1000', '1499', '1500', '1999', '2000',
      'super tier', 'ghee', 'perungayam', 'gulab jamun', 'harpic',
      'sambrani 10', 'lizol', 'bumper', 'grand', 'gold', 'special set', '100 points'
    ];
    return highMarkers.some((marker) => tag.includes(marker) || name.includes(marker));
  })();

  // Standard celebratory confetti for regular tier winners
  const triggerConfetti = useCallback(() => {
    const zIndex = 9999;
    // 1. Center grand explosion
    confetti({
      particleCount: 100,
      spread: 90,
      origin: { y: 0.45 },
      colors: ['#E11D48', '#D946EF', '#F59E0B', '#10B981', '#6366F1', '#EC4899', '#FBBF24', '#38BDF8'],
      shapes: ['circle', 'square'],
      zIndex
    });

    // 2. High-elevation Golden Stars Burst
    const starTimer = setTimeout(() => {
      confetti({
        particleCount: 40,
        spread: 120,
        origin: { y: 0.35 },
        colors: ['#F59E0B', '#FDE047', '#E11D48', '#FB7185'],
        shapes: ['star'],
        scalar: 1.3,
        zIndex
      });
    }, 250);

    // 3. Cascading dual cannons (left & right) lasting ~2.5 seconds
    const duration = 2500;
    const animationEnd = Date.now() + duration;
    const festiveColors = ['#9D174D', '#E11D48', '#F59E0B', '#10B981', '#38BDF8', '#FDE047', '#D946EF'];

    const interval: NodeJS.Timeout = setInterval(() => {
      const timeLeft = animationEnd - Date.now();
      if (timeLeft <= 0) {
        return clearInterval(interval);
      }
      const particleCount = 40 * (timeLeft / duration);

      // Left corner cannon launch
      confetti({
        particleCount: Math.max(4, Math.floor(particleCount * 0.7)),
        angle: 60,
        spread: 65,
        origin: { x: 0, y: 0.65 },
        colors: festiveColors,
        zIndex
      });

      // Right corner cannon launch
      confetti({
        particleCount: Math.max(4, Math.floor(particleCount * 0.7)),
        angle: 120,
        spread: 65,
        origin: { x: 1, y: 0.65 },
        colors: festiveColors,
        zIndex
      });
    }, 200);

    // Play triumphant victory chime
    soundEffects.playGiftRevealSound();

    return () => {
      clearTimeout(starTimer);
      clearInterval(interval);
    };
  }, []);

  // Spectacular 'Excitement' Confetti Animation Effect for High-Value Prize Winners
  const triggerExcitementConfetti = useCallback(() => {
    setIsExcitementFiring(true);

    // Play triumphant victory fanfare & resonant celebration temple bell
    soundEffects.playDivineTempleBell();
    soundEffects.playGiftRevealSound();

    const zIndex = 9999;

    // 1. Initial Center Supernova Blast (Giant particle count + shimmering metallic gold)
    confetti({
      particleCount: 160,
      spread: 110,
      startVelocity: 60,
      origin: { y: 0.45, x: 0.5 },
      colors: ['#FFD700', '#F59E0B', '#EF4444', '#EC4899', '#10B981', '#6366F1', '#38BDF8', '#FDE047'],
      shapes: ['circle', 'square'],
      scalar: 1.25,
      zIndex
    });

    // 2. High-Elevation Golden Stars Sky-Burst (250ms)
    const starTimer1 = setTimeout(() => {
      confetti({
        particleCount: 75,
        spread: 140,
        startVelocity: 65,
        origin: { y: 0.3, x: 0.5 },
        colors: ['#FFD700', '#FDE047', '#F59E0B', '#F97316', '#FFFBEB'],
        shapes: ['star'],
        scalar: 1.75,
        zIndex
      });
    }, 250);

    // 3. Staggered Ruby & Magenta Fireworks Bloom (550ms)
    const starTimer2 = setTimeout(() => {
      confetti({
        particleCount: 65,
        spread: 150,
        startVelocity: 55,
        origin: { y: 0.35, x: 0.5 },
        colors: ['#F43F5E', '#EC4899', '#FFD700', '#8B5CF6', '#10B981'],
        shapes: ['star'],
        scalar: 1.5,
        zIndex
      });
    }, 550);

    // 4. Extended Cascading Cross-Cannons & Sky Rockets lasting 4.5 seconds
    const duration = 4500;
    const animationEnd = Date.now() + duration;
    const excitementColors = ['#FFD700', '#F59E0B', '#EF4444', '#10B981', '#06B6D4', '#8B5CF6', '#EC4899', '#FDE047', '#E11D48'];

    const interval: NodeJS.Timeout = setInterval(() => {
      const timeLeft = animationEnd - Date.now();
      if (timeLeft <= 0) {
        setIsExcitementFiring(false);
        return clearInterval(interval);
      }
      const progress = timeLeft / duration;
      const count = Math.max(12, Math.floor(55 * progress));

      // Left corner cannon launch (cross-shooting towards upper right)
      confetti({
        particleCount: count,
        angle: 60,
        spread: 65,
        startVelocity: 65,
        origin: { x: 0, y: 0.75 },
        colors: excitementColors,
        zIndex,
        scalar: 1.15
      });

      // Right corner cannon launch (cross-shooting towards upper left)
      confetti({
        particleCount: count,
        angle: 120,
        spread: 65,
        startVelocity: 65,
        origin: { x: 1, y: 0.75 },
        colors: excitementColors,
        zIndex,
        scalar: 1.15
      });

      // Randomized mid-air firework bursts across the upper viewport
      if (Math.random() > 0.3) {
        confetti({
          particleCount: Math.floor(count * 0.9),
          spread: 90,
          startVelocity: 48,
          origin: {
            x: 0.15 + Math.random() * 0.7,
            y: 0.15 + Math.random() * 0.35
          },
          colors: excitementColors,
          shapes: Math.random() > 0.45 ? ['star'] : ['circle', 'square'],
          scalar: 1.35,
          zIndex
        });
      }
    }, 220);

    return () => {
      clearTimeout(starTimer1);
      clearTimeout(starTimer2);
      clearInterval(interval);
      setIsExcitementFiring(false);
    };
  }, []);

  // Trigger confetti animation immediately when a user wins a prize
  // If high-value prize: fires the grand 'Excitement' confetti animation!
  useEffect(() => {
    if (!isWinner) return;
    const cleanup = isHighValue ? triggerExcitementConfetti() : triggerConfetti();
    return () => {
      if (typeof cleanup === 'function') {
        cleanup();
      }
    };
  }, [isWinner, isHighValue, triggerExcitementConfetti, triggerConfetti]);

  const getClaimMessage = () => {
    return (
      `🎁 *SS Super Market - Special Scratch & Win Claim* 🎁\n\n` +
      `Hello SS Super Market Team, I won a prize in your scratch card contest and would like to claim it!\n\n` +
      `🎁 *Prize Won:* ${redeemedBill.prize.name}\n` +
      `📋 *Bill Number:* ${redeemedBill.billNumber}\n` +
      `💰 *Bill Amount:* ₹${redeemedBill.billAmount.toFixed(2)}\n` +
      `📱 *Customer Phone:* +91 ${redeemedBill.customerPhone || 'N/A'}\n` +
      `🎟️ *Voucher Token:* ${voucherCode}\n` +
      `📅 *Date:* ${new Date(redeemedBill.redeemedAt).toLocaleDateString()} ${new Date(redeemedBill.redeemedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}\n\n` +
      `Kindly verify and confirm my gift delivery / store pickup. Thank you!\n` +
      `Online store: https://sssmart.in`
    );
  };

  const handleWhatsAppShare = () => {
    const text = encodeURIComponent(getClaimMessage());
    window.open(`https://wa.me/${STORE_WHATSAPP_INTL}?text=${text}`, '_blank');
  };

  const handleCopyMessage = () => {
    navigator.clipboard?.writeText(getClaimMessage());
    setMessageCopied(true);
    setTimeout(() => setMessageCopied(false), 2500);
  };

  const handleCopyVoucher = () => {
    navigator.clipboard?.writeText(voucherCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Primary Winner Voucher Bento Card */}
      <section className="bg-white rounded-[2rem] border border-slate-200 shadow-sm p-6 sm:p-8 text-center">
        <div className="flex flex-col items-center justify-center gap-2 mb-3">
          <SSLogo size="md" />
          <div className="flex items-center gap-2 flex-wrap justify-center">
            <a
              href="https://sssmart.in"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-fuchsia-50 text-fuchsia-700 hover:bg-fuchsia-100 text-xs font-black border border-fuchsia-200 transition-colors shadow-2xs"
            >
              <Globe className="w-3.5 h-3.5 text-fuchsia-600" />
              <span>sssmart.in</span>
            </a>
            <a
              href="https://wa.me/917299399199"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 hover:bg-emerald-100 text-xs font-bold border border-emerald-200 transition-colors shadow-2xs"
            >
              <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
              <span>Offer Updates: <strong>72993 99199</strong></span>
            </a>
          </div>
        </div>

        <div className="flex items-center justify-center gap-2 flex-wrap mb-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-amber-500 to-rose-500 text-white text-xs font-black uppercase tracking-wider shadow-xs">
            <span>🎁</span>
            <span>{isWinner ? 'Special Offer Winner' : 'Special Scratch Offer'}</span>
          </span>
          <span className="inline-flex items-center gap-1 px-3 py-0.5 rounded-full bg-fuchsia-50 text-fuchsia-700 text-xs font-bold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>{isWinner ? 'Winner Voucher' : 'Offer Participation'}</span>
          </span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
          {isWinner ? '🎉 Congratulations! You Won a Prize!' : 'Thanks for choosing SS Super Market!'}
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-md mx-auto font-medium">
          {isWinner
            ? 'வாழ்த்துகள்! You have won an exciting gift in our SS Super Market special scratch offer.'
            : 'அடுத்த முறை பரிசு வெல்ல தொடர்ந்து SS Super Market-ல் ஷாப்பிங் செய்யுங்கள்!'}
        </p>

        {/* HIGH-VALUE WINNER: 'EXCITEMENT' CELEBRATION HERO BANNER */}
        {isHighValue && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 350, damping: 25 }}
            className="mt-6 p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-amber-500 via-rose-500 to-amber-600 text-white shadow-xl shadow-amber-500/20 border-2 border-amber-300 flex flex-col sm:flex-row items-center justify-between gap-4 text-left relative overflow-hidden"
          >
            {/* Shimmer background flare */}
            <div className="absolute -right-8 -bottom-8 w-36 h-36 bg-white/15 rounded-full blur-2xl pointer-events-none" />
            <div className="flex items-center gap-3 sm:gap-4 relative z-10">
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-white/20 backdrop-blur-xs flex items-center justify-center text-3xl shrink-0 shadow-inner ring-2 ring-white/50 animate-bounce">
                🏆
              </div>
              <div className="space-y-0.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2.5 py-0.5 rounded-full bg-white text-amber-950 text-[10px] font-black uppercase tracking-wider shadow-xs flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-amber-600 animate-spin" />
                    <span>Mega Excitement Winner</span>
                  </span>
                  <span className="text-[11px] font-bold text-amber-100 flex items-center gap-1">
                    <Crown className="w-3 h-3 text-amber-300" />
                    <span>உயர் மதிப்பு சிறப்பு பரிசு!</span>
                  </span>
                </div>
                <h2 className="text-base sm:text-lg font-black text-white leading-tight">
                  High-Value Bumper Reward: {redeemedBill.prize.name}
                </h2>
                <p className="text-xs text-amber-100 font-medium">
                  Exciting win! Tap to replay the grand fireworks & confetti celebration anytime.
                </p>
              </div>
            </div>

            <button
              type="button"
              id="btn-replay-excitement"
              onClick={triggerExcitementConfetti}
              className={`px-4 py-2.5 rounded-xl bg-white hover:bg-amber-50 active:scale-95 text-amber-950 font-black text-xs shadow-md transition-all flex items-center gap-2 shrink-0 cursor-pointer relative z-10 ${
                isExcitementFiring ? 'ring-2 ring-amber-300 scale-105' : ''
              }`}
              title="Replay Grand Excitement Confetti Explosion"
            >
              <PartyPopper className="w-4 h-4 text-rose-600 animate-bounce" />
              <span>{isExcitementFiring ? 'Firing Confetti! 🎉' : 'Replay Excitement 🎉'}</span>
            </button>
          </motion.div>
        )}

        {/* PROMINENT WHATSAPP CLAIM HERO BANNER (SEND TO 7299399199) */}
        <div className="mt-6 p-5 sm:p-6 rounded-2xl bg-gradient-to-br from-emerald-900 via-emerald-800 to-slate-900 text-white text-left shadow-lg border-2 border-emerald-500/40 relative overflow-hidden">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500 text-white text-[10px] font-black uppercase tracking-wider">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Step 4: Claim Your Prize</span>
                </span>
                <span className="text-emerald-300 text-xs font-semibold">
                  Official Store WhatsApp
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-black tracking-tight text-white flex items-center gap-2">
                <span>Send Voucher to</span>
                <span className="text-emerald-300 font-mono underline decoration-emerald-400 underline-offset-4">
                  {STORE_WHATSAPP_NUMBER}
                </span>
              </h2>
              <p className="text-xs sm:text-sm text-emerald-100/90 max-w-xl">
                பரிசைப் பெற கீழே உள்ள பட்டனை கிளிக் செய்து உங்கள் வவுச்சரை SS Super Market வாட்ஸ்அப் எண் <strong>{STORE_WHATSAPP_NUMBER}</strong>-க்கு அனுப்பவும்.
              </p>
            </div>

            {/* Big Action Button */}
            <div className="flex flex-col sm:flex-row md:flex-col gap-2 shrink-0">
              <button
                type="button"
                onClick={handleWhatsAppShare}
                className="w-full px-6 py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-white font-black text-sm sm:text-base shadow-lg shadow-emerald-950/40 transition-all flex items-center justify-center gap-2.5 cursor-pointer"
              >
                <MessageCircle className="w-5 h-5 text-white" />
                <span>Send to WhatsApp ({STORE_WHATSAPP_NUMBER})</span>
                <ExternalLink className="w-4 h-4" />
              </button>
              <div className="flex items-center justify-center gap-3 text-xs text-emerald-200">
                <a
                  href={`tel:+91${STORE_WHATSAPP_NUMBER}`}
                  className="hover:text-white flex items-center gap-1 font-semibold"
                >
                  <Phone className="w-3 h-3" />
                  <span>Call {STORE_WHATSAPP_NUMBER}</span>
                </a>
                <span>•</span>
                <button
                  type="button"
                  onClick={handleCopyMessage}
                  className="hover:text-white flex items-center gap-1 font-semibold cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                  <span>{messageCopied ? '✓ Message Copied' : 'Copy Message'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Voucher Ticket */}
        <div
          className={`mt-6 rounded-2xl p-5 sm:p-6 text-left relative transition-all ${
            isHighValue
              ? 'border-2 border-amber-400 bg-gradient-to-b from-amber-50/80 via-fuchsia-50/40 to-white shadow-lg shadow-amber-500/10'
              : 'border-2 border-dashed border-fuchsia-300 bg-fuchsia-50/40'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-fuchsia-100 pb-3">
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-fuchsia-700 flex items-center gap-1">
                <Ticket className="w-3 h-3" />
                <span>Gift Voucher Token</span>
              </span>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Issued on {new Date(redeemedBill.redeemedAt).toLocaleDateString()}
              </p>
            </div>
            <div className="bg-white px-3 py-1 rounded-xl border border-fuchsia-200 text-xs font-mono font-bold text-fuchsia-700 self-start sm:self-auto shadow-xs">
              Code: <span className="select-all">{voucherCode}</span>
            </div>
          </div>

          <div 
            onClick={isHighValue ? triggerExcitementConfetti : triggerConfetti}
            className={`my-4 flex items-start gap-4 p-3 rounded-2xl transition-all cursor-pointer group shadow-xs ${
              isHighValue
                ? 'bg-white hover:bg-amber-50/80 border-2 border-amber-300 hover:border-amber-400 shadow-md shadow-amber-100'
                : 'bg-white/70 hover:bg-white border border-fuchsia-100 hover:border-fuchsia-300'
            }`}
            title={isHighValue ? "Click to celebrate with Excitement confetti! 🎉" : "Click to celebrate with confetti! 🎉"}
          >
            <div
              className={`w-14 h-14 rounded-2xl text-white flex items-center justify-center shadow-md shrink-0 group-hover:scale-105 group-active:scale-95 transition-transform ${
                isHighValue
                  ? 'bg-gradient-to-br from-amber-500 via-rose-500 to-fuchsia-600 shadow-amber-300'
                  : 'bg-gradient-to-br from-fuchsia-600 to-pink-600 shadow-fuchsia-200'
              }`}
            >
              {isHighValue ? (
                <Trophy className="w-7 h-7 text-amber-200 animate-pulse" />
              ) : (
                <Gift className="w-7 h-7 animate-pulse" />
              )}
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                    isHighValue ? 'bg-amber-200 text-amber-950 font-black' : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {redeemedBill.prize.tag}
                </span>
                {isHighValue && (
                  <span className="text-[10px] font-black text-rose-800 bg-rose-100 px-2 py-0.5 rounded-md inline-flex items-center gap-1">
                    <Crown className="w-3 h-3 text-rose-600" />
                    <span>High-Value Prize</span>
                  </span>
                )}
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-md inline-flex items-center gap-1 transition-colors ${
                    isHighValue
                      ? 'bg-amber-100 text-amber-900 group-hover:bg-amber-200'
                      : 'bg-fuchsia-50 text-fuchsia-700 group-hover:bg-fuchsia-100'
                  }`}
                >
                  <PartyPopper className="w-3 h-3 text-amber-500" />
                  <span>{isHighValue ? 'Tap for Excitement 🎉' : 'Tap to Celebrate 🎉'}</span>
                </span>
              </div>
              <h3 className="text-lg sm:text-xl font-black text-slate-900 mt-1">
                {redeemedBill.prize.name}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {redeemedBill.prize.description}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs bg-white p-3 rounded-xl border border-fuchsia-100">
            <div>
              <span className="text-slate-400 block text-[10px]">Customer Phone</span>
              <span className="font-mono font-bold text-emerald-700">
                {redeemedBill.customerPhone ? `+91 ${redeemedBill.customerPhone}` : 'N/A'}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px]">Bill Number</span>
              <span className="font-mono font-bold text-slate-800">{redeemedBill.billNumber}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px]">Bill Amount</span>
              <span className="font-bold text-fuchsia-700">₹{redeemedBill.billAmount.toFixed(2)}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px]">Send Claim To</span>
              <span className="font-mono font-bold text-emerald-700">{STORE_WHATSAPP_DISPLAY}</span>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-fuchsia-100 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-slate-500 flex items-center gap-1 text-[11px]">
              <Store className="w-3.5 h-3.5 text-fuchsia-600" />
              <span>Collect at billing counter or WhatsApp voucher to <strong>{STORE_WHATSAPP_NUMBER}</strong></span>
            </span>
            <button
              type="button"
              onClick={handleCopyVoucher}
              className="text-fuchsia-600 font-bold hover:underline text-[11px] cursor-pointer"
            >
              {copied ? '✓ Copied!' : 'Copy Voucher Code'}
            </button>
          </div>
        </div>

        {/* Secondary Action Tools */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            id="btn-celebrate-confetti"
            onClick={isHighValue ? triggerExcitementConfetti : triggerConfetti}
            className={`inline-flex items-center gap-2 px-4 py-3 rounded-xl font-black text-xs shadow-md transition-all cursor-pointer active:scale-95 text-white ${
              isHighValue
                ? 'bg-gradient-to-r from-amber-500 via-rose-500 to-fuchsia-600 hover:from-amber-600 hover:via-rose-600 hover:to-fuchsia-700 shadow-amber-300 ring-2 ring-amber-300/50'
                : 'bg-gradient-to-r from-amber-500 via-rose-500 to-fuchsia-600 hover:from-amber-600 hover:via-rose-600 hover:to-fuchsia-700 shadow-rose-200'
            }`}
            title={isHighValue ? "Fire grand Excitement confetti animation" : "Fire celebratory confetti animation"}
          >
            <PartyPopper className="w-4 h-4 text-yellow-200 animate-bounce" />
            <span>
              {isHighValue
                ? (isExcitementFiring ? 'Firing Excitement! 🏆🎉' : 'Celebrate Excitement! (Replay Confetti 🏆🎉)')
                : 'Celebrate! (Replay Confetti 🎉)'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleWhatsAppShare}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md shadow-emerald-200 transition-all cursor-pointer"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Send to WhatsApp: +91 {STORE_WHATSAPP_DISPLAY}</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print / Save Voucher</span>
          </button>
        </div>

        {/* REMIND ME LATER NOTIFICATION OPT-IN PROMPT */}
        <div className="mt-8">
          <OfferReminderPrompt
            wonPrizeName={redeemedBill.prize.name}
            customerPhone={redeemedBill.customerPhone}
            billNumber={redeemedBill.billNumber}
          />
        </div>

        {/* CUSTOMER WHATSAPP STATUS POST & BANNER GENERATOR */}
        <div className="mt-8">
          <FestiveStatusCard
            redeemedBill={redeemedBill}
            customerPhone={redeemedBill.customerPhone}
            storeWhatsApp={STORE_WHATSAPP_NUMBER}
          />
        </div>
      </section>

      {/* Online Order Bento Banner */}
      <section className="bg-gradient-to-br from-fuchsia-950 via-slate-900 to-fuchsia-900 rounded-[2rem] p-6 sm:p-8 text-white shadow-xl flex flex-col sm:flex-row items-center justify-between gap-5 border border-fuchsia-800/30">
        <div>
          <span className="bg-fuchsia-900/80 text-fuchsia-200 text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full border border-fuchsia-700/50">
            Doorstep Convenience
          </span>
          <h3 className="text-xl sm:text-2xl font-black mt-2">
            Online Grocery Order at sssmart.in
          </h3>
          <p className="text-xs sm:text-sm text-fuchsia-100/80 mt-1 max-w-md">
            Order daily groceries online and get home delivery directly to your doorstep.
          </p>
        </div>

        <a
          href="https://sssmart.in"
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 px-6 py-3.5 rounded-2xl bg-white text-fuchsia-950 hover:bg-fuchsia-50 font-black text-sm shadow-md transition-all flex items-center gap-2"
        >
          <ShoppingBag className="w-4 h-4 text-fuchsia-600" />
          <span>Shop at sssmart.in</span>
        </a>
      </section>

      {/* Try Another Bill / Return to Account */}
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        {onBackToAccount && (
          <button
            type="button"
            onClick={onBackToAccount}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-fuchsia-600 hover:bg-fuchsia-700 text-white font-bold text-sm shadow-md shadow-fuchsia-200 transition-all cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return to My Account Hub</span>
          </button>
        )}

        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm shadow-md transition-all cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Scratch for Another Bill Number</span>
        </button>
      </div>

    </div>
  );
};
