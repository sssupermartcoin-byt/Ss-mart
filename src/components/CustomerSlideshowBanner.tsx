import React, { useState, useEffect, useRef } from 'react';
import { AdminSlideBanner, SlideshowConfig, CustomerView, BannerActionType } from '../types';
import { getSlideshowConfig } from '../utils/prizeEngine';
import { ChevronLeft, ChevronRight, ExternalLink, Sparkles, Gift, Trophy, KeyRound } from 'lucide-react';

interface CustomerSlideshowBannerProps {
  onNavigate?: (view: CustomerView | BannerActionType) => void;
  onOpenShopping?: () => void;
  className?: string;
}

export const CustomerSlideshowBanner: React.FC<CustomerSlideshowBannerProps> = ({
  onNavigate,
  onOpenShopping,
  className = ''
}) => {
  const [config, setConfig] = useState<SlideshowConfig>(() => getSlideshowConfig());
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [brokenSlides, setBrokenSlides] = useState<Record<string, boolean>>({});
  const timerRef = useRef<NodeJS.Timeout | null>(null);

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

  const activeSlides = config.slides.filter((s) => s.active);

  // Auto play
  useEffect(() => {
    if (!config.enabled || activeSlides.length <= 1 || isPaused) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    const intervalMs = Math.max(2, config.autoPlayInterval || 4) * 1000;
    timerRef.current = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % activeSlides.length);
    }, intervalMs);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [config.enabled, config.autoPlayInterval, activeSlides.length, isPaused]);

  // If slideshow is toggled off in Admin settings or no active slides, hide
  if (!config.enabled || activeSlides.length === 0) {
    return null;
  }

  // Ensure currentIndex is in bounds
  const currentSlide = activeSlides[currentIndex % activeSlides.length];

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % activeSlides.length);
  };

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + activeSlides.length) % activeSlides.length);
  };

  const handleSlideClick = (slide: AdminSlideBanner) => {
    if (slide.actionType === 'scratch_and_win') {
      onNavigate?.('scratch_and_win');
    } else if (slide.actionType === 'crorepati_game') {
      onNavigate?.('crorepati_game');
    } else if (slide.actionType === 'point_to_win') {
      onNavigate?.('point_to_win');
    } else if (slide.actionType === 'bill_to_points') {
      onNavigate?.('bill_to_points');
    } else if (slide.actionType === 'account_hub') {
      onNavigate?.('account_hub');
    } else if (slide.actionType === 'shopping') {
      if (onOpenShopping) {
        onOpenShopping();
      } else {
        onNavigate?.('shopping');
      }
    } else if (slide.actionType === 'whatsapp') {
      const phone = slide.actionUrl?.replace(/[^0-9]/g, '') || '917299399199';
      window.open(`https://wa.me/${phone}?text=${encodeURIComponent('Hello SS Super Market! I saw the offer on your app.')}`, '_blank');
    } else if (slide.actionType === 'external_url' && slide.actionUrl) {
      window.open(slide.actionUrl, '_blank');
    }
  };

  return (
    <div
      className={`relative w-full overflow-hidden rounded-3xl bg-slate-900 shadow-lg group select-none ${className}`}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={() => setIsPaused(true)}
      onTouchEnd={() => setIsPaused(false)}
    >
      {/* Slide Item Container */}
      <div
        onClick={() => handleSlideClick(currentSlide)}
        className="relative h-48 sm:h-60 md:h-72 w-full cursor-pointer overflow-hidden transition-all duration-500"
      >
        {/* Background Image with Fallback + Scrim */}
        {!brokenSlides[currentSlide.id] ? (
          <img
            src={currentSlide.imageUrl}
            alt={currentSlide.title || 'SS Super Market Promo'}
            onError={() => setBrokenSlides((prev) => ({ ...prev, [currentSlide.id]: true }))}
            className="absolute inset-0 h-full w-full object-cover object-center transform transition-transform duration-700 ease-out group-hover:scale-105"
            referrerPolicy="no-referrer"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-950 flex items-center justify-center">
            <Sparkles className="w-12 h-12 text-amber-400/40" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />

        {/* Content Over Slide */}
        <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7 flex flex-col justify-end text-white">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-purple-600/90 backdrop-blur-md text-[11px] font-bold text-white w-fit mb-2 shadow-xs border border-purple-400/30">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>{currentSlide.badgeText || 'SS Super Market Special'}</span>
          </div>

          {currentSlide.title && (
            <h3 className="text-base sm:text-xl md:text-2xl font-black text-white drop-shadow-md tracking-tight line-clamp-2">
              {currentSlide.title}
            </h3>
          )}

          {currentSlide.subtitle && (
            <p className="text-xs sm:text-sm text-slate-200 mt-1 line-clamp-2 font-medium drop-shadow-xs">
              {currentSlide.subtitle}
            </p>
          )}

          {/* Action Callout Button */}
          {currentSlide.actionType !== 'none' && (
            <div className="mt-3 flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs shadow-md transition-transform active:scale-95 whitespace-nowrap">
                {currentSlide.actionType === 'crorepati_game' && (
                  <>
                    <Trophy className="w-3.5 h-3.5" />
                    <span>Play Crorepati (80 SS Coins)</span>
                  </>
                )}
                {currentSlide.actionType === 'scratch_and_win' && (
                  <>
                    <Gift className="w-3.5 h-3.5" />
                    <span>Scratch Now</span>
                  </>
                )}
                {currentSlide.actionType === 'point_to_win' && (
                  <>
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>Open SS Coin Gifts</span>
                  </>
                )}
                {currentSlide.actionType === 'bill_to_points' && <span>Bill to Claim SS Coin</span>}
                {currentSlide.actionType === 'external_url' && (
                  <>
                    <span>Shop Online (sssmart.in)</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </>
                )}
                {currentSlide.actionType === 'whatsapp' && <span>Chat on WhatsApp</span>}
                {currentSlide.actionType === 'account_hub' && <span>View Wallet</span>}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Navigation Arrows (if >1 slide) */}
      {activeSlides.length > 1 && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handlePrev();
            }}
            className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/40 hover:bg-black/70 text-white backdrop-blur-md flex items-center justify-center transition-all opacity-0 group-hover:opacity-100 cursor-pointer shadow-md"
            title="Previous Slide"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleNext();
            }}
            className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/40 hover:bg-black/70 text-white backdrop-blur-md flex items-center justify-center transition-all opacity-0 group-hover:opacity-100 cursor-pointer shadow-md"
            title="Next Slide"
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          {/* Dots Indicator */}
          <div className="absolute bottom-3 right-4 flex items-center gap-1.5 z-10 bg-black/30 backdrop-blur-md px-2.5 py-1 rounded-full">
            {activeSlides.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setCurrentIndex(idx);
                }}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  idx === currentIndex % activeSlides.length
                    ? 'w-5 bg-amber-400'
                    : 'w-1.5 bg-white/60 hover:bg-white'
                }`}
                title={`Slide ${idx + 1}`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
};
