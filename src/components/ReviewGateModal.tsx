import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import { Star, ExternalLink, Sparkles, CheckCircle2, ShieldCheck, Gift, ArrowRight } from 'lucide-react';
import { SS_GOOGLE_BUSINESS_REVIEW_URL, markCustomerReviewGiven } from '../utils/prizeEngine';
import { soundEffects } from '../utils/audioEffects';

interface ReviewGateModalProps {
  customerPhone?: string;
  isOpen: boolean;
  onUnlocked: () => void;
  onClose?: () => void;
}

export const ReviewGateModal: React.FC<ReviewGateModalProps> = ({
  customerPhone,
  isOpen,
  onUnlocked,
  onClose
}) => {
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [selectedRating, setSelectedRating] = useState(5);

  if (!isOpen) return null;

  const handleOneClickReview = () => {
    // 1. Open user's Google Business Review URL in a new window/tab
    try {
      window.open(SS_GOOGLE_BUSINESS_REVIEW_URL, '_blank', 'noopener,noreferrer');
    } catch {
      window.location.href = SS_GOOGLE_BUSINESS_REVIEW_URL;
    }

    // 2. Mark this customer account as reviewed
    markCustomerReviewGiven(customerPhone);

    // 3. Play victory audio chime & confetti celebration
    try {
      soundEffects.playGiftRevealSound();
    } catch {}

    try {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#E6007E', '#F59E0B', '#10B981', '#3B82F6']
      });
    } catch {}

    setIsSubmitted(true);

    // 4. Smooth transition to unlock scratch card
    setTimeout(() => {
      onUnlocked();
    }, 1200);
  };

  const handleAlreadyReviewed = () => {
    markCustomerReviewGiven(customerPhone);
    try {
      soundEffects.playNotificationChime();
    } catch {}
    setIsSubmitted(true);
    setTimeout(() => {
      onUnlocked();
    }, 600);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border-2 border-amber-300 overflow-hidden transform transition-all animate-scaleUp">
        {/* Festive Top Gradient Header */}
        <div className="bg-gradient-to-r from-amber-500 via-rose-600 to-fuchsia-700 p-6 text-white text-center relative overflow-hidden">
          <div className="absolute top-0 right-0 w-36 h-36 bg-white/10 rounded-full blur-2xl pointer-events-none -mr-10 -mt-10" />
          <div className="absolute bottom-0 left-0 w-28 h-28 bg-amber-300/20 rounded-full blur-xl pointer-events-none -ml-8 -mb-8" />

          {/* Golden Badge */}
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/25 backdrop-blur-sm border border-amber-200/40 text-amber-200 text-xs font-bold mb-3 shadow-inner">
            <Sparkles className="w-3.5 h-3.5 text-amber-300 animate-spin" style={{ animationDuration: '6s' }} />
            <span>1 முறை மட்டும் (One-Time Only for this Account)</span>
          </div>

          <h3 className="text-xl sm:text-2xl font-black text-white leading-tight">
            Google Review கொடுங்கள்! ⭐
          </h3>
          <p className="text-xs text-amber-100 mt-1 font-medium">
            Scratch Card-ஐ அன்லாக் செய்து உங்களின் சிறப்பு பரிசை பாருங்கள்
          </p>

          {/* Interactive Golden Star Visuals */}
          <div className="flex items-center justify-center gap-2 mt-4">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setSelectedRating(star)}
                className="transform transition-transform hover:scale-125 focus:outline-none cursor-pointer"
                title={`${star} Star`}
              >
                <Star
                  className={`w-8 h-8 drop-shadow-md ${
                    star <= selectedRating
                      ? 'fill-amber-300 text-amber-300 animate-pulse'
                      : 'text-white/40'
                  }`}
                />
              </button>
            ))}
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-4 text-center">
          {isSubmitted ? (
            <div className="py-6 space-y-3 animate-fadeIn">
              <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <h4 className="text-lg font-black text-slate-900">
                🎉 மிக்க நன்றி! (Review Verified)
              </h4>
              <p className="text-xs text-slate-600 font-medium">
                உங்களின் Scratch Card வெற்றிகரமாக அன்லாக் செய்யப்பட்டது. +50 SS Coins உங்கள் கணக்கில் சேர்க்கப்பட்டது!
              </p>
            </div>
          ) : (
            <>
              {/* Store & Google Info Card */}
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 text-left flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-white border border-slate-200 shadow-xs flex items-center justify-center font-black text-lg text-rose-600 shrink-0">
                  <svg className="w-6 h-6" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.66v3.05h3.87c2.26-2.09 3.675-5.17 3.675-9.15z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.87-3.05c-1.08.72-2.45 1.16-4.06 1.16-3.13 0-5.78-2.11-6.73-4.96H1.24v3.15C3.26 21.36 7.34 24 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.27 14.24c-.25-.72-.38-1.49-.38-2.24s.13-1.52.38-2.24V6.61H1.24C.45 8.18 0 9.94 0 12s.45 3.82 1.24 5.39l4.03-3.15z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.34 0 3.26 2.64 1.24 6.61l4.03 3.15c.95-2.85 3.6-4.96 6.73-4.96z"
                    />
                  </svg>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h5 className="font-bold text-slate-900 text-sm truncate">SS Super Market</h5>
                    <span className="px-1.5 py-0.2 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded">
                      Google Review
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 truncate">
                    Manachanallur • Supermarket &amp; Grocery
                  </p>
                </div>
              </div>

              {/* Explanatory Message */}
              <div className="bg-amber-50/70 border border-amber-200/80 rounded-2xl p-3 text-xs text-amber-900 text-left space-y-1">
                <p className="font-bold flex items-center gap-1 text-amber-950">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>விதிமுறை (One-Time Rule):</span>
                </p>
                <p className="text-[11px] leading-relaxed text-amber-900/90">
                  உங்கள் அக்கவுண்டிற்கு <strong>1 முறை மட்டும்</strong> Google Review தந்தால் போதும். அடுத்தடுத்த முறை எப்போது வந்தாலும் நேரடியாக ஸ்கிராட்ச் செய்து கொள்ளலாம்!
                </p>
              </div>

              {/* Main One-Click Review Button */}
              <button
                type="button"
                onClick={handleOneClickReview}
                className="w-full py-4 px-5 rounded-2xl bg-gradient-to-r from-amber-500 via-rose-600 to-fuchsia-600 hover:from-amber-600 hover:to-fuchsia-700 text-white font-black text-sm shadow-lg shadow-rose-200 transition-all transform hover:scale-[1.02] active:scale-[0.98] cursor-pointer flex items-center justify-center gap-2"
              >
                <Star className="w-5 h-5 fill-amber-300 text-amber-300 shrink-0 animate-bounce" />
                <span>⭐ ஒரே கிளிக்கில் Review கொடுக்க (One-Click Review)</span>
                <ExternalLink className="w-4 h-4 ml-1 shrink-0" />
              </button>

              {/* Secondary Already Reviewed Option */}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={handleAlreadyReviewed}
                  className="text-xs text-slate-500 hover:text-slate-800 font-semibold underline underline-offset-4 cursor-pointer transition-colors"
                >
                  ஏற்கனவே Review கொடுத்துவிட்டேன் (Already Reviewed - Unlock Now)
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
