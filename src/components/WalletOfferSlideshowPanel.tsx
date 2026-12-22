import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AdminSlideBanner, SlideshowConfig } from '../types';
import { getSlideshowConfig, DEFAULT_SLIDES } from '../utils/prizeEngine';
import {
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Gift,
  Coins,
  ShoppingBag,
  ExternalLink,
  Tag,
  Clock,
  ArrowRight,
  Sliders,
  Trophy
} from 'lucide-react';

interface WalletOfferSlideshowPanelProps {
  onStartScratchAndWin?: () => void;
  onOpenOnlineShopping?: () => void;
  onOpenBillToPoints?: () => void;
  onOpenCrorepati?: () => void;
  onOpenPointToWin?: () => void;
  onOpenAdmin?: () => void;
}

export const WalletOfferSlideshowPanel: React.FC<WalletOfferSlideshowPanelProps> = ({
  onStartScratchAndWin,
  onOpenOnlineShopping,
  onOpenBillToPoints,
  onOpenCrorepati,
  onOpenPointToWin,
  onOpenAdmin
}) => {
  const [config, setConfig] = useState<SlideshowConfig>(() => getSlideshowConfig());
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Sync with storage when admin updates offers
  useEffect(() => {
    const handleStorage = () => {
      setConfig(getSlideshowConfig());
    };
    window.addEventListener('storage', handleStorage);
    window.addEventListener('ss_slideshow_updated', handleStorage);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('ss_slideshow_updated', handleStorage);
    };
  }, []);

  // Filter active slides, fallback to DEFAULT_SLIDES if empty
  const activeSlides: AdminSlideBanner[] =
    config.slides && config.slides.filter((s) => s.active).length > 0
      ? config.slides.filter((s) => s.active)
      : DEFAULT_SLIDES;

  // Auto play rotation
  useEffect(() => {
    if (activeSlides.length <= 1 || isPaused) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    const intervalMs = Math.max(3, config.autoPlayInterval || 4) * 1000;
    timerRef.current = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % activeSlides.length);
    }, intervalMs);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [config.autoPlayInterval, activeSlides.length, isPaused]);

  const totalSlides = activeSlides.length;
  const currentSlide = activeSlides[currentIndex % totalSlides] || activeSlides[0];

  const handleNext = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setCurrentIndex((prev) => (prev + 1) % totalSlides);
  };

  const handlePrev = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setCurrentIndex((prev) => (prev - 1 + totalSlides) % totalSlides);
  };

  const handleAction = (slide: AdminSlideBanner) => {
    if (slide.actionType === 'crorepati_game') {
      (onOpenCrorepati || onStartScratchAndWin)?.();
    } else if (slide.actionType === 'point_to_win') {
      (onOpenPointToWin || onOpenBillToPoints || onStartScratchAndWin)?.();
    } else if (slide.actionType === 'scratch_and_win') {
      onStartScratchAndWin?.();
    } else if (slide.actionType === 'bill_to_points') {
      onOpenBillToPoints?.();
    } else if (slide.actionType === 'shopping') {
      onOpenOnlineShopping?.();
    } else if (slide.actionType === 'whatsapp') {
      const phone = slide.actionUrl?.replace(/[^0-9]/g, '') || '917299399199';
      window.open(
        `https://wa.me/${phone}?text=${encodeURIComponent(
          'வணக்கம் SS Super Market! ஆஃபர் பேனலில் பார்த்த ஆஃபர் பற்றி அறிய விரும்புகிறேன்.'
        )}`,
        '_blank'
      );
    } else if (slide.actionType === 'external_url' && slide.actionUrl) {
      window.open(slide.actionUrl, '_blank');
    } else {
      onStartScratchAndWin?.();
    }
  };

  return (
    <div className="w-full max-w-md mx-auto mb-4 select-none">
      {/* HEADER BAR FOR 3 SLIDESHOW OPTIONS */}
      <div className="flex items-center justify-between gap-2 mb-2 px-1">
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
          <span className="text-[11px] font-black uppercase tracking-wider text-slate-800 flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>Special Offer Panel</span>
            <span className="text-[9px] bg-amber-400 text-slate-950 px-1.5 py-0.2 rounded-md font-bold">
              3 ஆஃபர்கள்
            </span>
          </span>
        </div>

        {/* Slide Counter & Admin Edit Shortcut */}
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-mono font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200">
            {((currentIndex % totalSlides) + 1)} / {totalSlides}
          </span>
          {onOpenAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="w-6 h-6 inline-flex items-center justify-center text-fuchsia-700 hover:text-fuchsia-900 bg-fuchsia-50 hover:bg-fuchsia-100 rounded-lg border border-fuchsia-200 transition-colors cursor-pointer"
              title="Admin Login Portal"
              aria-label="Admin Login Portal"
            >
              <Sliders className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* 3 OPTIONS TAB BAR SELECTOR */}
      <div className="grid grid-cols-3 gap-1.5 mb-2.5">
        {activeSlides.slice(0, 3).map((slide, idx) => {
          const isSelected = idx === currentIndex % totalSlides;
          return (
            <button
              key={slide.id || idx}
              type="button"
              onClick={() => setCurrentIndex(idx)}
              className={`py-1.5 px-2 rounded-xl text-[10px] sm:text-[11px] font-black transition-all cursor-pointer flex items-center justify-center gap-1 border truncate ${
                isSelected
                  ? 'bg-gradient-to-r from-amber-500 to-rose-500 text-white border-amber-400 shadow-md shadow-rose-500/20 scale-[1.02]'
                  : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
              }`}
            >
              <span>Option {idx + 1}</span>
            </button>
          );
        })}
      </div>

      {/* MAIN SLIDESHOW CARD CONTAINER */}
      <div
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onTouchStart={() => setIsPaused(true)}
        onTouchEnd={() => setIsPaused(false)}
        onClick={() => handleAction(currentSlide)}
        className="relative w-full h-48 sm:h-52 rounded-2xl sm:rounded-3xl overflow-hidden shadow-xl border-2 border-amber-400/60 bg-slate-950 cursor-pointer group transition-transform duration-300 active:scale-[0.99]"
      >
        {/* Background Image with Ken Burns Zoom Effect */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentSlide.id || currentIndex}
            initial={{ opacity: 0, scale: 1.05 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45 }}
            className="absolute inset-0"
          >
            <img
              src={currentSlide.imageUrl}
              alt={currentSlide.title || 'SS Super Market Offer'}
              className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out"
              referrerPolicy="no-referrer"
            />
            {/* Multi-stop atmospheric gradient */}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-black/30" />
            <div className="absolute inset-0 bg-gradient-to-r from-slate-950/70 via-transparent to-slate-950/40" />
          </motion.div>
        </AnimatePresence>

        {/* Content Overlay */}
        <div className="relative z-10 h-full p-4 sm:p-5 flex flex-col justify-between text-white">
          {/* Top Row: Offer Badges */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-600/90 text-white text-[10px] font-black uppercase tracking-wider shadow-sm border border-rose-400/40 backdrop-blur-xs">
                <Tag className="w-2.5 h-2.5" />
                <span>{currentSlide.badgeText || `Offer Option ${(currentIndex % totalSlides) + 1}`}</span>
              </span>

              {currentSlide.discountText && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black tracking-tight shadow-xs">
                  {currentSlide.discountText}
                </span>
              )}
            </div>

            {/* Quick Live Icon */}
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/40 text-amber-300 text-[9px] font-mono border border-white/10 backdrop-blur-md">
              <Clock className="w-2.5 h-2.5" />
              <span>Today Special</span>
            </span>
          </div>

          {/* Bottom Row: Title, Subtitle & Action Button */}
          <div className="space-y-1.5">
            <h3 className="text-sm sm:text-base font-black text-white drop-shadow-md tracking-tight leading-snug line-clamp-2">
              {currentSlide.title || 'SS Super Market Mega Offer'}
            </h3>

            {currentSlide.subtitle && (
              <p className="text-[11px] text-slate-200 line-clamp-2 font-medium drop-shadow-xs leading-normal">
                {currentSlide.subtitle}
              </p>
            )}

            {/* Action CTA Button */}
            <div className="pt-1 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 via-amber-300 to-yellow-400 text-slate-950 text-xs font-black shadow-md shadow-amber-400/30 group-hover:from-amber-300 group-hover:to-yellow-300 transition-all active:scale-95">
                {currentSlide.actionType === 'crorepati_game' && (
                  <>
                    <Trophy className="w-3.5 h-3.5 text-amber-800" />
                    <span>விளையாடு (80 SS Coins)</span>
                  </>
                )}
                {currentSlide.actionType === 'point_to_win' && (
                  <>
                    <Coins className="w-3.5 h-3.5 text-amber-800" />
                    <span>பரிசுகளைப் பார் (Claim Gifts)</span>
                  </>
                )}
                {currentSlide.actionType === 'scratch_and_win' && (
                  <>
                    <Gift className="w-3.5 h-3.5 text-rose-700" />
                    <span>ஸ்கிராட்ச் செய்க (Scratch Now)</span>
                  </>
                )}
                {currentSlide.actionType === 'bill_to_points' && (
                  <>
                    <Coins className="w-3.5 h-3.5 text-amber-800" />
                    <span>SS Coin பெறுக (Claim SS Coin)</span>
                  </>
                )}
                {currentSlide.actionType === 'shopping' && (
                  <>
                    <ShoppingBag className="w-3.5 h-3.5 text-emerald-800" />
                    <span>ஆன்லைனில் வாங்க (Shop Now)</span>
                  </>
                )}
                {currentSlide.actionType === 'whatsapp' && (
                  <>
                    <span>வாட்ஸ்அப் ஆஃபர் (WhatsApp)</span>
                  </>
                )}
                {currentSlide.actionType === 'external_url' && (
                  <>
                    <span>Shop Online (sssmart.in)</span>
                    <ExternalLink className="w-3 h-3" />
                  </>
                )}
                <ArrowRight className="w-3 h-3 text-slate-900 group-hover:translate-x-0.5 transition-transform" />
              </span>

              {/* Slide Dots Indicator */}
              <div className="flex items-center gap-1 bg-black/40 backdrop-blur-md px-2 py-1 rounded-full border border-white/10">
                {activeSlides.slice(0, 3).map((_, idx) => (
                  <span
                    key={idx}
                    className={`h-1.5 rounded-full transition-all ${
                      idx === currentIndex % totalSlides
                        ? 'w-4 bg-amber-400'
                        : 'w-1.5 bg-white/50'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Next / Prev Navigation Controls */}
        <button
          type="button"
          onClick={handlePrev}
          className="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/50 hover:bg-black/80 text-white flex items-center justify-center transition-all opacity-0 group-hover:opacity-100 z-20 cursor-pointer border border-white/20"
          title="Previous Offer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={handleNext}
          className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/50 hover:bg-black/80 text-white flex items-center justify-center transition-all opacity-0 group-hover:opacity-100 z-20 cursor-pointer border border-white/20"
          title="Next Offer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
