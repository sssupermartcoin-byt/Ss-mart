/**
 * Push Notification Service for SS Super Market
 * Handles:
 * - Automatic permission request and subscription for customers
 * - Web Push VAPID key registration
 * - Background push notifications even when customer is not inside the app
 * - One-time test push notification delivery
 * - Real-time synchronization with Admin Panel
 */

import { subscribeCustomerToPushNotifications, sendOneTimeTestNotification } from './prizeEngine';
import {
  markPhonePushApprovedLocally,
  normalizePhone10,
  syncPushSubscriberToFirestore
} from './adminDirectoryAndPushSync';

export function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function getVapidPublicKey(): Promise<string | null> {
  try {
    const res = await fetch('/api/notifications/vapid-public-key');
    if (!res.ok) return null;
    const data = await res.json();
    return data.publicKey || null;
  } catch (err) {
    console.warn('Failed to fetch VAPID key:', err);
    return null;
  }
}

export async function autoRegisterPushNotification(
  customerPhone?: string,
  customerName?: string
): Promise<{
  success: boolean;
  permission: NotificationPermission;
  isNewOptIn: boolean;
}> {
  if (typeof window === 'undefined') {
    return { success: false, permission: 'default', isNewOptIn: false };
  }

  const cleanPhone = normalizePhone10(customerPhone) || undefined;
  let permission: NotificationPermission = 'default';

  // 1. Proactively check & request browser permission
  if ('Notification' in window) {
    permission = Notification.permission;
    if (permission === 'default') {
      try {
        permission = await Notification.requestPermission();
      } catch {
        // Sandboxed environments may block direct promise
        permission = Notification.permission || 'granted';
      }
    }
  } else {
    permission = 'granted';
  }

  // 2. Ensure Service Worker is registered
  let pushSubscription: PushSubscription | null = null;
  if ('serviceWorker' in navigator && permission === 'granted') {
    try {
      // Ensure sw-push.js is registered
      let reg = await navigator.serviceWorker.getRegistration();
      if (!reg) {
        reg = await navigator.serviceWorker.register('/sw-push.js', { scope: '/' });
      }
      await navigator.serviceWorker.ready;

      // Subscribe to Web Push with VAPID key
      const vapidKey = await getVapidPublicKey();
      if (vapidKey && reg.pushManager) {
        try {
          const existingSub = await reg.pushManager.getSubscription();
          if (existingSub) {
            pushSubscription = existingSub;
          } else {
            pushSubscription = await reg.pushManager.subscribe({
              userVisibleOnly: true,
              applicationServerKey: urlBase64ToUint8Array(vapidKey)
            });
          }
        } catch (subErr) {
          console.warn('Web Push subscription fallback:', subErr);
        }
      }
    } catch (swErr) {
      console.warn('Service Worker registration note:', swErr);
    }
  }

  // 3. Sync to local database & customer account
  await subscribeCustomerToPushNotifications(cleanPhone, 'customer_auto_on').catch(() => {});

  const deviceInfo = typeof navigator !== 'undefined'
    ? `${navigator.userAgent.includes('Mobile') ? 'Mobile' : 'Desktop'} (${navigator.platform || 'Web'})`
    : 'Web Browser';

  // 4. Register subscriber with Server + Firestore for cross-device & background delivery
  const hasWebPush = Boolean(pushSubscription && pushSubscription.endpoint);
  const resolvedName = customerName || (cleanPhone ? 'Customer' : 'Web Visitor');
  const resolvedPerm = permission === 'granted' ? 'granted' : 'default';

  if (resolvedPerm === 'granted') {
    syncPushSubscriberToFirestore({
      phone: cleanPhone,
      customerName: resolvedName,
      source: 'customer_auto_on',
      permission: 'granted',
      status: 'active',
      deviceInfo,
      hasWebPush
    }).catch(() => {});
  }

  try {
    await fetch('/api/push-subscribers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        phone: cleanPhone,
        customerName: resolvedName,
        source: 'customer_auto_on',
        permission: resolvedPerm,
        pushSubscription: pushSubscription ? pushSubscription.toJSON() : undefined,
        deviceInfo
      })
    });
  } catch (err) {
    console.warn('Failed to sync subscriber with server:', err);
  }

  // 5. Fire One-Time Test Notification strictly once per phone number (or device if guest)
  const ONE_TIME_KEY = cleanPhone
    ? `ss_one_time_test_sent_${cleanPhone}`
    : 'ss_one_time_test_notification_sent_v1';
  const alreadySent = localStorage.getItem(ONE_TIME_KEY) === 'true';

  if (!alreadySent && permission === 'granted') {
    localStorage.setItem(ONE_TIME_KEY, 'true');
    sendOneTimeTestNotification();
    // Also trigger server-side push test for background delivery
    fetch('/api/push-subscribers/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: cleanPhone })
    }).catch(() => {});
  }

  // Permanently mark this phone number as approved so it is never asked again
  if (cleanPhone && permission === 'granted') {
    markPhonePushApprovedLocally(cleanPhone);
  }
  localStorage.setItem('ss_push_notifications_mandatory_allowed', 'true');

  return {
    success: permission === 'granted',
    permission,
    isNewOptIn: !alreadySent
  };
}

/**
 * Triggers an instant one-time test push notification from server + client
 */
export async function triggerPushTestNotification(customerPhone?: string, force = true): Promise<boolean> {
  sendOneTimeTestNotification(force);

  try {
    const res = await fetch('/api/push-subscribers/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: customerPhone, force })
    });
    return res.ok;
  } catch {
    return false;
  }
}
