import React, { useRef, useEffect, useState, useCallback } from 'react';
import confetti from 'canvas-confetti';
import { Prize } from '../types';
import {
  Sparkles,
  Gift,
  Eye,
  CheckCircle2,
  ArrowRight,
  Volume2,
  VolumeX,
  MessageCircle,
  Star,
  Lock,
  ExternalLink,
  ShieldCheck,
  Trophy,
  PartyPopper,
  Zap,
  Share2,
  Copy,
  Check,
  Globe
} from 'lucide-react';
import { SSLogo } from './SSLogo';
import { soundEffects } from '../utils/audioEffects';
import { VinayagarGiftReveal } from './VinayagarGiftReveal';
import {
  hasCustomerGivenReview,
  markCustomerReviewGiven,
  SS_GOOGLE_BUSINESS_REVIEW_URL
} from '../utils/prizeEngine';
import { ReviewGateModal } from './ReviewGateModal';
import {
  shareWinningCardToWhatsAppStatus,
  getWinningStatusShareContent
} from '../utils/whatsappStatusService';

interface ScratchCardProps {
  prize: Prize;
  billNumber: string;
  billAmount: number;
  customerPhone?: string;
  onRevealComplete: () => void;
}

export const ScratchCard: React.FC<ScratchCardProps> = ({
  prize,
  billNumber,
  billAmount,
  customerPhone,
  onRevealComplete
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const strokeCountRef = useRef<number>(0);
  const isTriggeringRevealRef = useRef(false);
  const [isScratched, setIsScratched] = useState(false);
  const [isRevealing, setIsRevealing] = useState(false);
  const [scratchPercent, setScratchPercent] = useState(0);
  const [isDrawing, setIsDrawing] = useState(false);
  const [isMuted, setIsMuted] = useState(soundEffects.getMuted());

  // One-time review requirement per account before scratching
  const [isReviewRequired, setIsReviewRequired] = useState<boolean>(() => {
    return !hasCustomerGivenReview(customerPhone);
  });
  const [isReviewModalOpen, setIsReviewModalOpen] = useState<boolean>(() => {
    return !hasCustomerGivenReview(customerPhone);
  });

  // Listen to review completion events
  useEffect(() => {
    const handleReviewCompleted = () => {
      setIsReviewRequired(false);
      setIsReviewModalOpen(false);
    };
    window.addEventListener('ss_customer_review_completed', handleReviewCompleted);
    return () => {
      window.removeEventListener('ss_customer_review_completed', handleReviewCompleted);
    };
  }, []);

  const handleToggleMute = () => {
    const newState = soundEffects.toggleMute();
    setIsMuted(newState);
  };

  // Automatic WhatsApp Status Share state & pre-filled content
  const [hasAutoSharedStatus, setHasAutoSharedStatus] = useState(false);
  const [statusShareFeedback, setStatusShareFeedback] = useState<string | null>(null);
  const [isSharingWhatsApp, setIsSharingWhatsApp] = useState(false);
  const [isCopiedStatus, setIsCopiedStatus] = useState(false);

  const shareContent = getWinningStatusShareContent(
    { billNumber, billAmount, prize, customerPhone },
    customerPhone
  );

  const handleShareToWhatsAppStatus = async () => {
    setIsSharingWhatsApp(true);
    setStatusShareFeedback('வாட்ஸ்அப் ஸ்டேட்டஸ் தயாராகிறது...');
    try {
      const redeemed = {
        billNumber,
        billAmount,
        redeemedAt: new Date().toISOString(),
        prize,
        claimed: true,
        customerPhone: customerPhone || '9876543210',
        customerName: 'Valued Customer'
      };
      const res = await shareWinningCardToWhatsAppStatus(redeemed, customerPhone);
      setStatusShareFeedback(res.message);
    } catch {
      setStatusShareFeedback('வாட்ஸ்அப் ஸ்டேட்டஸ் தயார்! WhatsApp-ல் பகிர்ந்துகொள்ளவும்.');
    } finally {
      setIsSharingWhatsApp(false);
    }
  };

  // Automatically trigger WhatsApp share API post-reveal
  useEffect(() => {
    if (isScratched && !hasAutoSharedStatus) {
      setHasAutoSharedStatus(true);
      const timer = setTimeout(() => {
        handleShareToWhatsAppStatus();
      }, 1300);
      return () => clearTimeout(timer);
    }
  }, [isScratched, hasAutoSharedStatus]);

  // Initialize canvas with celebration gold & royal rose foil
  const initCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    // Reset composition to source-over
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

    // Add textured dot/sparkle pattern on foil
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

    // Outer ornamental double boundary on the scratch foil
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

    // Sparkles at the top
    ctx.fillStyle = '#FEF08A';
    ctx.font = 'bold 15px serif';
    ctx.fillText('✨', width / 2 - 110, 34);
    ctx.fillText('✨', width / 2 + 110, 34);

    // Decorative top header on foil
    ctx.fillStyle = '#FEF08A';
    ctx.font = '900 13px system-ui, sans-serif';
    ctx.fillText('🎆 NEW YEAR OFFER • புத்தாண்டு மெகா ஆஃபர் 🎆', width / 2, 36);

    // Center Gold Emblem Circle
    ctx.beginPath();
    ctx.arc(width / 2, height / 2 - 16, 44, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#FDE047';
    ctx.stroke();

    // Gift Icon inside center emblem
    ctx.font = '34px serif';
    ctx.fillText('🎁', width / 2, height / 2 - 16);

    // Main Invitation Text
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 22px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('SCRATCH & WIN! 🎉', width / 2, height / 2 + 42);

    ctx.fillStyle = '#FEF08A';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText('உங்களின் சிறப்பு பரிசை பெற தேய்க்கவும்', width / 2, height / 2 + 66);

    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = '#FCE7F3';
    ctx.fillText('Rub to reveal your special prize', width / 2, height / 2 + 88);
  }, []);

  // Initialize canvas immediately and after layout
  useEffect(() => {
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
  }, [initCanvas]);

  // Prevent mobile touch scrolling on the canvas
  useEffect(() => {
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
  }, []);

  // Compute scratched percentage
  const checkScratchPercentage = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || isScratched) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    try {
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const pixels = imgData.data;
      let transparentCount = 0;
      const step = 32;

      for (let i = 3; i < pixels.length; i += step * 4) {
        if (pixels[i] < 128) {
          transparentCount++;
        }
      }

      const totalSampled = pixels.length / (step * 4);
      const rawPercent = Math.round((transparentCount / totalSampled) * 100);
      const percent = Math.min(100, Math.max(0, rawPercent));
      setScratchPercent(percent);

      // Trigger 'Reveal Prize' animation once it reaches 80%!
      if (percent >= 80 && !isScratched && !isTriggeringRevealRef.current) {
        triggerRevealPrizeAnimation();
      }
    } catch {
      // ignore
    }
  }, [isScratched]);

  // Scratch action + Continuous line drawing + Sound effect
  const scratchAt = useCallback(
    (clientX: number, clientY: number) => {
      const canvas = canvasRef.current;
      if (!canvas || isScratched) return;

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

      // Trigger realistic scratch friction sound effect
      soundEffects.playScratchSound();

      checkScratchPercentage();
    },
    [isScratched, checkScratchPercentage]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isReviewRequired) {
      setIsReviewModalOpen(true);
      return;
    }
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    lastPointRef.current = null;
    setIsDrawing(true);
    scratchAt(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isReviewRequired) return;
    if (!isDrawing) return;
    e.preventDefault();
    scratchAt(e.clientX, e.clientY);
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

  const handleOneClickReviewFromCard = () => {
    try {
      window.open(SS_GOOGLE_BUSINESS_REVIEW_URL, '_blank', 'noopener,noreferrer');
    } catch {
      window.location.href = SS_GOOGLE_BUSINESS_REVIEW_URL;
    }
    markCustomerReviewGiven(customerPhone);
    setIsReviewRequired(false);
    setIsReviewModalOpen(false);

    try {
      soundEffects.playGiftRevealSound();
    } catch {}

    try {
      confetti({
        particleCount: 90,
        spread: 75,
        origin: { y: 0.6 },
        colors: ['#E6007E', '#F59E0B', '#10B981', '#3B82F6']
      });
    } catch {}
  };

  const handleAlreadyReviewedFromCard = () => {
    markCustomerReviewGiven(customerPhone);
    setIsReviewRequired(false);
    setIsReviewModalOpen(false);
    try {
      soundEffects.playNotificationChime();
    } catch {}
  };

  // Trigger 'Reveal Prize' animation once it reaches 80% (or on Quick Reveal)
  const triggerRevealPrizeAnimation = useCallback(() => {
    if (isTriggeringRevealRef.current || isScratched) return;
    isTriggeringRevealRef.current = true;
    setIsRevealing(true);
    setScratchPercent(100);

    // Play victory gift reveal sound!
    soundEffects.playGiftRevealSound();

    // Multi-stage celebratory confetti sequence
    try {
      confetti({
        particleCount: 120,
        spread: 85,
        origin: { y: 0.6 },
        colors: ['#E5007D', '#D946EF', '#EC4899', '#F59E0B', '#10B981']
      });
      setTimeout(() => {
        confetti({
          particleCount: 75,
          angle: 60,
          spread: 60,
          origin: { x: 0, y: 0.65 },
          colors: ['#E6007D', '#C026D3', '#F43F5E']
        });
        confetti({
          particleCount: 75,
          angle: 120,
          spread: 60,
          origin: { x: 1, y: 0.65 },
          colors: ['#E6007D', '#C026D3', '#F43F5E']
        });
      }, 250);
      setTimeout(() => {
        confetti({
          particleCount: 65,
          spread: 110,
          origin: { y: 0.4 },
          colors: ['#FDE047', '#F59E0B', '#10B981']
        });
      }, 500);
    } catch {
      // ignore
    }

    // Dissolve remaining canvas foil smoothly
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        setTimeout(() => {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
        }, 500);
      }
    }

    // Transition smoothly to fully revealed state
    setTimeout(() => {
      setIsScratched(true);
      setIsRevealing(false);
    }, 1200);
  }, [isScratched]);

  const handleFullReveal = () => {
    triggerRevealPrizeAnimation();
  };

  return (
    <div className="flex flex-col gap-6 h-full">
      {/* Hero Bento Box */}
      <div className="flex-1 bg-white rounded-[2rem] border-4 border-dashed border-fuchsia-200 flex flex-col items-center justify-center p-6 sm:p-8 text-center relative group min-h-[400px]">
        {/* NEW YEAR OFFER PROMINENT BANNER */}
        <div className="w-full max-w-sm mb-3 bg-gradient-to-r from-slate-950 via-indigo-900 to-purple-900 text-white p-3 sm:p-3.5 rounded-2xl shadow-lg border-2 border-amber-300/60 flex items-center justify-between gap-2.5 animate-fadeIn">
          <div className="flex items-center gap-2.5 text-left">
            <span className="text-2xl shrink-0 animate-newyear-spark inline-block">🎆</span>
            <div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="px-2 py-0.5 rounded-full bg-amber-300 text-slate-950 text-[10px] font-black uppercase tracking-wider shadow-xs">
                  🎆 NEW YEAR OFFER
                </span>
                <span className="text-amber-100 text-[11px] font-black">புத்தாண்டு மெகா ஆஃபர்</span>
              </div>
              <p className="text-[11px] text-amber-50 font-semibold mt-0.5 leading-snug">
                100% உறுதி செய்யப்பட்ட தங்கம் &amp; ரொக்கப் பரிசுகள்!
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-white text-indigo-900 text-[10px] font-black uppercase tracking-wider shadow-xs shrink-0">
            Live 🎉
          </span>
        </div>

        {/* SS Super Market Branding & WhatsApp Offer Updates Bar */}
        <div className="w-full max-w-sm mb-3 px-3 py-1.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-1.5">
            <SSLogo size="xs" className="p-0.5 bg-white rounded-lg border border-slate-200" />
            <span className="font-black text-slate-900 text-xs">SS Super Market</span>
            <a
              href="https://sssmart.in"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[10px] font-bold text-fuchsia-600 hover:underline flex items-center gap-0.5"
            >
              <Globe className="w-2.5 h-2.5" />
              <span>sssmart.in</span>
            </a>
          </div>
          <a
            href="https://wa.me/917299399199"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[10px] font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200"
            title="WhatsApp for Offer Updates"
          >
            <MessageCircle className="w-3 h-3 text-emerald-600" />
            <span>Offers: 7299399199</span>
          </a>
        </div>

        {/* SCRATCH CARD HOLDER */}
        <div
          ref={containerRef}
          className="relative w-full max-w-sm h-80 sm:h-96 rounded-[2rem] overflow-hidden shadow-2xl border-4 border-amber-400 bg-slate-950 select-none"
        >
          {/* UNDERNEATH PRIZE REVEAL: Celebration Prize Reveal (Hidden under foil) */}
          <div className="absolute inset-0 z-0 pointer-events-none select-none isolate">
            <VinayagarGiftReveal
              prize={prize}
              billNumber={billNumber}
              isRevealed={isScratched || isRevealing}
              variant="scratch"
            />
          </div>

          {/* SCRATCH CANVAS (Foil covering prize completely) */}
          <canvas
            ref={canvasRef}
            width={400}
            height={360}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onPointerLeave={handlePointerUp}
            className={`absolute inset-0 w-full h-full touch-none z-20 select-none cursor-grab active:cursor-grabbing transition-opacity duration-700 ${
              isScratched ? 'opacity-0 pointer-events-none' : 'opacity-100'
            } ${isReviewRequired ? 'pointer-events-none' : ''}`}
          />

          {/* ONE-TIME GOOGLE REVIEW LOCK OVERLAY (Visible only before customer gives review) */}
          {isReviewRequired && !isScratched && (
            <div className="absolute inset-0 z-30 flex flex-col items-center justify-between p-4 sm:p-5 bg-gradient-to-b from-slate-950/95 via-rose-950/90 to-slate-950/95 backdrop-blur-md text-white text-center animate-fadeIn select-none border-2 border-amber-400/50 rounded-[1.8rem] m-1 shadow-2xl">
              {/* Top Golden Star Badge */}
              <div className="flex flex-col items-center gap-1 pt-1">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-400 via-rose-500 to-fuchsia-600 flex items-center justify-center text-white shadow-lg shadow-rose-900/50 animate-bounce">
                  <Star className="w-6 h-6 fill-amber-200 text-amber-200" />
                </div>
                <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/40 text-[10px] font-bold text-amber-300">
                  <Sparkles className="w-3 h-3 text-amber-300" />
                  <span>1-Time Only • ஒரு முறை மட்டும்</span>
                </div>
              </div>

              {/* Middle Copy & Rating */}
              <div className="space-y-1.5 px-2">
                <div className="flex items-center justify-center gap-1">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400 animate-pulse" />
                  ))}
                </div>
                <h4 className="text-sm sm:text-base font-black text-white leading-tight">
                  Google Review தந்து Scratch Card-ஐ அன்லாக் செய்க! ⭐
                </h4>
                <p className="text-[11px] text-amber-100/90 leading-tight">
                  SS Super Market-க்கு 5-Star Review கொடுத்து உங்கள் பரிசை உடனே பாருங்கள்.
                </p>
                <p className="text-[10px] text-slate-300 font-medium pt-0.5">
                  (அடுத்தடுத்த முறை நேரடியாக ஸ்கிராட்ச் செய்யலாம்)
                </p>
              </div>

              {/* Action Buttons */}
              <div className="w-full space-y-1.5 pb-1">
                <button
                  type="button"
                  onClick={handleOneClickReviewFromCard}
                  className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-amber-400 via-rose-500 to-fuchsia-600 hover:from-amber-500 hover:to-fuchsia-700 text-white font-black text-xs shadow-lg shadow-rose-900/40 transition-all flex items-center justify-center gap-1.5 cursor-pointer transform hover:scale-[1.02] active:scale-95"
                >
                  <Star className="w-4 h-4 fill-amber-200 text-amber-200 shrink-0" />
                  <span>⭐ 1-Click Review &amp; Unlock</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={handleAlreadyReviewedFromCard}
                  className="text-[10px] text-slate-400 hover:text-white underline cursor-pointer py-0.5"
                >
                  ஏற்கனவே Review கொடுத்துவிட்டேன் (Unlock Now)
                </button>
              </div>
            </div>
          )}

          {/* 'REVEAL PRIZE' ANIMATION OVERLAY (Triggers dynamically once 80% is reached) */}
          {isRevealing && (
            <div className="absolute inset-0 z-40 flex flex-col items-center justify-center p-6 bg-gradient-to-b from-amber-600/95 via-rose-600/95 to-purple-950/95 backdrop-blur-md text-white text-center animate-fadeIn select-none overflow-hidden">
              {/* Expanding Shockwave Rings */}
              <div className="absolute w-72 h-72 rounded-full border-4 border-amber-300/70 animate-ping pointer-events-none" />
              <div className="absolute w-96 h-96 rounded-full border-2 border-white/40 animate-pulse pointer-events-none" />

              {/* Sunburst spin */}
              <div className="absolute inset-0 flex items-center justify-center opacity-30 animate-[spin_10s_linear_infinite] pointer-events-none">
                <svg viewBox="0 0 200 200" className="w-full h-full text-amber-300 fill-current">
                  {Array.from({ length: 16 }).map((_, i) => (
                    <polygon
                      key={i}
                      points="100,100 95,0 105,0"
                      transform={`rotate(${i * 22.5} 100 100)`}
                    />
                  ))}
                </svg>
              </div>

              {/* Center Trophy with Bounce & Glow */}
              <div className="relative z-10 mb-3">
                <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-amber-300 via-yellow-200 to-amber-400 text-rose-700 flex items-center justify-center shadow-2xl shadow-amber-300/50 transform animate-bounce">
                  <Trophy className="w-10 h-10 text-rose-700" />
                </div>
                <Sparkles className="absolute -top-2 -right-2 w-7 h-7 text-yellow-300 animate-spin" style={{ animationDuration: '3s' }} />
                <Sparkles className="absolute -bottom-2 -left-2 w-6 h-6 text-amber-200 animate-pulse" />
              </div>

              {/* Celebration Text */}
              <div className="relative z-10 space-y-1">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-sm text-yellow-200 text-xs font-black tracking-wider uppercase shadow-inner">
                  <PartyPopper className="w-3.5 h-3.5" />
                  <span>80% Reached!</span>
                </div>
                <h3 className="text-xl sm:text-2xl font-black text-white tracking-wide drop-shadow-md">
                  REVEALING YOUR PRIZE! 🎉
                </h3>
                <p className="text-xs text-amber-200 font-medium">
                  உங்களின் சிறப்பு பரிசு திறக்கப்படுகிறது...
                </p>
              </div>
            </div>
          )}
        </div>

        {/* VISUAL SCRATCH PROGRESS BAR (Fills as user scratches, targets 80% to auto-reveal) */}
        <div className="w-full max-w-sm mt-4 bg-gradient-to-r from-fuchsia-50/90 via-pink-50/80 to-amber-50/90 rounded-2xl p-3 border border-fuchsia-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-1.5 text-xs">
            <div className="flex items-center gap-1.5 font-bold">
              <Sparkles className="w-4 h-4 text-fuchsia-600 animate-spin" style={{ animationDuration: '4s' }} />
              <span className="text-slate-800">Scratch Progress:</span>
              <span className="font-mono text-fuchsia-700 font-extrabold text-sm">
                {scratchPercent}%
              </span>
            </div>

            {/* Target 80% Milestone Badge */}
            <div className={`px-2.5 py-0.5 rounded-full text-[10px] font-black flex items-center gap-1 shadow-xs transition-all ${
              scratchPercent >= 80 || isScratched
                ? 'bg-emerald-500 text-white animate-bounce'
                : 'bg-amber-100 text-amber-900 border border-amber-300'
            }`}>
              {scratchPercent >= 80 || isScratched ? (
                <>
                  <PartyPopper className="w-3 h-3 text-white" />
                  <span>80% Reached • Prize Revealed!</span>
                </>
              ) : (
                <>
                  <Trophy className="w-3 h-3 text-amber-600" />
                  <span>Reach 80% to Reveal ({Math.max(0, 80 - scratchPercent)}% left)</span>
                </>
              )}
            </div>
          </div>

          {/* Progress Track */}
          <div className="relative w-full h-3.5 bg-slate-200/90 rounded-full overflow-hidden p-0.5 shadow-inner">
            {/* 80% Target Marker Line on the track */}
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-slate-500/80 z-10"
              style={{ left: '80%' }}
              title="80% Auto Reveal Target"
            />
            {/* 80% Flag / Pin */}
            <div
              className="absolute top-0 bottom-0 flex items-center justify-center z-10 -ml-1.5"
              style={{ left: '80%' }}
            >
              <div className={`w-3 h-3 rounded-full border-2 ${
                scratchPercent >= 80 || isScratched ? 'bg-emerald-400 border-white shadow-xs' : 'bg-amber-400 border-white'
              }`} />
            </div>

            {/* Dynamic Fill Bar */}
            <div
              className={`h-full rounded-full transition-all duration-300 ease-out relative overflow-hidden ${
                scratchPercent >= 80 || isScratched
                  ? 'bg-gradient-to-r from-emerald-500 via-teal-400 to-green-500'
                  : 'bg-gradient-to-r from-amber-400 via-rose-500 to-fuchsia-600'
              }`}
              style={{ width: `${Math.min(100, scratchPercent)}%` }}
            >
              {/* Animated Light Shimmer Effect */}
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-pulse w-full" />
            </div>
          </div>

          {/* Helper status line */}
          <div className="flex items-center justify-between text-[10px] text-slate-500 mt-1.5 px-0.5">
            <span>0%</span>
            <span className={`font-semibold transition-colors ${scratchPercent >= 50 ? 'text-fuchsia-600 font-bold' : ''}`}>
              {isScratched || scratchPercent >= 80
                ? '🎉 Congratulations! Prize Unlocked!'
                : scratchPercent >= 50
                ? '⚡ Halfway there! Keep rubbing to 80%...'
                : 'Rub foil to fill bar (Auto-reveals at 80%)'}
            </span>
            <span className="font-bold text-amber-700">80% Target</span>
          </div>
        </div>

        {/* Scratch Controls Under Canvas */}
        <div className="mt-4 flex items-center justify-between gap-3 w-full max-w-sm">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-500">
              {isScratched ? (
                <span className="text-fuchsia-700 font-bold flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span>Card Fully Revealed!</span>
                </span>
              ) : isReviewRequired ? (
                <span className="text-amber-700 font-bold flex items-center gap-1">
                  <Lock className="w-3.5 h-3.5 text-amber-600" />
                  <span>Review Required to Unlock</span>
                </span>
              ) : (
                <span>Scratched: <strong className="text-fuchsia-600">{scratchPercent}%</strong></span>
              )}
            </span>

            {/* Sound Mute/Unmute Indicator */}
            <button
              type="button"
              onClick={handleToggleMute}
              className={`p-1 rounded-lg text-xs transition-colors cursor-pointer flex items-center gap-1 ${
                isMuted
                  ? 'text-slate-400 hover:text-slate-600 bg-slate-100'
                  : 'text-fuchsia-600 hover:text-fuchsia-700 bg-fuchsia-50'
              }`}
              title={isMuted ? 'Unmute scratch sound' : 'Mute scratch sound'}
            >
              {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              <span className="text-[10px] font-bold">{isMuted ? 'Muted' : 'Sound ON'}</span>
            </button>
          </div>

          {!isScratched && (
            <button
              type="button"
              onClick={() => {
                if (isReviewRequired) {
                  setIsReviewModalOpen(true);
                  return;
                }
                handleFullReveal();
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold text-xs transition-colors cursor-pointer border ${
                isReviewRequired
                  ? 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200'
                  : 'bg-fuchsia-50 hover:bg-fuchsia-100 text-fuchsia-700 border-fuchsia-200'
              }`}
            >
              {isReviewRequired ? (
                <>
                  <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                  <span>Unlock Card</span>
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5" />
                  <span>Quick Reveal</span>
                </>
              )}
            </button>
          )}
        </div>

        {/* POST-REVEAL SCREEN: AUTOMATIC WHATSAPP SHARE & CLAIM */}
        {isScratched && (
          <div className="mt-5 w-full max-w-sm space-y-3 animate-fadeIn">
            {/* Auto-Triggered WhatsApp Status Share Box */}
            <div className="p-3.5 rounded-2xl bg-gradient-to-br from-emerald-950 via-slate-900 to-emerald-900 border-2 border-emerald-500/70 text-white shadow-xl text-left">
              <div className="flex items-center justify-between mb-2">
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

              {/* Status feedback from auto trigger */}
              {statusShareFeedback && (
                <div className="mb-2.5 px-2.5 py-1.5 rounded-lg bg-emerald-900/80 border border-emerald-500/40 text-[11px] font-bold text-emerald-200">
                  {statusShareFeedback}
                </div>
              )}

              {/* Prize & Referral Link Preview */}
              <div className="p-2.5 rounded-xl bg-black/40 border border-emerald-500/30 text-[11px] space-y-1 font-medium text-slate-200">
                <p className="font-bold text-amber-300">
                  🎁 Prize Won: <span className="text-white">{prize.name}</span>
                </p>
                <p className="text-[10px] text-emerald-300 truncate font-mono">
                  🔗 Referral: <span className="text-slate-300">{shareContent.referralLink}</span>
                </p>
              </div>

              {/* Post to WhatsApp Status Action Button */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3">
                <button
                  type="button"
                  onClick={handleShareToWhatsAppStatus}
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

            {/* Claim Prize Voucher Button */}
            <button
              id="view-prize-voucher-btn"
              type="button"
              onClick={onRevealComplete}
              className="w-full py-3.5 px-6 bg-gradient-to-r from-emerald-600 via-fuchsia-600 to-pink-600 hover:from-emerald-700 hover:to-pink-700 text-white rounded-2xl font-black text-sm shadow-lg shadow-fuchsia-200 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
            >
              <MessageCircle className="w-5 h-5 text-white shrink-0" />
              <span>Claim Gift Voucher (Send to 7299399199)</span>
              <ArrowRight className="w-4 h-4 ml-1 shrink-0" />
            </button>
            <p className="text-center text-[10px] text-slate-500 font-medium">
              Click to view complete voucher & confirm gift pickup / delivery
            </p>
          </div>
        )}
      </div>

      {/* Bento Status Bar */}
      <div className="h-20 sm:h-24 bg-fuchsia-50/80 rounded-[2rem] border border-fuchsia-100 flex items-center justify-between px-6 sm:px-8">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-fuchsia-200 rounded-full flex items-center justify-center text-fuchsia-700">
            <CheckCircle2 className="w-6 h-6 text-fuchsia-700" />
          </div>
          <div>
            <p className="text-fuchsia-950 font-bold text-sm sm:text-base">
              {isScratched ? 'Prize Unlocked!' : 'Bill Verified Successfully'}
            </p>
            <p className="text-fuchsia-700 text-xs font-mono">
              ID: {billNumber} • ₹{billAmount}
            </p>
          </div>
        </div>
        <span className="text-fuchsia-600 text-xs font-bold uppercase tracking-wider">
          {isScratched ? 'Ready to Claim' : 'Ready to Scratch & Win'}
        </span>
      </div>

      {/* Mandatory 1-Time Google Review Unlock Modal */}
      <ReviewGateModal
        customerPhone={customerPhone}
        isOpen={isReviewModalOpen && isReviewRequired}
        onUnlocked={() => {
          setIsReviewRequired(false);
          setIsReviewModalOpen(false);
        }}
        onClose={() => setIsReviewModalOpen(false)}
      />
    </div>
  );
};

