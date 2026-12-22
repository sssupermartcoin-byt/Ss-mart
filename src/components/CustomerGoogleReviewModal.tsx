import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import confetti from 'canvas-confetti';
import {
  Star,
  ExternalLink,
  Sparkles,
  CheckCircle2,
  Heart,
  Share2,
  MessageCircle,
  X,
  Store,
  MapPin,
  Award
} from 'lucide-react';
import { SS_GOOGLE_BUSINESS_REVIEW_URL, markCustomerReviewGiven } from '../utils/prizeEngine';
import { soundEffects } from '../utils/audioEffects';

interface CustomerGoogleReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  customerPhone?: string;
  customerName?: string;
  onReviewSubmitted?: () => void;
}

export const CustomerGoogleReviewModal: React.FC<CustomerGoogleReviewModalProps> = ({
  isOpen,
  onClose,
  customerPhone,
  customerName,
  onReviewSubmitted
}) => {
  const [selectedRating, setSelectedRating] = useState(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [reviewNote, setReviewNote] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);

  if (!isOpen) return null;

  const handleOpenGoogleReview = () => {
    // 1. Mark customer review in engine
    if (customerPhone) {
      markCustomerReviewGiven(customerPhone);
    }
    window.dispatchEvent(new CustomEvent('ss_customer_review_completed', { detail: { phone: customerPhone } }));

    // 2. Play celebration sound & confetti
    try {
      soundEffects.playGiftRevealSound();
    } catch {}

    try {
      confetti({
        particleCount: 70,
        spread: 60,
        origin: { y: 0.6 },
        colors: ['#E6007E', '#F59E0B', '#10B981', '#3B82F6']
      });
    } catch {}

    // 3. Open Google Business review link in new window
    try {
      window.open(SS_GOOGLE_BUSINESS_REVIEW_URL, '_blank', 'noopener,noreferrer');
    } catch {
      window.location.href = SS_GOOGLE_BUSINESS_REVIEW_URL;
    }

    setIsSuccess(true);
    onReviewSubmitted?.();
  };

  const handleShareOnWhatsApp = () => {
    const text = encodeURIComponent(
      `⭐ *SS SUPER MARKET - GOOGLE REVIEW* ⭐\n\n` +
      `I rated SS Super Market ${selectedRating} Stars on Google!\n\n` +
      `Fresh groceries, fast delivery & exciting scratch prizes.\n` +
      `Give your review here: ${SS_GOOGLE_BUSINESS_REVIEW_URL}\n\n` +
      `Store: sssmart.in | Support: +91 72993 99199`
    );
    window.open(`https://wa.me/?text=${text}`, '_blank');
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs">
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 12 }}
          transition={{ type: 'spring', damping: 25, stiffness: 350 }}
          className="bg-white rounded-3xl border border-slate-200/90 shadow-2xl max-w-lg w-full overflow-hidden relative text-left"
        >
          {/* Top Decorative Gradient */}
          <div className="h-2.5 w-full bg-gradient-to-r from-amber-400 via-rose-500 to-fuchsia-600" />

          {/* Close button */}
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer z-10"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="p-6 sm:p-7 space-y-5">
            {/* Header Badge & Store Name */}
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white flex items-center justify-center shadow-md shadow-amber-500/25 shrink-0">
                <Star className="w-6 h-6 fill-white" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 tracking-wider">
                    Google Business
                  </span>
                  <span className="text-xs text-slate-400">• Verified Store</span>
                </div>
                <h3 className="text-lg sm:text-xl font-black text-slate-900 leading-tight mt-0.5">
                  Rate SS Super Market on Google
                </h3>
                <p className="text-xs text-slate-500 font-medium">
                  எங்கள் சேவையை மதிப்பிட்டு Google-ல் உங்கள் கருத்தைப் பகிருங்கள்
                </p>
              </div>
            </div>

            {/* Interactive 5-Star Selector */}
            <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-amber-50/70 via-rose-50/40 to-slate-50 border border-amber-200/80 text-center space-y-2.5">
              <span className="text-xs font-bold text-slate-700 block">
                How would you rate your experience? (உங்கள் மதிப்பீடு)
              </span>
              <div className="flex items-center justify-center gap-2 sm:gap-3 py-1">
                {[1, 2, 3, 4, 5].map((star) => {
                  const isFilled = (hoverRating !== null ? hoverRating : selectedRating) >= star;
                  return (
                    <button
                      key={star}
                      type="button"
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(null)}
                      onClick={() => setSelectedRating(star)}
                      className="p-1 sm:p-1.5 transition-transform hover:scale-125 active:scale-95 cursor-pointer focus:outline-none"
                    >
                      <Star
                        className={`w-8 h-8 sm:w-9 sm:h-9 transition-colors ${
                          isFilled
                            ? 'text-amber-400 fill-amber-400 drop-shadow-xs'
                            : 'text-slate-300'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
              <div className="text-xs font-black text-amber-800">
                {selectedRating === 5 && '⭐⭐⭐⭐⭐ Excellent • மிகச் சிறந்த அனுபவம்!'}
                {selectedRating === 4 && '⭐⭐⭐⭐ Very Good • நல்ல சேவை!'}
                {selectedRating === 3 && '⭐⭐⭐ Good • திருப்திகரமானது'}
                {selectedRating < 3 && 'We always strive to improve our service!'}
              </div>
            </div>

            {/* Perks of Reviewing */}
            <div className="space-y-2 text-xs text-slate-600 bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
              <div className="flex items-center gap-2 font-bold text-slate-800">
                <Sparkles className="w-4 h-4 text-fuchsia-600 shrink-0" />
                <span>ஏன் உங்கள் கூகிள் விமர்சனம் முக்கியம்?</span>
              </div>
              <ul className="space-y-1.5 pl-6 list-disc text-slate-600 text-[11px] leading-relaxed">
                <li>உங்கள் 5★ மதிப்பீடு எங்கள் உள்ளூர் அங்காடிக்கு மிகுந்த ஊக்கமளிக்கிறது.</li>
                <li>சிறந்த மளிகைப் பொருட்கள், தூய நெய், மற்றும் 2 மணி நேர டெலிவரியை பிற வாடிக்கையாளர்களும் அறிய உதவும்.</li>
                <li>ஒருமுறை Google Review எழுதிய வாடிக்கையாளர்களுக்கு சிறப்பு சலுகைகள் அறிவிக்கப்படும்.</li>
              </ul>
            </div>

            {/* Success Flash if already clicked */}
            {isSuccess && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2 animate-fadeIn">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>வாழ்த்துகள்! கூகிள் விமர்சனப் பக்கம் திறக்கப்பட்டுள்ளது. உங்கள் அன்பான மதிப்பீட்டை பதிவு செய்யவும்!</span>
              </div>
            )}

            {/* Actions */}
            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                id="btn-confirm-google-review"
                onClick={handleOpenGoogleReview}
                className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-amber-500 via-rose-500 to-[#E6007E] hover:from-amber-600 hover:to-pink-600 text-white font-black text-xs sm:text-sm shadow-lg shadow-pink-500/25 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98]"
              >
                <Star className="w-4 h-4 fill-white" />
                <span>Write 5★ Review on Google (கூகிளில் விமர்சனம் எழுத)</span>
                <ExternalLink className="w-4 h-4" />
              </button>

              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handleShareOnWhatsApp}
                  className="flex-1 py-2 px-3 rounded-xl border border-emerald-200 bg-emerald-50/60 hover:bg-emerald-100 text-emerald-800 text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Share on WhatsApp</span>
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl text-slate-500 hover:bg-slate-100 text-xs font-bold transition-colors cursor-pointer"
                >
                  Later (பிறகு)
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
