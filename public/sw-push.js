// Service Worker for SS Super Market PWA & Push Notifications
self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const urlToOpen = (event.notification.data && event.notification.data.url) ? event.notification.data.url : '/';
  
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if (client.url.includes(urlToOpen) && 'focus' in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(urlToOpen);
      }
    })
  );
});

self.addEventListener('push', (event) => {
  let data = {
    title: '🛍️ SS Super Market',
    body: 'Festival offers & Scratch to Win rewards are waiting for you!',
    icon: '/pwa-192x192.png',
    badge: '/ss-super-market-logo.svg',
    actionUrl: '/'
  };

  try {
    if (event.data) {
      const parsed = event.data.json();
      data = { ...data, ...parsed };
    }
  } catch {
    if (event.data) {
      data.body = event.data.text();
    }
  }

  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body || data.message,
      icon: data.icon || '/pwa-192x192.png',
      badge: '/ss-super-market-logo.svg',
      vibrate: [200, 100, 200],
      data: {
        url: data.actionUrl || '/'
      }
    })
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SHOW_NOTIFICATION') {
    const { title, options } = event.data;
    self.registration.showNotification(title, {
      icon: '/pwa-192x192.png',
      badge: '/ss-super-market-logo.svg',
      vibrate: [150, 80, 150],
      ...options
    });
  }
});

// ==================== BACKGROUND PUSH NOTIFICATIONS WHEN APP IS CLOSED ====================
// Regularly checks for new offers, order updates, or staff approvals even when the customer is not actively in the app
const shownNotificationIds = new Set();
let lastPendingCheckTime = Date.now() - (10 * 60 * 1000);

async function checkBackgroundPendingNotifications() {
  try {
    const res = await fetch('/api/notifications/pending?since=' + lastPendingCheckTime);
    if (!res.ok) return;
    const notifications = await res.json();
    if (!Array.isArray(notifications) || notifications.length === 0) return;

    for (const item of notifications) {
      if (!item.id || shownNotificationIds.has(item.id)) continue;
      shownNotificationIds.add(item.id);

      await self.registration.showNotification(item.title, {
        body: item.message,
        icon: '/pwa-192x192.png',
        badge: '/ss-super-market-logo.svg',
        tag: item.id,
        vibrate: [200, 100, 200],
        data: {
          url: item.actionUrl || '/'
        }
      });
    }

    lastPendingCheckTime = Date.now();
  } catch (err) {
    // Non-fatal if offline
  }
}

// Background sync & timer loop (every 35 seconds)
setInterval(checkBackgroundPendingNotifications, 35000);

self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'ss-store-sync') {
    event.waitUntil(checkBackgroundPendingNotifications());
  }
});

