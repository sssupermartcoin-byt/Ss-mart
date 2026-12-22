import React, { useState, useEffect, useCallback } from 'react';
import { PushNotification, CustomerAccount } from '../types';
import { SSLogo } from './SSLogo';
import { soundEffects } from '../utils/audioEffects';
import { X, Sparkles, ExternalLink, ArrowRight, Bell } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface InAppPushBannerProps {
  currentCustomer?: CustomerAccount | null;
  onNavigateAction?: (actionType: string, actionUrl?: string) => void;
}

export const InAppPushBanner: React.FC<InAppPushBannerProps> = ({
  currentCustomer,
  onNavigateAction
}) => {
  const [activeNotification, setActiveNotification] = useState<PushNotification | null>(null);

  const displayNotification = useCallback((notif: PushNotification) => {
    // Check target audience
    if (notif.targetPhone && notif.targetPhone !== 'all') {
      const cleanTarget = notif.targetPhone.replace(/[^0-9]/g, '');
      const cleanCustomer = currentCustomer?.whatsappNumber?.replace(/[^0-9]/g, '');
      if (cleanCustomer !== cleanTarget) {
        return; // Not meant for this customer
      }
    }

    setActiveNotification(notif);
    soundEffects.playNotificationChime();

    // Vibrate if supported
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate([100, 60, 120]);
      } catch {
        // ignore
      }
    }
  }, [currentCustomer]);

  useEffect(() => {
    // 1. Listen for in-app custom window event
    const handleCustomEvent = (event: Event) => {
      const customEvent = event as CustomEvent<PushNotification>;
      if (customEvent.detail) {
        displayNotification(customEvent.detail);
      }
    };
    window.addEventListener('ss_push_notification', handleCustomEvent);

    // 2. Listen via BroadcastChannel for multi-tab synchronization
    let channel: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        channel = new BroadcastChannel('ss_super_market_channel');
        channel.onmessage = (event) => {
          if (event.data && event.data.type === 'PUSH_NOTIFICATION') {
            displayNotification(event.data.notification);
          }
        };
      }
    } catch {
      // ignore
    }

    // 3. Listen for cross-tab storage changes
    const handleStorage = (event: StorageEvent) => {
      if (event.key === 'ss_super_market_push_notifications_v1' && event.newValue) {
        try {
          const list: PushNotification[] = JSON.parse(event.newValue);
          if (list && list.length > 0) {
            const latest = list[0];
            const ageSeconds = (Date.now() - new Date(latest.createdAt).getTime()) / 1000;
            if (ageSeconds < 5) {
              displayNotification(latest);
            }
          }
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener('storage', handleStorage);

    return () => {
      window.removeEventListener('ss_push_notification', handleCustomEvent);
      window.removeEventListener('storage', handleStorage);
      if (channel) {
        channel.close();
      }
    };
  }, [displayNotification]);

  // Auto-dismiss after 8 seconds
  useEffect(() => {
    if (!activeNotification) return;
    const timer = setTimeout(() => {
      setActiveNotification(null);
    }, 8000);
    return () => clearTimeout(timer);
  }, [activeNotification]);

  if (!activeNotification) return null;

  const handleActionClick = () => {
    if (activeNotification.actionType === 'external_url' && activeNotification.actionUrl) {
      window.open(activeNotification.actionUrl, '_blank');
    } else if (onNavigateAction && activeNotification.actionType) {
      onNavigateAction(activeNotification.actionType, activeNotification.actionUrl);
    }
    setActiveNotification(null);
  };

  return (
    <div className="fixed top-4 left-0 right-0 z-[99998] flex justify-center px-4 pointer-events-none">
      <AnimatePresence>
        <motion.div
          initial={{ opacity: 0, y: -25, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -20, scale: 0.95 }}
          transition={{ duration: 0.28, ease: 'easeOut' }}
          className="pointer-events-auto w-full max-w-lg bg-slate-900/95 backdrop-blur-md text-white rounded-2xl p-3.5 sm:p-4 shadow-2xl border border-pink-500/40 ring-1 ring-white/10 relative overflow-hidden"
          role="alert"
          aria-live="assertive"
        >
          {/* Animated top progress bar */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-white/10">
            <motion.div
              initial={{ width: '100%' }}
              animate={{ width: '0%' }}
              transition={{ duration: 8, ease: 'linear' }}
              className="h-full bg-gradient-to-r from-[#E6007E] to-pink-400"
            />
          </div>

          <div className="flex items-start gap-3 pt-1">
            {/* Logo Icon */}
            <div className="w-10 h-10 rounded-xl bg-white p-1 shrink-0 flex items-center justify-center shadow-md">
              <SSLogo size="xs" showText={false} />
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0 pr-6">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="px-2 py-0.5 rounded-md bg-[#E6007E] text-white text-[10px] font-black uppercase tracking-wider flex items-center gap-1">
                  <Bell className="w-3 h-3" />
                  <span>Instant Alert</span>
                </span>
                <span className="text-[11px] text-pink-300 font-semibold truncate">
                  SS Super Market
                </span>
              </div>

              <h4 className="text-xs sm:text-sm font-black text-white mt-1 leading-snug">
                {activeNotification.title}
              </h4>

              <p className="text-[11px] sm:text-xs text-slate-300 mt-0.5 leading-relaxed line-clamp-2">
                {activeNotification.message}
              </p>

              {/* Action Button if applicable */}
              {activeNotification.actionType && activeNotification.actionType !== 'none' && (
                <div className="mt-2.5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleActionClick}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#E6007E] to-pink-600 hover:from-pink-600 hover:to-pink-700 text-white text-xs font-black shadow-md shadow-pink-900/40 transition-all cursor-pointer"
                  >
                    <span>
                      {activeNotification.actionType === 'scratch_and_win' && '🎟️ Scratch Now (ஸ்கிராட்ச்)'}
                      {activeNotification.actionType === 'bill_to_points' && '🪙 Bill to Claim SS Coin'}
                      {activeNotification.actionType === 'sssmart_shopping' && '🛒 Shop sssmart.in'}
                      {activeNotification.actionType === 'external_url' && 'Open Link ↗'}
                    </span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>

            {/* Close Button */}
            <button
              type="button"
              onClick={() => setActiveNotification(null)}
              className="absolute top-3 right-3 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              title="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
};
