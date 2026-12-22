import React, { useState, useEffect } from 'react';
import { Flame, Clock, Sparkles } from 'lucide-react';

interface DealCountdownTimerProps {
  targetDate?: string;
  label?: string;
  tamilLabel?: string;
  compact?: boolean;
  className?: string;
}

export const DealCountdownTimer: React.FC<DealCountdownTimerProps> = ({
  targetDate,
  label = 'Limited Time Deal Ends In',
  tamilLabel = 'சிறப்பு சலுகை முடிகிறது',
  compact = false,
  className = '',
}) => {
  // Calculate remaining time
  const calculateTimeLeft = () => {
    // If targetDate provided, calculate diff, else fallback to midnight today
    let target: number;
    if (targetDate) {
      target = new Date(targetDate).getTime();
    } else {
      const now = new Date();
      const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
      target = endOfDay.getTime();
    }

    const diff = Math.max(0, target - Date.now());
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const minutes = Math.floor((diff / (1000 * 60)) % 60);
    const seconds = Math.floor((diff / 1000) % 60);

    return { total: diff, hours, minutes, seconds };
  };

  const [timeLeft, setTimeLeft] = useState(calculateTimeLeft());

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft());
    }, 1000);
    return () => clearInterval(timer);
  }, [targetDate]);

  const pad = (n: number) => String(n).padStart(2, '0');

  if (compact) {
    return (
      <div
        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-gradient-to-r from-rose-500 to-amber-500 text-white font-mono text-[10px] font-black shadow-xs animate-pulse select-none ${className}`}
      >
        <Flame className="w-3 h-3 text-amber-200 fill-amber-200" />
        <span>
          {pad(timeLeft.hours)}:{pad(timeLeft.minutes)}:{pad(timeLeft.seconds)}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`bg-gradient-to-r from-amber-500/10 via-rose-500/10 to-pink-500/10 border border-rose-200/80 rounded-2xl p-3 flex flex-col sm:flex-row items-center justify-between gap-2.5 shadow-2xs relative overflow-hidden ${className}`}
    >
      {/* Decorative pulse glow */}
      <div className="absolute -right-4 -bottom-4 w-20 h-20 bg-rose-400/20 rounded-full blur-xl pointer-events-none" />

      {/* Title with animated fire */}
      <div className="flex items-center gap-2 text-left">
        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-500 to-rose-600 text-white flex items-center justify-center shadow-xs shrink-0 animate-bounce">
          <Flame className="w-4 h-4 fill-amber-200" />
        </div>
        <div>
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-black text-rose-700 uppercase tracking-wider flex items-center gap-1">
              <span>{label}</span>
              <Sparkles className="w-3 h-3 text-amber-500" />
            </span>
          </div>
          <span className="text-[11px] font-bold text-slate-500 block">
            {tamilLabel}
          </span>
        </div>
      </div>

      {/* Countdown Digits */}
      <div className="flex items-center gap-1.5 font-mono text-slate-900 select-none">
        {/* Hours */}
        <div className="flex flex-col items-center">
          <div className="bg-slate-900 text-white font-black text-xs sm:text-sm px-2 py-1 rounded-lg shadow-inner min-w-[28px] text-center border border-slate-700">
            {pad(timeLeft.hours)}
          </div>
          <span className="text-[8px] font-sans font-bold text-slate-400 uppercase mt-0.5">
            Hrs
          </span>
        </div>

        <span className="text-rose-600 font-black text-xs pb-3.5">:</span>

        {/* Minutes */}
        <div className="flex flex-col items-center">
          <div className="bg-slate-900 text-white font-black text-xs sm:text-sm px-2 py-1 rounded-lg shadow-inner min-w-[28px] text-center border border-slate-700">
            {pad(timeLeft.minutes)}
          </div>
          <span className="text-[8px] font-sans font-bold text-slate-400 uppercase mt-0.5">
            Min
          </span>
        </div>

        <span className="text-rose-600 font-black text-xs pb-3.5">:</span>

        {/* Seconds */}
        <div className="flex flex-col items-center">
          <div className="bg-rose-600 text-white font-black text-xs sm:text-sm px-2 py-1 rounded-lg shadow-inner min-w-[28px] text-center border border-rose-500 animate-pulse">
            {pad(timeLeft.seconds)}
          </div>
          <span className="text-[8px] font-sans font-bold text-rose-600 uppercase mt-0.5 font-bold">
            Sec
          </span>
        </div>
      </div>
    </div>
  );
};
