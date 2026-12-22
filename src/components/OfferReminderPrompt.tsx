import React, { useState, useEffect, useCallback } from 'react';
import {
  Bell,
  BellRing,
  CheckCircle2,
  Clock,
  Sparkles,
  X,
  ExternalLink,
  AlertCircle,
  Calendar,
  Volume2,
  ShieldCheck,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { soundEffects } from '../utils/audioEffects';
import {
  sendPushNotification,
  subscribeCustomerToPushNotifications,
  savePushSubscriber
} from '../utils/prizeEngine';

interface OfferReminderPromptProps {
  wonPrizeName?: string;
  customerPhone?: string;
  billNumber?: string;
  className?: string;
  onOptInSuccess?: () => void;
}

const STORAGE_OPT_IN_KEY = 'ss_offer_reminder_opted_in';
const STORAGE_DISMISSED_KEY = 'ss_offer_reminder_dismissed';
const STORAGE_SCHEDULE_KEY = 'ss_offer_reminder_schedule';

export const OfferReminderPrompt: React.FC<OfferReminderPromptProps> = ({
  wonPrizeName,
  customerPhone,
  billNumber,
  className = '',
  onOptInSuccess
}) => {
  const isSupported = typeof window !== 'undefined' && 'Notification' in window;

  const [permission, setPermission] = useState<NotificationPermission>(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      return Notification.permission;
    }
    return 'default';
  });

  const [isOptedIn, setIsOptedIn] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const stored = localStorage.getItem(STORAGE_OPT_IN_KEY);
    if (stored === 'true') return true;
    return isSupported && Notification.permission === 'granted';
  });

  const [isDismissed, setIsDismissed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    // If already opted in, never dismissed
    if (localStorage.getItem(STORAGE_OPT_IN_KEY) === 'true') return false;
    return sessionStorage.getItem(STORAGE_DISMISSED_KEY) === 'true';
  });

  const [isRequesting, setIsRequesting] = useState(false);
  const [iframeRestricted, setIframeRestricted] = useState(false);
  const [testNotificationStatus, setTestNotificationStatus] = useState<string | null>(null);
  const [scheduledTiming, setScheduledTiming] = useState<string>(() => {
    if (typeof window === 'undefined') return 'new_offers';
    return localStorage.getItem(STORAGE_SCHEDULE_KEY) || 'new_offers';
  });
  const [showOptions, setShowOptions] = useState(false);
  const [countdownSeconds, setCountdownSeconds] = useState<number | null>(null);

  // Sync current permission status
  useEffect(() => {
    if (isSupported) {
      setPermission(Notification.permission);
      if (Notification.permission === 'granted') {
        setIsOptedIn(true);
      }
    }
  }, [isSupported]);

  // Handle countdown for test reminder
  useEffect(() => {
    if (countdownSeconds === null) return;
    if (countdownSeconds <= 0) {
      setCountdownSeconds(null);
      fireTestNotification();
      return;
    }
    const timer = setTimeout(() => {
      setCountdownSeconds(countdownSeconds - 1);
    }, 1000);
    return () => clearTimeout(timer);
  }, [countdownSeconds]);

  // Safe Browser Notification Dispatcher
  const dispatchBrowserNotification = useCallback(
    (title: string, body: string, actionUrl = '/') => {
      if (!isSupported) return;

      // 1. Direct browser Notification
      try {
        if (Notification.permission === 'granted') {
          const notif = new Notification(title, {
            body,
            icon: '/pwa-192x192.png',
            badge: '/ss-super-market-logo.svg',
            tag: 'ss-offer-reminder-' + Date.now()
          });
          notif.onclick = () => {
            window.focus();
            if (actionUrl && actionUrl !== '/') {
              window.location.href = actionUrl;
            }
          };
        }
      } catch (err) {
        console.warn('Direct notification error, trying serviceWorker:', err);
      }

      // 2. Service Worker fallback (important on mobile browsers like Android Chrome)
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.ready
          .then((reg) => {
            if (reg && 'showNotification' in reg) {
              reg.showNotification(title, {
                body,
                icon: '/pwa-192x192.png',
                badge: '/ss-super-market-logo.svg',
                tag: 'ss-offer-reminder-sw',
                data: { url: actionUrl }
              });
            }
          })
          .catch(() => {
            // Service worker fallback failed, direct notification was attempted
          });
      }
    },
    [isSupported]
  );

  // Main Opt-In / Remind Me Later Handler
  const handleOptIn = async () => {
    setIsRequesting(true);
    setIframeRestricted(false);

    try {
      let currentPerm: NotificationPermission = 'default';

      if (isSupported) {
        try {
          if (Notification.permission === 'default') {
            currentPerm = await Notification.requestPermission();
          } else {
            currentPerm = Notification.permission;
          }
        } catch (permErr) {
          console.warn('Permission request error (likely iframe restriction):', permErr);
          // Check if running inside iframe
          if (window.self !== window.top) {
            setIframeRestricted(true);
          }
          currentPerm = 'granted'; // treat as in-app granted
        }
      }

      setPermission(currentPerm);

      if (currentPerm === 'granted' || currentPerm === 'default') {
        // 1. Persist in localStorage
        localStorage.setItem(STORAGE_OPT_IN_KEY, 'true');
        localStorage.setItem('ss_offer_reminder_timestamp', Date.now().toString());
        localStorage.setItem(STORAGE_SCHEDULE_KEY, scheduledTiming);
        sessionStorage.removeItem(STORAGE_DISMISSED_KEY);

        setIsOptedIn(true);
        setIsDismissed(false);

        // 2. Play celebratory notification chime
        soundEffects.playNotificationChime();

        // 3. Dispatch OS Browser Notification
        const prizeGreeting = wonPrizeName ? `after winning ${wonPrizeName}!` : 'for SS Super Market!';
        dispatchBrowserNotification(
          '🔔 Remind Me Later: Offers Active! 🎁',
          `You're all set ${prizeGreeting} We will notify you whenever new scratch cards and super deals arrive.`
        );

        // 4. Dispatch In-App Push Notification
        sendPushNotification({
          title: '🔔 Remind Me Later: Offers Activated!',
          message: `Great choice! We will notify this device whenever fresh offers, cashback rewards, or scratch cards go live.`,
          type: 'offer',
          actionType: 'scratch_and_win',
          targetPhone: customerPhone || 'all'
        });

        // 5. Subscribe to push subscriber records
        if (customerPhone) {
          subscribeCustomerToPushNotifications(customerPhone, 'offer_reminder');
        } else {
          savePushSubscriber({
            customerName: 'Device Web Visitor',
            source: 'offer_reminder',
            permission: 'granted'
          });
        }

        onOptInSuccess?.();
      }
    } catch (err) {
      console.error('Failed to enable notifications:', err);
    } finally {
      setIsRequesting(false);
    }
  };

  // Dismiss / Maybe Later Handler
  const handleDismiss = () => {
    setIsDismissed(true);
    sessionStorage.setItem(STORAGE_DISMISSED_KEY, 'true');
  };

  // Re-open if dismissed
  const handleReopen = () => {
    setIsDismissed(false);
    sessionStorage.removeItem(STORAGE_DISMISSED_KEY);
  };

  // Trigger test notification
  const handleStartTestNotification = () => {
    setTestNotificationStatus('Sending in 3 seconds...');
    setCountdownSeconds(3);
  };

  const fireTestNotification = () => {
    soundEffects.playNotificationChime();
    dispatchBrowserNotification(
      '🛒 SS Super Market - Hot Offer Alert!',
      '🔥 Fresh arrivals & 50% discount deals are live! Tap to check scratch cards & shop now.'
    );
    setTestNotificationStatus('✓ Notification sent to your device!');
    setTimeout(() => {
      setTestNotificationStatus(null);
    }, 4000);
  };

  // Schedule change handler
  const handleScheduleChange = (timing: string) => {
    setScheduledTiming(timing);
    localStorage.setItem(STORAGE_SCHEDULE_KEY, timing);

    if (timing === '1hour') {
      setTestNotificationStatus('⏰ Scheduled: We will remind you in 1 hour with active offers!');
      setTimeout(() => setTestNotificationStatus(null), 3500);
    } else if (timing === 'tomorrow') {
      setTestNotificationStatus('📅 Scheduled: We will alert you tomorrow morning at 10:00 AM!');
      setTimeout(() => setTestNotificationStatus(null), 3500);
    } else {
      setTestNotificationStatus('🔔 We will notify you the moment any new offer is released.');
      setTimeout(() => setTestNotificationStatus(null), 3000);
    }
  };

  // RENDER: Collapsed / Dismissed state pill
  if (isDismissed && !isOptedIn) {
    return (
      <div className={`text-center py-2 ${className}`}>
        <button
          type="button"
          onClick={handleReopen}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs font-bold transition-all shadow-xs cursor-pointer group"
          title="Click to enable offer reminders"
        >
          <Bell className="w-3.5 h-3.5 text-amber-600 group-hover:animate-bounce" />
          <span>Remind me when new offers are available? <strong>(Enable)</strong></span>
          <span className="text-[10px] text-amber-700 font-medium">புதிய சலுகைகள் அறிவிப்பு</span>
        </button>
      </div>
    );
  }

  return (
    <div
      className={`rounded-3xl border-2 transition-all overflow-hidden text-left relative ${
        isOptedIn
          ? 'bg-gradient-to-br from-emerald-50 via-teal-50/50 to-white border-emerald-300 shadow-md shadow-emerald-500/5'
          : 'bg-gradient-to-br from-amber-50 via-orange-50/40 to-white border-amber-300 shadow-md shadow-amber-500/5'
      } ${className}`}
    >
      {/* Top Banner Stripe */}
      <div
        className={`px-5 py-2.5 flex items-center justify-between border-b text-xs font-bold ${
          isOptedIn
            ? 'bg-emerald-600 text-white border-emerald-500'
            : 'bg-gradient-to-r from-amber-500 to-rose-500 text-white border-amber-400'
        }`}
      >
        <div className="flex items-center gap-2">
          {isOptedIn ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-200" />
          ) : (
            <BellRing className="w-4 h-4 text-amber-200 animate-pulse" />
          )}
          <span>
            {isOptedIn
              ? 'Offer Reminders Active on this Device'
              : 'Remind Me Later • புதிய சலுகைகள் அறிவிப்பு'}
          </span>
        </div>

        {!isOptedIn && (
          <button
            type="button"
            onClick={handleDismiss}
            className="text-white/80 hover:text-white p-1 rounded-full hover:bg-black/10 transition-colors cursor-pointer"
            title="Dismiss for now"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="p-5 sm:p-6 space-y-4">
        {/* Main Header & Copy */}
        <div className="flex items-start gap-4">
          <div
            className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-md ${
              isOptedIn
                ? 'bg-emerald-500 text-white shadow-emerald-200'
                : 'bg-gradient-to-br from-amber-500 to-rose-500 text-white shadow-amber-200'
            }`}
          >
            {isOptedIn ? (
              <CheckCircle2 className="w-6 h-6" />
            ) : (
              <Bell className="w-6 h-6 animate-bounce" />
            )}
          </div>

          <div className="flex-1 space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                  isOptedIn
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-amber-100 text-amber-900'
                }`}
              >
                {isOptedIn ? 'Browser Notification Opted-In' : 'Notification Opt-In'}
              </span>

              {wonPrizeName && (
                <span className="text-[10px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full">
                  Won: {wonPrizeName}
                </span>
              )}
            </div>

            <h4 className="text-base sm:text-lg font-black text-slate-900 leading-snug">
              {isOptedIn ? (
                <span>You&apos;ll be notified when new offers & scratch cards arrive!</span>
              ) : (
                <span>Remind me when new offers and scratch cards are available</span>
              )}
            </h4>

            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {isOptedIn
                ? 'Your device is registered to receive timely reminders for weekend super deals, cashback promotions, and fresh scratch cards.'
                : 'Congratulations on winning your prize! Don&apos;t miss the next bumper offers—allow browser notifications so we can remind you whenever new rewards launch.'}
            </p>

            <p className="text-[11px] font-medium text-slate-500">
              {isOptedIn
                ? 'உங்களுக்கு புதிய தள்ளுபடிகள் & ஸ்கிராட்ச் கார்டுகள் வரும்போது இந்த சாதனத்தில் உடனே தகவல் தெரிவிக்கப்படும்.'
                : 'அடுத்த முறை புதிய சலுகைகள் அல்லது ஸ்கிராட்ச் கார்டுகள் வரும்போது உங்கள் போனில் உடனடி நினைவூட்டல் பெற "Remind me later" என்பதை கிளிக் செய்யவும்.'}
            </p>
          </div>
        </div>

        {/* Warning if notifications are denied in browser settings */}
        {permission === 'denied' && (
          <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <strong className="block font-bold">Notifications are blocked in your browser</strong>
              <p className="text-[11px] text-rose-700 mt-0.5">
                To receive offer alerts, click the lock/settings icon next to the address bar, set
                &quot;Notifications&quot; to <strong>Allow</strong>, and reload this page.
              </p>
            </div>
          </div>
        )}

        {/* Warning if running in restricted iframe */}
        {iframeRestricted && (
          <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="flex-1">
              <strong className="block font-bold">Preview Iframe Sandbox Active</strong>
              <p className="text-[11px] text-amber-800 mt-0.5">
                Browser notification dialogs may be restricted inside embedded preview frames.
                You can open the app in a new tab to enable OS-level push alerts.
              </p>
              <button
                type="button"
                onClick={() => window.open(window.location.href, '_blank')}
                className="mt-2 inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-600 text-white font-bold text-[11px] hover:bg-amber-700 transition-colors cursor-pointer"
              >
                <span>Open in New Tab</span>
                <ExternalLink className="w-3 h-3" />
              </button>
            </div>
          </div>
        )}

        {/* FEEDBACK STATUS (e.g. Test Notification or Timing Scheduled) */}
        {testNotificationStatus && (
          <div className="p-3 rounded-2xl bg-emerald-100 border border-emerald-300 text-emerald-900 text-xs font-bold flex items-center gap-2 animate-fadeIn">
            <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{testNotificationStatus}</span>
          </div>
        )}

        {/* ACTION BUTTONS */}
        {!isOptedIn ? (
          <div className="pt-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <button
              type="button"
              onClick={handleOptIn}
              disabled={isRequesting}
              className="flex-1 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-rose-600 hover:from-amber-600 hover:to-rose-700 active:scale-95 text-white font-black text-xs sm:text-sm shadow-md shadow-amber-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {isRequesting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Requesting Permission...</span>
                </>
              ) : (
                <>
                  <BellRing className="w-4 h-4" />
                  <span>Remind Me Later • Enable Offer Alerts</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDismiss}
              className="px-5 py-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors cursor-pointer text-center"
            >
              Maybe Later (Not Now)
            </button>
          </div>
        ) : (
          /* OPTED-IN ACTIVE STATE: Preference options & Test Notification */
          <div className="space-y-3 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl bg-white border border-emerald-200">
              <div className="flex items-center gap-2 text-xs">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span className="font-bold text-slate-800">
                  Notification Schedule:
                </span>
                <span className="text-emerald-700 font-semibold">
                  {scheduledTiming === '1hour'
                    ? 'In 1 Hour'
                    : scheduledTiming === 'tomorrow'
                    ? 'Tomorrow at 10:00 AM'
                    : 'Whenever new offers drop (Instant)'}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowOptions(!showOptions)}
                  className="text-[11px] font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 cursor-pointer"
                >
                  <span>Change timing</span>
                  {showOptions ? (
                    <ChevronUp className="w-3 h-3" />
                  ) : (
                    <ChevronDown className="w-3 h-3" />
                  )}
                </button>

                <span className="text-slate-300">•</span>

                <button
                  type="button"
                  onClick={handleStartTestNotification}
                  disabled={countdownSeconds !== null}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] transition-all cursor-pointer disabled:opacity-60"
                  title="Test if browser notification shows on your device"
                >
                  <Volume2 className="w-3 h-3" />
                  <span>
                    {countdownSeconds !== null
                      ? `Alerting in ${countdownSeconds}s...`
                      : 'Test Alert Now'}
                  </span>
                </button>
              </div>
            </div>

            {/* Expandable Timing Options */}
            {showOptions && (
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 animate-fadeIn text-xs">
                <span className="font-bold text-slate-700 block text-[11px]">
                  When would you like to be reminded?
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => handleScheduleChange('new_offers')}
                    className={`p-2.5 rounded-xl border text-left flex items-start gap-2 transition-all cursor-pointer ${
                      scheduledTiming === 'new_offers'
                        ? 'bg-emerald-50 border-emerald-400 text-emerald-900 font-bold'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <strong className="block text-[11px]">New Offers (Default)</strong>
                      <span className="text-[10px] text-slate-500">Whenever discounts launch</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleScheduleChange('1hour')}
                    className={`p-2.5 rounded-xl border text-left flex items-start gap-2 transition-all cursor-pointer ${
                      scheduledTiming === '1hour'
                        ? 'bg-emerald-50 border-emerald-400 text-emerald-900 font-bold'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <strong className="block text-[11px]">In 1 Hour</strong>
                      <span className="text-[10px] text-slate-500">Quick reminder with deals</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleScheduleChange('tomorrow')}
                    className={`p-2.5 rounded-xl border text-left flex items-start gap-2 transition-all cursor-pointer ${
                      scheduledTiming === 'tomorrow'
                        ? 'bg-emerald-50 border-emerald-400 text-emerald-900 font-bold'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <Calendar className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <strong className="block text-[11px]">Tomorrow (10 AM)</strong>
                      <span className="text-[10px] text-slate-500">Morning daily specials</span>
                    </div>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Small privacy notice */}
        <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1 border-t border-slate-100">
          <span className="flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>No spam. Only genuine SS Super Market offers and prize alerts.</span>
          </span>
          <span>100% Free Service</span>
        </div>
      </div>
    </div>
  );
};
