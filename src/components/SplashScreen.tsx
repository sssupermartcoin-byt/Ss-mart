import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { SSLogo } from './SSLogo';
import { Sparkles, ShoppingBag } from 'lucide-react';

interface SplashScreenProps {
  onComplete: () => void;
  duration?: number;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({
  onComplete,
  duration = 400
}) => {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(false);
      setTimeout(onComplete, 150); // Quick fade-out
    }, duration);

    return () => clearTimeout(timer);
  }, [duration, onComplete]);

  const handleSkip = () => {
    setIsVisible(false);
    setTimeout(onComplete, 100);
  };

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          id="app-splash-screen"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.02 }}
          transition={{ duration: 0.35, ease: 'easeInOut' }}
          className="fixed inset-0 z-[99999] flex flex-col items-center justify-between bg-white text-slate-800 px-6 py-10 select-none overflow-hidden"
          onClick={handleSkip}
        >
          {/* Subtle Ambient Radial Glow */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-gradient-to-tr from-pink-100/60 via-rose-50/40 to-emerald-50/30 rounded-full blur-3xl pointer-events-none" />

          {/* Top Tagline */}
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15, duration: 0.4 }}
            className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs font-semibold tracking-wide shadow-xs"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-500 animate-newyear-spark" />
            <span>🎆 Happy New Year Special • sssmart.in</span>
          </motion.div>

          {/* Center Brand Identity (Logo from IMG-20260304-WA0000.jpg) */}
          <div className="flex flex-col items-center justify-center my-auto relative">
            <motion.div
              initial={{ scale: 0.86, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              transition={{
                type: 'spring',
                stiffness: 260,
                damping: 20,
                delay: 0.1
              }}
              className="relative p-2 bg-white rounded-3xl shadow-xl shadow-pink-500/10 border border-slate-100"
            >
              {/* The Official SS Super Market Vector Logo */}
              <SSLogo size="2xl" showText={false} />
            </motion.div>

            {/* Tamil Welcome & English Subtext */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35, duration: 0.45 }}
              className="mt-6 text-center space-y-1"
            >
              <h2 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900">
                SS SUPER MARKET
              </h2>
              <p className="text-xs sm:text-sm font-semibold text-[#E6007E]">
                வரவேற்கிறோம் • அன்பான வாடிக்கையாளர்களின் நம்பகமான கடை
              </p>
            </motion.div>

            {/* Loading Bar with Magenta Accent */}
            <motion.div
              initial={{ opacity: 0, scaleX: 0 }}
              animate={{ opacity: 1, scaleX: 1 }}
              transition={{ delay: 0.4, duration: 0.6 }}
              className="w-48 h-1.5 bg-slate-100 rounded-full overflow-hidden mt-6 relative"
            >
              <motion.div
                animate={{
                  x: ['-100%', '200%']
                }}
                transition={{
                  repeat: Infinity,
                  duration: 1.1,
                  ease: 'easeInOut'
                }}
                className="w-1/2 h-full bg-gradient-to-r from-[#E6007E] to-pink-500 rounded-full"
              />
            </motion.div>
          </div>

          {/* Bottom Store Features Cue */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.4 }}
            className="flex flex-col items-center gap-2 text-center"
          >
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <ShoppingBag className="w-3.5 h-3.5 text-[#E6007E]" />
              <span>Scratch & Win • SS Coins • Fast Delivery</span>
            </div>
            <button
              onClick={handleSkip}
              className="text-[11px] text-slate-400 hover:text-slate-600 transition-colors uppercase tracking-wider font-semibold py-1 px-3"
            >
              தொடர தட்டவும் (Tap to open)
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
