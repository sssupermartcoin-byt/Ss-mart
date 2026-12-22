import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Clock, Sparkles, Flame, Zap, Trophy, Gift, ArrowRight, Lock } from 'lucide-react';

interface SundayMegaScratchTimerProps {
  variant?: 'full' | 'compact' | 'mini' | 'tile';
  className?: string;
  onExplorePrizes?: () => void;
}

export interface SundayTimerState {
  isLive: boolean;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  formattedTarget: string;
  liveTimeRemaining: string;
}

/**
 * Checks if the Scratch Card is currently active:
 * Active for New Year Celebration Mega Offer (all days) & Sunday Mega Scratch!
 */
export function isSundayScratchActive(): boolean {
  return true; // Always active for New Year Celebration Mega Offer!
}

/**
 * Calculates real-time status and countdown for:
 * New Year Celebration Mega Offer / Sunday Mega Scratch & Win
 */
export function getSundayScratchTimeState(): SundayTimerState {
  const now = new Date();
  // Closing target: Tonight at 22:00:00 (10:00 PM)
  const endOfLive = new Date(now);
  endOfLive.setHours(22, 0, 0, 0);

  if (now.getTime() >= endOfLive.getTime()) {
    endOfLive.setDate(endOfLive.getDate() + 1);
  }

  const diff = Math.max(0, endOfLive.getTime() - now.getTime());
  const totalSecs = Math.floor(diff / 1000);
  const hours = Math.floor(totalSecs / 3600);
  const minutes = Math.floor((totalSecs % 3600) / 60);
  const seconds = totalSecs % 60;

  return {
    isLive: true,
    days: 0,
    hours,
    minutes,
    seconds,
    formattedTarget: 'Tonight 10:00 PM (New Year Special)',
    liveTimeRemaining: `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
  };
}

export const SundayMegaScratchTimer: React.FC<SundayMegaScratchTimerProps> = ({
  variant = 'full',
  className = '',
  onExplorePrizes
}) => {
  const [timerState, setTimerState] = useState<SundayTimerState>(() => getSundayScratchTimeState());

  // Real-time ticking effect: updates every second (1000ms)
  useEffect(() => {
    const interval = setInterval(() => {
      setTimerState(getSundayScratchTimeState());
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const { isLive, days, hours, minutes, seconds } = timerState;

  // Mini variant (for compact badges / buttons)
  if (variant === 'mini') {
    return (
      <div
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
          isLive
            ? 'bg-rose-500 text-white animate-pulse shadow-sm shadow-rose-500/30'
            : 'bg-amber-100 text-amber-900 border border-amber-300'
        } ${className}`}
      >
        {isLive ? <Clock className="w-3 h-3 shrink-0" /> : <Lock className="w-3 h-3 shrink-0 text-amber-800" />}
        <span>Sunday 1pm - 9pm</span>
        {isLive ? (
          <span className="font-mono text-white bg-rose-700 px-1 rounded-sm">
            LIVE: {hours}h {minutes}m {seconds}s
          </span>
        ) : (
          <span className="font-mono text-amber-800">
            🔒 {days > 0 ? `${days}d ` : ''}{hours}h {minutes}m {seconds}s
          </span>
        )}
      </div>
    );
  }

  // Tile variant (for square option box / icon cards)
  if (variant === 'tile') {
    return (
      <div
        className={`inline-flex items-center justify-between w-full px-2 py-1 rounded-xl text-[9px] font-black uppercase tracking-tight ${
          isLive
            ? 'bg-rose-600/90 text-white shadow-xs animate-pulse border border-rose-300/40'
            : 'bg-black/45 text-amber-200 border border-amber-300/30 backdrop-blur-xs'
        } ${className}`}
      >
        <span className="truncate flex items-center gap-1">
          {isLive ? (
            <Clock className="w-2.5 h-2.5 shrink-0 text-amber-300" />
          ) : (
            <Lock className="w-2.5 h-2.5 shrink-0 text-amber-300" />
          )}
          <span>{isLive ? 'Sun 1pm-9pm' : 'Locked • Sun 1pm'}</span>
        </span>
        <span className="font-mono text-white font-bold shrink-0 ml-1">
          {isLive ? (
            `${hours}h ${minutes}m ${seconds}s`
          ) : (
            `${days > 0 ? `${days}d ` : ''}${hours}h ${minutes}m ${seconds}s`
          )}
        </span>
      </div>
    );
  }

  // Compact variant (ideal for inside cards or modals)
  if (variant === 'compact') {
    return (
      <div
        className={`relative overflow-hidden rounded-2xl p-3 sm:p-3.5 border ${
          isLive
            ? 'bg-gradient-to-r from-rose-950 via-red-900 to-amber-950 border-rose-500/60 text-white shadow-md shadow-rose-900/20'
            : 'bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border-amber-400/40 text-white shadow-md shadow-slate-950/20'
        } ${className}`}
      >
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                  isLive
                    ? 'bg-rose-500 text-white shadow-xs animate-pulse'
                    : 'bg-amber-400 text-slate-950 shadow-xs'
                }`}
              >
                {isLive ? (
                  <>
                    <span className="w-2 h-2 rounded-full bg-white animate-ping" />
                    <span>LIVE NOW</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3 h-3" />
                    <span>Locked Until Sun 1:00 PM</span>
                  </>
                )}
              </span>
              <span className="text-xs font-black text-amber-300 inline-flex items-center gap-1">
                <span className="animate-newyear-spark inline-block">🎆</span>
                <span>New Year Offer • Mega Scratch &amp; Win (புத்தாண்டு ஆஃபர்)</span>
              </span>
            </div>
            <p className="text-[11px] text-slate-300 font-medium">
              புத்தாண்டு மெகா ஆஃபர் நேரலை! உங்கள் பில்களை ஸ்கிராட்ச் செய்து உத்தரவாதப் பரிசுகளை வெல்லுங்கள்!
            </p>
          </div>

          {/* Real-time Ticking Digits */}
          <div className="flex items-center gap-1.5 shrink-0 self-start sm:self-center font-mono">
            {!isLive && days > 0 && (
              <div className="text-center px-2 py-1 rounded-lg bg-black/40 border border-white/10">
                <span className="text-sm font-black text-amber-300 block leading-none">
                  {days.toString().padStart(2, '0')}
                </span>
                <span className="text-[8px] uppercase tracking-wider text-slate-400 block mt-0.5">
                  Days
                </span>
              </div>
            )}
            <div className="text-center px-2 py-1 rounded-lg bg-black/40 border border-white/10">
              <span className="text-sm font-black text-amber-300 block leading-none">
                {hours.toString().padStart(2, '0')}
              </span>
              <span className="text-[8px] uppercase tracking-wider text-slate-400 block mt-0.5">
                Hrs
              </span>
            </div>
            <span className="text-amber-400 font-bold">:</span>
            <div className="text-center px-2 py-1 rounded-lg bg-black/40 border border-white/10">
              <span className="text-sm font-black text-amber-300 block leading-none">
                {minutes.toString().padStart(2, '0')}
              </span>
              <span className="text-[8px] uppercase tracking-wider text-slate-400 block mt-0.5">
                Mins
              </span>
            </div>
            <span className="text-amber-400 font-bold">:</span>
            <div className="text-center px-2 py-1 rounded-lg bg-black/40 border border-rose-500/60">
              <span className="text-sm font-black text-rose-400 block leading-none">
                {seconds.toString().padStart(2, '0')}
              </span>
              <span className="text-[8px] uppercase tracking-wider text-rose-300 block mt-0.5">
                Secs
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Full Banner Variant
  return (
    <div
      className={`relative overflow-hidden rounded-3xl p-4 sm:p-6 border transition-all ${
        isLive
          ? 'bg-gradient-to-br from-rose-950 via-red-900 to-amber-950 border-rose-500/70 text-white shadow-xl shadow-rose-950/30'
          : 'bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 border-amber-400/50 text-white shadow-xl shadow-slate-950/30'
      } ${className}`}
    >
      <div className="relative z-10 space-y-4">
        {/* Top Header Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black text-2xl shadow-lg border shrink-0 ${
                isLive
                  ? 'bg-gradient-to-tr from-rose-500 to-amber-500 text-white border-amber-300/40 animate-pulse'
                  : 'bg-gradient-to-tr from-amber-500 to-slate-800 text-amber-200 border-amber-400/30'
              }`}
            >
              {isLive ? '🎟️' : '🔒'}
            </div>

            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider shadow-xs ${
                    isLive
                      ? 'bg-rose-500 text-white animate-pulse'
                      : 'bg-amber-400 text-slate-950'
                  }`}
                >
                  {isLive ? (
                    <>
                      <span className="w-2 h-2 rounded-full bg-white animate-ping" />
                      <span>🔴 LIVE NOW</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-3 h-3" />
                      <span>LOCKED • SUNDAY 1:00 PM TO 9:00 PM</span>
                    </>
                  )}
                </span>

                <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1">
                  <span className="animate-newyear-spark inline-block">🎆</span>
                  <span>New Year Offer • புத்தாண்டு ஆஃபர்</span>
                </span>
                <span className="px-2 py-0.5 rounded-full bg-white/15 border border-white/20 text-amber-200 text-[10px] font-bold">
                  SS Super Market Exclusive
                </span>
              </div>

              <h3 className="text-base sm:text-lg font-black text-white tracking-tight mt-0.5">
                🎆 New Year Special Mega Scratch &amp; Win (புத்தாண்டு மெகா ஆஃபர்)
              </h3>
              <p className="text-xs text-amber-100 font-medium">
                புத்தாண்டு கொண்டாட்ட மெகா ஆஃபர் இப்போது நேரலையில் உள்ளது! உங்கள் பில்களை உடனே ஸ்கிராட்ச் செய்து தங்க நாணயம் &amp; பரிசுகளை வெல்லுங்கள்!
              </p>
            </div>
          </div>

          <div className="text-left sm:text-right shrink-0">
            <span className="text-[10px] uppercase font-bold text-slate-300 block tracking-wider">
              {isLive ? 'Event Closes At' : 'Opens Next At'}
            </span>
            <span className="text-xs sm:text-sm font-black text-amber-300 font-mono">
              {isLive ? 'Tonight 9:00 PM' : timerState.formattedTarget}
            </span>
          </div>
        </div>

        {/* Real-time Countdown Timer Display Box */}
        <div className="p-3.5 sm:p-4 rounded-2xl bg-black/40 border border-white/10 backdrop-blur-xs flex flex-col sm:flex-row items-center justify-between gap-3.5">
          <div className="space-y-0.5 text-center sm:text-left">
            <div className="flex items-center justify-center sm:justify-start gap-1.5 text-xs font-black text-amber-300">
              <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                {isLive
                  ? 'MEGA SCRATCH & WIN CLOSING COUNTDOWN'
                  : 'REAL-TIME COUNTDOWN TO SUNDAY 1:00 PM'}
              </span>
            </div>
            <p className="text-[11px] text-slate-300">
              {isLive
                ? 'நேரலை கடிகாரம் நொடிக்கு நொடி ஓடிக்கொண்டிருக்கிறது (Active Real-Time Clock)'
                : 'பூட்டப்பட்டுள்ளது • திறக்க இன்னும் மீதமுள்ள நேரம் (Locked until Sunday 1:00 PM)'}
            </p>
          </div>

          {/* Clock Digits Grid */}
          <div className="flex items-center gap-2 font-mono">
            {!isLive && (
              <div className="text-center px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl bg-slate-900/90 border border-amber-400/40 shadow-inner min-w-[52px]">
                <span className="text-base sm:text-xl font-black text-amber-300 block leading-none">
                  {days.toString().padStart(2, '0')}
                </span>
                <span className="text-[9px] uppercase tracking-wider text-slate-400 font-bold block mt-1">
                  Days
                </span>
              </div>
            )}

            {!isLive && <span className="text-amber-400 font-bold text-lg">:</span>}

            <div className="text-center px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl bg-slate-900/90 border border-amber-400/40 shadow-inner min-w-[52px]">
              <span className="text-base sm:text-xl font-black text-amber-300 block leading-none">
                {hours.toString().padStart(2, '0')}
              </span>
              <span className="text-[9px] uppercase tracking-wider text-slate-400 font-bold block mt-1">
                Hours
              </span>
            </div>

            <span className="text-amber-400 font-bold text-lg">:</span>

            <div className="text-center px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl bg-slate-900/90 border border-amber-400/40 shadow-inner min-w-[52px]">
              <span className="text-base sm:text-xl font-black text-amber-300 block leading-none">
                {minutes.toString().padStart(2, '0')}
              </span>
              <span className="text-[9px] uppercase tracking-wider text-slate-400 font-bold block mt-1">
                Mins
              </span>
            </div>

            <span className="text-amber-400 font-bold text-lg">:</span>

            <div className="text-center px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl bg-slate-900/90 border border-rose-500/70 shadow-inner min-w-[52px] relative overflow-hidden">
              <span className="text-base sm:text-xl font-black text-rose-400 block leading-none">
                {seconds.toString().padStart(2, '0')}
              </span>
              <span className="text-[9px] uppercase tracking-wider text-rose-300 font-bold block mt-1">
                Secs
              </span>
            </div>
          </div>
        </div>

        {/* Footnote perks */}
        <div className="flex flex-wrap items-center justify-between text-[11px] text-slate-300 gap-2 pt-0.5">
          <span className="flex items-center gap-1.5 text-amber-200">
            <span>{isLive ? '✨' : '🔒'}</span>
            <span>Sunday 1pm - 9pm Special: Guaranteed Gold Coins, Double Cashback &amp; Hot Gifts!</span>
          </span>
          <span className="text-slate-400 font-semibold">
            {isLive ? 'Active Now!' : 'Locked until Sunday 1:00 PM'}
          </span>
        </div>
      </div>
    </div>
  );
};
