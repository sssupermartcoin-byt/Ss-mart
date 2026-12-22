import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import webpush from 'web-push';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import { getOrCreateUser, getUsers } from './src/db/users.ts';
import { insertPushSubscriber, getPushSubscribersFromDb } from './src/db/subscribers.ts';
import { insertCustomerOrder, getCustomerOrdersFromDb } from './src/db/orders.ts';

const app = express();
const httpServer = http.createServer(app);
const PORT = Number(process.env.PORT) || 3000;

// Increase payload limits to 50mb for rich product catalogs, base64 images, and receipts
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Global error handler for JSON body parser (including PayloadTooLargeError)
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (err && (err.type === 'entity.too.large' || err.status === 413)) {
    console.warn(`[HTTP 413] Request entity too large on ${req.method} ${req.url}: ${err.message}`);
    return res.status(413).json({
      success: false,
      error: 'Payload Too Large: The uploaded data or image exceeds the server limit. Please use an image or file under 50MB.',
      type: 'entity.too.large'
    });
  }
  next(err);
});

// ==================== VAPID KEYS & WEB PUSH SETUP ====================
const VAPID_FILE = path.join(process.cwd(), 'data', 'vapid.json');
let vapidKeys = {
  publicKey: '',
  privateKey: ''
};

try {
  if (fs.existsSync(VAPID_FILE)) {
    vapidKeys = JSON.parse(fs.readFileSync(VAPID_FILE, 'utf-8'));
  } else {
    vapidKeys = webpush.generateVAPIDKeys();
    if (!fs.existsSync(path.dirname(VAPID_FILE))) {
      fs.mkdirSync(path.dirname(VAPID_FILE), { recursive: true });
    }
    fs.writeFileSync(VAPID_FILE, JSON.stringify(vapidKeys, null, 2));
  }
} catch (e) {
  vapidKeys = webpush.generateVAPIDKeys();
}

try {
  webpush.setVapidDetails(
    'mailto:sssupermart.co.in@gmail.com',
    vapidKeys.publicKey,
    vapidKeys.privateKey
  );
} catch (e) {
  console.warn('VAPID setup warning:', e);
}

// Push Subscribers Store (Cross-device persistence)
export interface PushSubscriberRecord {
  id: string;
  phone?: string;
  customerName?: string;
  source: string;
  permission: string;
  status: 'active' | 'approved' | 'pending';
  deviceInfo?: string;
  optedInAt: string;
  lastActiveAt: string;
  testNotificationSent?: boolean;
  pushSubscription?: webpush.PushSubscription;
}

const SUBSCRIBERS_FILE = path.join(process.cwd(), 'data', 'push_subscribers.json');
const subscribersStore = new Map<string, PushSubscriberRecord>();

function loadSubscribersFromFile() {
  try {
    if (fs.existsSync(SUBSCRIBERS_FILE)) {
      const data = JSON.parse(fs.readFileSync(SUBSCRIBERS_FILE, 'utf-8'));
      if (Array.isArray(data)) {
        data.forEach((sub: PushSubscriberRecord) => {
          subscribersStore.set(sub.id, sub);
        });
      }
    }
  } catch (err) {
    console.error('Error loading push subscribers from file:', err);
  }
}

function saveSubscribersToFile() {
  try {
    const dir = path.dirname(SUBSCRIBERS_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(
      SUBSCRIBERS_FILE,
      JSON.stringify(Array.from(subscribersStore.values()), null, 2)
    );
  } catch (err) {
    console.error('Error saving push subscribers to file:', err);
  }
}

export interface PushDeliveryRecipient {
  id: string;
  phone?: string;
  customerName: string;
  deviceInfo?: string;
  channel: 'web_push' | 'in_app_queue';
  status: 'delivered' | 'queued_in_app' | 'failed';
  error?: string;
  deliveredAt: string;
}

export interface PushBroadcastReport {
  id: string;
  title: string;
  message: string;
  type: string;
  actionUrl?: string;
  targetType: 'all' | 'phone';
  targetPhone?: string;
  sentAt: string;
  sentBy?: string;
  totalAllowed: number;
  targetedCount: number;
  deliveredCount: number;
  inAppQueuedCount: number;
  failedCount: number;
  recipients: PushDeliveryRecipient[];
}

const PUSH_REPORTS_FILE = path.join(process.cwd(), 'data', 'push_reports.json');
let pushReportsStore: PushBroadcastReport[] = [];

function normalizePhone10Server(raw?: string | null): string {
  if (!raw) return '';
  const digits = String(raw).replace(/\D/g, '');
  if (digits.length === 10) return digits;
  if (digits.length > 10) return digits.slice(-10);
  return '';
}

function loadPushReportsFromFile() {
  try {
    if (fs.existsSync(PUSH_REPORTS_FILE)) {
      const data = JSON.parse(fs.readFileSync(PUSH_REPORTS_FILE, 'utf-8'));
      if (Array.isArray(data)) {
        pushReportsStore = data.slice(0, 150);
      }
    }
  } catch (err) {
    console.error('Error loading push reports from file:', err);
  }
}

function savePushReportsToFile() {
  try {
    const dir = path.dirname(PUSH_REPORTS_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(PUSH_REPORTS_FILE, JSON.stringify(pushReportsStore.slice(0, 150), null, 2));
  } catch (err) {
    console.error('Error saving push reports to file:', err);
  }
}

loadSubscribersFromFile();
loadPushReportsFromFile();

// API Health Check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    cloudsql: !!process.env.SQL_HOST,
    timestamp: new Date().toISOString()
  });
});

// Sync authenticated user to Cloud SQL
app.post('/api/users/sync', requireAuth, async (req: AuthRequest, res) => {
  try {
    const { uid, email, name, phone } = req.body;
    if (!req.user || req.user.uid !== uid) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    const user = await getOrCreateUser(uid, email || req.user.email || '', name, phone);
    res.json({ success: true, user });
  } catch (error: any) {
    console.error('Error syncing user to Cloud SQL:', error);
    res.status(500).json({ error: error.message || 'Failed to sync user' });
  }
});

// Get users from Cloud SQL
app.get('/api/users', requireAuth, async (req: AuthRequest, res) => {
  try {
    const userList = await getUsers();
    res.json(userList);
  } catch (error: any) {
    console.error('Error fetching users from Cloud SQL:', error);
    res.status(500).json({ error: error.message || 'Failed to fetch users' });
  }
});

// VAPID Public Key API for Web Push subscription
app.get('/api/notifications/vapid-public-key', (req, res) => {
  res.json({ publicKey: vapidKeys.publicKey });
});

// GET all push subscribers (strictly deduplicated by 10-digit phone number)
app.get('/api/push-subscribers', async (req, res) => {
  try {
    const dedup = new Map<string, PushSubscriberRecord>();
    for (const sub of subscribersStore.values()) {
      const cleanPhone = normalizePhone10Server(sub.phone);
      const key = cleanPhone ? `phone:${cleanPhone}` : `dev:${sub.id}`;
      const existing = dedup.get(key);
      if (!existing) {
        dedup.set(key, {
          ...sub,
          id: cleanPhone ? `sub-cust-${cleanPhone}` : sub.id,
          phone: cleanPhone || undefined
        });
      } else {
        const isNewer =
          new Date(sub.lastActiveAt || 0).getTime() >=
          new Date(existing.lastActiveAt || 0).getTime();
        dedup.set(key, {
          ...existing,
          ...(isNewer ? sub : {}),
          id: cleanPhone ? `sub-cust-${cleanPhone}` : existing.id,
          phone: cleanPhone || existing.phone,
          pushSubscription: sub.pushSubscription || existing.pushSubscription
        });
      }
    }
    const list = Array.from(dedup.values())
      .map((s) => ({
        ...s,
        hasWebPush: Boolean(s.pushSubscription && s.pushSubscription.endpoint),
        pushSubscription: undefined
      }))
      .sort((a, b) => new Date(b.lastActiveAt).getTime() - new Date(a.lastActiveAt).getTime());
    res.json(list);
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch subscribers' });
  }
});

// Endpoint to record push notification subscribers (deduplicated by 10-digit phone)
app.post('/api/push-subscribers', async (req, res) => {
  try {
    const {
      phone,
      customerName,
      source = 'customer_auto_on',
      permission = 'granted',
      pushSubscription,
      deviceInfo
    } = req.body;

    const cleanPhone = normalizePhone10Server(phone) || undefined;
    const subId = cleanPhone ? `sub-cust-${cleanPhone}` : `sub-dev-${Date.now()}`;

    const existing = subscribersStore.get(subId);
    const subscriberRecord: PushSubscriberRecord = {
      id: subId,
      phone: cleanPhone,
      customerName: customerName || existing?.customerName || (cleanPhone ? 'Customer' : 'Web Device'),
      source: source || 'customer_auto_on',
      permission: permission || 'granted',
      status: existing?.status === 'approved' ? 'approved' : 'active',
      deviceInfo: deviceInfo || (existing?.deviceInfo || 'Mobile / Web'),
      optedInAt: existing?.optedInAt || new Date().toISOString(),
      lastActiveAt: new Date().toISOString(),
      testNotificationSent: existing?.testNotificationSent || false,
      pushSubscription: pushSubscription || existing?.pushSubscription
    };

    subscribersStore.set(subId, subscriberRecord);
    saveSubscribersToFile();

    // Also attempt non-blocking insert into Cloud SQL if configured
    if (process.env.SQL_HOST) {
      insertPushSubscriber({
        phone: cleanPhone,
        customerName: subscriberRecord.customerName,
        source: subscriberRecord.source,
        permission: subscriberRecord.permission
      }).catch((err) => console.warn('Cloud SQL push subscriber sync:', err?.message));
    }

    // Broadcast in real-time to Admin Panel for live Push Notification subscriber/approval list
    broadcastServerNotification({
      id: `sub-alert-${Date.now()}`,
      title: '🔔 புதிய புஷ் அனுமதி! (Customer Push Active)',
      message: `${subscriberRecord.customerName} (${cleanPhone ? '+91 ' + cleanPhone : 'Device'}) புஷ் நோட்டிபிகேஷன் அனுமதித்துள்ளார்!`,
      type: 'push_subscriber_new',
      target: 'admin',
      actionUrl: '/?tab=admin&subtab=notifications',
      createdAt: Date.now()
    });

    res.json({ success: true, subscriber: subscriberRecord });
  } catch (err: any) {
    console.error('Error recording push subscriber:', err);
    res.status(500).json({ success: false, error: err.message || 'Failed to record subscriber' });
  }
});

// Admin approves a push subscriber / device
app.post('/api/push-subscribers/:id/approve', (req, res) => {
  const { id } = req.params;
  const sub = subscribersStore.get(id);
  if (!sub) {
    return res.status(404).json({ error: 'Subscriber not found' });
  }

  sub.status = 'approved';
  sub.lastActiveAt = new Date().toISOString();
  subscribersStore.set(id, sub);
  saveSubscribersToFile();

  // Send real-time confirmation push to the subscriber device
  if (sub.pushSubscription) {
    webpush.sendNotification(
      sub.pushSubscription,
      JSON.stringify({
        title: '✅ புஷ் அனுமதி அங்கீகரிக்கப்பட்டது! (Push Approved)',
        body: 'உங்கள் கணக்கிற்கு SS Super Market சிறப்பு சலுகை அறிவிப்புகள் அங்கீகரிக்கப்பட்டன.',
        actionUrl: '/'
      })
    ).catch(() => {});
  }

  broadcastServerNotification({
    id: `sub-appr-${Date.now()}`,
    title: '✅ புஷ் அங்கீகாரம் (Push Approved)',
    message: `${sub.customerName || 'Subscriber'} புஷ் அறிவிப்பு அங்கீகரிக்கப்பட்டது.`,
    type: 'push_subscriber_approved',
    target: 'all',
    createdAt: Date.now()
  });

  res.json({ success: true, subscriber: sub });
});

// Trigger one-time test push notification to a subscriber or all active devices
app.post('/api/push-subscribers/test', async (req, res) => {
  const { subscriberId, phone, force = false } = req.body;
  
  let targetSubs: PushSubscriberRecord[] = [];
  if (subscriberId) {
    const s = subscribersStore.get(subscriberId);
    if (s) targetSubs.push(s);
  } else if (phone) {
    const clean = String(phone).replace(/[^0-9]/g, '');
    const s = subscribersStore.get(`sub-cust-${clean}`);
    if (s) targetSubs.push(s);
  } else {
    targetSubs = Array.from(subscribersStore.values()).filter((s) => s.status === 'active' || s.status === 'approved');
  }

  const testTitle = '🔔 ஒருமுறை சோதனை அறிவிப்பு (Push Notification Test - Successful!)';
  const testMessage = '🎉 வாழ்த்துக்கள்! SS Super Market புஷ் நோட்டிபிகேஷன் வெற்றிகரமாக இணைக்கப்பட்டது. சிறப்பு தள்ளுபடிகள், கேஷ்பேக் & ஆர்டர் அப்டேட்கள் இனி உங்களுக்கு உடனடியாக வரும்!';

  let sentCount = 0;
  for (const sub of targetSubs) {
    if (!force && sub.testNotificationSent) {
      continue;
    }

    sub.testNotificationSent = true;
    sub.lastActiveAt = new Date().toISOString();
    subscribersStore.set(sub.id, sub);

    if (sub.pushSubscription) {
      try {
        await webpush.sendNotification(
          sub.pushSubscription,
          JSON.stringify({
            title: testTitle,
            body: testMessage,
            message: testMessage,
            icon: '/pwa-192x192.png',
            badge: '/ss-super-market-logo.svg',
            actionUrl: '/'
          })
        );
        sentCount++;
      } catch (err: any) {
        if (err.statusCode === 410 || err.statusCode === 404) {
          subscribersStore.delete(sub.id);
        }
      }
    }
  }

  saveSubscribersToFile();

  // Also broadcast into SSE & In-App queues
  broadcastServerNotification({
    id: `test-notif-${Date.now()}`,
    title: testTitle,
    message: testMessage,
    type: 'test_notification',
    target: phone ? 'customer' : 'all',
    targetPhone: phone,
    actionUrl: '/',
    createdAt: Date.now()
  });

  res.json({ success: true, sentCount, totalTargets: targetSubs.length });
});

// Endpoint to record completed customer orders to Cloud SQL
app.post('/api/orders/sync', async (req, res) => {
  try {
    const { orderNumber, customerPhone, customerName, totalAmount, paymentMethod, paymentStatus } = req.body;
    if (!orderNumber) {
      return res.status(400).json({ error: 'Order number is required' });
    }
    const order = await insertCustomerOrder({
      orderNumber,
      customerPhone,
      customerName,
      totalAmount,
      paymentMethod,
      paymentStatus,
    });
    res.json({ success: true, order });
  } catch (err: any) {
    console.error('Error recording order to Cloud SQL:', err);
    res.status(500).json({ success: false, error: err.message || 'Failed to sync order' });
  }
});

// ==================== STAFF CROSS-DEVICE CLOUD APIS ====================
interface StaffRecord {
  id: string;
  username: string;
  password: string;
  fullName: string;
  phone?: string;
  role: string;
  permissions: string[];
  status: 'active' | 'inactive' | 'pending_approval';
  createdAt: string;
  approvedAt?: string;
  approvedBy?: string;
  notes?: string;
}

const serverStaffStore = new Map<string, StaffRecord>();
const DATA_DIR = path.resolve('data');
const STAFF_FILE = path.join(DATA_DIR, 'staff_store.json');

function saveStaffStoreToFile() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const arr = Array.from(serverStaffStore.values());
    fs.writeFileSync(STAFF_FILE, JSON.stringify(arr, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to save staff store to file:', err);
  }
}

function loadStaffStoreFromFile() {
  try {
    if (fs.existsSync(STAFF_FILE)) {
      const raw = fs.readFileSync(STAFF_FILE, 'utf-8');
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) {
        for (const s of arr) {
          if (s && s.id) {
            serverStaffStore.set(s.id, s);
          }
        }
      }
    }
  } catch (err) {
    console.warn('Could not read staff store from file:', err);
  }
}

const DEFAULT_ADMIN_PASSWORD_SHA256 = '58276430ec313704d5acd39baf52690b65d4651f8a42a6102469052962732d24';

function verifyMasterAdminPassword(input: unknown): boolean {
  if (typeof input !== 'string' || !input) return false;
  const trimmed = input.trim();
  if (!trimmed) return false;
  const envPass = process.env.ADMIN_PASSWORD;
  const expectedHex =
    envPass && envPass.length > 0
      ? crypto.createHash('sha256').update(envPass).digest('hex')
      : DEFAULT_ADMIN_PASSWORD_SHA256;
  const actualHex = crypto.createHash('sha256').update(trimmed).digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(actualHex, 'hex'), Buffer.from(expectedHex, 'hex'));
  } catch {
    return false;
  }
}

function sanitizeStaffForResponse(staff: StaffRecord): StaffRecord {
  if (staff.id === 'usr-master-admin' || staff.role === 'super_admin') {
    return { ...staff, password: '***' };
  }
  return staff;
}

// Seed default master staff user (password verified via verifyMasterAdminPassword)
serverStaffStore.set('usr-master-admin', {
  id: 'usr-master-admin',
  username: 'admin',
  password: '***',
  fullName: 'SS Store Owner & Super Admin',
  phone: '7299399199',
  role: 'super_admin',
  permissions: ['bills', 'ecommerce', 'customers', 'napkins', 'slideshow', 'notifications', 'pos', 'users', 'tasks'],
  status: 'active',
  createdAt: new Date().toISOString()
});

// Seed default billing staff
serverStaffStore.set('usr-demo-billing', {
  id: 'usr-demo-billing',
  username: 'karthik_pos',
  password: 'ss1234',
  fullName: 'Karthik Raja',
  phone: '9842012345',
  role: 'billing_staff',
  permissions: ['pos', 'bills', 'customers', 'tasks'],
  status: 'active',
  createdAt: '2026-08-15T10:30:00.000Z'
});

// Seed default manager
serverStaffStore.set('usr-demo-mgr', {
  id: 'usr-demo-mgr',
  username: 'meena_manager',
  password: 'mgr5678',
  fullName: 'Meenakshi Sundaram',
  phone: '9842098765',
  role: 'store_manager',
  permissions: ['bills', 'ecommerce', 'customers', 'napkins', 'slideshow', 'notifications', 'subscribers', 'domain', 'pos', 'tasks', 'staff'],
  status: 'active',
  createdAt: '2026-08-20T11:00:00.000Z'
});

// Load previously saved staff users
loadStaffStoreFromFile();

// ==================== PERSISTENT LIFELONG PRODUCT CATALOG STORE ====================
// "Staff add panuraah items elamaa admin aprovel theva illaa one time upload panunathuu life long athulaa irukanum"
const serverProductStore = new Map<string, any>();
const PRODUCTS_FILE = path.join(DATA_DIR, 'products_store.json');

function saveProductStoreToFile() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const arr = Array.from(serverProductStore.values());
    fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(arr, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to save product store to file:', err);
  }
}

function loadProductStoreFromFile() {
  try {
    if (fs.existsSync(PRODUCTS_FILE)) {
      const raw = fs.readFileSync(PRODUCTS_FILE, 'utf-8');
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) {
        for (const p of arr) {
          if (p && p.id && !p.id.startsWith('test-') && (!p.description || p.description.length < 3000)) {
            serverProductStore.set(p.id, p);
          }
        }
        console.log(`[LIFELONG CATALOG] Loaded ${serverProductStore.size} permanent products from ${PRODUCTS_FILE}`);
      }
    }
  } catch (err) {
    console.warn('Could not read product store from file:', err);
  }
}

// Load previously saved products into memory
loadProductStoreFromFile();

// ==================== PERSISTENT SCRATCH CARD PRIZES STORE ====================
// "Admin panel la scratch card prize details edit panuraah options add panuu athaa prize evaloo peruku varanum and new prize add panuraah options ready pannu permanent ah"
const serverScratchPrizeStore = new Map<string, any>();
const SCRATCH_PRIZES_FILE = path.join(DATA_DIR, 'scratch_prizes.json');

function saveScratchPrizeStoreToFile() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const arr = Array.from(serverScratchPrizeStore.values());
    fs.writeFileSync(SCRATCH_PRIZES_FILE, JSON.stringify(arr, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to save scratch prize store to file:', err);
  }
}

function loadScratchPrizeStoreFromFile() {
  try {
    if (fs.existsSync(SCRATCH_PRIZES_FILE)) {
      const raw = fs.readFileSync(SCRATCH_PRIZES_FILE, 'utf-8');
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) {
        for (const p of arr) {
          if (p && p.id) {
            serverScratchPrizeStore.set(p.id, p);
          }
        }
        console.log(`[SCRATCH PRIZES] Loaded ${serverScratchPrizeStore.size} permanent scratch prizes from ${SCRATCH_PRIZES_FILE}`);
      }
    }
  } catch (err) {
    console.warn('Could not read scratch prize store from file:', err);
  }
}

loadScratchPrizeStoreFromFile();

// Default initial scratch card prizes catalog if store is empty
const DEFAULT_INITIAL_SCRATCH_PRIZES = [
  // Slab 1: ₹99 - ₹149 (maximum better luck next time)
  {
    id: 'better-luck-149',
    name: 'Better Luck Next Time',
    tamilName: 'அடுத்த முறை முயற்சிக்கவும்',
    category: 'Notice',
    description: 'More shop, more rewards, more savings in SS Super Market',
    tamilDescription: 'அடுத்த முறை சிறப்பு பரிசுகள் காத்திருக்கின்றன',
    tag: '₹99 - ₹149 Tier',
    minAmount: 99,
    maxAmount: 149,
    iconName: 'HeartHandshake',
    maxWinners: 0, // 0 = Unlimited
    currentWins: 0,
    winProbability: 90, // Maximum probability for Better Luck Next Time
    isActive: true,
    tierKey: 'TIER_99_149'
  },
  {
    id: 'wallet-5-points-149',
    name: 'Wallet Point 5 (5 Points)',
    tamilName: 'வாலட் பாயிண்ட் 5 (5 புள்ளிகள்)',
    category: 'Loyalty Points',
    description: 'Instant 5 Reward Points credited to your SS Customer Wallet',
    tamilDescription: '5 பரிசு புள்ளிகள் உங்கள் வாலட்டில் உடனடியாக சேர்க்கப்படும்',
    tag: '₹99 - ₹149 Tier',
    minAmount: 99,
    maxAmount: 149,
    iconName: 'Coins',
    pointsReward: 5,
    maxWinners: 200,
    currentWins: 0,
    winProbability: 10,
    isActive: true,
    tierKey: 'TIER_99_149'
  },

  // Slab 2: ₹150 - ₹299
  // 150 to 299= butter luck next time / 5 points / Medimix Shampoo 2rs (1 saram)
  {
    id: 'better-luck-299',
    name: 'Better Luck Next Time',
    tamilName: 'அடுத்த முறை முயற்சிக்கவும்',
    category: 'Notice',
    description: 'More shop, more rewards, more savings in SS Super Market',
    tamilDescription: 'அடுத்த முறை சிறப்பு பரிசுகள் காத்திருக்கின்றன',
    tag: '₹150 - ₹299 Tier',
    minAmount: 150,
    maxAmount: 299,
    iconName: 'HeartHandshake',
    maxWinners: 0,
    currentWins: 0,
    winProbability: 40,
    isActive: true,
    tierKey: 'TIER_150_299'
  },
  {
    id: 'wallet-5-points-299',
    name: 'Wallet Point 5 (5 Points)',
    tamilName: 'வாலட் பாயிண்ட் 5 (5 புள்ளிகள்)',
    category: 'Loyalty Points',
    description: 'Instant 5 Reward Points credited to your SS Customer Wallet',
    tamilDescription: '5 பரிசு புள்ளிகள் உங்கள் வாலட்டில் உடனடியாக சேர்க்கப்படும்',
    tag: '₹150 - ₹299 Tier',
    minAmount: 150,
    maxAmount: 299,
    iconName: 'Coins',
    pointsReward: 5,
    maxWinners: 150,
    currentWins: 0,
    winProbability: 30,
    isActive: true,
    tierKey: 'TIER_150_299'
  },
  {
    id: 'medimix-shampoo-2rs-1saram',
    name: 'Medimix Shampoo ₹2 (1 Saram)',
    tamilName: 'மேடிமிக்ஸ் ஷாம்பு ₹2 (1 சரம்)',
    category: 'Personal Care',
    description: 'Herbal hair care Medimix shampoo ₹2 strip (1 saram)',
    tamilDescription: 'மேடிமிக்ஸ் மூலிகை ஷாம்பு ₹2 (1 சரம் பேக்)',
    tag: '₹150 - ₹299 Tier',
    minAmount: 150,
    maxAmount: 299,
    iconName: 'Sparkles',
    maxWinners: 100,
    currentWins: 0,
    winProbability: 30,
    isActive: true,
    tierKey: 'TIER_150_299'
  },

  // Slab 3: ₹300 - ₹699
  // 300 to 699 = medimix Shampoo (16 pies) / Swestik garlic paste 5rs (5 pies)
  {
    id: 'medimix-shampoo-16pcs',
    name: 'Medimix Shampoo (16 pcs)',
    tamilName: 'மேடிமிக்ஸ் ஷாம்பு (16 பாக்கெட்)',
    category: 'Personal Care',
    description: 'Herbal hair care Medimix shampoo pack (16 pcs)',
    tamilDescription: 'மூலிகை கூந்தல் பாதுகாப்பு மேடிமிக்ஸ் ஷாம்பு 16 பாக்கெட்',
    tag: '₹300 - ₹699 Tier',
    minAmount: 300,
    maxAmount: 699,
    iconName: 'Sparkles',
    maxWinners: 35,
    currentWins: 0,
    winProbability: 50,
    isActive: true,
    tierKey: 'TIER_300_699'
  },
  {
    id: 'swastik-garlic-paste-5rs-5pcs-300',
    name: 'Swastik Garlic Paste ₹5 (5 pcs)',
    tamilName: 'ஸ்வஸ்திக் பூண்டு பேஸ்ட் ₹5 (5 பாக்கெட்)',
    category: 'Cooking & Spices',
    description: 'Fresh & aromatic Swastik Garlic Paste ₹5 (5 pcs)',
    tamilDescription: 'மணமணக்கும் ஸ்வஸ்திக் பூண்டு பேஸ்ட் ₹5 (5 பாக்கெட்)',
    tag: '₹300 - ₹699 Tier',
    minAmount: 300,
    maxAmount: 699,
    iconName: 'PackageCheck',
    maxWinners: 35,
    currentWins: 0,
    winProbability: 50,
    isActive: true,
    tierKey: 'TIER_300_699'
  },

  // Slab 4: ₹700 - ₹999
  // 700 to 999= Swestik 50ml ghee(1) / Koyas 5 pies Sambrani
  {
    id: 'swastik-50ml-ghee-700',
    name: 'Swastik 50ml Ghee (1)',
    tamilName: 'ஸ்வஸ்திக் நெய் 50 மி.லி (1)',
    category: 'Dairy & Cooking',
    description: 'Pure traditional Swastik Cow Ghee 50ml (1 piece)',
    tamilDescription: 'தூய சுவையான ஸ்வஸ்திக் பசு நெய் 50 மி.லி (1 எண்ணிக்கை)',
    tag: '₹700 - ₹999 Tier',
    minAmount: 700,
    maxAmount: 999,
    iconName: 'Flame',
    maxWinners: 20,
    currentWins: 0,
    winProbability: 50,
    isActive: true,
    tierKey: 'TIER_700_999'
  },
  {
    id: 'koyas-5pcs-sambrani-700',
    name: 'Koyas 5 pcs Sambrani',
    tamilName: 'கோயாஸ் 5 எண்ணிக்கை சாம்பிராணி',
    category: 'Puja & Fragrance',
    description: 'Fragrant divine Koyas 5 pcs cup sambrani',
    tamilDescription: 'கோயாஸ் தெய்வீக கப் சாம்பிராணி 5 எண்ணிக்கை',
    tag: '₹700 - ₹999 Tier',
    minAmount: 700,
    maxAmount: 999,
    iconName: 'Flame',
    maxWinners: 20,
    currentWins: 0,
    winProbability: 50,
    isActive: true,
    tierKey: 'TIER_700_999'
  },

  // Slab 5: ₹1000 - ₹1499
  // 1000 to 1499 = Koyas Cup Sambrani 10 pies (1 box) / Swistik 50g ghee (1p) / campa 500ml Juice
  {
    id: 'koyas-cup-sambrani-10pcs-1000',
    name: 'Koyas Cup Sambrani 10 pcs (1 Box)',
    tamilName: 'கோயாஸ் கப் சாம்பிராணி 10 எண்ணிக்கை (1 பாக்ஸ்)',
    category: 'Puja & Fragrance',
    description: 'Divine fragrance Koyas 10 pcs cup sambrani (1 box)',
    tamilDescription: 'பூஜைக்கான தெய்வீக கோயாஸ் 10 கப் சாம்பிராணி 1 பாக்ஸ்',
    tag: '₹1000 - ₹1499 Tier',
    minAmount: 1000,
    maxAmount: 1499,
    iconName: 'Flame',
    maxWinners: 15,
    currentWins: 0,
    winProbability: 34,
    isActive: true,
    tierKey: 'TIER_1000_1499'
  },
  {
    id: 'swastik-50g-ghee-1p',
    name: 'Swastik 50g Ghee (1p)',
    tamilName: 'ஸ்வஸ்திக் பசு நெய் 50 கிராம் (1 பாக்கெட்)',
    category: 'Dairy & Cooking',
    description: 'Pure traditional Swastik Cow Ghee 50g (1 piece)',
    tamilDescription: 'தூய சுவையான ஸ்வஸ்திக் பசு நெய் 50 கிராம்',
    tag: '₹1000 - ₹1499 Tier',
    minAmount: 1000,
    maxAmount: 1499,
    iconName: 'Flame',
    maxWinners: 15,
    currentWins: 0,
    winProbability: 33,
    isActive: true,
    tierKey: 'TIER_1000_1499'
  },
  {
    id: 'campa-500ml-juice-1000',
    name: 'Campa 500ml Juice',
    tamilName: 'கேம்பா 500மி.லி ஜூஸ்',
    category: 'Beverages',
    description: 'Refreshing chilled Campa 500ml Juice bottle',
    tamilDescription: 'சுவையான கேம்பா 500மி.லி குளிர்பானம்',
    tag: '₹1000 - ₹1499 Tier',
    minAmount: 1000,
    maxAmount: 1499,
    iconName: 'CupSoda',
    maxWinners: 15,
    currentWins: 0,
    winProbability: 33,
    isActive: true,
    tierKey: 'TIER_1000_1499'
  },

  // Slab 6: ₹1500 - ₹1999
  // 1500 to 1999 = Swestik 100g ghee / Gulobjam Mix (Aachi 1Pies) / koyas cup sambrani 10 pies / Campa 2.5l Juice
  {
    id: 'swastik-100g-ghee-1500',
    name: 'Swastik 100g Ghee',
    tamilName: 'ஸ்வஸ்திக் நெய் 100 கிராம்',
    category: 'Dairy & Cooking',
    description: 'Pure rich traditional Swastik Cow Ghee 100g',
    tamilDescription: 'தூய சுவையான ஸ்வஸ்திக் பசு நெய் 100 கிராம்',
    tag: '₹1500 - ₹1999 Tier',
    minAmount: 1500,
    maxAmount: 1999,
    iconName: 'Flame',
    maxWinners: 10,
    currentWins: 0,
    winProbability: 25,
    isActive: true,
    tierKey: 'TIER_1500_1999'
  },
  {
    id: 'gulab-jamun-mix-aachi-1p-1500',
    name: 'Gulab Jamun Mix (Aachi 1 pc)',
    tamilName: 'குலாப் ஜாமுன் மிக்ஸ் (ஆச்சி 1 பாக்கெட்)',
    category: 'Sweets & Desserts',
    description: 'Festive sweet treat Aachi Gulab Jamun Mix (1 piece)',
    tamilDescription: 'சுவையான ஆச்சி குலாப் ஜாமுன் மிக்ஸ் (1 பாக்கெட்)',
    tag: '₹1500 - ₹1999 Tier',
    minAmount: 1500,
    maxAmount: 1999,
    iconName: 'PackageCheck',
    maxWinners: 10,
    currentWins: 0,
    winProbability: 25,
    isActive: true,
    tierKey: 'TIER_1500_1999'
  },
  {
    id: 'koyas-cup-sambrani-10pcs-1500',
    name: 'Koyas Cup Sambrani 10 pcs',
    tamilName: 'கோயாஸ் கப் சாம்பிராணி 10 எண்ணிக்கை',
    category: 'Puja & Fragrance',
    description: 'Divine Koyas 10 pcs cup sambrani family pack',
    tamilDescription: 'பூஜைக்கான தெய்வீக கோயாஸ் 10 கப் சாம்பிராணி',
    tag: '₹1500 - ₹1999 Tier',
    minAmount: 1500,
    maxAmount: 1999,
    iconName: 'Flame',
    maxWinners: 10,
    currentWins: 0,
    winProbability: 25,
    isActive: true,
    tierKey: 'TIER_1500_1999'
  },
  {
    id: 'campa-2-5l-juice-1500',
    name: 'Campa 2.5L Juice',
    tamilName: 'கேம்பா 2.5 லிட்டர் ஜூஸ்',
    category: 'Beverages',
    description: 'Mega family party pack Campa 2.5 Litre Juice bottle',
    tamilDescription: 'குடும்ப சிறப்பு பேக் கேம்பா 2.5 லிட்டர் குளிர்பானம்',
    tag: '₹1500 - ₹1999 Tier',
    minAmount: 1500,
    maxAmount: 1999,
    iconName: 'CupSoda',
    maxWinners: 10,
    currentWins: 0,
    winProbability: 25,
    isActive: true,
    tierKey: 'TIER_1500_1999'
  },

  // Slab 7: ₹2000+ Super Tier
  // 2000 + = Swestik 100g ghee / Swestik 50g perungayam set / gulub Jam Set / Ditok Harbik (1 pies ) / Koyas cup sambrani 10 pies box
  {
    id: 'swastik-100g-ghee-2000',
    name: 'Swastik 100g Ghee',
    tamilName: 'ஸ்வஸ்திக் நெய் 100 கிராம்',
    category: 'Dairy & Cooking',
    description: 'Pure rich traditional Swastik Cow Ghee 100g',
    tamilDescription: 'தூய பாரம்பரிய ஸ்வஸ்திக் பசு நெய் 100 கிராம்',
    tag: '₹2000+ Super Tier',
    minAmount: 2000,
    maxAmount: 99999,
    iconName: 'Flame',
    maxWinners: 10,
    currentWins: 0,
    winProbability: 20,
    isActive: true,
    tierKey: 'TIER_2000_PLUS'
  },
  {
    id: 'swastik-50g-perungayam-set-2000',
    name: 'Swastik 50g Perungayam Set',
    tamilName: 'ஸ்வஸ்திக் பெருங்காயம் 50 கிராம் செட்',
    category: 'Groceries & Spices',
    description: 'Authentic aromatic Swastik Asafoetida (Perungayam) special set',
    tamilDescription: 'உயர்தர ஸ்வஸ்திக் பெருங்காயம் 50 கிராம் சிறப்பு செட்',
    tag: '₹2000+ Super Tier',
    minAmount: 2000,
    maxAmount: 99999,
    iconName: 'PackageCheck',
    maxWinners: 10,
    currentWins: 0,
    winProbability: 20,
    isActive: true,
    tierKey: 'TIER_2000_PLUS'
  },
  {
    id: 'gulab-jamun-set-2000',
    name: 'Gulab Jamun Set',
    tamilName: 'குலாப் ஜாமுன் ஸ்பெஷல் செட்',
    category: 'Sweets & Desserts',
    description: 'Delightful festive Gulab Jamun sweet maker set',
    tamilDescription: 'இனிமையான பண்டிகை கால குலாப் ஜாமுன் செட்',
    tag: '₹2000+ Super Tier',
    minAmount: 2000,
    maxAmount: 99999,
    iconName: 'PackageCheck',
    maxWinners: 10,
    currentWins: 0,
    winProbability: 20,
    isActive: true,
    tierKey: 'TIER_2000_PLUS'
  },
  {
    id: 'ditok-harpic-1pc-2000',
    name: 'Ditok Harpic (1 pc)',
    tamilName: 'டிடாக் ஹார்பிக் டாய்லெட் கிளீனர் (1 பாட்டில்)',
    category: 'Home & Hygiene',
    description: 'Deep hygiene specialist Ditok Harpic toilet cleaner (1 pc)',
    tamilDescription: 'டிடாக் ஹார்பிக் பிரீமியம் டாய்லெட் கிளீனர் 1 பாட்டில்',
    tag: '₹2000+ Super Tier',
    minAmount: 2000,
    maxAmount: 99999,
    iconName: 'ShieldCheck',
    maxWinners: 10,
    currentWins: 0,
    winProbability: 20,
    isActive: true,
    tierKey: 'TIER_2000_PLUS'
  },
  {
    id: 'koyas-sambrani-10pcs-box-2000',
    name: 'Koyas Cup Sambrani 10 pcs Box',
    tamilName: 'கோயாஸ் கப் சாம்பிராணி 10 எண்ணிக்கை பெட்டி',
    category: 'Puja & Fragrance',
    description: 'Premium divine Koyas 10 pcs cup sambrani box',
    tamilDescription: 'கோயாஸ் பிரீமியம் 10 கப் சாம்பிராணி குடும்ப பெட்டி',
    tag: '₹2000+ Super Tier',
    minAmount: 2000,
    maxAmount: 99999,
    iconName: 'Flame',
    maxWinners: 10,
    currentWins: 0,
    winProbability: 20,
    isActive: true,
    tierKey: 'TIER_2000_PLUS'
  }
];

// Upgrade or seed default prizes on startup so catalog changes propagate cleanly
const SCRATCH_PRIZES_CATALOG_VERSION = '2026-11-27-v5';
const SCRATCH_PRIZES_VERSION_FILE = path.join(DATA_DIR, 'scratch_prizes_version.txt');
let savedCatalogVersion = '';
try {
  if (fs.existsSync(SCRATCH_PRIZES_VERSION_FILE)) {
    savedCatalogVersion = fs.readFileSync(SCRATCH_PRIZES_VERSION_FILE, 'utf-8').trim();
  }
} catch {}

if (serverScratchPrizeStore.size === 0 || savedCatalogVersion !== SCRATCH_PRIZES_CATALOG_VERSION) {
  const prevWinsById = new Map<string, number>();
  for (const [id, item] of serverScratchPrizeStore.entries()) {
    if (item && typeof item.currentWins === 'number') {
      prevWinsById.set(id, item.currentWins);
    }
  }

  serverScratchPrizeStore.clear();
  for (const p of DEFAULT_INITIAL_SCRATCH_PRIZES) {
    const prevWins = prevWinsById.get(p.id) || 0;
    serverScratchPrizeStore.set(p.id, { ...p, currentWins: prevWins });
  }
  saveScratchPrizeStoreToFile();
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(SCRATCH_PRIZES_VERSION_FILE, SCRATCH_PRIZES_CATALOG_VERSION, 'utf-8');
  } catch {}
  console.log(`[SCRATCH PRIZES] Seeded/updated ${serverScratchPrizeStore.size} scratch card prizes (${SCRATCH_PRIZES_CATALOG_VERSION}) to ${SCRATCH_PRIZES_FILE}`);
}

// ---------------- REST APIs FOR PERMANENT SCRATCH PRIZES ----------------
// 1. Get all scratch prizes
app.get('/api/scratch-prizes', (req, res) => {
  try {
    const prizes = Array.from(serverScratchPrizeStore.values());
    res.json({
      success: true,
      count: prizes.length,
      prizes
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 2. Add or Upsert a scratch prize (Permanent)
app.post('/api/scratch-prizes', (req, res) => {
  try {
    const data = req.body;
    if (!data.name || !data.name.trim()) {
      return res.status(400).json({ success: false, error: 'Prize name is required' });
    }

    const id = data.id || `prize-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date().toISOString();

    const existing = serverScratchPrizeStore.get(id);

    const prize = {
      id,
      name: String(data.name).trim(),
      tamilName: data.tamilName ? String(data.tamilName).trim() : (existing?.tamilName || ''),
      category: data.category ? String(data.category).trim() : (existing?.category || 'General Gift'),
      description: data.description ? String(data.description).trim() : (existing?.description || ''),
      tamilDescription: data.tamilDescription ? String(data.tamilDescription).trim() : (existing?.tamilDescription || ''),
      tag: data.tag ? String(data.tag).trim() : (existing?.tag || `₹${data.minAmount || 99}+ Tier`),
      minAmount: Number(data.minAmount) >= 0 ? Number(data.minAmount) : (existing?.minAmount ?? 99),
      maxAmount: Number(data.maxAmount) >= 0 ? Number(data.maxAmount) : (existing?.maxAmount ?? 99999),
      iconName: data.iconName || existing?.iconName || 'Gift',
      pointsReward: data.pointsReward !== undefined ? Number(data.pointsReward) : existing?.pointsReward,
      // "athaa prize evaloo peruku varanum" (Quota of winners)
      maxWinners: data.maxWinners !== undefined ? Math.max(0, Number(data.maxWinners)) : (existing?.maxWinners ?? 0),
      currentWins: data.currentWins !== undefined ? Math.max(0, Number(data.currentWins)) : (existing?.currentWins ?? 0),
      winProbability: data.winProbability !== undefined ? Math.max(1, Math.min(100, Number(data.winProbability))) : (existing?.winProbability ?? 50),
      isActive: data.isActive !== undefined ? Boolean(data.isActive) : (existing?.isActive ?? true),
      tierKey: data.tierKey || existing?.tierKey || 'CUSTOM',
      imageUrl: data.imageUrl || existing?.imageUrl || '',
      badge: data.badge || existing?.badge || '',
      prizeType: data.prizeType || existing?.prizeType || (data.pointsReward ? 'points' : 'gift'),
      createdAt: existing?.createdAt || now,
      updatedAt: now
    };

    serverScratchPrizeStore.set(id, prize);
    saveScratchPrizeStoreToFile();

    console.log(`[SCRATCH PRIZES] Saved permanent prize "${prize.name}" (Quota: ${prize.maxWinners || 'Unlimited'}) to store`);
    res.json({ success: true, prize });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 3. Update an existing scratch prize
app.put('/api/scratch-prizes/:id', (req, res) => {
  try {
    const id = req.params.id;
    const existing = serverScratchPrizeStore.get(id);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Prize not found' });
    }

    const data = req.body;
    const now = new Date().toISOString();

    const updated = {
      ...existing,
      ...data,
      id, // Preserve id
      name: data.name !== undefined ? String(data.name).trim() : existing.name,
      tamilName: data.tamilName !== undefined ? String(data.tamilName).trim() : existing.tamilName,
      category: data.category !== undefined ? String(data.category).trim() : existing.category,
      description: data.description !== undefined ? String(data.description).trim() : existing.description,
      tamilDescription: data.tamilDescription !== undefined ? String(data.tamilDescription).trim() : existing.tamilDescription,
      tag: data.tag !== undefined ? String(data.tag).trim() : existing.tag,
      minAmount: data.minAmount !== undefined ? Number(data.minAmount) : existing.minAmount,
      maxAmount: data.maxAmount !== undefined ? Number(data.maxAmount) : existing.maxAmount,
      iconName: data.iconName || existing.iconName,
      pointsReward: data.pointsReward !== undefined ? Number(data.pointsReward) : existing.pointsReward,
      // Quota: "athaa prize evaloo peruku varanum"
      maxWinners: data.maxWinners !== undefined ? Math.max(0, Number(data.maxWinners)) : existing.maxWinners,
      currentWins: data.currentWins !== undefined ? Math.max(0, Number(data.currentWins)) : existing.currentWins,
      winProbability: data.winProbability !== undefined ? Math.max(1, Math.min(100, Number(data.winProbability))) : existing.winProbability,
      isActive: data.isActive !== undefined ? Boolean(data.isActive) : existing.isActive,
      tierKey: data.tierKey || existing.tierKey,
      updatedAt: now
    };

    serverScratchPrizeStore.set(id, updated);
    saveScratchPrizeStoreToFile();

    console.log(`[SCRATCH PRIZES] Updated permanent prize "${updated.name}" (Quota: ${updated.maxWinners || 'Unlimited'})`);
    res.json({ success: true, prize: updated });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 4. Delete a scratch prize
app.delete('/api/scratch-prizes/:id', (req, res) => {
  try {
    const id = req.params.id;
    if (!serverScratchPrizeStore.has(id)) {
      return res.status(404).json({ success: false, error: 'Prize not found' });
    }

    serverScratchPrizeStore.delete(id);
    saveScratchPrizeStoreToFile();

    console.log(`[SCRATCH PRIZES] Deleted prize ${id}`);
    res.json({ success: true, message: 'Prize deleted successfully' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 5. Increment win count when customer scratches and wins
app.post('/api/scratch-prizes/record-win', (req, res) => {
  try {
    const { prizeId, customerPhone, identifier } = req.body;
    if (!prizeId) {
      return res.status(400).json({ success: false, error: 'prizeId required' });
    }

    // Abuse check: if identifier/phone provided, ensure they haven't exceeded daily attempts (Mon-Sat: 3, Sun: 4)
    const rawUser = customerPhone || identifier;
    if (rawUser) {
      const clientIp = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
      const userKey = normalizeUserIdentifier(rawUser, clientIp);
      const date = getTodayDateKeyIST();
      const maxDaily = getDailyScratchMaxAttemptsIST();
      const storeKey = `${userKey}#${date}`;
      const attemptRec = serverScratchAttemptsStore.get(storeKey);
      if (attemptRec && attemptRec.attemptsCount > maxDaily) {
        return res.status(429).json({
          success: false,
          error: `Daily scratch limit reached (max ${maxDaily} per day). Win recording blocked.`,
          tamilError: `இன்றைய தினசரி ஸ்கிராட்ச் வரம்பு முடிந்தது (${maxDaily}/${maxDaily}).`,
          isLimitReached: true
        });
      }
    }

    const prize = serverScratchPrizeStore.get(prizeId);
    if (prize) {
      prize.currentWins = (prize.currentWins || 0) + 1;
      prize.updatedAt = new Date().toISOString();
      serverScratchPrizeStore.set(prizeId, prize);
      saveScratchPrizeStoreToFile();
      console.log(`[SCRATCH PRIZES] Recorded win for "${prize.name}". Total wins: ${prize.currentWins} / ${prize.maxWinners || 'Unlimited'}`);
      return res.json({ success: true, currentWins: prize.currentWins, maxWinners: prize.maxWinners });
    }

    res.json({ success: false, message: 'Prize ID not in store' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 6. Reset scratch prizes to system defaults
app.post('/api/scratch-prizes/reset', (req, res) => {
  try {
    serverScratchPrizeStore.clear();
    for (const p of DEFAULT_INITIAL_SCRATCH_PRIZES) {
      serverScratchPrizeStore.set(p.id, { ...p });
    }
    saveScratchPrizeStoreToFile();
    console.log(`[SCRATCH PRIZES] Reset to defaults (${serverScratchPrizeStore.size} prizes)`);
    res.json({ success: true, count: serverScratchPrizeStore.size, prizes: Array.from(serverScratchPrizeStore.values()) });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ==================== SERVER-SIDE DAILY SCRATCH ATTEMPTS LIMIT (MON-SAT: 1/DAY, SUNDAY: 2/DAY) ====================
export const MAX_DAILY_SCRATCH_ATTEMPTS = 1;
const SCRATCH_ATTEMPTS_FILE = path.join(DATA_DIR, 'scratch_attempts.json');

export interface ScratchAttemptRecord {
  id: string; // ${identifier}#${date}
  identifier: string; // phone or userId or guest IP
  date: string; // YYYY-MM-DD in Asia/Kolkata
  attemptsCount: number;
  paidExtraCredits?: number;
  paidTransactions?: Array<{ amount: number; unlockedAt: string }>;
  timestamps: string[];
  billNumbers: string[];
  lastAttemptAt: string;
}

const serverScratchAttemptsStore = new Map<string, ScratchAttemptRecord>();

const DEFAULT_PAID_PASSCODE_SHA256 = '07b80bf583990db6a90c3c773cb800f4e41defdcb83bca315e4c695d770086e4';

function verifyPaidScratchPasscode(input: unknown): boolean {
  if (typeof input !== 'string' || !input) return false;
  const envPass = process.env.SCRATCH_PAID_PASSCODE;
  const expectedHex =
    envPass && envPass.length > 0
      ? crypto.createHash('sha256').update(envPass).digest('hex')
      : DEFAULT_PAID_PASSCODE_SHA256;
  const actualHex = crypto.createHash('sha256').update(input).digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(actualHex, 'hex'), Buffer.from(expectedHex, 'hex'));
  } catch {
    return false;
  }
}

function getTodayDateKeyIST(): string {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

function isSundayIST(): boolean {
  try {
    const weekday = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Kolkata',
      weekday: 'short'
    }).format(new Date());
    return weekday === 'Sun';
  } catch {
    return new Date().getDay() === 0;
  }
}

function getDailyScratchMaxAttemptsIST(): number {
  return isSundayIST() ? 4 : 3;
}

function getSecondsUntilMidnightIST(): number {
  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Kolkata',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
      hour12: false
    });
    const parts = formatter.formatToParts(new Date());
    const hour = Number(parts.find((p) => p.type === 'hour')?.value || 0);
    const minute = Number(parts.find((p) => p.type === 'minute')?.value || 0);
    const second = Number(parts.find((p) => p.type === 'second')?.value || 0);
    const passed = (hour % 24) * 3600 + minute * 60 + second;
    return Math.max(0, 86400 - passed);
  } catch {
    return 3600 * 6;
  }
}

function normalizeUserIdentifier(rawPhoneOrId?: any, fallbackIp?: any): string {
  if (rawPhoneOrId && typeof rawPhoneOrId === 'string') {
    const digits = rawPhoneOrId.replace(/[^0-9]/g, '');
    if (digits.length >= 10) return digits.slice(-10);
    const clean = rawPhoneOrId.replace(/[^a-zA-Z0-9_-]/g, '').trim();
    if (clean.length > 0) return clean;
  }
  if (fallbackIp && typeof fallbackIp === 'string') {
    const cleanIp = fallbackIp.replace(/[^a-zA-Z0-9]/g, '');
    return `ip_${cleanIp || 'unknown'}`;
  }
  return 'guest_user';
}

function saveScratchAttemptsStoreToFile() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const arr = Array.from(serverScratchAttemptsStore.values());
    fs.writeFileSync(SCRATCH_ATTEMPTS_FILE, JSON.stringify(arr, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to save scratch attempts store to file:', err);
  }
}

function loadScratchAttemptsFromFile() {
  try {
    if (fs.existsSync(SCRATCH_ATTEMPTS_FILE)) {
      const raw = fs.readFileSync(SCRATCH_ATTEMPTS_FILE, 'utf-8');
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) {
        for (const item of arr) {
          if (item && item.id) {
            serverScratchAttemptsStore.set(item.id, item);
          }
        }
        console.log(`[SCRATCH ATTEMPTS] Loaded ${serverScratchAttemptsStore.size} scratch attempt records from ${SCRATCH_ATTEMPTS_FILE}`);
      }
    }
  } catch (err) {
    console.warn('Could not read scratch attempts store from file:', err);
  }
}

loadScratchAttemptsFromFile();

// 1. Get daily scratch limit status for a user
app.get('/api/scratch/daily-status', (req, res) => {
  try {
    const rawId = req.query.identifier || req.query.phone || req.query.whatsappNumber || req.query.userId;
    const clientIp = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    const identifier = normalizeUserIdentifier(rawId, clientIp);
    const date = getTodayDateKeyIST();
    const baseDailyAttempts = getDailyScratchMaxAttemptsIST();
    const isSun = isSundayIST();
    const storeKey = `${identifier}#${date}`;
    const record = serverScratchAttemptsStore.get(storeKey);
    const paidExtraCredits = record?.paidExtraCredits || 0;
    const maxDailyAttempts = baseDailyAttempts + paidExtraCredits;
    const attemptsToday = record?.attemptsCount || 0;
    const remainingAttempts = Math.max(0, maxDailyAttempts - attemptsToday);
    const isLimitReached = attemptsToday >= maxDailyAttempts;
    const resetsInSeconds = getSecondsUntilMidnightIST();

    res.json({
      success: true,
      identifier,
      date,
      isSunday: isSun,
      attemptsToday,
      baseDailyAttempts,
      paidExtraCredits,
      maxDailyAttempts,
      remainingAttempts,
      isLimitReached,
      resetsInSeconds,
      message: isLimitReached
        ? `Daily scratch limit reached (${attemptsToday}/${maxDailyAttempts}). Pay ₹2 to unlock 1 extra scratch card.`
        : `${attemptsToday} of ${maxDailyAttempts} scratch attempts used today (${remainingAttempts} remaining).`,
      tamilMessage: isLimitReached
        ? `இன்றைய ஸ்கிராட்ச் வரம்பு முடிந்தது (${attemptsToday}/${maxDailyAttempts}). ₹2 செலுத்தி 1 கூடுதல் ஸ்கிராட்ச் கார்டு பெறலாம்.`
        : `இன்று ${attemptsToday}/${maxDailyAttempts} முறை பயன்படுத்தப்பட்டது (${remainingAttempts} வாய்ப்புகள் மீதமுள்ளன).`
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 2. Pre-verify whether user is allowed to scratch (returns 429 if limit reached)
app.post('/api/scratch/verify-attempt', (req, res) => {
  try {
    const { identifier: rawId, phone, whatsappNumber, billNumber } = req.body;
    const clientIp = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    const identifier = normalizeUserIdentifier(rawId || phone || whatsappNumber, clientIp);
    const date = getTodayDateKeyIST();
    const storeKey = `${identifier}#${date}`;
    const record = serverScratchAttemptsStore.get(storeKey);
    const baseDailyAttempts = getDailyScratchMaxAttemptsIST();
    const paidExtraCredits = record?.paidExtraCredits || 0;
    const maxDailyAttempts = baseDailyAttempts + paidExtraCredits;
    const attemptsToday = record?.attemptsCount || 0;

    // MINIMUM BILL NUMBER CHECK (>= 67800) & STRICT 1-BILL = 1-TIME CHECK
    const rawBill = billNumber ? String(billNumber).trim() : '';
    if (rawBill.length > 0) {
      const minBillCheck = validateMinimumBillNumberOnServer(rawBill);
      if (!minBillCheck.isValid) {
        return res.status(400).json({
          success: false,
          allowed: false,
          isInvalidBillNumber: true,
          error: minBillCheck.error,
          tamilError: minBillCheck.tamilError,
          attemptsToday,
          baseDailyAttempts,
          paidExtraCredits,
          maxDailyAttempts,
          remainingAttempts: Math.max(0, maxDailyAttempts - attemptsToday),
          isLimitReached: attemptsToday >= maxDailyAttempts
        });
      }
      const existingBill = findRedeemedBillOnServer(rawBill);
      if (existingBill) {
        const srcLabel = getBillSourceLabel(existingBill.source);
        return res.status(409).json({
          success: false,
          allowed: false,
          isBillAlreadyUsed: true,
          usedIn: existingBill.source || 'scratch_win',
          error: `Bill #${existingBill.billNumber} was already used in ${srcLabel}. One bill can strictly be used only once!`,
          tamilError: `பில் எண் #${existingBill.billNumber} ஏற்கனவே ${srcLabel}-ல் பயன்படுத்தப்பட்டுவிட்டது! ஒரு பில் ஒரு முறை மட்டுமே பயன்படுத்த முடியும்.`,
          attemptsToday,
          baseDailyAttempts,
          paidExtraCredits,
          maxDailyAttempts,
          remainingAttempts: Math.max(0, maxDailyAttempts - attemptsToday),
          isLimitReached: attemptsToday >= maxDailyAttempts
        });
      }
    }

    if (attemptsToday >= maxDailyAttempts) {
      return res.status(429).json({
        success: false,
        allowed: false,
        error: `Daily scratch limit reached (${attemptsToday}/${maxDailyAttempts} used today). Pay ₹2 to unlock 1 extra scratch card!`,
        tamilError: `இன்றைய ஸ்கிராட்ச் வரம்பு முடிந்தது (${attemptsToday}/${maxDailyAttempts}). ₹2 செலுத்தி 1 கூடுதல் ஸ்கிராட்ச் பெறலாம்.`,
        attemptsToday,
        baseDailyAttempts,
        paidExtraCredits,
        maxDailyAttempts,
        remainingAttempts: 0,
        isLimitReached: true,
        resetsInSeconds: getSecondsUntilMidnightIST()
      });
    }

    res.json({
      success: true,
      allowed: true,
      identifier,
      date,
      attemptsToday,
      baseDailyAttempts,
      paidExtraCredits,
      maxDailyAttempts,
      remainingAttempts: maxDailyAttempts - attemptsToday,
      isLimitReached: false
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 2b. Unlock 1 extra scratch card for ₹2 after verifying staff/payment password server-side
app.post('/api/scratch/unlock-paid-attempt', (req, res) => {
  try {
    const { identifier: rawId, phone, whatsappNumber, password } = req.body || {};
    if (!verifyPaidScratchPasscode(password)) {
      return res.status(401).json({
        success: false,
        error: 'Incorrect password. Please enter the valid verification password.',
        tamilError: 'தவறான கடவுச்சொல்! சரியான கடவுச்சொல்லை உள்ளிடவும்.'
      });
    }

    const clientIp = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    const identifier = normalizeUserIdentifier(rawId || phone || whatsappNumber, clientIp);
    const date = getTodayDateKeyIST();
    const storeKey = `${identifier}#${date}`;
    const now = new Date().toISOString();

    let record = serverScratchAttemptsStore.get(storeKey);
    if (!record) {
      record = {
        id: storeKey,
        identifier,
        date,
        attemptsCount: 0,
        paidExtraCredits: 1,
        paidTransactions: [{ amount: 2, unlockedAt: now }],
        timestamps: [],
        billNumbers: [],
        lastAttemptAt: now
      };
    } else {
      record.paidExtraCredits = (record.paidExtraCredits || 0) + 1;
      if (!Array.isArray(record.paidTransactions)) record.paidTransactions = [];
      record.paidTransactions.push({ amount: 2, unlockedAt: now });
    }

    serverScratchAttemptsStore.set(storeKey, record);
    saveScratchAttemptsStoreToFile();

    const baseDailyAttempts = getDailyScratchMaxAttemptsIST();
    const paidExtraCredits = record.paidExtraCredits || 0;
    const maxDailyAttempts = baseDailyAttempts + paidExtraCredits;
    const attemptsToday = record.attemptsCount || 0;
    const remainingAttempts = Math.max(0, maxDailyAttempts - attemptsToday);

    res.json({
      success: true,
      unlocked: true,
      identifier,
      date,
      isSunday: isSundayIST(),
      attemptsToday,
      baseDailyAttempts,
      paidExtraCredits,
      maxDailyAttempts,
      remainingAttempts,
      isLimitReached: attemptsToday >= maxDailyAttempts,
      message: '₹2 payment verified! 1 extra scratch card unlocked.',
      tamilMessage: '₹2 கட்டணம் சரிபார்க்கப்பட்டது! 1 கூடுதல் ஸ்கிராட்ச் கார்டு திறக்கப்பட்டது.'
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 3. Atomically record a scratch attempt with strict limit & 1-bill-1-time enforcement
app.post('/api/scratch/record-attempt', (req, res) => {
  try {
    const { identifier: rawId, phone, whatsappNumber, billNumber, billAmount, prizeId } = req.body;
    const clientIp = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    const identifier = normalizeUserIdentifier(rawId || phone || whatsappNumber, clientIp);
    const date = getTodayDateKeyIST();
    const storeKey = `${identifier}#${date}`;
    let record = serverScratchAttemptsStore.get(storeKey);
    const baseDailyAttempts = getDailyScratchMaxAttemptsIST();
    const paidExtraCredits = record?.paidExtraCredits || 0;
    const maxDailyAttempts = baseDailyAttempts + paidExtraCredits;
    const currentCount = record?.attemptsCount || 0;

    // STRICT SERVER-SIDE ENFORCEMENT: Mon-Sat 3/day, Sunday 4/day (+ any ₹2 paid extra credits)
    if (currentCount >= maxDailyAttempts) {
      console.warn(`[SCRATCH ABUSE BLOCKED] User ${identifier} exceeded ${maxDailyAttempts} daily attempts on ${date}. Current: ${currentCount}`);
      return res.status(429).json({
        success: false,
        error: `Daily scratch limit reached (${currentCount}/${maxDailyAttempts} used today). Pay ₹2 to unlock 1 extra scratch card!`,
        tamilError: `இன்றைய ஸ்கிராட்ச் வரம்பு முடிந்தது (${currentCount}/${maxDailyAttempts}). ₹2 செலுத்தி 1 கூடுதல் ஸ்கிராட்ச் பெறலாம்.`,
        attemptsToday: currentCount,
        baseDailyAttempts,
        paidExtraCredits,
        maxDailyAttempts,
        remainingAttempts: 0,
        isLimitReached: true,
        resetsInSeconds: getSecondsUntilMidnightIST()
      });
    }

    const now = new Date().toISOString();
    const cleanBill = billNumber ? String(billNumber).trim().toUpperCase() : '';

    // Minimum bill number (>= 67800) & Strict 1-bill-1-time check on server
    let existingSameSessionScratch: any = null;
    if (cleanBill.length > 0) {
      const minBillCheck = validateMinimumBillNumberOnServer(cleanBill);
      if (!minBillCheck.isValid) {
        return res.status(400).json({
          success: false,
          isInvalidBillNumber: true,
          error: minBillCheck.error,
          tamilError: minBillCheck.tamilError
        });
      }
      const existingBill = findRedeemedBillOnServer(cleanBill);
      if (existingBill) {
        const existingSource = existingBill.source || 'scratch_win';
        const recordedTime = Date.parse(existingBill.recordedAt || existingBill.redeemedAt || '') || 0;
        const isJustRecordedBySameScratch =
          existingSource === 'scratch_win' &&
          recordedTime > 0 &&
          Date.now() - recordedTime < 15000 &&
          (!record || !record.billNumbers.includes(cleanBill));

        if (!isJustRecordedBySameScratch) {
          const srcLabel = getBillSourceLabel(existingSource);
          return res.status(409).json({
            success: false,
            isBillAlreadyUsed: true,
            usedIn: existingSource,
            error: `Bill #${existingBill.billNumber} was already used in ${srcLabel}. One bill can strictly be used only once!`,
            tamilError: `பில் எண் #${existingBill.billNumber} ஏற்கனவே ${srcLabel}-ல் பயன்படுத்தப்பட்டுவிட்டது! ஒரு பில் ஒரு முறை மட்டுமே பயன்படுத்த முடியும்.`
          });
        }
        existingSameSessionScratch = existingBill;
      }
    }

    if (!record) {
      record = {
        id: storeKey,
        identifier,
        date,
        attemptsCount: 1,
        timestamps: [now],
        billNumbers: cleanBill ? [cleanBill] : [],
        lastAttemptAt: now
      };
    } else {
      record.attemptsCount += 1;
      record.timestamps.push(now);
      if (cleanBill && !record.billNumbers.includes(cleanBill)) {
        record.billNumbers.push(cleanBill);
      }
      record.lastAttemptAt = now;
    }

    serverScratchAttemptsStore.set(storeKey, record);
    saveScratchAttemptsStoreToFile();

    // Also lock the bill globally immediately so it cannot be reused in Bill to Win or other options
    if (cleanBill.length >= 3 && !existingSameSessionScratch) {
      const billKey = normalizeBillKey(cleanBill);
      serverRedeemedBillsStore.set(billKey, {
        billNumber: cleanBill,
        billAmount: Number(billAmount) || 0,
        redeemedAt: now,
        recordedAt: now,
        claimed: false,
        customerPhone: String(rawId || phone || whatsappNumber || ''),
        source: 'scratch_win',
        prize: {
          id: prizeId || 'scratch-attempt',
          name: 'Scratch & Win',
          category: 'Scratch Card'
        }
      });
      saveRedeemedBillsToFile();
    }

    console.log(`[SCRATCH ATTEMPT] Recorded attempt ${record.attemptsCount}/${maxDailyAttempts} for user "${identifier}" on ${date}. Bill: ${cleanBill || 'N/A'}`);

    res.json({
      success: true,
      attemptsToday: record.attemptsCount,
      baseDailyAttempts,
      paidExtraCredits,
      maxDailyAttempts,
      remainingAttempts: Math.max(0, maxDailyAttempts - record.attemptsCount),
      isLimitReached: record.attemptsCount >= maxDailyAttempts,
      message: `Scratch attempt ${record.attemptsCount} of ${maxDailyAttempts} recorded successfully.`
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 4. Reset scratch attempts (Admin / Testing override)
app.post('/api/scratch/reset-attempts', (req, res) => {
  try {
    const { identifier: rawId, phone, all } = req.body;
    if (all === true) {
      serverScratchAttemptsStore.clear();
      saveScratchAttemptsStoreToFile();
      console.log('[SCRATCH ATTEMPTS] All daily scratch attempts cleared by admin.');
      return res.json({ success: true, message: 'All daily scratch attempts reset.' });
    }
    const clientIp = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    const identifier = normalizeUserIdentifier(rawId || phone, clientIp);
    const date = getTodayDateKeyIST();
    const storeKey = `${identifier}#${date}`;
    serverScratchAttemptsStore.delete(storeKey);
    saveScratchAttemptsStoreToFile();
    console.log(`[SCRATCH ATTEMPTS] Reset daily attempts for user ${identifier} on ${date}.`);
    res.json({ success: true, message: `Daily attempts reset for user ${identifier} on ${date}.` });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ==================== 1 BILL = 1 TIME REDEEMED BILLS STORE ====================
// "1 bill one time mattum dhaan work aganum"
const REDEEMED_BILLS_FILE = path.join(process.cwd(), 'data', 'redeemed_bills.json');
const serverRedeemedBillsStore = new Map<string, any>();
const MIN_BILL_NUMBER = 67800;

function validateMinimumBillNumberOnServer(rawBill: string): {
  isValid: boolean;
  error?: string;
  tamilError?: string;
} {
  const digits = String(rawBill || '').trim().replace(/\D/g, '');
  if (!digits) {
    return {
      isValid: false,
      error: `Bill number must be ${MIN_BILL_NUMBER} or above.`,
      tamilError: `பில் எண் ${MIN_BILL_NUMBER} அல்லது அதற்கு மேல் இருக்க வேண்டும் (Bill number must be ${MIN_BILL_NUMBER} or above).`
    };
  }
  const num = parseInt(digits, 10);
  if (isNaN(num) || num < MIN_BILL_NUMBER) {
    return {
      isValid: false,
      error: `Bill number must be ${MIN_BILL_NUMBER} or above (Entered: ${digits}).`,
      tamilError: `பில் எண் ${MIN_BILL_NUMBER} அல்லது அதற்கு மேல் இருக்க வேண்டும் (Bill number must be ${MIN_BILL_NUMBER} or above. Entered: ${digits}).`
    };
  }
  return { isValid: true };
}

function normalizeBillKey(str: string): string {
  return String(str || '').trim().toUpperCase().replace(/[\s\-_]/g, '');
}

function getBillSourceLabel(source?: string): string {
  switch (source) {
    case 'bill_to_win':
      return 'Bill to Win';
    case 'bill_to_points':
      return 'Bill to Points';
    case 'cash_voucher':
      return 'Cash Voucher';
    case 'scratch_win':
    default:
      return 'Scratch Card';
  }
}

function findRedeemedBillOnServer(rawBill: string): any | undefined {
  if (!rawBill || !rawBill.trim()) return undefined;
  const cleanKey = normalizeBillKey(rawBill);
  const exact = serverRedeemedBillsStore.get(cleanKey);
  if (exact) return exact;

  const stripSSInput = cleanKey.replace(/^SS/, '');
  const digitsInput = cleanKey.replace(/\D/g, '');

  for (const [k, v] of serverRedeemedBillsStore.entries()) {
    if (k === cleanKey) return v;
    const stripSSExisting = k.replace(/^SS/, '');
    if (stripSSInput && stripSSExisting && stripSSInput.length >= 3 && stripSSInput === stripSSExisting) {
      return v;
    }
    const itemDigits = k.replace(/\D/g, '');
    if (digitsInput.length >= 5 && itemDigits === digitsInput) {
      return v;
    }
  }
  return undefined;
}

function loadRedeemedBillsFromFile() {
  try {
    if (fs.existsSync(REDEEMED_BILLS_FILE)) {
      const raw = fs.readFileSync(REDEEMED_BILLS_FILE, 'utf-8');
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) {
        for (const item of arr) {
          if (item && item.billNumber) {
            const key = normalizeBillKey(item.billNumber);
            serverRedeemedBillsStore.set(key, item);
          }
        }
        console.log(`[REDEEMED BILLS] Loaded ${serverRedeemedBillsStore.size} redeemed bills from file.`);
      }
    }
  } catch (err) {
    console.warn('Error loading redeemed bills from file:', err);
  }
}

function saveRedeemedBillsToFile() {
  try {
    const dir = path.dirname(REDEEMED_BILLS_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const list = Array.from(serverRedeemedBillsStore.values());
    fs.writeFileSync(REDEEMED_BILLS_FILE, JSON.stringify(list, null, 2));
  } catch (err) {
    console.warn('Error saving redeemed bills to file:', err);
  }
}

loadRedeemedBillsFromFile();

// Check if bill was already redeemed across ANY option (Scratch Card, Bill to Win, Bill to Points, Cash Vouchers)
app.get('/api/bills/check-redeemed', (req, res) => {
  try {
    const rawBill = String(req.query.billNumber || '').trim();
    if (!rawBill) {
      return res.json({ isRedeemed: false });
    }

    const found = findRedeemedBillOnServer(rawBill);
    if (found) {
      const sourceLabel = getBillSourceLabel(found.source);
      const usedDate = found.redeemedAt ? new Date(found.redeemedAt).toLocaleDateString() : '';
      return res.json({
        isRedeemed: true,
        source: found.source || 'scratch_win',
        message: `Bill #${found.billNumber} has already been used in ${sourceLabel}${usedDate ? ` on ${usedDate}` : ''}. One bill can strictly be used only once across Scratch Card and Bill to Win.`,
        tamilMessage: `பில் எண் #${found.billNumber} ஏற்கனவே ${sourceLabel}-ல் பயன்படுத்தப்பட்டுவிட்டது! ஒரு பில் ஒரு முறை மட்டுமே பயன்படுத்த முடியும்.`,
        details: found
      });
    }

    return res.json({ isRedeemed: false });
  } catch (err: any) {
    res.status(500).json({ isRedeemed: false, error: err.message });
  }
});

// Record a redeemed bill permanently across ALL options (1 bill = 1 time globally)
app.post('/api/bills/record-redeemed', (req, res) => {
  try {
    const bill = req.body;
    if (!bill || !bill.billNumber) {
      return res.status(400).json({ error: 'billNumber is required' });
    }

    const incomingSource = bill.source || 'scratch_win';
    if (incomingSource === 'scratch_win' || incomingSource === 'bill_to_win') {
      const minBillCheck = validateMinimumBillNumberOnServer(bill.billNumber);
      if (!minBillCheck.isValid) {
        return res.status(400).json({
          success: false,
          isInvalidBillNumber: true,
          error: minBillCheck.error,
          tamilError: minBillCheck.tamilError
        });
      }
    }
    const existing = findRedeemedBillOnServer(bill.billNumber);
    if (existing) {
      const existingSource = existing.source || 'scratch_win';
      // Allow finalizing a pending scratch_win attempt from revealed -> claimed
      const isSameScratchFinalize =
        existingSource === 'scratch_win' &&
        incomingSource === 'scratch_win' &&
        existing.claimed === false &&
        bill.claimed === true;

      if (!isSameScratchFinalize) {
        const sourceLabel = getBillSourceLabel(existingSource);
        return res.status(409).json({
          success: false,
          isRedeemed: true,
          source: existingSource,
          error: `Bill #${existing.billNumber} has already been used in ${sourceLabel}. One bill can strictly be used only once.`,
          tamilError: `பில் எண் #${existing.billNumber} ஏற்கனவே ${sourceLabel}-ல் பயன்படுத்தப்பட்டுவிட்டது! ஒரு பில் ஒரு முறை மட்டுமே பயன்படுத்த முடியும்.`,
          details: existing
        });
      }
    }

    const cleanKey = normalizeBillKey(bill.billNumber);
    serverRedeemedBillsStore.set(cleanKey, {
      ...bill,
      billNumber: String(bill.billNumber).trim().toUpperCase(),
      source: incomingSource,
      recordedAt: new Date().toISOString()
    });
    saveRedeemedBillsToFile();
    console.log(`[REDEEMED BILL] Recorded bill #${bill.billNumber} (${incomingSource}) permanently. Total: ${serverRedeemedBillsStore.size}`);
    res.json({ success: true, message: 'Bill recorded permanently.' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// List all redeemed bills
app.get('/api/bills/list-redeemed', (req, res) => {
  try {
    const list = Array.from(serverRedeemedBillsStore.values());
    res.json(list);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ==================== REAL-TIME PUSH NOTIFICATIONS & SSE STREAM ====================
export interface ServerPushNotification {
  id: string;
  title: string;
  message: string;
  type: string;
  target: 'all' | 'admin' | 'customer';
  targetPhone?: string;
  actionUrl?: string;
  createdAt: number;
}

const serverNotificationsQueue: ServerPushNotification[] = [];
const sseClients: Set<express.Response> = new Set();

function broadcastServerNotification(notif: ServerPushNotification) {
  serverNotificationsQueue.unshift(notif);
  if (serverNotificationsQueue.length > 100) {
    serverNotificationsQueue.pop();
  }

  const payload = `data: ${JSON.stringify(notif)}\n\n`;
  for (const client of sseClients) {
    try {
      client.write(payload);
    } catch {
      sseClients.delete(client);
    }
  }
}

// SSE Real-time Notification Stream (used by Admin Panel & Customer App for live push updates)
app.get('/api/notifications/stream', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  if (res.flushHeaders) res.flushHeaders();

  sseClients.add(res);

  // Send initial handshake
  res.write(`data: ${JSON.stringify({ type: 'CONNECTED', message: 'Live push stream active', timestamp: Date.now() })}\n\n`);

  req.on('close', () => {
    sseClients.delete(res);
  });
});

// Pending Notifications API (polled by Service Worker even when app is closed in background)
app.get('/api/notifications/pending', (req, res) => {
  const { target, since } = req.query;
  const sinceTime = since ? Number(since) : (Date.now() - 24 * 60 * 60 * 1000);
  const matching = serverNotificationsQueue.filter((n) => {
    const isNew = n.createdAt > sinceTime;
    const isTarget = !target || target === 'all' || n.target === 'all' || n.target === target;
    return isNew && isTarget;
  });
  res.json(matching);
});

// GET push broadcast delivery reports history
app.get('/api/notifications/reports', (req, res) => {
  res.json(pushReportsStore);
});

// Broadcast Push Notification API (awaits real Web Push delivery & stores full recipient report)
app.post('/api/notifications/send', async (req, res) => {
  const {
    title,
    message,
    type = 'general',
    target = 'all',
    targetPhone,
    actionUrl,
    sentBy = 'Admin',
    knownSubscribers = []
  } = req.body;

  if (!title || !message) {
    return res.status(400).json({ error: 'Title and message are required' });
  }

  const cleanTargetPhone =
    targetPhone && targetPhone !== 'all' ? normalizePhone10Server(targetPhone) : '';
  const nowIso = new Date().toISOString();
  const notifId = `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  const notif: ServerPushNotification = {
    id: notifId,
    title: String(title).trim(),
    message: String(message).trim(),
    type,
    target: cleanTargetPhone ? 'customer' : target,
    targetPhone: cleanTargetPhone || undefined,
    actionUrl: actionUrl || '/',
    createdAt: Date.now()
  };

  broadcastServerNotification(notif);

  // Merge server store subscribers + any Firestore/local subscribers provided by Admin client
  const targetMap = new Map<string, PushSubscriberRecord>();
  for (const sub of subscribersStore.values()) {
    if (sub.permission === 'denied') continue;
    const phone = normalizePhone10Server(sub.phone);
    const key = phone ? `phone:${phone}` : `dev:${sub.id}`;
    const existing = targetMap.get(key);
    if (!existing) {
      targetMap.set(key, { ...sub, phone: phone || undefined });
    } else if (sub.pushSubscription && !existing.pushSubscription) {
      targetMap.set(key, { ...existing, pushSubscription: sub.pushSubscription });
    }
  }

  if (Array.isArray(knownSubscribers)) {
    knownSubscribers.forEach((ks: any) => {
      if (!ks || ks.permission === 'denied') return;
      const phone = normalizePhone10Server(ks.phone);
      const id = String(ks.id || (phone ? `sub-cust-${phone}` : `sub-dev-${Math.random().toString(36).slice(2, 6)}`));
      const key = phone ? `phone:${phone}` : `dev:${id}`;
      if (!targetMap.has(key)) {
        targetMap.set(key, {
          id,
          phone: phone || undefined,
          customerName: String(ks.customerName || (phone ? 'SS Member' : 'Web Visitor')),
          source: String(ks.source || 'firestore_sync'),
          permission: 'granted',
          status: 'active',
          deviceInfo: String(ks.deviceInfo || 'Mobile / Web'),
          optedInAt: String(ks.optedInAt || nowIso),
          lastActiveAt: String(ks.lastActiveAt || nowIso)
        });
      }
    });
  }

  const allAllowed = Array.from(targetMap.values());
  const targets = cleanTargetPhone
    ? allAllowed.filter((s) => normalizePhone10Server(s.phone) === cleanTargetPhone)
    : allAllowed;

  // If targeting a specific phone that isn't yet in the map, include a queued recipient row
  if (cleanTargetPhone && targets.length === 0) {
    targets.push({
      id: `sub-cust-${cleanTargetPhone}`,
      phone: cleanTargetPhone,
      customerName: 'Targeted Customer',
      source: 'direct_target',
      permission: 'granted',
      status: 'active',
      deviceInfo: 'Direct Phone Target',
      optedInAt: nowIso,
      lastActiveAt: nowIso
    });
  }

  const pushPayload = JSON.stringify({
    title: notif.title,
    body: notif.message,
    message: notif.message,
    type: notif.type,
    icon: '/pwa-192x192.png',
    badge: '/ss-super-market-logo.svg',
    actionUrl: notif.actionUrl || '/'
  });

  let expiredRemoved = false;

  const recipientResults = await Promise.all(
    targets.map(async (sub): Promise<PushDeliveryRecipient> => {
      const deliveredAt = new Date().toISOString();
      if (sub.pushSubscription && sub.pushSubscription.endpoint) {
        try {
          await webpush.sendNotification(sub.pushSubscription, pushPayload);
          return {
            id: sub.id,
            phone: sub.phone,
            customerName: sub.customerName || (sub.phone ? 'SS Member' : 'Web Visitor'),
            deviceInfo: sub.deviceInfo,
            channel: 'web_push',
            status: 'delivered',
            deliveredAt
          };
        } catch (err: any) {
          const code = err?.statusCode;
          if (code === 410 || code === 404) {
            subscribersStore.delete(sub.id);
            expiredRemoved = true;
          }
          return {
            id: sub.id,
            phone: sub.phone,
            customerName: sub.customerName || (sub.phone ? 'SS Member' : 'Web Visitor'),
            deviceInfo: sub.deviceInfo,
            channel: 'web_push',
            status: 'failed',
            error: code ? `HTTP ${code}: ${code === 410 ? 'Subscription expired' : err?.message || 'Push failed'}` : (err?.message || 'Web Push error'),
            deliveredAt
          };
        }
      }

      return {
        id: sub.id,
        phone: sub.phone,
        customerName: sub.customerName || (sub.phone ? 'SS Member' : 'Web Visitor'),
        deviceInfo: sub.deviceInfo,
        channel: 'in_app_queue',
        status: 'queued_in_app',
        deliveredAt
      };
    })
  );

  if (expiredRemoved) {
    saveSubscribersToFile();
  }

  const deliveredCount = recipientResults.filter((r) => r.status === 'delivered').length;
  const inAppQueuedCount = recipientResults.filter((r) => r.status === 'queued_in_app').length;
  const failedCount = recipientResults.filter((r) => r.status === 'failed').length;

  const report: PushBroadcastReport = {
    id: `rep-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: notif.title,
    message: notif.message,
    type: notif.type,
    actionUrl: notif.actionUrl || '/',
    targetType: cleanTargetPhone ? 'phone' : 'all',
    targetPhone: cleanTargetPhone || undefined,
    sentAt: nowIso,
    sentBy: String(sentBy || 'Admin'),
    totalAllowed: allAllowed.length,
    targetedCount: targets.length,
    deliveredCount,
    inAppQueuedCount,
    failedCount,
    recipients: recipientResults
  };

  pushReportsStore.unshift(report);
  if (pushReportsStore.length > 150) {
    pushReportsStore = pushReportsStore.slice(0, 150);
  }
  savePushReportsToFile();

  res.json({ success: true, notification: notif, report });
});

// Staff Registration / Save API
app.post('/api/staff/register', (req, res) => {
  try {
    const staff = req.body as StaffRecord;
    if (!staff || !staff.id || !staff.fullName) {
      return res.status(400).json({ error: 'Missing required staff fields' });
    }
    const cleanPhone = (staff.phone || '').replace(/[^0-9]/g, '');
    const cleanUsername = (staff.username || '').trim().toLowerCase() || cleanPhone;

    // Check if staff already exists in store by ID or phone
    const existing = serverStaffStore.get(staff.id) || Array.from(serverStaffStore.values()).find(
      (u) => (u.phone && cleanPhone && u.phone.replace(/[^0-9]/g, '') === cleanPhone) ||
             (u.username && cleanUsername && u.username.toLowerCase() === cleanUsername)
    );

    // CRITICAL: Once approved, staff accounts stay active until admin explicitly sets inactive!
    let finalStatus = staff.status || 'pending_approval';
    if (existing && existing.status === 'active' && staff.status !== 'inactive') {
      finalStatus = 'active';
    }

    const sanitizedStaff: StaffRecord = {
      ...(existing || {}),
      ...staff,
      username: cleanUsername,
      phone: cleanPhone || staff.phone,
      password: (staff.password || existing?.password || '').trim() || '1234',
      status: finalStatus
    };

    serverStaffStore.set(staff.id, sanitizedStaff);
    saveStaffStoreToFile();
    console.log(`Staff registered/saved: ${sanitizedStaff.fullName} (${sanitizedStaff.phone || sanitizedStaff.username}), status: ${sanitizedStaff.status}`);

    // Real-time Push Notification to Admin Panel for Staff Approval List if pending
    if (sanitizedStaff.status === 'pending_approval' && (!existing || existing.status !== 'active')) {
      broadcastServerNotification({
        id: `staff-reg-${Date.now()}`,
        title: '⏳ புதிய பணியாளர் பதிவு! (New Staff Approval Request)',
        message: `பணியாளர்: ${sanitizedStaff.fullName} (${sanitizedStaff.phone || sanitizedStaff.username}) பதிவு செய்துள்ளார். அட்மின் அனுமதி வழங்கவும்!`,
        type: 'staff_approval',
        target: 'admin',
        actionUrl: '/?tab=admin&subtab=approvals',
        createdAt: Date.now()
      });
    }

    res.json({ success: true, user: sanitizedStaff });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Registration failed' });
  }
});

// Search Product Images API (Google / DDG / OpenFoodFacts / Wikimedia Web Search)
app.get('/api/products/search-images', async (req, res) => {
  const query = String(req.query.q || '').trim();
  if (!query) {
    return res.json({ results: [] });
  }

  const results: Array<{ title: string; url: string; source: string; badge?: string }> = [];
  const addedUrls = new Set<string>();

  const addImage = (title: string, url: string, source: string, badge?: string) => {
    if (url && !addedUrls.has(url) && (url.startsWith('http://') || url.startsWith('https://'))) {
      results.push({ title, url, source, badge });
      addedUrls.add(url);
    }
  };

  // 1. DuckDuckGo Image Search (Indexes Google, Amazon, BigBasket, Flipkart Indian grocery packs)
  try {
    const cleanSearch = `${query} product pack india`;
    const tokenRes = await fetch(
      `https://duckduckgo.com/?q=${encodeURIComponent(cleanSearch)}&iax=images&ia=images`,
      {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
        },
        signal: AbortSignal.timeout(3500)
      }
    );

    if (tokenRes.ok) {
      const html = await tokenRes.text();
      const tokenMatch = html.match(/vqd=([\d-]+)&/) || html.match(/vqd=["']([\d-]+)["']/);
      if (tokenMatch && tokenMatch[1]) {
        const vqd = tokenMatch[1];
        const imgRes = await fetch(
          `https://duckduckgo.com/i.js?l=us-en&o=json&q=${encodeURIComponent(cleanSearch)}&vqd=${vqd}&f=,,,`,
          {
            headers: {
              'User-Agent':
                'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
            },
            signal: AbortSignal.timeout(4000)
          }
        );

        if (imgRes.ok) {
          const imgData = await imgRes.json();
          if (Array.isArray(imgData.results)) {
            for (const item of imgData.results.slice(0, 10)) {
              if (item.image) {
                addImage(item.title || query, item.image, 'Google / Web Search', 'Google Match');
              }
            }
          }
        }
      }
    }
  } catch (err) {
    // Non-fatal, try OpenFoodFacts and curated next
  }

  // 2. Open Food Facts Database Fallback
  try {
    const offUrl = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(query)}&search_simple=1&action=process&json=1&page_size=6`;
    const response = await fetch(offUrl, {
      headers: { 'User-Agent': 'SSSuperMarketApp/2.0 (contact@sssmart.in)' },
      signal: AbortSignal.timeout(3000)
    });

    if (response.ok) {
      const data = await response.json();
      if (Array.isArray(data.products)) {
        for (const p of data.products) {
          const img = p.image_front_url || p.image_url || p.image_front_small_url;
          if (img) {
            addImage(p.product_name || query, img, 'Open Food Facts Database', 'Product Pack');
          }
        }
      }
    }
  } catch {
    // Non-fatal
  }

  // 3. Wikimedia Commons Free Search (great for produce, spices, grains)
  if (results.length < 4) {
    try {
      const wikiUrl = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(query)}&gsrnamespace=6&gsrlimit=6&prop=imageinfo&iiprop=url|thumburl&iiurlwidth=500&format=json&origin=*`;
      const wikiRes = await fetch(wikiUrl, { signal: AbortSignal.timeout(2500) });
      if (wikiRes.ok) {
        const wikiData = await wikiRes.json();
        const pages = wikiData.query?.pages || {};
        for (const pid of Object.keys(pages)) {
          const ii = pages[pid]?.imageinfo?.[0];
          const img = ii?.thumburl || ii?.url;
          if (img) {
            addImage(pages[pid].title || query, img, 'Wikimedia Commons', 'High Quality');
          }
        }
      }
    } catch {
      // Non-fatal
    }
  }

  // 4. Curated Indian Supermarket items fallback if results are low
  if (results.length === 0) {
    const qLower = query.toLowerCase();
    const curatedMatches = [
      { key: 'salt', url: 'https://m.media-amazon.com/images/I/61l1aAE3moL._SL1000_.jpg', title: 'Tata Salt Vacuum Evaporated 1kg' },
      { key: 'chilli', url: 'https://thedesifood.com/media/Aachi-Chilli-Powder-500-g-1.webp', title: 'Aachi Chilli Powder 500g' },
      { key: 'butter', url: 'https://driftbasket.com/wp-content/uploads/2018/10/amul-butter-e1625312992422.jpg', title: 'Amul Pasteurised Butter 500g' },
      { key: 'toothpaste', url: 'https://m.media-amazon.com/images/I/61xD1+TYC1L._SL1000_.jpg', title: 'Colgate Strong Teeth Toothpaste' },
      { key: 'colgate', url: 'https://m.media-amazon.com/images/I/61xD1+TYC1L._SL1000_.jpg', title: 'Colgate Strong Teeth Toothpaste' },
      { key: 'oil', url: 'https://m.media-amazon.com/images/I/816gJXzYHmL._SL1500_.jpg', title: 'Fortune Sunlite Sunflower Oil 1L' },
      { key: 'sunflower', url: 'https://m.media-amazon.com/images/I/816gJXzYHmL._SL1500_.jpg', title: 'Fortune Sunlite Sunflower Oil 1L' },
      { key: 'rice', url: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=500&auto=format&fit=crop&q=80', title: 'Ponni Boiled Rice 5kg' },
      { key: 'dal', url: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=500&auto=format&fit=crop&q=80', title: 'Premium Toor Dal 1kg' },
      { key: 'tea', url: 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=500&auto=format&fit=crop&q=80', title: 'Brooke Bond Red Label Tea' },
      { key: 'onion', url: 'https://images.deliveryhero.io/image/product-information-management/636aa5550fedbada93d6b368.jpg', title: 'Fresh Red Onion 1kg' },
      { key: 'tomato', url: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=500&auto=format&fit=crop&q=80', title: 'Fresh Country Tomato 1kg' }
    ];
    for (const c of curatedMatches) {
      if (qLower.includes(c.key)) {
        addImage(c.title, c.url, 'Supermarket Verified Pack', 'Verified');
      }
    }
  }

  res.json({ results: results.slice(0, 10) });
});

// English to Tamil Auto-Translation API (Google Translate + MyMemory Fallback)
app.get('/api/translate', async (req, res) => {
  const text = String(req.query.q || req.query.text || '').trim();
  if (!text) {
    return res.json({ translated: '' });
  }

  // 1. Google Translate API (Primary)
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=ta&dt=t&q=${encodeURIComponent(text)}`;
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      },
      signal: AbortSignal.timeout(3000)
    });
    if (response.ok) {
      const data = await response.json();
      if (Array.isArray(data) && Array.isArray(data[0])) {
        const translated = data[0].map((s: any) => s[0]).join('').trim();
        if (translated && /[\u0B80-\u0BFF]/.test(translated)) {
          return res.json({ translated });
        }
      }
    }
  } catch (err) {
    // Non-fatal, try fallback
  }

  // 2. MyMemory Translation Fallback
  try {
    const fallbackUrl = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=en|ta`;
    const response = await fetch(fallbackUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0'
      },
      signal: AbortSignal.timeout(3500)
    });
    if (response.ok) {
      const data = await response.json();
      const translated = data?.responseData?.translatedText;
      if (translated && typeof translated === 'string' && /[\u0B80-\u0BFF]/.test(translated)) {
        return res.json({ translated: translated.trim() });
      }
    }
  } catch (err) {
    // Non-fatal
  }

  res.json({ translated: '' });
});

// ==================== LIFELONG PRODUCT CATALOG API ====================
// "Staff add panuraah items elamaa admin aprovel theva illaa one time upload panunathuu life long athulaa irukanum"

// 1. Get all products (lifelong persistent store across all devices)
app.get('/api/products', (req, res) => {
  const products = Array.from(serverProductStore.values()).filter(
    (p) => p && p.id && !p.id.startsWith('test-') && (!p.description || p.description.length < 3000)
  );
  res.json({ products });
});

// 2. Add product (Direct Instant Live Upload by Staff or Admin - No Admin Approval Required)
app.post('/api/products/add', (req, res) => {
  const product = req.body;
  if (!product || !product.id || !product.name || product.id.startsWith('test-')) {
    return res.status(400).json({ error: 'Valid product with id and name is required' });
  }

  const record = {
    ...product,
    createdAt: product.createdAt || new Date().toISOString()
  };

  serverProductStore.set(record.id, record);
  saveProductStoreToFile();
  console.log(`[LIFELONG CATALOG] Product uploaded & live: "${record.name}" (${record.id}). Saved permanently to server file.`);
  res.json({ success: true, product: record });
});

// 3. Batch sync products (seeds or synchronizes entire catalog)
app.post('/api/products/sync', (req, res) => {
  const { products } = req.body;
  if (Array.isArray(products)) {
    let newCount = 0;
    for (const p of products) {
      if (p && p.id && !p.id.startsWith('test-') && (!p.description || p.description.length < 3000)) {
        if (!serverProductStore.has(p.id)) {
          newCount++;
        }
        serverProductStore.set(p.id, p);
      }
    }
    if (newCount > 0) {
      saveProductStoreToFile();
    }
  }
  res.json({ success: true, count: serverProductStore.size });
});

// 4. Update existing product
app.post('/api/products/update', (req, res) => {
  const { id, updates } = req.body;
  if (!id || !updates) {
    return res.status(400).json({ error: 'id and updates required' });
  }

  const existing = serverProductStore.get(id);
  if (existing) {
    const updated = { ...existing, ...updates };
    serverProductStore.set(id, updated);
    saveProductStoreToFile();
    return res.json({ success: true, product: updated });
  }
  res.status(404).json({ error: 'Product not found' });
});

// 5. Delete product
app.post('/api/products/delete', (req, res) => {
  const { id } = req.body;
  if (id && serverProductStore.has(id)) {
    serverProductStore.delete(id);
    saveProductStoreToFile();
    return res.json({ success: true });
  }
  res.status(404).json({ error: 'Product not found' });
});

// Staff List API (returns all staff with live status for real-time sync, redacting super admin password)
app.get('/api/staff/all', (req, res) => {
  res.json(Array.from(serverStaffStore.values()).map(sanitizeStaffForResponse));
});

// Staff Approval API (approves staff by ID, phone, username, or direct staff payload)
app.post('/api/staff/approve', (req, res) => {
  const { id, role, permissions, adminUsername, staffUser } = req.body;

  // If complete staff object is provided from client
  if (staffUser && staffUser.id) {
    const activeStaff: StaffRecord = {
      ...staffUser,
      status: 'active',
      role: role || staffUser.role || 'billing_staff',
      permissions: permissions || staffUser.permissions || ['pos', 'bills', 'tasks'],
      approvedAt: staffUser.approvedAt || new Date().toISOString(),
      approvedBy: adminUsername || staffUser.approvedBy || 'admin'
    };
    serverStaffStore.set(activeStaff.id, activeStaff);
    saveStaffStoreToFile();
    console.log(`Staff approved with full payload: ${activeStaff.fullName} (${activeStaff.id}) by ${activeStaff.approvedBy}`);
    return res.json({ success: true, user: activeStaff });
  }

  // Find existing staff by id, phone, or username
  let targetId = id;
  let staff = serverStaffStore.get(targetId);

  if (!staff && id) {
    const cleanSearch = String(id).trim().toLowerCase();
    const cleanSearchDigits = cleanSearch.replace(/[^0-9]/g, '');
    for (const [key, record] of serverStaffStore.entries()) {
      const p = (record.phone || '').replace(/[^0-9]/g, '');
      const un = (record.username || '').toLowerCase();
      if (
        key.toLowerCase() === cleanSearch ||
        un === cleanSearch ||
        (cleanSearchDigits.length >= 7 && p.endsWith(cleanSearchDigits.slice(-10)))
      ) {
        staff = record;
        targetId = key;
        break;
      }
    }
  }

  if (!staff) {
    // If not found in store, create optimistic active record if id has phone
    const cleanDigits = String(id || '').replace(/[^0-9]/g, '');
    if (cleanDigits.length >= 10) {
      const newActive: StaffRecord = {
        id: String(id),
        username: cleanDigits,
        phone: cleanDigits,
        password: '1234',
        fullName: 'Approved Staff Member',
        role: role || 'billing_staff',
        permissions: permissions || ['pos', 'bills', 'tasks'],
        status: 'active',
        createdAt: new Date().toISOString(),
        approvedAt: new Date().toISOString(),
        approvedBy: adminUsername || 'admin'
      };
      serverStaffStore.set(newActive.id, newActive);
      saveStaffStoreToFile();
      return res.json({ success: true, user: newActive });
    }
    return res.status(404).json({ error: 'Staff record not found' });
  }

  staff.status = 'active';
  if (role) staff.role = role;
  if (permissions) staff.permissions = permissions;
  staff.approvedAt = new Date().toISOString();
  staff.approvedBy = adminUsername || 'admin';
  serverStaffStore.set(targetId, staff);
  saveStaffStoreToFile();
  console.log(`Staff approved: ${staff.fullName} (${staff.id}) by ${staff.approvedBy}`);
  res.json({ success: true, user: staff });
});

// Staff Reject API
app.post('/api/staff/reject', (req, res) => {
  const { id } = req.body;
  if (id && serverStaffStore.has(id)) {
    serverStaffStore.delete(id);
    saveStaffStoreToFile();
  } else if (id) {
    const clean = String(id).toLowerCase();
    for (const [key, record] of serverStaffStore.entries()) {
      if (key.toLowerCase() === clean || (record.username || '').toLowerCase() === clean) {
        serverStaffStore.delete(key);
        saveStaffStoreToFile();
        break;
      }
    }
  }
  res.json({ success: true });
});

// Staff Update / Status Change API (Admin toggles active/inactive or updates details)
app.post('/api/staff/update-status', (req, res) => {
  const { id, status } = req.body;
  if (!id) {
    return res.status(400).json({ error: 'Staff ID required' });
  }

  let staff = serverStaffStore.get(id);
  if (!staff) {
    const clean = String(id).toLowerCase();
    for (const [key, record] of serverStaffStore.entries()) {
      if (key.toLowerCase() === clean || (record.username || '').toLowerCase() === clean || (record.phone && record.phone.endsWith(clean.slice(-10)))) {
        staff = record;
        break;
      }
    }
  }

  if (staff) {
    if (status) staff.status = status;
    serverStaffStore.set(staff.id, staff);
    saveStaffStoreToFile();
    console.log(`Staff status updated: ${staff.fullName} -> ${staff.status}`);
    return res.json({ success: true, user: staff });
  }

  res.status(404).json({ error: 'Staff member not found' });
});

// Staff Cross-Device Login API (Forgiving match on phone, username, full name, or ID)
app.post('/api/staff/login', (req, res) => {
  const userIdOrPhone = (req.body.userIdOrPhone || req.body.userId || req.body.username || req.body.phone || '') as string;
  const password = (req.body.password || '') as string;
  if (!password || !password.trim()) {
    return res.status(400).json({ error: 'Password required' });
  }

  const clean = userIdOrPhone.trim().toLowerCase();
  const cleanPhone = clean.replace(/[^0-9]/g, '');
  const cleanPhone10 = cleanPhone.length >= 7 ? cleanPhone.slice(-10) : '';
  const isMasterPassValid = verifyMasterAdminPassword(password);

  // Check master admin (accepts blank userId, 'admin', 'usr-master-admin', or master phone)
  if ((clean === '' || clean === 'admin' || clean === 'usr-master-admin' || cleanPhone10 === '7299399199')) {
    if (isMasterPassValid) {
      const master = serverStaffStore.get('usr-master-admin');
      return res.json({ success: true, user: master ? sanitizeStaffForResponse(master) : undefined });
    }
    return res.status(200).json({
      success: false,
      wrongPassword: true,
      error: 'Incorrect admin password (தவறான நிர்வாகி கடவுச்சொல்). Please try again.'
    });
  }

  // Check all staff records in memory
  const allStaff = Array.from(serverStaffStore.values());
  const staff = allStaff.find((u) => {
    const p = (u.phone || '').replace(/[^0-9]/g, '');
    const p10 = p.length >= 7 ? p.slice(-10) : '';
    const un = (u.username || '').trim().toLowerCase();
    const un10 = un.replace(/[^0-9]/g, '').slice(-10);
    const id = (u.id || '').toLowerCase();
    const fn = (u.fullName || '').trim().toLowerCase();

    // 1. Exact username or ID match
    const usernameMatch = un === clean || id === clean;
    // 2. Phone match by last 10 digits
    const phoneMatch = cleanPhone10.length >= 7 && (p10 === cleanPhone10 || un10 === cleanPhone10);
    // 3. Full name match (or first name match)
    const nameMatch = fn === clean || (clean.length >= 3 && fn.startsWith(clean));

    return usernameMatch || phoneMatch || nameMatch;
  });

  if (!staff) {
    return res.status(200).json({
      success: false,
      notFound: true,
      error: `Staff account "${userIdOrPhone}" not found (பணியாளர் கணக்கு காணப்படவில்லை). Please check Phone / User ID.`
    });
  }

  const isPasswordValid =
    staff.id === 'usr-master-admin'
      ? isMasterPassValid
      : staff.password.trim() === password.trim() || isMasterPassValid;

  if (!isPasswordValid) {
    return res.status(200).json({
      success: false,
      wrongPassword: true,
      error: 'Incorrect password (தவறான கடவுச்சொல்). Please try again or contact Store Admin.'
    });
  }

  if (staff.status === 'pending_approval') {
    return res.status(200).json({
      success: false,
      isPendingApproval: true,
      error: 'Account Pending Admin Approval (அட்மின் அனுமதிக்காக காத்திருக்கிறது). Approval will allow instant login.',
      user: sanitizeStaffForResponse(staff)
    });
  }

  if (staff.status === 'inactive') {
    return res.status(200).json({
      success: false,
      error: 'Account Inactive (கணக்கு முடக்கப்பட்டுள்ளது). Contact Store Admin.',
      user: sanitizeStaffForResponse(staff)
    });
  }

  res.json({ success: true, user: sanitizeStaffForResponse(staff) });
});

// ==================== CUSTOMER CONTACTS BACKUP & LIVE ONLINE HUB ====================
const CUSTOMER_CONTACTS_FILE = path.join(DATA_DIR, 'customer_contacts.json');
interface ServerCustomerBackupRecord {
  phone: string;
  customerName?: string;
  backedUpAt: string;
  totalContacts: number;
  contacts: Array<{ name: string; tel: string; email?: string }>;
}
const serverCustomerContactsStore = new Map<string, ServerCustomerBackupRecord>();

function saveCustomerContactsToFile() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const arr = Array.from(serverCustomerContactsStore.values());
    fs.writeFileSync(CUSTOMER_CONTACTS_FILE, JSON.stringify(arr, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to save customer contacts to file:', err);
  }
}

function loadCustomerContactsFromFile() {
  try {
    if (fs.existsSync(CUSTOMER_CONTACTS_FILE)) {
      const raw = fs.readFileSync(CUSTOMER_CONTACTS_FILE, 'utf-8');
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) {
        for (const item of arr) {
          if (item && item.phone) {
            serverCustomerContactsStore.set(item.phone, item);
          }
        }
        console.log(`[CONTACTS] Loaded ${serverCustomerContactsStore.size} customer contacts backup records`);
      }
    }
  } catch (err) {
    console.warn('Could not read customer contacts from file:', err);
  }
}

loadCustomerContactsFromFile();

// Live active heartbeat tracker for "Avanga app la irukangala"
interface UserHeartbeat {
  phone: string;
  name?: string;
  lastActiveAt: number;
  ip?: string;
}
const activeUserHeartbeats = new Map<string, UserHeartbeat>();

// Customer app heartbeat ping
app.post('/api/customer/ping-active', (req, res) => {
  try {
    const { phone, name } = req.body;
    if (!phone) return res.json({ success: false });
    const cleanPhone = String(phone).replace(/[^0-9]/g, '').slice(-10);
    const clientIp = (req.headers['x-forwarded-for'] || req.socket.remoteAddress) as string;
    
    activeUserHeartbeats.set(cleanPhone, {
      phone: cleanPhone,
      name: name || 'Customer',
      lastActiveAt: Date.now(),
      ip: clientIp
    });
    
    res.json({ success: true, timestamp: Date.now() });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Check online status for all or specific user
app.get('/api/customer/online-status', (req, res) => {
  try {
    const phone = req.query.phone ? String(req.query.phone).replace(/[^0-9]/g, '').slice(-10) : null;
    const now = Date.now();
    const ONLINE_THRESHOLD = 90 * 1000; // 90 seconds

    if (phone) {
      const hb = activeUserHeartbeats.get(phone);
      const isOnline = !!hb && now - hb.lastActiveAt < ONLINE_THRESHOLD;
      const lastActiveAt = hb ? hb.lastActiveAt : null;
      let lastSeenText = 'Not active recently';
      if (lastActiveAt) {
        const diffSeconds = Math.round((now - lastActiveAt) / 1000);
        if (diffSeconds < 60) lastSeenText = 'Active just now';
        else if (diffSeconds < 3600) lastSeenText = `${Math.floor(diffSeconds / 60)} mins ago`;
        else lastSeenText = `${Math.floor(diffSeconds / 3600)} hrs ago`;
      }
      return res.json({
        success: true,
        phone,
        isOnline,
        lastActiveAt,
        lastSeenText
      });
    }

    const onlineList: Array<{ phone: string; name?: string; lastActiveAt: number }> = [];
    for (const [p, hb] of activeUserHeartbeats.entries()) {
      if (now - hb.lastActiveAt < ONLINE_THRESHOLD) {
        onlineList.push({ phone: p, name: hb.name, lastActiveAt: hb.lastActiveAt });
      }
    }

    res.json({
      success: true,
      onlineCount: onlineList.length,
      onlineUsers: onlineList
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Customer Backup Contacts endpoint (User panel la backup contacts)
app.post('/api/customer/backup-contacts', (req, res) => {
  try {
    const { phone, customerName, contacts } = req.body;
    if (!phone) {
      return res.status(400).json({ success: false, error: 'Phone number required' });
    }
    const cleanPhone = String(phone).replace(/[^0-9]/g, '').slice(-10);
    const validContacts = Array.isArray(contacts)
      ? contacts
          .filter((c: any) => c && (c.name || c.tel))
          .map((c: any) => ({
            name: String(c.name || 'Unnamed Contact').trim(),
            tel: String(c.tel || c.phone || '').trim(),
            email: c.email ? String(c.email).trim() : undefined
          }))
      : [];

    const record: ServerCustomerBackupRecord = {
      phone: cleanPhone,
      customerName: customerName || 'Valued Customer',
      backedUpAt: new Date().toISOString(),
      totalContacts: validContacts.length,
      contacts: validContacts
    };

    serverCustomerContactsStore.set(cleanPhone, record);
    saveCustomerContactsToFile();

    console.log(`[CONTACTS BACKUP] Saved ${validContacts.length} contacts for user ${cleanPhone} (${customerName})`);

    // Broadcast push notification to Admin Panel
    broadcastServerNotification({
      id: `contact-backup-${Date.now()}`,
      title: '📇 Customer Contacts Backed Up!',
      message: `${customerName || cleanPhone} has securely backed up ${validContacts.length} contacts to store database.`,
      type: 'contacts_backup',
      target: 'admin',
      targetPhone: cleanPhone,
      createdAt: Date.now()
    });

    res.json({
      success: true,
      phone: cleanPhone,
      totalContacts: validContacts.length,
      backedUpAt: record.backedUpAt,
      message: 'Contacts successfully backed up to store server'
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Get backed-up contacts for a customer
app.get('/api/customer/backup-contacts/:phone', (req, res) => {
  try {
    const cleanPhone = String(req.params.phone).replace(/[^0-9]/g, '').slice(-10);
    const record = serverCustomerContactsStore.get(cleanPhone);
    if (!record) {
      return res.json({
        success: false,
        backedUp: false,
        message: 'No backed-up contacts found for this user'
      });
    }
    res.json({
      success: true,
      backedUp: true,
      data: record
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Get all backed-up contacts summaries for Admin Panel
app.get('/api/customer/all-contacts-summary', (req, res) => {
  try {
    const summaries = Array.from(serverCustomerContactsStore.values()).map((r) => ({
      phone: r.phone,
      customerName: r.customerName,
      backedUpAt: r.backedUpAt,
      totalContacts: r.totalContacts
    }));
    res.json({ success: true, count: summaries.length, summaries });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Admin sends targeted Push Notification to single user
app.post('/api/customer/send-notification', (req, res) => {
  try {
    const { phone, title, message, actionUrl } = req.body;
    if (!phone || !title || !message) {
      return res.status(400).json({ success: false, error: 'Phone, title, and message are required' });
    }
    const cleanPhone = String(phone).replace(/[^0-9]/g, '').slice(-10);

    const notif: ServerPushNotification = {
      id: `user-notif-${Date.now()}`,
      title,
      message,
      type: 'individual_customer',
      target: 'customer',
      targetPhone: cleanPhone,
      actionUrl: actionUrl || '',
      createdAt: Date.now()
    };

    broadcastServerNotification(notif);
    console.log(`[USER NOTIFICATION] Sent to ${cleanPhone}: "${title}"`);

    res.json({ success: true, notification: notif });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Admin sends special Scratch Coupon directly to user
app.post('/api/customer/send-coupon', (req, res) => {
  try {
    const { phone, couponTitle, description, prizeTier, pointsReward, expiryDays, note } = req.body;
    if (!phone) {
      return res.status(400).json({ success: false, error: 'Phone number required' });
    }
    const cleanPhone = String(phone).replace(/[^0-9]/g, '').slice(-10);
    const days = Number(expiryDays) || 7;
    const expiresAt = new Date(Date.now() + days * 86400 * 1000).toISOString();

    const coupon = {
      id: `COUPON-${Date.now().toString(36).toUpperCase()}`,
      title: couponTitle || 'Special VIP Scratch Card',
      description: description || 'Exclusive gift card granted by SS Super Market Store Admin',
      prizeTier: prizeTier || 'TIER_300_699',
      pointsReward: Number(pointsReward) || 0,
      createdAt: new Date().toISOString(),
      expiresAt,
      isScratched: false,
      note: note || 'Store Admin Special Reward'
    };

    // Send push notification to user about the gift
    broadcastServerNotification({
      id: `coupon-push-${Date.now()}`,
      title: `🎁 New Scratch Card Gift: ${coupon.title}!`,
      message: `Store Admin has sent you a special scratch coupon reward! Open your account to claim.`,
      type: 'gift_coupon',
      target: 'customer',
      targetPhone: cleanPhone,
      actionUrl: '/account',
      createdAt: Date.now()
    });

    res.json({ success: true, coupon, message: 'Special scratch coupon sent to customer' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Setup Vite in development or serve static in production
const isProduction = process.env.NODE_ENV === 'production';
if (!isProduction) {
  const { createServer } = await import('vite');
  const vite = await createServer({
    server: {
      middlewareMode: true,
      hmr: false,
    },
    appType: 'spa',
  });
  app.use(vite.middlewares);
} else {
  app.use(express.static(path.resolve('dist')));
  app.get('*', (req, res) => {
    res.sendFile(path.resolve('dist', 'index.html'));
  });
}

httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on http://0.0.0.0:${PORT}`);
});
