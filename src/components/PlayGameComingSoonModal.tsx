import React, { useState } from 'react';
import {
  Gamepad2,
  Trophy,
  Sparkles,
  X,
  Bell,
  CheckCircle2,
  Coins,
  Flame,
  Star,
  Gift
} from 'lucide-react';

interface PlayGameComingSoonModalProps {
  isOpen: boolean;
  onClose: () => void;
  customerPhone?: string;
}

export const PlayGameComingSoonModal: React.FC<PlayGameComingSoonModalProps> = ({
  isOpen,
  onClose,
  customerPhone
}) => {
  const [notified, setNotified] = useState(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem(`ss_game_notified_${customerPhone}`) === 'true';
  });

  if (!isOpen) return null;

  const handleNotifyMe = () => {
    setNotified(true);
    if (typeof window !== 'undefined') {
      localStorage.setItem(`ss_game_notified_${customerPhone}`, 'true');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden text-slate-800 animate-scaleUp relative">
        {/* Animated Banner Header */}
        <div className="relative bg-gradient-to-br from-purple-700 via-violet-800 to-indigo-950 p-6 text-white text-center">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-full bg-white/20 hover:bg-white/30 text-white transition-colors cursor-pointer"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Floating game badge */}
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-400 text-slate-950 text-xs font-black uppercase tracking-wider mb-2 shadow-xs animate-bounce">
            <Sparkles className="w-3.5 h-3.5 text-slate-950" />
            <span>Coming Soon • விரைவில்</span>
          </span>

          <div className="w-16 h-16 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center mx-auto mb-2 text-amber-300 shadow-inner">
            <Gamepad2 className="w-9 h-9" />
          </div>

          <h3 className="text-xl sm:text-2xl font-black text-white">
            Play Game to Win
          </h3>
          <p className="text-xs text-violet-200 font-medium mt-1">
            கேம் விளையாடி அதிரடி பரிசுகள் மற்றும் வாலட் பாயிண்ட்ஸ்களை வெல்லுங்கள்!
          </p>
        </div>

        {/* Modal Body - Upcoming Games Showcase */}
        <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
          <p className="text-xs text-slate-600 text-center font-medium">
            SS Super Market-ல் ஷாப்பிங் செய்து கொண்டே சுவாரஸ்யமான மினி-கேம்ஸ் விளையாடி இலவச மளிகைப் பொருட்கள், தள்ளுபடி கூப்பன்கள் மற்றும் ரொக்க வாலட் பாயிண்ட்டுகள் வெல்லும் புதிய அம்சம் விரைவில் தொடங்குகிறது!
          </p>

          {/* Upcoming Games Grid */}
          <div className="space-y-2.5">
            {/* Game 1: Spin & Win */}
            <div className="p-3.5 rounded-2xl bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-xs font-black text-lg">
                🎡
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black text-slate-900">Spin the Lucky Wheel</h4>
                  <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-amber-200 text-amber-900">
                    Daily 1 Spin Free
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  தினமும் சக்கரத்தை சுழற்றி 50 முதல் 500 வரை லாயல்டி பாயிண்ட்ஸ்களை உடனடியாக வெல்லுங்கள்.
                </p>
              </div>
            </div>

            {/* Game 2: Lucky Grocery Toss */}
            <div className="p-3.5 rounded-2xl bg-gradient-to-r from-purple-50 to-pink-50 border border-purple-200 flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-purple-600 text-white flex items-center justify-center shrink-0 shadow-xs font-black text-lg">
                🎯
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black text-slate-900">Lucky Grocery Toss</h4>
                  <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-purple-200 text-purple-900">
                    Fun Arcade
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  மளிகைப் பொருட்களை கார்ட்டில் சரியாக வீசி ₹100 கேஷ் கூப்பன்களை அள்ளுங்கள்!
                </p>
              </div>
            </div>

            {/* Game 3: Daily Super Market Quiz */}
            <div className="p-3.5 rounded-2xl bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs font-black text-lg">
                🧠
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black text-slate-900">Daily Food & Grocery Quiz</h4>
                  <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-emerald-200 text-emerald-900">
                    Instant Rewards
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  எளிதான 3 கேள்விகளுக்கு விடையளித்து உத்தரவாத மளிகை தள்ளுபடியைப் பெறுங்கள்.
                </p>
              </div>
            </div>
          </div>

          {/* Notify Me Button */}
          <div className="pt-2">
            {notified ? (
              <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold text-center flex items-center justify-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>அறிவிப்பு பதிவு செய்யப்பட்டது! கேம்கள் துவங்கும்போது உங்களுக்கு தகவல் வரும்.</span>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleNotifyMe}
                className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-purple-600 via-violet-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-black text-xs shadow-md shadow-purple-200 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98"
              >
                <Bell className="w-4 h-4" />
                <span>Notify Me on Launch (துவங்கும் போது எனக்கு தெரிவிக்கவும்)</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
