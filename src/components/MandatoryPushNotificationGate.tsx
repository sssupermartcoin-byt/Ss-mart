import React, { useState, useEffect } from 'react';
import { Bell, ShieldCheck, AlertTriangle, ArrowRight, Gift, ShoppingBag, Truck } from 'lucide-react';
import { SSLogo } from './SSLogo';
import { CustomerAccount } from '../types';
import {
  autoRegisterPushNotification,
  triggerPushTestNotification
} from '../utils/pushNotificationService';
import {
  hasPhoneAlreadyAllowedPush,
  isPhonePushApprovedLocally,
  markPhonePushApprovedLocally,
  normalizePhone10
} from '../utils/adminDirectoryAndPushSync';
import { soundEffects } from '../utils/audioEffects';

interface MandatoryPushNotificationGateProps {
  currentCustomer?: CustomerAccount | null;
  disabled?: boolean;
  onAllowed?: () => void;
}

export const MANDATORY_NOTIFICATION_KEY = 'ss_push_notifications_mandatory_allowed';

export const MandatoryPushNotificationGate: React.FC<MandatoryPushNotificationGateProps> = ({
  currentCustomer,
  disabled = false,
  onAllowed
}) => {
  const cleanPhone = normalizePhone10(currentCustomer?.whatsappNumber);
  const isLoggedInCustomer = Boolean(
    cleanPhone && currentCustomer?.whatsappNumber !== 'Guest'
  );

  const [isAllowed, setIsAllowed] = useState<boolean>(() =>
    cleanPhone ? isPhonePushApprovedLocally(cleanPhone) : false
  );
  // Prevent modal flash while checking Firestore for this phone number
  const [isChecking, setIsChecking] = useState<boolean>(true);
  const [isRequesting, setIsRequesting] = useState(false);
  const [isDenied, setIsDenied] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return false;
    return Notification.permission === 'denied';
  });

  // Strictly check ONE-TIME approval per phone number (local + cookie + Firestore + server)
  useEffect(() => {
    let cancelled = false;
    if (!isLoggedInCustomer || !cleanPhone) {
      setIsChecking(false);
      return;
    }

    const checkPhoneApproval = async () => {
      // 1. Instant local check
      if (isPhonePushApprovedLocally(cleanPhone)) {
        if (!cancelled) {
          setIsAllowed(true);
          setIsChecking(false);
          onAllowed?.();
        }
        return;
      }

      // 2. If browser permission is already granted on this device, silently link this phone once and never ask
      const isBrowserGranted =
        typeof Notification !== 'undefined' && Notification.permission === 'granted';
      if (isBrowserGranted) {
        markPhonePushApprovedLocally(cleanPhone);
        if (!cancelled) {
          setIsAllowed(true);
          setIsChecking(false);
          onAllowed?.();
        }
        autoRegisterPushNotification(cleanPhone, currentCustomer?.name).catch(() => {});
        return;
      }

      // 3. Cross-device check: has THIS phone number already allowed notifications once anywhere?
      setIsChecking(true);
      const alreadyAllowedElsewhere = await hasPhoneAlreadyAllowedPush(cleanPhone);
      if (cancelled) return;

      if (alreadyAllowedElsewhere) {
        markPhonePushApprovedLocally(cleanPhone);
        setIsAllowed(true);
        setIsChecking(false);
        onAllowed?.();
        return;
      }

      if (typeof Notification !== 'undefined' && Notification.permission === 'denied') {
        setIsDenied(true);
      }
      setIsAllowed(false);
      setIsChecking(false);
    };

    checkPhoneApproval();

    return () => {
      cancelled = true;
    };
  }, [isLoggedInCustomer, cleanPhone, currentCustomer?.name]);

  if (disabled || !isLoggedInCustomer || isChecking || isAllowed) {
    return null;
  }

  const handleAllowNotifications = async () => {
    setIsRequesting(true);
    try {
      const res = await autoRegisterPushNotification(
        cleanPhone,
        currentCustomer?.name
      );

      if (res.permission === 'denied') {
        setIsDenied(true);
        setIsRequesting(false);
        return;
      }

      try {
        soundEffects.playNotificationChime();
      } catch {
        // ignore audio errors
      }

      await triggerPushTestNotification(cleanPhone, true).catch(() => {});

      markPhonePushApprovedLocally(cleanPhone);
      localStorage.setItem(MANDATORY_NOTIFICATION_KEY, 'true');
      setIsAllowed(true);
      setIsDenied(false);
      onAllowed?.();
    } catch (err) {
      console.error('Failed to enable push notifications:', err);
      markPhonePushApprovedLocally(cleanPhone);
      localStorage.setItem(MANDATORY_NOTIFICATION_KEY, 'true');
      setIsAllowed(true);
      onAllowed?.();
    } finally {
      setIsRequesting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[105] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fadeIn overflow-y-auto">
      <div className="bg-white rounded-[2rem] border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden text-center my-auto relative">
        <div className="h-2.5 bg-gradient-to-r from-[#E6007E] via-amber-500 to-emerald-500" />

        <div className="p-6 sm:p-7 space-y-5">
          <div className="flex items-center justify-center gap-2 pb-2 border-b border-slate-100">
            <SSLogo size="xs" className="p-1 bg-slate-50 rounded-xl border border-slate-200" />
            <strong className="text-slate-900 font-black text-sm">SS Super Market</strong>
          </div>

          <div className="relative w-16 h-16 mx-auto flex items-center justify-center">
            <div className="absolute inset-0 rounded-2xl bg-pink-500/20 animate-ping" />
            <div className="relative w-14 h-14 rounded-2xl bg-gradient-to-tr from-[#E6007E] via-pink-600 to-amber-500 text-white flex items-center justify-center shadow-lg shadow-pink-500/30">
              <Bell className="w-7 h-7" />
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-pink-700 bg-pink-50 px-3 py-1 rounded-full border border-pink-200">
              <ShieldCheck className="w-3.5 h-3.5 text-pink-600" />
              <span>One-Time Setup</span>
            </span>

            <h3 className="text-xl font-black text-slate-900 leading-tight">
              Allow Notifications Once
            </h3>
            <p className="text-xs font-bold text-[#E6007E]">
              ஒருமுறை மட்டும் அறிவிப்புகளை அனுமதிக்கவும்
            </p>
            <p className="text-xs text-slate-500 leading-relaxed max-w-xs mx-auto">
              Tap Allow below to receive instant offers, scratch rewards, and coin updates for{' '}
              <strong className="text-slate-800">+91 {currentCustomer?.whatsappNumber}</strong>. You will only be asked once.
            </p>
          </div>

          <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-3.5 text-left space-y-2 text-xs">
            <div className="flex items-center gap-2.5">
              <Gift className="w-4 h-4 text-amber-600 shrink-0" />
              <span className="text-slate-700 font-semibold">Instant prize &amp; reward alerts</span>
            </div>
            <div className="flex items-center gap-2.5">
              <ShoppingBag className="w-4 h-4 text-[#E6007E] shrink-0" />
              <span className="text-slate-700 font-semibold">Exclusive store offers &amp; SS Coins deals</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Truck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="text-slate-700 font-semibold">Live order &amp; delivery updates</span>
            </div>
          </div>

          {isDenied && (
            <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-left text-[11px] text-amber-900 space-y-1">
              <div className="flex items-center gap-1.5 font-bold">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span>Notifications blocked in browser settings</span>
              </div>
              <p>
                Tap the lock/settings icon next to the URL, switch <strong>Notifications</strong> to{' '}
                <strong>Allow</strong>, then tap the button below.
              </p>
            </div>
          )}

          <div className="space-y-2">
            <button
              type="button"
              id="btn-allow-notifications-once"
              disabled={isRequesting}
              onClick={handleAllowNotifications}
              className="w-full min-h-[48px] py-3 px-5 rounded-2xl bg-gradient-to-r from-[#E6007E] to-rose-600 hover:from-[#cc0070] hover:to-rose-700 disabled:opacity-60 text-white font-black text-sm shadow-lg shadow-pink-500/25 flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              <span>{isRequesting ? 'Enabling...' : 'Allow Notifications'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            {isDenied && (
              <button
                type="button"
                onClick={() => {
                  markPhonePushApprovedLocally(cleanPhone);
                  localStorage.setItem(MANDATORY_NOTIFICATION_KEY, 'true');
                  setIsAllowed(true);
                  onAllowed?.();
                }}
                className="w-full py-2 text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                Continue Without Notifications
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
