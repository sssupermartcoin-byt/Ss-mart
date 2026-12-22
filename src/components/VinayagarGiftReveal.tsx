import React, { useEffect } from 'react';
import { Prize } from '../types';
import { soundEffects } from '../utils/audioEffects';
import { Sparkles, CheckCircle2, Gift, PartyPopper, Trophy } from 'lucide-react';

interface VinayagarGiftRevealProps {
  prize: Prize;
  billNumber?: string;
  isRevealed?: boolean;
  variant?: 'scratch' | 'full';
  className?: string;
}

export const VinayagarGiftReveal: React.FC<VinayagarGiftRevealProps> = ({
  prize,
  billNumber,
  isRevealed = true,
  variant = 'scratch',
  className = ''
}) => {
  // Play triumphant victory celebration sound when revealed
  useEffect(() => {
    if (isRevealed) {
      soundEffects.playGiftRevealSound();
    }
  }, [isRevealed]);

  const isCompact = variant === 'scratch';

  return (
    <div
      className={`relative w-full h-full flex flex-col items-center justify-between overflow-hidden select-none text-center bg-gradient-to-b from-[#3B0712] via-[#500724] to-[#1C0513] text-white p-3 sm:p-5 rounded-3xl border-2 border-amber-400/80 shadow-inner isolate z-0 ${className}`}
    >
      {/* 1. Golden Celebration Sunburst & Glow Rays */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
        <div className="w-96 h-96 rounded-full bg-gradient-to-r from-amber-400/20 via-rose-400/25 to-amber-500/15 blur-2xl animate-pulse" />
        <div className="absolute w-[500px] h-[500px] opacity-15 animate-[spin_60s_linear_infinite]">
          <svg viewBox="0 0 200 200" className="w-full h-full text-amber-300 fill-current">
            {Array.from({ length: 24 }).map((_, i) => (
              <polygon
                key={i}
                points="100,100 97,0 103,0"
                transform={`rotate(${i * 15} 100 100)`}
              />
            ))}
          </svg>
        </div>
      </div>

      {/* 2. Top Header: Store Prize Badge */}
      <div className="relative z-10 w-full flex items-center justify-between px-2 pt-0.5">
        <span className="text-sm font-bold text-amber-300">
          ✨
        </span>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-amber-500/30 via-rose-500/30 to-amber-500/30 border border-amber-400/50 backdrop-blur-xs">
          <PartyPopper className="w-3.5 h-3.5 text-amber-300" />
          <span className="text-[10px] sm:text-[11px] font-black tracking-wide text-amber-200">
            SS SUPER MARKET சிறப்பு பரிசு
          </span>
          <PartyPopper className="w-3.5 h-3.5 text-amber-300" />
        </div>

        <span className="text-sm font-bold text-amber-300">
          ✨
        </span>
      </div>

      {/* 3. CENTERPIECE: Celebration Gift Box & Trophy */}
      <div className="relative z-10 my-auto flex flex-col items-center justify-center w-full max-w-sm">
        <div className="relative flex items-center justify-center mb-1">
          {/* Confetti icons on Left and Right */}
          <div className="absolute -left-6 sm:-left-8 top-1/2 -translate-y-1/2 flex flex-col items-center text-center">
            <span className="text-xl sm:text-2xl animate-bounce" style={{ animationDuration: '2.5s' }}>
              🎉
            </span>
            <span className="text-[8px] text-amber-300 font-bold tracking-widest mt-0.5">வெற்றி</span>
          </div>

          <div className="absolute -right-6 sm:-right-8 top-1/2 -translate-y-1/2 flex flex-col items-center text-center">
            <span className="text-xl sm:text-2xl animate-bounce" style={{ animationDuration: '2.2s' }}>
              🎊
            </span>
            <span className="text-[8px] text-amber-300 font-bold tracking-widest mt-0.5">பரிசு</span>
          </div>

          {/* Golden Celebration Circle Emblem */}
          <div className="relative">
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-gradient-to-b from-amber-300 via-yellow-400 to-amber-600 p-1 shadow-xl shadow-amber-500/30">
              <div className="w-full h-full rounded-full bg-gradient-to-br from-[#4A051A] to-[#20020B] flex flex-col items-center justify-center relative overflow-hidden border border-amber-200/50">
                <Gift className="w-10 h-10 sm:w-12 sm:h-12 text-amber-300 drop-shadow-[0_2px_8px_rgba(250,204,21,0.6)] animate-bounce" style={{ animationDuration: '1.8s' }} />
              </div>
            </div>

            {/* Sparkles around Emblem */}
            <Sparkles className="w-4 h-4 text-yellow-300 absolute -top-1 -right-1 animate-spin" style={{ animationDuration: '4s' }} />
            <Sparkles className="w-3.5 h-3.5 text-amber-200 absolute -bottom-1 -left-1 animate-pulse" />
          </div>
        </div>

        {/* 4. THE GIFT SHOWCASE */}
        <div className="relative mt-2 flex flex-col items-center w-full">
          {/* Status Tag */}
          <div className="mt-1 flex items-center gap-1 text-[10px] sm:text-[11px] font-bold text-amber-300 tracking-wide">
            <span>✨</span>
            <span>
              {prize.name === 'Better Luck Next Time'
                ? 'அடுத்த முறை சிறந்த அதிர்ஷ்டம் கிடைக்க வாழ்த்துகள்'
                : 'உங்களின் உறுதி செய்யப்பட்ட பரிசு'}
            </span>
            <span>✨</span>
          </div>

          {/* PRIZE NAME (Bold, vibrant, high-contrast) */}
          <h3 className="text-lg sm:text-xl md:text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-200 via-white to-amber-300 tracking-tight leading-snug mt-1 max-w-xs drop-shadow-md">
            {prize.name}
          </h3>

          {/* Description */}
          {prize.description && (
            <p className="text-[11px] text-pink-100/90 font-medium max-w-xs mt-0.5 line-clamp-2">
              {prize.name === 'Better Luck Next Time'
                ? 'அடுத்த முறை பரிசு வெல்ல தொடர்ந்து SS Super Market-ல் ஷாப்பிங் செய்யுங்கள்!'
                : prize.description}
            </p>
          )}

          {/* Bill Verification Tag */}
          {typeof billNumber === 'string' && billNumber.trim().length > 0 && (
            <div className="mt-2 inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-[10px] sm:text-[11px] font-bold">
              <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
              <span>பில் எண் #{billNumber} சரிபார்க்கப்பட்டு பரிசு உறுதியானது!</span>
            </div>
          )}
        </div>
      </div>

      {/* 5. Bottom Rewards Bar */}
      <div className="relative z-10 w-full pt-2 border-t border-white/10 flex items-center justify-between text-[9px] sm:text-[10px] text-amber-200/90 font-medium">
        <span className="flex items-center gap-1">
          <span>✨</span>
          <span>வாழ்த்துகள்</span>
        </span>

        <span className="font-bold text-white tracking-wider">
          SS SUPER MARKET
        </span>

        <span className="flex items-center gap-1">
          <span>🎁</span>
          <span>சிறப்பு சலுகை</span>
        </span>
      </div>
    </div>
  );
};
